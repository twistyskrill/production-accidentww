import { Router, Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import prisma from '../db/prisma';
import { authenticate, optionalAuth } from '../middleware/authenticate';
import { requireRole } from '../middleware/requireRole';
import { upload } from '../utils/upload';
import { AppError } from '../middleware/errorHandler';

const router = Router({ mergeParams: true });

const reviewSelect = {
  id: true,
  rating: true,
  text: true,
  createdAt: true,
  replyText: true,
  replyAt: true,
  user: { select: { id: true, name: true } },
  images: { select: { id: true, url: true, sortOrder: true }, orderBy: { sortOrder: 'asc' } },
} as const;

router.get('/', optionalAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const slug = String(req.params.slug);
    const product = await prisma.product.findUnique({ where: { slug }, select: { id: true } });
    if (!product) throw new AppError(404, 'Товар не найден');

    const reviews = await prisma.review.findMany({
      where: { productId: product.id },
      orderBy: { createdAt: 'desc' },
      select: reviewSelect,
    });

    const avg = reviews.length
      ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
      : null;

    res.json({ reviews, avgRating: avg, count: reviews.length });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const slug = String(req.params.slug);
    const { rating, text } = req.body as { rating: number; text: string };

    if (!rating || rating < 1 || rating > 5) throw new AppError(400, 'Оценка от 1 до 5');
    if (!text?.trim()) throw new AppError(400, 'Текст отзыва обязателен');

    const product = await prisma.product.findUnique({ where: { slug }, select: { id: true } });
    if (!product) throw new AppError(404, 'Товар не найден');

    const purchased = await prisma.orderItem.findFirst({
      where: {
        productId: product.id,
        order: { userId: req.user!.sub, status: { in: ['CONFIRMED', 'SHIPPED', 'DELIVERED'] } },
      },
    });
    if (!purchased) throw new AppError(403, 'Оставить отзыв можно только после покупки');

    const existing = await prisma.review.findFirst({ where: { userId: req.user!.sub, productId: product.id } });
    if (existing) throw new AppError(409, 'Вы уже оставляли отзыв на этот товар');

    const review = await prisma.review.create({
      data: { userId: req.user!.sub, productId: product.id, rating: Number(rating), text: text.trim() },
      select: reviewSelect,
    });

    return res.status(201).json(review);
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    const { rating, text } = req.body as { rating?: number; text?: string };

    const review = await prisma.review.findUnique({ where: { id }, select: { id: true, userId: true } });
    if (!review) throw new AppError(404, 'Отзыв не найден');

    const isOwner = review.userId === req.user!.sub;
    const isAdmin = req.user!.role === 'ADMIN';
    if (!isOwner && !isAdmin) throw new AppError(403, 'Нельзя редактировать чужой отзыв');

    const data: { rating?: number; text?: string } = {};
    if (rating !== undefined) {
      if (rating < 1 || rating > 5) throw new AppError(400, 'Оценка от 1 до 5');
      data.rating = Number(rating);
    }
    if (text !== undefined) {
      if (!text.trim()) throw new AppError(400, 'Текст отзыва обязателен');
      data.text = text.trim();
    }

    const updated = await prisma.review.update({
      where: { id },
      data,
      select: reviewSelect,
    });

    return res.json(updated);
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    const review = await prisma.review.findUnique({ where: { id }, select: { id: true, userId: true } });
    if (!review) throw new AppError(404, 'Отзыв не найден');

    const isOwner = review.userId === req.user!.sub;
    const isAdmin = req.user!.role === 'ADMIN';
    if (!isOwner && !isAdmin) throw new AppError(403, 'Нельзя удалить чужой отзыв');

    await prisma.review.delete({ where: { id } });
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/reply', authenticate, requireRole('ADMIN'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    const { text } = req.body as { text: string };

    if (!text?.trim()) throw new AppError(400, 'Текст ответа обязателен');

    const review = await prisma.review.findUnique({ where: { id }, select: { id: true } });
    if (!review) throw new AppError(404, 'Отзыв не найден');

    const updated = await prisma.review.update({
      where: { id },
      data: { replyText: text.trim(), replyAt: new Date() },
      select: reviewSelect,
    });

    return res.json(updated);
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/images', authenticate, upload.array('images', 3), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    const review = await prisma.review.findUnique({
      where: { id },
      select: { id: true, userId: true, images: { select: { id: true } } },
    });
    if (!review) throw new AppError(404, 'Отзыв не найден');
    if (review.userId !== req.user!.sub && req.user!.role !== 'ADMIN') {
      throw new AppError(403, 'Нельзя добавлять фото в чужой отзыв');
    }

    const files = req.files as Express.Multer.File[];
    if (!files?.length) throw new AppError(400, 'Файлы не переданы');
    if (review.images.length + files.length > 3) throw new AppError(400, 'Максимум 3 фото на отзыв');

    const startIdx = review.images.length;
    const created = await prisma.$transaction(
      files.map((file, i) =>
        prisma.reviewImage.create({
          data: {
            reviewId: id,
            url: `/uploads/${file.filename}`,
            sortOrder: startIdx + i,
          },
          select: { id: true, url: true, sortOrder: true },
        }),
      ),
    );

    return res.status(201).json(created);
  } catch (err) {
    return next(err);
  }
});

router.delete('/:reviewId/images/:imageId', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const reviewId = String(req.params.reviewId);
    const imageId = String(req.params.imageId);
    const image = await prisma.reviewImage.findUnique({
      where: { id: imageId },
      select: { id: true, url: true, review: { select: { userId: true } } },
    });
    if (!image || image.review === null) throw new AppError(404, 'Фото не найдено');
    if (image.review.userId !== req.user!.sub && req.user!.role !== 'ADMIN') {
      throw new AppError(403, 'Нельзя удалить чужое фото');
    }

    const filePath = path.join(__dirname, '..', '..', 'uploads', path.basename(image.url));
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

    await prisma.reviewImage.delete({ where: { id: imageId } });
    void reviewId;
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id/reply', authenticate, requireRole('ADMIN'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    const review = await prisma.review.findUnique({ where: { id }, select: { id: true } });
    if (!review) throw new AppError(404, 'Отзыв не найден');

    const updated = await prisma.review.update({
      where: { id },
      data: { replyText: null, replyAt: null },
      select: reviewSelect,
    });

    return res.json(updated);
  } catch (err) {
    return next(err);
  }
});

export default router;

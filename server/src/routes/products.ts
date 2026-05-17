import { Router, Request, Response, NextFunction } from 'express';
import prisma from '../db/prisma';
import { AppError } from '../middleware/errorHandler';
import reviewsRouter from './reviews';

const router = Router();

const productSelect = {
  id: true,
  slug: true,
  title: true,
  subtitle: true,
  description: true,
  price: true,
  oldPrice: true,
  stock: true,
  isNew: true,
  isVisible: true,
  createdAt: true,
  category: { select: { id: true, name: true, slug: true } },
  images: {
    select: { id: true, url: true, sortOrder: true, isPrimary: true },
    orderBy: { sortOrder: 'asc' as const },
  },
  optionValues: {
    select: {
      id: true,
      value: true,
      sortOrder: true,
      priceDelta: true,
      stock: true,
      colorHex: true,
      imageUrl: true,
      option: { select: { id: true, name: true, sortOrder: true } },
    },
    orderBy: { sortOrder: 'asc' as const },
  },
};

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const search = req.query.search as string | undefined;
    const sort = (req.query.sort as string) || 'newest';
    const category = req.query.category as string | undefined;
    const page = Math.max(1, parseInt((req.query.page as string) || '1'));
    const limit = Math.min(48, Math.max(1, parseInt((req.query.limit as string) || '12')));
    const skip = (page - 1) * limit;

    const where = {
      isVisible: true,
      ...(search ? {
        title: { contains: search, mode: 'insensitive' as const },
      } : {}),
      ...(category ? { category: { slug: category } } : {}),
    };

    const orderBy = (() => {
      switch (sort) {
        case 'price_asc': return [{ price: 'asc' as const }];
        case 'price_desc': return [{ price: 'desc' as const }];
        case 'newest': return [{ createdAt: 'desc' as const }];
        default: return [{ sortOrder: 'asc' as const }, { createdAt: 'desc' as const }];
      }
    })();

    const [data, total] = await Promise.all([
      prisma.product.findMany({ where, orderBy, skip, take: limit, select: productSelect }),
      prisma.product.count({ where }),
    ]);

    res.json({ data, total, page, limit });
  } catch (err) {
    next(err);
  }
});

router.get('/:slug/similar', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const slug = String(req.params.slug);
    const product = await prisma.product.findUnique({ where: { slug }, select: { id: true, categoryId: true } });
    if (!product) throw new AppError(404, 'Товар не найден');

    const similar = await prisma.product.findMany({
      where: { categoryId: product.categoryId, id: { not: product.id }, isVisible: true },
      take: 4,
      orderBy: { createdAt: 'desc' },
      select: productSelect,
    });
    res.json(similar);
  } catch (err) { next(err); }
});

router.use('/:slug/reviews', reviewsRouter);

router.get('/:slug', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const slug = String(req.params.slug);
    const product = await prisma.product.findUnique({
      where: { slug },
      select: productSelect,
    });

    if (!product || !product.isVisible) throw new AppError(404, 'Товар не найден');

    res.json(product);
  } catch (err) {
    next(err);
  }
});

export default router;

import { Router, Request, Response, NextFunction } from 'express';
import prisma from '../db/prisma';
import { AppError } from '../middleware/errorHandler';

const router = Router();

// Subscribe to "back in stock" alerts (public)
router.post('/stock', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, productId } = req.body as { email: string; productId: string };
    if (!email?.trim()) throw new AppError(400, 'Укажите email');
    if (!productId) throw new AppError(400, 'productId обязателен');

    const normalized = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) throw new AppError(400, 'Некорректный email');

    const product = await prisma.product.findUnique({ where: { id: productId }, select: { id: true, stock: true } });
    if (!product) throw new AppError(404, 'Товар не найден');
    if (product.stock > 0) throw new AppError(400, 'Товар уже в наличии');

    const existing = await prisma.stockNotification.findUnique({
      where: { email_productId: { email: normalized, productId } },
    });
    if (existing) {
      return res.status(200).json({ ok: true, already: true });
    }

    await prisma.stockNotification.create({
      data: { email: normalized, productId },
    });
    return res.status(201).json({ ok: true });
  } catch (err) { return next(err); }
});

export default router;

import { Router, Request, Response, NextFunction } from 'express';
import prisma from '../db/prisma';
import { AppError } from '../middleware/errorHandler';

const router = Router();

router.post('/validate', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { code } = req.body as { code: string };
    if (!code?.trim()) throw new AppError(400, 'Введите промокод');

    const promo = await prisma.promoCode.findUnique({
      where: { code: code.trim().toUpperCase() },
      select: { id: true, code: true, discountPercent: true, isActive: true, expiresAt: true },
    });

    if (!promo || !promo.isActive) throw new AppError(404, 'Промокод не найден или недействителен');
    if (promo.expiresAt && promo.expiresAt < new Date()) throw new AppError(400, 'Срок действия промокода истёк');

    res.json({ code: promo.code, discountPercent: promo.discountPercent });
  } catch (err) { next(err); }
});

export default router;

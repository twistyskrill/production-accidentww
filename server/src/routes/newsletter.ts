import { Router, Request, Response, NextFunction } from 'express';
import prisma from '../db/prisma';
import { AppError } from '../middleware/errorHandler';

const router = Router();

const WELCOME_DISCOUNT = 10;

function genPromoCode(email: string) {
  const slug = email.split('@')[0].toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'HI';
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `HELLO${slug}${rand}`;
}

router.post('/subscribe', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const raw = String(req.body?.email ?? '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) {
      throw new AppError(400, 'Некорректный email');
    }

    const existing = await prisma.newsletterSubscriber.findUnique({
      where: { email: raw },
    });
    if (existing) {
      return res.json({ already: true, promoCode: existing.promoCode });
    }

    // Issue a personal welcome promo and persist it
    let code = '';
    for (let i = 0; i < 5; i++) {
      const candidate = genPromoCode(raw);
      const collision = await prisma.promoCode.findUnique({ where: { code: candidate } });
      if (!collision) {
        code = candidate;
        break;
      }
    }
    if (!code) throw new AppError(500, 'Не удалось выдать промокод');

    await prisma.promoCode.create({
      data: {
        code,
        discountPercent: WELCOME_DISCOUNT,
        isActive: true,
        expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 60), // 60 дней
      },
    });
    await prisma.newsletterSubscriber.create({
      data: { email: raw, promoCode: code },
    });

    return res.status(201).json({ promoCode: code, discountPercent: WELCOME_DISCOUNT });
  } catch (err) { return next(err); }
});

export default router;

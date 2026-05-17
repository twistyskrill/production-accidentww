import { Router, Request, Response, NextFunction } from 'express';
import prisma from '../db/prisma';
import { authenticate } from '../middleware/authenticate';

const router = Router();

router.get('/me', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.sub;
    const [user, txs] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId }, select: { loyaltyPoints: true } }),
      prisma.loyaltyTransaction.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 50,
        select: {
          id: true, type: true, amount: true, note: true, createdAt: true,
          orderId: true,
        },
      }),
    ]);
    res.json({ points: user?.loyaltyPoints ?? 0, transactions: txs });
  } catch (err) { next(err); }
});

export default router;

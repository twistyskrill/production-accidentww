import { Router, Request, Response, NextFunction } from 'express';
import prisma from '../db/prisma';

const router = Router();

router.get('/', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const images = await prisma.reviewImage.findMany({
      orderBy: [{ review: { createdAt: 'desc' } }, { sortOrder: 'asc' }],
      select: {
        id: true,
        url: true,
        review: {
          select: {
            id: true,
            rating: true,
            user: { select: { name: true } },
            product: { select: { slug: true, title: true } },
          },
        },
      },
      take: 200,
    });
    res.json(images);
  } catch (err) { next(err); }
});

export default router;

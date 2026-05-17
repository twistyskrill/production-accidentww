import { Router, Request, Response, NextFunction } from 'express';
import prisma from '../db/prisma';
import { authenticate } from '../middleware/authenticate';
import { AppError } from '../middleware/errorHandler';

const router = Router();
router.use(authenticate);

const cartItemSelect = {
  id: true,
  quantity: true,
  color: true,
  product: {
    select: {
      id: true, slug: true, title: true, subtitle: true,
      price: true, oldPrice: true, stock: true, isNew: true, isVisible: true, createdAt: true,
      category: { select: { id: true, name: true, slug: true } },
      images: { select: { id: true, url: true, sortOrder: true, isPrimary: true }, orderBy: { sortOrder: 'asc' as const } },
    },
  },
};

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const items = await prisma.cartItem.findMany({
      where: { userId: req.user!.sub },
      select: cartItemSelect,
    });
    res.json(items);
  } catch (err) { next(err); }
});

router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { productId, quantity = 1, color = null } = req.body as { productId: string; quantity?: number; color?: string | null };
    if (!productId) throw new AppError(400, 'productId обязателен');

    const product = await prisma.product.findUnique({ where: { id: productId }, select: { stock: true } });
    if (!product) throw new AppError(404, 'Товар не найден');

    const existing = await prisma.cartItem.findFirst({
      where: { userId: req.user!.sub, productId, color },
    });

    const item = existing
      ? await prisma.cartItem.update({
          where: { id: existing.id },
          data: { quantity: existing.quantity + quantity },
          select: cartItemSelect,
        })
      : await prisma.cartItem.create({
          data: { userId: req.user!.sub, productId, quantity, color },
          select: cartItemSelect,
        });

    res.status(existing ? 200 : 201).json(item);
  } catch (err) { next(err); }
});

router.patch('/:itemId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { quantity } = req.body as { quantity: number };
    const itemId = String(req.params.itemId);
    if (typeof quantity !== 'number' || quantity < 1) throw new AppError(400, 'Неверное количество');

    const existing = await prisma.cartItem.findFirst({ where: { id: itemId, userId: req.user!.sub } });
    if (!existing) throw new AppError(404, 'Позиция не найдена');

    const item = await prisma.cartItem.update({ where: { id: itemId }, data: { quantity }, select: cartItemSelect });
    res.json(item);
  } catch (err) { next(err); }
});

router.delete('/:itemId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const itemId = String(req.params.itemId);
    const existing = await prisma.cartItem.findFirst({ where: { id: itemId, userId: req.user!.sub } });
    if (!existing) throw new AppError(404, 'Позиция не найдена');
    await prisma.cartItem.delete({ where: { id: itemId } });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

// Bulk sync: replace entire cart with provided items (called on login to merge local cart)
router.put('/sync', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { items } = req.body as { items: Array<{ productId: string; quantity: number; color: string | null }> };
    if (!Array.isArray(items)) throw new AppError(400, 'items должен быть массивом');

    for (const item of items) {
      const existing = await prisma.cartItem.findFirst({
        where: { userId: req.user!.sub, productId: item.productId, color: item.color },
      });
      if (existing) {
        await prisma.cartItem.update({ where: { id: existing.id }, data: { quantity: { increment: item.quantity } } });
      } else {
        await prisma.cartItem.create({
          data: { userId: req.user!.sub, productId: item.productId, quantity: item.quantity, color: item.color },
        });
      }
    }

    const cart = await prisma.cartItem.findMany({ where: { userId: req.user!.sub }, select: cartItemSelect });
    res.json(cart);
  } catch (err) { next(err); }
});

export default router;

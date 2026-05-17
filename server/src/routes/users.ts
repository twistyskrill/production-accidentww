import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import prisma from '../db/prisma';
import { authenticate } from '../middleware/authenticate';
import { AppError } from '../middleware/errorHandler';

const router = Router();
router.use(authenticate);

// ─── Profile ──────────────────────────────────────────────────────────────────

router.get('/me', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.sub },
      select: { id: true, email: true, phone: true, name: true, role: true, createdAt: true },
    });
    if (!user) throw new AppError(404, 'Пользователь не найден');
    res.json(user);
  } catch (err) { next(err); }
});

router.patch('/me', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, phone, currentPassword, newPassword } = req.body as {
      name?: string; phone?: string; currentPassword?: string; newPassword?: string;
    };

    const user = await prisma.user.findUnique({ where: { id: req.user!.sub } });
    if (!user) throw new AppError(404, 'Пользователь не найден');

    let passwordHash: string | undefined;
    if (newPassword) {
      if (!currentPassword) throw new AppError(400, 'Введите текущий пароль');
      const valid = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!valid) throw new AppError(400, 'Неверный текущий пароль');
      if (newPassword.length < 6) throw new AppError(400, 'Новый пароль минимум 6 символов');
      passwordHash = await bcrypt.hash(newPassword, 10);
    }

    if (phone) {
      const taken = await prisma.user.findFirst({ where: { phone, id: { not: req.user!.sub } } });
      if (taken) throw new AppError(409, 'Этот телефон уже привязан к другому аккаунту');
    }

    const updated = await prisma.user.update({
      where: { id: req.user!.sub },
      data: {
        ...(name !== undefined && { name }),
        ...(phone !== undefined && { phone: phone || null }),
        ...(passwordHash && { passwordHash }),
      },
      select: { id: true, email: true, phone: true, name: true, role: true },
    });

    res.json(updated);
  } catch (err) { next(err); }
});

// ─── Favorites ────────────────────────────────────────────────────────────────

const favoriteProductSelect = {
  id: true, slug: true, title: true, subtitle: true, description: true,
  price: true, oldPrice: true, stock: true, isNew: true, isVisible: true, createdAt: true,
  category: { select: { id: true, name: true, slug: true } },
  images: { select: { id: true, url: true, sortOrder: true, isPrimary: true }, orderBy: { sortOrder: 'asc' as const } },
};

router.get('/favorites', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const favorites = await prisma.favorite.findMany({
      where: { userId: req.user!.sub },
      orderBy: { createdAt: 'desc' },
      select: { id: true, createdAt: true, product: { select: favoriteProductSelect } },
    });
    res.json(favorites.map((f) => f.product));
  } catch (err) { next(err); }
});

router.post('/favorites/:productId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const productId = String(req.params.productId);
    const product = await prisma.product.findUnique({ where: { id: productId }, select: { id: true } });
    if (!product) throw new AppError(404, 'Товар не найден');

    const existing = await prisma.favorite.findFirst({ where: { userId: req.user!.sub, productId } });
    if (existing) return res.status(200).json({ ok: true });

    await prisma.favorite.create({ data: { userId: req.user!.sub, productId } });
    return res.status(201).json({ ok: true });
  } catch (err) { return next(err); }
});

router.delete('/favorites/:productId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const productId = String(req.params.productId);
    await prisma.favorite.deleteMany({ where: { userId: req.user!.sub, productId } });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

// ─── Orders ───────────────────────────────────────────────────────────────────

router.get('/orders', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.user!.sub },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true, status: true, statusComment: true, total: true,
        deliveryType: true, deliveryAddress: true, createdAt: true,
        items: {
          select: {
            id: true, quantity: true, priceSnapshot: true,
            product: {
              select: {
                id: true, title: true, slug: true,
                images: { where: { isPrimary: true }, take: 1, select: { url: true } },
              },
            },
          },
        },
      },
    });
    res.json(orders);
  } catch (err) { next(err); }
});

export default router;

import { Router, Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import prisma from '../db/prisma';
import { authenticate } from '../middleware/authenticate';
import { requireRole } from '../middleware/requireRole';
import { upload } from '../utils/upload';
import { AppError } from '../middleware/errorHandler';

const router = Router();
router.use(authenticate, requireRole('ADMIN'));

// ─── Products ────────────────────────────────────────────────────────────────

const adminProductSelect = {
  id: true, slug: true, title: true, subtitle: true, description: true,
  price: true, oldPrice: true, stock: true, isNew: true, isVisible: true, createdAt: true,
  category: { select: { id: true, name: true, slug: true } },
  images: { select: { id: true, url: true, sortOrder: true, isPrimary: true }, orderBy: { sortOrder: 'asc' as const } },
  optionValues: {
    select: {
      id: true, value: true, sortOrder: true,
      priceDelta: true, stock: true, colorHex: true, imageUrl: true,
      option: { select: { id: true, name: true, sortOrder: true } },
    },
    orderBy: { sortOrder: 'asc' as const },
  },
} as const;

router.get('/products', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const products = await prisma.product.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      select: adminProductSelect,
    });
    res.json(products);
  } catch (err) { next(err); }
});

router.patch('/products/order', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { order } = req.body as { order: string[] };
    if (!Array.isArray(order)) throw new AppError(400, 'order должен быть массивом id');

    const existing = await prisma.product.findMany({
      where: { id: { in: order } },
      select: { id: true },
    });
    const valid = new Set(existing.map((p) => p.id));
    const safe = order.filter((id) => valid.has(id));

    await prisma.$transaction(
      safe.map((id, idx) =>
        prisma.product.update({ where: { id }, data: { sortOrder: idx } }),
      ),
    );
    res.json({ ok: true, count: safe.length });
  } catch (err) { next(err); }
});

router.post('/products', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { slug, title, subtitle, description, price, oldPrice, stock, isNew, isVisible, categoryId, optionValueIds } = req.body as {
      slug: string; title: string; subtitle?: string; description?: string;
      price: number; oldPrice?: number; stock?: number; isNew?: boolean; isVisible?: boolean;
      categoryId: string; optionValueIds?: string[];
    };

    if (!slug || !title || !price || !categoryId) {
      throw new AppError(400, 'slug, title, price, categoryId обязательны');
    }

    const product = await prisma.product.create({
      data: {
        slug, title,
        subtitle: subtitle ?? null,
        description: description ?? null,
        price: Number(price),
        oldPrice: oldPrice ? Number(oldPrice) : null,
        stock: stock ? Number(stock) : 0,
        isNew: isNew ?? false,
        isVisible: isVisible ?? true,
        categoryId,
        ...(optionValueIds?.length ? {
          optionValues: { connect: optionValueIds.map((id) => ({ id })) },
        } : {}),
      },
      select: adminProductSelect,
    });

    res.status(201).json(product);
  } catch (err) { next(err); }
});

router.patch('/products/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    const { slug, title, subtitle, description, price, oldPrice, stock, isNew, isVisible, categoryId, optionValueIds } = req.body as Partial<{
      slug: string; title: string; subtitle: string | null; description: string | null;
      price: number; oldPrice: number | null; stock: number; isNew: boolean; isVisible: boolean;
      categoryId: string; optionValueIds: string[];
    }>;

    const product = await prisma.product.update({
      where: { id },
      data: {
        ...(slug !== undefined && { slug }),
        ...(title !== undefined && { title }),
        ...(subtitle !== undefined && { subtitle }),
        ...(description !== undefined && { description }),
        ...(price !== undefined && { price: Number(price) }),
        ...(oldPrice !== undefined && { oldPrice: oldPrice ? Number(oldPrice) : null }),
        ...(stock !== undefined && { stock: Number(stock) }),
        ...(isNew !== undefined && { isNew }),
        ...(isVisible !== undefined && { isVisible }),
        ...(categoryId !== undefined && { categoryId }),
        ...(optionValueIds !== undefined && {
          optionValues: { set: optionValueIds.map((vid) => ({ id: vid })) },
        }),
      },
      select: adminProductSelect,
    });

    res.json(product);
  } catch (err) { next(err); }
});

router.delete('/products/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    const force = req.query.force === '1' || req.query.force === 'true';

    if (!force) {
      const hasOrders = await prisma.orderItem.findFirst({ where: { productId: id } });
      if (hasOrders) {
        throw new AppError(
          409,
          'У товара есть заказы. Скройте его или удалите принудительно — позиции в заказах останутся как «снимок».',
        );
      }
    }

    const images = await prisma.productImage.findMany({ where: { productId: id } });
    for (const img of images) {
      const filePath = path.join(__dirname, '..', '..', 'uploads', path.basename(img.url));
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }
    // FK on order_items.productId is ON DELETE SET NULL — history rows are kept,
    // snapshots (titleSnapshot/slugSnapshot) carry the readable name forward.
    await prisma.product.delete({ where: { id } });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

// Image upload
router.post('/products/:id/images', upload.array('images', 10), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    const product = await prisma.product.findUnique({ where: { id }, select: { id: true, images: true } });
    if (!product) throw new AppError(404, 'Товар не найден');

    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) throw new AppError(400, 'Файлы не переданы');

    const maxOrder = product.images.reduce((m, i) => Math.max(m, i.sortOrder), -1);
    const hasPrimary = product.images.some((i) => i.isPrimary);

    const created = await prisma.$transaction(
      files.map((file, idx) =>
        prisma.productImage.create({
          data: {
            productId: id,
            url: `/uploads/${file.filename}`,
            sortOrder: maxOrder + 1 + idx,
            isPrimary: !hasPrimary && idx === 0,
          },
        }),
      ),
    );

    res.status(201).json(created);
  } catch (err) { next(err); }
});

router.delete('/products/:id/images/:imageId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const imageId = String(req.params.imageId);
    const image = await prisma.productImage.findUnique({ where: { id: imageId } });
    if (!image) throw new AppError(404, 'Изображение не найдено');

    const filePath = path.join(__dirname, '..', '..', 'uploads', path.basename(image.url));
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    await prisma.productImage.delete({ where: { id: imageId } });

    // If deleted was primary, promote next image
    if (image.isPrimary) {
      const next = await prisma.productImage.findFirst({ where: { productId: image.productId }, orderBy: { sortOrder: 'asc' } });
      if (next) await prisma.productImage.update({ where: { id: next.id }, data: { isPrimary: true } });
    }

    res.json({ ok: true });
  } catch (err) { next(err); }
});

// Set primary image
router.patch('/products/:id/images/:imageId/primary', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id, imageId } = req.params;
    await prisma.productImage.updateMany({ where: { productId: String(id) }, data: { isPrimary: false } });
    await prisma.productImage.update({ where: { id: String(imageId) }, data: { isPrimary: true } });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

// ─── Orders ──────────────────────────────────────────────────────────────────

router.get('/orders', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const status = req.query.status as string | undefined;
    const page = Math.max(1, parseInt((req.query.page as string) || '1'));
    const limit = Math.min(50, Math.max(1, parseInt((req.query.limit as string) || '20')));
    const skip = (page - 1) * limit;

    const validStatuses = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
    const where = status && validStatuses.includes(status) ? { status: status as 'PENDING' } : {};

    const [data, total] = await Promise.all([
      prisma.order.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true, status: true, statusComment: true, total: true,
          contactName: true, contactEmail: true, contactPhone: true,
          deliveryType: true, deliveryAddress: true, createdAt: true,
          items: {
            select: {
              id: true, quantity: true, priceSnapshot: true,
              titleSnapshot: true, slugSnapshot: true,
              product: { select: { id: true, title: true, slug: true } },
            },
          },
        },
      }),
      prisma.order.count({ where }),
    ]);

    res.json({ data, total, page, limit });
  } catch (err) { next(err); }
});

// CSV export
router.get('/orders/export.csv', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const orders = await prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true, status: true, total: true, subtotal: true, discount: true,
        contactName: true, contactEmail: true, contactPhone: true,
        deliveryType: true, deliveryAddress: true, createdAt: true,
        items: { select: { quantity: true, priceSnapshot: true, titleSnapshot: true, product: { select: { title: true } } } },
      },
    });

    const esc = (v: unknown) => {
      const s = v == null ? '' : String(v);
      return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };

    const header = [
      'id', 'created_at', 'status', 'name', 'email', 'phone',
      'delivery_type', 'delivery_address', 'items', 'subtotal', 'discount', 'total',
    ];
    const rows = orders.map((o) => [
      o.id,
      o.createdAt.toISOString(),
      o.status,
      o.contactName,
      o.contactEmail,
      o.contactPhone,
      o.deliveryType,
      o.deliveryAddress ?? '',
      o.items.map((i) => `${i.product?.title ?? i.titleSnapshot ?? '(удалён)'} x${i.quantity} (${i.priceSnapshot}р)`).join('; '),
      o.subtotal,
      o.discount,
      o.total,
    ].map(esc).join(','));

    const csv = '﻿' + [header.join(','), ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="orders_${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send(csv);
  } catch (err) { next(err); }
});

// Bulk orders status
router.post('/orders/bulk-status', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { ids, status, statusComment } = req.body as { ids: string[]; status: string; statusComment?: string };
    const valid = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
    if (!Array.isArray(ids) || !ids.length) throw new AppError(400, 'Не выбраны заказы');
    if (!valid.includes(status)) throw new AppError(400, 'Неверный статус');

    const result = await prisma.order.updateMany({
      where: { id: { in: ids } },
      data: { status: status as 'PENDING', statusComment: statusComment ?? null },
    });
    res.json({ count: result.count });
  } catch (err) { next(err); }
});

// Bulk products: hide/show/delete
router.post('/products/bulk', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { ids, action, force } = req.body as { ids: string[]; action: 'hide' | 'show' | 'delete'; force?: boolean };
    if (!Array.isArray(ids) || !ids.length) throw new AppError(400, 'Не выбраны товары');

    if (action === 'hide' || action === 'show') {
      const result = await prisma.product.updateMany({
        where: { id: { in: ids } },
        data: { isVisible: action === 'show' },
      });
      return res.json({ count: result.count });
    }

    if (action === 'delete') {
      let deletable = ids;
      let skipped = 0;
      if (!force) {
        const blocking = await prisma.orderItem.findMany({
          where: { productId: { in: ids } },
          select: { productId: true },
        });
        const blocked = new Set(blocking.map((b) => b.productId).filter(Boolean) as string[]);
        deletable = ids.filter((id) => !blocked.has(id));
        skipped = ids.length - deletable.length;
      }

      const images = await prisma.productImage.findMany({ where: { productId: { in: deletable } } });
      for (const img of images) {
        const filePath = path.join(__dirname, '..', '..', 'uploads', path.basename(img.url));
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      }
      const result = await prisma.product.deleteMany({ where: { id: { in: deletable } } });
      return res.json({ count: result.count, skipped });
    }

    throw new AppError(400, 'Неизвестное действие');
  } catch (err) { return next(err); }
});

// Reorder product images
router.patch('/products/:id/images/order', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    const { order } = req.body as { order: string[] };
    if (!Array.isArray(order)) throw new AppError(400, 'order должен быть массивом imageId');

    const existing = await prisma.productImage.findMany({ where: { productId: id }, select: { id: true } });
    const validIds = new Set(existing.map((e) => e.id));
    const safeOrder = order.filter((imageId) => validIds.has(imageId));

    await prisma.$transaction(
      safeOrder.map((imageId, idx) =>
        prisma.productImage.update({ where: { id: imageId }, data: { sortOrder: idx } }),
      ),
    );
    res.json({ ok: true });
  } catch (err) { next(err); }
});

router.patch('/orders/:id/status', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    const { status, statusComment } = req.body as { status: string; statusComment?: string };

    const valid = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
    if (!valid.includes(status)) throw new AppError(400, 'Неверный статус');

    const previous = await prisma.order.findUnique({
      where: { id },
      select: { id: true, status: true, userId: true, subtotal: true, pointsEarned: true },
    });
    if (!previous) throw new AppError(404, 'Заказ не найден');

    const order = await prisma.order.update({
      where: { id },
      data: {
        status: status as 'PENDING',
        statusComment: statusComment ?? null,
      },
      select: { id: true, status: true, statusComment: true },
    });

    // Award 5% loyalty points on first transition to DELIVERED
    if (
      status === 'DELIVERED' &&
      previous.status !== 'DELIVERED' &&
      previous.userId &&
      previous.pointsEarned === 0
    ) {
      const earned = Math.floor(previous.subtotal * 0.05);
      if (earned > 0) {
        await prisma.$transaction([
          prisma.user.update({
            where: { id: previous.userId },
            data: { loyaltyPoints: { increment: earned } },
          }),
          prisma.order.update({
            where: { id: previous.id },
            data: { pointsEarned: earned },
          }),
          prisma.loyaltyTransaction.create({
            data: {
              userId: previous.userId,
              orderId: previous.id,
              type: 'EARN',
              amount: earned,
              note: `Начислено за доставленный заказ #${previous.id.slice(-8).toUpperCase()}`,
            },
          }),
        ]);
      }
    }

    res.json(order);
  } catch (err) { next(err); }
});

// ─── Users ───────────────────────────────────────────────────────────────────

router.get('/users', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = Math.max(1, parseInt((req.query.page as string) || '1'));
    const limit = Math.min(50, 20);
    const [data, total] = await Promise.all([
      prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        select: { id: true, email: true, name: true, role: true, isBlocked: true, createdAt: true },
      }),
      prisma.user.count(),
    ]);
    res.json({ data, total, page, limit });
  } catch (err) { next(err); }
});

router.patch('/users/:id/block', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    const { isBlocked } = req.body as { isBlocked: boolean };

    if (id === req.user!.sub) throw new AppError(400, 'Нельзя заблокировать себя');

    const user = await prisma.user.update({
      where: { id },
      data: { isBlocked },
      select: { id: true, email: true, isBlocked: true },
    });
    res.json(user);
  } catch (err) { next(err); }
});

// ─── Statistics ──────────────────────────────────────────────────────────────

router.get('/stats', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const [totalOrders, revenueAgg, recentOrders, byStatus] = await Promise.all([
      prisma.order.count(),
      prisma.order.aggregate({ _sum: { total: true } }),
      prisma.order.findMany({
        where: { createdAt: { gte: sixMonthsAgo } },
        select: { createdAt: true, total: true },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.order.groupBy({ by: ['status'], _count: { id: true } }),
    ]);

    const byMonth: Record<string, { revenue: number; count: number }> = {};
    recentOrders.forEach((o) => {
      const key = new Date(o.createdAt).toISOString().slice(0, 7);
      if (!byMonth[key]) byMonth[key] = { revenue: 0, count: 0 };
      byMonth[key].revenue += o.total;
      byMonth[key].count += 1;
    });

    res.json({
      totalOrders,
      totalRevenue: revenueAgg._sum.total ?? 0,
      monthlyRevenue: Object.entries(byMonth).map(([month, d]) => ({ month, ...d })),
      byStatus: byStatus.map((s) => ({ status: s.status, count: s._count.id })),
    });
  } catch (err) { next(err); }
});

// ─── Promo Codes ─────────────────────────────────────────────────────────────

router.get('/promo', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const promos = await prisma.promoCode.findMany({ orderBy: { createdAt: 'desc' } });
    res.json(promos);
  } catch (err) { next(err); }
});

router.post('/promo', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { code, discountPercent, expiresAt } = req.body as { code: string; discountPercent: number; expiresAt?: string };
    if (!code?.trim()) throw new AppError(400, 'Введите код');
    if (!discountPercent || discountPercent < 1 || discountPercent > 100) throw new AppError(400, 'Скидка от 1 до 100%');

    const promo = await prisma.promoCode.create({
      data: {
        code: code.trim().toUpperCase(),
        discountPercent: Number(discountPercent),
        expiresAt: expiresAt ? new Date(expiresAt) : null,
      },
    });
    res.status(201).json(promo);
  } catch (err) { next(err); }
});

router.patch('/promo/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    const { isActive } = req.body as { isActive: boolean };
    const promo = await prisma.promoCode.update({ where: { id }, data: { isActive } });
    res.json(promo);
  } catch (err) { next(err); }
});

// ─── Product Options ─────────────────────────────────────────────────────────

const optionValueSelect = {
  id: true, value: true, sortOrder: true,
  priceDelta: true, stock: true, colorHex: true, imageUrl: true,
  optionId: true,
} as const;

router.get('/options', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const options = await prisma.productOption.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      select: {
        id: true,
        name: true,
        sortOrder: true,
        values: {
          orderBy: [{ sortOrder: 'asc' }, { value: 'asc' }],
          select: optionValueSelect,
        },
      },
    });
    res.json(options);
  } catch (err) { next(err); }
});

router.post('/options', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name } = req.body as { name: string };
    if (!name?.trim()) throw new AppError(400, 'Введите название опции');

    const maxOrder = await prisma.productOption.aggregate({ _max: { sortOrder: true } });
    const option = await prisma.productOption.create({
      data: { name: name.trim(), sortOrder: (maxOrder._max.sortOrder ?? -1) + 1 },
      select: { id: true, name: true, sortOrder: true, values: true },
    });
    res.status(201).json(option);
  } catch (err) { next(err); }
});

router.patch('/options/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    const { name } = req.body as { name?: string };
    const option = await prisma.productOption.update({
      where: { id },
      data: { ...(name !== undefined && { name: name.trim() }) },
      select: { id: true, name: true, sortOrder: true },
    });
    res.json(option);
  } catch (err) { next(err); }
});

router.delete('/options/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    await prisma.productOption.delete({ where: { id } });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

router.post('/options/:id/values', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const optionId = String(req.params.id);
    const { value, priceDelta, stock, colorHex, imageUrl } = req.body as {
      value: string; priceDelta?: number; stock?: number | null; colorHex?: string | null; imageUrl?: string | null;
    };
    if (!value?.trim()) throw new AppError(400, 'Введите значение');

    const maxOrder = await prisma.productOptionValue.aggregate({
      where: { optionId },
      _max: { sortOrder: true },
    });
    const optionValue = await prisma.productOptionValue.create({
      data: {
        optionId,
        value: value.trim(),
        sortOrder: (maxOrder._max.sortOrder ?? -1) + 1,
        priceDelta: priceDelta != null ? Number(priceDelta) : 0,
        stock: stock != null ? Number(stock) : null,
        colorHex: colorHex || null,
        imageUrl: imageUrl || null,
      },
      select: optionValueSelect,
    });
    res.status(201).json(optionValue);
  } catch (err) { next(err); }
});

router.patch('/options/:optionId/values/:valueId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const valueId = String(req.params.valueId);
    const { value, priceDelta, stock, colorHex, imageUrl } = req.body as Partial<{
      value: string; priceDelta: number; stock: number | null; colorHex: string | null; imageUrl: string | null;
    }>;

    const updated = await prisma.productOptionValue.update({
      where: { id: valueId },
      data: {
        ...(value !== undefined && { value: value.trim() }),
        ...(priceDelta !== undefined && { priceDelta: Number(priceDelta) }),
        ...(stock !== undefined && { stock: stock === null ? null : Number(stock) }),
        ...(colorHex !== undefined && { colorHex: colorHex || null }),
        ...(imageUrl !== undefined && { imageUrl: imageUrl || null }),
      },
      select: optionValueSelect,
    });
    res.json(updated);
  } catch (err) { next(err); }
});

router.delete('/options/:optionId/values/:valueId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const valueId = String(req.params.valueId);
    await prisma.productOptionValue.delete({ where: { id: valueId } });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

router.post('/options/:optionId/values/:valueId/image', upload.single('image'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const valueId = String(req.params.valueId);
    const file = req.file as Express.Multer.File | undefined;
    if (!file) throw new AppError(400, 'Файл не передан');

    const existing = await prisma.productOptionValue.findUnique({ where: { id: valueId }, select: { imageUrl: true } });
    if (existing?.imageUrl) {
      const old = path.join(__dirname, '..', '..', 'uploads', path.basename(existing.imageUrl));
      if (fs.existsSync(old)) fs.unlinkSync(old);
    }

    const updated = await prisma.productOptionValue.update({
      where: { id: valueId },
      data: { imageUrl: `/uploads/${file.filename}` },
      select: optionValueSelect,
    });
    res.json(updated);
  } catch (err) { next(err); }
});

export default router;

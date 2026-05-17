import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import type { Role } from '@prisma/client';
import prisma from '../db/prisma';
import { signAccessToken, createRefreshToken, setRefreshCookie } from '../services/auth';
import { optionalAuth, authenticate } from '../middleware/authenticate';
import { AppError } from '../middleware/errorHandler';

function orderNumber(id: string) {
  return '#' + id.slice(-8).toUpperCase();
}

const router = Router();

interface OrderItemInput {
  productId: string;
  quantity: number;
}

interface CreateOrderBody {
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  deliveryType: 'PICKUP' | 'COURIER' | 'POST';
  deliveryAddress?: string;
  items: OrderItemInput[];
  promoCode?: string;
  pointsToUse?: number;
}

router.post('/', optionalAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = req.body as CreateOrderBody;
    const { contactName, contactEmail, contactPhone, deliveryType, deliveryAddress, items, promoCode } = body;
    const pointsToUse = Math.max(0, Math.floor(Number(body.pointsToUse ?? 0)));

    if (!contactName || !contactEmail || !contactPhone) {
      throw new AppError(400, 'Контактные данные обязательны');
    }
    if (!['PICKUP', 'COURIER', 'POST'].includes(deliveryType)) {
      throw new AppError(400, 'Неверный способ доставки');
    }
    if (deliveryType !== 'PICKUP' && !deliveryAddress) {
      throw new AppError(400, 'Укажите адрес доставки');
    }
    if (!Array.isArray(items) || items.length === 0) {
      throw new AppError(400, 'Корзина пуста');
    }

    // Fetch product prices from DB (never trust client prices)
    const productIds = items.map((i) => i.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds }, isVisible: true },
      select: { id: true, price: true, title: true, slug: true, stock: true },
    });

    if (products.length !== productIds.length) {
      throw new AppError(400, 'Один или несколько товаров недоступны');
    }

    const priceMap = new Map(products.map((p) => [p.id, p]));
    const subtotal = items.reduce((sum, item) => {
      const p = priceMap.get(item.productId)!;
      return sum + p.price * item.quantity;
    }, 0);

    // Validate promo code if provided
    let promoId: string | null = null;
    let discount = 0;
    if (promoCode) {
      const promo = await prisma.promoCode.findUnique({
        where: { code: promoCode.trim().toUpperCase() },
        select: { id: true, discountPercent: true, isActive: true, expiresAt: true },
      });
      if (promo && promo.isActive && (!promo.expiresAt || promo.expiresAt >= new Date())) {
        discount = Math.round(subtotal * promo.discountPercent / 100);
        promoId = promo.id;
        await prisma.promoCode.update({ where: { id: promo.id }, data: { usedCount: { increment: 1 } } });
      }
    }
    const afterPromo = subtotal - discount;

    // Resolve user: authenticated, auto-create from email, or attach to existing email account
    let userId = req.user?.sub ?? null;
    type NewGuestUser = { id: string; email: string; phone: string | null; name: string | null; role: Role };
    let newGuestUser: NewGuestUser | null = null;

    if (!userId) {
      const existing = await prisma.user.findUnique({ where: { email: contactEmail } });

      if (!existing) {
        // Brand-new email — create account with a placeholder password.
        // We'll overwrite it with bcrypt(orderNumber) once the order id is known.
        const placeholderHash = await bcrypt.hash(crypto.randomBytes(16).toString('hex'), 10);
        const created = await prisma.user.create({
          data: { email: contactEmail, name: contactName, passwordHash: placeholderHash },
          select: { id: true, email: true, phone: true, name: true, role: true },
        });
        userId = created.id;
        newGuestUser = created;
      } else {
        // Existing account — attach order to it but DO NOT auto-login (the guest
        // doesn't prove ownership of this email).
        userId = existing.id;
      }
    }

    // Apply loyalty points (max 50% of subtotal after promo, max user balance)
    let pointsApplied = 0;
    if (pointsToUse > 0) {
      const balanceRow = await prisma.user.findUnique({
        where: { id: userId },
        select: { loyaltyPoints: true },
      });
      const balance = balanceRow?.loyaltyPoints ?? 0;
      const cap = Math.floor(afterPromo * 0.5);
      pointsApplied = Math.min(pointsToUse, balance, cap);
    }
    const total = afterPromo - pointsApplied;

    // Create order
    const order = await prisma.order.create({
      data: {
        userId,
        contactName,
        contactEmail,
        contactPhone,
        deliveryType,
        deliveryAddress: deliveryAddress ?? null,
        subtotal,
        discount,
        total,
        pointsUsed: pointsApplied,
        promoCodeId: promoId ?? undefined,
        items: {
          create: items.map((item) => {
            const p = priceMap.get(item.productId)!;
            return {
              productId: item.productId,
              quantity: item.quantity,
              priceSnapshot: p.price,
              titleSnapshot: p.title,
              slugSnapshot: p.slug,
            };
          }),
        },
      },
      select: {
        id: true,
        status: true,
        total: true,
        createdAt: true,
        pointsUsed: true,
        items: {
          select: {
            id: true, quantity: true, priceSnapshot: true,
            titleSnapshot: true, slugSnapshot: true,
            product: { select: { id: true, title: true, slug: true, images: { where: { isPrimary: true }, take: 1, select: { url: true } } } },
          },
        },
      },
    });

    // Persist loyalty spend
    if (pointsApplied > 0) {
      await prisma.$transaction([
        prisma.user.update({
          where: { id: userId },
          data: { loyaltyPoints: { decrement: pointsApplied } },
        }),
        prisma.loyaltyTransaction.create({
          data: {
            userId,
            orderId: order.id,
            type: 'SPEND',
            amount: pointsApplied,
            note: `Списано при заказе #${order.id.slice(-8).toUpperCase()}`,
          },
        }),
      ]);
    }

    // Clear server cart if authenticated
    await prisma.cartItem.deleteMany({ where: { userId } });

    const response: Record<string, unknown> = { order };

    // Finalize new guest account: password = order number, then auto-login.
    if (newGuestUser) {
      const pwd = orderNumber(order.id);
      const passwordHash = await bcrypt.hash(pwd, 10);
      await prisma.user.update({ where: { id: newGuestUser.id }, data: { passwordHash } });
      const accessToken = signAccessToken(newGuestUser.id, newGuestUser.role);
      const refreshToken = await createRefreshToken(newGuestUser.id);
      setRefreshCookie(res, refreshToken);
      response.accessToken = accessToken;
      response.user = newGuestUser;
      response.accountCreated = true;
    }

    res.status(201).json(response);
  } catch (err) { next(err); }
});

// Public order tracking: requires id + email match.
// Accepts full order id or suffix (case-insensitive, leading # stripped).
router.get('/track/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const raw = String(req.params.id ?? '').trim();
    const id = raw.replace(/^#/, '').toLowerCase();
    const email = String(req.query.email ?? '').trim().toLowerCase();
    if (!id) throw new AppError(400, 'Укажите номер заказа');
    if (!email) throw new AppError(400, 'Укажите email');

    const orderSelect = {
      id: true, status: true, statusComment: true, total: true, subtotal: true, discount: true,
      contactName: true, contactEmail: true, deliveryType: true, deliveryAddress: true,
      createdAt: true,
      items: {
        select: {
          id: true, quantity: true, priceSnapshot: true,
          titleSnapshot: true, slugSnapshot: true,
          product: {
            select: {
              id: true, title: true, slug: true,
              images: { where: { isPrimary: true }, take: 1, select: { url: true } },
            },
          },
        },
      },
    } as const;

    let order = await prisma.order.findUnique({ where: { id }, select: orderSelect });

    if (!order) {
      // Try suffix match — users often paste only the short id displayed in UI.
      const candidates = await prisma.order.findMany({
        where: { id: { endsWith: id } },
        select: orderSelect,
        take: 2,
      });
      if (candidates.length === 1) order = candidates[0];
    }

    if (!order || order.contactEmail.toLowerCase() !== email) {
      throw new AppError(404, 'Заказ не найден или email не совпадает');
    }

    res.json(order);
  } catch (err) { next(err); }
});

// Get order status (by id — accessible if you know the id, or authenticated owner)
router.get('/:id/status', optionalAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    const order = await prisma.order.findUnique({
      where: { id },
      select: { id: true, status: true, statusComment: true, total: true, createdAt: true, userId: true },
    });

    if (!order) throw new AppError(404, 'Заказ не найден');

    // Allow access if authenticated owner or anyone with the id (MVP: by id is enough)
    if (req.user && order.userId && order.userId !== req.user.sub && req.user.role !== 'ADMIN') {
      throw new AppError(403, 'Нет доступа');
    }

    res.json(order);
  } catch (err) { next(err); }
});

// User's order history
router.get('/', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.user!.sub },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true, status: true, total: true, createdAt: true,
        items: {
          select: {
            id: true, quantity: true, priceSnapshot: true,
            titleSnapshot: true, slugSnapshot: true,
            product: { select: { id: true, title: true, slug: true, images: { where: { isPrimary: true }, take: 1, select: { url: true } } } },
          },
        },
      },
    });
    res.json(orders);
  } catch (err) { next(err); }
});

export default router;

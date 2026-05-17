import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import type { Response } from 'express';
import prisma from '../db/prisma';
import { AppError } from '../middleware/errorHandler';

const ACCESS_SECRET = process.env.JWT_ACCESS_SECRET!;
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET!;
const ACCESS_EXPIRES = process.env.JWT_ACCESS_EXPIRES_IN ?? '15m';
const REFRESH_EXPIRES_MS = 7 * 24 * 60 * 60 * 1000;

export const REFRESH_COOKIE_NAME = 'refresh_token';
export const REFRESH_COOKIE_OPTS = {
  httpOnly: true,
  sameSite: 'strict' as const,
  secure: process.env.NODE_ENV === 'production',
  maxAge: REFRESH_EXPIRES_MS,
  path: '/api/auth',
};

export function setRefreshCookie(res: Response, token: string) {
  res.cookie(REFRESH_COOKIE_NAME, token, REFRESH_COOKIE_OPTS);
}

export interface JwtPayload {
  sub: string;
  role: string;
}

export function signAccessToken(userId: string, role: string) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return jwt.sign({ sub: userId, role } satisfies JwtPayload, ACCESS_SECRET, {
    expiresIn: ACCESS_EXPIRES as any,
  });
}

export function verifyAccessToken(token: string): JwtPayload {
  return jwt.verify(token, ACCESS_SECRET) as JwtPayload;
}

export async function createRefreshToken(userId: string) {
  const raw = crypto.randomBytes(48).toString('hex');
  const hash = crypto.createHash('sha256').update(raw).digest('hex');
  const expiresAt = new Date(Date.now() + REFRESH_EXPIRES_MS);
  await prisma.refreshToken.create({ data: { userId, tokenHash: hash, expiresAt } });
  return raw;
}

export async function register(email: string, password: string, name?: string) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new AppError(409, 'Email уже используется');

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: { email, passwordHash, name: name ?? null },
    select: { id: true, email: true, phone: true, name: true, role: true },
  });

  const accessToken = signAccessToken(user.id, user.role);
  const refreshToken = await createRefreshToken(user.id);
  return { user, accessToken, refreshToken };
}

export async function login(emailOrPhone: string, password: string) {
  const isPhone = /^\+?[\d\s\-()]{7,}$/.test(emailOrPhone) && !emailOrPhone.includes('@');
  const user = isPhone
    ? await prisma.user.findUnique({ where: { phone: emailOrPhone } })
    : await prisma.user.findUnique({ where: { email: emailOrPhone } });

  if (!user) throw new AppError(401, 'Неверный email / телефон или пароль');
  if (user.isBlocked) throw new AppError(403, 'Аккаунт заблокирован');

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) throw new AppError(401, 'Неверный email / телефон или пароль');

  const accessToken = signAccessToken(user.id, user.role);
  const refreshToken = await createRefreshToken(user.id);

  const { passwordHash: _, ...safeUser } = user;
  return { user: safeUser, accessToken, refreshToken };
}

export async function refresh(rawToken: string) {
  const hash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const stored = await prisma.refreshToken.findUnique({ where: { tokenHash: hash }, include: { user: true } });

  if (!stored || stored.expiresAt < new Date()) {
    if (stored) await prisma.refreshToken.delete({ where: { id: stored.id } });
    throw new AppError(401, 'Сессия истекла, войдите снова');
  }

  if (stored.user.isBlocked) throw new AppError(403, 'Аккаунт заблокирован');

  // Rotate: delete old, issue new
  await prisma.refreshToken.delete({ where: { id: stored.id } });
  const newRefreshToken = await createRefreshToken(stored.userId);
  const accessToken = signAccessToken(stored.userId, stored.user.role);

  const { passwordHash: _, ...safeUser } = stored.user;
  return { user: safeUser, accessToken, refreshToken: newRefreshToken };
}

export async function logout(rawToken: string) {
  if (!rawToken) return;
  const hash = crypto.createHash('sha256').update(rawToken).digest('hex');
  await prisma.refreshToken.deleteMany({ where: { tokenHash: hash } });
}

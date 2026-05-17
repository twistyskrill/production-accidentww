import { Request, Response, NextFunction } from 'express';
import { AppError } from './errorHandler';

export function requireRole(...roles: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) throw new AppError(401, 'Требуется авторизация');
    if (!roles.includes(req.user.role)) throw new AppError(403, 'Недостаточно прав');
    next();
  };
}

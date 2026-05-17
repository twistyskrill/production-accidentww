import { Router, Request, Response, NextFunction } from 'express';
import * as authService from '../services/auth';
import { REFRESH_COOKIE_NAME, setRefreshCookie } from '../services/auth';
import { authenticate } from '../middleware/authenticate';

const router = Router();

router.post('/register', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password, name } = req.body as { email: string; password: string; name?: string };

    if (!email || !password) return res.status(400).json({ error: 'Email и пароль обязательны' });
    if (password.length < 6) return res.status(400).json({ error: 'Пароль минимум 6 символов' });

    const { user, accessToken, refreshToken } = await authService.register(email, password, name);
    setRefreshCookie(res, refreshToken);
    return res.status(201).json({ user, accessToken });
  } catch (err) {
    return next(err);
  }
});

router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body as { email: string; password: string };

    if (!email || !password) return res.status(400).json({ error: 'Email и пароль обязательны' });

    const { user, accessToken, refreshToken } = await authService.login(email, password);
    setRefreshCookie(res, refreshToken);
    return res.json({ user, accessToken });
  } catch (err) {
    return next(err);
  }
});

router.post('/refresh', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rawToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    if (!rawToken) return res.status(401).json({ error: 'Нет refresh токена' });

    const { user, accessToken, refreshToken } = await authService.refresh(rawToken);
    setRefreshCookie(res, refreshToken);
    return res.json({ user, accessToken });
  } catch (err) {
    return next(err);
  }
});

router.post('/logout', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rawToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    if (rawToken) await authService.logout(rawToken);
    res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/auth' });
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

export default router;

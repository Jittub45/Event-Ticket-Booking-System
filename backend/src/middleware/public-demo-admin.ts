import { RequestHandler } from 'express';
import { dataSource } from '../database/data-source';
import { User } from '../entities/user.entity';

export const PUBLIC_DEMO_ADMIN_EMAIL = 'demo.admin@evently.example';
export const PUBLIC_DEMO_ADMIN_PASSWORD = 'EventlyDemoAdmin2026!';

declare global {
  namespace Express {
    interface Request {
      publicDemoAdmin?: boolean;
    }
  }
}

const limit = 30;
const windowMs = 15 * 60_000;
const windows = new Map<number, { start: number; count: number }>();

export const markPublicDemoAdmin: RequestHandler = async (request, response, next) => {
  if (process.env.PUBLIC_DEMO_ADMIN_ENABLED !== 'true') return next();
  const id = request.authenticatedUser?.id;
  if (!id) return next();
  try {
    const user = await dataSource.getRepository(User).findOneBy({ id });
    if (user?.email !== PUBLIC_DEMO_ADMIN_EMAIL) return next();
    request.publicDemoAdmin = true;
    const now = Date.now();
    const current = windows.get(id);
    const entry = !current || now - current.start >= windowMs
      ? { start: now, count: 1 }
      : { start: current.start, count: current.count + 1 };
    windows.set(id, entry);
    if (entry.count > limit) {
      response.setHeader('Retry-After', String(Math.ceil((entry.start + windowMs - now) / 1000)));
      response.status(429).json({ error: 'Demo administrator request limit reached. Try again shortly.' });
      return;
    }
    next();
  } catch (error) {
    next(error);
  }
};

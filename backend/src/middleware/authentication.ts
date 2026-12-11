import { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';

export type UserRole = 'customer' | 'admin';

export interface AuthenticatedUser {
  id: number;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      authenticatedUser?: AuthenticatedUser;
    }
  }
}

const unauthorized = { error: 'Authentication required.' };

export function authenticate(secret: string): RequestHandler {
  return (request, response, next) => {
    const authorization = request.header('Authorization');
    const match = /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/.exec(authorization ?? '');
    if (!match) {
      response.status(401).json(unauthorized);
      return;
    }

    try {
      const payload = jwt.verify(match[1], secret, { algorithms: ['HS256'] });
      if (
        typeof payload === 'string' ||
        !Number.isSafeInteger(payload.id) ||
        payload.id <= 0 ||
        (payload.role !== 'customer' && payload.role !== 'admin')
      ) {
        response.status(401).json(unauthorized);
        return;
      }

      request.authenticatedUser = { id: payload.id, role: payload.role };
      next();
    } catch {
      response.status(401).json(unauthorized);
    }
  };
}

export function requireRole(role: UserRole): RequestHandler {
  return (request, response, next) => {
    if (!request.authenticatedUser) {
      response.status(401).json(unauthorized);
      return;
    }
    if (request.authenticatedUser.role !== role) {
      response.status(403).json({ error: 'Forbidden.' });
      return;
    }
    next();
  };
}

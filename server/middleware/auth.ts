import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import type { Request, Response, NextFunction } from 'express';
import { db } from '../db.ts';

const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');

export interface AuthUserPayload {
  id: number;
  email: string;
  role: 'student' | 'admin';
  name: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUserPayload;
}

export function signAuthToken(payload: AuthUserPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '12h' });
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Invalid authentication token.' });
    return;
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as AuthUserPayload;
    const userRow = db
      .prepare('SELECT id, email, role, name FROM users WHERE id = ?')
      .get(decoded.id) as { id: number; email: string; role: 'student' | 'admin'; name: string } | undefined;

    if (!userRow) {
      res.status(401).json({ error: 'Account no longer exists.' });
      return;
    }

    req.user = userRow;
    next();
  } catch {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
  }
}

export function optionalAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    if (token) {
      try {
        const decoded = jwt.verify(token, JWT_SECRET) as AuthUserPayload;
        const userRow = db
          .prepare('SELECT id, email, role, name FROM users WHERE id = ?')
          .get(decoded.id) as { id: number; email: string; role: 'student' | 'admin'; name: string } | undefined;
        if (userRow) {
          req.user = userRow;
        }
      } catch {
        // Ignore invalid optional tokens on public routes
      }
    }
  }
  next();
}

export function requireRole(...roles: Array<'student' | 'admin'>) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: 'You do not have permission to perform this action.' });
      return;
    }
    next();
  };
}

import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { HttpError } from '../lib/http-error.js';

export const ROLES = ['admin', 'staff'] as const;
export type Role = (typeof ROLES)[number];

/** JWT payload, available as `req.user` after `authenticate`. */
export interface AuthUser {
  userId: string;
  email: string;
  role: Role;
}

export function authenticate(req: Request, _res: Response, next: NextFunction) {
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if (!token) throw new HttpError(401, 'Access token missing or malformed');

  try {
    req.user = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] }) as AuthUser;
  } catch {
    throw new HttpError(401, 'Invalid or expired token');
  }
  next();
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  if (req.user?.role !== 'admin') throw new HttpError(403, 'Admin access required');
  next();
}

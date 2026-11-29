import type { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import type { RowDataPacket } from 'mysql2';
import { z } from 'zod';
import { config } from '../config/env.js';
import { pool } from '../db.js';
import { HttpError } from '../lib/http-error.js';
import { verifyPassword } from '../lib/password.js';
import type { AuthUser, Role } from '../middlewares/auth.middleware.js';

interface UserRow extends RowDataPacket {
  id: string;
  name: string;
  email: string;
  role: Role;
  password: string;
}

const loginSchema = z.object({
  email: z.string().trim().min(1),
  password: z.string().min(1),
});

export async function login(req: Request, res: Response) {
  const { email, password } = loginSchema.parse(req.body ?? {});

  const [rows] = await pool.execute<UserRow[]>(
    'SELECT id, name, email, role, password FROM users WHERE email = ?',
    [email],
  );
  const user = rows[0];
  if (!user || !(await verifyPassword(password, user.password))) {
    throw new HttpError(401, 'Invalid email or password');
  }

  const payload: AuthUser = { userId: user.id, email: user.email, role: user.role };
  const token = jwt.sign(payload, config.jwtSecret, { expiresIn: '7d' });

  res.json({
    message: 'Login successful',
    user: { id: user.id, name: user.name, email: user.email, role: user.role, token },
  });
}

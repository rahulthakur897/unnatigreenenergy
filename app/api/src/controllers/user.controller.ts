import { randomUUID } from 'node:crypto';
import type { Request, Response } from 'express';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import { z } from 'zod';
import { pool } from '../db.js';
import { HttpError } from '../lib/http-error.js';
import { hashPassword } from '../lib/password.js';
import { ROLES } from '../middlewares/auth.middleware.js';

// Never select `password`.
const USER_COLUMNS = 'id, name, email, role, created_at AS createdAt';

const userFields = {
  name: z.string().trim().min(1),
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(8),
};

export const createUserSchema = z.object({ ...userFields, role: z.enum(ROLES).default('staff') });
// No default role here, so an update that omits `role` leaves it unchanged.
const updateUserSchema = z.object({ ...userFields, role: z.enum(ROLES) }).partial();

const isDuplicateEmail = (error: unknown) => (error as { code?: string }).code === 'ER_DUP_ENTRY';

async function findUser(id: string) {
  const [rows] = await pool.execute<RowDataPacket[]>(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`, [id]);
  if (!rows[0]) throw new HttpError(404, 'User not found');
  return rows[0];
}

/** Inserts a user and returns its id. Also used by scripts/create-admin.ts. */
export async function insertUser(input: z.output<typeof createUserSchema>): Promise<string> {
  const id = randomUUID();
  try {
    await pool.execute('INSERT INTO users (id, name, email, password, role) VALUES (?, ?, ?, ?, ?)', [
      id,
      input.name,
      input.email,
      await hashPassword(input.password),
      input.role,
    ]);
  } catch (error) {
    if (isDuplicateEmail(error)) throw new HttpError(409, 'A user with this email already exists');
    throw error;
  }
  return id;
}

export async function createUser(req: Request, res: Response) {
  const id = await insertUser(createUserSchema.parse(req.body ?? {}));
  res.status(201).json({ message: 'User created successfully', user: await findUser(id) });
}

export async function getAllUsers(_req: Request, res: Response) {
  const [rows] = await pool.query<RowDataPacket[]>(`SELECT ${USER_COLUMNS} FROM users ORDER BY created_at`);
  res.json(rows);
}

export async function getUserById(req: Request<{ id: string }>, res: Response) {
  res.json(await findUser(req.params.id));
}

export async function updateUser(req: Request<{ id: string }>, res: Response) {
  const { id } = req.params;
  const { password, ...fields } = updateUserSchema.parse(req.body ?? {});

  // Keys come from the schema (unknown keys are stripped), so they are safe column names.
  const changes = Object.entries(fields).filter(([, value]) => value !== undefined);
  if (password) changes.push(['password', await hashPassword(password)]);
  if (changes.length === 0) throw new HttpError(400, 'Nothing to update');

  await findUser(id);
  try {
    await pool.execute(`UPDATE users SET ${changes.map(([column]) => `${column} = ?`).join(', ')} WHERE id = ?`, [
      ...changes.map(([, value]) => value),
      id,
    ]);
  } catch (error) {
    if (isDuplicateEmail(error)) throw new HttpError(409, 'A user with this email already exists');
    throw error;
  }
  res.json({ message: 'User updated successfully', user: await findUser(id) });
}

export async function deleteUser(req: Request<{ id: string }>, res: Response) {
  const { id } = req.params;
  if (id === req.user?.userId) throw new HttpError(400, 'You cannot delete your own account');

  const [result] = await pool.execute<ResultSetHeader>('DELETE FROM users WHERE id = ?', [id]);
  if (result.affectedRows === 0) throw new HttpError(404, 'User not found');
  res.json({ message: 'User deleted successfully' });
}

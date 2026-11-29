// Creates an admin login (the users table starts empty, and /api/users needs an admin token).
// Usage: npm run create-admin -- <email> <password> [name]
import { z } from 'zod';
import { createUserSchema, insertUser } from '../controllers/user.controller.js';
import { pool } from '../db.js';

const [email, password, name = 'Administrator'] = process.argv.slice(2);
if (!email || !password) {
  console.error('Usage: npm run create-admin -- <email> <password> [name]');
  process.exit(1);
}

try {
  await insertUser(createUserSchema.parse({ name, email, password, role: 'admin' }));
  console.log(`Admin ${email} created.`);
} catch (error) {
  console.error(error instanceof z.ZodError ? z.prettifyError(error) : error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await pool.end();
}

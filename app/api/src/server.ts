import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { config } from './config/env.js';
import { pool } from './db.js';
import { HttpError } from './lib/http-error.js';
import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', async (_req, res) => {
  await pool.query('SELECT 1');
  res.json({ status: 'ok', database: 'connected' });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);

// Express 5 forwards errors thrown in async handlers here.
app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: error.message });
  } else if (error instanceof z.ZodError) {
    res.status(400).json({ error: z.prettifyError(error) });
  } else if (error instanceof SyntaxError) {
    res.status(400).json({ error: 'Request body is not valid JSON' });
  } else {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

try {
  await pool.query('SELECT 1');
  console.log(`Connected to MySQL database "${config.db.database}" on ${config.db.host}:${config.db.port}`);
} catch (error) {
  console.error('Failed to connect to the database:', error);
  process.exit(1);
}

app.listen(config.port, () => {
  console.log(`API listening on http://localhost:${config.port}`);
});

import mysql from 'mysql2/promise';
import { config } from './config/env.js';

export const pool = mysql.createPool({
  ...config.db,
  connectionLimit: 10,
  // DATETIME columns hold UTC (the MySQL server runs in UTC).
  timezone: 'Z',
});

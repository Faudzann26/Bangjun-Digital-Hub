import { Router } from 'express';
import Joi from 'joi';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { pool } from '../db.js';
import { config } from '../config.js';
import { ah, validate, AppError } from '../middleware.js';

const r = Router();
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false,
  message: { error: { code: 'TOO_MANY_REQUESTS', message: 'Terlalu banyak percobaan login. Coba lagi nanti.' } } });

const loginSchema = Joi.object({
  username: Joi.string().trim().max(50).required(),
  password: Joi.string().max(100).required(),
});

r.post('/login', limiter, validate(loginSchema), ah(async (req, res) => {
  const { username, password } = req.body;
  const { rows } = await pool.query('SELECT * FROM users WHERE username = $1', [username]);
  const ok = rows[0] && (await bcrypt.compare(password, rows[0].password_hash));
  if (!ok) throw new AppError(401, 'INVALID_CREDENTIALS', 'Username atau password salah.');
  const token = jwt.sign(
    { sub: rows[0].id, username: rows[0].username, role: rows[0].role },
    config.jwtSecret,
    { expiresIn: '8h' },
  );
  res.json({ data: { token, expiresIn: '8h' } });
}));

export default r;

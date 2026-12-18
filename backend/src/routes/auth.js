
import { Router } from 'express';
import { randomInt, randomUUID } from 'node:crypto';
import Joi from 'joi';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { pool } from '../db.js';
import { config } from '../config.js';
import { ah, validate, AppError } from '../middleware.js';

const r = Router();

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Terlalu banyak percobaan login. Coba lagi nanti.',
    },
  },
});

// Penyimpanan sementara CAPTCHA di memori backend
const captchaStore = new Map();
const CAPTCHA_TTL = 5 * 60 * 1000;

const captchaLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
});

const loginSchema = Joi.object({
  username: Joi.string().trim().max(50).required(),
  password: Joi.string().max(100).required(),
  captchaId: Joi.string().uuid().required(),
  captchaAnswer: Joi.string().pattern(/^\d{1,2}$/).required(),
});

r.get('/captcha', captchaLimiter, (req, res) => {
  const a = randomInt(1, 10);
  const b = randomInt(1, 10);
  const captchaId = randomUUID();

  // Bersihkan CAPTCHA yang sudah kedaluwarsa
  const now = Date.now();
  for (const [id, item] of captchaStore) {
    if (item.expiresAt <= now) captchaStore.delete(id);
  }

  captchaStore.set(captchaId, {
    answer: String(a + b),
    expiresAt: now + CAPTCHA_TTL,
  });

  res.json({
    data: {
      captchaId,
      question: `${a} + ${b} = ?`,
    },
  });
});

r.post('/login', limiter, validate(loginSchema), ah(async (req, res) => {
  const { username, password, captchaId, captchaAnswer } = req.body;

  // CAPTCHA langsung dikonsumsi agar tidak bisa dipakai ulang
  const challenge = captchaStore.get(captchaId);
  captchaStore.delete(captchaId);

  if (!challenge || challenge.expiresAt <= Date.now()) {
    throw new AppError(400, 'CAPTCHA_EXPIRED', 'CAPTCHA kedaluwarsa. Silakan muat soal baru.');
  }

  if (challenge.answer !== captchaAnswer) {
    throw new AppError(400, 'CAPTCHA_INVALID', 'Jawaban CAPTCHA salah. Silakan coba lagi.');
  }

  const { rows } = await pool.query(
    'SELECT * FROM users WHERE username = $1',
    [username],
  );

  const ok = rows[0] && (await bcrypt.compare(password, rows[0].password_hash));

  if (!ok) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Username atau password salah.');
  }

  const token = jwt.sign(
    { sub: rows[0].id, username: rows[0].username, role: rows[0].role },
    config.jwtSecret,
    { expiresIn: '8h' },
  );

  res.json({ data: { token, expiresIn: '8h' } });
}));

export default r;

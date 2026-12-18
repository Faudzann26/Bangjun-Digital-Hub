import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { pool } from './db.js';
import { config } from './config.js';
import { ah, errorHandler, notFound, AppError } from './middleware.js';
import auth from './routes/auth.js';
import menu from './routes/menu.js';
import orders from './routes/orders.js';
import chat from './routes/chat.js';
import reports from './routes/reports.js';

const app = express();
app.set('trust proxy', 1); // di belakang proxy Render/Netlify
app.use(helmet());
app.use(cors({ origin: (o, cb) => cb(null, !o || config.corsOrigins.includes(o)) }));
app.use(express.json({ limit: '50kb' }));
app.use('/api/', rateLimit({ windowMs: 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false,
  skip: (req) => req.path.startsWith('/v1/orders/stream'),
  handler: (_q, _s, next) => next(new AppError(429, 'TOO_MANY_REQUESTS', 'Terlalu banyak permintaan. Coba lagi sebentar lagi.')) }));

const v1 = express.Router();
v1.get('/health', ah(async (_req, res) => {
  await pool.query('SELECT 1');
  res.json({ data: { status: 'ok' } });
}));
v1.use('/auth', auth);
v1.use('/menu', menu);
v1.use('/orders', orders);
v1.use('/chat', chat);
v1.use('/reports', reports);
app.use('/api/v1', v1);

app.use(notFound);
app.use(errorHandler);
export default app;

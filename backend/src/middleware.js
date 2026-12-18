import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { config } from './config.js';

export class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    Object.assign(this, { status, code, details });
  }
}

export const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Pesan validasi Joi dalam bahasa Indonesia ({{#label}} = nama field)
const MESSAGES = {
  'any.required': '{{#label}} wajib diisi',
  'any.only': '{{#label}} harus salah satu dari: {{#valids}}',
  'string.base': '{{#label}} harus berupa teks',
  'string.empty': '{{#label}} tidak boleh kosong',
  'string.min': '{{#label}} minimal {{#limit}} karakter',
  'string.max': '{{#label}} maksimal {{#limit}} karakter',
  'string.guid': '{{#label}} bukan ID yang valid',
  'string.pattern.base': '{{#label}} formatnya tidak sesuai',
  'number.base': '{{#label}} harus berupa angka',
  'number.integer': '{{#label}} harus berupa bilangan bulat',
  'number.min': '{{#label}} minimal {{#limit}}',
  'number.max': '{{#label}} maksimal {{#limit}}',
  'boolean.base': '{{#label}} harus berupa true atau false',
  'array.base': '{{#label}} harus berupa daftar',
  'array.min': '{{#label}} minimal berisi {{#limit}} item',
  'array.max': '{{#label}} maksimal berisi {{#limit}} item',
  'date.base': '{{#label}} bukan tanggal yang valid',
  'object.base': 'Data yang dikirim harus berupa objek',
  'object.min': 'Isi minimal satu field yang ingin diubah',
};

/** Validasi req[src] dengan skema Joi; input tidak dikenal dibuang. */
export const validate = (schema, src = 'body') => (req, _res, next) => {
  const { value, error } = schema.validate(req[src], {
    abortEarly: false, stripUnknown: true, messages: MESSAGES, errors: { wrap: { label: false } },
  });
  if (error) {
    return next(new AppError(400, 'VALIDATION_ERROR', 'Data yang dikirim tidak valid.',
      error.details.map((d) => ({ field: d.path.join('.'), message: d.message }))));
  }
  req[src] = value;
  next();
};

const safeEq = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

export const requireAdmin = (req, _res, next) => {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : req.allowQueryToken ? req.query.token : null;
  try {
    const user = jwt.verify(token, config.jwtSecret);
    if (user.role !== 'admin') throw new Error('bukan admin');
    req.user = user;
    next();
  } catch {
    next(new AppError(401, 'UNAUTHORIZED', 'Silakan login terlebih dahulu.'));
  }
};

/** Admin (JWT) atau layanan internal tim DS (header X-API-Key). */
export const adminOrService = (req, res, next) => {
  const key = req.headers['x-api-key'];
  if (config.serviceApiKey && key && safeEq(key, config.serviceApiKey)) return next();
  requireAdmin(req, res, next);
};

export const notFound = (_req, _res, next) => next(new AppError(404, 'NOT_FOUND', 'Endpoint tidak ditemukan.'));

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, _req, res, _next) => {
  if (err.type === 'entity.parse.failed') err = new AppError(400, 'INVALID_JSON', 'Format JSON tidak valid.');
  if (err.code === '22P02') err = new AppError(400, 'VALIDATION_ERROR', 'Format parameter atau ID tidak valid.');
  if (err.code === 'ECONNREFUSED' || err.code === '57P01') {
    console.error(err);
    err = new AppError(503, 'DB_UNAVAILABLE', 'Database sedang tidak dapat diakses. Coba lagi nanti.');
  }
  if (!(err instanceof AppError)) {
    console.error(err);
    err = new AppError(500, 'INTERNAL_ERROR', 'Terjadi kesalahan pada server. Coba lagi nanti.');
  }
  res.status(err.status).json({ error: { code: err.code, message: err.message, details: err.details } });
};

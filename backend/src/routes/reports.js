import { Router } from 'express';
import Joi from 'joi';
import { pool } from '../db.js';
import { config, TZ } from '../config.js';
import { ah, validate, requireAdmin, adminOrService, AppError } from '../middleware.js';
import { callUpstream } from '../upstream.js';

const r = Router();
const DAY = `(o.created_at AT TIME ZONE '${TZ}')::date`;

const summarySchema = Joi.object({ month: Joi.string().pattern(/^\d{4}-(0[1-9]|1[0-2])$/) }); // YYYY-MM
const dailySchema = Joi.object({
  from: Joi.date().iso().raw().required(),
  to: Joi.date().iso().raw().required(),
});
const forecastSchema = Joi.object({
  date: Joi.string().trim().min(4).required(),
  items: Joi.array().items(Joi.object({
    name: Joi.string().trim().required(),
    unit: Joi.string().trim().required(),
    predicted: Joi.number().min(0).required(),
  })).min(1).required(),
}).unknown(true);

// Rekap omzet bulanan dalam zona waktu Asia/Makassar (WITA).
// Memisahkan total pesanan, pesanan terbayar, omzet (dari transaksi terbayar), dan rata-rata nilai pesanan.
r.get('/summary', requireAdmin, validate(summarySchema, 'query'), ah(async (req, res) => {
  const month = req.query.month ?? new Date().toLocaleDateString('sv-SE', { timeZone: TZ }).slice(0, 7);
  const monthCond = `to_char(${DAY}, 'YYYY-MM') = $1`;
  const paidCond = `o.payment_status = 'paid' AND ${monthCond}`;

  const { rows: [t] } = await pool.query(
    `SELECT COUNT(*)::int AS total_orders,
            COUNT(*) FILTER (WHERE o.payment_status = 'paid')::int AS paid_orders,
            COALESCE(SUM(o.total) FILTER (WHERE o.payment_status = 'paid'), 0)::int AS revenue
     FROM orders o WHERE ${monthCond}`,
    [month],
  );
  const { rows: top } = await pool.query(
    `SELECT oi.name, SUM(oi.qty)::int AS qty, SUM(oi.qty * oi.price)::int AS revenue
     FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE ${paidCond}
     GROUP BY oi.name ORDER BY qty DESC LIMIT 5`,
    [month],
  );
  const { rows: daily } = await pool.query(
    `SELECT to_char(${DAY}, 'YYYY-MM-DD') AS date,
            COUNT(*)::int AS orders,
            COALESCE(SUM(o.total), 0)::int AS revenue
     FROM orders o
     WHERE ${paidCond}
     GROUP BY 1 ORDER BY 1`,
    [month],
  );

  const averageOrderValue = t.paid_orders > 0 ? Math.round(t.revenue / t.paid_orders) : 0;
  res.json({
    data: {
      month,
      timezone: TZ,
      totalOrders: t.total_orders,
      paidOrders: t.paid_orders,
      orders: t.paid_orders,
      revenue: t.revenue,
      averageOrderValue,
      topItems: top,
      daily,
    },
  });
}));

// Data harian per menu untuk model forecasting tim DS (zona waktu WITA, hanya pesanan terbayar).
// Bisa diakses dengan JWT admin atau X-API-Key.
r.get('/daily-sales', adminOrService, validate(dailySchema, 'query'), ah(async (req, res) => {
  const { from, to } = req.query;
  if (new Date(from) > new Date(to)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Tanggal awal (from) tidak boleh melebihi tanggal akhir (to).');
  }
  const { rows } = await pool.query(
    `SELECT to_char(${DAY}, 'YYYY-MM-DD') AS date, oi.name AS item, SUM(oi.qty)::int AS qty,
            SUM(oi.qty * oi.price)::int AS revenue
     FROM order_items oi JOIN orders o ON o.id = oi.order_id
     WHERE o.payment_status = 'paid' AND ${DAY} BETWEEN $1::date AND $2::date
     GROUP BY 1, 2 ORDER BY 1, 2`,
    [from, to],
  );
  res.json({ data: rows });
}));

// Prediksi stok besok dari layanan DS. Jika layanan mati atau format salah, balas error jelas.
r.get('/forecast', requireAdmin, ah(async (_req, res) => {
  const raw = await callUpstream('DS', config.ds, '/forecast', { method: 'GET' });
  const { value, error } = forecastSchema.validate(raw, { abortEarly: false });
  if (error) {
    throw new AppError(503, 'DS_UNAVAILABLE', 'Format hasil prediksi dari layanan Data Science tidak sesuai.');
  }
  res.json({ data: value });
}));

export default r;

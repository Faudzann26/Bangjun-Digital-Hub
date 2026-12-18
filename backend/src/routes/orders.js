import { Router } from 'express';
import { EventEmitter } from 'node:events';
import { createHash, randomUUID } from 'node:crypto';
import Joi from 'joi';
import { pool, tx } from '../db.js';
import { STATUSES, PAYMENT_METHODS, SAUCES, TZ } from '../config.js';
import { ah, validate, requireAdmin, AppError } from '../middleware.js';

const r = Router();
const bus = new EventEmitter();

const code = (id) => `BJ-${String(id).padStart(3, '0')}`;

const toOrder = (o) => ({
  id: o.id,
  code: code(o.id),
  trackingToken: o.tracking_token,
  tableNo: o.table_no,
  note: o.note,
  total: o.total,
  status: o.status,
  paid: o.payment_status === 'paid',
  paymentStatus: o.payment_status,
  paymentMethod: o.payment_method,
  paidAt: o.paid_at,
  verifiedBy: o.verified_by_name ?? null,
  createdAt: o.created_at,
  items: o.items,
});

// Proyeksi publik untuk pelacakan pelanggan: tanpa internal DB id maupun identitas admin.
const toPublicTrack = (o) => ({
  code: code(o.id),
  trackingToken: o.tracking_token,
  tableNo: o.table_no,
  note: o.note,
  total: o.total,
  status: o.status,
  paymentStatus: o.payment_status,
  paymentMethod: o.payment_method,
  paidAt: o.paid_at,
  createdAt: o.created_at,
  items: o.items,
});

const SELECT = `
  SELECT o.*, COALESCE(json_agg(json_build_object('menuItemId', oi.menu_item_id, 'name', oi.name,
    'price', oi.price, 'qty', oi.qty, 'sauce', oi.sauce) ORDER BY oi.id)
    FILTER (WHERE oi.id IS NOT NULL), '[]') AS items
  FROM orders o LEFT JOIN order_items oi ON oi.order_id = o.id`;

const createSchema = Joi.object({
  tableNo: Joi.number().integer().min(1).max(99).required(),
  note: Joi.string().trim().allow('').max(120).default(''),
  paymentMethod: Joi.string().valid(...PAYMENT_METHODS).default('cash'),
  clientRequestId: Joi.string().uuid(),
  items: Joi.array().min(1).max(30).items(Joi.object({
    menuItemId: Joi.number().integer().positive().required(),
    qty: Joi.number().integer().min(1).max(20).required(),
    sauce: Joi.string().valid(...SAUCES),
  })).required().messages({ 'array.min': 'Keranjang masih kosong. Pilih minimal satu menu.' }),
});

const listSchema = Joi.object({
  status: Joi.string().valid(...STATUSES),
  date: Joi.date().iso().raw(), // YYYY-MM-DD; default hari ini (WITA)
});
const idSchema = Joi.object({ id: Joi.number().integer().positive().required() });
const tokenSchema = Joi.object({ token: Joi.string().uuid().required() });
const statusSchema = Joi.object({ status: Joi.string().valid(...STATUSES).required() });
const paymentSchema = Joi.object({
  paymentMethod: Joi.string().valid(...PAYMENT_METHODS),
});

function hashOrderPayload({ tableNo, note, paymentMethod, items }) {
  const canonical = {
    tableNo,
    note,
    paymentMethod,
    items: items.map((i) => ({ menuItemId: i.menuItemId, qty: i.qty, sauce: i.sauce ?? null })),
  };
  return createHash('sha256').update(JSON.stringify(canonical)).digest('hex');
}

// Pelanggan membuat pesanan. Total dihitung server dari harga di database, bukan dari input klien.
r.post('/', validate(createSchema), ah(async (req, res) => {
  const { tableNo, note, paymentMethod, clientRequestId, items } = req.body;
  const requestHash = clientRequestId ? hashOrderPayload({ tableNo, note, paymentMethod, items }) : null;

  const findExistingByRequest = async (db) => {
    const { rows: existing } = await db.query(
      `${SELECT} WHERE o.client_request_id = $1 GROUP BY o.id`,
      [clientRequestId],
    );
    if (!existing[0]) return null;
    if (existing[0].client_request_hash !== requestHash) {
      throw new AppError(409, 'IDEMPOTENCY_CONFLICT', 'Permintaan duplikat dengan isi pesanan yang berbeda.');
    }
    return { created: false, order: toOrder(existing[0]) };
  };

  let result;
  try {
    result = await tx(async (db) => {
      if (clientRequestId) {
        const hit = await findExistingByRequest(db);
        if (hit) return hit;
      }

      const ids = [...new Set(items.map((i) => i.menuItemId))];
      const { rows: menu } = await db.query('SELECT * FROM menu_items WHERE id = ANY($1)', [ids]);
      const byId = new Map(menu.map((m) => [m.id, m]));
      const lines = items.map((i) => {
        const m = byId.get(i.menuItemId);
        if (!m) throw new AppError(400, 'MENU_NOT_FOUND', `Menu dengan id ${i.menuItemId} tidak ditemukan.`);
        if (!m.available) throw new AppError(409, 'MENU_UNAVAILABLE', `${m.name} sedang habis.`);
        if (m.has_sauce && !i.sauce) throw new AppError(400, 'VALIDATION_ERROR', `Pilih saus untuk ${m.name}.`);
        return { m, qty: i.qty, sauce: m.has_sauce ? i.sauce : null };
      });
      const total = lines.reduce((a, l) => a + l.m.price * l.qty, 0);
      const trackingToken = randomUUID();
      const { rows } = await db.query(
        `INSERT INTO orders (tracking_token, table_no, note, total, payment_status, payment_method, paid, client_request_id, client_request_hash)
         VALUES ($1,$2,$3,$4,'pending',$5,FALSE,$6,$7) RETURNING *`,
        [trackingToken, tableNo, note, total, paymentMethod, clientRequestId ?? null, requestHash],
      );
      for (const l of lines) {
        await db.query(
          'INSERT INTO order_items (order_id, menu_item_id, name, price, qty, sauce) VALUES ($1,$2,$3,$4,$5,$6)',
          [rows[0].id, l.m.id, l.m.name, l.m.price, l.qty, l.sauce],
        );
      }
      const { rows: full } = await db.query(`${SELECT} WHERE o.id = $1 GROUP BY o.id`, [rows[0].id]);
      return { created: true, order: toOrder(full[0]) };
    });
  } catch (e) {
    if (e.code === '23505' && clientRequestId) {
      const hit = await findExistingByRequest(pool);
      if (hit) {
        return res.status(200).json({ data: hit.order });
      }
    }
    throw e;
  }

  if (result.created) {
    bus.emit('order', { type: 'created', order: result.order });
    return res.status(201).json({ data: result.order });
  }
  return res.status(200).json({ data: result.order });
}));

// Dasbor kasir/dapur: daftar pesanan hari ini (WITA)
r.get('/', requireAdmin, validate(listSchema, 'query'), ah(async (req, res) => {
  const { status, date } = req.query;
  const { rows } = await pool.query(
    `${SELECT}
     WHERE (o.created_at AT TIME ZONE '${TZ}')::date = COALESCE($1::date, (now() AT TIME ZONE '${TZ}')::date)
       AND ($2::text IS NULL OR o.status = $2)
     GROUP BY o.id ORDER BY o.created_at`, [date ?? null, status ?? null]);
  res.json({ data: rows.map(toOrder) });
}));

// Pesanan baru masuk secara real-time (Server-Sent Events). EventSource tidak bisa kirim header,
// jadi token JWT boleh lewat ?token=
r.get('/stream', (req, _res, next) => { req.allowQueryToken = true; next(); }, requireAdmin, (req, res) => {
  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
  res.flushHeaders();
  res.write('retry: 3000\n\n');
  const send = (e) => res.write(`event: ${e.type}\ndata: ${JSON.stringify(e.order)}\n\n`);
  bus.on('order', send);
  const ping = setInterval(() => res.write(': ping\n\n'), 25000);
  req.on('close', () => { clearInterval(ping); bus.off('order', send); });
});

// Pelanggan memantau status pesanannya memakai tracking token UUID yang tidak dapat ditebak
r.get('/track/:token', validate(tokenSchema, 'params'), ah(async (req, res) => {
  const { rows } = await pool.query(
    `${SELECT} WHERE o.tracking_token = $1 GROUP BY o.id`,
    [req.params.token],
  );
  if (!rows[0]) throw new AppError(404, 'NOT_FOUND', 'Pesanan tidak ditemukan.');
  res.json({ data: toPublicTrack(rows[0]) });
}));

// Detail pesanan per ID hanya untuk admin (mencegah enumerasi ID berurutan oleh publik)
r.get('/:id', requireAdmin, validate(idSchema, 'params'), ah(async (req, res) => {
  const { rows } = await pool.query(`${SELECT} WHERE o.id = $1 GROUP BY o.id`, [req.params.id]);
  if (!rows[0]) throw new AppError(404, 'NOT_FOUND', 'Pesanan tidak ditemukan.');
  res.json({ data: toOrder(rows[0]) });
}));

// Verifikasi pembayaran manual oleh kasir (cash atau QRIS statis)
r.patch('/:id/payment', requireAdmin, validate(idSchema, 'params'), validate(paymentSchema), ah(async (req, res) => {
  const { id } = req.params;
  const { paymentMethod } = req.body;
  const verifierName = req.user.username ?? 'admin';
  const verifierId = Number.isInteger(req.user.sub) ? req.user.sub : null;

  const { rows } = await pool.query(
    `UPDATE orders
     SET payment_status = 'paid',
         paid = TRUE,
         paid_at = now(),
         verified_by = $1,
         verified_by_name = $2,
         payment_method = COALESCE($3, payment_method, 'cash')
     WHERE id = $4 AND payment_status = 'pending'
     RETURNING id`,
    [verifierId, verifierName, paymentMethod ?? null, id],
  );

  if (!rows[0]) {
    const exists = await pool.query('SELECT payment_status FROM orders WHERE id = $1', [id]);
    if (!exists.rowCount) throw new AppError(404, 'NOT_FOUND', 'Pesanan tidak ditemukan.');
    throw new AppError(409, 'ALREADY_PAID', 'Pembayaran pesanan ini sudah diverifikasi sebelumnya.');
  }

  const { rows: full } = await pool.query(`${SELECT} WHERE o.id = $1 GROUP BY o.id`, [id]);
  const order = toOrder(full[0]);
  bus.emit('order', { type: 'updated', order });
  res.json({ data: order });
}));

// Transisi status produksi: baru -> diproses (wajib sudah diverifikasi bayar) -> siap -> selesai
const NEXT = { baru: 'diproses', diproses: 'siap', siap: 'selesai' };
r.patch('/:id/status', requireAdmin, validate(idSchema, 'params'), validate(statusSchema), ah(async (req, res) => {
  const { id } = req.params, { status } = req.body;
  const prev = Object.keys(NEXT).find((k) => NEXT[k] === status);
  if (!prev) throw new AppError(409, 'INVALID_TRANSITION', 'Status hanya bisa maju: baru, diproses, siap, selesai.');

  const { rows: current } = await pool.query('SELECT id, status, payment_status FROM orders WHERE id = $1', [id]);
  if (!current[0]) throw new AppError(404, 'NOT_FOUND', 'Pesanan tidak ditemukan.');
  if (current[0].status !== prev) {
    throw new AppError(409, 'INVALID_TRANSITION', `Pesanan belum berstatus ${prev}, jadi tidak bisa menjadi ${status}.`);
  }
  if (status === 'diproses' && current[0].payment_status !== 'paid') {
    throw new AppError(409, 'PAYMENT_REQUIRED', 'Pembayaran belum diverifikasi kasir. Verifikasi pembayaran terlebih dahulu.');
  }

  const { rows } = await pool.query(
    `UPDATE orders SET status = $1
     WHERE id = $2 AND status = $3 AND ($1 <> 'diproses' OR payment_status = 'paid')
     RETURNING id`,
    [status, id, prev],
  );
  if (!rows[0]) {
    throw new AppError(409, 'INVALID_TRANSITION', 'Status pesanan berubah secara bersamaan. Muat ulang antrean.');
  }

  const { rows: full } = await pool.query(`${SELECT} WHERE o.id = $1 GROUP BY o.id`, [id]);
  const order = toOrder(full[0]);
  bus.emit('order', { type: 'updated', order });
  res.json({ data: order });
}));

export default r;

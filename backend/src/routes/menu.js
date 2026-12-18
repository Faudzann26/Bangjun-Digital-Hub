import express, { Router } from 'express';
import Joi from 'joi';
import { pool } from '../db.js';
import { ah, validate, requireAdmin, AppError } from '../middleware.js';

const r = Router();
const toMenu = (m) => ({ id: m.id, name: m.name, price: m.price, category: m.category,
  description: m.description, hasSauce: m.has_sauce, available: m.available,
  imageAt: m.image_at ? new Date(m.image_at).getTime() : null });

const base = {
  name: Joi.string().trim().min(2).max(80),
  price: Joi.number().integer().min(0).max(1000000),
  category: Joi.string().trim().min(1).max(40),
  description: Joi.string().trim().allow('').max(120),
  hasSauce: Joi.boolean(),
  available: Joi.boolean(),
};
const createSchema = Joi.object({ ...base, name: base.name.required(), price: base.price.required(),
  category: base.category.required() });
const updateSchema = Joi.object(base).min(1);
const idSchema = Joi.object({ id: Joi.number().integer().positive().required() });

r.get('/', ah(async (_req, res) => {
  const { rows } = await pool.query('SELECT *, (SELECT updated_at FROM menu_images i WHERE i.menu_id = menu_items.id) AS image_at FROM menu_items ORDER BY category, id');
  res.json({ data: rows.map(toMenu) });
}));

r.post('/', requireAdmin, validate(createSchema), ah(async (req, res) => {
  const b = req.body;
  const { rows } = await pool.query(
    `INSERT INTO menu_items (name, price, category, description, has_sauce, available)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *, (SELECT updated_at FROM menu_images i WHERE i.menu_id = menu_items.id) AS image_at`,
    [b.name, b.price, b.category, b.description ?? '', b.hasSauce ?? false, b.available ?? true]);
  res.status(201).json({ data: toMenu(rows[0]) });
}));

r.patch('/:id', requireAdmin, validate(idSchema, 'params'), validate(updateSchema), ah(async (req, res) => {
  const cols = { name: 'name', price: 'price', category: 'category', description: 'description',
    hasSauce: 'has_sauce', available: 'available' };
  const keys = Object.keys(req.body);
  const sets = keys.map((k, i) => `${cols[k]} = $${i + 1}`);
  const { rows } = await pool.query(
    `UPDATE menu_items SET ${sets.join(', ')} WHERE id = $${keys.length + 1} RETURNING *, (SELECT updated_at FROM menu_images i WHERE i.menu_id = menu_items.id) AS image_at`,
    [...keys.map((k) => req.body[k]), req.params.id]);
  if (!rows[0]) throw new AppError(404, 'NOT_FOUND', 'Menu tidak ditemukan.');
  res.json({ data: toMenu(rows[0]) });
}));

r.delete('/:id', requireAdmin, validate(idSchema, 'params'), ah(async (req, res) => {
  const { rowCount } = await pool.query('DELETE FROM menu_items WHERE id = $1', [req.params.id]);
  if (!rowCount) throw new AppError(404, 'NOT_FOUND', 'Menu tidak ditemukan.');
  res.status(204).end();
}));

r.get('/:id/image', validate(idSchema, 'params'), ah(async (req, res) => {
  const { rows } = await pool.query('SELECT data FROM menu_images WHERE menu_id = $1', [req.params.id]);
  if (!rows[0]) throw new AppError(404, 'NOT_FOUND', 'Foto tidak ditemukan.');
  res.set('Cross-Origin-Resource-Policy', 'cross-origin'); // frontend beda domain
  res.set('Cache-Control', 'public, max-age=86400');
  res.type('image/jpeg').send(rows[0].data);
}));

r.put('/:id/image', requireAdmin, validate(idSchema, 'params'), express.raw({ type: 'image/jpeg', limit: '500kb' }), ah(async (req, res) => {
  const file = req.body;
  if (!Buffer.isBuffer(file) || file[0] !== 0xff || file[1] !== 0xd8) throw new AppError(400, 'VALIDATION_ERROR', 'Foto harus berformat JPEG.');
  const { rows } = await pool.query(
    `INSERT INTO menu_images (menu_id, data) SELECT id, $2 FROM menu_items WHERE id = $1
     ON CONFLICT (menu_id) DO UPDATE SET data = EXCLUDED.data, updated_at = now() RETURNING updated_at`,
    [req.params.id, file]);
  if (!rows[0]) throw new AppError(404, 'NOT_FOUND', 'Menu tidak ditemukan.');
  res.json({ data: { imageAt: rows[0].updated_at.getTime() } });
}));

r.delete('/:id/image', requireAdmin, validate(idSchema, 'params'), ah(async (req, res) => {
  await pool.query('DELETE FROM menu_images WHERE menu_id = $1', [req.params.id]);
  res.status(204).end();
}));

export default r;

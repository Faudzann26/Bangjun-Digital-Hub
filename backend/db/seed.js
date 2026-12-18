import bcrypt from 'bcryptjs';
import { pool } from '../src/db.js';

// Menu dan harga dari daftar menu asli Kedai Bangjun
const S = true;
const MENU = [
  ['Chicken Katsu + Nasi', 15000, 'Katsu & Pokpok', 'Ayam krispi, pilih saus', S],
  ['Chicken Pokpok + Nasi', 15000, 'Katsu & Pokpok', 'Ayam pokpok, pilih saus', S],
  ['Mix Platter', 25000, 'Katsu & Pokpok', 'Campuran katsu dan pokpok'],
  ['Nasi Goreng Kampung', 15000, 'Nasi Goreng'], ['Nasi Goreng Sosis', 15000, 'Nasi Goreng'],
  ['Nasi Goreng Telur Orak-arik + Telur Mata Sapi', 15000, 'Nasi Goreng'],
  ['Nasi Goreng Gila', 20000, 'Nasi Goreng'], ['Nasi Goreng Belacan', 15000, 'Nasi Goreng'],
  ['Nasi Goreng Katsu', 22000, 'Nasi Goreng'], ['Nasi Goreng Katsu Telur', 26000, 'Nasi Goreng'],
  ['Nasi Goreng Pokpok', 22000, 'Nasi Goreng'], ['Nasi Goreng Pokpok Telur', 26000, 'Nasi Goreng'],
  ['Mie Bangjades', 15000, 'Mie'], ['Mie Goreng Katsu', 20000, 'Mie'], ['Mie Goreng Pokpok', 20000, 'Mie'],
  ['Mie Goreng Telur', 12000, 'Mie'], ['Mie Goreng Nyemek', 12000, 'Mie'],
  ['Nugget', 10000, 'Camilan & Tambahan'], ['Kentang Goreng', 12000, 'Camilan & Tambahan'],
  ['Ekstra Nasi', 5000, 'Camilan & Tambahan'], ['Telur Mata Sapi', 5000, 'Camilan & Tambahan'],
  ['Telur Dadar', 5000, 'Camilan & Tambahan'], ['Ekstra Saus', 3000, 'Camilan & Tambahan'],
];

const { rows } = await pool.query('SELECT COUNT(*)::int AS n FROM menu_items');
if (rows[0].n === 0) {
  for (const [name, price, category, description = '', hasSauce = false] of MENU) {
    await pool.query(
      'INSERT INTO menu_items (name, price, category, description, has_sauce) VALUES ($1,$2,$3,$4,$5)',
      [name, price, category, description, hasSauce]);
  }
  console.log(`${MENU.length} menu dimasukkan.`);
} else console.log('Menu sudah ada, dilewati.');

const user = process.env.ADMIN_USERNAME, pass = process.env.ADMIN_PASSWORD;
if (user && pass) {
  await pool.query(
    `INSERT INTO users (username, password_hash) VALUES ($1,$2)
     ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash`,
    [user, await bcrypt.hash(pass, 10)]);
  console.log(`Admin "${user}" siap.`);
} else console.log('ADMIN_USERNAME/ADMIN_PASSWORD kosong, admin tidak dibuat.');
await pool.end();

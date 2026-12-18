// Mengisi foto sementara untuk menu yang belum punya foto. Foto yang sudah diunggah admin tidak diubah.
import { readFileSync } from 'node:fs';
import { pool } from '../src/db.js';

const dir = new URL('./placeholder-images/', import.meta.url);
const files = JSON.parse(readFileSync(new URL('index.json', dir), 'utf8'));
let n = 0;
for (const [name, file] of Object.entries(files)) {
  const { rowCount } = await pool.query(
    `INSERT INTO menu_images (menu_id, data) SELECT id, $2 FROM menu_items WHERE name = $1
     ON CONFLICT (menu_id) DO NOTHING`, [name, readFileSync(new URL(file, dir))]);
  n += rowCount;
}
console.log(`${n} foto sementara dipasang.`);
await pool.end();

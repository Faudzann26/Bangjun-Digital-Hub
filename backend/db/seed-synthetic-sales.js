/**
 * Script DATA SINTETIS KHUSUS PENGUJIAN PIPELINE DATA SCIENCE (BUKAN DATA PRODUKSI).
 * Hanya dijalankan secara sadar dengan argumen: node db/seed-synthetic-sales.js --confirm-synthetic
 */
import { randomUUID } from 'node:crypto';
import { pool, tx } from '../src/db.js';

if (!process.argv.includes('--confirm-synthetic')) {
  console.error('Dibatalkan: script ini menyisipkan data penjualan sintetis untuk pengujian DS.');
  console.error('Jalankan ulang dengan flag --confirm-synthetic jika Anda yakin berada di lingkungan dev/testing.');
  process.exit(1);
}

await tx(async (db) => {
  const { rows: menu } = await db.query('SELECT id, name, price, has_sauce FROM menu_items WHERE available = TRUE LIMIT 6');
  if (menu.length === 0) throw new Error('Menu kosong. Jalankan npm run db:seed terlebih dahulu.');

  let inserted = 0;
  for (let daysAgo = 14; daysAgo >= 1; daysAgo--) {
    const ordersToday = 3 + (daysAgo % 3);
    for (let k = 0; k < ordersToday; k++) {
      const m = menu[(daysAgo + k) % menu.length];
      const qty = 1 + ((daysAgo + k) % 3);
      const total = m.price * qty;
      const method = (daysAgo + k) % 2 === 0 ? 'qris' : 'cash';
      const { rows } = await db.query(
        `INSERT INTO orders (tracking_token, table_no, note, total, status, paid, payment_status, payment_method, paid_at, verified_by_name, created_at)
         VALUES ($1, $2, '[SYNTHETIC TEST]', $3, 'selesai', TRUE, 'paid', $4, now() - ($5 || ' days')::interval, 'synthetic-seed', now() - ($5 || ' days')::interval)
         RETURNING id`,
        [randomUUID(), ((k % 10) + 1), total, method, daysAgo],
      );
      await db.query(
        'INSERT INTO order_items (order_id, menu_item_id, name, price, qty, sauce) VALUES ($1,$2,$3,$4,$5,$6)',
        [rows[0].id, m.id, m.name, m.price, qty, m.has_sauce ? 'Keju' : null],
      );
      inserted++;
    }
  }
  console.log(`${inserted} transaksi SINTETIS (khusus uji coba DS) berhasil ditambahkan.`);
});

await pool.end();

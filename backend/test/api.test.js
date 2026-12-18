import 'dotenv/config';
import { before, after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';

// Tes menghapus seluruh data, jadi hanya mau jalan di database yang namanya mengandung "test"
const dbUrl = process.env.TEST_DATABASE_URL;
if (!dbUrl || !/test/i.test(new URL(dbUrl).pathname)) {
  console.error('Isi TEST_DATABASE_URL dengan database khusus tes (nama database harus mengandung "test").');
  process.exit(1);
}
Object.assign(process.env, {
  DATABASE_URL: dbUrl, JWT_SECRET: 'rahasia-tes', SERVICE_API_KEY: 'kunci-ds-tes', GENAI_API_URL: '', DS_API_URL: '',
});
const { default: app } = await import('../src/app.js');
const { pool } = await import('../src/db.js');
const { config } = await import('../src/config.js');

let server, token, order1TrackToken;
const listen = () => new Promise((r) => { const s = app.listen(0, () => r(s)); });
const url = (p) => `http://127.0.0.1:${server.address().port}/api/v1${p}`;
async function call(method, path, { body, auth = token, headers = {} } = {}) {
  const res = await fetch(url(path), {
    method,
    headers: { 'content-type': 'application/json', ...(auth ? { authorization: `Bearer ${auth}` } : {}), ...headers },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}
const order = (items, extra = {}) => ({ tableNo: 7, items, ...extra });
const KATSU = 1, NASGOR = 2, NUGGET = 3;
const orderCount = async () => (await pool.query('SELECT COUNT(*)::int n FROM orders')).rows[0].n;

before(async () => {
  await pool.query(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));
  await pool.query(readFileSync(new URL('../db/migrations/001_payment_tracking_idempotency.sql', import.meta.url), 'utf8'));
  await pool.query('TRUNCATE users, menu_items, orders, order_items, chat_history RESTART IDENTITY CASCADE');
  await pool.query(`INSERT INTO menu_items (name, price, category, has_sauce) VALUES
    ('Chicken Katsu + Nasi', 15000, 'Katsu & Pokpok', true), ('Nasi Goreng Gila', 20000, 'Nasi Goreng', false), ('Nugget', 10000, 'Camilan', false)`);
  await pool.query('INSERT INTO users (username, password_hash) VALUES ($1,$2)', ['admin', await bcrypt.hash('rahasia123', 4)]);
  server = await listen();
  token = (await call('POST', '/auth/login', { auth: null, body: { username: 'admin', password: 'rahasia123' } })).body.data.token;
});
after(async () => { server.close(); await pool.end(); });

describe('dasar', () => {
  it('health check', async () => {
    const r = await call('GET', '/health', { auth: null });
    assert.equal(r.status, 200); assert.equal(r.body.data.status, 'ok');
  });
  it('endpoint tidak dikenal -> 404 terstruktur', async () => {
    const r = await call('GET', '/tidak-ada', { auth: null });
    assert.equal(r.status, 404); assert.equal(r.body.error.code, 'NOT_FOUND');
  });
  it('JSON rusak -> 400 INVALID_JSON', async () => {
    const r = await call('POST', '/orders', { auth: null, body: '{rusak' });
    assert.equal(r.status, 400); assert.equal(r.body.error.code, 'INVALID_JSON');
  });
  it('menu publik, menu berisi saus ditandai', async () => {
    const r = await call('GET', '/menu', { auth: null });
    assert.equal(r.status, 200); assert.equal(r.body.data.length, 3);
    assert.equal(r.body.data.find((m) => m.id === KATSU).hasSauce, true);
  });
});

describe('validasi pesanan: input salah ditolak dan tidak ada data tersimpan', () => {
  const cases = [
    ['keranjang kosong', order([]), /Keranjang masih kosong/],
    ['jumlah negatif', order([{ menuItemId: NASGOR, qty: -2 }]), /minimal 1/],
    ['jumlah nol', order([{ menuItemId: NASGOR, qty: 0 }]), /minimal 1/],
    ['jumlah bukan angka', order([{ menuItemId: NASGOR, qty: 'banyak' }]), /harus berupa angka/],
    ['nomor meja 0', { tableNo: 0, items: [{ menuItemId: NASGOR, qty: 1 }] }, /minimal 1/],
    ['tanpa nomor meja', { items: [{ menuItemId: NASGOR, qty: 1 }] }, /wajib diisi/],
    ['item tanpa menuItemId', order([{ qty: 1 }]), /wajib diisi/],
    ['saus tidak dikenal', order([{ menuItemId: KATSU, qty: 1, sauce: 'Kecap Ajaib' }]), /harus salah satu dari/],
    ['metode pembayaran tidak dikenal', order([{ menuItemId: NASGOR, qty: 1 }], { paymentMethod: 'gopay' }), /harus salah satu dari/],
    ['catatan terlalu panjang', order([{ menuItemId: NASGOR, qty: 1 }], { note: 'x'.repeat(121) }), /maksimal 120/],
  ];
  for (const [nama, body, pesan] of cases) {
    it(nama, async () => {
      const r = await call('POST', '/orders', { auth: null, body });
      assert.equal(r.status, 400); assert.equal(r.body.error.code, 'VALIDATION_ERROR');
      assert.match(r.body.error.details.map((d) => d.message).join(' | '), pesan);
    });
  }
  it('menu bersaus tanpa saus -> 400', async () => {
    const r = await call('POST', '/orders', { auth: null, body: order([{ menuItemId: KATSU, qty: 1 }]) });
    assert.equal(r.status, 400); assert.match(r.body.error.message, /Pilih saus/);
  });
  it('menu tidak ada -> 400 MENU_NOT_FOUND', async () => {
    const r = await call('POST', '/orders', { auth: null, body: order([{ menuItemId: 999, qty: 1 }]) });
    assert.equal(r.status, 400); assert.equal(r.body.error.code, 'MENU_NOT_FOUND');
  });
  it('tidak ada pesanan yang tersimpan dari semua penolakan di atas', async () => assert.equal(await orderCount(), 0));
});

describe('pesanan, idempotency, dan tracking token aman', () => {
  it('total dihitung server, trackingToken UUID dibuat, dan idempotency bekerja aman', async () => {
    const reqId = randomUUID();
    const payload = order(
      [{ menuItemId: KATSU, qty: 2, sauce: 'Keju' }, { menuItemId: NASGOR, qty: 1 }],
      { note: 'tanpa sambal', paymentMethod: 'qris', clientRequestId: reqId, total: 1 },
    );
    const r = await call('POST', '/orders', { auth: null, body: payload });
    assert.equal(r.status, 201);
    const o = r.body.data;
    assert.equal(o.total, 50000); assert.equal(o.code, 'BJ-001');
    assert.equal(o.status, 'baru'); assert.equal(o.paid, false);
    assert.equal(o.paymentStatus, 'pending'); assert.equal(o.paymentMethod, 'qris');
    assert.ok(o.trackingToken);
    order1TrackToken = o.trackingToken;
    assert.equal(o.items.length, 2); assert.equal(o.items[0].sauce, 'Keju'); assert.equal(o.note, 'tanpa sambal');

    // Request ganda dengan clientRequestId dan payload sama -> 200, tidak membuat order baru
    const dup = await call('POST', '/orders', { auth: null, body: payload });
    assert.equal(dup.status, 200);
    assert.equal(dup.body.data.id, o.id);
    assert.equal(await orderCount(), 1);

    // clientRequestId sama tetapi payload berbeda -> 409 IDEMPOTENCY_CONFLICT
    const conflict = await call('POST', '/orders', {
      auth: null,
      body: order([{ menuItemId: NASGOR, qty: 2 }], { tableNo: 8, clientRequestId: reqId }),
    });
    assert.equal(conflict.status, 409);
    assert.equal(conflict.body.error.code, 'IDEMPOTENCY_CONFLICT');
    assert.equal(await orderCount(), 1);
  });

  it('menu yang ditandai habis tidak bisa dipesan', async () => {
    await call('PATCH', `/menu/${NUGGET}`, { body: { available: false } });
    const r = await call('POST', '/orders', { auth: null, body: order([{ menuItemId: NUGGET, qty: 1 }]) });
    assert.equal(r.status, 409); assert.equal(r.body.error.code, 'MENU_UNAVAILABLE');
    await call('PATCH', `/menu/${NUGGET}`, { body: { available: true } });
  });

  it('pelacakan publik hanya lewat trackingToken tanpa ID internal/identitas admin, dan GET /orders/:id wajib admin', async () => {
    assert.equal((await call('GET', '/orders/1', { auth: null })).status, 401);
    assert.equal((await call('GET', '/orders/1')).status, 200);

    const r = await call('GET', `/orders/track/${order1TrackToken}`, { auth: null });
    assert.equal(r.status, 200);
    assert.equal(r.body.data.code, 'BJ-001');
    assert.equal(r.body.data.tableNo, 7);
    assert.equal(r.body.data.status, 'baru');
    assert.equal(r.body.data.paymentStatus, 'pending');
    assert.equal(r.body.data.paymentMethod, 'qris');
    assert.equal('id' in r.body.data, false);
    assert.equal('verifiedBy' in r.body.data, false);
    assert.equal((await call('GET', `/orders/track/${randomUUID()}`, { auth: null })).status, 404);
    assert.equal((await call('GET', '/orders/track/bukan-uuid', { auth: null })).status, 400);
  });
});

describe('autentikasi', () => {
  it('daftar pesanan tanpa token -> 401', async () => assert.equal((await call('GET', '/orders', { auth: null })).status, 401));
  it('token palsu -> 401', async () => assert.equal((await call('GET', '/orders', { auth: 'palsu' })).status, 401));
  it('password salah -> 401 INVALID_CREDENTIALS', async () => {
    const r = await call('POST', '/auth/login', { auth: null, body: { username: 'admin', password: 'salah' } });
    assert.equal(r.status, 401); assert.equal(r.body.error.code, 'INVALID_CREDENTIALS');
  });
  it('login tanpa password -> 400', async () => {
    const r = await call('POST', '/auth/login', { auth: null, body: { username: 'admin' } });
    assert.equal(r.status, 400); assert.match(r.body.error.details[0].message, /wajib diisi/);
  });
  it('password tidak pernah ikut di respons', async () => {
    const r = await call('POST', '/auth/login', { auth: null, body: { username: 'admin', password: 'rahasia123' } });
    assert.doesNotMatch(JSON.stringify(r.body), /password|hash/i);
  });
});

describe('pemisahan verifikasi pembayaran dan alur status pesanan', () => {
  const patch = (id, status) => call('PATCH', `/orders/${id}/status`, { body: { status } });
  const verifyPay = (id, body = {}) => call('PATCH', `/orders/${id}/payment`, { body });

  it('admin melihat antrean hari ini, bisa difilter status', async () => {
    const all = await call('GET', '/orders'); assert.equal(all.status, 200); assert.equal(all.body.data.length, 1);
    assert.equal((await call('GET', '/orders?status=siap')).body.data.length, 0);
    assert.equal((await call('GET', '/orders?status=ngawur')).status, 400);
  });
  it('pesanan yang belum dibayar tidak boleh lanjut ke diproses', async () => {
    const r = await patch(1, 'diproses');
    assert.equal(r.status, 409); assert.equal(r.body.error.code, 'PAYMENT_REQUIRED');
  });
  it('status tidak boleh loncat', async () => {
    const r = await patch(1, 'siap');
    assert.equal(r.status, 409); assert.equal(r.body.error.code, 'INVALID_TRANSITION');
  });
  it('kasir memverifikasi pembayaran secara manual (menyimpan paidAt dan verifiedBy)', async () => {
    assert.equal((await verifyPay(1, { paymentMethod: 'qris' }, { auth: null })).status, 200);
    const check = await call('GET', '/orders/1');
    assert.equal(check.body.data.paymentStatus, 'paid');
    assert.equal(check.body.data.paid, true);
    assert.equal(check.body.data.paymentMethod, 'qris');
    assert.equal(check.body.data.verifiedBy, 'admin');
    assert.ok(check.body.data.paidAt);

    // Verifikasi ganda ditolak -> 409 ALREADY_PAID
    const again = await verifyPay(1);
    assert.equal(again.status, 409); assert.equal(again.body.error.code, 'ALREADY_PAID');
  });
  it('baru -> diproses -> siap -> selesai setelah pembayaran terverifikasi', async () => {
    const r = await patch(1, 'diproses');
    assert.equal(r.status, 200); assert.equal(r.body.data.status, 'diproses'); assert.equal(r.body.data.paid, true);
    assert.equal((await patch(1, 'baru')).status, 409);
    assert.equal((await patch(1, 'diproses')).status, 409);
    assert.equal((await patch(1, 'siap')).body.data.status, 'siap');
    assert.equal((await patch(1, 'selesai')).body.data.status, 'selesai');
  });
  it('id tidak ada -> 404, status tidak dikenal -> 400, tanpa token -> 401', async () => {
    assert.equal((await patch(999, 'diproses')).status, 404);
    assert.equal((await patch(1, 'ngawur')).status, 400);
    assert.equal((await call('PATCH', '/orders/1/status', { auth: null, body: { status: 'siap' } })).status, 401);
    assert.equal((await call('PATCH', '/orders/1/payment', { auth: null, body: {} })).status, 401);
  });
});

describe('kelola menu', () => {
  it('tambah menu butuh login dan data valid', async () => {
    assert.equal((await call('POST', '/menu', { auth: null, body: { name: 'Es Teh', price: 5000, category: 'Minuman' } })).status, 401);
    assert.equal((await call('POST', '/menu', { body: { name: 'Es Teh', price: -1, category: 'Minuman' } })).status, 400);
    const r = await call('POST', '/menu', { body: { name: 'Es Teh', price: 5000, category: 'Minuman' } });
    assert.equal(r.status, 201); assert.equal(r.body.data.available, true);
  });
  it('ubah harga, dan PATCH kosong ditolak', async () => {
    assert.equal((await call('PATCH', `/menu/${NASGOR}`, { body: { price: 21000 } })).body.data.price, 21000);
    assert.equal((await call('PATCH', `/menu/${NASGOR}`, { body: {} })).status, 400);
    assert.equal((await call('PATCH', '/menu/999', { body: { price: 1 } })).status, 404);
  });
  it('hapus menu: riwayat pesanan tetap menyimpan nama dan harga lama', async () => {
    const o = await call('POST', '/orders', { auth: null, body: order([{ menuItemId: NUGGET, qty: 2 }]) });
    assert.equal((await call('DELETE', `/menu/${NUGGET}`)).status, 204);
    assert.equal((await call('DELETE', `/menu/${NUGGET}`)).status, 404);
    const list = (await call('GET', '/orders')).body.data.find((x) => x.id === o.body.data.id);
    assert.equal(list.items[0].name, 'Nugget'); assert.equal(list.items[0].price, 10000); assert.equal(list.items[0].menuItemId, null);
  });
});

describe('laporan dan integrasi tim DS', () => {
  const hari = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Makassar' });
  const q = `?from=${hari}&to=${hari}`;
  let dsMock;
  before(async () => {
    dsMock = http.createServer((req, res) => {
      res.setHeader('content-type', 'application/json');
      if (req.url === '/forecast-bad') return res.end(JSON.stringify({ wrong: true }));
      res.end(JSON.stringify({
        date: '2026-12-07',
        items: [{ name: 'beras', unit: 'kg', predicted: 25 }, { name: 'ayam', unit: 'kg', predicted: 20 }],
      }));
    });
    await new Promise((r) => dsMock.listen(0, '127.0.0.1', r));
  });
  after(() => dsMock.close());

  it('daily-sales menolak tanpa kunci atau kunci salah', async () => {
    assert.equal((await call('GET', `/reports/daily-sales${q}`, { auth: null })).status, 401);
    assert.equal((await call('GET', `/reports/daily-sales${q}`, { auth: null, headers: { 'x-api-key': 'salah' } })).status, 401);
  });
  it('daily-sales dengan X-API-Key hanya memuat pesanan yang sudah dibayar', async () => {
    const r = await call('GET', `/reports/daily-sales${q}`, { auth: null, headers: { 'x-api-key': 'kunci-ds-tes' } });
    assert.equal(r.status, 200);
    const katsu = r.body.data.find((x) => x.item === 'Chicken Katsu + Nasi');
    assert.deepEqual(katsu, { date: hari, item: 'Chicken Katsu + Nasi', qty: 2, revenue: 30000 });
    assert.equal(r.body.data.find((x) => x.item === 'Nugget'), undefined); // pesanan nugget belum dibayar
  });
  it('daily-sales tanpa rentang tanggal atau from > to -> 400', async () => {
    assert.equal((await call('GET', '/reports/daily-sales', { headers: { 'x-api-key': 'kunci-ds-tes' } })).status, 400);
    assert.equal((await call('GET', '/reports/daily-sales?from=2026-12-10&to=2026-12-01')).status, 400);
  });
  it('ringkasan omzet bulan ini memisahkan totalOrders, paidOrders, revenue, averageOrderValue, dan daily WITA', async () => {
    const r = await call('GET', '/reports/summary');
    assert.equal(r.status, 200);
    assert.equal(r.body.data.timezone, 'Asia/Makassar');
    assert.equal(r.body.data.totalOrders, 2); // BJ-001 (paid) + BJ-002 (pending)
    assert.equal(r.body.data.paidOrders, 1);
    assert.equal(r.body.data.orders, 1);
    assert.equal(r.body.data.revenue, 50000);
    assert.equal(r.body.data.averageOrderValue, 50000);
    assert.equal(r.body.data.topItems[0].name, 'Chicken Katsu + Nasi');
    assert.deepEqual(r.body.data.daily, [{ date: hari, orders: 1, revenue: 50000 }]);
    assert.equal((await call('GET', '/reports/summary?month=2026-13')).status, 400);
  });
  it('forecast saat layanan DS belum tersambung -> 503 DS_UNAVAILABLE, dan saat tersambung mengembalikan prediksi valid', async () => {
    const off = await call('GET', '/reports/forecast');
    assert.equal(off.status, 503); assert.equal(off.body.error.code, 'DS_UNAVAILABLE');

    config.ds.url = `http://127.0.0.1:${dsMock.address().port}`;
    const ok = await call('GET', '/reports/forecast');
    assert.equal(ok.status, 200);
    assert.equal(ok.body.data.date, '2026-12-07');
    assert.equal(ok.body.data.items.length, 2);

    // Format DS tidak sesuai kontrak -> 503 DS_UNAVAILABLE
    const badDs = http.createServer((_q, res) => {
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify({ wrong: true }));
    });
    await new Promise((r) => badDs.listen(0, '127.0.0.1', r));
    config.ds.url = `http://127.0.0.1:${badDs.address().port}`;
    const bad = await call('GET', '/reports/forecast');
    assert.equal(bad.status, 503); assert.equal(bad.body.error.code, 'DS_UNAVAILABLE');
    badDs.close();
    config.ds.url = '';
  });
});

describe('chatbot (layanan Gen AI tiruan)', () => {
  let ai;
  before(async () => {
    ai = http.createServer((req, res) => {
      let raw = ''; req.on('data', (c) => (raw += c));
      req.on('end', () => {
        const m = JSON.parse(raw).message;
        if (m.includes('rusak')) { res.statusCode = 500; return res.end('{}'); }
        const keluhan = /dingin|salah/.test(m);
        res.setHeader('content-type', 'application/json');
        res.end(JSON.stringify({ intent: keluhan ? 'keluhan' : 'tanya_produk', confidence: 0.9, escalate: keluhan, answer: keluhan ? '' : 'Katsu Rp15.000' }));
      });
    });
    await new Promise((r) => ai.listen(0, '127.0.0.1', r));
  });
  after(() => ai.close());

  it('pesan kosong -> 400', async () => {
    const r = await call('POST', '/chat', { auth: null, body: { message: '   ' } });
    assert.equal(r.status, 400); assert.equal(r.body.error.code, 'VALIDATION_ERROR');
  });
  it('layanan AI belum tersambung -> 503 GENAI_UNAVAILABLE', async () => {
    const r = await call('POST', '/chat', { auth: null, body: { message: 'halo' } });
    assert.equal(r.status, 503); assert.equal(r.body.error.code, 'GENAI_UNAVAILABLE');
  });
  it('pertanyaan menu dijawab, keluhan diteruskan ke WhatsApp pemilik, dan riwayat dapat diambil ulang', async () => {
    config.genAi.url = `http://127.0.0.1:${ai.address().port}`;
    const a = await call('POST', '/chat', { auth: null, body: { message: 'katsu berapa?' } });
    assert.equal(a.status, 200); assert.equal(a.body.data.answer, 'Katsu Rp15.000'); assert.equal(a.body.data.whatsappUrl, null);
    const b = await call('POST', '/chat', { auth: null, body: { message: 'makanannya dingin', sessionId: a.body.data.sessionId } });
    assert.equal(b.body.data.escalate, true);
    assert.ok(b.body.data.whatsappUrl.startsWith(`https://wa.me/${config.ownerWhatsapp}?text=`));
    assert.match(decodeURIComponent(b.body.data.whatsappUrl), /makanannya dingin/);

    const hist = await call('GET', `/chat/history/${a.body.data.sessionId}`, { auth: null });
    assert.equal(hist.status, 200);
    assert.equal(hist.body.data.length, 2);
    assert.equal(hist.body.data[0].message, 'katsu berapa?');
    assert.equal(hist.body.data[1].escalate, true);
  });
  it('sessionId null dari klien diterima', async () => {
    const r = await call('POST', '/chat', { auth: null, body: { message: 'halo', sessionId: null } });
    assert.equal(r.status, 200); assert.ok(r.body.data.sessionId);
  });
  it('layanan AI error -> 503, pemesanan tetap jalan', async () => {
    const r = await call('POST', '/chat', { auth: null, body: { message: 'rusak' } });
    assert.equal(r.status, 503); assert.equal(r.body.error.code, 'GENAI_UNAVAILABLE');
    assert.equal((await call('POST', '/orders', { auth: null, body: order([{ menuItemId: NASGOR, qty: 1 }]) })).status, 201);
  });
  it('layanan AI mati total -> 503', async () => {
    const lama = config.genAi.url; config.genAi.url = 'http://127.0.0.1:1';
    assert.equal((await call('POST', '/chat', { auth: null, body: { message: 'halo' } })).status, 503);
    config.genAi.url = lama;
  });
});

describe('data historis migrasi & real-time persistensi', () => {
  it('data lama yang sudah paid tetap memiliki payment_method NULL (tidak diasumsikan cash)', async () => {
    await pool.query(
      `INSERT INTO orders (tracking_token, table_no, note, total, status, paid, payment_status, payment_method)
       VALUES ($1, 3, 'legacy', 15000, 'selesai', TRUE, 'pending', NULL)`,
      [randomUUID()],
    );
    await pool.query(readFileSync(new URL('../db/migrations/001_payment_tracking_idempotency.sql', import.meta.url), 'utf8'));
    const { rows } = await pool.query("SELECT payment_status, payment_method FROM orders WHERE note = 'legacy'");
    assert.equal(rows[0].payment_status, 'paid');
    assert.equal(rows[0].payment_method, null);
  });

  it('SSE menolak tanpa token, dan mengirim pesanan baru ke dasbor', async () => {
    assert.equal((await fetch(url('/orders/stream'))).status, 401);
    const ac = new AbortController();
    const res = await fetch(url(`/orders/stream?token=${token}`), { signal: ac.signal });
    assert.equal(res.status, 200);
    const reader = res.body.getReader(), dec = new TextDecoder();
    await call('POST', '/orders', { auth: null, body: order([{ menuItemId: NASGOR, qty: 3 }], { tableNo: 12 }) });
    let buf = '';
    const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error('event created tidak datang')), 3000));
    await Promise.race([timeout, (async () => { while (!buf.includes('event: created')) buf += dec.decode((await reader.read()).value); })()]);
    ac.abort();
    assert.match(buf, /"tableNo":12/);
  });

  it('data tetap ada setelah server dimatikan dan dinyalakan lagi', async () => {
    const sebelum = (await call('GET', '/orders')).body.data.length;
    server.closeAllConnections?.(); await new Promise((r) => server.close(r));
    server = await listen(); // server baru, koneksi baru
    const sesudah = (await call('GET', '/orders')).body.data;
    assert.equal(sesudah.length, sebelum); assert.ok(sesudah.length >= 4);
    assert.equal((await call('GET', '/menu', { auth: null })).body.data.length, 3); // katsu, nasi goreng, es teh (nugget dihapus)
  });
});

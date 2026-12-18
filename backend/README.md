# Backend — Bangjun Digital Hub

REST API untuk operasional Kedai Bangjun. Stack: Node.js, Express.js, PostgreSQL, Joi, JWT Authentication. Semua endpoint berada di bawah prefix `/api/v1`.

## Menjalankan Lokal & Migrasi Database
```bash
npm install
cp .env.example .env     # isi DATABASE_URL, JWT_SECRET, ADMIN_USERNAME, ADMIN_PASSWORD
npm run db:init          # inisialisasi skema + menerapkan migrasi non-destruktif
npm run db:migrate       # jalankan migrasi terbaru pada database yang sudah ada
npm run db:seed          # isi menu awal Kedai Bangjun + akun admin
npm run dev              # http://localhost:3000/api/v1/health
```

> **Catatan data sintetis untuk uji DS:** Jika perlu mengisi data penjualan sintetis untuk pengujian pipeline Data Science di lingkungan dev/testing, gunakan `node db/seed-synthetic-sales.js --confirm-synthetic` (jangan jalankan di database produksi).

## Variabel Environment (`backend/.env.example`)
| Variabel | Wajib | Keterangan |
|---|---|---|
| `PORT` | Tidak | Port HTTP server (default `3000`) |
| `DATABASE_URL` | Ya | Connection string PostgreSQL |
| `JWT_SECRET` | Ya | Secret acak panjang untuk menandatangani JWT admin |
| `CORS_ORIGINS` | Tidak | Daftar origin frontend dipisah koma (default `http://localhost:5173`) |
| `ADMIN_USERNAME` | Seed | Username admin awal untuk `npm run db:seed` |
| `ADMIN_PASSWORD` | Seed | Password admin awal (di-hash dengan bcryptjs) |
| `OWNER_WHATSAPP` | Tidak | Nomor WhatsApp pemilik format `628...` untuk eskalasi keluhan |
| `GENAI_API_URL` | Tidak | URL layanan Gen AI tim (FastAPI/Flask) |
| `GENAI_API_KEY` | Tidak | API key untuk layanan Gen AI (dikirim via header `X-API-Key`) |
| `DS_API_URL` | Tidak | URL layanan Data Science Forecasting |
| `DS_API_KEY` | Tidak | API key untuk layanan Data Science (dikirim via header `X-API-Key`) |
| `SERVICE_API_KEY` | Tidak | Kunci autentikasi internal untuk akses `GET /reports/daily-sales` oleh layanan DS |

## Skema Database
Ringkasan tabel di `db/schema.sql` dan `db/migrations/001_payment_tracking_idempotency.sql`:
- `users`: `id`, `username`, `password_hash`, `role`
- `menu_items`: `id`, `name`, `price`, `category`, `description`, `has_sauce`, `available`
- `orders`: `id`, `tracking_token` (UUID unik), `table_no`, `note`, `total`, `status` (`baru|diproses|siap|selesai`), `paid` (boolean sinkron), `payment_status` (`pending|paid`), `payment_method` (`cash|qris|NULL`), `paid_at`, `verified_by`, `verified_by_name`, `client_request_id` (UUID unik opsional), `client_request_hash`, `created_at`
- `order_items`: `id`, `order_id`, `menu_item_id` (`ON DELETE SET NULL`), `name`, `price`, `qty`, `sauce` (snapshot harga & nama saat pesan)
- `chat_history`: `id`, `session_id` (UUID), `message`, `intent`, `confidence`, `answer`, `escalated`, `created_at`
- `schema_migrations`: `filename`, `applied_at`

## Format Respons & Kode Error
Sukses: `{ "data": ... }`. Gagal: `{ "error": { "code", "message", "details?" } }`.

| HTTP | `error.code` | Arti |
|---|---|---|
| 400 | `VALIDATION_ERROR`, `INVALID_JSON`, `MENU_NOT_FOUND` | Input tidak valid / menu tidak ada |
| 401 | `UNAUTHORIZED`, `INVALID_CREDENTIALS` | Belum login atau kredensial salah |
| 404 | `NOT_FOUND` | Data atau endpoint tidak ditemukan |
| 409 | `MENU_UNAVAILABLE`, `INVALID_TRANSITION`, `PAYMENT_REQUIRED`, `ALREADY_PAID`, `IDEMPOTENCY_CONFLICT` | Konflik status bisnis, pembayaran belum diverifikasi, atau `clientRequestId` bentrok dengan payload berbeda |
| 429 | `TOO_MANY_REQUESTS` | Melebihi batas rate limit |
| 503/504 | `GENAI_UNAVAILABLE`, `GENAI_TIMEOUT`, `DS_UNAVAILABLE`, `DS_TIMEOUT`, `DB_UNAVAILABLE` | Layanan eksternal/DB tidak tersedia atau timeout |

## Daftar Endpoint (`/api/v1`)
| Method | Path | Akses | Fungsi |
|---|---|---|---|
| GET | `/health` | Publik | Cek kesehatan server & database |
| POST | `/auth/login` | Publik | Login `{username, password}` → `{token, expiresIn}` (JWT 8 jam, berisi `sub`, `username`, `role`) |
| GET | `/menu` | Publik | Daftar seluruh menu (`available=false` berarti habis) |
| POST | `/menu` | Admin | Tambah menu baru |
| PATCH | `/menu/:id` | Admin | Ubah nama, harga, kategori, deskripsi, `hasSauce`, atau `available` |
| DELETE | `/menu/:id` | Admin | Hapus menu (snapshot `name`/`price` pada `order_items` tetap aman) |
| POST | `/orders` | Publik | Buat pesanan `{tableNo, note?, paymentMethod?, clientRequestId?, items}`. Mendukung idempotency |
| GET | `/orders/track/:token` | Publik | Lacak pesanan pakai `trackingToken` UUID (mengembalikan data aman tanpa `id` internal atau identitas admin) |
| GET | `/orders/:id` | Admin | Detail pesanan per ID (dilindungi JWT untuk mencegah enumerasi ID berurutan oleh publik) |
| GET | `/orders?status=&date=YYYY-MM-DD` | Admin | Daftar antrean pesanan harian (WITA `Asia/Makassar`) |
| GET | `/orders/stream?token=JWT` | Admin | SSE real-time (`created`, `updated`) |
| PATCH | `/orders/:id/payment` | Admin | Verifikasi pembayaran manual `{paymentMethod?: 'cash'|'qris'}`. Mencatat `paidAt` dan `verifiedBy` |
| PATCH | `/orders/:id/status` | Admin | Transisi berurutan `baru` → `diproses` (wajib sudah `paid`) → `siap` → `selesai` |
| POST | `/chat` | Publik | Proxy ke layanan Gen AI & simpan riwayat ke `chat_history` |
| GET | `/chat/history/:sessionId` | Publik | Ambil riwayat percakapan berdasarkan `sessionId` UUID |
| GET | `/reports/summary?month=YYYY-MM` | Admin | Rekap bulanan (WITA): `totalOrders`, `paidOrders`, `revenue` (omzet), `averageOrderValue`, `topItems`, `daily` |
| GET | `/reports/daily-sales?from=&to=` | Admin / `X-API-Key` | Data penjualan harian terbayar per menu (WITA) untuk tim DS & dashboard |
| GET | `/reports/forecast` | Admin | Mengambil prediksi kebutuhan stok dari layanan DS |

## Kontrak API Eksternal

### 1. Kontrak Layanan Gen AI (`GENAI_API_URL`)
Backend memanggil `POST {GENAI_API_URL}/chat` dengan header `X-API-Key: {GENAI_API_KEY}`:
- **Request**:
  ```json
  { "message": "Apa menu terlaris di Kedai Bangjun?" }
  ```
- **Response** (dari layanan Gen AI FastAPI/Flask yang mengimplementasikan intent classification & RAG berbasis knowledge base Kedai Bangjun):
  ```json
  {
    "intent": "tanya_menu",
    "confidence": 0.95,
    "answer": "Menu andalan Kedai Bangjun antara lain Chicken Katsu + Nasi dan Nasi Goreng Katsu.",
    "escalate": false
  }
  ```
- Jika `escalate: true` (misalnya keluhan pelanggan), backend menghasilkan `whatsappUrl` (`https://wa.me/{OWNER_WHATSAPP}?text=...`) agar frontend mengarahkan pelanggan ke WhatsApp pemilik.
- Jika layanan Gen AI tidak tersedia atau timeout, backend mengembalikan `503 GENAI_UNAVAILABLE` / `504 GENAI_TIMEOUT` tanpa memalsukan jawaban AI.

### 2. Kontrak Layanan Data Science (`DS_API_URL`)
- **Penarikan data historis oleh tim DS**: `GET /api/v1/reports/daily-sales?from=YYYY-MM-DD&to=YYYY-MM-DD` dengan header `X-API-Key: {SERVICE_API_KEY}`. Mengembalikan array `[{ "date": "2026-12-06", "item": "Chicken Katsu + Nasi", "qty": 12, "revenue": 180000 }]` (hanya transaksi terbayar, zona waktu `Asia/Makassar`).
- **Pengambilan prediksi oleh backend**: `GET {DS_API_URL}/forecast` dengan header `X-API-Key: {DS_API_KEY}`.
  - **Response yang diharapkan**:
    ```json
    {
      "date": "2026-12-07",
      "items": [
        { "name": "beras", "unit": "kg", "predicted": 25 },
        { "name": "ayam", "unit": "kg", "predicted": 20 }
      ]
    }
    ```
  - Jika layanan DS mati, belum dikonfigurasi, atau format respons tidak valid, backend mengembalikan `503 DS_UNAVAILABLE` / `504 DS_TIMEOUT`.

## Catatan Penting
- Sistem baru menghitung **omzet** dari transaksi terbayar, belum **laba bersih** (biaya bahan baku & operasional belum dicatat di sistem).
- Seluruh pengelompokan laporan menggunakan zona waktu **WITA (`Asia/Makassar`)**.
- Pengujian otomatis dijalankan dengan `TEST_DATABASE_URL=<postgres_test_url> npm test`.

# Database Documentation — Bangjun Digital Hub

**Engine:** PostgreSQL (kompatibel lokal PostgreSQL 13+ dan Neon Serverless PostgreSQL)  
**Zona Waktu Pelaporan:** `Asia/Makassar` (WITA)

---

## 1. Entity Relationship & Ringkasan Tabel

```text
users (1) ───────────< (N) orders (verified_by, ON DELETE SET NULL)
orders (1) ──────────< (N) order_items (order_id, ON DELETE CASCADE)
menu_items (1) ──────< (N) order_items (menu_item_id, ON DELETE SET NULL)
chat_history (standalone log per session_id UUID)
schema_migrations (pelacak migrasi SQL)
```

---

## 2. Definisi Tabel (`backend/db/schema.sql`)

### `users`
Menyimpan akun staf/admin untuk akses dasbor kasir, dapur, dan pemilik.
| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| `id` | `SERIAL` | `PRIMARY KEY` | ID internal user |
| `username` | `TEXT` | `UNIQUE NOT NULL` | Username login |
| `password_hash` | `TEXT` | `NOT NULL` | Hash bcryptjs |
| `role` | `TEXT` | `NOT NULL DEFAULT 'admin'` | Peran user |

### `menu_items`
Menyimpan daftar menu Kedai Bangjun.
| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| `id` | `SERIAL` | `PRIMARY KEY` | ID menu |
| `name` | `TEXT` | `NOT NULL` | Nama menu |
| `price` | `INTEGER` | `NOT NULL CHECK (price >= 0)` | Harga satuan (Rupiah) |
| `category` | `TEXT` | `NOT NULL` | Kategori menu |
| `description` | `TEXT` | `NOT NULL DEFAULT ''` | Deskripsi singkat |
| `has_sauce` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Wajib pilih saus saat pesan |
| `available` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` | Ketersediaan menu |

### `orders`
Menyimpan transaksi pemesanan pelanggan dengan pemisahan status pembayaran & produksi.
| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| `id` | `SERIAL` | `PRIMARY KEY` | ID internal berurutan (dipakai membentuk kode `BJ-xxx`) |
| `tracking_token` | `UUID` | `UNIQUE NOT NULL` | Token acak untuk pelacakan pelanggan publik |
| `table_no` | `INTEGER` | `NOT NULL CHECK (table_no > 0)` | Nomor meja |
| `note` | `TEXT` | `NOT NULL DEFAULT ''` | Catatan pelanggan |
| `total` | `INTEGER` | `NOT NULL CHECK (total >= 0)` | Total dihitung server |
| `status` | `TEXT` | `NOT NULL DEFAULT 'baru' CHECK (status IN ('baru','diproses','siap','selesai'))` | Status produksi pesanan |
| `paid` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Flag sinkron status lunas |
| `payment_status` | `TEXT` | `NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending','paid'))` | Status pembayaran terpisah |
| `payment_method` | `TEXT` | `CHECK (payment_method IS NULL OR payment_method IN ('cash','qris'))` | Metode bayar (`NULL` untuk data lama yang belum tercatat) |
| `paid_at` | `TIMESTAMPTZ` | `NULL` | Waktu verifikasi pembayaran |
| `verified_by` | `INTEGER` | `REFERENCES users(id) ON DELETE SET NULL` | ID admin yang memverifikasi |
| `verified_by_name` | `TEXT` | `NULL` | Snapshot username admin verifier |
| `client_request_id` | `UUID` | `NULL` (unique partial index) | Kunci idempotency checkout |
| `client_request_hash` | `TEXT` | `NULL` | Hash SHA-256 payload pesanan untuk deteksi konflik idempotency |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Waktu pesanan dibuat (UTC, dikelompokkan ke `Asia/Makassar`) |

### `order_items`
Menyimpan snapshot item pesanan agar perubahan/penghapusan menu tidak merusak histori transaksi.
| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| `id` | `SERIAL` | `PRIMARY KEY` | ID baris item |
| `order_id` | `INTEGER` | `NOT NULL REFERENCES orders(id) ON DELETE CASCADE` | Relasi ke `orders` |
| `menu_item_id` | `INTEGER` | `REFERENCES menu_items(id) ON DELETE SET NULL` | Relasi ke `menu_items` |
| `name` | `TEXT` | `NOT NULL` | Snapshot nama menu saat pesan |
| `price` | `INTEGER` | `NOT NULL` | Snapshot harga saat pesan |
| `qty` | `INTEGER` | `NOT NULL CHECK (qty > 0)` | Jumlah porsi |
| `sauce` | `TEXT` | `NULL` | Pilihan saus (jika ada) |

### `chat_history`
Log percakapan Bangjun Bot.
| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| `id` | `SERIAL` | `PRIMARY KEY` | ID pesan |
| `session_id` | `UUID` | `NOT NULL` | ID sesi browser pelanggan |
| `message` | `TEXT` | `NOT NULL` | Pertanyaan pelanggan |
| `intent` | `TEXT` | `NULL` | Intent hasil klasifikasi Gen AI |
| `confidence` | `REAL` | `NULL` | Skor confidence Gen AI (`0..1`) |
| `answer` | `TEXT` | `NULL` | Jawaban bot |
| `escalated` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Status eskalasi ke WhatsApp |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Waktu log |

### `schema_migrations`
Mencatat file migrasi dari `backend/db/migrations/` yang sudah diterapkan.

---

## 3. Indexes
- `idx_orders_created` pada `orders(created_at)`
- `idx_orders_status` pada `orders(status)`
- `idx_orders_payment_status` pada `orders(payment_status)`
- `idx_orders_tracking_token` (UNIQUE) pada `orders(tracking_token)`
- `idx_orders_client_request_id` (UNIQUE partial `WHERE client_request_id IS NOT NULL`) pada `orders(client_request_id)`
- `idx_chat_session` pada `chat_history(session_id)`

---

## 4. Strategi Migrasi Aman & Non-Destruktif
- Script [init.js](file:///B:/Capstone%20Asah/backend/db/init.js) (`npm run db:init` / `npm run db:migrate`) berjalan di dalam satu transaksi (`tx()`):
  1. Menjalankan `schema.sql` (`CREATE TABLE IF NOT EXISTS ...`).
  2. Memeriksa tabel `schema_migrations` dan mengeksekusi file baru di `db/migrations/*.sql` secara berurutan.
- Migrasi `001_payment_tracking_idempotency.sql` hanya menggunakan `ADD COLUMN IF NOT EXISTS` dan backfill aman:
  - Baris lama dengan `paid = TRUE` diset `payment_status = 'paid'` dan `paid_at = COALESCE(paid_at, created_at)`.
  - **`payment_method` pada data historis tetap dibiarkan `NULL`** agar tidak mengasumsikan semua transaksi lama adalah tunai (`cash`).
  - `tracking_token` diisi via `gen_random_uuid()` hanya jika masih `NULL`.

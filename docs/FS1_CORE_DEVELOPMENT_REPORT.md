# FS1 Core Development Report — Bangjun Digital Hub

**Team ID:** A26-CS167  
**Program:** Asah 2026 – Dicoding x GoTo  
**Role:** FS1 (Primary Full-Stack Developer & System Architect)  
**Strategi Pengembangan:** Main Development by FS1 + Limited Support Tasks for FS2 (`docs/team-handover/FS2_SUPPORT_TASKS.md`) and FS3 (`docs/team-handover/FS3_SUPPORT_TASKS.md`).

---

## 1. Ringkasan Audit & Implementasi Inti (FS1)

### A. Arsitektur Backend & Keamanan (`backend/src/`)
- **Express Architecture (`app.js`, `server.js`, `config.js`)**:
  - Prefix API terstandar di `/api/v1`, dilengkapi `helmet`, `cors` berbasis whitelist `CORS_ORIGINS`, `express.json({ limit: '50kb' })`, `trust proxy` untuk Render/Netlify, dan graceful shutdown (`SIGTERM`/`SIGINT`).
  - Rate limiter global `/api/` dinaikkan menjadi `300` request/menit agar polling status pelanggan di satu Wi-Fi kedai tetap lancar tanpa `429`, sementara `/auth/login` dibatasi `20` percobaan per 15 menit dan `/v1/orders/stream` dikecualikan.
- **Authentication & Authorization (`auth.js`, `middleware.js`)**:
  - Login admin memverifikasi hash `bcryptjs` dan menerbitkan JWT (`8h`) berisi `{ sub, username, role }`.
  - Seluruh endpoint admin dilindungi `requireAdmin`. Endpoint `/reports/daily-sales` mendukung `adminOrService` (JWT admin atau header `X-API-Key` yang dibandingkan secara *constant-time* melalui `crypto.timingSafeEqual`).
- **Order, Idempotency & Public Tracking (`orders.js`)**:
  - Pembuatan pesanan (`POST /orders`) berjalan atomik di dalam transaksi PostgreSQL (`tx()`), menghitung total di server dari harga database, memvalidasi ketersediaan menu dan saus wajib.
  - **Idempotency Protection**: Mendukung `clientRequestId` (UUID) dengan `client_request_hash` (SHA-256 payload kanonik). Replay dengan payload sama mengembalikan `200` pesanan yang sudah dibuat; payload berbeda dengan `clientRequestId` sama mengembalikan `409 IDEMPOTENCY_CONFLICT`.
  - **Customer Tracking Aman**: Pelacakan publik menggunakan `GET /orders/track/:token` (UUID v4 `tracking_token`) dan hanya mengembalikan proyeksi publik tanpa `id` internal maupun `verifiedBy`. Endpoint `GET /orders/:id` dikunci dengan `requireAdmin` untuk menutup celah enumerasi ID berurutan.
- **Pemisahan Pembayaran & Produksi (`orders.js`)**:
  - `PATCH /orders/:id/payment` memverifikasi pembayaran manual (`cash` | `qris`), menyimpan `paid_at`, `verified_by`, dan `verified_by_name`, serta memancarkan event SSE `updated`.
  - `PATCH /orders/:id/status` tidak lagi mengubah status pembayaran; transisi `baru -> diproses` ditolak (`409 PAYMENT_REQUIRED`) bila `payment_status !== 'paid'`.
- **Menu, Reports & Error Handling (`menu.js`, `reports.js`, `middleware.js`)**:
  - Validasi Joi dengan strip unknown fields dan pesan Bahasa Indonesia.
  - Penanganan error database (`22P02`, `ECONNREFUSED`, `57P01`, `23505`) dan JSON rusak (`INVALID_JSON`) terstruktur.
  - Pelaporan menggunakan zona waktu `Asia/Makassar` (WITA), memisahkan `totalOrders`, `paidOrders`, `revenue` (omzet dari pesanan terbayar), dan `averageOrderValue`, tanpa mengklaim laba bersih.

### B. Integrasi Database & Migrasi (`backend/db/`)
- Migrasi non-destruktif `001_payment_tracking_idempotency.sql` dieksekusi idempoten oleh `db/init.js` menggunakan tabel `schema_migrations`.
- Data historis yang sudah `paid = TRUE` diselaraskan ke `payment_status = 'paid'` tanpa mengasumsikan `payment_method = 'cash'` (`payment_method` tetap `NULL`).

### C. Integrasi Eksternal (`upstream.js`, `chat.js`, `reports.js`)
- **Gen AI Proxy (`POST /chat`, `GET /chat/history/:sessionId`)**: Validasi payload dengan Joi (termasuk validasi respons upstream via `aiResponseSchema`), timeout `15s`, penyimpan riwayat ke `chat_history` termasuk `confidence`, dan pembentukan `whatsappUrl` eskalasi keluhan.
- **Data Science Proxy (`GET /reports/daily-sales`, `GET /reports/forecast`)**: Validasi skema respons `/forecast` dengan Joi (`date`, `items[{ name, unit, predicted }]`), dan penanganan terstruktur `503 DS_UNAVAILABLE` / `504 DS_TIMEOUT`.

### D. Integrasi Frontend Inti (`frontend/src/`)
- Sinkronisasi `api.js` dan `lib.js` dengan seluruh endpoint baru (`trackOrder`, `verifyPayment`, `createMenu`, `updateMenu`, `deleteMenu`, `dailySales`, `chatHistory`).
- Penambahan halaman pelacakan pelanggan (`TrackOrder.jsx`), pembaruan keranjang (`Cart.jsx` dengan metode bayar & `clientRequestId`), pembaruan antrean SSE (`Queue.jsx` dengan verifikasi bayar terpisah dan pencegahan fetch ganda saat initial SSE open), CRUD menu (`MenuManager.jsx`), dashboard laporan (`Report.jsx`), dan ketahanan fallback `ChatBot.jsx`.
- Pembersihan file legacy yang tidak terpakai (`main.js`, `style.css`).

---

## 2. Status Implementasi & Pengujian

| Komponen | Status | Bukti / Catatan |
|---|---|---|
| Core Backend Architecture & Routes | **Implemented** | `node --check` seluruh file `.js` + `import('./src/app.js')` berhasil tanpa error |
| Database Schema & Safe Migration | **Implemented** | `schema.sql`, `001_payment_tracking_idempotency.sql`, `init.js` siap dijalankan (`npm run db:migrate`) |
| Frontend Build & Integrasi API | **Implemented** | `cd frontend && npm run build` lulus (`vite v8.4.1`, 90 modul, `✓ built in 132ms`) |
| Automated Backend Suite (`npm test`) | **Blocked by Test DB Config** | `api.test.js` gagal inisialisasi (`exit code 1`) karena `TEST_DATABASE_URL` belum diisi dengan DB PostgreSQL khusus tes |
| Integrasi Live Gen AI | **Blocked by External Service** | Adapter & kontrak siap; menunggu URL layanan Gen AI tim AI Engineer |
| Integrasi Live Data Science | **Blocked by External Service** | Adapter & kontrak siap; menunggu URL layanan Forecasting tim Data Science |

---

## 3. Batasan Kerja Tim (FS1 vs FS2 & FS3)
- Tugas pengujian & UI refinement ringan telah dipisahkan ke:
  - `docs/team-handover/FS2_SUPPORT_TASKS.md` (Customer Platform QA & UI refinement ringan)
  - `docs/team-handover/FS3_SUPPORT_TASKS.md` (Admin Platform QA & UI refinement ringan)
- Pekerjaan QA dan refinement milik FS2/FS3 **tidak** dikerjakan oleh FS1 agar kepemilikan tugas tetap jelas.

---

## 4. Dependensi Tersisa
1. Penyediaan `TEST_DATABASE_URL` (PostgreSQL khusus tes) untuk mengeksekusi penuh `backend/test/api.test.js`.
2. Penyediaan layanan & endpoint aktif dari tim **Gen AI** (`GENAI_API_URL`, `GENAI_API_KEY`) dan tim **Data Science** (`DS_API_URL`, `DS_API_KEY`, `SERVICE_API_KEY`).
3. Konfirmasi data alamat lengkap dan jam buka resmi dari owner Kedai Bangjun untuk `frontend/src/pages/Home.jsx`.
4. Pengisian environment variable produksi pada Render, Neon PostgreSQL, dan Netlify.

# API Documentation — Bangjun Digital Hub

**Base URL (Lokal):** `http://localhost:3000/api/v1`  
**Format Respons Sukses:** `{ "data": ... }`  
**Format Respons Gagal:** `{ "error": { "code": "...", "message": "...", "details?": [...] } }`  
**Zona Waktu Bisnis:** `Asia/Makassar` (WITA)

---

## 1. Autentikasi & Otorisasi

| Mekanisme | Header / Query | Digunakan Oleh |
|---|---|---|
| Admin JWT | `Authorization: Bearer <token>` | Seluruh endpoint admin |
| SSE Admin JWT | `?token=<jwt>` (khusus `/orders/stream`) | `EventSource` di dasbor admin |
| Service API Key | `X-API-Key: <SERVICE_API_KEY>` | Layanan Data Science untuk `/reports/daily-sales` |

---

## 2. Daftar Endpoint

### A. Health & Auth

#### `GET /health` (Publik)
Memeriksa kesiapan server Express dan koneksi PostgreSQL (`SELECT 1`).
- **200 OK**: `{ "data": { "status": "ok" } }`

#### `POST /auth/login` (Publik · Rate limit: 20 req / 15 menit)
- **Body**: `{ "username": "string (max 50)", "password": "string (max 100)" }`
- **200 OK**: `{ "data": { "token": "<jwt>", "expiresIn": "8h" } }`
- **401**: `INVALID_CREDENTIALS`

---

### B. Menu

#### `GET /menu` (Publik)
Mengambil semua item menu diurutkan berdasarkan `category, id`.
- **200 OK**: `{ "data": [{ "id", "name", "price", "category", "description", "hasSauce", "available" }] }`

#### `POST /menu` (Admin)
- **Body**: `{ "name" (2-80), "price" (int 0..1000000), "category" (1-40), "description?" (max 120), "hasSauce?" (bool), "available?" (bool) }`
- **201 Created**: `{ "data": { ...menu } }`

#### `PATCH /menu/:id` (Admin)
Mengubah satu atau lebih field menu (minimal 1 field).
- **200 OK**: `{ "data": { ...menu } }`
- **404**: `NOT_FOUND`

#### `DELETE /menu/:id` (Admin)
Menghapus item menu. Snapshot `name` dan `price` di `order_items` tetap terjaga (`menu_item_id` menjadi `NULL`).
- **204 No Content**
- **404**: `NOT_FOUND`

---

### C. Orders, Payment & Tracking

#### `POST /orders` (Publik)
Membuat pesanan baru. Harga dan total dihitung di server berdasarkan tabel `menu_items`.
- **Body**:
  ```json
  {
    "tableNo": 7,
    "note": "tanpa sambal",
    "paymentMethod": "cash",
    "clientRequestId": "550e8400-e29b-41d4-a716-446655440000",
    "items": [
      { "menuItemId": 1, "qty": 2, "sauce": "Keju" }
    ]
  }
  ```
  - `paymentMethod`: `'cash'` | `'qris'` (opsional, default `'cash'`).
  - `clientRequestId`: UUID opsional untuk mencegah duplikasi transaksi.
  - Menu dengan `hasSauce: true` wajib menyertakan `sauce` valid (11 pilihan di `config.js`).
- **201 Created**: Pesanan baru dibuat (memancarkan SSE `created`).
- **200 OK**: Replay idempoten dengan `clientRequestId` dan payload identik.
- **409 `IDEMPOTENCY_CONFLICT`**: `clientRequestId` sama digunakan dengan payload berbeda.
- **409 `MENU_UNAVAILABLE`**: Salah satu menu sedang habis.

#### `GET /orders/track/:token` (Publik)
Pelacakan status pesanan pelanggan menggunakan UUID `trackingToken`. Tidak mengembalikan `id` internal database maupun `verifiedBy`.
- **200 OK**:
  ```json
  {
    "data": {
      "code": "BJ-001",
      "trackingToken": "uuid",
      "tableNo": 7,
      "note": "tanpa sambal",
      "total": 30000,
      "status": "baru",
      "paymentStatus": "pending",
      "paymentMethod": "cash",
      "paidAt": null,
      "createdAt": "2026-12-06T08:00:00.000Z",
      "items": [{ "menuItemId": 1, "name": "Chicken Katsu + Nasi", "price": 15000, "qty": 2, "sauce": "Keju" }]
    }
  }
  ```
- **400**: Format `:token` bukan UUID valid.
- **404**: Pesanan tidak ditemukan.

#### `GET /orders` (Admin)
Daftar pesanan berdasarkan tanggal WITA (default hari ini) dan filter status opsional.
- **Query**: `?status=baru|diproses|siap|selesai&date=YYYY-MM-DD`
- **200 OK**: `{ "data": [ ...orderAdminProjection ] }`

#### `GET /orders/:id` (Admin)
Detail pesanan berdasarkan ID numerik (dilindungi JWT untuk mencegah enumerasi oleh publik).
- **200 OK**: `{ "data": { ...orderAdminProjection } }`
- **401 / 404**

#### `GET /orders/stream?token=<JWT>` (Admin · SSE)
Aliran event real-time `created` dan `updated` (`text/event-stream`).

#### `PATCH /orders/:id/payment` (Admin)
Verifikasi pembayaran manual oleh kasir.
- **Body**: `{ "paymentMethod"?: "cash" | "qris" }`
- **200 OK**: Mengisi `paymentStatus = 'paid'`, `paid = true`, `paidAt`, `verifiedBy` (username admin dari JWT), dan memancarkan SSE `updated`.
- **404**: `NOT_FOUND`
- **409**: `ALREADY_PAID`

#### `PATCH /orders/:id/status` (Admin)
Transisi status produksi berurutan: `baru` → `diproses` → `siap` → `selesai`.
- **Body**: `{ "status": "diproses" | "siap" | "selesai" }`
- **200 OK**: Mengubah status dan memancarkan SSE `updated` (tidak memutasi `paymentStatus`).
- **409 `PAYMENT_REQUIRED`**: Mencoba masuk ke `diproses` sebelum pembayaran diverifikasi.
- **409 `INVALID_TRANSITION`**: Urutan status melompat atau mundur.

---

### D. Chatbot Gen AI

#### `POST /chat` (Publik)
Meneruskan pesan pelanggan ke layanan Gen AI dan mencatat ke `chat_history`.
- **Body**: `{ "sessionId"?: "uuid|null", "message": "string (1-300)" }`
- **200 OK**: `{ "data": { "sessionId", "intent", "confidence", "answer", "escalate", "whatsappUrl" } }`
- **503 / 504**: `GENAI_UNAVAILABLE` / `GENAI_TIMEOUT`

#### `GET /chat/history/:sessionId` (Publik)
Mengambil hingga 100 riwayat percakapan untuk `sessionId` UUID tertentu.
- **200 OK**: `{ "data": [{ "message", "intent", "confidence", "answer", "escalate", "whatsappUrl", "createdAt" }] }`

---

### E. Reports & Data Science

#### `GET /reports/summary?month=YYYY-MM` (Admin)
Ringkasan bulanan dalam zona waktu `Asia/Makassar` (WITA).
- **200 OK**:
  ```json
  {
    "data": {
      "month": "2026-12",
      "timezone": "Asia/Makassar",
      "totalOrders": 12,
      "paidOrders": 10,
      "orders": 10,
      "revenue": 350000,
      "averageOrderValue": 35000,
      "topItems": [{ "name": "...", "qty": 15, "revenue": 225000 }],
      "daily": [{ "date": "2026-12-06", "orders": 4, "revenue": 140000 }]
    }
  }
  ```

#### `GET /reports/daily-sales?from=YYYY-MM-DD&to=YYYY-MM-DD` (Admin atau `X-API-Key`)
Data penjualan harian per menu hanya untuk transaksi berstatus `payment_status = 'paid'` (WITA).
- **200 OK**: `{ "data": [{ "date": "2026-12-06", "item": "Chicken Katsu + Nasi", "qty": 5, "revenue": 75000 }] }`
- **400**: Rentang tanggal kosong, tidak valid, atau `from > to`.

#### `GET /reports/forecast` (Admin)
Proxy ke layanan Data Science `GET {DS_API_URL}/forecast`.
- **200 OK**: `{ "data": { "date": "2026-12-07", "items": [{ "name": "beras", "unit": "kg", "predicted": 25 }, { "name": "ayam", "unit": "kg", "predicted": 20 }] } }`
- **503 / 504**: `DS_UNAVAILABLE` / `DS_TIMEOUT`

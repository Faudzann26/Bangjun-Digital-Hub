# Data Science Integration Contract — Bangjun Digital Hub

**Pemilik Data Source & Dashboard Adapter:** FS1 (Express Backend + React Frontend)  
**Pemilik Model Forecasting:** Tim Data Science (REST API)

---

## 1. Alur Integrasi Dua Arah

1. **Data Pull (DS → Express Backend):**  
   Layanan atau pipeline Data Science menarik data historis penjualan harian terbayar dari backend melalui `GET /api/v1/reports/daily-sales`.
2. **Forecast Pull (Express Backend → DS Service):**  
   Saat owner membuka tab **Laporan & stok** di dasbor admin, backend memanggil `GET {DS_API_URL}/forecast` atas nama admin dan menampilkan hasilnya di `Report.jsx`.

---

## 2. Kontrak Endpoint Data Historis (Backend → DS)

### `GET /api/v1/reports/daily-sales?from=YYYY-MM-DD&to=YYYY-MM-DD`

- **Autentikasi:**  
  Header `X-API-Key: <SERVICE_API_KEY>` (atau JWT Admin untuk akses dasbor).
- **Aturan Data:**
  - Hanya menyertakan pesanan dengan `payment_status = 'paid'`.
  - Tanggal dikelompokkan berdasarkan zona waktu **`Asia/Makassar` (WITA)**.
  - Parameter `from` dan `to` wajib diisi (`from <= to`).
- **Response (200 OK)**:
  ```json
  {
    "data": [
      {
        "date": "2026-12-06",
        "item": "Chicken Katsu + Nasi",
        "qty": 14,
        "revenue": 210000
      },
      {
        "date": "2026-12-06",
        "item": "Nasi Goreng Gila",
        "qty": 8,
        "revenue": 160000
      }
    ]
  }
  ```

---

## 3. Kontrak Endpoint Prediksi Stok (DS → Backend)

### `GET {DS_API_URL}/forecast`

- **Headers dari Backend:**
  - `X-API-Key: <DS_API_KEY>` (jika dikonfigurasi)
  - Timeout: `15.000 ms`
- **Response yang Diharapkan (200 OK)**:
  ```json
  {
    "date": "2026-12-07",
    "items": [
      {
        "name": "beras",
        "unit": "kg",
        "predicted": 25
      },
      {
        "name": "ayam",
        "unit": "kg",
        "predicted": 20
      }
    ]
  }
  ```

### Validasi Response di Express (`reports.js`)
Express memvalidasi response layanan DS menggunakan `forecastSchema` (Joi):
- `date`: string minimal 4 karakter (disarankan `YYYY-MM-DD`).
- `items`: array minimal 1 elemen, masing-masing memiliki `name` (string), `unit` (string, mis. `kg`), dan `predicted` (number >= 0).

---

## 4. Penanganan Ketersediaan Layanan & Data Uji

- **Layanan DS belum dikonfigurasi / mati / format salah / timeout:**  
  Backend mengembalikan `503 DS_UNAVAILABLE` atau `504 DS_TIMEOUT`. Dashboard `Report.jsx` menampilkan badge **Layanan DS Tidak Terhubung** dan pesan penjelasan yang jujur. Sistem tidak pernah membuat angka prediksi palsu.
- **Data Sintetis untuk Pengujian Pipeline DS:**  
  Jika data transaksi nyata belum mencukupi saat pengembangan model, tersedia script khusus dev/testing `backend/db/seed-synthetic-sales.js` yang hanya berjalan dengan flag eksplisit `--confirm-synthetic` (tidak pernah dijalankan di database produksi).

---

## 5. Status Integrasi Saat Ini
- **Endpoint `/reports/daily-sales` (Auth `X-API-Key` + WITA + Paid Filter):** Implemented.
- **Endpoint `/reports/forecast` (Proxy + Joi Validation + Error Handling):** Implemented.
- **Dashboard Visualisasi Status & Kartu Prediksi (`Report.jsx`):** Implemented.
- **External DS Forecasting Service (`DS_API_URL`):** **Blocked by External Dependency** (menunggu deployment model & API dari anggota tim Data Science).

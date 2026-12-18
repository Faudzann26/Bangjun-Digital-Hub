# Gen AI Integration Contract — Bangjun Digital Hub

**Pemilik Adapter & Proxy:** FS1 (Express Backend + React Frontend)  
**Pemilik Layanan Inti (Model, Intent, RAG):** AI Engineer (FastAPI / Flask)

---

## 1. Arsitektur Integrasi

```text
React Frontend (ChatBot.jsx)
   │  POST /api/v1/chat { sessionId?, message }
   ▼
Express Backend (routes/chat.js + upstream.js)
   │  POST {GENAI_API_URL}/chat { message }
   │  Header: X-API-Key: {GENAI_API_KEY}
   │  Timeout: 15.000 ms
   ▼
Gen AI Service (FastAPI / Flask)
   ├─ Intent Classification
   └─ RAG over Kedai Bangjun Knowledge Base
```

> API key layanan Gen AI **hanya** disimpan di backend (`GENAI_API_KEY`) dan tidak pernah dikirim ke frontend.

---

## 2. Kontrak Endpoint Gen AI Service

### `POST {GENAI_API_URL}/chat`

- **Headers**:
  - `Content-Type: application/json`
  - `X-API-Key: <GENAI_API_KEY>` (dikirim otomatis oleh `upstream.js` apabila `GENAI_API_KEY` diisi)
- **Request Body**:
  ```json
  {
    "message": "Apa menu terlaris di Kedai Bangjun?"
  }
  ```
- **Response Body (200 OK)**:
  ```json
  {
    "intent": "tanya_menu",
    "confidence": 0.95,
    "answer": "Menu andalan Kedai Bangjun antara lain Chicken Katsu + Nasi dan Nasi Goreng Katsu.",
    "escalate": false
  }
  ```

### Aturan Validasi Response di Express (`chat.js`)
Express memvalidasi response layanan Gen AI menggunakan `aiResponseSchema` (Joi):
- Response harus berupa JSON object (bukan array/null).
- `intent`: string / empty string / `null`.
- `confidence`: angka `0` s/d `1` atau `null`.
- `answer`: string (boleh kosong apabila `escalate: true`).
- `escalate`: boolean (default `false`).

Jika format tidak sesuai, Express menolak dengan `503 GENAI_UNAVAILABLE`.

---

## 3. Penanganan Skenario Bisnis

| Skenario | Perilaku yang Diharapkan dari Layanan Gen AI | Perilaku Backend & Frontend |
|---|---|---|
| Tanya menu / harga / saus / info kedai | Mengembalikan `intent` sesuai domain, `confidence`, `answer` berbasis RAG knowledge base Kedai Bangjun, `escalate: false` | Disimpan ke `chat_history` dan ditampilkan ke pelanggan |
| Pertanyaan di luar konteks kedai | Menjawab sopan bahwa asisten hanya melayani informasi Kedai Bangjun (`escalate: false`) | Disimpan ke `chat_history` dan ditampilkan |
| Keluhan pelanggan (`escalate: true`) | Mengembalikan `intent: "keluhan"`, `escalate: true`, dan pesan penutup singkat | Backend menghasilkan `whatsappUrl` (`https://wa.me/{OWNER_WHATSAPP}?text=Keluhan%3A%20...`); frontend menampilkan tombol **Hubungi WhatsApp pemilik** |
| Layanan Gen AI mati / belum dikonfigurasi / timeout (>15s) | — | Backend mengembalikan `503 GENAI_UNAVAILABLE` atau `504 GENAI_TIMEOUT`; frontend menampilkan pesan jujur beserta tombol **Lihat Menu** dan **Hubungi WhatsApp pemilik**. Sistem pemesanan tetap berjalan normal |

---

## 4. Persistensi & Riwayat Chat
- Setiap percakapan sukses disimpan ke tabel `chat_history` (`session_id`, `message`, `intent`, `confidence`, `answer`, `escalated`, `created_at`).
- Frontend menyimpan `sessionId` di `localStorage` (`bj_chat_session`) dan memulihkan percakapan via `GET /api/v1/chat/history/:sessionId`.

---

## 5. Status Integrasi Saat Ini
- **Backend Proxy, Validasi, Persistensi, & Eskalasi WA:** Implemented.
- **Frontend UI, Session Restore, & Offline Fallback:** Implemented.
- **External Gen AI Server (`GENAI_API_URL`):** **Blocked by External Dependency** (menunggu deployment layanan FastAPI/Flask oleh anggota tim Gen AI).

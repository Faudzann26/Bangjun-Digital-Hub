# Frontend — Bangjun Digital Hub

Aplikasi web **React + Vite + Tailwind CSS + Axios** untuk pelanggan dan staf Kedai Bangjun.

## Menjalankan Lokal & Build
```bash
npm install
cp .env.example .env     # isi VITE_API_URL (default http://localhost:3000/api/v1)
npm run dev              # http://localhost:5173
npm run build            # hasil produksi di folder dist/
```
Pastikan `CORS_ORIGINS` di backend mencakup URL frontend lokal dan produksi.

## Halaman (Hash Routing)
| Alamat | Isi |
|---|---|
| `/` | Landing page, menu favorit, Bangjun Bot (riwayat sesi + fallback WhatsApp jika AI offline) |
| `/#pesan` | Pencarian & filter kategori menu, pilihan saus, keranjang, pilihan metode bayar (`Tunai` / `QRIS Statis`), proteksi double-submit (`clientRequestId`) |
| `/#lacak/<token>` | Konfirmasi & pelacakan pesanan pelanggan memakai `trackingToken` UUID, progres 4 tahap (`baru`, `diproses`, `siap`, `selesai`), status pembayaran, auto-polling 8 detik, dan tombol refresh manual |
| `/#admin` | Dasbor staf (tablet-friendly): Login JWT, Antrean real-time SSE + verifikasi pembayaran manual terpisah, Kelola Menu (CRUD lengkap + filter kategori + konfirmasi hapus), Laporan Bisnis & Prediksi Stok DS |

**QR Meja:** Gunakan URL `https://alamat-frontend/?meja=7#pesan` (ganti nomor meja 1–99). Nomor meja akan terisi otomatis.

## Struktur Kode
- `src/api.js`: Klien Axios dengan interceptor JWT dan pemetaan error terstruktur.
- `src/AppContext.jsx`: State bersama untuk daftar menu dan keranjang belanja.
- `src/lib.js`: Formatter Rupiah, konstanta status/pembayaran/saus, parser hash route, dan penyimpanan riwayat tracking lokal.
- `src/pages/`: `Home.jsx`, `Pesan.jsx`, `TrackOrder.jsx`, `Admin.jsx`, serta `admin/Queue.jsx`, `admin/MenuManager.jsx`, `admin/Report.jsx`.
- `src/components/`: `Nav.jsx`, `Footer.jsx`, `Cart.jsx`, `ChatBot.jsx`, `ui.jsx`.
- `src/index.css`: Tema Tailwind CSS v4 (mode terang & gelap otomatis).

## Deploy (Netlify)
Build command `npm run build`, publish directory `dist`, environment variable `VITE_API_URL`. Aplikasi memakai hash routing sehingga tidak membutuhkan konfigurasi rewrite khusus.

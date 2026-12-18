# FS 3 Support Tasks — Admin Platform (Bangjun Digital Hub)

**Project:** Bangjun Digital Hub (Tim A26-CS167 — Asah 2026)  
**Strategi Tim:** Main Development oleh FS 1 + Limited Support Tasks untuk FS 3 (Admin Platform)  
**Penanggung Jawab Utama & Integrasi:** FS 1

> [!IMPORTANT]
> **Batasan Ruang Lingkup FS 3**
> - Tugas FS 3 berfokus pada **pengujian dasbor admin, pengecekan tampilan antrean pesanan, form menu management, tampilan laporan & visualisasi, UI refinement ringan, dan dokumentasi hasil pengujian admin flow**.
> - **Jangan** mengubah backend (`orders.js`, `menu.js`, `reports.js`), skema/migrasi database, mekanisme autentikasi JWT/SSE, atau formula perhitungan omzet tanpa persetujuan FS 1.
> - Jika ditemukan bug API, autentikasi, atau kalkulasi laporan, catat di laporan pengujian dan eskalasikan ke FS 1.

---

## FS3-01 — Pengujian Admin Dashboard & Autentikasi Staf

- **Task ID:** `FS3-01`
- **Deskripsi pekerjaan:**  
  Menguji alur masuk dan navigasi dasbor staf (`/#admin`): login dengan kredensial valid, penolakan kredensial salah, penanganan sesi habis (`401`), perpindahan antar tab (`Antrean pesanan`, `Kelola menu`, `Laporan & stok`), tombol kembali ke halaman publik, dan fungsi `Keluar` (logout).
- **File yang diperiksa:**
  - `frontend/src/pages/Admin.jsx`
  - `frontend/src/components/ui.jsx`
- **Hasil yang diharapkan:**
  - Form login menampilkan loading state, pesan error jelas saat password salah, dan langsung membuka dasbor setelah berhasil login.
  - Navigasi sidebar/header bekerja baik pada ukuran layar **tablet** (768px–1024px) maupun **desktop** (1280px+).
- **Acceptance Criteria:**
  1. Uji login valid, login gagal, logout, dan perpindahan 3 tab admin tercatat dengan hasil `PASS/FAIL`.
  2. Sidebar dan area konten tidak mengalami overflow atau tab terpotong di resolusi tablet (portrait & landscape).
- **Definition of Done:**
  - Seluruh skenario autentikasi & navigasi admin teruji langsung dan terdokumentasi di `FS3-06`.

---

## FS3-02 — Pemeriksaan Tampilan Order Queue & Verifikasi Pembayaran

- **Task ID:** `FS3-02`
- **Deskripsi pekerjaan:**  
  Memeriksa tampilan dan alur interaksi pada tab **Antrean pesanan**: indikator koneksi SSE (`Real-time aktif` / `Menyambung ulang…`), kartu ringkasan KPI harian, 3 kolom status (`Baru`, `Diproses`, `Siap diantar`), kejelasan badge metode pembayaran (`Tunai` / `QRIS Statis`) & status pembayaran (`Belum bayar` / `Lunas`), alur konfirmasi `Verifikasi Pembayaran`, kondisi tombol `Mulai proses` yang terkunci sebelum lunas, serta daftar pesanan `Selesai Hari Ini`.
- **File yang diperiksa:**
  - `frontend/src/pages/admin/Queue.jsx`
  - `frontend/src/lib.js`
- **Hasil yang diharapkan:**
  - Kasir/dapur dapat membedakan dengan cepat pesanan yang sudah lunas dan yang belum dibayar.
  - Target sentuh tombol pada tablet nyaman ditekan (`min-h-[44px]`), tidak mudah salah pencet, dan pesan sukses/error terlihat jelas.
- **Acceptance Criteria:**
  1. Pengujian alur lengkap `baru (Belum bayar)` → `Verifikasi Pembayaran` → `Mulai proses` → `Tandai siap` → `Selesai` terdokumentasi.
  2. Pesanan baru dari tab pelanggan muncul otomatis di antrean tanpa refresh halaman (real-time SSE).
  3. Keterbacaan kartu pesanan di tablet 768px dan 1024px terverifikasi baik.
- **Definition of Done:**
  - Checklist alur antrean & verifikasi pembayaran terverifikasi dan temuan visual ringan ditindaklanjuti di `FS3-05`.

---

## FS3-03 — Pemeriksaan Form Menu Management

- **Task ID:** `FS3-03`
- **Deskripsi pekerjaan:**  
  Memeriksa antarmuka **Kelola menu**: pencarian menu, filter pill kategori, pengelompokan menu per kategori, tombol cepat `Tandai habis`/`Tersedia lagi`, modal `+ Tambah Menu`, modal `Edit` (nama, harga, kategori, deskripsi, wajib pilih saus, ketersediaan), validasi input form, serta modal konfirmasi `Hapus` (termasuk opsi `Tandai Habis Saja`).
- **File yang diperiksa:**
  - `frontend/src/pages/admin/MenuManager.jsx`
  - `frontend/src/components/ui.jsx`
- **Hasil yang diharapkan:**
  - Modal form tambah/edit mudah digunakan di tablet & desktop, validasi input menolak data kosong/harga negatif dengan pesan jelas, dan modal hapus memberi peringatan yang tepat.
- **Acceptance Criteria:**
  1. Pengujian Tambah Menu, Edit Menu, Validasi Form (nama < 2 karakter, harga negatif), Toggle Habis/Tersedia, dan Konfirmasi Hapus tercatat dengan bukti hasil.
  2. Perubahan di `MenuManager.jsx` langsung terlihat di halaman pemesanan pelanggan (`/#pesan`).
- **Definition of Done:**
  - Seluruh skenario CRUD & validasi menu management teruji dan terdokumentasi di `FS3-06`.

---

## FS3-04 — Pemeriksaan Tampilan Laporan, Visualisasi, dan Status Forecasting

- **Task ID:** `FS3-04`
- **Deskripsi pekerjaan:**  
  Memeriksa tab **Laporan & stok**: filter bulan (`YYYY-MM`), 4 kartu KPI (`Total pesanan masuk`, `Pesanan terbayar`, `Total omzet terverifikasi`, `Rata-rata nilai pesanan`), catatan transparansi omzet vs laba bersih, grafik batang **Omzet Harian** dan **Jumlah Transaksi Terbayar**, daftar **Menu Terlaris**, tabel penjualan rentang tanggal (`from`–`to`), serta kartu **Prediksi Kebutuhan Stok** (status koneksi DS `Terhubung` / `Tidak Terhubung`, tanggal prediksi, satuan `kg`, dan fallback saat DS tidak aktif).
- **File yang diperiksa:**
  - `frontend/src/pages/admin/Report.jsx`
- **Hasil yang diharapkan:**
  - Grafik batang tetap terbaca rapi meski jumlah hari/bar banyak (scroll horizontal halus jika diperlukan di layar kecil) dan tooltip nilai tampil saat hover.
  - Tidak ada istilah "laba bersih" yang menyesatkan pada kartu/tabel laporan.
  - Status saat layanan Data Science mati tampil jujur dan informatif.
- **Acceptance Criteria:**
  1. Filter bulan, filter rentang tanggal valid & invalid (`from > to`), grafik omzet & transaksi, dan tombol `Cek Ulang` pada kartu forecasting telah diuji.
  2. Tampilan tabel dan grafik pada layar tablet & desktop tidak berantakan atau terpotong.
- **Definition of Done:**
  - Checklist laporan & visualisasi selesai diuji dan temuan UI dicatat untuk `FS3-05`.

---

## FS3-05 — UI Refinement Ringan Halaman Admin

- **Task ID:** `FS3-05`
- **Deskripsi pekerjaan:**  
  Melakukan perbaikan UI/UX ringan pada halaman admin (penyesuaian spacing, alignment tabel/grafik, kontras label status, kenyamanan sentuh di tablet, atau kejelasan teks konfirmasi) berdasarkan hasil pemeriksaan `FS3-01` s/d `FS3-04`.
- **File yang diperiksa:**
  - File tampilan admin di `frontend/src/pages/Admin.jsx` dan `frontend/src/pages/admin/` sesuai temuan (tanpa mengubah `api.js` atau aturan bisnis backend).
- **Hasil yang diharapkan:**
  - Temuan tampilan minor di tablet/desktop terselesaikan tanpa memengaruhi logika status pesanan, pembayaran, maupun perhitungan laporan.
- **Acceptance Criteria:**
  1. Perubahan terbatas pada styling Tailwind, layout responsif, atau copywriting UI ringan.
  2. `npm run build` di `frontend/` lulus tanpa error setelah perubahan.
  3. Perubahan disetujui FS 1 sebelum digabung.
- **Definition of Done:**
  - Diff refinement bersih, lolos `npm run build`, dan disetujui oleh FS 1.

---

## FS3-06 — Dokumentasi Hasil Pengujian Admin Flow

- **Task ID:** `FS3-06`
- **Deskripsi pekerjaan:**  
  Menyusun laporan hasil pengujian admin platform (mis. `docs/qa/FS3_ADMIN_QA_REPORT.md`) yang memuat daftar skenario uji, hasil `PASS/FAIL`, tangkapan layar tampilan tablet/desktop, serta daftar temuan bug/UX.
- **File yang diperiksa:**
  - Hasil eksekusi `FS3-01` s/d `FS3-05`
- **Hasil yang diharapkan:**
  - Dokumen laporan QA admin flow tersedia lengkap dan siap menjadi bukti uji coba operasional staf Kedai Bangjun.
- **Acceptance Criteria:**
  1. Memuat hasil pengujian Login, Queue & Verifikasi Pembayaran, Menu CRUD, Laporan & Grafik, serta Kartu Forecasting DS.
  2. Seluruh hasil dicatat secara jujur sesuai eksekusi nyata (termasuk jika layanan DS eksternal masih offline saat diuji).
- **Definition of Done:**
  - Laporan QA tersimpan di repositori dan telah ditinjau oleh FS 1.

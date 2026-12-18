# FS 2 Support Tasks — Customer Platform (Bangjun Digital Hub)

**Project:** Bangjun Digital Hub (Tim A26-CS167 — Asah 2026)  
**Strategi Tim:** Main Development oleh FS 1 + Limited Support Tasks untuk FS 2 (Customer Platform)  
**Penanggung Jawab Utama & Integrasi:** FS 1

> [!IMPORTANT]
> **Batasan Ruang Lingkup FS 2**
> - Tugas FS 2 berfokus pada **pengujian alur pelanggan, pengecekan responsivitas, inspeksi tampilan keranjang/checkout, UI refinement ringan (CSS/spacing/copy/accessibility), dan dokumentasi hasil uji**.
> - **Jangan** mengubah struktur backend, skema database, kontrak API (`src/api.js`), logika idempotency (`clientRequestId`), atau alur routing utama tanpa persetujuan FS 1.
> - Jika ditemukan bug fungsional API atau backend, catat di laporan pengujian dan eskalasikan ke FS 1.

---

## FS2-01 — Pengujian Customer Ordering Flow (End-to-End)

- **Task ID:** `FS2-01`
- **Deskripsi pekerjaan:**  
  Menguji seluruh alur pemesanan pelanggan mulai dari landing page, scan QR meja (`/?meja=7#pesan`), pemilihan meja manual tanpa query `?meja=`, filter kategori, pencarian menu, pemilihan saus wajib pada menu bersaus, penambahan ke keranjang, checkout (Cash & QRIS Statis), hingga halaman konfirmasi dan pelacakan pesanan (`/#lacak/<trackingToken>`), termasuk interaksi dasar Bangjun Bot.
- **File yang diperiksa:**
  - `frontend/src/pages/Home.jsx`
  - `frontend/src/pages/Pesan.jsx`
  - `frontend/src/components/Cart.jsx`
  - `frontend/src/pages/TrackOrder.jsx`
  - `frontend/src/components/ChatBot.jsx`
- **Hasil yang diharapkan:**
  - Seluruh skenario pemesanan berjalan tanpa error console browser maupun crash UI.
  - Menu bertanda habis tidak bisa ditambahkan ke keranjang.
  - Pesanan yang berhasil terkirim langsung mengarahkan pelanggan ke halaman `/#lacak/<token>` dan tombol refresh manual serta auto-polling bekerja.
  - Apabila layanan Gen AI belum aktif (`503`), tampilan fallback ke menu dan WhatsApp pemilik tampil jelas.
- **Acceptance Criteria:**
  1. Minimal 8 skenario uji tercatat (QR meja terisi otomatis, pilih meja manual, pencarian & filter kategori, menu bersaus, menu habis, checkout Cash, checkout QRIS Statis, pelacakan status & refresh).
  2. Setiap skenario memiliki status `PASS` atau `FAIL` beserta tangkapan layar atau catatan error.
  3. Tidak ada kegagalan silent saat koneksi backend dimatikan (pesan error tampil jelas).
- **Definition of Done:**
  - Seluruh skenario telah dijalankan pada aplikasi yang terhubung ke backend lokal/staging dan hasilnya terdokumentasi di `FS2-05`.

---

## FS2-02 — Pemeriksaan Responsivitas Halaman Pelanggan

- **Task ID:** `FS2-02`
- **Deskripsi pekerjaan:**  
  Memeriksa tata letak dan keterbacaan seluruh halaman pelanggan pada ukuran layar **mobile** (360×800 / 390×844), **tablet** (768×1024), dan **desktop** (1280×800 / 1440×900), termasuk mode terang dan gelap (`prefers-color-scheme`), navigasi hamburger mobile, dan tidak adanya horizontal overflow.
- **File yang diperiksa:**
  - `frontend/src/components/Nav.jsx`
  - `frontend/src/components/Footer.jsx`
  - `frontend/src/pages/Home.jsx`
  - `frontend/src/pages/Pesan.jsx`
  - `frontend/src/pages/TrackOrder.jsx`
  - `frontend/src/index.css`
- **Hasil yang diharapkan:**
  - Tidak ada teks terpotong, tombol saling bertumpuk, atau scroll horizontal yang tidak diinginkan pada breakpoint mobile, tablet, maupun desktop.
  - Menu navigasi mobile pada `Nav.jsx` dapat dibuka/tutup dengan nyaman dan target sentuh tombol mudah ditekan di ponsel.
- **Acceptance Criteria:**
  1. Pengecekan dilakukan pada minimal 3 viewport (mobile 360px, tablet 768px, desktop 1280px).
  2. Seluruh komponen utama (hero, kartu menu favorit, daftar menu, kartu keranjang, stepper 4 langkah tracking, chat widget) terbaca rapi di light & dark mode.
  3. Semua temuan masalah layout dicatat lengkap dengan lokasi file dan tangkapan layar.
- **Definition of Done:**
  - Matriks hasil uji responsivitas (3 viewport × 4 halaman pelanggan) selesai diisi dan temuan visual ditindaklanjuti pada `FS2-04`.

---

## FS2-03 — Pemeriksaan Tampilan Shopping Cart dan Checkout

- **Task ID:** `FS2-03`
- **Deskripsi pekerjaan:**  
  Memeriksa detail UX pada keranjang belanja dan proses checkout: kejelasan tombol `+`/`−` jumlah porsi, tampilan nama saus di bawah item, perhitungan total real-time, kejelasan pilihan metode pembayaran (`Tunai di kasir` vs `QRIS Statis di kasir`), input catatan (batas 120 karakter), disabled state saat proses kirim (`Mengirim…`), dan pesan error/empty state saat keranjang kosong.
- **File yang diperiksa:**
  - `frontend/src/components/Cart.jsx`
  - `frontend/src/pages/Pesan.jsx`
- **Hasil yang diharapkan:**
  - Pengguna langsung memahami item apa saja yang ada di keranjang, saus yang dipilih, metode pembayaran yang dipilih, dan total yang harus dibayar.
  - Tombol kirim tidak memicu pengiriman ganda saat ditekan cepat.
- **Acceptance Criteria:**
  1. Kejelasan visual tombol `+` / `−`, label metode bayar aktif, dan ringkasan total terverifikasi di layar ponsel dan desktop.
  2. Empty state keranjang dan pesan validasi keranjang kosong tampil jelas dan konsisten dengan gaya UI.
  3. Kondisi `disabled` saat mengirim pesanan terlihat jelas oleh pengguna.
- **Definition of Done:**
  - Checklist UX keranjang & checkout terverifikasi tanpa temuan blocker, atau perbaikan ringan telah diajukan melalui `FS2-04`.

---

## FS2-04 — UI Refinement Ringan Halaman Pelanggan

- **Task ID:** `FS2-04`
- **Deskripsi pekerjaan:**  
  Melakukan perbaikan UI/UX ringan (misalnya penyesuaian padding, alignment, kontras warna teks/badge, kejelasan label/copywriting Bahasa Indonesia, atau atribut aksesibilitas `aria-label`) berdasarkan temuan dari `FS2-01` s/d `FS2-03`.
- **File yang diperiksa:**
  - File tampilan pelanggan di `frontend/src/pages/` dan `frontend/src/components/` sesuai temuan (tanpa mengubah `api.js` atau kontrak payload).
- **Hasil yang diharapkan:**
  - Temuan visual minor terselesaikan tanpa merusak fungsionalitas atau mengubah identitas visual Bangjun Digital Hub (`DM Sans`, `Fraunces`, palet warna di `index.css`).
- **Acceptance Criteria:**
  1. Setiap perubahan hanya menyentuh styling Tailwind, spacing, atau copywriting UI ringan.
  2. `npm run build` di `frontend/` tetap berhasil tanpa warning/error setelah refinement.
  3. Perubahan direview/dikonfirmasi oleh FS 1 sebelum digabung ke branch utama.
- **Definition of Done:**
  - Pull request / diff refinement bersih, lolos `npm run build`, dan disetujui oleh FS 1.

---

## FS2-05 — Dokumentasi Hasil Pengujian Customer Flow

- **Task ID:** `FS2-05`
- **Deskripsi pekerjaan:**  
  Menyusun dokumen laporan hasil pengujian customer platform (mis. `docs/qa/FS2_CUSTOMER_QA_REPORT.md`) yang merangkum skenario uji, bukti screenshot/log, daftar bug atau catatan UX yang ditemukan, serta status akhir setelah refinement.
- **File yang diperiksa:**
  - Hasil eksekusi `FS2-01` s/d `FS2-04`
- **Hasil yang diharapkan:**
  - Tersedia laporan QA customer flow yang terstruktur dan dapat langsung dijadikan lampiran dokumentasi Capstone Asah 2026.
- **Acceptance Criteria:**
  1. Dokumen memuat tabel skenario uji (ID, Langkah, Ekspektasi, Hasil Aktual, Status `PASS/FAIL`), ringkasan uji responsivitas, dan daftar isu (jika ada).
  2. Tidak mengklaim skenario lulus apabila belum dijalankan secara nyata.
- **Definition of Done:**
  - Laporan QA tersimpan rapi di repositori dan telah ditinjau oleh FS 1.

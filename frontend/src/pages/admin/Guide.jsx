import { useState } from 'react';
import { BarChart3, ClipboardList, UtensilsCrossed } from 'lucide-react';
import { Accordion } from '../../components/Motion.jsx';
import { card } from '../../components/ui.jsx';

const GUIDE = [
  {
    icon: ClipboardList,
    title: 'Menerima dan memproses pesanan',
    steps: [
      'Buka tab Antrean pesanan. Pesanan baru dari meja pelanggan akan muncul otomatis tanpa muat ulang halaman.',
      'Terima pembayaran di kasir (tunai atau QRIS statis), lalu tekan Verifikasi pembayaran pada kartu pesanan.',
      'Perbarui status secara berurutan: Menunggu verifikasi → Diproses → Siap disajikan → Selesai. Pesanan yang belum lunas tidak bisa diproses dapur.',
    ],
  },
  {
    icon: UtensilsCrossed,
    title: 'Mengelola daftar menu',
    steps: [
      'Buka tab Kelola menu untuk menambah menu baru, memperbarui harga, atau mengunggah foto makanan.',
      'Jika bahan menu habis sementara, tekan Tandai habis agar pelanggan tidak bisa memesannya tanpa menghapus data menu.',
    ],
  },
  {
    icon: BarChart3,
    title: 'Membaca laporan omzet dan prediksi stok',
    steps: [
      'Buka tab Laporan & stok lalu pilih bulan atau rentang tanggal yang ingin dilihat.',
      'Angka yang tampil adalah omzet dari transaksi terverifikasi, bukan laba bersih penuh karena biaya sewa, listrik, dan air belum dihitung.',
      'Prediksi kebutuhan beras dan ayam adalah estimasi berbasis model; tetap periksa stok fisik di dapur sebelum berbelanja.',
    ],
  },
];

export default function Guide() {
  const [openIdx, setOpenIdx] = useState(0);

  return (
    <div className="grid gap-5 max-w-[720px]">
      <div>
        <h1 className="font-display font-bold text-2xl sm:text-3xl text-espresso">Panduan staf &amp; pemilik</h1>
        <p className="text-sm text-muted mt-1">Ringkasan alur operasional harian Kedai Bangjun.</p>
      </div>
      <div className="grid gap-3.5">
        {GUIDE.map(({ icon: Icon, title, steps }, idx) => (
          <section key={title} className={`${card} p-5`}>
            <Accordion
              open={openIdx === idx}
              onToggle={() => setOpenIdx((curr) => (curr === idx ? -1 : idx))}
              trigger={
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-[10px] bg-sand text-espresso grid place-items-center shrink-0">
                    <Icon className="w-4.5 h-4.5" strokeWidth={1.75} aria-hidden="true" />
                  </div>
                  <h2 className="font-display font-semibold text-lg text-espresso">{title}</h2>
                </div>
              }
            >
              <ol className="list-decimal pl-5 pt-3.5 mt-3 border-t border-line text-sm text-espresso/85 grid gap-2 leading-relaxed">
                {steps.map((s) => <li key={s}>{s}</li>)}
              </ol>
            </Accordion>
          </section>
        ))}
      </div>
    </div>
  );
}

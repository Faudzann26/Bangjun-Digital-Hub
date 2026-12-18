import { card } from '../../components/ui.jsx';

const GUIDE = [
  ['Menerima pesanan', ['Buka tab Antrean pesanan. Pesanan baru muncul otomatis.', 'Terima pembayaran (tunai atau QRIS), lalu verifikasi pembayarannya.', 'Ubah status berurutan: baru, diproses, siap, selesai. Pesanan yang belum dibayar tidak bisa diproses.']],
  ['Mengelola menu', ['Buka tab Kelola menu untuk menambah, mengubah, atau menghapus menu.', 'Jika bahan habis, tandai menunya habis agar pelanggan tidak bisa memesannya.']],
  ['Membaca laporan', ['Buka tab Laporan & stok lalu pilih bulan.', 'Angka yang tampil adalah omzet, belum dikurangi biaya.', 'Prediksi stok adalah perkiraan. Cek juga stok nyata sebelum belanja.']],
];

export default function Guide() {
  return (
    <div className="grid gap-4 max-w-[640px]">
      <h1 className="font-display font-bold text-3xl">Panduan</h1>
      {GUIDE.map(([title, steps]) => (
        <section key={title} className={`${card} p-4`}>
          <h2 className="font-bold mb-2">{title}</h2>
          <ol className="list-decimal pl-5 text-sm grid gap-1.5">{steps.map((s) => <li key={s}>{s}</li>)}</ol>
        </section>
      ))}
    </div>
  );
}

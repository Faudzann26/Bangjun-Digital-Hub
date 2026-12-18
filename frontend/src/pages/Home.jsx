import { useEffect } from 'react';
import dalam from '../assets/kedai-dalam.jpg';
import depan from '../assets/kedai-depan.jpg';
import { menuImageUrl } from '../api.js';
import { useApp } from '../AppContext.jsx';
import ChatBot from '../components/ChatBot.jsx';
import { Button, Eyebrow, MenuState, Section, Swatch, card } from '../components/ui.jsx';
import { FAVORITES, goto, rp } from '../lib.js';

const STEPS = [
  ['01', 'Scan QR di meja', 'Arahkan kamera ponsel ke kode QR di mejamu. Tidak perlu unduh aplikasi.'],
  ['02', 'Pilih menu favorit', 'Lihat menu lengkap, atur jumlah dan catatan, lalu kirim pesanan.'],
  ['03', 'Pesanan masuk ke dapur', 'Kasir dan dapur menerima pesananmu seketika. Bayar lewat QRIS di kasir.'],
];
const INFO = [
  ['Lokasi', 'Jl. Pramuka, Belatuk 3', 'Masuk ±100 meter, Samarinda'],
  ['Jam buka', 'Isi jam buka kedai', 'Contoh: setiap hari, 10.00–22.00'],
  ['Kontak', 'WhatsApp pemilik', '0823-4465-4743'],
];
const h2 = 'font-display font-bold text-[clamp(1.7rem,4vw,2.3rem)] leading-[1.1] mb-6';

export default function Home() {
  const { menu, menuErr, loadMenu, addToCart } = useApp();
  const favs = menu ? FAVORITES.map(([n, c]) => [menu.find((m) => m.name === n), c]).filter(([m]) => m) : [];

  // Kartu muncul saat digulir ke layar
  useEffect(() => {
    if (!window.IntersectionObserver) return undefined;
    const seen = new IntersectionObserver((list) => list.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('anim-naik'); e.target.classList.remove('opacity-0'); seen.unobserve(e.target); }
    }), { threshold: 0.15 });
    document.querySelectorAll('[data-muncul]').forEach((el) => { el.classList.add('opacity-0'); seen.observe(el); });
    return () => seen.disconnect();
  }, [menu]);

  return (
    <>
      <div className="bg-ink text-on-ink text-center text-[.8rem] py-1.5">Scan QR di meja, pesan dari ponsel, tanpa antre.</div>
      <div className="bg-alt py-14">
        <div className="mx-auto max-w-[1040px] px-5 grid md:grid-cols-[1.1fr_1fr] gap-8 items-center">
          <div className="anim-naik">
            <Eyebrow>Kedai Bangjun · Samarinda</Eyebrow>
            <h1 className="font-display font-bold text-[clamp(2.4rem,6vw,3.8rem)] leading-[1.05] mb-3.5">Makan enak, tanpa antre.</h1>
            <p className="text-muted max-w-[42ch]">Scan QR di meja, pilih menu dari ponsel, dan pesananmu langsung masuk ke dapur.</p>
            <div className="flex flex-wrap gap-2.5 mt-5">
              <Button variant="primary" onClick={() => goto('pesan')}>Pesan Sekarang</Button>
              <Button variant="outline" onClick={() => goto('pesan')}>Lihat Menu</Button>
            </div>
          </div>
          <div className="foto anim-naik">
            <img src={depan} alt="Tampak depan Kedai Bang Jun" className="w-full aspect-[4/3] object-cover" />
          </div>
        </div>
      </div>

      <Section id="cara">
        <Eyebrow>Cara pesan</Eyebrow><h2 className={h2}>Tiga langkah, selesai.</h2>
        <div className="grid md:grid-cols-3 gap-3.5">
          {STEPS.map(([n, t, d]) => (
            <div key={n} data-muncul className={`kartu ${card} p-[18px]`}>
              <b className="font-display text-accent text-2xl block">{n}</b>
              <h3 className="font-bold mt-1.5 mb-1">{t}</h3><p className="text-muted text-sm">{d}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section>
        <Eyebrow>Menu favorit</Eyebrow>
        <div className="flex flex-wrap justify-between items-end gap-3 mb-6">
          <h2 className={`${h2} !mb-0`}>Yang paling sering dipesan.</h2>
          <Button variant="outline" size="sm" onClick={() => goto('pesan')}>Lihat semua menu</Button>
        </div>
        {menu ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            {favs.map(([m, c]) => (
              <div key={m.id} data-muncul className="kartu rounded-2xl p-3">
                {m.imageAt
                  ? <div className="foto mb-2"><img src={menuImageUrl(m)} alt={m.name} loading="lazy" className="w-full aspect-square object-cover" /></div>
                  : <Swatch color={c} className="mb-2" />}
                <div className="flex justify-between gap-1.5 font-bold text-[.92rem]">{m.name}<span className="text-accent">{rp(m.price)}</span></div>
                <p className="text-muted text-[.8rem] mt-0.5 mb-2">{m.description || 'Menu andalan Bangjun'}</p>
                <Button variant="outline" size="sm" disabled={!m.available} onClick={() => { addToCart(m); goto('pesan'); }}>{m.available ? 'Tambah' : 'Habis'}</Button>
              </div>
            ))}
          </div>
        ) : <MenuState err={menuErr} onRetry={loadMenu} />}
      </Section>

      <Section id="tentang" alt>
        <div className="grid md:grid-cols-2 gap-10 items-center">
          <div className="foto" data-muncul>
            <img src={dalam} alt="Suasana meja makan di Kedai Bang Jun" loading="lazy" className="w-full aspect-[4/3] object-cover" />
          </div>
          <div>
            <Eyebrow>Tentang kami</Eyebrow><h2 className={h2}>Masakan rumahan, harga ramah mahasiswa.</h2>
            <p className="text-muted">Kedai Bangjun melayani mahasiswa di Samarinda dengan porsi yang mengenyangkan dan harga yang bersahabat. Kini pesan cukup dari meja lewat ponsel, tanpa antre dan tanpa nota kertas.</p>
          </div>
        </div>
      </Section>

      <Section id="bot" alt>
        <div className="grid md:grid-cols-2 gap-10 items-center">
          <div>
            <Eyebrow>Bangjun Bot</Eyebrow><h2 className={h2}>Tanya menu apa saja, kapan saja.</h2>
            <p className="text-muted mb-4">Bingung memilih menu, harga, atau jam buka? Tanya Bangjun Bot. Kalau ada keluhan, kami teruskan langsung ke pemilik lewat WhatsApp.</p>
            <Button variant="primary" onClick={() => document.getElementById('chatin')?.focus()}>Coba Bangjun Bot</Button>
          </div>
          <ChatBot />
        </div>
      </Section>

      <Section id="kontak">
        <Eyebrow>Info kedai</Eyebrow><h2 className={h2}>Datang dan mampir.</h2>
        <div className="grid md:grid-cols-3 gap-3.5">
          {INFO.map(([k, t, s]) => (
            <div key={k} data-muncul className={`kartu ${card} p-[18px]`}>
              <small className="text-muted block">{k}</small><b className="font-display text-[1.05rem] block">{t}</b><small className="text-muted">{s}</small>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}

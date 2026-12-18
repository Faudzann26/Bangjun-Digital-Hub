import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChefHat,
  Clock,
  ExternalLink,
  MapPin,
  Phone,
  Plus,
  QrCode,
  UtensilsCrossed,
} from 'lucide-react';
import dalam from '../assets/kedai-dalam.jpg';
import depan from '../assets/kedai-depan.jpg';
import { menuImageUrl } from '../api.js';
import { useApp } from '../AppContext.jsx';
import ChatBot from '../components/ChatBot.jsx';
import MenuDetailSheet from '../components/MenuDetailSheet.jsx';
import { TiltCard } from '../components/Motion.jsx';
import { useToast } from '../components/Toast.jsx';
import { Button, Eyebrow, MenuState, Section, StatusBadge, Swatch, card, menuCard } from '../components/ui.jsx';
import { FAVORITES, goto, ownerWhatsappUrl, rp } from '../lib.js';

const STEPS = [
  {
    icon: QrCode,
    title: 'Scan QR di meja',
    desc: 'Arahkan kamera ponsel ke kode QR di mejamu. Menu terbuka langsung di browser tanpa aplikasi.',
  },
  {
    icon: UtensilsCrossed,
    title: 'Pilih menu dan saus',
    desc: 'Atur porsi, pilih saus favorit, tambahkan catatan bila perlu, lalu kirim pesanan.',
  },
  {
    icon: ChefHat,
    title: 'Bayar di kasir, dapur masak',
    desc: 'Tunjukkan kode pesanan di kasir lewat tunai atau QRIS statis. Progres pesanan bisa dipantau langsung.',
  },
];

const h2Cls = 'font-display font-semibold text-[clamp(1.6rem,3.6vw,2.2rem)] leading-[1.15] text-espresso mb-6';

export default function Home() {
  const { menu, menuErr, loadMenu, addToCart } = useApp();
  const toast = useToast();
  const [selected, setSelected] = useState(null); // { item, color }

  const favs = menu
    ? FAVORITES.map(([n, c]) => [menu.find((m) => m.name === n), c]).filter(([m]) => m)
    : [];

  useEffect(() => {
    if (!window.IntersectionObserver) return undefined;
    const seen = new IntersectionObserver(
      (list) => list.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('anim-naik');
          e.target.classList.remove('opacity-0');
          seen.unobserve(e.target);
        }
      }),
      { threshold: 0.12 },
    );
    document.querySelectorAll('[data-muncul]').forEach((el) => {
      el.classList.add('opacity-0');
      seen.observe(el);
    });
    return () => seen.disconnect();
  }, [menu]);

  const handleQuickAdd = (e, item) => {
    e.stopPropagation();
    if (!item.available) return;
    if (item.hasSauce) {
      setSelected({ item, color: '#E2B97E' });
      return;
    }
    addToCart(item);
    toast?.show(`${item.name} ditambahkan ke keranjang`, 'ok');
  };

  return (
    <>
      {/* Hero section — Warm Contemporary split, foto kedai menjadi pusat komposisi */}
      <section className="bg-sand/55 border-b border-line/70 py-10 sm:py-16">
        <div className="mx-auto max-w-[1120px] px-5 grid md:grid-cols-[1.05fr_1fr] gap-8 lg:gap-12 items-center">
          <div>
            <div className="t-stagger-line" style={{ '--stagger-i': 0 }}>
              <Eyebrow>Kedai Bangjun · Samarinda</Eyebrow>
            </div>
            <h1
              className="t-stagger-line font-display font-bold text-[clamp(2.15rem,5vw,3.1rem)] leading-[1.08] tracking-[-0.02em] text-espresso mb-4"
              style={{ '--stagger-i': 1 }}
            >
              Pesan dari meja, tanpa antre nota
            </h1>
            <p
              className="t-stagger-line text-muted text-base sm:text-[17px] leading-relaxed max-w-[44ch]"
              style={{ '--stagger-i': 2 }}
            >
              Pilih Katsu, Pok-Pok, atau Nasi Goreng langsung dari ponsel. Pesanan masuk ke kasir dan dapur seketika, pembayaran tunai atau QRIS statis di kasir.
            </p>
            <div className="t-stagger-line flex flex-wrap gap-3 mt-6" style={{ '--stagger-i': 3 }}>
              <Button variant="primary" className="group h-12 px-6" onClick={() => goto('pesan')}>
                <span>Pesan sekarang</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" strokeWidth={1.75} aria-hidden="true" />
              </Button>
              <Button variant="outline" className="h-12 px-6 bg-card" onClick={() => goto('lacak')}>
                Lacak pesanan
              </Button>
            </div>
          </div>

          <TiltCard maxTilt={7} className="t-stagger-line" cardClassName="foto shadow-sh2 rounded-[20px]">
            <img
              src={depan}
              alt="Tampak depan Kedai Bangjun di Samarinda"
              className="w-full aspect-[4/3] object-cover"
            />
          </TiltCard>
        </div>
      </section>

      {/* Cara pesan */}
      <Section id="cara">
        <Eyebrow>Cara pesan</Eyebrow>
        <h2 className={h2Cls}>Tiga langkah dari meja ke dapur</h2>
        <div className="grid md:grid-cols-3 gap-4">
          {STEPS.map(({ icon: Icon, title, desc }, idx) => (
            <div
              key={title}
              data-muncul
              style={{ animationDelay: `${idx * 70}ms` }}
              className={`kartu ${card} p-5 grid gap-3 content-start`}
            >
              <div className="w-10 h-10 rounded-[12px] bg-sand text-espresso grid place-items-center">
                <Icon className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-display font-semibold text-lg text-espresso mb-1">{title}</h3>
                <p className="text-muted text-sm leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* Menu favorit */}
      <Section className="pt-2">
        <Eyebrow>Menu andalan</Eyebrow>
        <div className="flex flex-wrap justify-between items-end gap-3 mb-6">
          <h2 className={`${h2Cls} !mb-0`}>Yang paling sering dipesan</h2>
          <Button variant="outline" size="sm" onClick={() => goto('pesan')}>
            <span>Lihat semua menu</span>
            <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          </Button>
        </div>

        {menu ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {favs.map(([m, c], idx) => (
              <TiltCard
                key={m.id}
                maxTilt={8}
                onClick={() => setSelected({ item: m, color: c })}
                className="cursor-pointer h-full"
                cardClassName={`kartu ${menuCard} p-3 flex flex-col h-full t-card-in`}
              >
                <div className="relative mb-3" style={{ '--stagger-i': idx }}>
                  {m.imageAt ? (
                    <div className="foto">
                      <img
                        src={menuImageUrl(m)}
                        alt={m.name}
                        loading="lazy"
                        className={`w-full aspect-[4/3] object-cover ${m.available ? '' : 'grayscale-[60%] opacity-75'}`}
                      />
                    </div>
                  ) : (
                    <Swatch color={c} className={m.available ? '' : 'grayscale-[60%] opacity-75'} />
                  )}
                  {!m.available && (
                    <div className="absolute top-2 left-2">
                      <StatusBadge tone="unavailable">Habis</StatusBadge>
                    </div>
                  )}
                </div>

                <h3 className="font-display font-semibold text-base sm:text-[17px] leading-snug text-espresso">
                  {m.name}
                </h3>
                <p className="text-muted text-xs sm:text-sm mt-1 mb-3 line-clamp-2 flex-1">
                  {m.description || 'Menu andalan Kedai Bangjun'}
                </p>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-line/70">
                  <span className="font-semibold text-sm sm:text-base text-espresso tabular-nums">
                    {rp(m.price)}
                  </span>
                  <button
                    type="button"
                    disabled={!m.available}
                    aria-label={`Tambah ${m.name} ke keranjang`}
                    onClick={(e) => handleQuickAdd(e, m)}
                    className="w-11 h-11 rounded-[12px] border border-espresso/20 bg-bg text-espresso hover:bg-espresso hover:text-ivory hover:border-espresso inline-flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                  >
                    <Plus className="w-4.5 h-4.5" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </div>
              </TiltCard>
            ))}
          </div>
        ) : (
          <MenuState err={menuErr} onRetry={loadMenu} skeletonCount={4} />
        )}
      </Section>

      {/* Tentang kami */}
      <Section id="tentang" alt>
        <div className="grid md:grid-cols-2 gap-8 lg:gap-12 items-center">
          <div className="foto shadow-sh1 rounded-[20px]" data-muncul>
            <img
              src={dalam}
              alt="Suasana ruang makan di Kedai Bangjun"
              loading="lazy"
              className="w-full aspect-[4/3] object-cover"
            />
          </div>
          <div>
            <Eyebrow>Tentang kedai</Eyebrow>
            <h2 className={h2Cls}>Masakan rumahan, porsi ramah mahasiswa</h2>
            <p className="text-muted leading-relaxed max-w-[48ch]">
              Sejak 2023 di kawasan Jl. Pramuka Samarinda, Kedai Bangjun melayani mahasiswa dengan porsi yang mengenyangkan dan pilihan saus yang beragam. Kini pemesanan dari meja tercatat rapi secara digital tanpa antre nota kertas.
            </p>
          </div>
        </div>
      </Section>

      {/* Bangjun Bot */}
      <Section id="bot">
        <div className="grid md:grid-cols-2 gap-8 lg:gap-12 items-center">
          <div>
            <Eyebrow>Bangjun Bot</Eyebrow>
            <h2 className={h2Cls}>Tanya menu, saus, atau lokasi kedai</h2>
            <p className="text-muted leading-relaxed mb-5 max-w-[44ch]">
              Bingung memilih menu atau ingin cek pilihan saus sebelum memesan? Tanyakan langsung ke Bangjun Bot. Jika ada keluhan, pesanmu akan diarahkan ke WhatsApp pemilik.
            </p>
            <Button variant="secondary" onClick={() => document.getElementById('chatin')?.focus()}>
              Mulai bertanya
            </Button>
          </div>
          <ChatBot mode="inline" />
        </div>
      </Section>

      {/* Info kedai */}
      <Section id="kontak" alt>
        <Eyebrow>Info kedai</Eyebrow>
        <h2 className={h2Cls}>Datang dan mampir</h2>
        <div className="grid md:grid-cols-3 gap-4">
          <div data-muncul className={`${card} p-5 grid gap-2`}>
            <div className="w-9 h-9 rounded-[10px] bg-sand text-espresso grid place-items-center">
              <MapPin className="w-4.5 h-4.5" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <span className="text-xs font-medium text-muted">Lokasi</span>
            <b className="font-display font-semibold text-base text-espresso">Jl. Pramuka, Belatuk 3</b>
            <span className="text-sm text-muted">Masuk ±100 meter, kawasan kampus Samarinda</span>
          </div>

          <div data-muncul className={`${card} p-5 grid gap-2`}>
            <div className="w-9 h-9 rounded-[10px] bg-sand text-espresso grid place-items-center">
              <Clock className="w-4.5 h-4.5" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <span className="text-xs font-medium text-muted">Jam operasional</span>
            <b className="font-display font-semibold text-base text-espresso">Setiap hari, 10.00–22.00 WITA</b>
            <span className="text-sm text-muted">Dine-in langsung dari meja atau pesan di kasir</span>
          </div>

          <div data-muncul className={`${card} p-5 grid gap-2`}>
            <div className="w-9 h-9 rounded-[10px] bg-sand text-espresso grid place-items-center">
              <Phone className="w-4.5 h-4.5" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <span className="text-xs font-medium text-muted">Kontak pemilik</span>
            <b className="font-display font-semibold text-base text-espresso tabular-nums">0823-4465-4743</b>
            <a
              href={ownerWhatsappUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-terracotta hover:text-terracotta-hover transition-colors"
            >
              <span>Hubungi lewat WhatsApp</span>
              <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
            </a>
          </div>
        </div>
      </Section>

      <MenuDetailSheet
        item={selected?.item || null}
        fallbackColor={selected?.color}
        onClose={() => setSelected(null)}
        onAdded={() => goto('pesan')}
      />
    </>
  );
}

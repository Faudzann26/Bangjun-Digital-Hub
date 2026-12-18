import { MapPin, ReceiptText, ShoppingBag } from 'lucide-react';
import { useApp } from '../AppContext.jsx';
import { MEJA_QR, getRecentOrders, goto, scrollToSection } from '../lib.js';
import { PopNumber } from './Motion.jsx';

const LINKS = [
  ['Cara pesan', 'cara'],
  ['Tentang', 'tentang'],
  ['Bangjun Bot', 'bot'],
  ['Kontak', 'kontak'],
];

export default function Nav({ currentPage = 'home' }) {
  const { count } = useApp();
  const hasRecent = getRecentOrders().length > 0;

  return (
    <header className="sticky top-0 z-30 bg-ivory/95 backdrop-blur-sm border-b border-line pt-[env(safe-area-inset-top,0px)]">
      <div className="mx-auto max-w-[1120px] px-5 h-16 flex items-center gap-3">
        <button
          type="button"
          onClick={() => goto('home')}
          className="font-display font-bold text-xl tracking-[-0.02em] text-espresso mr-auto flex items-center gap-2"
        >
          <span>Kedai Bangjun</span>
        </button>

        {MEJA_QR && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sand text-espresso text-xs font-semibold tabular-nums">
            <MapPin className="w-3.5 h-3.5 text-terracotta" strokeWidth={1.75} aria-hidden="true" />
            Meja {String(MEJA_QR).padStart(2, '0')}
          </span>
        )}

        <nav aria-label="Navigasi utama" className="hidden md:flex items-center gap-1">
          <button
            type="button"
            onClick={() => goto('pesan')}
            className={`px-3 py-2 rounded-[10px] text-sm font-medium transition-colors ${currentPage === 'pesan' ? 'bg-sand text-espresso font-semibold' : 'text-espresso/80 hover:text-espresso hover:bg-sand-soft'
              }`}
          >
            Menu
          </button>
          <button
            type="button"
            onClick={() => goto('lacak')}
            className={`px-3 py-2 rounded-[10px] text-sm font-medium transition-colors inline-flex items-center gap-1.5 ${currentPage === 'lacak' ? 'bg-sand text-espresso font-semibold' : 'text-espresso/80 hover:text-espresso hover:bg-sand-soft'
              }`}
          >
            <span>Lacak pesanan</span>
            {hasRecent && <span className="w-2 h-2 rounded-full bg-terracotta" aria-label="Ada pesanan aktif" />}
          </button>
          {LINKS.map(([label, id]) => (
            <button
              key={id}
              type="button"
              onClick={() => scrollToSection(id)}
              className="px-3 py-2 rounded-[10px] text-sm font-medium text-espresso/80 hover:text-espresso hover:bg-sand-soft transition-colors"
            >
              {label}
            </button>
          ))}
        </nav>

        {/* Mobile direct actions (tanpa hamburger — §13) */}
        <button
          type="button"
          onClick={() => goto('lacak')}
          aria-label="Lacak pesanan"
          className={`md:hidden relative w-11 h-11 rounded-[12px] border inline-flex items-center justify-center transition-colors ${currentPage === 'lacak'
            ? 'border-espresso bg-sand text-espresso'
            : 'border-line bg-card text-espresso hover:bg-sand-soft'
            }`}
        >
          <ReceiptText className="w-4.5 h-4.5" strokeWidth={1.75} aria-hidden="true" />
          {hasRecent && <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-terracotta" />}
        </button>

        <button
          type="button"
          onClick={() => goto('pesan')}
          className="relative min-h-[42px] px-4 py-2 rounded-[12px] bg-espresso hover:bg-espresso-deep text-ivory text-sm font-semibold inline-flex items-center gap-2 transition-colors"
        >
          <ShoppingBag className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Pesan</span>
          <span className="t-badge" data-open={count > 0 ? 'true' : 'false'}>
            <span className="t-badge-dot min-w-[22px] h-[22px] px-1.5 rounded-full bg-terracotta text-white text-[11px] font-bold border-2 border-ivory shadow-sh1">
              <PopNumber value={count} />
            </span>
          </span>
        </button>
      </div>
    </header>
  );
}

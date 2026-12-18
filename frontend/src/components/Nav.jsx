import { useState } from 'react';
import { useApp } from '../AppContext.jsx';
import { getRecentOrders, goto, scrollToSection } from '../lib.js';

const LINKS = [['Cara Pesan', 'cara'], ['Tentang', 'tentang'], ['Bangjun Bot', 'bot'], ['Kontak', 'kontak']];

export default function Nav() {
  const { count } = useApp();
  const [open, setOpen] = useState(false);
  const hasRecent = getRecentOrders().length > 0;

  const navTo = (target) => { setOpen(false); goto(target); };
  const scrollTo = (id) => { setOpen(false); scrollToSection(id); };

  return (
    <nav className="sticky top-0 z-20 bg-bg border-b border-line pt-[env(safe-area-inset-top,0px)]">
      <div className="mx-auto max-w-[1040px] px-5 h-[60px] flex items-center gap-4">
        <button onClick={() => navTo('home')} className="font-display font-bold text-xl mr-auto">Kedai Bangjun</button>
        <button className="hidden md:block text-sm hover:text-accent" onClick={() => navTo('pesan')}>Menu</button>
        <button className="hidden md:block text-sm hover:text-accent" onClick={() => navTo('lacak')}>
          Lacak Pesanan{hasRecent ? ' •' : ''}
        </button>
        {LINKS.map(([l, id]) => (
          <button key={id} className="hidden md:block text-sm hover:text-accent" onClick={() => scrollTo(id)}>{l}</button>
        ))}
        <button className="rounded-full bg-ink text-on-ink px-4 py-1.5 text-sm font-bold" onClick={() => navTo('pesan')}>
          Pesan{count > 0 ? ` (${count})` : ' Sekarang'}
        </button>
        <button
          type="button"
          aria-label="Buka menu navigasi"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="md:hidden px-2.5 py-1.5 rounded-lg border border-line text-sm"
        >
          {open ? 'Tutup' : 'Menu'}
        </button>
      </div>
      {open && (
        <div className="md:hidden border-t border-line bg-bg px-5 py-3 grid gap-2 text-sm">
          <button className="text-left py-1.5 font-medium" onClick={() => navTo('pesan')}>Daftar Menu</button>
          <button className="text-left py-1.5 font-medium" onClick={() => navTo('lacak')}>Lacak Pesanan</button>
          {LINKS.map(([l, id]) => (
            <button key={id} className="text-left py-1.5 text-muted" onClick={() => scrollTo(id)}>{l}</button>
          ))}
        </div>
      )}
    </nav>
  );
}

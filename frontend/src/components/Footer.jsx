import { goto, scrollToSection } from '../lib.js';

export default function Footer() {
  const linkCls = 'text-sm text-ivory/75 hover:text-ivory transition-colors';
  return (
    <footer className="bg-espresso-deep text-ivory pt-12 pb-8 mt-auto">
      <div className="mx-auto max-w-[1120px] px-5 grid gap-8">
        <div className="flex flex-wrap justify-between items-start gap-6">
          <div className="max-w-[34ch]">
            <div className="font-display font-bold text-xl tracking-[-0.02em]">Kedai Bangjun</div>
            <p className="text-sm text-ivory/70 mt-1.5 leading-relaxed">
              Jl. Pramuka, Belatuk 3, Samarinda. Pesan langsung dari meja lewat ponsel, bayar di kasir lewat tunai atau QRIS statis.
            </p>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2.5 items-center">
            <button type="button" className={linkCls} onClick={() => goto('pesan')}>Menu</button>
            <button type="button" className={linkCls} onClick={() => goto('lacak')}>Lacak pesanan</button>
            <button type="button" className={linkCls} onClick={() => scrollToSection('cara')}>Cara pesan</button>
            <button type="button" className={linkCls} onClick={() => scrollToSection('tentang')}>Tentang</button>
            <button type="button" className={linkCls} onClick={() => scrollToSection('bot')}>Bangjun Bot</button>
            <button type="button" className={linkCls} onClick={() => scrollToSection('kontak')}>Kontak</button>
            <button
              type="button"
              onClick={() => goto('admin')}
              className="text-sm text-ivory/90 hover:text-white px-3 py-1.5 rounded-[10px] border border-white/15 hover:bg-white/10 transition-colors"
            >
              Dashboard staf
            </button>
          </div>
        </div>
        <div className="pt-5 border-t border-white/10 flex flex-wrap justify-between gap-2 text-xs text-ivory/55">
          <span>© 2026 Kedai Bangjun · Samarinda</span>
          <span>Bangjun Digital Hub · Tim A26-CS167 · Asah 2026</span>
        </div>
      </div>
    </footer>
  );
}

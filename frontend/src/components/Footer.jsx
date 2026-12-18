import { goto, scrollToSection } from '../lib.js';

export default function Footer() {
  const link = 'ml-3.5 text-sm';
  return (
    <footer className="bg-[#1F1A17] text-[#FBF8F2] pt-9 pb-5">
      <div className="mx-auto max-w-[1040px] px-5 flex flex-wrap justify-between gap-5">
        <div><div className="font-display font-bold text-xl">Kedai Bangjun</div><p className="text-sm opacity-60 mt-1">Pesan dari meja, tanpa antre.</p></div>
        <div>
          <button className={link} onClick={() => goto('pesan')}>Menu</button>
          <button className={link} onClick={() => goto('lacak')}>Lacak Pesanan</button>
          <button className={link} onClick={() => scrollToSection('cara')}>Cara Pesan</button>
          <button className={link} onClick={() => scrollToSection('tentang')}>Tentang</button>
          <button className={link} onClick={() => scrollToSection('bot')}>Bangjun Bot</button>
          <button className={link} onClick={() => scrollToSection('kontak')}>Kontak</button>
          <button className={link} onClick={() => goto('admin')}>Staf</button>
        </div>
        <p className="w-full text-xs opacity-60 mt-3.5">© 2026 Kedai Bangjun · Tim A26-CS167 · Asah 2026</p>
      </div>
    </footer>
  );
}

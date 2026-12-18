import { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { useApp } from '../AppContext.jsx';
import ChatBot from './ChatBot.jsx';
import { BottomSheet } from './Overlay.jsx';

/**
 * Tombol Bangjun Bot melayang kiri-bawah (§13 & wireframe #1/#6).
 * Otomatis naik di atas bar keranjang mobile saat halaman Pesan memiliki item.
 */
export default function FloatingChatBot({ currentPage }) {
  const [open, setOpen] = useState(false);
  const { count } = useApp();

  const liftForCart = currentPage === 'pesan' && count > 0;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Buka Bangjun Bot"
        className={`fixed left-4 sm:left-6 z-30 min-h-[46px] px-4 py-2.5 rounded-full bg-espresso-deep hover:bg-espresso text-ivory shadow-sh2 border border-white/10 inline-flex items-center gap-2 text-sm font-semibold transition-[transform,bottom,background-color] duration-200 ${
          liftForCart ? 'bottom-[88px] lg:bottom-6' : 'bottom-5 sm:bottom-6'
        }`}
      >
        <MessageCircle className="w-4.5 h-4.5 text-sand" strokeWidth={1.75} aria-hidden="true" />
        <span>Bangjun Bot</span>
      </button>

      <BottomSheet
        open={open}
        onClose={() => setOpen(false)}
        title="Bangjun Bot"
        subtitle="Tanya menu, harga, pilihan saus, jam buka, atau lokasi kedai"
        maxWidth="md:max-w-[460px]"
      >
        <ChatBot mode="sheet" onNavigate={() => setOpen(false)} />
      </BottomSheet>
    </>
  );
}

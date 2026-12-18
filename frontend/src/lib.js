export const rp = (n) => 'Rp' + Number(n).toLocaleString('id-ID');

export const SAUCES = ['Saos lada hitam', 'Barbeque', 'Sambal matah', 'Keju', 'Padang', 'Mentai',
  'Teriyaki', 'Gojuchang', 'Salted egg', 'Mayo', 'Saos kari'];

// Menu favorit di landing page (nama harus sama dengan di database) dan warna placeholder fotonya
export const FAVORITES = [['Chicken Katsu + Nasi', '#E2B97E'], ['Nasi Goreng Katsu', '#D6996B'],
  ['Nasi Goreng Gila', '#C96B4B'], ['Mie Bangjades', '#CDAE82']];

export const PAYMENT_METHODS = [
  { value: 'cash', label: 'Tunai di kasir' },
  { value: 'qris', label: 'QRIS Statis di kasir' },
];

export const PAYMENT_LABEL = { cash: 'Tunai', qris: 'QRIS Statis' };

export const ORDER_STEPS = [
  { key: 'baru', label: 'Baru', desc: 'Pesanan masuk, menunggu verifikasi pembayaran di kasir.' },
  { key: 'diproses', label: 'Diproses', desc: 'Pembayaran diterima, dapur sedang menyiapkan pesananmu.' },
  { key: 'siap', label: 'Siap', desc: 'Pesanan siap diantar atau diambil ke mejamu.' },
  { key: 'selesai', label: 'Selesai', desc: 'Pesanan telah selesai disajikan. Selamat menikmati.' },
];

// Kolom antrean dasbor: status, judul, label tombol, status berikutnya, gaya tombol
export const COLUMNS = [
  { status: 'baru', label: 'Baru', action: 'Mulai proses', next: 'diproses', btn: 'bg-accent text-white' },
  { status: 'diproses', label: 'Diproses', action: 'Tandai siap', next: 'siap', btn: 'bg-ink text-on-ink' },
  { status: 'siap', label: 'Siap diantar', action: 'Selesai', next: 'selesai', btn: 'bg-ok text-white' },
];

// QR di meja berisi alamat seperti https://situs-kamu/?meja=7
const m = Number(new URLSearchParams(location.search).get('meja'));
export const MEJA_QR = m >= 1 && m <= 99 ? m : null;

export const goto = (v) => { location.hash = v === 'home' ? '' : v; };

export function parseHash() {
  const raw = location.hash.slice(1);
  if (!raw) return { page: 'home', param: '' };
  const idx = raw.indexOf('/');
  if (idx === -1) return { page: raw, param: '' };
  return { page: raw.slice(0, idx), param: decodeURIComponent(raw.slice(idx + 1)) };
}

export function scrollToSection(id) {
  const go = () => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  if ((location.hash.slice(1) || 'home') === 'home') go();
  else { location.hash = ''; setTimeout(go, 80); }
}

const RECENT_KEY = 'bj_recent_orders';
export function getRecentOrders() {
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch { return []; }
}

export function saveRecentOrder(o) {
  if (!o?.trackingToken) return;
  const item = {
    code: o.code,
    trackingToken: o.trackingToken,
    tableNo: o.tableNo,
    total: o.total,
    paymentMethod: o.paymentMethod,
    createdAt: o.createdAt,
  };
  const next = [item, ...getRecentOrders().filter((x) => x.trackingToken !== o.trackingToken)].slice(0, 5);
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch { /* abaikan storage penuh */ }
}

export const OWNER_WA = '6282344654743';
export const ownerWhatsappUrl = (text = 'Halo Kedai Bangjun, saya ingin bertanya.') =>
  `https://wa.me/${OWNER_WA}?text=${encodeURIComponent(text)}`;

export const newUuid = () => (typeof crypto?.randomUUID === 'function'
  ? crypto.randomUUID()
  : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0;
    return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
  }));

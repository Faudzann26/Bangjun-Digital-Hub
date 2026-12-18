import { useState } from 'react';
import { MapPin, Plus, ReceiptText, Search, ShoppingBag, UtensilsCrossed, X } from 'lucide-react';
import { menuImageUrl } from '../api.js';
import { useApp } from '../AppContext.jsx';
import Cart from '../components/Cart.jsx';
import MenuDetailSheet from '../components/MenuDetailSheet.jsx';
import { PopNumber, SlidingTabs } from '../components/Motion.jsx';
import { BottomSheet } from '../components/Overlay.jsx';
import { useToast } from '../components/Toast.jsx';
import {
  Button,
  EmptyState,
  Eyebrow,
  MenuState,
  StatusBadge,
  Swatch,
  card,
  inputCls,
  menuCard,
} from '../components/ui.jsx';
import { MEJA_QR, getRecentOrders, goto, rp } from '../lib.js';

export default function Pesan() {
  const { menu, menuErr, loadMenu, addToCart, count, total } = useApp();
  const toast = useToast();
  const [meja, setMeja] = useState(MEJA_QR ?? 1);
  const [activeCat, setActiveCat] = useState('Semua');
  const [search, setSearch] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);
  const [cartSheetOpen, setCartSheetOpen] = useState(false);

  const recent = getRecentOrders();
  const activeTable = MEJA_QR ?? meja;

  const cats = menu ? [...new Set(menu.map((m) => m.category))] : [];
  const q = search.trim().toLowerCase();
  const visibleCats = cats.filter((c) => activeCat === 'Semua' || c === activeCat);
  const filterItems = (cat) => menu.filter(
    (m) => m.category === cat
      && (!q || m.name.toLowerCase().includes(q) || (m.description || '').toLowerCase().includes(q)),
  );

  const handleQuickAdd = (e, item) => {
    e.stopPropagation();
    if (!item.available) return;
    if (item.hasSauce) {
      setSelectedItem(item);
      return;
    }
    addToCart(item);
    toast?.show(`${item.name} ditambahkan ke keranjang`, 'ok');
  };

  return (
    <div className={`py-6 sm:py-8 ${count > 0 ? 'pb-28 lg:pb-16' : 'pb-20'}`}>
      <div className="mx-auto max-w-[1120px] px-5">
        {/* Header halaman */}
        <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
          <div>
            <Eyebrow>Daftar menu</Eyebrow>
            <h1 className="font-display font-bold text-3xl sm:text-4xl text-espresso">
              Pesan dari meja
            </h1>
            <p className="text-muted text-sm sm:text-base mt-1">
              Pilih menu dan saus, kirim pesanan, lalu bayar di kasir lewat tunai atau QRIS statis.
            </p>
          </div>
          {recent.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => goto(`lacak/${recent[0].trackingToken}`)}
            >
              <ReceiptText className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              <span className="tabular-nums">Lacak {recent[0].code}</span>
            </Button>
          )}
        </div>

        {/* Bar konteks meja */}
        <div className={`${card} px-4 py-3 mb-5 flex flex-wrap items-center justify-between gap-3 bg-sand-soft/70`}>
          <div className="flex items-center gap-2.5 text-sm">
            <div className="w-9 h-9 rounded-[10px] bg-sand text-terracotta grid place-items-center shrink-0">
              <MapPin className="w-4.5 h-4.5" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div>
              <span className="text-xs text-muted block">
                {MEJA_QR ? 'Terdeteksi dari QR meja' : 'Nomor meja kamu'}
              </span>
              {MEJA_QR ? (
                <b className="font-display font-semibold text-base text-espresso tabular-nums">
                  Meja {String(MEJA_QR).padStart(2, '0')}
                </b>
              ) : (
                <div className="flex items-center gap-2 mt-0.5">
                  <label htmlFor="meja" className="sr-only">Pilih nomor meja</label>
                  <select
                    id="meja"
                    value={meja}
                    onChange={(e) => setMeja(Number(e.target.value))}
                    className="min-h-[36px] px-2.5 py-1 rounded-[10px] border border-line bg-card text-espresso text-sm font-semibold tabular-nums"
                  >
                    {Array.from({ length: 12 }, (_, i) => (
                      <option key={i + 1} value={i + 1}>
                        Meja {String(i + 1).padStart(2, '0')}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>

          <span className="text-xs text-muted">
            Ketuk kartu menu untuk lihat detail &amp; pilih saus
          </span>
        </div>

        {/* Pencarian & Chip kategori sticky (§13) */}
        {menu && (
          <div className="sticky top-16 z-20 -mx-5 px-5 py-3 bg-ivory/95 backdrop-blur-sm border-b border-line/70 mb-6 grid gap-3 sm:flex sm:items-center sm:justify-between">
            <div className="relative sm:w-[270px] shrink-0">
              <Search
                className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari katsu, nasi goreng, minuman"
                aria-label="Cari menu"
                className={`${inputCls} pl-10 pr-10 !min-h-[42px]`}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Hapus pencarian"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg inline-flex items-center justify-center text-muted hover:text-espresso hover:bg-sand-soft"
                >
                  <X className="w-4 h-4" strokeWidth={1.75} />
                </button>
              )}
            </div>

            <SlidingTabs
              options={['Semua', ...cats]}
              value={activeCat}
              onChange={setActiveCat}
              ariaLabel="Filter kategori menu"
            />
          </div>
        )}

        {/* Layout utama: Grid menu + Sidebar Keranjang (desktop) */}
        <div className="grid lg:grid-cols-[1fr_360px] gap-6 items-start">
          <div className="min-w-0">
            {!menu ? (
              <MenuState err={menuErr} onRetry={loadMenu} skeletonCount={6} />
            ) : (() => {
              const sections = visibleCats
                .map((c) => ({ c, items: filterItems(c) }))
                .filter((x) => x.items.length > 0);

              if (sections.length === 0) {
                return (
                  <EmptyState
                    icon={UtensilsCrossed}
                    title="Menu tidak ditemukan"
                    description={`Tidak ada menu yang cocok dengan "${search}". Coba kata kunci lain atau lihat semua kategori.`}
                    action={
                      <Button variant="outline" size="sm" onClick={() => { setSearch(''); setActiveCat('Semua'); }}>
                        Reset pencarian
                      </Button>
                    }
                  />
                );
              }

              return (
                <div className="grid gap-8">
                  {sections.map(({ c, items }) => (
                    <section key={c}>
                      <div className="flex items-baseline justify-between mb-3.5">
                        <h2 className="font-display font-semibold text-xl text-espresso">{c}</h2>
                        <span className="text-xs font-medium text-muted tabular-nums">{items.length} menu</span>
                      </div>

                      <div className="grid grid-cols-2 xl:grid-cols-3 gap-3.5 sm:gap-4">
                        {items.map((m, idx) => (
                          <article
                            key={`${activeCat}-${m.id}`}
                            onClick={() => setSelectedItem(m)}
                            style={{ '--stagger-i': Math.min(idx, 10) }}
                            className={`t-card-in kartu ${menuCard} p-3 flex flex-col cursor-pointer ${m.available ? '' : 'opacity-80'}`}
                          >
                            <div className="relative mb-2.5">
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
                                <Swatch
                                  color="#EFE7DA"
                                  label={m.category}
                                  className={m.available ? '' : 'grayscale-[60%] opacity-75'}
                                />
                              )}

                              {!m.available ? (
                                <div className="absolute top-2 left-2">
                                  <StatusBadge tone="unavailable">Habis</StatusBadge>
                                </div>
                              ) : m.hasSauce ? (
                                <div className="absolute bottom-2 left-2">
                                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-ivory/90 text-espresso border border-line/80">
                                    Pilih saus
                                  </span>
                                </div>
                              ) : null}
                            </div>

                            <h3 className="font-display font-semibold text-sm sm:text-base text-espresso leading-snug">
                              {m.name}
                            </h3>
                            <p className="text-xs text-muted mt-1 mb-3 line-clamp-2 flex-1">
                              {m.available ? (m.description || 'Menu Kedai Bangjun') : 'Sedang habis hari ini'}
                            </p>

                            <div className="flex items-center justify-between gap-2 pt-2 border-t border-line/70">
                              <span className="font-semibold text-sm sm:text-base text-espresso tabular-nums">
                                {rp(m.price)}
                              </span>
                              <button
                                type="button"
                                disabled={!m.available}
                                aria-label={`Tambah ${m.name}`}
                                onClick={(e) => handleQuickAdd(e, m)}
                                className="w-11 h-11 rounded-[12px] border border-espresso/20 bg-bg text-espresso hover:bg-espresso hover:text-ivory hover:border-espresso inline-flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                              >
                                <Plus className="w-4.5 h-4.5" strokeWidth={1.75} aria-hidden="true" />
                              </button>
                            </div>
                          </article>
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              );
            })()}
          </div>

          {/* Desktop sticky Cart sidebar */}
          <div className="hidden lg:block">
            <Cart tableNo={activeTable} onMenuProblem={loadMenu} mode="sidebar" />
          </div>
        </div>
      </div>

      {/* Mobile Sticky Cart Bar (sh-2 — design.md §13 & wireframe #1) */}
      {count > 0 && (
        <div className="lg:hidden fixed inset-x-0 bottom-0 z-30 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] bg-gradient-to-t from-ivory via-ivory/95 to-transparent pointer-events-none">
          <button
            type="button"
            onClick={() => setCartSheetOpen(true)}
            className="pointer-events-auto w-full max-w-[480px] mx-auto min-h-[54px] px-4 py-3 rounded-[16px] bg-terracotta hover:bg-terracotta-hover text-white shadow-sh2 flex items-center justify-between gap-3 transition-colors"
          >
            <span className="inline-flex items-center gap-2.5 font-semibold text-sm">
              <span className="w-7 h-7 rounded-[10px] bg-white/20 grid place-items-center text-xs font-bold">
                <PopNumber value={count} />
              </span>
              <span>Lihat keranjang</span>
            </span>
            <span className="inline-flex items-center gap-1.5 font-display font-bold text-base">
              <ShoppingBag className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              <PopNumber value={rp(total)} />
            </span>
          </button>
        </div>
      )}

      {/* Popup Detail Menu */}
      <MenuDetailSheet
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
      />

      {/* Popup Keranjang & Checkout Mobile */}
      <BottomSheet
        open={cartSheetOpen}
        onClose={() => setCartSheetOpen(false)}
        title="Keranjang & checkout"
        subtitle={`Meja ${String(activeTable).padStart(2, '0')} · Bayar di kasir`}
      >
        <Cart
          tableNo={activeTable}
          onMenuProblem={loadMenu}
          mode="sheet"
          onSuccess={() => setCartSheetOpen(false)}
        />
      </BottomSheet>
    </div>
  );
}

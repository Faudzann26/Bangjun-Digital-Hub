import { menuImageUrl } from '../api.js';
import { useState } from 'react';
import { useApp } from '../AppContext.jsx';
import Cart from '../components/Cart.jsx';
import { Button, Eyebrow, MenuState, card, inputCls } from '../components/ui.jsx';
import { MEJA_QR, SAUCES, getRecentOrders, goto, rp } from '../lib.js';

export default function Pesan() {
  const { menu, menuErr, loadMenu, addToCart } = useApp();
  const [meja, setMeja] = useState(MEJA_QR ?? 1);
  const [sauces, setSauces] = useState({});
  const [activeCat, setActiveCat] = useState('Semua');
  const [search, setSearch] = useState('');
  const recent = getRecentOrders();

  const cats = menu ? [...new Set(menu.map((m) => m.category))] : [];
  const q = search.trim().toLowerCase();
  const visibleCats = cats.filter((c) => activeCat === 'Semua' || c === activeCat);
  const filterItems = (cat) => menu.filter((m) => m.category === cat
    && (!q || m.name.toLowerCase().includes(q) || m.description.toLowerCase().includes(q)));

  return (
    <div className="py-8 pb-16">
      <div className="mx-auto max-w-[1040px] px-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <Eyebrow>Menu</Eyebrow>
            <h1 className="font-display font-bold text-4xl">Pesan dari meja.</h1>
            <p className="text-muted mt-1.5 mb-4">Pilih menu, kirim, lalu bayar di kasir lewat tunai atau QRIS statis.</p>
          </div>
          {recent.length > 0 && (
            <Button variant="outline" size="sm" className="mb-4" onClick={() => goto(`lacak/${recent[0].trackingToken}`)}>
              Lacak pesanan terakhir ({recent[0].code})
            </Button>
          )}
        </div>

        <div className={`${card} border-dashed flex flex-wrap items-center gap-2.5 px-3 py-2.5 mb-4`}>
          <span>{MEJA_QR ? 'Hasil scan QR:' : 'Pilih mejamu:'}</span>
          {MEJA_QR ? <b>Meja {MEJA_QR}</b> : (
            <><label htmlFor="meja">Meja</label>
              <select id="meja" value={meja} onChange={(e) => setMeja(Number(e.target.value))} className={`${inputCls} !w-auto !py-1`}>
                {Array.from({ length: 12 }, (_, i) => <option key={i + 1}>{i + 1}</option>)}
              </select></>
          )}
        </div>

        {menu && (
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari menu (contoh: katsu, nasi goreng)…"
              aria-label="Cari menu"
              className={`${inputCls} sm:max-w-[260px]`}
            />
            <div className="flex flex-wrap gap-1.5">
              {['Semua', ...cats].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCat(cat)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border ${activeCat === cat ? 'bg-ink text-on-ink border-ink' : 'bg-card border-line text-ink'}`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid lg:grid-cols-[1fr_320px] gap-6 items-start">
          <div>
            {!menu ? <MenuState err={menuErr} onRetry={loadMenu} /> : (() => {
              const sections = visibleCats
                .map((c) => ({ c, items: filterItems(c) }))
                .filter((x) => x.items.length > 0);
              if (sections.length === 0) {
                return <div className={`${card} p-5 text-sm text-muted`}>Menu tidak ditemukan untuk pencarian "{search}".</div>;
              }
              return sections.map(({ c, items }) => (
                <div key={c}>
                  <h3 className="font-display font-bold text-lg mt-5 mb-2">{c}</h3>
                  {items.map((m) => (
                    <div key={m.id} className={`${card} flex flex-wrap items-center gap-2.5 px-3 py-2.5 mb-2 ${m.available ? '' : 'opacity-50'}`}>
                      {m.imageAt && <img src={menuImageUrl(m)} alt="" loading="lazy" className="w-16 h-16 rounded-lg object-cover" />}
                      <div className="flex-1 min-w-[150px]">
                        <b className="block">{m.name}</b>
                        <small className="text-muted">{m.available ? (m.description || 'Menu Kedai Bangjun') : 'Sedang habis'}</small>
                      </div>
                      {m.hasSauce && m.available && (
                        <select aria-label={`Saus ${m.name}`} value={sauces[m.id] ?? SAUCES[0]} className={`${inputCls} !w-auto !py-1`}
                          onChange={(e) => setSauces((s) => ({ ...s, [m.id]: e.target.value }))}>
                          {SAUCES.map((s) => <option key={s}>{s}</option>)}
                        </select>
                      )}
                      <b className="text-accent">{rp(m.price)}</b>
                      <Button variant="outline" size="sm" disabled={!m.available} onClick={() => addToCart(m, sauces[m.id])}>Tambah</Button>
                    </div>
                  ))}
                </div>
              ));
            })()}
          </div>
          <Cart tableNo={MEJA_QR ?? meja} onMenuProblem={loadMenu} />
        </div>
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { useApp } from '../AppContext.jsx';
import { PAYMENT_METHODS, goto, newUuid, rp, saveRecentOrder } from '../lib.js';
import { Button, Msg, card, inputCls } from './ui.jsx';

export default function Cart({ tableNo, onMenuProblem }) {
  const { cart, changeQty, clearCart } = useApp();
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [sending, setSending] = useState(false);
  const [msg, setMsg] = useState(null);
  const sendingRef = useRef(false);
  const reqIdRef = useRef(newUuid());
  const total = cart.reduce((a, x) => a + x.price * x.q, 0);

  // Setiap isi keranjang/catatan/meja/metode berubah, buat clientRequestId baru agar aman untuk pesanan berbeda.
  const cartKey = JSON.stringify({ tableNo, note: note.trim(), paymentMethod, cart });
  useEffect(() => {
    reqIdRef.current = newUuid();
  }, [cartKey]);

  async function send() {
    if (sendingRef.current) return;
    if (!cart.length) { setMsg({ t: 'bad', x: 'Keranjang masih kosong. Pilih minimal satu menu.' }); return; }
    sendingRef.current = true;
    setSending(true);
    setMsg({ t: 'wait', x: 'Mengirim pesanan ke dapur…' });
    try {
      const o = await api.createOrder({
        tableNo,
        note: note.trim(),
        paymentMethod,
        clientRequestId: reqIdRef.current,
        items: cart.map((x) => ({ menuItemId: x.id, qty: x.q, ...(x.sa ? { sauce: x.sa } : {}) })),
      });
      saveRecentOrder(o);
      try { sessionStorage.setItem('bj_just_ordered', o.trackingToken); } catch { /* abaikan */ }
      clearCart();
      setNote('');
      reqIdRef.current = newUuid();
      goto(`lacak/${o.trackingToken}`);
    } catch (e) {
      setMsg({ t: 'bad', x: `${e.message} Keranjangmu masih tersimpan.` });
      if (e.code === 'MENU_UNAVAILABLE' || e.code === 'MENU_NOT_FOUND') onMenuProblem();
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }

  return (
    <aside className={`${card} p-4 lg:sticky lg:top-20`}>
      <h3 className="font-display font-bold text-xl mb-2">Keranjang</h3>
      <div aria-live="polite">
        {cart.length ? (
          <ul>
            {cart.map((x, i) => (
              <li key={x.id + x.sa} className="anim-masuk flex justify-between gap-2 py-1.5 border-b border-line text-sm">
                <span>
                  {x.name}
                  {x.sa && <small className="block text-muted">{x.sa}</small>}
                </span>
                <span className="flex items-center gap-1.5 shrink-0">
                  <button aria-label={`Kurangi ${x.name}`} onClick={() => changeQty(i, -1)} className="w-7 h-7 rounded-md border border-line bg-bg">−</button>
                  <span className="w-5 text-center">{x.q}</span>
                  <button aria-label={`Tambah ${x.name}`} onClick={() => changeQty(i, 1)} className="w-7 h-7 rounded-md border border-line bg-bg">+</button>
                </span>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-muted">Belum ada menu dipilih.</p>}
        <div className="flex justify-between font-bold text-lg my-3"><span>Total</span><span>{rp(total)}</span></div>
      </div>

      <fieldset className="mb-3">
        <legend className="text-sm text-muted mb-1.5">Metode bayar di kasir</legend>
        <div className="grid grid-cols-2 gap-2">
          {PAYMENT_METHODS.map((pm) => {
            const active = paymentMethod === pm.value;
            return (
              <button
                key={pm.value}
                type="button"
                aria-pressed={active}
                onClick={() => setPaymentMethod(pm.value)}
                className={`px-2.5 py-2 rounded-lg border text-xs font-bold transition-colors ${active ? 'border-accent bg-accent/10 text-accent' : 'border-line bg-bg text-ink'}`}
              >
                {pm.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <label htmlFor="note" className="text-sm text-muted">Catatan (opsional)</label>
      <textarea id="note" rows={2} maxLength={120} value={note} onChange={(e) => setNote(e.target.value)}
        placeholder="Contoh: tanpa sambal" className={inputCls} />
      <Button variant="primary" className="w-full mt-2.5" disabled={sending} onClick={send}>
        {sending ? 'Mengirim…' : 'Kirim pesanan'}
      </Button>
      {msg && <Msg type={msg.t}>{msg.x}</Msg>}
    </aside>
  );
}

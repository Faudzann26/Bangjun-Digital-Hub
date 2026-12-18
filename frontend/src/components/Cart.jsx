import { useEffect, useRef, useState } from 'react';
import { Banknote, QrCode, ShoppingBag, Trash2 } from 'lucide-react';
import { api } from '../api.js';
import { useApp } from '../AppContext.jsx';
import { PAYMENT_METHODS, goto, newUuid, rp, saveRecentOrder } from '../lib.js';
import { useToast } from './Toast.jsx';
import { PopNumber } from './Motion.jsx';
import { Button, Msg, QuantityStepper, card, inputCls } from './ui.jsx';

export default function Cart({ tableNo, onMenuProblem, mode = 'sidebar', onSuccess }) {
  const { cart, changeQty, removeFromCart, clearCart, total } = useApp();
  const toast = useToast();
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [sending, setSending] = useState(false);
  const [msg, setMsg] = useState(null);
  const [shaking, setShaking] = useState(false);
  const sendingRef = useRef(false);
  const reqIdRef = useRef(newUuid());

  const cartKey = JSON.stringify({ tableNo, note: note.trim(), paymentMethod, cart });
  useEffect(() => {
    reqIdRef.current = newUuid();
  }, [cartKey]);

  const triggerShake = () => {
    setShaking(false);
    requestAnimationFrame(() => setShaking(true));
    setTimeout(() => setShaking(false), 320);
  };

  async function send() {
    if (sendingRef.current) return;
    if (!cart.length) {
      setMsg({ t: 'bad', x: 'Keranjang masih kosong. Pilih minimal satu menu dulu.' });
      triggerShake();
      return;
    }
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
      setMsg(null);
      reqIdRef.current = newUuid();
      toast?.show(`Pesanan ${o.code} berhasil dikirim ke dapur`, 'ok');
      onSuccess?.();
      goto(`lacak/${o.trackingToken}`);
    } catch (e) {
      setMsg({ t: 'bad', x: `${e.message} Keranjangmu tetap tersimpan.` });
      triggerShake();
      if (e.code === 'MENU_UNAVAILABLE' || e.code === 'MENU_NOT_FOUND') onMenuProblem?.();
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }

  const isSheet = mode === 'sheet';

  return (
    <aside className={isSheet ? 'grid gap-4' : `${card} rounded-[20px] p-5 lg:sticky lg:top-20 grid gap-4`}>
      {!isSheet && (
        <div className="flex items-center justify-between border-b border-line pb-3">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-terracotta" strokeWidth={1.75} aria-hidden="true" />
            <h2 className="font-display font-semibold text-xl text-espresso">Keranjang</h2>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-sand text-espresso tabular-nums">
            Meja {String(tableNo).padStart(2, '0')}
          </span>
        </div>
      )}

      <div aria-live="polite">
        {cart.length ? (
          <ul className="divide-y divide-line">
            {cart.map((x, i) => (
              <li key={x.id + x.sa} className="anim-masuk py-3 first:pt-0 flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-sm text-espresso leading-snug">{x.name}</div>
                  {x.sa && <div className="text-xs text-muted mt-0.5">Saus: {x.sa}</div>}
                  <div className="text-xs font-medium text-muted mt-1 tabular-nums">
                    {rp(x.price * x.q)}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <QuantityStepper
                    compact
                    value={x.q}
                    min={0}
                    max={20}
                    label={x.name}
                    onDecrement={() => changeQty(i, -1)}
                    onIncrement={() => changeQty(i, 1)}
                  />
                  <button
                    type="button"
                    onClick={() => removeFromCart(i)}
                    aria-label={`Hapus ${x.name}`}
                    className="w-9 h-9 rounded-[10px] inline-flex items-center justify-center text-muted hover:text-bad hover:bg-bad-bg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="py-6 text-center rounded-[14px] bg-sand-soft/70 border border-dashed border-line px-4">
            <p className="text-sm font-medium text-espresso">Belum ada pesanan</p>
            <p className="text-xs text-muted mt-0.5">Pilih menu dulu untuk mulai memesan.</p>
          </div>
        )}

        <div className="flex justify-between items-baseline pt-3 mt-2 border-t border-line">
          <span className="text-sm font-medium text-muted">Total bayar di kasir</span>
          <span className="font-display font-bold text-xl text-espresso">
            <PopNumber value={rp(total)} />
          </span>
        </div>
      </div>

      <fieldset className="grid gap-2">
        <legend className="text-xs font-semibold text-muted mb-1">Cara bayar di kasir</legend>
        <div className="grid grid-cols-2 gap-2">
          {PAYMENT_METHODS.map((pm) => {
            const active = paymentMethod === pm.value;
            const Icon = pm.value === 'qris' ? QrCode : Banknote;
            return (
              <button
                key={pm.value}
                type="button"
                aria-pressed={active}
                onClick={() => setPaymentMethod(pm.value)}
                className={`min-h-[44px] px-3 py-2 rounded-[12px] border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${active
                  ? 'border-espresso bg-espresso text-ivory'
                  : 'border-line bg-bg text-espresso hover:bg-sand-soft'
                  }`}
              >
                <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>{pm.value === 'cash' ? 'Tunai' : 'QRIS Statis'}</span>
              </button>
            );
          })}
        </div>
        <p className="text-xs text-muted leading-relaxed">
          Tidak ada pembayaran online. Tunjukkan kode pesanan ke kasir setelah mengirim.
        </p>
      </fieldset>

      <div className="grid gap-1.5">
        <label htmlFor={`note-${mode}`} className="text-xs font-semibold text-muted">
          Catatan untuk dapur (opsional)
        </label>
        <textarea
          id={`note-${mode}`}
          rows={2}
          maxLength={120}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Contoh: tanpa sambal, nasi sedikit"
          className={inputCls}
        />
      </div>

      <div className={`t-input ${shaking ? 'is-shaking' : ''}`}>
        <Button
          variant="primary"
          loading={sending}
          disabled={sending}
          onClick={send}
          className="w-full h-12"
        >
          {sending ? 'Mengirim pesanan…' : 'Kirim pesanan'}
        </Button>
      </div>

      {msg && <Msg type={msg.t} className="!mt-0">{msg.x}</Msg>}
    </aside>
  );
}

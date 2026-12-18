import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  ChefHat,
  Clock,
  ReceiptText,
  RefreshCw,
  ShoppingBag,
  UtensilsCrossed,
} from 'lucide-react';
import { api } from '../api.js';
import {
  Button,
  EmptyState,
  Eyebrow,
  Msg,
  StatusBadge,
  SuccessCheck,
  card,
} from '../components/ui.jsx';
import { ORDER_STEPS, PAYMENT_LABEL, getRecentOrders, goto, rp } from '../lib.js';

const POLL_MS = 8000;
const STEP_ICONS = [Clock, ChefHat, UtensilsCrossed, Check];

export default function TrackOrder({ tokenParam }) {
  const recent = getRecentOrders();
  const activeToken = tokenParam || recent[0]?.trackingToken || '';

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(Boolean(activeToken));
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [justOrdered, setJustOrdered] = useState(false);

  useEffect(() => {
    try {
      const hit = sessionStorage.getItem('bj_just_ordered');
      if (hit && hit === activeToken) {
        setJustOrdered(true);
        sessionStorage.removeItem('bj_just_ordered');
      } else {
        setJustOrdered(false);
      }
    } catch { /* abaikan */ }
  }, [activeToken]);

  const fetchStatus = useCallback(async (manual = false) => {
    if (!activeToken) {
      setOrder(null);
      setLoading(false);
      return;
    }
    if (manual) setRefreshing(true);
    try {
      const data = await api.trackOrder(activeToken);
      setOrder(data);
      setErr('');
      setLastUpdated(new Date());
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeToken]);

  useEffect(() => {
    setLoading(Boolean(activeToken));
    setOrder(null);
    setErr('');
    fetchStatus(false);
  }, [activeToken, fetchStatus]);

  useEffect(() => {
    if (!activeToken || order?.status === 'selesai') return undefined;
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') fetchStatus(false);
    }, POLL_MS);
    return () => clearInterval(id);
  }, [activeToken, order?.status, fetchStatus]);

  const currentIdx = order ? ORDER_STEPS.findIndex((s) => s.key === order.status) : -1;

  return (
    <div className="py-8 pb-20">
      <div className="mx-auto max-w-[780px] px-5">
        <Eyebrow>Pelacakan pesanan</Eyebrow>
        <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
          <div>
            <h1 className="font-display font-bold text-3xl sm:text-4xl text-espresso">
              Status pesananmu
            </h1>
            <p className="text-muted text-sm mt-1">
              Status diperbarui otomatis setiap beberapa detik.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => goto('pesan')}>
            <ShoppingBag className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            Pesan lagi
          </Button>
        </div>

        {recent.length > 1 && (
          <div className="flex flex-wrap items-center gap-2 mb-5 text-xs">
            <span className="text-muted font-medium">Pesanan terbaru:</span>
            {recent.map((r) => (
              <button
                key={r.trackingToken}
                type="button"
                onClick={() => goto(`lacak/${r.trackingToken}`)}
                className={`min-h-[34px] px-3 py-1 rounded-full border font-semibold tabular-nums transition-colors ${r.trackingToken === activeToken
                  ? 'bg-espresso text-ivory border-espresso'
                  : 'bg-card border-line text-espresso hover:bg-sand-soft'
                  }`}
              >
                {r.code} · Meja {String(r.tableNo).padStart(2, '0')}
              </button>
            ))}
          </div>
        )}

        {!activeToken ? (
          <EmptyState
            icon={ReceiptText}
            title="Belum ada pesanan yang dilacak"
            description="Setelah kamu mengirim pesanan dari meja, halaman ini akan menampilkan kode pesanan dan progres dapur secara otomatis."
            action={
              <Button variant="primary" onClick={() => goto('pesan')}>
                Lihat menu &amp; pesan
              </Button>
            }
          />
        ) : loading ? (
          <div className={`${card} rounded-[20px] p-6 grid gap-4 t-skel-pulse`} aria-busy="true">
            <div className="h-7 w-40 rounded bg-sand/70" />
            <div className="h-4 w-56 rounded bg-sand/50" />
            <div className="grid sm:grid-cols-4 gap-3 pt-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-24 rounded-[14px] bg-sand/60" />
              ))}
            </div>
          </div>
        ) : err && !order ? (
          <div className={`${card} rounded-[20px] p-6`}>
            <Msg type="bad" className="!mt-0">{err}</Msg>
            <div className="flex flex-wrap gap-2 mt-4">
              <Button variant="outline" size="sm" onClick={() => fetchStatus(true)}>Coba lagi</Button>
              <Button variant="primary" size="sm" onClick={() => goto('pesan')}>Kembali ke menu</Button>
            </div>
          </div>
        ) : order && (
          <div className="grid gap-4">
            {/* Banner konfirmasi pesanan baru dengan SuccessCheck (transitions-dev) */}
            {justOrdered && (
              <div className="rounded-[20px] border border-ok/25 bg-ok-bg p-4 sm:p-5 flex items-center gap-3.5">
                <SuccessCheck active={justOrdered} />
                <div className="min-w-0">
                  <div className="font-display font-semibold text-base sm:text-lg text-ok">
                    Pesanan {order.code} terkirim
                  </div>
                  <p className="text-sm text-espresso/80 mt-0.5">
                    Silakan selesaikan pembayaran di kasir agar dapur segera menyiapkan pesananmu.
                  </p>
                </div>
              </div>
            )}

            {err && <Msg type="bad" className="!mt-0">Gagal memperbarui status: {err}</Msg>}

            {/* Kartu tiket utama */}
            <div className={`${card} rounded-[20px] p-5 sm:p-6`}>
              <div className="flex flex-wrap justify-between items-start gap-4 pb-5 border-b border-line">
                <div>
                  <span className="text-xs font-medium text-muted block">Kode pesanan</span>
                  <b className="font-display font-bold text-3xl sm:text-4xl text-terracotta tabular-nums block mt-0.5">
                    {order.code}
                  </b>
                  <span className="block text-sm text-muted mt-1 tabular-nums">
                    Meja {String(order.tableNo).padStart(2, '0')} ·{' '}
                    {new Date(order.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WITA
                  </span>
                </div>
                <div className="text-left sm:text-right grid gap-2 justify-items-start sm:justify-items-end">
                  <StatusBadge tone={order.paymentStatus === 'paid' ? 'ready' : 'waiting'}>
                    {order.paymentStatus === 'paid' ? 'Pembayaran terverifikasi' : 'Menunggu verifikasi kasir'}
                  </StatusBadge>
                  <span className="text-xs text-muted">
                    Metode bayar: <b className="text-espresso">{PAYMENT_LABEL[order.paymentMethod] || 'Di kasir'}</b>
                  </span>
                </div>
              </div>

              {order.paymentStatus !== 'paid' && (
                <div className="mt-4 p-3.5 rounded-[14px] bg-warn-bg/80 border border-warn/20 text-sm text-espresso">
                  Tunjukkan kode <b className="tabular-nums">{order.code}</b> di kasir untuk pembayaran{' '}
                  <b>{PAYMENT_LABEL[order.paymentMethod] || 'Tunai / QRIS Statis'}</b> sebesar{' '}
                  <b className="tabular-nums">{rp(order.total)}</b>.
                </div>
              )}

              {/* Timeline 4 langkah */}
              <div className="mt-6">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
                  <h2 className="font-display font-semibold text-base text-espresso">Progres pesanan</h2>
                  <div className="flex items-center gap-2.5">
                    {lastUpdated && (
                      <span className="text-xs text-muted tabular-nums">
                        Diperbarui {lastUpdated.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>
                    )}
                    <Button variant="outline" size="xs" loading={refreshing} onClick={() => fetchStatus(true)}>
                      {!refreshing && <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />}
                      Perbarui
                    </Button>
                  </div>
                </div>

                <ol className="grid sm:grid-cols-4 gap-3">
                  {ORDER_STEPS.map((step, idx) => {
                    const done = idx < currentIdx || (order.status === 'selesai' && idx === currentIdx);
                    const active = idx === currentIdx && order.status !== 'selesai';
                    const StepIcon = STEP_ICONS[idx] || Check;
                    return (
                      <li
                        key={step.key}
                        className={`rounded-[14px] border p-3.5 transition-colors ${done
                          ? 'border-ok/30 bg-ok-bg/60'
                          : active
                            ? 'border-terracotta/40 bg-bad-bg/45'
                            : 'border-line bg-bg/70 opacity-65'
                          }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span
                            className={`w-7 h-7 rounded-[10px] grid place-items-center ${done
                              ? 'bg-ok text-white'
                              : active
                                ? 'bg-terracotta text-white'
                                : 'bg-sand text-muted'
                              }`}
                          >
                            <StepIcon className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
                          </span>
                          <span className={`text-xs font-semibold ${done ? 'text-ok' : active ? 'text-terracotta' : 'text-muted'}`}>
                            {step.label}
                          </span>
                        </div>
                        <p className="text-xs text-muted leading-relaxed">{step.desc}</p>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>

            {/* Ringkasan item */}
            <div className={`${card} rounded-[20px] p-5 sm:p-6`}>
              <h2 className="font-display font-semibold text-xl text-espresso mb-3">Ringkasan pesanan</h2>
              <ul className="divide-y divide-line text-sm">
                {order.items.map((item, idx) => (
                  <li key={idx} className="py-2.5 flex justify-between gap-3">
                    <div>
                      <b className="font-semibold text-espresso">
                        <span className="tabular-nums">{item.qty}×</span> {item.name}
                      </b>
                      {item.sauce && <span className="block text-xs text-muted mt-0.5">Saus: {item.sauce}</span>}
                    </div>
                    <span className="font-semibold text-espresso tabular-nums shrink-0">
                      {rp(item.price * item.qty)}
                    </span>
                  </li>
                ))}
              </ul>
              {order.note && (
                <div className="mt-3 pt-3 border-t border-line text-sm text-muted">
                  Catatan: <span className="text-espresso">{order.note}</span>
                </div>
              )}
              <div className="mt-3 pt-3 border-t border-line flex justify-between items-baseline">
                <span className="font-semibold text-base text-espresso">Total pembayaran</span>
                <span className="font-display font-bold text-2xl text-terracotta tabular-nums">
                  {rp(order.total)}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

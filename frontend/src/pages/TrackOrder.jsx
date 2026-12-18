import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { Button, Eyebrow, Msg, Tag, card } from '../components/ui.jsx';
import { ORDER_STEPS, PAYMENT_LABEL, getRecentOrders, goto, rp } from '../lib.js';

const POLL_MS = 8000;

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

  // Polling berkala setiap 8 detik selama pesanan belum berstatus 'selesai'
  useEffect(() => {
    if (!activeToken || order?.status === 'selesai') return undefined;
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') fetchStatus(false);
    }, POLL_MS);
    return () => clearInterval(id);
  }, [activeToken, order?.status, fetchStatus]);

  const currentIdx = order ? ORDER_STEPS.findIndex((s) => s.key === order.status) : -1;

  return (
    <div className="py-8 pb-16">
      <div className="mx-auto max-w-[760px] px-5">
        <Eyebrow>Pelacakan Pesanan</Eyebrow>
        <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
          <div>
            <h1 className="font-display font-bold text-3xl sm:text-4xl">Status pesananmu.</h1>
            <p className="text-muted text-sm mt-1">Status diperbarui otomatis setiap beberapa detik.</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => goto('pesan')}>Pesan lagi</Button>
        </div>

        {recent.length > 1 && (
          <div className="flex flex-wrap items-center gap-2 mb-4 text-xs">
            <span className="text-muted">Pesanan terbaru di perangkat ini:</span>
            {recent.map((r) => (
              <button
                key={r.trackingToken}
                type="button"
                onClick={() => goto(`lacak/${r.trackingToken}`)}
                className={`px-3 py-1 rounded-full border font-bold ${r.trackingToken === activeToken ? 'bg-ink text-on-ink border-ink' : 'bg-card border-line text-ink'}`}
              >
                {r.code} (Meja {r.tableNo})
              </button>
            ))}
          </div>
        )}

        {!activeToken ? (
          <div className={`${card} p-6 text-center`}>
            <h2 className="font-display font-bold text-xl mb-1.5">Belum ada pesanan yang dilacak</h2>
            <p className="text-sm text-muted mb-4">Setelah kamu mengirim pesanan dari meja, halaman ini akan menampilkan status pesananmu secara otomatis.</p>
            <Button variant="primary" onClick={() => goto('pesan')}>Lihat Menu &amp; Pesan</Button>
          </div>
        ) : loading ? (
          <div className={`${card} p-6 text-sm text-muted`}>Memuat detail pesanan…</div>
        ) : err && !order ? (
          <div className={`${card} p-6`}>
            <Msg type="bad">{err}</Msg>
            <div className="flex flex-wrap gap-2 mt-4">
              <Button variant="outline" size="sm" onClick={() => fetchStatus(true)}>Coba lagi</Button>
              <Button variant="primary" size="sm" onClick={() => goto('pesan')}>Kembali ke Menu</Button>
            </div>
          </div>
        ) : order && (
          <div className="grid gap-4">
            {justOrdered && (
              <Msg type="ok">
                Pesanan <b>{order.code}</b> berhasil diterima! Silakan selesaikan pembayaran di kasir agar dapur segera memproses pesananmu.
              </Msg>
            )}
            {err && <Msg type="bad">Gagal memperbarui status: {err}</Msg>}

            {/* Kartu utama kode, meja, metode & status pembayaran */}
            <div className={`${card} p-5`}>
              <div className="flex flex-wrap justify-between items-start gap-3 pb-4 border-b border-line">
                <div>
                  <span className="text-xs uppercase tracking-wider text-muted block">Kode Pesanan</span>
                  <b className="font-display text-3xl text-accent">{order.code}</b>
                  <span className="block text-sm text-muted mt-0.5">
                    Meja {String(order.tableNo).padStart(2, '0')} · {new Date(order.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WITA
                  </span>
                </div>
                <div className="text-left sm:text-right grid gap-1.5">
                  <Tag ok={order.paymentStatus === 'paid'}>
                    {order.paymentStatus === 'paid' ? 'Pembayaran terverifikasi' : 'Menunggu pembayaran di kasir'}
                  </Tag>
                  <span className="text-xs text-muted">
                    Metode: <b>{PAYMENT_LABEL[order.paymentMethod] || 'Belum tercatat'}</b>
                  </span>
                </div>
              </div>

              {order.paymentStatus !== 'paid' && (
                <div className="mt-4 p-3 rounded-lg bg-alt text-sm">
                  Tunjukkan kode <b>{order.code}</b> ke kasir untuk pembayaran{' '}
                  <b>{PAYMENT_LABEL[order.paymentMethod] || 'Tunai / QRIS Statis'}</b> sebesar <b>{rp(order.total)}</b>.
                </div>
              )}

              {/* Progress 4 langkah */}
              <div className="mt-5">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h2 className="font-bold text-sm">Progres Pesanan</h2>
                  <div className="flex items-center gap-2">
                    {lastUpdated && (
                      <span className="text-xs text-muted">
                        Update {lastUpdated.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>
                    )}
                    <Button variant="outline" size="sm" disabled={refreshing} onClick={() => fetchStatus(true)}>
                      {refreshing ? 'Menyegarkan…' : 'Perbarui Status'}
                    </Button>
                  </div>
                </div>

                <ol className="grid sm:grid-cols-4 gap-2.5">
                  {ORDER_STEPS.map((step, idx) => {
                    const done = idx < currentIdx || (order.status === 'selesai' && idx === currentIdx);
                    const active = idx === currentIdx && order.status !== 'selesai';
                    return (
                      <li
                        key={step.key}
                        className={`rounded-xl border p-3 transition-colors ${
                          done ? 'border-ok bg-ok/10'
                            : active ? 'border-accent bg-accent/10'
                              : 'border-line bg-bg opacity-60'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-bold mb-1">
                          <span className={done ? 'text-ok' : active ? 'text-accent' : 'text-muted'}>
                            0{idx + 1} · {step.label}
                          </span>
                          {done && <span className="text-ok">✓</span>}
                          {active && <span className="text-accent">●</span>}
                        </div>
                        <p className="text-xs text-muted">{step.desc}</p>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>

            {/* Ringkasan item dan total */}
            <div className={`${card} p-5`}>
              <h2 className="font-display font-bold text-xl mb-3">Ringkasan Pesanan</h2>
              <ul className="divide-y divide-line text-sm">
                {order.items.map((item, idx) => (
                  <li key={idx} className="py-2 flex justify-between gap-3">
                    <div>
                      <b>{item.qty}× {item.name}</b>
                      {item.sauce && <span className="block text-xs text-muted">Saus: {item.sauce}</span>}
                    </div>
                    <span className="font-medium shrink-0">{rp(item.price * item.qty)}</span>
                  </li>
                ))}
              </ul>
              {order.note && (
                <div className="mt-3 pt-3 border-t border-line text-sm text-muted">
                  Catatan: <span className="text-ink">{order.note}</span>
                </div>
              )}
              <div className="mt-3 pt-3 border-t border-line flex justify-between items-center font-bold text-lg">
                <span>Total Pembayaran</span>
                <span className="text-accent">{rp(order.total)}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

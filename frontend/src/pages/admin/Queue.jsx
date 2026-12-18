import { useCallback, useEffect, useState } from 'react';
import {
  Banknote,
  CheckCircle2,
  Clock,
  QrCode,
  RefreshCw,
} from 'lucide-react';
import { api, streamUrl } from '../../api.js';
import { Accordion } from '../../components/Motion.jsx';
import { ConfirmDialog } from '../../components/Overlay.jsx';
import { useToast } from '../../components/Toast.jsx';
import { Button, Msg, StatusBadge, card } from '../../components/ui.jsx';
import { COLUMNS, PAYMENT_LABEL, PAYMENT_METHODS, rp } from '../../lib.js';

const merge = (list, o) => {
  const next = list.some((x) => x.id === o.id) ? list.map((x) => (x.id === o.id ? o : x)) : [...list, o];
  return next.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
};

const COL_META = {
  baru: { title: 'Menunggu verifikasi', dot: 'bg-[#B47600]', variant: 'primary' },
  diproses: { title: 'Diproses dapur', dot: 'bg-proc', variant: 'dark' },
  siap: { title: 'Siap disajikan', dot: 'bg-ok', variant: 'ok' },
};

/** Daftar pesanan hari ini + pembaruan real-time lewat Server-Sent Events. */
function useOrders(onExpired) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [live, setLive] = useState(false);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    try {
      setOrders(await api.orders());
      setErr('');
    } catch (e) {
      if (e.status === 401) onExpired('Sesi berakhir. Silakan login lagi.');
      else setErr(e.message);
    } finally {
      setLoading(false);
    }
  }, [onExpired]);

  useEffect(() => {
    load();
    let initialOpen = true;
    const es = new EventSource(streamUrl());
    es.onopen = () => {
      setLive(true);
      if (!initialOpen) load();
      initialOpen = false;
    };
    es.onerror = () => { setLive(false); if (es.readyState === 2) load(); };
    const onEvent = (ev) => setOrders((p) => merge(p, JSON.parse(ev.data)));
    es.addEventListener('created', onEvent);
    es.addEventListener('updated', onEvent);
    return () => es.close();
  }, [load]);

  return { orders, setOrders, loading, live, err, setErr, load };
}

export default function Queue({ onExpired }) {
  const { orders, setOrders, loading, live, err, setErr, load } = useOrders(onExpired);
  const toast = useToast();
  const [stepping, setStepping] = useState(null);
  const [verifying, setVerifying] = useState(null);
  const [confirmPay, setConfirmPay] = useState(null); // { order, method }
  const [showCompleted, setShowCompleted] = useState(false);

  async function verifyPayment(o, method) {
    setVerifying(o.id);
    setErr('');
    try {
      const updated = await api.verifyPayment(o.id, method);
      setOrders((p) => merge(p, updated));
      setConfirmPay(null);
      toast?.show(`Pembayaran ${updated.code} (${PAYMENT_LABEL[updated.paymentMethod] || method}) terverifikasi`, 'ok');
    } catch (e) {
      if (e.status === 401) onExpired('Sesi berakhir. Silakan login lagi.');
      setErr(e.message);
      toast?.show(e.message, 'bad');
      if (e.code === 'ALREADY_PAID') load();
    } finally {
      setVerifying(null);
    }
  }

  async function step(o, next) {
    setStepping(o.id);
    setErr('');
    try {
      const updated = await api.setStatus(o.id, next);
      setOrders((p) => merge(p, updated));
      toast?.show(`Status ${updated.code} diperbarui menjadi ${updated.status}`, 'ok');
    } catch (e) {
      if (e.status === 401) onExpired('Sesi berakhir. Silakan login lagi.');
      setErr(e.message);
      toast?.show(e.message, 'bad');
      if (e.code === 'INVALID_TRANSITION' || e.code === 'PAYMENT_REQUIRED') load();
    } finally {
      setStepping(null);
    }
  }

  const unpaidCount = orders.filter((o) => o.paymentStatus !== 'paid').length;
  const completed = orders.filter((o) => o.status === 'selesai');
  const revenue = orders.filter((o) => o.paymentStatus === 'paid').reduce((a, o) => a + o.total, 0);
  const today = new Date().toLocaleDateString('id-ID', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Makassar',
  });

  return (
    <div className="grid gap-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-espresso">Antrean pesanan</h1>
          <p className="text-sm text-muted mt-1">{today} · WITA</p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge tone={live ? 'live' : 'waiting'}>
            {live ? 'Langsung' : 'Menyambung ulang…'}
          </StatusBadge>
          <Button variant="outline" size="sm" onClick={load}>
            <RefreshCw className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            Muat ulang
          </Button>
        </div>
      </div>

      {/* 4 Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          { val: orders.length, label: 'Pesanan masuk', def: 'Total pesanan hari ini' },
          { val: unpaidCount, label: 'Menunggu bayar', def: 'Belum diverifikasi kasir' },
          { val: completed.length, label: 'Pesanan selesai', def: 'Sudah disajikan ke meja' },
          { val: rp(revenue), label: 'Omzet terverifikasi', def: 'Total pesanan lunas hari ini', accent: true },
        ].map((s) => (
          <div key={s.label} className={`${card} p-4`}>
            <span className="text-xs font-medium text-muted block">{s.label}</span>
            <b className={`font-display font-bold text-2xl sm:text-[28px] tabular-nums block mt-1 ${s.accent ? 'text-terracotta' : 'text-espresso'}`}>
              {s.val}
            </b>
            <span className="text-[11px] text-muted block mt-1">{s.def}</span>
          </div>
        ))}
      </div>

      {err && <Msg type="bad" className="!mt-0">{err}</Msg>}

      {/* 3 Kolom Antrean (§21) */}
      {loading ? (
        <div className="grid lg:grid-cols-3 gap-4" aria-busy="true">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-sand/50 rounded-[16px] p-3.5 h-64 t-skel-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid lg:grid-cols-3 gap-4 items-start">
          {COLUMNS.map((c) => {
            const list = orders.filter((o) => o.status === c.status);
            const meta = COL_META[c.status] || { title: c.label, dot: 'bg-olive', variant: 'dark' };
            return (
              <section key={c.status} className="bg-admin-col border border-line rounded-[16px] p-3.5 grid gap-3">
                <div className="flex items-center justify-between px-1">
                  <h2 className="font-display font-semibold text-base text-espresso inline-flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${meta.dot}`} aria-hidden="true" />
                    {meta.title}
                  </h2>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-card border border-line text-muted tabular-nums">
                    {list.length}
                  </span>
                </div>

                {list.length === 0 ? (
                  <div className="border border-dashed border-line rounded-[12px] bg-bg/60 p-5 text-center text-sm text-muted">
                    Belum ada pesanan di tahap ini.
                  </div>
                ) : (
                  <div className="grid gap-3">
                    {list.map((o) => {
                      const isPaid = o.paymentStatus === 'paid';
                      return (
                        <article key={o.id} className={`${card} p-4 grid gap-3`}>
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <b className="font-display font-bold text-base text-espresso tabular-nums">
                              #{o.code}
                            </b>
                            <span className="inline-flex items-center gap-1.5 text-muted tabular-nums">
                              <span className="font-semibold text-espresso">
                                Meja {String(o.tableNo).padStart(2, '0')}
                              </span>
                              <span>·</span>
                              <Clock className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                              {new Date(o.createdAt).toLocaleTimeString('id-ID', {
                                hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar',
                              })}
                            </span>
                          </div>

                          <div className="text-sm text-espresso leading-snug">
                            {o.items.map((i, idx) => (
                              <div key={idx} className="py-0.5">
                                <span className="font-semibold tabular-nums">{i.qty}×</span> {i.name}
                                {i.sauce && <span className="text-xs text-muted"> ({i.sauce})</span>}
                              </div>
                            ))}
                            {o.note && (
                              <div className="mt-2 px-2.5 py-1.5 rounded-[8px] bg-sand-soft text-xs text-espresso">
                                Catatan: {o.note}
                              </div>
                            )}
                          </div>

                          <div className="flex flex-wrap justify-between items-center gap-2 pt-2 border-t border-line">
                            <b className="font-display font-bold text-base text-espresso tabular-nums">
                              {rp(o.total)}
                            </b>
                            <div className="flex flex-wrap gap-1.5">
                              <StatusBadge tone="neutral">
                                {PAYMENT_LABEL[o.paymentMethod] || 'Di kasir'}
                              </StatusBadge>
                              <StatusBadge tone={isPaid ? 'ready' : 'waiting'}>
                                {isPaid ? 'Lunas' : 'Belum bayar'}
                              </StatusBadge>
                            </div>
                          </div>

                          {isPaid && o.paidAt && (
                            <p className="text-[11px] text-muted -mt-1 tabular-nums">
                              Diverifikasi {o.verifiedBy ? `oleh ${o.verifiedBy}` : ''} ·{' '}
                              {new Date(o.paidAt).toLocaleTimeString('id-ID', {
                                hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar',
                              })} WITA
                            </p>
                          )}

                          {/* Aksi kolom */}
                          {c.status === 'baru' && !isPaid ? (
                            <div className="grid gap-2">
                              <Button
                                type="button"
                                variant="ok"
                                size="sm"
                                className="w-full"
                                onClick={() => setConfirmPay({ order: o, method: o.paymentMethod || 'cash' })}
                              >
                                <CheckCircle2 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                                Verifikasi pembayaran
                              </Button>
                              <button
                                type="button"
                                disabled
                                className="w-full min-h-[38px] rounded-[12px] px-3 py-1.5 text-xs font-semibold bg-sand-soft text-muted border border-line cursor-not-allowed"
                              >
                                Mulai proses (menunggu bayar)
                              </button>
                            </div>
                          ) : (
                            <Button
                              type="button"
                              variant={meta.variant}
                              size="sm"
                              loading={stepping === o.id}
                              onClick={() => step(o, c.next)}
                              className="w-full"
                            >
                              {stepping === o.id ? 'Menyimpan…' : c.action}
                            </Button>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* Riwayat pesanan selesai hari ini (Accordion expand 21-accordion) */}
      <div className="pt-3 border-t border-line">
        <Accordion
          open={showCompleted}
          onToggle={() => setShowCompleted((v) => !v)}
          trigger={
            <span className="text-sm font-semibold text-espresso hover:text-terracotta transition-colors">
              Pesanan selesai hari ini ({completed.length})
            </span>
          }
        >
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-3">
            {completed.length === 0 ? (
              <p className="text-sm text-muted">Belum ada pesanan yang selesai hari ini.</p>
            ) : completed.map((o) => (
              <div key={o.id} className={`${card} p-3.5 text-sm grid gap-1.5`}>
                <div className="flex justify-between font-semibold tabular-nums">
                  <span>#{o.code} · Meja {String(o.tableNo).padStart(2, '0')}</span>
                  <span>{rp(o.total)}</span>
                </div>
                <p className="text-xs text-muted">
                  {o.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}
                </p>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted pt-1">
                  <StatusBadge tone="done">{PAYMENT_LABEL[o.paymentMethod] || 'Di kasir'}</StatusBadge>
                  {o.verifiedBy && <span>Verifikasi: {o.verifiedBy}</span>}
                </div>
              </div>
            ))}
          </div>
        </Accordion>
      </div>

      {/* Modal Konfirmasi Verifikasi Pembayaran */}
      <ConfirmDialog
        open={Boolean(confirmPay)}
        onClose={() => setConfirmPay(null)}
        title={confirmPay ? `Verifikasi bayar #${confirmPay.order.code}` : 'Verifikasi pembayaran'}
        description={
          confirmPay
            ? `Pastikan pembayaran sebesar ${rp(confirmPay.order.total)} untuk Meja ${String(confirmPay.order.tableNo).padStart(2, '0')} sudah diterima di kasir.`
            : ''
        }
        confirmLabel="Ya, sudah dibayar"
        confirmVariant="ok"
        busy={Boolean(confirmPay && verifying === confirmPay.order.id)}
        onConfirm={() => confirmPay && verifyPayment(confirmPay.order, confirmPay.method)}
      >
        {confirmPay && (
          <div className="grid gap-2">
            <span className="text-xs font-semibold text-muted">Metode pembayaran yang diterima</span>
            <div className="grid grid-cols-2 gap-2">
              {PAYMENT_METHODS.map((pm) => {
                const active = confirmPay.method === pm.value;
                const Icon = pm.value === 'qris' ? QrCode : Banknote;
                return (
                  <button
                    key={pm.value}
                    type="button"
                    onClick={() => setConfirmPay({ ...confirmPay, method: pm.value })}
                    className={`min-h-[42px] px-3 py-2 rounded-[12px] border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                      active
                        ? 'border-espresso bg-espresso text-ivory'
                        : 'border-line bg-bg text-espresso hover:bg-sand-soft'
                    }`}
                  >
                    <Icon className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                    {PAYMENT_LABEL[pm.value]}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { Calendar, ExternalLink, Info, Package, RefreshCw } from 'lucide-react';
import { api } from '../../api.js';
import { Button, Msg, StatusBadge, card, inputCls } from '../../components/ui.jsx';
import { rp } from '../../lib.js';

const witaDate = (offsetDays = 0) => {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return d.toLocaleDateString('sv-SE', { timeZone: 'Asia/Makassar' });
};

/** Grafik batang Warm Contemporary dengan gridline halus & angka tabular-nums. */
function BarChart({ title, subtitle, summary, rows, valueKey, formatVal, barColor }) {
  const max = Math.max(1, ...rows.map((r) => Number(r[valueKey]) || 0));
  return (
    <div className={`${card} p-5 flex flex-col gap-3`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-display font-semibold text-base text-espresso">{title}</h3>
          {subtitle && <p className="text-xs text-muted mt-0.5">{subtitle}</p>}
        </div>
        {summary && (
          <span className="text-xs font-semibold text-espresso bg-sand-soft px-2.5 py-1 rounded-full tabular-nums">
            {summary}
          </span>
        )}
      </div>

      {rows.length === 0 ? (
        <div className="text-sm text-muted py-10 text-center border border-dashed border-line rounded-[12px] bg-bg/50">
          Belum ada transaksi terverifikasi pada bulan ini.
        </div>
      ) : (
        <div className="relative pt-4 pb-1">
          {/* Muted horizontal gridlines (§4) */}
          <div className="pointer-events-none absolute inset-x-0 top-4 bottom-6 flex flex-col justify-between" aria-hidden="true">
            <div className="border-t border-line/70" />
            <div className="border-t border-line/70 border-dashed" />
            <div className="border-t border-line" />
          </div>

          <div className="relative flex items-end gap-1.5 h-[176px] overflow-x-auto pb-1">
            {rows.map((r) => {
              const val = Number(r[valueKey]) || 0;
              const pct = Math.max(4, Math.round((val / max) * 100));
              return (
                <div
                  key={r.date}
                  title={`${r.date}: ${formatVal(val)}`}
                  className="flex-1 min-w-[24px] h-full flex flex-col justify-end items-center gap-1 group"
                >
                  <span className="text-[10px] font-medium text-muted tabular-nums leading-none">
                    {val > 0 ? (valueKey === 'revenue' ? `${Math.round(val / 1000)}rb` : val) : ''}
                  </span>
                  <div
                    className={`anim-batang w-full max-w-[26px] rounded-t-[6px] transition-opacity group-hover:opacity-85 ${barColor}`}
                    style={{ height: `${pct}%` }}
                  />
                  <span className="text-[10px] text-muted tabular-nums">{r.date.slice(8, 10)}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default function Report({ onExpired }) {
  const [month, setMonth] = useState(() => witaDate(0).slice(0, 7));
  const [sum, setSum] = useState(null);
  const [sumErr, setSumErr] = useState('');
  const [sumLoading, setSumLoading] = useState(true);
  const [margin, setMargin] = useState(35);

  const [from, setFrom] = useState(() => witaDate(-6));
  const [to, setTo] = useState(() => witaDate(0));
  const [rangeRows, setRangeRows] = useState([]);
  const [rangeErr, setRangeErr] = useState('');
  const [rangeLoading, setRangeLoading] = useState(false);

  const [fc, setFc] = useState(null);
  const [fcErr, setFcErr] = useState('');
  const [fcStatus, setFcStatus] = useState('checking'); // checking | connected | unavailable

  const loadSummary = useCallback(async (targetMonth) => {
    setSumLoading(true);
    setSumErr('');
    try {
      setSum(await api.summary(targetMonth));
    } catch (e) {
      if (e.status === 401) onExpired?.('Sesi berakhir. Silakan login lagi.');
      else setSumErr(e.message);
    } finally {
      setSumLoading(false);
    }
  }, [onExpired]);

  const loadRange = useCallback(async (f, t) => {
    if (!f || !t) { setRangeErr('Pilih tanggal awal dan tanggal akhir.'); return; }
    if (f > t) { setRangeErr('Tanggal awal tidak boleh melebihi tanggal akhir.'); return; }
    setRangeLoading(true);
    setRangeErr('');
    try {
      setRangeRows(await api.dailySales(f, t));
    } catch (e) {
      if (e.status === 401) onExpired?.('Sesi berakhir. Silakan login lagi.');
      else setRangeErr(e.message);
    } finally {
      setRangeLoading(false);
    }
  }, [onExpired]);

  const loadForecast = useCallback(async () => {
    setFcStatus('checking');
    setFcErr('');
    try {
      const data = await api.forecast();
      setFc(data);
      setFcStatus('connected');
    } catch (e) {
      if (e.status === 401) onExpired?.('Sesi berakhir. Silakan login lagi.');
      setFc(null);
      setFcErr(e.message);
      setFcStatus('unavailable');
    }
  }, [onExpired]);

  useEffect(() => { loadSummary(month); }, [month, loadSummary]);
  useEffect(() => { loadRange(witaDate(-6), witaDate(0)); }, [loadRange]);
  useEffect(() => { loadForecast(); }, [loadForecast]);

  const topMax = sum?.topItems?.length ? Math.max(1, ...sum.topItems.map((t) => t.qty)) : 1;
  const rangeTotalRevenue = rangeRows.reduce((a, r) => a + r.revenue, 0);
  const rangeTotalQty = rangeRows.reduce((a, r) => a + r.qty, 0);

  return (
    <div className="grid gap-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-espresso">Laporan &amp; stok</h1>
          <p className="text-sm text-muted mt-1">
            Rekap omzet transaksi terverifikasi dalam zona waktu WITA (Asia/Makassar).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={import.meta.env.VITE_STREAMLIT_URL || 'https://kedai-bangjun-analytics.streamlit.app/'}
            target="_blank"
            rel="noreferrer"
            className="min-h-[40px] px-3.5 py-2 rounded-[12px] border border-line bg-card hover:bg-sand-soft text-sm font-semibold text-espresso inline-flex items-center gap-1.5 transition-colors"
          >
            <span>Dashboard analitik</span>
            <ExternalLink className="w-3.5 h-3.5 text-muted" strokeWidth={1.75} aria-hidden="true" />
          </a>
          <div className="flex items-center gap-2">
            <label htmlFor="rep-month" className="text-xs font-medium text-muted inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
              Bulan
            </label>
            <input
              id="rep-month"
              type="month"
              value={month}
              onChange={(e) => e.target.value && setMonth(e.target.value)}
              className={`${inputCls} !w-auto !min-h-[40px] !py-1.5 text-sm tabular-nums`}
            />
          </div>
        </div>
      </div>

      {/* Ringkasan bulanan */}
      {sumLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5" aria-busy="true">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className={`${card} h-28 t-skel-pulse`} />
          ))}
        </div>
      ) : sumErr ? (
        <Msg type="bad" className="!mt-0">{sumErr}</Msg>
      ) : sum && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            {[
              { label: 'Total pesanan masuk', val: sum.totalOrders, def: 'Semua order pada bulan terpilih' },
              { label: 'Pesanan terbayar', val: sum.paidOrders, def: 'Sudah diverifikasi di kasir' },
              { label: 'Omzet terverifikasi', val: rp(sum.revenue), def: 'Total transaksi terbayar (bukan laba bersih)', accent: true },
              { label: 'Rata-rata per pesanan', val: rp(sum.averageOrderValue), def: 'Omzet dibagi pesanan terbayar' },
            ].map((s) => (
              <div key={s.label} className={`${card} p-4`}>
                <span className="text-xs font-medium text-muted block">{s.label}</span>
                <b className={`font-display font-bold text-2xl sm:text-[28px] tabular-nums block mt-1 ${s.accent ? 'text-terracotta' : 'text-espresso'}`}>
                  {s.val}
                </b>
                <span className="text-[11px] text-muted block mt-1 leading-snug">{s.def}</span>
              </div>
            ))}
          </div>

          <div className="flex items-start gap-2.5 text-xs text-muted bg-sand-soft border border-line rounded-[12px] px-4 py-3">
            <Info className="w-4 h-4 text-espresso/70 shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
            <span>
              <b className="text-espresso">Definisi metrik:</b> Omzet adalah total penjualan dari pesanan yang sudah terbayar. Laba bersih penuh belum dihitung karena biaya operasional non-bahan baku (sewa, listrik, air) berada di luar cakupan sistem.
            </span>
          </div>

          {/* Simulasi margin */}
          <div className={`${card} p-5 flex flex-wrap items-center gap-4`}>
            <div className="min-w-[200px]">
              <label htmlFor="margin" className="text-sm font-semibold text-espresso block">
                Simulasi margin perkiraan: <span className="text-terracotta tabular-nums">{margin}%</span>
              </label>
              <span className="text-xs text-muted">Hanya estimasi kasar dari omzet, bukan laba aktual.</span>
            </div>
            <input
              id="margin"
              type="range"
              min={10}
              max={60}
              value={margin}
              onChange={(e) => setMargin(Number(e.target.value))}
              className="flex-1 min-w-[160px] accent-[var(--terracotta)]"
            />
            <div className="text-right ml-auto">
              <span className="text-xs text-muted block">Estimasi selisih</span>
              <b className="font-display font-bold text-2xl text-terracotta tabular-nums">
                {rp(Math.round((sum.revenue * margin) / 100))}
              </b>
            </div>
          </div>

          {/* Grafik (Hierarki: 1 grafik omzet utama + 1 transaksi) */}
          <div className="grid lg:grid-cols-2 gap-4">
            <BarChart
              title="Omzet harian"
              subtitle={`Bulan ${sum.month} · dalam Rupiah (WITA)`}
              summary={rp(sum.revenue)}
              rows={sum.daily || []}
              valueKey="revenue"
              formatVal={rp}
              barColor="bg-terracotta"
            />
            <BarChart
              title="Transaksi terbayar harian"
              subtitle={`Bulan ${sum.month} · jumlah pesanan per hari (WITA)`}
              summary={`${sum.paidOrders} transaksi`}
              rows={sum.daily || []}
              valueKey="orders"
              formatVal={(v) => `${v} transaksi`}
              barColor="bg-espresso"
            />
          </div>

          {/* Menu terlaris */}
          <div className={`${card} p-5`}>
            <div className="flex items-baseline justify-between mb-4">
              <div>
                <h3 className="font-display font-semibold text-base text-espresso">Menu terlaris</h3>
                <p className="text-xs text-muted mt-0.5">Peringkat berdasarkan jumlah porsi terjual bulan {sum.month}.</p>
              </div>
            </div>
            {sum.topItems.length === 0 ? (
              <p className="text-sm text-muted">Belum ada menu terjual pada bulan ini.</p>
            ) : (
              <div className="grid gap-3">
                {sum.topItems.map((t, idx) => (
                  <div key={t.name} className="grid gap-1.5">
                    <div className="flex flex-wrap justify-between items-center gap-2 text-sm">
                      <span className="font-semibold text-espresso">
                        <span className="text-muted tabular-nums mr-1.5">{idx + 1}.</span>
                        {t.name}
                      </span>
                      <span className="text-muted tabular-nums text-xs sm:text-sm">
                        {t.qty} porsi · <b className="text-espresso">{rp(t.revenue)}</b>
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-sand-soft overflow-hidden">
                      <div
                        className="h-full bg-burnt-orange rounded-full transition-[width] duration-300"
                        style={{ width: `${Math.round((t.qty / topMax) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* Prediksi stok bahan baku (Data Science) */}
      <div className={`${card} p-5`}>
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div className="flex items-start gap-2.5">
            <div className="w-9 h-9 rounded-[10px] bg-sand text-espresso grid place-items-center shrink-0">
              <Package className="w-4.5 h-4.5" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display font-semibold text-base text-espresso">
                  Prediksi kebutuhan bahan baku
                </h3>
                <StatusBadge tone="simulation">Data simulasi</StatusBadge>
              </div>
              <p className="text-xs text-muted mt-0.5">
                Estimasi kebutuhan harian beras dan ayam dari layanan Data Science Forecasting (bukan stok fisik aktual).
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge tone={fcStatus === 'connected' ? 'ready' : fcStatus === 'checking' ? 'waiting' : 'unavailable'}>
              {fcStatus === 'connected' ? 'Layanan DS terhubung'
                : fcStatus === 'checking' ? 'Memeriksa koneksi…'
                  : 'Layanan DS tidak aktif'}
            </StatusBadge>
            <Button variant="outline" size="xs" onClick={loadForecast}>
              <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
              Cek ulang
            </Button>
          </div>
        </div>

        {fcStatus === 'checking' ? (
          <div className="grid sm:grid-cols-2 gap-3" aria-busy="true">
            <div className="h-20 rounded-[12px] bg-sand/50 t-skel-pulse" />
            <div className="h-20 rounded-[12px] bg-sand/50 t-skel-pulse" />
          </div>
        ) : fc ? (
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2 text-xs text-muted tabular-nums">
              Tanggal target prediksi: <b className="text-espresso">{fc.date}</b>
            </div>
            {fc.items.map((i) => (
              <div
                key={i.name}
                className="rounded-[14px] border border-line bg-bg p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <b className="font-display font-semibold text-base capitalize text-espresso block">{i.name}</b>
                  <span className="text-xs text-muted">Rekomendasi siapkan kebutuhan ({i.unit})</span>
                </div>
                <b className="font-display font-bold text-2xl sm:text-3xl text-terracotta tabular-nums">
                  {i.predicted} <span className="text-base font-semibold text-muted">{i.unit}</span>
                </b>
              </div>
            ))}
          </div>
        ) : (
          <div className="border border-dashed border-line rounded-[12px] bg-bg/60 p-4 text-sm text-muted">
            <b className="block text-espresso mb-0.5">Prediksi stok sedang tidak tersedia</b>
            <span>
              {fcErr || 'Layanan Data Science belum tersambung atau tidak merespons. Pemesanan dan laporan omzet tetap berjalan normal.'}
            </span>
          </div>
        )}
      </div>

      {/* Tabel penjualan per rentang tanggal */}
      <div className={`${card} p-5`}>
        <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
          <div>
            <h3 className="font-display font-semibold text-base text-espresso">
              Rincian penjualan per rentang tanggal
            </h3>
            <p className="text-xs text-muted mt-0.5">Hanya memuat transaksi terbayar (WITA).</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <input
              type="date"
              aria-label="Tanggal awal"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className={`${inputCls} !w-auto !min-h-[38px] !py-1 text-xs tabular-nums`}
            />
            <span className="text-xs text-muted">s/d</span>
            <input
              type="date"
              aria-label="Tanggal akhir"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className={`${inputCls} !w-auto !min-h-[38px] !py-1 text-xs tabular-nums`}
            />
            <Button variant="dark" size="xs" loading={rangeLoading} onClick={() => loadRange(from, to)}>
              Terapkan
            </Button>
          </div>
        </div>

        {rangeErr && <Msg type="bad" className="!mt-0 mb-3">{rangeErr}</Msg>}
        {!rangeErr && (rangeLoading ? (
          <div className="h-28 rounded-[12px] bg-sand/50 t-skel-pulse" aria-busy="true" />
        ) : rangeRows.length === 0 ? (
          <p className="text-sm text-muted py-4">Tidak ada penjualan terverifikasi pada rentang tanggal ini.</p>
        ) : (
          <div className="overflow-x-auto max-h-[380px] overflow-y-auto border border-line rounded-[12px]">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="sticky top-0 bg-sand-soft z-10">
                <tr className="border-b border-line text-xs font-semibold text-muted">
                  <th className="py-3 px-4">Tanggal</th>
                  <th className="py-3 px-4">Menu</th>
                  <th className="py-3 px-4 text-right">Porsi</th>
                  <th className="py-3 px-4 text-right">Omzet</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line bg-card">
                {rangeRows.map((row, idx) => (
                  <tr key={`${row.date}-${row.item}-${idx}`} className="hover:bg-sand-soft/45 transition-colors">
                    <td className="py-3 px-4 whitespace-nowrap tabular-nums text-muted">{row.date}</td>
                    <td className="py-3 px-4 font-medium text-espresso">{row.item}</td>
                    <td className="py-3 px-4 text-right tabular-nums">{row.qty}</td>
                    <td className="py-3 px-4 text-right font-semibold tabular-nums text-espresso">{rp(row.revenue)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-sand-soft/70">
                <tr className="border-t-2 border-line font-bold">
                  <td colSpan={2} className="py-3 px-4 text-espresso">Total rentang terpilih</td>
                  <td className="py-3 px-4 text-right tabular-nums">{rangeTotalQty}</td>
                  <td className="py-3 px-4 text-right text-terracotta tabular-nums">{rp(rangeTotalRevenue)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        ))}
      </div>
    </div>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { api } from '../../api.js';
import { Button, Msg, Tag, card, inputCls } from '../../components/ui.jsx';
import { rp } from '../../lib.js';

const witaDate = (offsetDays = 0) => {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return d.toLocaleDateString('sv-SE', { timeZone: 'Asia/Makassar' });
};

/** Grafik batang sederhana berbasis Flexbox + Tailwind (tanpa library eksternal besar). */
function BarChart({ title, subtitle, rows, valueKey, formatVal, barColor }) {
  const max = Math.max(1, ...rows.map((r) => Number(r[valueKey]) || 0));
  return (
    <div className={`${card} p-4`}>
      <div className="mb-3">
        <h3 className="font-bold text-sm">{title}</h3>
        {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
      </div>
      {rows.length === 0 ? (
        <p className="text-sm text-muted py-6 text-center border border-dashed border-line rounded-lg">
          Belum ada transaksi terverifikasi pada bulan ini.
        </p>
      ) : (
        <div className="flex items-end gap-1.5 h-[160px] pt-4 overflow-x-auto pb-1">
          {rows.map((r) => {
            const val = Number(r[valueKey]) || 0;
            const pct = Math.max(4, Math.round((val / max) * 100));
            return (
              <div
                key={r.date}
                title={`${r.date}: ${formatVal(val)}`}
                className="flex-1 min-w-[22px] h-full flex flex-col justify-end items-center gap-1"
              >
                <span className="text-[10px] text-muted leading-none">{val > 0 ? (valueKey === 'revenue' ? Math.round(val / 1000) + 'k' : val) : ''}</span>
                <div className={`anim-batang w-full max-w-[28px] rounded-t-md ${barColor}`} style={{ height: `${pct}%` }} />
                <span className="text-[10px] text-muted">{r.date.slice(8, 10)}</span>
              </div>
            );
          })}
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
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-3xl sm:text-4xl">Laporan &amp; stok</h1>
          <p className="text-sm text-muted mt-1">Rekap omzet transaksi terverifikasi dalam zona waktu WITA (Asia/Makassar).</p>
        </div>
        <div className="flex items-center gap-2">
          {(
            <a href={import.meta.env.VITE_STREAMLIT_URL || 'https://kedai-bangjun-analytics.streamlit.app/'} target="_blank" rel="noreferrer" className="text-sm text-accent underline">Dasbor analitik</a>
          )}
          <label htmlFor="rep-month" className="text-sm text-muted">Bulan:</label>
          <input
            id="rep-month"
            type="month"
            value={month}
            onChange={(e) => e.target.value && setMonth(e.target.value)}
            className={`${inputCls} !w-auto !py-1.5 text-sm`}
          />
        </div>
      </div>

      {/* Ringkasan bulanan */}
      {sumLoading ? (
        <p className="text-sm text-muted">Memuat laporan bulanan…</p>
      ) : sumErr ? (
        <Msg type="bad">{sumErr}</Msg>
      ) : sum && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className={`${card} px-4 py-3`}>
              <b className="font-display text-2xl block">{sum.totalOrders}</b>
              <span className="text-xs text-muted">Total pesanan masuk</span>
            </div>
            <div className={`${card} px-4 py-3`}>
              <b className="font-display text-2xl block">{sum.paidOrders}</b>
              <span className="text-xs text-muted">Pesanan terbayar</span>
            </div>
            <div className={`${card} px-4 py-3`}>
              <b className="font-display text-2xl text-accent block">{rp(sum.revenue)}</b>
              <span className="text-xs text-muted">Total omzet terverifikasi</span>
            </div>
            <div className={`${card} px-4 py-3`}>
              <b className="font-display text-2xl block">{rp(sum.averageOrderValue)}</b>
              <span className="text-xs text-muted">Rata-rata nilai pesanan</span>
            </div>
          </div>

          <p className="text-xs text-muted bg-alt border border-line rounded-lg px-3 py-2">
            Catatan keuangan: Sistem menampilkan <b>omzet</b> (total penjualan dari pesanan yang sudah dibayar).
            Laba bersih belum dihitung karena data biaya bahan baku dan biaya operasional belum tersedia.
          </p>

          <div className={`${card} p-4 flex flex-wrap items-center gap-3`}>
            <label htmlFor="margin" className="text-sm">Perkiraan margin laba: <b>{margin}%</b></label>
            <input id="margin" type="range" min={10} max={60} value={margin} onChange={(e) => setMargin(Number(e.target.value))} className="accent-[var(--accent)]" />
            <span className="ml-auto text-sm">Estimasi laba: <b className="font-display text-2xl text-accent">{rp(Math.round(sum.revenue * margin / 100))}</b></span>
            <small className="w-full text-muted">Hanya perkiraan dari omzet dikali margin, bukan laba sebenarnya.</small>
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            <BarChart
              title="Grafik Omzet Harian"
              subtitle={`Bulan ${sum.month} (dalam Rupiah, WITA)`}
              rows={sum.daily || []}
              valueKey="revenue"
              formatVal={rp}
              barColor="bg-accent"
            />
            <BarChart
              title="Grafik Jumlah Transaksi Terbayar"
              subtitle={`Bulan ${sum.month} (jumlah pesanan per hari, WITA)`}
              rows={sum.daily || []}
              valueKey="orders"
              formatVal={(v) => `${v} transaksi`}
              barColor="bg-ink"
            />
          </div>

          <div className={`${card} p-4`}>
            <h3 className="font-bold text-sm mb-3">Menu terlaris ({sum.month})</h3>
            {sum.topItems.length === 0 ? (
              <p className="text-sm text-muted">Belum ada menu terjual pada bulan ini.</p>
            ) : (
              <div className="grid gap-2.5">
                {sum.topItems.map((t, idx) => (
                  <div key={t.name} className="grid gap-1">
                    <div className="flex flex-wrap justify-between items-center gap-2 text-sm">
                      <span><b>{idx + 1}. {t.name}</b></span>
                      <span className="text-muted">{t.qty} porsi · <b className="text-ink">{rp(t.revenue)}</b></span>
                    </div>
                    <div className="h-2 rounded-full bg-alt overflow-hidden">
                      <div className="h-full bg-accent rounded-full" style={{ width: `${Math.round((t.qty / topMax) * 100)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* Data penjualan per rentang tanggal */}
      <div className={`${card} p-4`}>
        <div className="flex flex-wrap items-end justify-between gap-3 mb-3">
          <div>
            <h3 className="font-bold text-sm">Data penjualan berdasarkan rentang tanggal</h3>
            <p className="text-xs text-muted">Hanya memuat transaksi terbayar (WITA).</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <input type="date" aria-label="Tanggal awal" value={from} onChange={(e) => setFrom(e.target.value)}
              className={`${inputCls} !w-auto !py-1 text-xs`} />
            <span className="text-muted">s/d</span>
            <input type="date" aria-label="Tanggal akhir" value={to} onChange={(e) => setTo(e.target.value)}
              className={`${inputCls} !w-auto !py-1 text-xs`} />
            <Button variant="dark" size="sm" disabled={rangeLoading} onClick={() => loadRange(from, to)}>
              {rangeLoading ? 'Memuat…' : 'Terapkan'}
            </Button>
          </div>
        </div>

        {rangeErr && <Msg type="bad">{rangeErr}</Msg>}
        {!rangeErr && (rangeLoading ? (
          <p className="text-sm text-muted">Memuat data rentang tanggal…</p>
        ) : rangeRows.length === 0 ? (
          <p className="text-sm text-muted">Tidak ada penjualan terverifikasi pada rentang tanggal ini.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-line text-xs text-muted">
                  <th className="py-2 pr-3">Tanggal</th>
                  <th className="py-2 pr-3">Menu</th>
                  <th className="py-2 pr-3 text-right">Porsi</th>
                  <th className="py-2 text-right">Omzet</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rangeRows.map((row, idx) => (
                  <tr key={`${row.date}-${row.item}-${idx}`}>
                    <td className="py-2 pr-3 whitespace-nowrap">{row.date}</td>
                    <td className="py-2 pr-3">{row.item}</td>
                    <td className="py-2 pr-3 text-right">{row.qty}</td>
                    <td className="py-2 text-right font-medium">{rp(row.revenue)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-line font-bold">
                  <td colSpan={2} className="py-2 pr-3">Total rentang terpilih</td>
                  <td className="py-2 pr-3 text-right">{rangeTotalQty}</td>
                  <td className="py-2 text-right text-accent">{rp(rangeTotalRevenue)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        ))}
      </div>

      {/* Prediksi stok bahan baku (Data Science) */}
      <div className={`${card} p-4`}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="font-bold text-sm">Prediksi kebutuhan stok bahan baku</h3>
            <p className="text-xs text-muted">Sumber: Layanan Data Science Forecasting (beras &amp; ayam).</p>
          </div>
          <div className="flex items-center gap-2">
            <Tag ok={fcStatus === 'connected'}>
              {fcStatus === 'connected' ? 'Layanan DS Terhubung'
                : fcStatus === 'checking' ? 'Memeriksa koneksi…'
                  : 'Layanan DS Tidak Terhubung'}
            </Tag>
            <Button variant="outline" size="sm" onClick={loadForecast}>Cek Ulang</Button>
          </div>
        </div>

        {fcStatus === 'checking' ? (
          <p className="text-sm text-muted">Mengambil prediksi dari layanan Data Science…</p>
        ) : fc ? (
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2 text-xs text-muted">
              Tanggal prediksi: <b className="text-ink">{fc.date}</b>
            </div>
            {fc.items.map((i) => (
              <div key={i.name} className="rounded-xl border border-line bg-bg p-3.5 flex items-center justify-between">
                <div>
                  <b className="capitalize block">{i.name}</b>
                  <small className="text-muted">Estimasi kebutuhan ({i.unit})</small>
                </div>
                <b className="font-display text-2xl text-accent">{i.predicted} {i.unit}</b>
              </div>
            ))}
          </div>
        ) : (
          <div className="border border-dashed border-line rounded-lg p-3.5 text-sm text-muted">
            <b className="block text-ink mb-0.5">Prediksi stok belum tersedia</b>
            <span>{fcErr || 'Layanan Data Science belum tersambung atau tidak merespons. Fitur pemesanan dan laporan omzet tetap berjalan normal.'}</span>
          </div>
        )}
      </div>
    </div>
  );
}

import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { Printer } from 'lucide-react';
import { Button, Msg, card, inputCls } from '../../components/ui.jsx';

export default function TableQr() {
  const [count, setCount] = useState(10);
  const [codes, setCodes] = useState([]);

  useEffect(() => {
    let active = true;
    const base = `${location.origin}${location.pathname}`;
    Promise.all(
      Array.from({ length: count }, (_, i) =>
        QRCode.toDataURL(`${base}?meja=${i + 1}#pesan`, { width: 320, margin: 2 }),
      ),
    ).then((list) => { if (active) setCodes(list); });
    return () => { active = false; };
  }, [count]);

  return (
    <div className="grid gap-5">
      <div className="print:hidden flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-espresso">QR meja</h1>
          <p className="text-sm text-muted mt-1">
            Cetak dan tempel kode QR di setiap meja agar nomor meja terisi otomatis saat pelanggan memindai.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <label htmlFor="jumlah-meja" className="text-sm font-medium text-muted">Jumlah meja</label>
          <input
            id="jumlah-meja"
            type="number"
            min={1}
            max={99}
            value={count}
            onChange={(e) => setCount(Math.min(99, Math.max(1, Math.floor(Number(e.target.value)) || 1)))}
            className={`${inputCls} !w-20 !min-h-[40px] tabular-nums text-center`}
          />
          <Button variant="primary" size="sm" onClick={() => window.print()}>
            <Printer className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            Cetak QR
          </Button>
        </div>
      </div>

      {location.hostname === 'localhost' && (
        <Msg type="warn" className="print:hidden !mt-0">
          QR saat ini mengarah ke <b>localhost</b>, jadi belum bisa dipindai dari ponsel pelanggan. Cetak setelah website online di domain publik.
        </Msg>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {codes.map((src, i) => (
          <figure key={i} className={`${card} p-4 text-center break-inside-avoid grid gap-2`}>
            <div className="text-xs font-semibold text-terracotta">Kedai Bangjun</div>
            <img src={src} alt={`QR meja ${i + 1}`} className="w-full rounded-[10px] border border-line/60" />
            <figcaption className="font-display font-bold text-lg text-espresso tabular-nums">
              Meja {String(i + 1).padStart(2, '0')}
            </figcaption>
            <span className="text-[11px] text-muted">Scan untuk lihat menu &amp; pesan</span>
          </figure>
        ))}
      </div>
    </div>
  );
}

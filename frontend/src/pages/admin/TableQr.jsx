import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { Button, card, inputCls } from '../../components/ui.jsx';

export default function TableQr() {
  const [count, setCount] = useState(10);
  const [codes, setCodes] = useState([]);

  useEffect(() => {
    let active = true;
    const base = `${location.origin}${location.pathname}`;
    Promise.all(Array.from({ length: count }, (_, i) =>
      QRCode.toDataURL(`${base}?meja=${i + 1}#pesan`, { width: 320, margin: 2 })))
      .then((list) => { if (active) setCodes(list); });
    return () => { active = false; };
  }, [count]);

  return (
    <div className="grid gap-4">
      <div className="print:hidden flex flex-wrap items-center gap-3">
        <h1 className="font-display font-bold text-3xl mr-auto">QR meja</h1>
        <label htmlFor="jumlah-meja" className="text-sm">Jumlah meja</label>
        <input id="jumlah-meja" type="number" min={1} max={99} value={count}
          onChange={(e) => setCount(Math.min(99, Math.max(1, Math.floor(Number(e.target.value)) || 1)))}
          className={`${inputCls} !w-20`} />
        <Button size="sm" onClick={() => window.print()}>Cetak</Button>
      </div>
      {location.hostname === 'localhost' && (
        <p className="print:hidden text-sm text-bad">QR ini mengarah ke localhost, jadi belum bisa dipindai dari ponsel. Cetak setelah web online.</p>
      )}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {codes.map((src, i) => (
          <figure key={i} className={`${card} p-3 text-center break-inside-avoid`}>
            <img src={src} alt={`QR meja ${i + 1}`} className="w-full" />
            <figcaption className="font-bold mt-1">Meja {i + 1}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

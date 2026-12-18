import { useState } from 'react';
import { api, menuImageUrl } from '../../api.js';

// Perkecil foto di browser (maks. 800 px, JPEG) sebelum dikirim
async function shrink(file) {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 800 / Math.max(img.width, img.height));
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * scale), height: Math.round(img.height * scale) });
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.8));
}

export default function MenuPhoto({ menu, onChange, onExpired }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function run(task) {
    setBusy(true);
    setErr('');
    try {
      onChange(await task());
    } catch (e) {
      if (e.status === 401) onExpired('Sesi berakhir. Silakan login lagi.');
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-2 text-xs">
      {menu.imageAt
        ? <img src={menuImageUrl(menu)} alt={menu.name} className="w-14 h-14 rounded-lg object-cover" />
        : <span className="w-14 h-14 rounded-lg border border-dashed border-line grid place-items-center text-muted">Foto</span>}
      <div className="grid gap-1 justify-items-start">
        <label className="cursor-pointer font-bold underline">
          {busy ? 'Memproses…' : menu.imageAt ? 'Ganti foto' : 'Tambah foto'}
          <input type="file" accept="image/*" className="sr-only" disabled={busy}
            onChange={(e) => {
              const file = e.target.files[0];
              e.target.value = '';
              if (file) run(async () => (await api.putMenuImage(menu.id, await shrink(file))).imageAt);
            }} />
        </label>
        {menu.imageAt && (
          <button type="button" disabled={busy} className="text-bad underline"
            onClick={() => window.confirm(`Hapus foto "${menu.name}"?`) && run(async () => { await api.deleteMenuImage(menu.id); return null; })}>
            Hapus foto
          </button>
        )}
        {err && <span role="alert" className="text-bad">{err}</span>}
      </div>
    </div>
  );
}

import { useState } from 'react';
import { Camera, ImagePlus, Trash2 } from 'lucide-react';
import { api, menuImageUrl } from '../../api.js';
import { ConfirmDialog } from '../../components/Overlay.jsx';
import { useToast } from '../../components/Toast.jsx';

// Perkecil foto di browser (maks. 800 px, JPEG) sebelum dikirim
async function shrink(file) {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 800 / Math.max(img.width, img.height));
  const canvas = Object.assign(document.createElement('canvas'), {
    width: Math.round(img.width * scale),
    height: Math.round(img.height * scale),
  });
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.8));
}

export default function MenuPhoto({ menu, onChange, onExpired }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [confirmRemove, setConfirmRemove] = useState(false);

  async function run(task, successMsg) {
    setBusy(true);
    setErr('');
    try {
      onChange(await task());
      if (successMsg) toast?.show(successMsg, 'ok');
    } catch (e) {
      if (e.status === 401) onExpired('Sesi berakhir. Silakan login lagi.');
      setErr(e.message);
      toast?.show(e.message, 'bad');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-2.5 text-xs shrink-0">
      {menu.imageAt ? (
        <img
          src={menuImageUrl(menu)}
          alt={menu.name}
          className="w-12 h-12 rounded-[10px] object-cover border border-line"
        />
      ) : (
        <span className="w-12 h-12 rounded-[10px] border border-dashed border-line bg-sand-soft grid place-items-center text-muted">
          <Camera className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
        </span>
      )}

      <div className="grid gap-1 justify-items-start">
        <label className="cursor-pointer font-semibold text-espresso hover:text-terracotta inline-flex items-center gap-1 transition-colors">
          <ImagePlus className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
          <span>{busy ? 'Memproses…' : menu.imageAt ? 'Ganti foto' : 'Tambah foto'}</span>
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files[0];
              e.target.value = '';
              if (file) {
                run(
                  async () => (await api.putMenuImage(menu.id, await shrink(file))).imageAt,
                  `Foto "${menu.name}" berhasil diperbarui`,
                );
              }
            }}
          />
        </label>

        {menu.imageAt && (
          <button
            type="button"
            disabled={busy}
            onClick={() => setConfirmRemove(true)}
            className="text-bad hover:underline inline-flex items-center gap-1"
          >
            <Trash2 className="w-3 h-3" strokeWidth={1.75} aria-hidden="true" />
            Hapus foto
          </button>
        )}
        {err && <span role="alert" className="text-bad">{err}</span>}
      </div>

      <ConfirmDialog
        open={confirmRemove}
        onClose={() => setConfirmRemove(false)}
        title={`Hapus foto "${menu.name}"?`}
        description="Menu akan tetap tampil dengan warna placeholder sampai foto baru diunggah."
        confirmLabel="Hapus foto"
        confirmVariant="danger"
        busy={busy}
        onConfirm={async () => {
          await run(
            async () => { await api.deleteMenuImage(menu.id); return null; },
            `Foto "${menu.name}" dihapus`,
          );
          setConfirmRemove(false);
        }}
      />
    </div>
  );
}

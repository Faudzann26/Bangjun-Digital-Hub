import { useState } from 'react';
import { Pencil, Plus, Search, Trash2, UtensilsCrossed, X } from 'lucide-react';
import { api } from '../../api.js';
import { useApp } from '../../AppContext.jsx';
import { SlidingTabs } from '../../components/Motion.jsx';
import { ConfirmDialog, Modal } from '../../components/Overlay.jsx';
import { useToast } from '../../components/Toast.jsx';
import { Button, EmptyState, MenuState, Msg, StatusBadge, card, inputCls } from '../../components/ui.jsx';
import { rp } from '../../lib.js';
import MenuPhoto from './MenuPhoto.jsx';

const EMPTY_FORM = {
  name: '', price: '', category: '', description: '', hasSauce: false, available: true,
};

function validateForm(f) {
  const name = f.name.trim();
  const category = f.category.trim();
  const description = f.description.trim();
  const price = Number(f.price);
  if (name.length < 2 || name.length > 80) return 'Nama menu harus 2–80 karakter.';
  if (f.price === '' || !Number.isInteger(price) || price < 0 || price > 1000000) {
    return 'Harga harus bilangan bulat antara 0 dan Rp1.000.000.';
  }
  if (!category || category.length > 40) return 'Kategori wajib diisi (maksimal 40 karakter).';
  if (description.length > 120) return 'Deskripsi maksimal 120 karakter.';
  return '';
}

export default function MenuManager({ onExpired }) {
  const { menu, setMenu, menuErr, loadMenu } = useApp();
  const toast = useToast();
  const [err, setErr] = useState('');
  const [togglingId, setTogglingId] = useState(null);

  const [activeCat, setActiveCat] = useState('Semua');
  const [search, setSearch] = useState('');

  // Modal Tambah / Edit Menu
  const [modalMode, setModalMode] = useState(null); // null | 'create' | 'edit'
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErr, setFormErr] = useState('');
  const [saving, setSaving] = useState(false);
  const [shaking, setShaking] = useState(false);

  // Modal Konfirmasi Hapus
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const categories = menu ? [...new Set(menu.map((m) => m.category))] : [];
  const q = search.trim().toLowerCase();

  const triggerShake = () => {
    setShaking(false);
    requestAnimationFrame(() => setShaking(true));
    setTimeout(() => setShaking(false), 320);
  };

  function openCreate() {
    setForm({ ...EMPTY_FORM, category: categories[0] || '' });
    setEditingId(null);
    setFormErr('');
    setModalMode('create');
  }

  function openEdit(m) {
    setForm({
      name: m.name,
      price: String(m.price),
      category: m.category,
      description: m.description || '',
      hasSauce: Boolean(m.hasSauce),
      available: Boolean(m.available),
    });
    setEditingId(m.id);
    setFormErr('');
    setModalMode('edit');
  }

  async function submitForm(e) {
    e.preventDefault();
    const validationError = validateForm(form);
    if (validationError) {
      setFormErr(validationError);
      triggerShake();
      return;
    }

    const payload = {
      name: form.name.trim(),
      price: Number(form.price),
      category: form.category.trim(),
      description: form.description.trim(),
      hasSauce: Boolean(form.hasSauce),
      available: Boolean(form.available),
    };

    setSaving(true);
    setFormErr('');
    setErr('');
    try {
      if (modalMode === 'create') {
        const created = await api.createMenu(payload);
        setMenu((list) => [...(list || []), created].sort((a, b) => a.category.localeCompare(b.category) || a.id - b.id));
        toast?.show(`Menu "${created.name}" ditambahkan`, 'ok');
      } else {
        const updated = await api.updateMenu(editingId, payload);
        setMenu((list) => list.map((x) => (x.id === editingId ? updated : x)));
        toast?.show(`Perubahan "${updated.name}" tersimpan`, 'ok');
      }
      setModalMode(null);
    } catch (ex) {
      if (ex.status === 401) onExpired('Sesi berakhir. Silakan login lagi.');
      setFormErr(ex.message);
      triggerShake();
    } finally {
      setSaving(false);
    }
  }

  async function toggle(m) {
    setTogglingId(m.id);
    setErr('');
    try {
      const updated = await api.setAvailable(m.id, !m.available);
      setMenu((list) => list.map((x) => (x.id === m.id ? updated : x)));
      toast?.show(`"${updated.name}" ditandai ${updated.available ? 'tersedia' : 'habis'}`, 'ok');
    } catch (e) {
      if (e.status === 401) onExpired('Sesi berakhir. Silakan login lagi.');
      setErr(e.message);
      toast?.show(e.message, 'bad');
    } finally {
      setTogglingId(null);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setErr('');
    try {
      await api.deleteMenu(deleteTarget.id);
      setMenu((list) => list.filter((x) => x.id !== deleteTarget.id));
      toast?.show(`Menu "${deleteTarget.name}" dihapus`, 'ok');
      setDeleteTarget(null);
    } catch (e) {
      if (e.status === 401) onExpired('Sesi berakhir. Silakan login lagi.');
      setErr(e.message);
      toast?.show(e.message, 'bad');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  const visibleCategories = categories.filter((c) => activeCat === 'Semua' || c === activeCat);
  const itemsFor = (cat) => menu.filter(
    (m) => m.category === cat
      && (!q || m.name.toLowerCase().includes(q) || (m.description || '').toLowerCase().includes(q)),
  );

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-espresso">Kelola menu</h1>
          <p className="text-sm text-muted mt-1">
            Tambah, ubah detail menu, unggah foto, atau tandai menu habis agar tidak dipesan pelanggan.
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={openCreate}>
          <Plus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          Tambah menu
        </Button>
      </div>

      {err && <Msg type="bad" className="!mt-0">{err}</Msg>}

      {menu && (
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-[270px]">
            <Search
              className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama atau deskripsi menu"
              aria-label="Cari menu"
              className={`${inputCls} pl-10 pr-9 !min-h-[40px]`}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Hapus pencarian"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg inline-flex items-center justify-center text-muted hover:text-espresso"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            )}
          </div>
          <SlidingTabs
            options={['Semua', ...categories]}
            value={activeCat}
            onChange={setActiveCat}
            ariaLabel="Filter kategori menu admin"
          />
        </div>
      )}

      {!menu ? (
        <MenuState err={menuErr} onRetry={loadMenu} skeletonCount={4} />
      ) : (() => {
        const sections = visibleCategories.map((c) => ({ c, items: itemsFor(c) })).filter((s) => s.items.length > 0);
        if (sections.length === 0) {
          return (
            <EmptyState
              icon={UtensilsCrossed}
              title="Tidak ada menu yang cocok"
              description="Coba ubah kata kunci pencarian atau pilih kategori lain."
              action={
                <Button variant="outline" size="sm" onClick={() => { setSearch(''); setActiveCat('Semua'); }}>
                  Reset filter
                </Button>
              }
            />
          );
        }
        return (
          <div className="grid gap-6">
            {sections.map(({ c, items }) => (
              <section key={c} className="grid gap-2.5">
                <div className="flex items-baseline justify-between">
                  <h2 className="font-display font-semibold text-lg text-espresso">{c}</h2>
                  <span className="text-xs text-muted tabular-nums">{items.length} menu</span>
                </div>

                {items.map((m) => (
                  <div
                    key={m.id}
                    className={`${card} flex flex-wrap items-center gap-3.5 px-4 py-3`}
                  >
                    <MenuPhoto
                      menu={m}
                      onExpired={onExpired}
                      onChange={(imageAt) => setMenu((list) => list.map((x) => (x.id === m.id ? { ...x, imageAt } : x)))}
                    />
                    <div className="flex-1 min-w-[190px]">
                      <div className="flex flex-wrap items-center gap-2">
                        <b className="font-semibold text-espresso text-[15px]">{m.name}</b>
                        {m.hasSauce && <StatusBadge tone="neutral">Pilih saus</StatusBadge>}
                        <StatusBadge tone={m.available ? 'ready' : 'unavailable'}>
                          {m.available ? 'Tersedia' : 'Habis'}
                        </StatusBadge>
                      </div>
                      <div className="text-sm mt-0.5 text-muted">
                        <b className="text-espresso font-medium tabular-nums">{rp(m.price)}</b>
                        {m.description ? ` · ${m.description}` : ''}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        variant="outline"
                        size="xs"
                        loading={togglingId === m.id}
                        onClick={() => toggle(m)}
                      >
                        {m.available ? 'Tandai habis' : 'Tersedia lagi'}
                      </Button>
                      <Button variant="secondary" size="xs" onClick={() => openEdit(m)}>
                        <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                        Edit
                      </Button>
                      <button
                        type="button"
                        aria-label={`Hapus ${m.name}`}
                        onClick={() => setDeleteTarget(m)}
                        className="min-h-[36px] px-3 py-1.5 rounded-[10px] text-xs font-semibold border border-bad/35 text-bad hover:bg-bad-bg inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                        Hapus
                      </button>
                    </div>
                  </div>
                ))}
              </section>
            ))}
          </div>
        );
      })()}

      {/* Modal Tambah / Edit Menu (.t-modal — 480px) */}
      <Modal
        open={Boolean(modalMode)}
        onClose={() => !saving && setModalMode(null)}
        title={modalMode === 'create' ? 'Tambah menu baru' : 'Edit detail menu'}
      >
        <form onSubmit={submitForm} className={`grid gap-4 t-input ${shaking ? 'is-shaking' : ''}`}>
          <div className="grid gap-1.5">
            <label htmlFor="m-name" className="text-sm font-medium text-espresso">Nama menu *</label>
            <input
              id="m-name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              maxLength={80}
              required
              placeholder="Contoh: Chicken Katsu + Nasi"
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <label htmlFor="m-price" className="text-sm font-medium text-espresso">Harga (Rp) *</label>
              <input
                id="m-price"
                type="number"
                min={0}
                max={1000000}
                step={500}
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                required
                placeholder="28000"
                className={`${inputCls} tabular-nums`}
              />
            </div>
            <div className="grid gap-1.5">
              <label htmlFor="m-cat" className="text-sm font-medium text-espresso">Kategori *</label>
              <input
                id="m-cat"
                list="menu-cats"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                maxLength={40}
                required
                placeholder="Contoh: Nasi Goreng"
                className={inputCls}
              />
              <datalist id="menu-cats">
                {categories.map((c) => <option key={c} value={c} />)}
              </datalist>
            </div>
          </div>

          <div className="grid gap-1.5">
            <label htmlFor="m-desc" className="text-sm font-medium text-espresso">Deskripsi (opsional)</label>
            <textarea
              id="m-desc"
              rows={2}
              maxLength={120}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Keterangan singkat menu (maks 120 karakter)"
              className={inputCls}
            />
          </div>

          <div className="flex flex-wrap gap-5 py-1 text-sm">
            <label className="flex items-center gap-2 cursor-pointer text-espresso">
              <input
                type="checkbox"
                checked={form.hasSauce}
                onChange={(e) => setForm({ ...form, hasSauce: e.target.checked })}
                className="w-4 h-4 accent-[var(--terracotta)]"
              />
              <span>Wajib pilih saus</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-espresso">
              <input
                type="checkbox"
                checked={form.available}
                onChange={(e) => setForm({ ...form, available: e.target.checked })}
                className="w-4 h-4 accent-[var(--terracotta)]"
              />
              <span>Tersedia untuk dipesan</span>
            </label>
          </div>

          {formErr && <Msg type="bad" className="!mt-0">{formErr}</Msg>}

          <div className="flex justify-end gap-2 pt-2 border-t border-line">
            <Button type="button" variant="outline" size="sm" disabled={saving} onClick={() => setModalMode(null)}>
              Batal
            </Button>
            <Button type="submit" variant="primary" size="sm" loading={saving}>
              {saving ? 'Menyimpan…' : modalMode === 'create' ? 'Simpan menu' : 'Simpan perubahan'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Dialog Konfirmasi Hapus Menu */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={deleteTarget ? `Hapus "${deleteTarget.name}"?` : 'Hapus menu'}
        description="Jika bahan hanya sementara kosong, pilih Tandai habis saja agar menu tidak hilang. Menghapus permanen tetap menjaga nama dan harga di histori transaksi lama."
        confirmLabel="Hapus permanen"
        confirmVariant="danger"
        busy={deleting}
        onConfirm={confirmDelete}
        secondaryAction={
          deleteTarget?.available ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={deleting}
              onClick={async () => {
                const target = deleteTarget;
                setDeleteTarget(null);
                await toggle(target);
              }}
            >
              Tandai habis saja
            </Button>
          ) : null
        }
      />
    </div>
  );
}

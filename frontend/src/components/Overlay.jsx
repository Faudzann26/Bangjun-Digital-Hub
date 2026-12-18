import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { Button } from './ui.jsx';

/**
 * Mengelola siklus mount/open/closing agar transisi CSS (t-modal / t-panel-slide)
 * sempat berjalan mulus sebelum elemen di-unmount, sekaligus mengunci scroll
 * dan menangani tombol Escape.
 */
function useOverlayLifecycle(open, closeDuration = 180, onClose) {
  const [rendered, setRendered] = useState(open);
  const [phase, setPhase] = useState(open ? 'open' : 'closed'); // closed | entering | open | closing
  const openerRef = useRef(null);

  useEffect(() => {
    if (open) {
      openerRef.current = document.activeElement;
      setRendered(true);
      setPhase('entering');
      const raf = requestAnimationFrame(() => {
        requestAnimationFrame(() => setPhase('open'));
      });
      return () => cancelAnimationFrame(raf);
    }
    if (rendered) {
      setPhase('closing');
      const timer = setTimeout(() => {
        setRendered(false);
        setPhase('closed');
        if (openerRef.current && typeof openerRef.current.focus === 'function') {
          openerRef.current.focus();
        }
      }, closeDuration);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [open, closeDuration, rendered]);

  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  return { rendered, phase };
}

/**
 * Modal tengah (480px default) — dipakai di admin & dialog desktop.
 * Menggunakan kelas `.t-modal` dari transitions-dev.
 */
export function Modal({ open, onClose, title, maxWidth = 'max-w-[480px]', children }) {
  const { rendered, phase } = useOverlayLifecycle(open, 170, onClose);
  const titleId = useRef(`modal-title-${Math.random().toString(36).slice(2, 8)}`).current;

  if (!rendered) return null;

  const isOpen = phase === 'open';
  const isClosing = phase === 'closing';

  return (
    <div
      className={`t-backdrop fixed inset-0 z-40 flex items-center justify-center p-4 ${isOpen ? 'is-open' : ''}`}
      style={{ background: 'var(--overlay)' }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        className={`t-modal w-full ${maxWidth} bg-card border border-line rounded-[20px] shadow-sh3 max-h-[90vh] flex flex-col overflow-hidden ${isOpen ? 'is-open' : ''} ${isClosing ? 'is-closing' : ''}`}
      >
        {title && (
          <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-line shrink-0">
            <h2 id={titleId} className="font-display font-semibold text-xl text-espresso">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup dialog"
              className="w-10 h-10 -mr-1.5 rounded-[12px] inline-flex items-center justify-center text-muted hover:text-espresso hover:bg-sand-soft transition-colors"
            >
              <X className="w-5 h-5" strokeWidth={1.75} />
            </button>
          </div>
        )}
        <div className="overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}

/**
 * BottomSheet untuk mobile (`rounded-t-[28px]` + handle 4×40),
 * otomatis tampil sebagai modal tengah yang rapi di layar desktop (`md:`).
 * Menggunakan `.t-panel-slide` dari transitions-dev.
 */
export function BottomSheet({ open, onClose, title, subtitle, maxWidth = 'md:max-w-[500px]', children }) {
  const { rendered, phase } = useOverlayLifecycle(open, 250, onClose);
  const titleId = useRef(`sheet-title-${Math.random().toString(36).slice(2, 8)}`).current;

  if (!rendered) return null;

  const isOpen = phase === 'open';

  return (
    <div
      className={`t-backdrop fixed inset-0 z-40 flex items-end md:items-center justify-center md:p-4 ${isOpen ? 'is-open' : ''}`}
      style={{ background: 'var(--overlay)' }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        data-open={isOpen ? 'true' : 'false'}
        className={`t-panel-slide w-full ${maxWidth} bg-card border-t md:border border-line rounded-t-[28px] md:rounded-[20px] shadow-sh3 max-h-[90vh] flex flex-col overflow-hidden`}
      >
        {/* Drag handle indikator mobile (§14: 4×40) */}
        <div className="md:hidden pt-3 pb-1 flex justify-center shrink-0">
          <span className="w-10 h-1 rounded-full bg-line" aria-hidden="true" />
        </div>
        {title && (
          <div className="flex items-start justify-between gap-3 px-5 pt-2 md:pt-4 pb-3 border-b border-line shrink-0">
            <div className="min-w-0">
              <h2 id={titleId} className="font-display font-semibold text-xl text-espresso">
                {title}
              </h2>
              {subtitle && <p className="text-xs text-muted mt-0.5">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup panel"
              className="w-10 h-10 -mr-1.5 -mt-1 rounded-[12px] inline-flex items-center justify-center text-muted hover:text-espresso hover:bg-sand-soft transition-colors shrink-0"
            >
              <X className="w-5 h-5" strokeWidth={1.75} />
            </button>
          </div>
        )}
        <div className="overflow-y-auto p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))]">{children}</div>
      </div>
    </div>
  );
}

/**
 * Dialog konfirmasi ringkas (360px — §14) untuk aksi destruktif atau verifikasi penting.
 */
export function ConfirmDialog({
  open,
  onClose,
  title,
  description,
  confirmLabel = 'Ya, lanjutkan',
  confirmVariant = 'danger',
  secondaryAction = null,
  busy = false,
  onConfirm,
  children,
}) {
  return (
    <Modal open={open} onClose={busy ? undefined : onClose} title={title} maxWidth="max-w-[400px]">
      <div className="grid gap-4">
        {description && <p className="text-sm text-muted leading-relaxed">{description}</p>}
        {children}
        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <Button type="button" variant="outline" size="sm" disabled={busy} onClick={onClose}>
            Batal
          </Button>
          {secondaryAction}
          <Button type="button" variant={confirmVariant} size="sm" loading={busy} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

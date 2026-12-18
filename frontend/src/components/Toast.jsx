import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const ToastCtx = createContext(null);

export const useToast = () => useContext(ToastCtx);

const TONE_MAP = {
  ok: { cls: 'bg-espresso-deep text-ivory border-espresso', Icon: CheckCircle2, iconCls: 'text-[#8FD19E]' },
  bad: { cls: 'bg-bad-bg text-bad border-bad/40', Icon: AlertCircle, iconCls: 'text-bad' },
  info: { cls: 'bg-espresso-deep text-ivory border-espresso', Icon: Info, iconCls: 'text-sand' },
};

/**
 * Global Toast provider — mengikuti transitions-dev (22-toast) & design.md §23:
 * sukses otomatis hilang 3 detik, gagal menetap sampai ditutup.
 */
export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null); // { id, type, text, open }
  const timerRef = useRef(null);
  const unmountRef = useRef(null);

  const dismiss = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setToast((curr) => (curr ? { ...curr, open: false } : null));
    if (unmountRef.current) clearTimeout(unmountRef.current);
    unmountRef.current = setTimeout(() => setToast(null), 260);
  }, []);

  const show = useCallback((text, type = 'ok') => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (unmountRef.current) clearTimeout(unmountRef.current);
    const id = Date.now();
    setToast({ id, type, text, open: false });
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setToast((curr) => (curr && curr.id === id ? { ...curr, open: true } : curr));
      });
    });
    // Sukses/info 3 detik, error menetap sampai ditutup (§23)
    if (type !== 'bad') {
      timerRef.current = setTimeout(dismiss, 3000);
    }
  }, [dismiss]);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (unmountRef.current) clearTimeout(unmountRef.current);
  }, []);

  const cfg = toast ? (TONE_MAP[toast.type] || TONE_MAP.ok) : null;
  const Icon = cfg?.Icon;

  return (
    <ToastCtx.Provider value={{ show, dismiss }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed inset-x-0 bottom-5 z-50 flex justify-center px-4 pointer-events-none"
      >
        {toast && cfg && (
          <div
            role={toast.type === 'bad' ? 'alert' : 'status'}
            className={`t-toast ${toast.open ? 'is-open' : ''} pointer-events-auto max-w-[440px] w-full sm:w-auto flex items-center gap-2.5 px-4 py-3 rounded-[14px] border shadow-sh2 text-sm font-medium ${cfg.cls}`}
          >
            <Icon className={`w-4 h-4 shrink-0 ${cfg.iconCls}`} strokeWidth={1.75} aria-hidden="true" />
            <span className="flex-1 min-w-0 leading-snug">{toast.text}</span>
            <button
              type="button"
              onClick={dismiss}
              aria-label="Tutup notifikasi"
              className="w-7 h-7 -mr-1 rounded-lg inline-flex items-center justify-center opacity-75 hover:opacity-100 transition-opacity shrink-0"
            >
              <X className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
        )}
      </div>
    </ToastCtx.Provider>
  );
}

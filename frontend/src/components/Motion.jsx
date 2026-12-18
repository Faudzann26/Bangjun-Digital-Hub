import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';

/**
 * 3D hover tilt + glare mengikuti pointer (transitions-dev 19-card-tilt).
 * Pointer dilacak di wrapper datar (.t-tilt) agar tepi kartu tidak berkedip.
 */
export function TiltCard({ maxTilt = 9, className = '', cardClassName = '', onClick, children }) {
  const wrapRef = useRef(null);
  const cardRef = useRef(null);

  const reset = useCallback(() => {
    const wrap = wrapRef.current;
    const card = cardRef.current;
    if (!wrap || !card) return;
    wrap.classList.remove('is-hover');
    card.classList.remove('is-tilting');
    card.style.setProperty('--tilt-rx', '0deg');
    card.style.setProperty('--tilt-ry', '0deg');
  }, []);

  const onPointerMove = useCallback((e) => {
    if (e.pointerType !== 'mouse') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const wrap = wrapRef.current;
    const card = cardRef.current;
    if (!wrap || !card) return;
    const r = wrap.getBoundingClientRect();
    const px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    wrap.classList.add('is-hover');
    card.classList.add('is-tilting');
    card.style.setProperty('--tilt-ry', `${((px - 0.5) * maxTilt).toFixed(2)}deg`);
    card.style.setProperty('--tilt-rx', `${((0.5 - py) * maxTilt).toFixed(2)}deg`);
    card.style.setProperty('--tilt-gx', `${(px * 100).toFixed(1)}%`);
    card.style.setProperty('--tilt-gy', `${(py * 100).toFixed(1)}%`);
  }, [maxTilt]);

  return (
    <div
      ref={wrapRef}
      onClick={onClick}
      onPointerMove={onPointerMove}
      onPointerLeave={reset}
      onPointerCancel={reset}
      className={`t-tilt ${className}`}
    >
      <div ref={cardRef} className={`t-tilt-card ${cardClassName}`}>
        {children}
        <div className="t-tilt-glare" aria-hidden="true" />
      </div>
    </div>
  );
}

/**
 * Segmented tabs dengan pil aktif meluncur halus (transitions-dev 16-tabs-sliding).
 */
export function SlidingTabs({ options, value, onChange, ariaLabel = 'Filter kategori' }) {
  const barRef = useRef(null);
  const pillRef = useRef(null);
  const btnRefs = useRef({});
  const mountedRef = useRef(false);

  const syncPill = useCallback((animate) => {
    const pill = pillRef.current;
    const btn = btnRefs.current[value];
    if (!pill || !btn) return;
    if (!animate) {
      const prev = pill.style.transition;
      pill.style.transition = 'none';
      pill.style.transform = `translateX(${btn.offsetLeft}px)`;
      pill.style.width = `${btn.offsetWidth}px`;
      void pill.offsetWidth;
      pill.style.transition = prev;
    } else {
      pill.style.transform = `translateX(${btn.offsetLeft}px)`;
      pill.style.width = `${btn.offsetWidth}px`;
    }
  }, [value]);

  useLayoutEffect(() => {
    syncPill(mountedRef.current);
    mountedRef.current = true;
  }, [syncPill, options.length]);

  useEffect(() => {
    const onResize = () => syncPill(false);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [syncPill]);

  return (
    <div className="overflow-x-auto no-scrollbar max-w-full">
      <div ref={barRef} role="tablist" aria-label={ariaLabel} className="t-tabs">
        <span ref={pillRef} className="t-tabs-pill" aria-hidden="true" />
        {options.map((opt) => (
          <button
            key={opt}
            ref={(el) => { btnRefs.current[opt] = el; }}
            type="button"
            role="tab"
            aria-selected={value === opt}
            onClick={() => onChange(opt)}
            className="t-tab"
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Accordion grid-rows 0fr <-> 1fr dengan chevron membalik vertikal (transitions-dev 21-accordion).
 */
export function Accordion({ open, onToggle, trigger, className = '', children }) {
  return (
    <div className={`t-acc ${className}`} data-open={open ? 'true' : 'false'}>
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="w-full flex items-center justify-between gap-3 text-left"
      >
        <div className="min-w-0 flex-1">{trigger}</div>
        <span className="t-acc-chevron text-muted shrink-0" aria-hidden="true">
          <svg viewBox="0 0 16 16" className="w-4 h-4" fill="none">
            <path
              d="M3.5 6L8 10.5L12.5 6"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </button>
      <div className="t-acc-panel">
        <div className="t-acc-panel-inner">{children}</div>
      </div>
    </div>
  );
}

/**
 * Angka yang memantul halus setiap kali nilainya berubah (harga total, jumlah keranjang).
 */
export function PopNumber({ value, className = '' }) {
  return (
    <span key={String(value)} className={`t-num-pop tabular-nums ${className}`}>
      {value}
    </span>
  );
}

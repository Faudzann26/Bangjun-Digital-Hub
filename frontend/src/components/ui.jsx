import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  Loader2,
  Minus,
  Plus,
  RefreshCw,
} from 'lucide-react';

// Komponen UI primitif — Design System v0.1 (Warm Contemporary)
const variants = {
  primary: 'bg-terracotta text-white hover:bg-terracotta-hover',
  secondary: 'bg-sand text-espresso hover:bg-[#DFD2BF]',
  dark: 'bg-espresso text-ivory hover:bg-espresso-deep',
  ok: 'bg-ok text-white hover:opacity-90',
  danger: 'bg-cancel text-white hover:opacity-90',
  outline: 'border border-espresso/25 text-espresso bg-transparent hover:border-espresso/60 hover:bg-sand-soft',
  ghost: 'text-espresso bg-transparent hover:bg-sand-soft',
};

const sizes = {
  md: 'min-h-[44px] px-5 py-2.5 text-[15px] rounded-[12px]',
  sm: 'min-h-[40px] px-3.5 py-2 text-sm rounded-[12px]',
  xs: 'min-h-[36px] px-3 py-1.5 text-xs rounded-[10px]',
  icon: 'w-11 h-11 p-0 rounded-[12px]',
};

export function Button({
  variant = 'dark',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  children,
  ...props
}) {
  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-semibold transition-colors disabled:opacity-55 disabled:cursor-not-allowed ${variants[variant] || variants.dark} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" strokeWidth={1.75} aria-hidden="true" />}
      {children}
    </button>
  );
}

// Eyebrow dalam sentence case (tanpa ALL CAPS & tracking lebar — anti-slop)
export const Eyebrow = ({ children, className = '' }) => (
  <p className={`text-terracotta text-sm font-semibold mb-2 ${className}`}>{children}</p>
);

export const Section = ({ id, alt, className = '', children }) => (
  <section id={id} className={`py-10 sm:py-14 ${alt ? 'bg-sand/50' : ''} ${className}`}>
    <div className="mx-auto max-w-[1120px] px-5">{children}</div>
  </section>
);

export const Swatch = ({ color = '#E9DFD0', label = '', className = '' }) => (
  <div
    className={`rounded-[16px] aspect-[4/3] border border-line/70 flex items-end p-3 ${className}`}
    style={{ background: color }}
  >
    {label && (
      <span className="text-xs font-semibold text-espresso/80 bg-ivory/85 px-2.5 py-1 rounded-full">
        {label}
      </span>
    )}
  </div>
);

const msgTones = {
  ok: { wrap: 'text-ok bg-ok-bg border-ok/25', Icon: CheckCircle2 },
  bad: { wrap: 'text-bad bg-bad-bg border-bad/30', Icon: AlertCircle },
  warn: { wrap: 'text-warn bg-warn-bg border-warn/25', Icon: AlertCircle },
  wait: { wrap: 'text-muted bg-sand-soft border-line', Icon: Info },
  info: { wrap: 'text-info bg-info-bg border-info/25', Icon: Info },
};

export function Msg({ type = 'wait', className = '', children }) {
  const { wrap, Icon } = msgTones[type] || msgTones.wait;
  return (
    <div
      role={type === 'bad' ? 'alert' : 'status'}
      className={`mt-2.5 p-3.5 rounded-[12px] border text-sm flex items-start gap-2.5 ${wrap} ${className}`}
    >
      <Icon className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

// Semantic status badge (§4 & §15): pil radius 999, titik 8px + teks
const statusTones = {
  waiting: { wrap: 'bg-warn-bg text-warn', dot: 'bg-[#B47600]' },
  confirmed: { wrap: 'bg-info-bg text-info', dot: 'bg-info' },
  processing: { wrap: 'bg-proc-bg text-proc', dot: 'bg-proc' },
  ready: { wrap: 'bg-ok-bg text-ok', dot: 'bg-ok' },
  done: { wrap: 'bg-done-bg text-done', dot: 'bg-done' },
  cancelled: { wrap: 'bg-cancel-bg text-cancel', dot: 'bg-cancel' },
  unavailable: { wrap: 'bg-done-bg text-done', dot: 'bg-muted' },
  simulation: { wrap: 'bg-warn-bg text-warn border border-warn/35', dot: 'bg-[#B47600]' },
  live: { wrap: 'bg-ok-bg text-ok', dot: 'bg-ok t-live-dot' },
  neutral: { wrap: 'bg-sand text-espresso', dot: 'bg-olive' },
};

export function StatusBadge({ tone = 'neutral', children, className = '' }) {
  const t = statusTones[tone] || statusTones.neutral;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full font-semibold whitespace-nowrap ${t.wrap} ${className}`}>
      <span className={`w-2 h-2 rounded-full shrink-0 ${t.dot}`} aria-hidden="true" />
      {children}
    </span>
  );
}

// Backward-compatible Tag wrapper
export function Tag({ ok, tone, children, className = '' }) {
  const resolved = tone || (ok === true ? 'ready' : ok === false ? 'waiting' : 'neutral');
  return <StatusBadge tone={resolved} className={className}>{children}</StatusBadge>;
}

export function QuantityStepper({
  value,
  onDecrement,
  onIncrement,
  min = 0,
  max = 20,
  label = 'item',
  compact = false,
}) {
  const btnCls = compact
    ? 'w-9 h-9 rounded-[10px]'
    : 'w-11 h-11 rounded-[12px]';
  return (
    <div className="inline-flex items-center gap-1.5">
      <button
        type="button"
        aria-label={`Kurangi ${label}`}
        disabled={value <= min}
        onClick={onDecrement}
        className={`${btnCls} border border-line bg-bg text-espresso inline-flex items-center justify-center transition-colors hover:bg-sand-soft disabled:opacity-40 disabled:cursor-not-allowed`}
      >
        <Minus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
      </button>
      <span className="min-w-[28px] text-center font-semibold text-sm tabular-nums select-none">
        {value}
      </span>
      <button
        type="button"
        aria-label={`Tambah ${label}`}
        disabled={value >= max}
        onClick={onIncrement}
        className={`${btnCls} border border-line bg-bg text-espresso inline-flex items-center justify-center transition-colors hover:bg-sand-soft disabled:opacity-40 disabled:cursor-not-allowed`}
      >
        <Plus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
      </button>
    </div>
  );
}

export function PasswordInput({ id, value, onChange, error, className = '', ...props }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        type={show ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        className={`${inputCls} pr-12 ${error ? 'is-error' : ''} ${className}`}
        {...props}
      />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        aria-label={show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
        className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-[10px] inline-flex items-center justify-center text-muted hover:text-espresso hover:bg-sand-soft transition-colors"
      >
        {show ? <EyeOff className="w-4 h-4" strokeWidth={1.75} /> : <Eye className="w-4 h-4" strokeWidth={1.75} />}
      </button>
    </div>
  );
}

// Animated SVG stroke-draw checkmark (transitions-dev 10-success-check)
export function SuccessCheck({ active = true, className = '' }) {
  return (
    <span
      className={`t-success-check w-11 h-11 rounded-full bg-ok text-white shrink-0 ${className}`}
      data-state={active ? 'in' : 'out'}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none">
        <path
          d="M5 13l4 4L19 7"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export function SkeletonMenuGrid({ count = 4 }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5" aria-busy="true" aria-label="Memuat menu">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="bg-card border border-line rounded-[20px] p-3 t-skel-pulse">
          <div className="aspect-[4/3] rounded-[16px] bg-sand/70 mb-3" />
          <div className="h-4 w-3/4 rounded bg-sand/70 mb-2" />
          <div className="h-3 w-full rounded bg-sand/50 mb-3" />
          <div className="flex justify-between items-center">
            <div className="h-4 w-16 rounded bg-sand/70" />
            <div className="h-9 w-9 rounded-[12px] bg-sand/70" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className={`${card} p-8 text-center grid justify-items-center gap-2`}>
      {Icon && (
        <div className="w-12 h-12 rounded-[14px] bg-sand-soft text-espresso/75 grid place-items-center mb-1">
          <Icon className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
        </div>
      )}
      <h3 className="font-display font-semibold text-lg text-espresso">{title}</h3>
      {description && <p className="text-sm text-muted max-w-[38ch]">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export const card = 'bg-card border border-line rounded-[12px] shadow-sh1';
export const menuCard = 'bg-card border border-line rounded-[20px] shadow-sh1';
export const inputCls = 't-input w-full min-h-[44px] px-3.5 py-2 rounded-[12px] border-[1.5px] border-line bg-card text-ink text-base sm:text-sm transition-colors hover:border-[#C9BFAF] placeholder:text-muted/70';

export function MenuState({ err, onRetry, skeletonCount = 4 }) {
  if (err) {
    return (
      <Msg type="bad">
        <span>{err}</span>
        <button
          type="button"
          className="inline-flex items-center gap-1 underline font-semibold ml-2"
          onClick={onRetry}
        >
          <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
          Coba lagi
        </button>
      </Msg>
    );
  }
  return <SkeletonMenuGrid count={skeletonCount} />;
}

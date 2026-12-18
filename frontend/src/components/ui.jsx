// Komponen kecil yang dipakai ulang di banyak halaman
const variants = {
  dark: 'bg-ink text-on-ink', primary: 'bg-accent text-white', ok: 'bg-ok text-white',
  outline: 'border border-ink text-ink bg-transparent',
};
const sizes = { md: 'px-5 py-2.5', sm: 'px-3.5 py-1.5 text-sm' };

export function Button({ variant = 'dark', size = 'md', className = '', ...props }) {
  return <button className={`rounded-full font-bold transition-opacity disabled:opacity-60 disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`} {...props} />;
}

export const Eyebrow = ({ children }) => (
  <p className="text-accent text-[.72rem] tracking-[.08em] uppercase font-bold mb-2.5">{children}</p>);

export const Section = ({ id, alt, children }) => (
  <section id={id} className={`py-[52px] ${alt ? 'bg-alt' : ''}`}><div className="mx-auto max-w-[1040px] px-5">{children}</div></section>);

export const Swatch = ({ color = '#DDC4A3', className = '' }) => (
  <div className={`rounded-2xl aspect-square ${className}`} style={{ background: color }} />);

const tones = { ok: 'text-ok border-ok', bad: 'text-bad border-bad', wait: 'text-muted border-line' };
export const Msg = ({ type, children }) => (
  <div role={type === 'bad' ? 'alert' : 'status'} className={`mt-2.5 p-3 rounded-lg border text-sm ${tones[type]}`}>{children}</div>);

export const Tag = ({ ok, children }) => (
  <span className={`text-[.7rem] px-2 py-0.5 rounded-full bg-alt ${ok ? 'text-ok' : 'text-muted'}`}>{children}</span>);

export const card = 'bg-card border border-line rounded-xl';
export const inputCls = 'w-full px-3 py-2 rounded-lg border border-line bg-bg text-ink';

export function MenuState({ err, onRetry }) {
  return err
    ? <Msg type="bad">{err} <button className="underline" onClick={onRetry}>Coba lagi</button></Msg>
    : <p className="text-muted">Memuat menu…</p>;
}

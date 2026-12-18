import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  ClipboardList,
  ExternalLink,
  LogOut,
  QrCode,
  UtensilsCrossed,
} from 'lucide-react';
import { api, token } from '../api.js';
import { Button, Msg, PasswordInput, card, inputCls } from '../components/ui.jsx';
import { goto } from '../lib.js';
import Guide from './admin/Guide.jsx';
import MenuManager from './admin/MenuManager.jsx';
import Queue from './admin/Queue.jsx';
import Report from './admin/Report.jsx';
import TableQr from './admin/TableQr.jsx';


function Login({ initialError, onDone }) {
  const [u, setU] = useState('');
  const [p, setP] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(initialError);
  const [shaking, setShaking] = useState(false);
  const [captcha, setCaptcha] = useState(null);
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const [captchaLoading, setCaptchaLoading] = useState(true);

  const triggerShake = () => {
    setShaking(false);
    requestAnimationFrame(() => setShaking(true));
    setTimeout(() => setShaking(false), 320);
  };

  async function refreshCaptcha() {
    setCaptchaLoading(true);
    setCaptcha(null);
    setCaptchaAnswer('');

    try {
      const result = await api.captcha();
      setCaptcha(result);
    } catch (x) {
      setErr(`Gagal memuat CAPTCHA: ${x.message}`);
    } finally {
      setCaptchaLoading(false);
    }
  }

  useEffect(() => {
    refreshCaptcha();
  }, []);

  async function submit(e) {
    e.preventDefault();

    if (!captcha) {
      setErr('CAPTCHA belum tersedia. Muat ulang soal.');
      return;
    }

    setBusy(true);
    setErr('');

    try {
      const result = await api.login(
        u.trim(),
        p,
        captcha.captchaId,
        captchaAnswer.trim()
      );

      token.set(result.token);
      onDone();
    } catch (x) {
      setErr(x.message);
      triggerShake();
      await refreshCaptcha();
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen grid md:grid-cols-[1fr_1.15fr] bg-bg">
      <div className="hidden md:flex flex-col justify-between bg-espresso-deep text-ivory p-10">
        <div>
          <div className="font-display font-bold text-2xl tracking-[-0.02em]">
            Kedai Bangjun
          </div>
          <p className="text-sm text-ivory/65 mt-1">
            Dashboard operasional · Samarinda
          </p>
        </div>

        <div className="max-w-[34ch]">
          <h1 className="font-display font-semibold text-3xl leading-snug text-ivory">
            Pantau antrean dapur, verifikasi pembayaran, dan rekap omzet harian
          </h1>
          <p className="text-sm text-ivory/70 mt-3 leading-relaxed">
            Akses khusus kasir, staf dapur, dan pemilik Kedai Bangjun.
          </p>
        </div>

        <div className="text-xs text-ivory/50">
          Bangjun Digital Hub · Tim A26-CS167
        </div>
      </div>

      <div className="flex items-center justify-center p-5 sm:p-8">
        <form
          onSubmit={submit}
          className={`${card} rounded-[20px] w-full max-w-[400px] p-6 sm:p-7 grid gap-4 t-input ${shaking ? 'is-shaking' : ''}`}
        >
          <div>
            <div className="md:hidden font-display font-bold text-lg text-terracotta mb-1">
              Kedai Bangjun
            </div>
            <h2 className="font-display font-bold text-2xl text-espresso">
              Masuk dashboard staf
            </h2>
            <p className="text-sm text-muted mt-1">
              Gunakan akun staf atau pemilik untuk melanjutkan.
            </p>
          </div>

          <div className="grid gap-1.5">
            <label htmlFor="u" className="text-sm font-medium text-espresso">
              Username
            </label>
            <input
              id="u"
              value={u}
              onChange={(e) => setU(e.target.value)}
              autoComplete="username"
              required
              placeholder="Masukkan username"
              className={`${inputCls} ${err ? 'is-error' : ''}`}
            />
          </div>

          <div className="grid gap-1.5">
            <label htmlFor="p" className="text-sm font-medium text-espresso">
              Kata sandi
            </label>
            <PasswordInput
              id="p"
              value={p}
              onChange={(e) => setP(e.target.value)}
              autoComplete="current-password"
              required
              placeholder="Masukkan kata sandi"
              error={Boolean(err)}
            />
          </div>

          <div className="grid gap-1.5">
            <label htmlFor="captchaAnswer" className="text-sm font-medium text-espresso">
              Verifikasi CAPTCHA
            </label>

            <div className="flex items-center gap-2">
              <div className="flex-1 min-h-[46px] rounded-[12px] border border-line bg-sand-soft grid place-items-center font-bold text-lg text-espresso">
                {captchaLoading
                  ? 'Memuat soal...'
                  : captcha?.question || 'Soal tidak tersedia'}
              </div>

              <button
                type="button"
                onClick={refreshCaptcha}
                disabled={captchaLoading || busy}
                title="Muat soal baru"
                className="min-h-[46px] min-w-[46px] rounded-[12px] border border-line hover:bg-sand transition-colors disabled:opacity-50"
              >
                ↻
              </button>
            </div>

            <input
              id="captchaAnswer"
              type="number"
              value={captchaAnswer}
              onChange={(e) => setCaptchaAnswer(e.target.value)}
              placeholder="Masukkan hasil perhitungan"
              required
              disabled={!captcha || captchaLoading}
              className={inputCls}
            />
          </div>

          {err && <Msg type="bad" className="!mt-0">{err}</Msg>}

          <Button
            type="submit"
            variant="primary"
            loading={busy}
            disabled={busy || captchaLoading || !captcha}
            className="w-full h-11 mt-1"
          >
            {busy ? 'Memeriksa akun…' : 'Masuk'}
          </Button>

          <button
            type="button"
            onClick={() => goto('home')}
            className="inline-flex items-center justify-center gap-1.5 text-sm text-muted hover:text-espresso transition-colors py-1"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            Kembali ke halaman pelanggan
          </button>
        </form>
      </div>
    </div>
  );
}


const TABS = [
  { key: 'q', label: 'Antrean pesanan', Icon: ClipboardList },
  { key: 'm', label: 'Kelola menu', Icon: UtensilsCrossed },
  { key: 'r', label: 'Laporan & stok', Icon: BarChart3 },
  { key: 't', label: 'QR meja', Icon: QrCode },
  { key: 'p', label: 'Panduan', Icon: BookOpen },
];

export default function Admin() {
  const [authed, setAuthed] = useState(false);
  const [loginErr, setLoginErr] = useState('');
  const [tab, setTab] = useState('q');

  useEffect(() => {
  token.clear();
}, []);

  const logout = useCallback((message = '') => {
    token.clear();
    setLoginErr(message);
    setAuthed(false);
  }, []);

  if (!authed) {
    return <Login initialError={loginErr} onDone={() => { setLoginErr(''); setAuthed(true); }} />;
  }

  return (
    <div className="grid md:grid-cols-[72px_1fr] lg:grid-cols-[240px_1fr] min-h-screen bg-admin-bg">
      {/* Sidebar Admin (§13: 240px desktop, collapse jadi ikon di tablet <1024px) */}
      <aside className="print:hidden bg-espresso-deep text-ivory p-3.5 lg:p-5 flex md:flex-col items-center lg:items-stretch gap-2 overflow-x-auto no-scrollbar md:overflow-visible">
        <div className="mr-2 md:mr-0 md:mb-4 shrink-0">
          <div className="font-display font-bold text-lg lg:text-xl leading-none lg:block hidden">
            Kedai Bangjun
          </div>
          <div className="font-display font-bold text-base lg:hidden px-1">BJ</div>
          <small className="hidden lg:block text-xs text-ivory/60 mt-1">
            Kasir, dapur &amp; pemilik
          </small>
        </div>

        <nav aria-label="Menu admin" className="flex md:flex-col gap-1 shrink-0">
          {TABS.map(({ key, label, Icon }) => {
            const active = tab === key;
            return (
              <button
                key={key}
                type="button"
                aria-current={active ? 'page' : undefined}
                title={label}
                onClick={() => setTab(key)}
                className={`min-h-[42px] px-3 lg:px-3.5 py-2 rounded-[12px] text-sm font-semibold inline-flex items-center justify-center lg:justify-start gap-2.5 transition-colors whitespace-nowrap ${active
                  ? 'bg-terracotta text-white'
                  : 'text-ivory/75 hover:bg-white/10 hover:text-ivory'
                  }`}
              >
                <Icon className="w-4.5 h-4.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span className="md:hidden lg:inline">{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="ml-auto md:ml-0 md:mt-auto flex md:flex-col gap-1 md:pt-4 md:border-t md:border-white/10 shrink-0">
          <button
            type="button"
            title="Lihat halaman publik"
            onClick={() => goto('home')}
            className="min-h-[40px] px-3 py-2 rounded-[12px] text-xs font-medium text-ivory/70 hover:text-ivory hover:bg-white/10 inline-flex items-center justify-center lg:justify-start gap-2 transition-colors whitespace-nowrap"
          >
            <ExternalLink className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span className="hidden lg:inline">Halaman publik</span>
          </button>
          <button
            type="button"
            title="Keluar"
            onClick={() => logout()}
            className="min-h-[40px] px-3 py-2 rounded-[12px] text-sm font-medium text-ivory/80 hover:text-ivory hover:bg-white/10 inline-flex items-center justify-center lg:justify-start gap-2 transition-colors whitespace-nowrap"
          >
            <LogOut className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span className="hidden lg:inline">Keluar</span>
          </button>
        </div>
      </aside>

      {/* Area kerja utama */}
      <main key={tab} className="anim-halaman p-4 sm:p-6 overflow-x-hidden">
        <div className="mx-auto max-w-[1440px]">
          {tab === 'q' && <Queue onExpired={logout} />}
          {tab === 'm' && <MenuManager onExpired={logout} />}
          {tab === 'r' && <Report onExpired={logout} />}
          {tab === 't' && <TableQr />}
          {tab === 'p' && <Guide />}
        </div>
      </main>
    </div>
  );
}

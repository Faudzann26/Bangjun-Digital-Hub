import { useCallback, useState } from 'react';
import { api, token } from '../api.js';
import { Button, Msg, card, inputCls } from '../components/ui.jsx';
import { goto } from '../lib.js';
import Guide from './admin/Guide.jsx';
import TableQr from './admin/TableQr.jsx';
import MenuManager from './admin/MenuManager.jsx';
import Queue from './admin/Queue.jsx';
import Report from './admin/Report.jsx';

function Login({ initialError, onDone }) {
  const [u, setU] = useState('');
  const [p, setP] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(initialError);

  async function submit(e) {
    e.preventDefault(); setBusy(true); setErr('');
    try { token.set((await api.login(u.trim(), p)).token); onDone(); } catch (x) { setErr(x.message); setBusy(false); }
  }
  return (
    <form onSubmit={submit} className={`${card} max-w-[360px] mx-auto mt-[12vh] p-6 grid gap-2.5`}>
      <h2 className="font-display font-bold text-2xl">Masuk staf</h2>
      <label htmlFor="u">Username</label>
      <input id="u" value={u} onChange={(e) => setU(e.target.value)} autoComplete="username" required className={inputCls} />
      <label htmlFor="p">Password</label>
      <input id="p" type="password" value={p} onChange={(e) => setP(e.target.value)} autoComplete="current-password" required className={inputCls} />
      <Button variant="primary" disabled={busy}>{busy ? 'Masuk…' : 'Masuk'}</Button>
      {err && <Msg type="bad">{err}</Msg>}
      <button type="button" className="text-muted underline text-sm" onClick={() => goto('home')}>Kembali ke beranda</button>
    </form>
  );
}

const TABS = [['q', 'Antrean pesanan'], ['m', 'Kelola menu'], ['r', 'Laporan & stok'], ['t', 'QR meja'], ['p', 'Panduan']];

export default function Admin() {
  const [authed, setAuthed] = useState(!!token.get());
  const [loginErr, setLoginErr] = useState('');
  const [tab, setTab] = useState('q');

  // Dipanggil saat token ditolak server (kedaluwarsa) atau staf menekan Keluar
  const logout = useCallback((message = '') => { token.clear(); setLoginErr(message); setAuthed(false); }, []);

  if (!authed) return <Login initialError={loginErr} onDone={() => { setLoginErr(''); setAuthed(true); }} />;

  return (
    <div className="grid md:grid-cols-[210px_1fr] min-h-screen">
      <div className="print:hidden bg-[#1F1A17] text-[#FBF8F2] p-5 flex md:flex-col flex-wrap items-center md:items-stretch gap-1.5">
        <div className="font-display font-bold text-xl">Kedai Bangjun</div>
        <small className="hidden md:block opacity-60 mb-3.5">Tablet kasir &amp; dapur</small>
        {TABS.map(([k, l]) => (
          <button key={k} aria-current={tab === k} onClick={() => setTab(k)}
            className={`text-left px-3 py-2.5 rounded-lg text-sm ${tab === k ? 'bg-white/15 font-bold' : 'hover:bg-white/5'}`}>{l}</button>
        ))}
        <div className="md:mt-auto flex md:flex-col gap-2 ml-auto md:ml-0">
          <button className="text-xs opacity-70 hover:opacity-100 text-left px-3 py-1.5" onClick={() => goto('home')}>Lihat halaman publik</button>
          <button className="text-sm opacity-80 hover:opacity-100 text-left px-3 py-2 rounded-lg hover:bg-white/5" onClick={() => logout()}>Keluar</button>
        </div>
      </div>
      <div key={tab} className="anim-halaman p-4 sm:p-6 bg-bg overflow-auto">
        {tab === 'q' && <Queue onExpired={logout} />}
        {tab === 'm' && <MenuManager onExpired={logout} />}
        {tab === 'r' && <Report onExpired={logout} />}
        {tab === 't' && <TableQr />}
        {tab === 'p' && <Guide />}
      </div>
    </div>
  );
}

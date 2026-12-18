import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { goto, ownerWhatsappUrl } from '../lib.js';
import { card } from './ui.jsx';

const SESSION_KEY = 'bj_chat_session';
const HELLO = { who: 'bot', text: 'Halo, aku Bangjun Bot. Mau tanya menu, harga, atau info kedai?' };
const QUICK = ['Menu andalannya apa?', 'Pilihan saus ada apa saja?', 'Di mana lokasi kedainya?'];

export default function ChatBot() {
  const [msgs, setMsgs] = useState([HELLO]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const sessionId = useRef(localStorage.getItem(SESSION_KEY) || null);
  const log = useRef(null);

  useEffect(() => { log.current?.scrollTo({ top: 1e6 }); }, [msgs]);

  useEffect(() => {
    const sid = sessionId.current;
    if (!sid) return;
    let alive = true;
    api.chatHistory(sid)
      .then((rows) => {
        if (!alive || !rows.length) return;
        const restored = [HELLO];
        for (const r of rows) {
          restored.push({ who: 'me', text: r.message });
          restored.push({
            who: 'bot',
            text: r.answer || 'Pesanmu sudah kami teruskan ke pemilik.',
            wa: r.whatsappUrl,
          });
        }
        setMsgs(restored);
      })
      .catch(() => { /* abaikan jika riwayat belum bisa dimuat */ });
    return () => { alive = false; };
  }, []);

  async function sendText(raw) {
    const t = raw.trim();
    if (busy) return;
    if (!t) {
      setMsgs((m) => [...m, { who: 'bot', err: true, text: 'Tulis pertanyaanmu dulu.' }]);
      return;
    }
    setText('');
    setBusy(true);
    setMsgs((m) => [...m, { who: 'me', text: t }, { who: 'bot', pending: true, text: 'Sedang mengetik…' }]);
    try {
      const r = await api.chat(t, sessionId.current);
      sessionId.current = r.sessionId;
      try { localStorage.setItem(SESSION_KEY, r.sessionId); } catch { /* abaikan */ }
      setMsgs((m) => [
        ...m.filter((x) => !x.pending),
        {
          who: 'bot',
          text: r.answer || 'Pesanmu sudah kami teruskan ke pemilik.',
          wa: r.whatsappUrl,
        },
      ]);
    } catch (err) {
      const offline = err.code === 'GENAI_UNAVAILABLE' || err.code === 'GENAI_TIMEOUT';
      setMsgs((m) => [
        ...m.filter((x) => !x.pending),
        {
          who: 'bot',
          err: true,
          offline,
          wa: offline ? ownerWhatsappUrl(`Halo Kedai Bangjun, saya ingin bertanya: ${t}`) : null,
          text: offline
            ? `${err.message} Kamu tetap bisa langsung melihat daftar menu atau menghubungi pemilik lewat WhatsApp.`
            : err.message,
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  function submit(e) {
    e.preventDefault();
    sendText(text);
  }

  function resetChat() {
    sessionId.current = null;
    try { localStorage.removeItem(SESSION_KEY); } catch { /* abaikan */ }
    setMsgs([HELLO]);
  }

  return (
    <div className={`${card} p-4 grid gap-2.5`}>
      <div className="flex items-center justify-between text-xs text-muted border-b border-line pb-2">
        <span>Bangjun Bot · Asisten Kedai</span>
        {msgs.length > 1 && (
          <button type="button" onClick={resetChat} className="underline hover:text-ink">Percakapan baru</button>
        )}
      </div>

      <div ref={log} aria-live="polite" className="grid gap-2 max-h-[260px] overflow-auto">
        {msgs.map((m, i) => (
          <div key={i} className={`px-3 py-2 rounded-xl text-sm max-w-[85%] border ${m.who === 'me' ? 'justify-self-end bg-ink text-on-ink border-ink' : 'bg-bg border-line'} ${m.err ? 'text-bad border-bad' : ''}`}>
            <span>{m.text}</span>
            {(m.wa || m.offline) && (
              <div className="flex flex-wrap gap-2 mt-2 text-xs font-bold">
                {m.offline && (
                  <button type="button" onClick={() => goto('pesan')} className="underline text-ink">
                    Lihat Menu
                  </button>
                )}
                {m.wa && (
                  <a className="text-accent underline" href={m.wa} target="_blank" rel="noopener noreferrer">
                    Hubungi WhatsApp pemilik
                  </a>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {QUICK.map((q) => (
          <button
            key={q}
            type="button"
            disabled={busy}
            onClick={() => sendText(q)}
            className="text-xs px-2.5 py-1 rounded-full border border-line bg-bg hover:border-accent disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="flex gap-2">
        <input id="chatin" value={text} onChange={(e) => setText(e.target.value)} maxLength={300} autoComplete="off"
          placeholder="Tulis pertanyaanmu…" aria-label="Pertanyaan untuk Bangjun Bot"
          className="flex-1 min-w-0 px-3.5 py-2 rounded-full border border-line bg-bg text-ink text-sm" />
        <button disabled={busy} className="rounded-full bg-accent text-white px-4 py-1.5 text-sm font-bold disabled:opacity-60">Kirim</button>
      </form>
    </div>
  );
}

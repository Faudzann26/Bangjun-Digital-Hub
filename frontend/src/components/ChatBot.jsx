import { useEffect, useRef, useState } from 'react';
import { ExternalLink, MessageCircle, RotateCcw, Send, UtensilsCrossed } from 'lucide-react';
import { api } from '../api.js';
import { goto, ownerWhatsappUrl } from '../lib.js';
import { card } from './ui.jsx';

const SESSION_KEY = 'bj_chat_session';
const HELLO = {
  who: 'bot',
  text: 'Halo, saya Bangjun Bot. Saya bisa bantu jawab soal menu, harga, pilihan saus, jam buka, dan lokasi kedai.',
};
const QUICK = [
  'Menu andalannya apa?',
  'Pilihan saus ada apa saja?',
  'Di mana lokasi kedainya?',
];

export default function ChatBot({ mode = 'inline', onNavigate }) {
  const [msgs, setMsgs] = useState([HELLO]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const sessionId = useRef(localStorage.getItem(SESSION_KEY) || null);
  const log = useRef(null);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight, behavior: 'smooth' });
  }, [msgs]);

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
      setMsgs((m) => [...m, { who: 'bot', err: true, text: 'Tulis pertanyaanmu terlebih dulu.' }]);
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
            ? 'Bot sedang tidak tersedia. Menu tetap bisa dipesan langsung atau hubungi pemilik lewat WhatsApp.'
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

  const isSheet = mode === 'sheet';

  return (
    <div className={isSheet ? 'grid gap-3' : `${card} p-4 sm:p-5 grid gap-3 rounded-[20px]`}>
      {!isSheet && (
        <div className="flex items-center justify-between border-b border-line pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-[12px] bg-sand text-espresso grid place-items-center">
              <MessageCircle className="w-4.5 h-4.5" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div>
              <div className="font-display font-semibold text-sm text-espresso">Bangjun Bot</div>
              <div className="text-xs text-muted">Tanya menu, saus, jam buka, lokasi</div>
            </div>
          </div>
          {msgs.length > 1 && (
            <button
              type="button"
              onClick={resetChat}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-espresso px-2.5 py-1.5 rounded-[10px] hover:bg-sand-soft transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
              Mulai ulang
            </button>
          )}
        </div>
      )}

      {isSheet && msgs.length > 1 && (
        <div className="flex justify-end -mt-1">
          <button
            type="button"
            onClick={resetChat}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-espresso px-2.5 py-1 rounded-[10px] hover:bg-sand-soft transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
            Percakapan baru
          </button>
        </div>
      )}

      <div
        ref={log}
        aria-live="polite"
        className={`grid gap-2.5 overflow-y-auto pr-1 ${isSheet ? 'max-h-[46vh] min-h-[220px]' : 'max-h-[280px] min-h-[180px]'}`}
      >
        {msgs.map((m, i) => (
          <div
            key={i}
            className={`anim-masuk px-3.5 py-2.5 rounded-[14px] text-sm max-w-[88%] leading-relaxed ${m.who === 'me'
              ? 'justify-self-end bg-espresso text-ivory rounded-br-[4px]'
              : m.err
                ? 'justify-self-start bg-bad-bg text-bad border border-bad/25 rounded-bl-[4px]'
                : 'justify-self-start bg-sand-soft text-espresso border border-line/70 rounded-bl-[4px]'
              }`}
          >
            <span className={m.pending ? 'text-muted' : ''}>{m.text}</span>
            {(m.wa || m.offline) && (
              <div className="flex flex-wrap gap-2 mt-2.5 pt-2 border-t border-current/10">
                {m.offline && (
                  <button
                    type="button"
                    onClick={() => {
                      onNavigate?.();
                      goto('pesan');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-card border border-line text-espresso text-xs font-semibold hover:bg-sand-soft transition-colors"
                  >
                    <UtensilsCrossed className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                    Lihat menu
                  </button>
                )}
                {m.wa && (
                  <a
                    href={m.wa}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-terracotta text-white text-xs font-semibold hover:bg-terracotta-hover transition-colors"
                  >
                    <span>Hubungi WhatsApp pemilik</span>
                    <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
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
            className="text-xs font-medium px-3 py-1.5 rounded-full border border-line bg-bg text-espresso hover:bg-sand hover:border-sand transition-colors disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="flex gap-2 pt-1">
        <input
          id={isSheet ? 'chatin-sheet' : 'chatin'}
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={300}
          autoComplete="off"
          placeholder="Tulis pertanyaan tentang menu atau kedai"
          aria-label="Pertanyaan untuk Bangjun Bot"
          className="flex-1 min-w-0 min-h-[44px] px-3.5 py-2 rounded-[12px] border-[1.5px] border-line bg-bg text-ink text-sm placeholder:text-muted/70 hover:border-[#C9BFAF] transition-colors"
        />
        <button
          type="submit"
          disabled={busy}
          aria-label="Kirim pertanyaan"
          className="w-11 h-11 rounded-[12px] bg-terracotta hover:bg-terracotta-hover text-white inline-flex items-center justify-center shrink-0 transition-colors disabled:opacity-55"
        >
          <Send className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}

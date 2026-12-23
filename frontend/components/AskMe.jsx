import { useEffect, useRef, useState } from 'react';
import { toSafeHtml } from '../lib/askHtml.js';
import { askQuestion } from '../lib/askApi.js';
import { askMeAllowed, useAdminSettings } from '../lib/adminSettings.js';

export function AskMe() {
  const { askMe: settings } = useAdminSettings();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    if (endRef.current && endRef.current.scrollIntoView) endRef.current.scrollIntoView({ block: 'end' });
  }, [messages, busy, open]);

  async function send(text) {
    const question = (text || '').trim();
    if (!question || busy) return;
    setMessages((m) => [...m, { role: 'user', text: question }]);
    setInput('');
    setBusy(true);
    try {
      const answer = await askQuestion(question);
      setMessages((m) => [...m, { role: 'bot', text: answer }]);
    } catch (e) {
      setMessages((m) => [...m, { role: 'err', text: 'Sorry, I could not get an answer. ' + (e.message || '') }]);
    } finally {
      setBusy(false);
    }
  }

  if (!askMeAllowed || !settings.enabled) return null;

  if (!open) {
    return (
      <button className="ask-fab" aria-label="Ask Me" onClick={() => setOpen(true)}>
        <span aria-hidden="true">💬</span> Ask Me
      </button>
    );
  }

  return (
    <div className="ask-panel" role="dialog" aria-label="Ask Me assistant">
      <div className="ask-panel__head">
        <span>Ask Me</span>
        {messages.length > 0 && <button onClick={() => setMessages([])}>Clear</button>}
        <button aria-label="Close" onClick={() => setOpen(false)}>✕</button>
      </div>
      <div className="ask-panel__msgs">
        {!messages.length && (
          <>
            <div className="ask-msg ask-msg--bot">{settings.greeting}</div>
            {settings.starters.map((s) => <button key={s} className="ask-chip" onClick={() => send(s)}>{s}</button>)}
          </>
        )}
        {messages.map((m, i) => (
          m.role === 'bot' ? (
            <div key={i} className="ask-msg ask-msg--bot ask-msg--html" dangerouslySetInnerHTML={{ __html: toSafeHtml(m.text) }} />
          ) : (
            <div key={i} className={'ask-msg ' + (m.role === 'user' ? 'ask-msg--user' : 'ask-msg--err')}>{m.text}</div>
          )
        ))}
        {busy && <div className="ask-msg ask-msg--bot">Thinking…</div>}
        <div ref={endRef} />
      </div>
      <form className="ask-panel__form" onSubmit={(e) => { e.preventDefault(); send(input); }}>
        <input type="text" placeholder="Ask about tags, cost, materials…" aria-label="Your question" value={input} onChange={(e) => setInput(e.target.value)} />
        <button type="submit" disabled={busy || !input.trim()}>Send</button>
      </form>
    </div>
  );
}

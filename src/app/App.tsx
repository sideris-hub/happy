import { useEffect, useMemo, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import { createCard, getCard, type CardPayload } from '../lib/cardApi.ts';
import { LIMITS } from '../lib/cardLink.ts';
import { AsciiPiece, type PieceName } from './AsciiPiece.tsx';

const FORMATS: { kind: CardPayload['kind']; title: string; motif: string; piece: PieceName; note: string }[] = [
  { kind: 'newyear', title: 'New Year', motif: '01 / NEW YEAR', piece: 'new-year-countdown', note: 'A countdown, held in light.' },
  { kind: 'birthday', title: 'Birthday', motif: '02 / BIRTHDAY', piece: 'birthday-cake', note: 'A little celebration in ASCII.' },
  { kind: 'love', title: 'Love', motif: '03 / LOVE', piece: 'valentine-hearts', note: 'A signal sent with love.' },
];
const EMPTY: CardPayload = { kind: 'birthday', to: '', message: '', from: '' };
const formatFor = (kind: CardPayload['kind']) => FORMATS.find((item) => item.kind === kind) || { ...FORMATS[1], title: kind === 'thanks' ? 'Thank you' : 'Just because', motif: kind.toUpperCase() };
const bounded = (value: string, max: number) => Array.from(value).slice(0, max).join('');

export default function App() {
  const cardId = useMemo(() => /^\/c\/([A-Za-z0-9_-]{32})\/?$/.exec(location.pathname)?.[1] || '', []);
  const [shared, setShared] = useState<{ card: CardPayload; expiresAt: number } | null>(null);
  const [shareState, setShareState] = useState<'loading' | 'ready' | 'expired' | 'error'>(cardId ? 'loading' : 'ready');
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    if (!cardId) return;
    let live = true;
    getCard(cardId).then((value) => {
      if (!live) return;
      setShared(value);
      setShareState(value ? 'ready' : 'expired');
    }).catch(() => { if (live) setShareState('error'); });
    return () => { live = false; };
  }, [cardId]);

  useEffect(() => {
    if (cardId || modalOpen) return;
    const onEnter = (event: KeyboardEvent) => {
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (event.key !== 'Enter' || event.isComposing || target?.closest('button, a, input, textarea, select, [contenteditable="true"]')) return;
      event.preventDefault();
      setModalOpen(true);
    };
    window.addEventListener('keydown', onEnter);
    return () => window.removeEventListener('keydown', onEnter);
  }, [cardId, modalOpen]);

  if (cardId) {
    if (shareState === 'loading') return <SystemPage title="opening card" detail="FETCH / PRIVATE MESSAGE" />;
    if (shareState === 'expired') return <SystemPage title="link expired" detail="THIS CARD HAS BEEN PURGED" />;
    if (shareState === 'error' || !shared) return <SystemPage title="signal lost" detail="COULD NOT READ THIS CARD" />;
    return <main className="shared-screen"><CardFace card={shared.card} /><div className="share-expiry">[ PRIVATE LINK / EXPIRES {new Date(shared.expiresAt).toLocaleString()} ]</div><a className="make-link" href="/">$ make a card of your own <span>[↵]</span></a></main>;
  }

  return <main className="landing-screen">
    <section className="terminal-hero" aria-label="HAPPY animated ASCII greeting card terminal">
      <h1 className="sr-only">HAPPY — animated ASCII greeting cards</h1>
      <AsciiPiece piece="happy-session" className="happy-session-art" />
      <button className="terminal-command" onClick={() => setModalOpen(true)}>
        <span className="command-prompt">happy@local:~$</span>
        <span className="command-action">Create your card</span>
        <span className="command-key">[ ENTER ↵ ]</span>
        <span className="command-cursor" aria-hidden="true">█</span>
      </button>
    </section>
    {modalOpen && <CreateModal onClose={() => setModalOpen(false)} />}
  </main>;
}

function CardFace({ card }: { card: CardPayload }) {
  const format = useMemo(() => formatFor(card.kind), [card.kind]);
  return <article className={`card-face face-${card.kind}`} aria-label={`${format.title} card for ${card.to}`}>
    <div className="face-header"><span>HAPPY::MOTION</span><span>{format.motif}</span></div>
    <AsciiPiece piece={format.piece} className="card-art" />
    <div className="card-copy"><p className="copy-label">TO / {card.to}</p><p className="card-message">{card.message}</p>{card.from && <p className="card-signature">&gt; {card.from}</p>}</div>
    <div className="face-footer"><span>FRAME STAYS / WORDS CHANGE</span><span>EOF</span></div>
  </article>;
}

function CreateModal({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [form, setForm] = useState<CardPayload>(EMPTY);
  const [result, setResult] = useState<{ url: string; expiresAt: number } | null>(null);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
    return () => { if (el?.open) el.close(); };
  }, []);

  const update = (field: keyof CardPayload, value: string) => {
    const limit = field === 'to' ? LIMITS.to : field === 'from' ? LIMITS.from : field === 'message' ? LIMITS.message : Infinity;
    setForm((current) => ({ ...current, [field]: bounded(value, limit) }));
  };
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setWorking(true); setError('');
    try {
      const saved = await createCard(form);
      setResult({ url: new URL(`/c/${saved.id}`, location.origin).toString(), expiresAt: saved.expiresAt });
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not create this card'); }
    finally { setWorking(false); }
  };
  const copy = async () => {
    if (!result) return;
    try { await navigator.clipboard.writeText(result.url); setCopied(true); }
    catch { window.prompt('Copy your card link', result.url); }
  };
  const backdropClose = (event: MouseEvent<HTMLDialogElement>) => { if (event.target === dialog.current) onClose(); };

  return <dialog ref={dialog} className="compose-dialog" aria-labelledby="modal-title" onClose={onClose} onClick={backdropClose}>
    <div className="modal-shell">
      <div className="modal-head"><span>$ new --card</span><button className="close-button" type="button" onClick={onClose} aria-label="Close card form">[ x ]</button></div>
      {result ? <section className="result-panel"><p className="modal-kicker">[ BUILD COMPLETE ]</p><h2 id="modal-title">Your card is ready.</h2><p className="modal-copy">This private link works for 24 hours. When it expires, the card data is automatically deleted.</p><div className="result-link"><input aria-label="Card link" value={result.url} readOnly onFocus={(e) => e.currentTarget.select()} /><button type="button" onClick={copy}>{copied ? '[ COPIED ]' : '[ COPY ]'}</button></div><p className="expires-at">PURGE AT / {new Date(result.expiresAt).toLocaleString()}</p><a className="open-card" href={result.url}>$ open card in this tab <span>[↵]</span></a></section> : <form onSubmit={submit}>
        <p className="modal-kicker">[ CARD CONFIGURATION ]</p><h2 id="modal-title">Choose a format. Write your message.</h2>
        <fieldset className="format-picker"><legend>01 / CHOOSE A FORMAT</legend>{FORMATS.map((format) => <label key={format.kind} className={`format-option${form.kind === format.kind ? ' selected' : ''}`}><input type="radio" name="format" value={format.kind} checked={form.kind === format.kind} onChange={() => update('kind', format.kind)} /><span className="format-index">[{form.kind === format.kind ? 'x' : ' '}]</span><span className="format-name">{format.title}</span><span className="format-note">{format.note}</span></label>)}</fieldset>
        <label className="modal-field"><span>02 / TO <small>{Array.from(form.to).length}/{LIMITS.to}</small></span><input required value={form.to} onChange={(e) => update('to', e.target.value)} placeholder="Their name" /></label>
        <label className="modal-field"><span>03 / MESSAGE <small>{Array.from(form.message).length}/{LIMITS.message}</small></span><textarea required value={form.message} onChange={(e) => update('message', e.target.value)} rows={3} placeholder="Write the words you want them to keep." /></label>
        <label className="modal-field"><span>04 / FROM <small>{Array.from(form.from).length}/{LIMITS.from}</small></span><input value={form.from} onChange={(e) => update('from', e.target.value)} placeholder="Your name" /></label>
        {error && <p className="form-error" role="alert">[ ERROR ] {error}</p>}
        <button className="submit-card" disabled={working}>{working ? '$ compiling...' : '$ generate private link'} <span>[ 24H ]</span></button>
      </form>}
    </div>
  </dialog>;
}

function SystemPage({ title, detail }: { title: string; detail: string }) {
  return <main className="system-page"><section><p className="hero-kicker">[ CARD RESOLVER ]</p><h1>{title}<span className="cursor">_</span></h1><p className="system-line">{detail}</p><a className="make-link" href="/">$ return to HAPPY <span>[↵]</span></a></section></main>;
}

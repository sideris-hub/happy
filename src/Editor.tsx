import { useState, type FormEvent } from 'react';
import { Footer, Headline } from './App.tsx';
import { Art } from './art/Art.tsx';
import { encodeCard, KINDS, limit, LIMITS, type Card, type CardKind, type Field } from './card.ts';

const LABEL: Record<CardKind, string> = { birthday: 'Birthday', newyear: 'New Year', love: 'Love' };

export function Editor() {
  const [card, setCard] = useState<Card>({ kind: 'birthday', to: '', message: '', from: '' });
  const [link, setLink] = useState('');
  const [copied, setCopied] = useState(false);

  const change = (patch: Partial<Card>) => {
    setCard((current) => ({ ...current, ...patch }));
    setLink('');
  };
  const bind = (field: Field) => ({
    id: field,
    value: card[field],
    onChange: (event: { target: { value: string } }) => change({ [field]: limit(field, event.target.value) }),
  });

  async function submit(event: FormEvent) {
    event.preventDefault();
    const url = new URL(`#${encodeCard(card)}`, location.href).href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
    setLink(url);
  }

  return <>
    <Art kind={card.kind} />
    <main className="card">
      <Headline kind={card.kind} />
      <form className="letter" onSubmit={submit}>
        <fieldset data-hole>
          <legend className="sr-only">Occasion</legend>
          {KINDS.map((kind) => <label key={kind}>
            <input type="radio" name="kind" checked={card.kind === kind} onChange={() => change({ kind })} />
            <span>{LABEL[kind]}</span>
          </label>)}
        </fieldset>
        <div className="field" data-hole>
          <label htmlFor="to">To</label>
          <input {...bind('to')} required pattern=".*\S.*" autoComplete="off" placeholder="Their name" />
        </div>
        <div className="field" data-hole>
          <label htmlFor="message">Message</label>
          <textarea {...bind('message')} required rows={3} placeholder="What you want to say" />
          {card.message.length > 0 && <small>{LIMITS.message - Array.from(card.message).length} left</small>}
        </div>
        <div className="field" data-hole>
          <label htmlFor="from">From</label>
          <input {...bind('from')} autoComplete="off" placeholder="Your name" />
        </div>
        <button data-hole>Copy card link</button>
        <div role="status">
          {link && <div className="result" data-hole>
            <p>{copied ? 'Copied. Paste it in a chat.' : 'Copy this link and send it.'}</p>
            <input aria-label="Card link" readOnly value={link} onFocus={(event) => event.target.select()} />
            <a className="quiet" href={link}>See what they will see</a>
          </div>}
        </div>
      </form>
      <Footer />
    </main>
  </>;
}

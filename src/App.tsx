import { useEffect, useState } from 'react';
import { Art } from './art/Art.tsx';
import { decodeCard, type Card, type CardKind } from './card.ts';
import { Editor } from './Editor.tsx';

export const HEADLINE: Record<CardKind, [string, string]> = {
  birthday: ['happy', 'birthday'],
  newyear: ['happy', 'new year'],
  love: ['with', 'love'],
};

export function Headline({ kind }: { kind: CardKind }) {
  return <h1>{HEADLINE[kind].map((line) => <span key={line} data-hole>{line} </span>)}</h1>;
}

export function App() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const update = () => setHash(location.hash);
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);

  if (hash.length <= 1) return <Editor />;
  const card = decodeCard(hash);
  return card ? <Received card={card} /> : <Broken />;
}

function Received({ card }: { card: Card }) {
  return <>
    <Art kind={card.kind} />
    <main className="card">
      <Headline kind={card.kind} />
      <div className="letter">
        {card.to && <p><span data-hole>{card.to},</span></p>}
        {card.message && <p className="message"><span data-hole>{card.message}</span></p>}
        {card.from && <p><span data-hole>— {card.from}</span></p>}
      </div>
      <a className="quiet" href="#" data-hole>Make your own card</a>
    </main>
  </>;
}

function Broken() {
  return <>
    <Art kind="love" />
    <main className="card">
      <h1><span data-hole>lost </span><span data-hole>card </span></h1>
      <div className="letter"><p><span data-hole>This link is incomplete. Ask for it again, and copy the whole thing.</span></p></div>
      <a className="quiet" href="#" data-hole>Make your own card</a>
    </main>
  </>;
}

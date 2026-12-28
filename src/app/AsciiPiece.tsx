import { useEffect, useRef } from 'react';
import { play } from 'ascii-magic-art/runtime/player.js';
import * as newYear from 'ascii-magic-art/pieces/new-year-countdown.js';
import * as birthday from 'ascii-magic-art/pieces/birthday-cake.js';
import * as love from 'ascii-magic-art/pieces/valentine-hearts.js';
import * as happySession from './happySession.ts';

export type PieceName = 'new-year-countdown' | 'birthday-cake' | 'valentine-hearts' | 'happy-session';

const PIECES = {
  'new-year-countdown': newYear,
  'birthday-cake': birthday,
  'valentine-hearts': love,
  'happy-session': happySession,
};

export function AsciiPiece({ piece, className = '' }: { piece: PieceName; className?: string }) {
  const ref = useRef<HTMLPreElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    return play(ref.current, PIECES[piece], { dom: true, look: { look: 'ascii', all: piece !== 'happy-session' } });
  }, [piece]);

  return <pre ref={ref} className={`ascii-piece ${className}`} role="img" aria-label={`${piece.replaceAll('-', ' ')} animated in ASCII characters`} />;
}

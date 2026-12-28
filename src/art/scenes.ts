import * as birthday from 'ascii-magic-art/pieces/birthday-cake.js';
import * as newyear from 'ascii-magic-art/pieces/new-year-countdown.js';
import * as love from 'ascii-magic-art/pieces/valentine-hearts.js';
import type { CardKind } from '../card.ts';

/** Part of the artwork, in its own cells, that has to stay in view. */
export interface Frame { x: number; y: number; w: number; h: number }

export interface Scene {
  piece: typeof birthday;
  /** The first N palette colours are backdrop and get dimmed almost to black. */
  backdrop: number;
  /** Brightness for palette colours, by index, where the original colour reads badly in one tone. */
  tones?: Record<number, number>;
  /** Fill the target area and crop, instead of fitting inside it. */
  cover?: boolean;
  /** Second shown to people who prefer reduced motion. */
  still: number;
  frame: (time: number) => Frame;
}

const COUNTDOWN: Frame = { x: 27, y: 0, w: 46, h: 25 };
const FIREWORKS: Frame = { x: 16, y: 0, w: 68, h: 32 };
const range = (from: number, to: number, tone: number) => Object.fromEntries(Array.from({ length: to - from + 1 }, (_, i) => [from + i, tone]));
const ease = (v: number) => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); };
const mix = (a: Frame, b: Frame, t: number): Frame => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, w: a.w + (b.w - a.w) * t, h: a.h + (b.h - a.h) * t });

export const SCENES: Record<CardKind, Scene> = {
  birthday: {
    piece: birthday,
    backdrop: 11,
    tones: { ...range(22, 24, 1), ...range(27, 31, 0.3) }, // bright flames, dim candles
    still: 2,
    frame: () => ({ x: 13, y: 3, w: 54, h: 30 }),
  },
  newyear: {
    piece: newyear,
    backdrop: 12,
    tones: range(38, 49, 0), // hides the piece's own lettering, the headline already says it
    still: 9,
    // the piece loops every 14 s: digits until second 6, then fireworks, so the camera pulls back between them
    frame: (time) => {
      const t = time % 14;
      return mix(COUNTDOWN, FIREWORKS, ease((t - 5.6) / 0.7) * (1 - ease((t - 13.4) / 0.6)));
    },
  },
  love: {
    piece: love,
    backdrop: 10,
    cover: true,
    still: 4,
    frame: () => ({ x: 8, y: 0, w: 64, h: 32 }),
  },
};

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildScene, CARDS } from './index.ts';
import { attrsAt } from './core.ts';
import type { Card } from '../lib/cardLink.ts';
import type { Rect } from './core.ts';

const MODES = ['phone', 'desktop', 'share'] as const;
const cardsFor = (i: number): Card[] => [
  { kind: 'birthday', to: 'to ' + i, message: 'm', from: 'f' },
  { kind: 'newyear', to: 'to ' + i, message: 'm', from: 'f' },
  { kind: 'date', to: 'to ' + i, question: 'q', when: 'w', where: '', from: 'f' },
];
const overlaps = (x: number, y: number, r: number, z: Rect) => x + r > z.x && x - r < z.x + z.w && y + r > z.y && y - r < z.y + z.h;

test('the same card always draws the same picture', () => {
  for (const card of cardsFor(1)) assert.deepEqual(buildScene(card, 'phone'), buildScene({ ...card }, 'phone'));
});

test('400 cards × 3 sizes: every number is finite, nothing lies on the text', () => {
  for (let i = 0; i < 400; i++) for (const card of cardsFor(i)) for (const mode of MODES) {
    const scene = buildScene(card, mode);
    for (const els of Object.values(scene.groups)) for (const e of els) {
      for (const v of Object.values(attrsAt(e, 999))) assert.ok(!String(v).includes('NaN') && !String(v).includes('Infinity'), `${card.kind}/${mode}/${i}`);
    }
    if (card.kind === 'birthday') assert.ok(CARDS.birthday.isClean!(scene), `crowded garden ${mode}/${i}`);
    if (card.kind === 'newyear') for (const f of scene.meta.flakes) assert.ok(!overlaps(f.x, f.y, f.r, scene.zone), `flake on text ${mode}/${i}`);
  }
});

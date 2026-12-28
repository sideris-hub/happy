import type { gsap as Gsap } from 'gsap';
import { seedOf, type Card, type CardKind, type LegacyCardKind } from '../lib/cardLink.ts';
import type { Mode, Mounted, Scene } from './core.ts';
import * as birthday from './birthday.ts';
import * as date from './date.ts';
import * as newyear from './newyear.ts';

export interface CardDef {
  build(seed: string, mode: Mode): Scene<any>;
  loop(gsap: typeof Gsap, m: Mounted, scene: Scene<any>): { kill(): unknown }[];
  timing: Record<string, number>;
  isClean?(scene: Scene<any>): boolean;
}

export const CARDS: Record<LegacyCardKind, CardDef> = { birthday, date, newyear };

export const DEFAULT_MESSAGE = {
  birthday: 'some people arrive quietly\nlike the first light of morning\nbefore you even realise\nthe night has passed\n\nthere is a rare thing\nin people who are both\ngentle and unafraid\nyou are that thing\n\nmay every year ahead\nbe full of the kind of moments\nthat feel like coming home',
  newyear: 'another year folded away quietly\nthe good parts stay with you\n\nmay the next one be gentle\nand a little bit brave',
  love: 'the world is softer\nwhen you are in it',
  thanks: 'you made a hard day lighter\ni hope you know that',
  justbecause: 'no reason.\njust glad you are here.',
};

export const DEFAULT_QUESTION = 'dinner with me on friday?';

export const DEFAULT_CARDS: Partial<Record<CardKind, Card>> = {
  birthday: { kind: 'birthday', to: 'Anya', message: '', from: 'Sasha' },
  date: { kind: 'date', to: 'Anya', question: DEFAULT_QUESTION, when: 'friday, 8 pm', where: 'the little place on Lermontov street', from: 'Sasha' },
  newyear: { kind: 'newyear', to: 'Anya', message: '', from: 'Sasha' },
  love: { kind: 'love', to: 'Anya', message: '', from: 'Sasha' },
  thanks: { kind: 'thanks', to: 'Anya', message: '', from: 'Sasha' },
  justbecause: { kind: 'justbecause', to: 'Anya', message: '', from: 'Sasha' },
};

const RETRIES = 6;

// the same card always gives the same picture; a layout that came out crowded is redrawn from a salted seed
export function buildScene(card: Card, mode: Mode): Scene<any> {
  if (!(card.kind in CARDS)) throw new Error('This card kind has no generated scene');
  const def = CARDS[card.kind as LegacyCardKind], seed = seedOf(card);
  let scene = def.build(seed, mode);
  for (let i = 1; i < RETRIES && def.isClean && !def.isClean(scene); i++) scene = def.build(seed + '\u0001' + i, mode);
  return scene;
}

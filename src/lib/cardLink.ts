export type CardKind = 'birthday' | 'date' | 'newyear';

export interface GreetingCard {
  kind: 'birthday' | 'newyear';
  to: string;
  message: string;
  from: string;
}

export interface DateCard {
  kind: 'date';
  to: string;
  question: string;
  when: string;
  where: string;
  from: string;
}

export type Card = GreetingCard | DateCard;

export const LIMITS = {
  to: 30,
  from: 30,
  message: 280,
  question: 120,
  when: 60,
  where: 60,
} as const;

type Field = keyof typeof LIMITS;

const FIELDS: Record<CardKind, Field[]> = {
  birthday: ['to', 'message', 'from'],
  newyear: ['to', 'message', 'from'],
  date: ['to', 'question', 'when', 'where', 'from'],
};

const SHORT: Record<Field, string> = { to: 't', message: 'm', from: 'f', question: 'q', when: 'w', where: 'p' };
const KIND_CODE: Record<CardKind, string> = { birthday: 'b', date: 'd', newyear: 'n' };
const VERSION = '1';

const fieldOf = (card: Card, field: Field) => (card as Partial<Record<Field, string>>)[field] ?? '';

export function clampField(field: Field, value: string): string {
  return Array.from(value.trim()).slice(0, LIMITS[field]).join('');
}

export function encodeCard(card: Card): string {
  const data: Record<string, string> = {};
  for (const field of FIELDS[card.kind]) {
    const value = clampField(field, fieldOf(card, field));
    if (value) data[SHORT[field]] = value;
  }
  return `${VERSION}${KIND_CODE[card.kind]}.${toBase64Url(JSON.stringify(data))}`;
}

export function decodeCard(hash: string): Card | null {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  const match = /^1([bdn])\.([A-Za-z0-9_-]+)$/.exec(raw);
  if (!match) return null;
  const kind = (Object.keys(KIND_CODE) as CardKind[]).find((k) => KIND_CODE[k] === match[1])!;

  let data: unknown;
  try {
    data = JSON.parse(fromBase64Url(match[2]));
  } catch {
    return null;
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return null;

  const card: Record<string, string> = { kind };
  for (const field of FIELDS[kind]) {
    const value = (data as Record<string, unknown>)[SHORT[field]];
    card[field] = typeof value === 'string' ? clampField(field, value) : '';
  }
  return card as unknown as Card;
}

export function seedOf(card: Card): string {
  return FIELDS[card.kind].map((field) => fieldOf(card, field)).join('\u0000');
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(encoded: string): string {
  const binary = atob(encoded.replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

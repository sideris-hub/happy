export const KINDS = ['birthday', 'newyear', 'love'] as const;
export type CardKind = (typeof KINDS)[number];

export interface Card {
  kind: CardKind;
  to: string;
  message: string;
  from: string;
}

export type Field = Exclude<keyof Card, 'kind'>;

export const LIMITS: Record<Field, number> = { to: 30, message: 280, from: 30 };
export const MAX_LINES = 13;

// link format: #<version><kind>.<base64url JSON>; the hash never reaches a server
const VERSION = '1';
const KIND_CODE: Record<CardKind, string> = { birthday: 'b', newyear: 'n', love: 'l' };
const SHORT: Record<Field, string> = { to: 't', message: 'm', from: 'f' };
const FIELDS = Object.keys(SHORT) as Field[];

export const limit = (field: Field, value: string) => Array.from(value).slice(0, LIMITS[field]).join('');

function clean(field: Field, value: string): string {
  let text = value.replace(/\r\n?/g, '\n').trim();
  const lines = text.split('\n');
  if (lines.length > MAX_LINES) text = [...lines.slice(0, MAX_LINES - 1), lines.slice(MAX_LINES - 1).join(' ')].join('\n');
  return limit(field, text);
}

export function encodeCard(card: Card): string {
  const data: Record<string, string> = {};
  for (const field of FIELDS) {
    const value = clean(field, card[field]);
    if (value) data[SHORT[field]] = value;
  }
  return `${VERSION}${KIND_CODE[card.kind]}.${toBase64Url(JSON.stringify(data))}`;
}

export function decodeCard(hash: string): Card | null {
  const match = /^#?1([a-z])\.([A-Za-z0-9_-]+)$/.exec(hash);
  const kind = KINDS.find((k) => KIND_CODE[k] === match?.[1]);
  if (!match || !kind) return null;

  let data: unknown;
  try {
    data = JSON.parse(fromBase64Url(match[2]));
  } catch {
    return null;
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return null;

  const card: Card = { kind, to: '', message: '', from: '' };
  for (const field of FIELDS) {
    const value = (data as Record<string, unknown>)[SHORT[field]];
    if (typeof value === 'string') card[field] = clean(field, value);
  }
  return card;
}

function toBase64Url(text: string): string {
  let binary = '';
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(encoded: string): string {
  const binary = atob(encoded.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
}

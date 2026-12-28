import type { CardKind } from './cardLink.ts';

export interface CardPayload {
  kind: Exclude<CardKind, 'date'>;
  to: string;
  message: string;
  from: string;
}

export async function createCard(payload: CardPayload): Promise<{ id: string; expiresAt: number }> {
  const response = await fetch('/api/cards', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Could not create the card');
  return data;
}

export async function getCard(id: string): Promise<{ card: CardPayload; expiresAt: number } | null> {
  const response = await fetch(`/api/cards/${encodeURIComponent(id)}`, { cache: 'no-store' });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error('The card could not be opened');
  return response.json();
}

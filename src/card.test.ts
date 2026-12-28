import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decodeCard, encodeCard, LIMITS, MAX_LINES, type Card } from './card.ts';

const birthday: Card = { kind: 'birthday', to: 'Аня', message: 'с днём рождения 🌸\nобнимаю', from: 'Софа' };

test('round-trips every card kind, including Cyrillic, emoji and line breaks', () => {
  for (const card of [birthday, { ...birthday, kind: 'newyear' }, { ...birthday, kind: 'love' }] satisfies Card[]) {
    assert.deepEqual(decodeCard('#' + encodeCard(card)), card);
  }
});

test('the link does not show the text in plain sight', () => {
  const hash = encodeCard(birthday);
  assert.match(hash, /^1b\.[A-Za-z0-9_-]+$/);
  assert.ok(!hash.includes('Софа') && !hash.includes(encodeURIComponent('Софа')));
});

test('decoding trims fields to their limits', () => {
  const long = encodeCard({ ...birthday, message: 'x'.repeat(LIMITS.message) });
  const tampered = '1b.' + Buffer.from(JSON.stringify({ t: 'a'.repeat(500), m: 'b'.repeat(5000), f: 42 })).toString('base64url');
  const card = decodeCard(tampered);
  assert.ok(card);
  assert.equal(card.to.length, LIMITS.to);
  assert.equal(card.message.length, LIMITS.message);
  assert.equal(card.from, '');
  assert.equal(decodeCard(long)?.kind, 'birthday');
});

test('a message keeps at most MAX_LINES lines, the rest joins the last one', () => {
  const card = decodeCard(encodeCard({ ...birthday, message: 'ок\n'.repeat(90) + 'end' }));
  assert.ok(card);
  const lines = card.message.split('\n');
  assert.equal(lines.length, MAX_LINES);
  assert.ok(lines.at(-1)!.endsWith('end'));
});

test('limits count characters, not UTF-16 units, so emoji are never split', () => {
  const card = decodeCard(encodeCard({ ...birthday, to: '🌸'.repeat(40) }));
  assert.equal(card?.to, '🌸'.repeat(LIMITS.to));
});

test('malformed links return null instead of throwing', () => {
  for (const hash of ['', '#', '#hello', '#1x.abc', '#1d.e30', '#1b.', '#1b.!!!', '#1b.' + Buffer.from('not json').toString('base64url'), '#1b.' + Buffer.from('[1,2]').toString('base64url'), '#1b.' + Buffer.from([0xff, 0xfe]).toString('base64url')]) {
    assert.equal(decodeCard(hash), null, hash);
  }
});

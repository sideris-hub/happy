import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decodeCard, encodeCard, LIMITS, MAX_LINES, seedOf, type Card } from './cardLink.ts';
import { createRandom } from './seed.ts';

const birthday: Card = { kind: 'birthday', to: 'Аня', message: 'с днём рождения 🌸\nобнимаю', from: 'Софа' };
const date: Card = { kind: 'date', to: 'Max', question: 'dinner with me on friday?', when: 'fri 8pm', where: '', from: 'S' };

test('round-trips every card kind, including Cyrillic, emoji and line breaks', () => {
  for (const card of [birthday, date, { ...birthday, kind: 'newyear' } as Card]) {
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
  assert.ok(card && card.kind === 'birthday');
  assert.equal(card.to.length, LIMITS.to);
  assert.equal(card.message.length, LIMITS.message);
  assert.equal(card.from, '');
  assert.equal(decodeCard(long)?.kind, 'birthday');
});

test('a message keeps at most MAX_LINES lines, the rest joins the last one', () => {
  const card = decodeCard(encodeCard({ ...birthday, message: 'ок\n'.repeat(90) + 'end' }));
  assert.ok(card && card.kind === 'birthday');
  const lines = card.message.split('\n');
  assert.equal(lines.length, MAX_LINES);
  assert.ok(lines.at(-1)!.endsWith('end'));
});

test('limits count characters, not UTF-16 units, so emoji are never split', () => {
  const card = decodeCard(encodeCard({ ...birthday, to: '🌸'.repeat(40) }));
  assert.equal(card?.to, '🌸'.repeat(LIMITS.to));
});

test('malformed links return null instead of throwing', () => {
  for (const hash of ['', '#', '#hello', '#1x.abc', '#1b.', '#1b.!!!', '#1b.' + Buffer.from('not json').toString('base64url'), '#1b.' + Buffer.from('[1,2]').toString('base64url'), '#1b.' + Buffer.from([0xff, 0xfe]).toString('base64url')]) {
    assert.equal(decodeCard(hash), null, hash);
  }
});

test('the same card always gives the same random sequence, another card a different one', () => {
  const draw = (card: Card) => {
    const random = createRandom(seedOf(card));
    return Array.from({ length: 5 }, () => random.next());
  };
  assert.deepEqual(draw(birthday), draw({ ...birthday }));
  assert.notDeepEqual(draw(birthday), draw({ ...birthday, to: 'Оля' }));
  for (const value of draw(date)) assert.ok(value >= 0 && value < 1);
});

test('random int stays inside its bounds', () => {
  const random = createRandom('bounds');
  for (let i = 0; i < 1000; i++) {
    const n = random.int(5, 9);
    assert.ok(Number.isInteger(n) && n >= 5 && n <= 9);
  }
});

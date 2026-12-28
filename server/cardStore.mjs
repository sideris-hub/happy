import { randomBytes } from 'node:crypto';
import { mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const STORE = process.env.HAPPY_DATA_DIR || path.join(ROOT, '.data', 'cards');
const TTL = 24 * 60 * 60 * 1000;
const LIMITS = { to: 30, message: 280, from: 30 };
const KINDS = new Set(['birthday', 'love', 'newyear', 'thanks', 'justbecause']);
const ID = /^[A-Za-z0-9_-]{32}$/;

function json(res, status, value) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(value));
}

function boundedText(value, limit) {
  if (typeof value !== 'string') return null;
  return Array.from(value.replace(/\r\n?/g, '\n').trim()).slice(0, limit).join('');
}

async function body(req) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 12_000) throw Object.assign(new Error('Request too large'), { status: 413 });
  }
  try { return JSON.parse(raw); }
  catch { throw Object.assign(new Error('Invalid JSON'), { status: 400 }); }
}

export async function createCard(input) {
  const card = {
    kind: input.kind,
    to: boundedText(input.to, LIMITS.to),
    message: boundedText(input.message, LIMITS.message),
    from: boundedText(input.from, LIMITS.from),
  };
  if (!KINDS.has(card.kind) || card.to === null || !card.to || card.message === null || !card.message || card.from === null) {
    throw Object.assign(new Error('Check the card fields'), { status: 400 });
  }
  const id = randomBytes(24).toString('base64url');
  const expiresAt = Date.now() + TTL;
  await mkdir(STORE, { recursive: true, mode: 0o700 });
  await writeFile(path.join(STORE, `${id}.json`), JSON.stringify({ card, expiresAt }), { flag: 'wx', mode: 0o600 });
  return { id, expiresAt };
}

export async function readCard(id) {
  if (!ID.test(id)) return null;
  const file = path.join(STORE, `${id}.json`);
  try {
    const item = JSON.parse(await readFile(file, 'utf8'));
    if (!item || item.expiresAt <= Date.now()) {
      await unlink(file).catch(() => {});
      return null;
    }
    return item;
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

export async function purgeExpired() {
  let names;
  try { names = await readdir(STORE); }
  catch (error) { if (error.code === 'ENOENT') return; throw error; }
  await Promise.all(names.filter((name) => ID.test(name.slice(0, -5)) && name.endsWith('.json')).map(async (name) => {
    const file = path.join(STORE, name);
    try {
      const item = JSON.parse(await readFile(file, 'utf8'));
      if (!Number.isFinite(item?.expiresAt) || item.expiresAt <= Date.now()) await unlink(file);
    } catch { await unlink(file).catch(() => {}); }
  }));
}

export async function handleCardApi(req, res) {
  const pathname = new URL(req.url || '/', 'http://local').pathname;
  if (pathname === '/api/cards' && req.method === 'POST') {
    try {
      const input = await body(req);
      const result = await createCard(input && typeof input === 'object' ? input : {});
      json(res, 201, result);
    } catch (error) { json(res, error.status || 500, { error: error.status ? error.message : 'Could not create card' }); }
    return true;
  }
  const match = /^\/api\/cards\/([A-Za-z0-9_-]+)$/.exec(pathname);
  if (match && req.method === 'GET') {
    try {
      const item = await readCard(match[1]);
      json(res, item ? 200 : 404, item || { error: 'Card expired or not found' });
    } catch { json(res, 500, { error: 'Could not read card' }); }
    return true;
  }
  return false;
}

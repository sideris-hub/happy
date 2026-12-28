import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleCardApi, purgeExpired } from './server/cardStore.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(ROOT, 'dist');
const TYPES = { '.css': 'text/css; charset=utf-8', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.ico': 'image/x-icon' };

createServer(async (req, res) => {
  if (await handleCardApi(req, res)) return;
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return; }
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url || '/', 'http://local').pathname); }
  catch { res.writeHead(400).end(); return; }
  const route = pathname === '/' || /^\/c\/[A-Za-z0-9_-]{32}\/?$/.test(pathname);
  const file = path.resolve(DIST, route ? 'index.html' : `.${pathname}`);
  if (!file.startsWith(DIST + path.sep)) { res.writeHead(403).end(); return; }
  try {
    if (!(await stat(file)).isFile()) throw new Error('Not a file');
    const bytes = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': file.endsWith('index.html') ? 'no-cache' : 'public, max-age=3600', ...(pathname.startsWith('/c/') ? { 'x-robots-tag': 'noindex, nofollow' } : {}) });
    if (req.method === 'HEAD') res.end(); else res.end(bytes);
  } catch { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Not found'); }
}).listen(Number(process.env.PORT || 4173), '0.0.0.0', () => console.log(`HAPPY server listening on ${process.env.PORT || 4173}`));

await purgeExpired();
const cleanup = setInterval(() => { void purgeExpired(); }, 60_000);
cleanup.unref();

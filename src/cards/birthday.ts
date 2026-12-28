/* card 1: birthday. five kinds of flower, every one drawn from a formula:
   rosette  r = cos(k theta)            (rose curve)
   rose     r = a * theta^b             (spiral) inside scalloped rings
   peony    r = R (1 - d + d |cos(n theta / 2)|)   (layered scallops)
   daisy    petal width w(s) = W sin(pi s^a)^q     (sine-profile petals)
   tulip    the same sine-profile petal, three of them
   leaves sit on the stems at the golden angle (137.5 degrees); stems are bezier curves. */
import type { gsap as Gsap } from 'gsap';
import { clamp, dot, lerp, n1, palette as P, path, poly, rng, type El, type Mode, type Mounted, type Pt, type Rng, type Scene } from './core.ts';

const TAU = Math.PI * 2, GOLD = (137.508 * Math.PI) / 180;
type FlowerType = 'rosette' | 'rose' | 'peony' | 'daisy' | 'tulip';

const cfg = {
  stems: [5, 9], headR: [22, 36], centerR: [18, 28], leaves: [6, 12], leafLen: 34, lean: 26, accentCount: [2, 4],
  types: ['rosette', 'rose', 'peony', 'daisy', 'tulip'] as FlowerType[],
  sets: [[P.apricot, P.rose], [P.gold, P.apricot], [P.ember, P.rose], [P.lilac, P.rose], [P.rose, P.gold]],
  leafColors: [P.leaf, P.mint, P.sage],
  leafKinds: { almond: { pp: 0.26, len: 1 }, lance: { pp: 0.12, len: 1.5 }, round: { pp: 0.42, len: 0.62 } },
  color: { line: P.line, fillSoft: 0.07, fillAccent: 0.3, leafFill: 0.14 },
  zones: {
    phone:   { W: 390,  H: 844, x: 56,  y: 150, w: 278, h: 540, cap: { x: 28,  y: 776, w: 264, h: 52 } },
    desktop: { W: 1440, H: 900, x: 525, y: 120, w: 390, h: 640, cap: { x: 520, y: 832, w: 400, h: 52 } },
    share:   { W: 1200, H: 630, x: 340, y: 90,  w: 520, h: 380, cap: { x: 340, y: 566, w: 520, h: 52 } },
  },
  scale: { phone: 1, desktop: 1.3, share: 1.1 },
  t: { stemStart: [0, 0.9], stemDur: [1.3, 1.6], petalGap: 0.07, petalDur: 0.55 },
  sway: { deg: 1.6, dur: [3.2, 5.0] },
};

export const timing = { headline: 4.4, name: 4.7, msg: 4.9, from: 5.4 };

export interface Plant { s: number; hr: number; hx: number; hy: number; rx: number; ry: number; lean: number; type: FlowerType; acc: boolean; col: string; ox: number; oy: number; k: number }
export interface BirthdayMeta { stems: number; k: number; plants: Plant[] }

const bez = (p: Pt[], t: number): Pt => { const u = 1 - t; return [u*u*u*p[0][0] + 3*u*u*t*p[1][0] + 3*u*t*t*p[2][0] + t*t*t*p[3][0], u*u*u*p[0][1] + 3*u*u*t*p[1][1] + 3*u*t*t*p[2][1] + t*t*t*p[3][1]]; };
const dbez = (p: Pt[], t: number): Pt => { const u = 1 - t; return [3*u*u*(p[1][0]-p[0][0]) + 6*u*t*(p[2][0]-p[1][0]) + 3*t*t*(p[3][0]-p[2][0]), 3*u*u*(p[1][1]-p[0][1]) + 6*u*t*(p[2][1]-p[1][1]) + 3*t*t*(p[3][1]-p[2][1])]; };

// local (x right, y down) placed at (ox,oy), turned clockwise by ang
const place = (ox: number, oy: number, ang: number) => { const c = Math.cos(ang), s = Math.sin(ang); return (x: number, y: number): Pt => [ox + x * c - y * s, oy + x * s + y * c]; };
// petal: base at (0,0), tip at (0,-len), width W sin(pi s^a)^q
function petal(len: number, wid: number, q: number, a: number): Pt[] {
  const N = 14, r: Pt[] = [], l: Pt[] = [];
  for (let i = 0; i <= N; i++) { const s = i / N, w = wid * Math.pow(Math.sin(Math.PI * Math.pow(s, a)), q); r.push([w, -len * s]); l.push([-w, -len * s]); }
  return r.concat(l.reverse());
}
function scallop(cx: number, cy: number, R: number, n: number, depth: number, rot: number): Pt[] {
  const pts: Pt[] = [], N = 72;
  for (let q = 0; q < N; q++) { const th = (TAU * q) / N, r = R * ((1 - depth) + depth * Math.abs(Math.cos((n * (th - rot)) / 2))); pts.push([cx + r * Math.cos(th), cy + r * Math.sin(th)]); }
  return pts;
}

interface HeadArgs { G: Record<string, El[]>; i: number; hx: number; hy: number; hr: number; col: string; acc: boolean; tH: number; fa: number; R: Rng; rot: number; tilt: number; bx: number; by: number }

// draws one flower head into G.flowers; returns k for a rosette
function head(type: FlowerType, a: HeadArgs): number {
  const { G, i, hx, hy, hr, col, acc, tH, fa, R, rot, tilt, bx, by } = a, c = cfg.color, tt = cfg.t, line = c.line;
  const add = (pts: Pt[], closed: boolean, st: Record<string, string | number>, o: Partial<El>) => G.flowers.push(path(poly(pts, closed), st, { sub: i, ...o }));
  if (type === 'rosette') {
    const k = R.p([3, 4, 5, 6, 7]), N = k % 2 ? k : 2 * k;
    for (let j = 0; j < N; j++) {
      const phi = rot + (k % 2 ? (j * TAU) / k : (j * Math.PI) / k), Rr = hr * R.r(0.92, 1.05), pts: Pt[] = [];
      for (let q = 0; q <= 14; q++) { const th = phi - Math.PI / (2 * k) + (Math.PI / k) * (q / 14), r = Rr * Math.cos(k * (th - phi)); pts.push([hx + r * Math.cos(th), hy + r * Math.sin(th)]); }
      const pt = tH + j * tt.petalGap;
      add(pts, true, { stroke: col, 'stroke-width': 1.1, fill: col }, { draw: [pt, tt.petalDur], fill: [pt + 0.25, 0.9, fa] });
    }
    const ring: Pt[] = [], span = k % 2 ? Math.PI : TAU;
    for (let q = 0; q <= 60; q++) { const th = (span * q) / 60, r = 0.42 * hr * Math.cos(k * th); ring.push([hx + r * Math.cos(th + rot), hy + r * Math.sin(th + rot)]); }
    add(ring, false, { stroke: col, 'stroke-width': 0.9, 'stroke-opacity': 0.6 }, { draw: [tH + N * tt.petalGap - 0.2, 0.8] });
    G.flowers.push(dot(hx, hy, 1.8, { fill: col }, { fade: [tH + N * tt.petalGap, 0.5, 0.9], sub: i }));
    return k;
  }
  if (type === 'rose') {
    add(scallop(hx, hy, hr * R.r(0.95, 1.05), 5, 0.2, rot), true, { stroke: col, 'stroke-width': 1.1, fill: col }, { draw: [tH, 0.9], fill: [tH + 0.3, 0.9, fa] });
    add(scallop(hx, hy, hr * 0.64, 4, 0.28, rot + 0.7), true, { stroke: col, 'stroke-width': 1, fill: col }, { draw: [tH + 0.45, 0.8], fill: [tH + 0.7, 0.8, fa] });
    const sp: Pt[] = [], thMax = R.r(3.4, 4.4) * Math.PI;
    for (let q = 0; q <= 64; q++) { const f = q / 64, th = thMax * f, r = hr * (0.04 + 0.44 * Math.pow(f, 0.8)); sp.push([hx + r * Math.cos(th + rot), hy + r * Math.sin(th + rot)]); }
    add(sp, false, { stroke: col, 'stroke-width': 0.95, 'stroke-opacity': 0.85 }, { draw: [tH + 0.8, 1.0] });
    return 0;
  }
  if (type === 'peony') {
    ([[1.0, 6], [0.74, 7], [0.5, 8], [0.28, 5]] as const).forEach((L, l) => {
      add(scallop(hx, hy, hr * 1.05 * L[0] * R.r(0.95, 1.05), L[1], 0.34, R.r(0, TAU)), true, { stroke: col, 'stroke-width': 1, fill: col }, { draw: [tH + l * 0.3, 0.7], fill: [tH + l * 0.3 + 0.3, 0.8, fa] });
    });
    G.flowers.push(dot(hx, hy, 1.6, { fill: col }, { fade: [tH + 1.3, 0.5, 0.9], sub: i }));
    return 0;
  }
  if (type === 'daisy') {
    const n = R.i(11, 16), r0 = hr * 0.2, q = R.r(0.7, 1.0), pc = acc ? col : line;
    for (let j = 0; j < n; j++) {
      const ang = rot + (j * TAU) / n, T = place(hx + r0 * Math.sin(ang), hy - r0 * Math.cos(ang), ang);
      const pt = tH + j * 0.06;
      add(petal(hr * 0.82, hr * R.r(0.13, 0.17), q, 0.8).map((v) => T(v[0], v[1])), true, { stroke: pc, 'stroke-width': 1, fill: pc }, { draw: [pt, 0.5], fill: [pt + 0.2, 0.7, acc ? fa : 0.06] });
    }
    G.flowers.push(dot(hx, hy, hr * 0.17, { fill: P.gold, stroke: P.gold, 'stroke-width': 0.8 }, { fade: [tH + n * 0.06, 0.6, 0.55], sub: i }));
    return 0;
  }
  // tulip
  const len = 1.8 * hr, q = R.r(0.75, 1.0), spread = R.r(0.34, 0.5);
  [[-spread, 0.92, 0.46], [spread, 0.92, 0.46], [0, 1, 0.5]].forEach((s, l) => {
    const T = place(bx, by, tilt + s[0]);
    add(petal(len * s[1], hr * s[2], q, 0.75).map((v) => T(v[0], v[1])), true, { stroke: col, 'stroke-width': 1.1, fill: col }, { draw: [tH + l * 0.35, 0.8], fill: [tH + l * 0.35 + 0.3, 0.8, fa] });
  });
  return 0;
}

export function build(seed: string, mode: Mode): Scene<BirthdayMeta> {
  const z = cfg.zones[mode], W = z.W, Ht = z.H, sc = cfg.scale[mode], cap = z.cap;
  const zb = z.y + z.h, c = cfg.color, R = rng('bd:' + seed); // R: layout only (positions, roots, leaf angles)
  const inside = (x: number, y: number) => (x > z.x - 4 && x < z.x + z.w + 4 && y > z.y - 8 && y < zb + 8) || (x > cap.x - 8 && x < cap.x + cap.w + 8 && y > cap.y - 4);

  // garden profile, drawn from its own stream so every layout (phone, desktop, share) grows the same garden
  const pr = rng('bdp:' + seed);
  const set = pr.p(cfg.sets), leafCol = pr.p(cfg.leafColors), lk = cfg.leafKinds[pr.p(['almond', 'lance', 'round'] as const)];
  const others = cfg.types.filter((t) => t !== 'rosette'), mix: FlowerType[] = [];
  while (mix.length < 2) { const t = pr.p(others); if (!mix.includes(t)) mix.push(t); }
  const n = pr.i(cfg.stems[0], cfg.stems[1]), nC = n >= 8 ? 2 : 1, nS = n - nC;
  const nL = clamp(Math.round(nS * pr.r(0.3, 0.7)), 1, nS - 1), nR = nS - nL;
  const leanAmp = cfg.lean * pr.r(0.6, 1.4), sizeMul = pr.r(0.9, 1.08), hiL = pr.r(0.45, 0.72), hiR = pr.r(0.45, 0.72);
  const ids: { s: number; j: number; cnt: number; hrb: number; pick: number; acc: number; col: number }[] = [];
  for (let j = 0; j < nL; j++) ids.push({ s: -1, j, cnt: nL, hrb: 0, pick: 0, acc: 0, col: 0 });
  for (let j = 0; j < nR; j++) ids.push({ s: 1, j, cnt: nR, hrb: 0, pick: 0, acc: 0, col: 0 });
  for (let j = 0; j < nC; j++) ids.push({ s: 0, j, cnt: nC, hrb: 0, pick: 0, acc: 0, col: 0 });
  ids.forEach((d) => { d.hrb = d.s ? pr.r(cfg.headR[0], cfg.headR[1]) : pr.r(cfg.centerR[0], cfg.centerR[1]); d.pick = pr.f(); d.acc = pr.f(); d.col = pr.f(); });
  let big = 0; ids.forEach((d, i) => { if (d.hrb > ids[big].hrb) big = i; });
  const nA = Math.min(n, pr.i(cfg.accentCount[0], cfg.accentCount[1])), order = ids.map((d, i) => [d.acc, i]).sort((a, b) => a[0] - b[0]), accIdx = new Set(order.slice(0, nA).map((x) => x[1]));

  const plants: Plant[] = [];
  function fixRoot(s: number, rx: number) {
    if (s < 0) return Math.min(rx, cap.x - 10);
    rx = Math.max(rx, cap.x + cap.w + 10);
    return mode !== 'share' && rx > W - 112 ? W - 6 + R.r(0, 6) : rx;
  }
  const maxC = (cap.y - zb - 20) / 2;
  ids.forEach((d, i) => {
    let pl: Omit<Plant, 'type' | 'acc' | 'col' | 'ox' | 'oy' | 'k'>;
    if (d.s) {
      const s = d.s, edge = s < 0 ? z.x : z.x + z.w, marginW = s < 0 ? z.x : W - edge, fr = d.cnt > 1 ? d.j / (d.cnt - 1) : 0, hr = d.hrb * sc * sizeMul;
      const out = Math.max(0, marginW - hr * 2 - 14) * fr * R.r(0.6, 1);
      let hx = s < 0 ? z.x - hr - 6 - out : edge + hr + 6 + out;
      hx = clamp(hx, hr * 0.55, W - hr * 0.55);
      const hy = lerp(z.y + hr + 16, z.y + z.h * (s < 0 ? hiL : hiR), Math.pow(fr, 0.9)) + R.r(-14, 14);
      const rx = fixRoot(s, clamp(hx - s * R.r(-10, 90 * sc), -6, W + 6));
      pl = { s, hr, hx, hy, rx, ry: Ht + 6, lean: R.r(-1, 1) * leanAmp * sc };
    } else {
      const hr = Math.min(d.hrb * sc * sizeMul, maxC), slot = d.cnt > 1 ? (d.j ? 0.74 : 0.26) : R.r(0.35, 0.65);
      const hx = z.x + z.w * slot, lo = zb + hr + 10, hi = cap.y - 20 - hr, hy = hi > lo ? R.r(lo, hi) : lo;
      pl = { s: 0, hr, hx, hy, rx: hx + R.r(-50, 50), ry: cap.y - 5, lean: R.r(-1, 1) * leanAmp * sc };
    }
    const acc = accIdx.has(i);
    plants.push({
      ...pl, acc, ox: 0, oy: 0, k: 0,
      type: i === big ? 'rosette' : [...mix, 'rosette' as const][Math.floor(d.pick * (mix.length + 1))],
      col: acc ? set[Math.floor(d.col * set.length)] : c.line,
    });
  });

  // heads must not lie on each other: push overlapping pairs apart a little, inside each plant's own bounds
  const bounds = (pl: Plant) => {
    if (pl.s < 0) return [pl.hr * 0.55, z.x - pl.hr - 4, z.y + pl.hr + 4, Ht - pl.hr - 90];
    if (pl.s > 0) return [z.x + z.w + pl.hr + 4, W - pl.hr * 0.55, z.y + pl.hr + 4, Ht - pl.hr - 90];
    return [z.x + pl.hr * 0.5, z.x + z.w - pl.hr * 0.5, zb + pl.hr + 10, cap.y - 20 - pl.hr];
  };
  for (let it = 0; it < 14; it++) {
    let moved = false;
    for (let i = 0; i < plants.length; i++) for (let j = i + 1; j < plants.length; j++) {
      const A = plants[i], B = plants[j], need = (A.hr + B.hr) * 1.4 + 12;
      let dx = B.hx - A.hx, dy = B.hy - A.hy, dist = Math.hypot(dx, dy);
      if (dist >= need) continue;
      if (dist < 0.01) { dx = 1; dy = 0.2; dist = 1.02; }
      const k = (need - dist) / 2 / dist; moved = true;
      ([[A, -1], [B, 1]] as const).forEach(([q, sg]) => {
        const bd = bounds(q); if (bd[1] < bd[0] || bd[3] < bd[2]) return;
        q.hx = clamp(q.hx + sg * dx * k, bd[0], bd[1]); q.hy = clamp(q.hy + sg * dy * k, bd[2], bd[3]);
      });
    }
    if (!moved) break;
  }

  // a stem must not run through the head of a plant below it: slide its root sideways until it clears that head
  plants.forEach((A) => {
    if (!A.s) return;
    plants.forEach((B) => {
      if (B === A || B.s !== A.s || B.hy <= A.hy + 8) return;
      const frac = (B.hy - A.hy) / (A.ry - A.hy), xs = A.hx + (A.rx - A.hx) * frac, clr = B.hr * 1.25 + 6;
      if (Math.abs(xs - B.hx) >= clr) return;
      const opts = [B.hx - clr, B.hx + clr].map((t) => clamp(fixRoot(A.s, A.hx + (t - A.hx) / frac), -6, W + 6));
      const ok = opts.map((r) => Math.abs(A.hx + (r - A.hx) * frac - B.hx) >= clr * 0.92);
      const pick = [0, 1].filter((i) => ok[i]).sort((i, j) => Math.abs(opts[i] - A.rx) - Math.abs(opts[j] - A.rx))[0];
      if (pick !== undefined) A.rx = opts[pick];
    });
  });

  const G: Record<string, El[]> = { stems: [], leaves: [], flowers: [] };
  plants.forEach((pl, i) => {
    const tulip = pl.type === 'tulip';
    const P0: Pt = [pl.rx, pl.ry], P3: Pt = [pl.hx, tulip ? pl.hy + 0.9 * pl.hr : pl.hy];
    let P1: Pt = [pl.rx + pl.lean, pl.ry - (pl.ry - P3[1]) * 0.35], P2: Pt = [pl.hx + pl.lean * 0.5, P3[1] + (pl.ry - P3[1]) * 0.4];
    for (let it = 0; it < 8; it++) {
      let bad = false;
      for (let t = 0; t <= 1; t += 0.04) { const q = bez([P0, P1, P2, P3], t); if (inside(q[0], q[1]) && !(pl.s === 0 && t > 0.9)) { bad = true; break; } }
      if (!bad) break;
      P1 = [lerp(P1[0], pl.hx, 0.4), P1[1]]; P2 = [lerp(P2[0], pl.hx, 0.4), P2[1]];
      if (it > 4 && pl.s !== 0) P0[0] = lerp(P0[0], pl.hx, 0.4);
    }
    const B = [P0, P1, P2, P3], t0 = R.r(cfg.t.stemStart[0], cfg.t.stemStart[1]), dur = R.r(cfg.t.stemDur[0], cfg.t.stemDur[1]);
    pl.ox = P0[0]; pl.oy = pl.ry;
    G.stems.push(path(poly(Array.from({ length: 29 }, (_, k) => bez(B, k / 28))), { stroke: c.line, 'stroke-width': 1.3, 'stroke-opacity': 0.9 }, { draw: [t0, dur], sub: i }));

    // leaves on the golden angle
    const m = Math.max(3, Math.round(R.i(cfg.leaves[0], cfg.leaves[1]) * Math.min(1, Math.abs(pl.ry - P3[1]) / 300 + 0.45)));
    for (let k = 0; k < m; k++) {
      const s = lerp(0.2, 0.92, (k + 0.5) / m), p = bez(B, s), tg = dbez(B, s), a0 = Math.atan2(tg[1], tg[0]);
      const side = Math.cos(k * GOLD) >= 0 ? 1 : -1, mod = 0.55 + 0.45 * Math.abs(Math.sin(k * GOLD));
      let L = cfg.leafLen * lk.len * (1.05 - 0.55 * s) * mod * sc; const dir = a0 + side * R.r(0.6, 1.15);
      let tip: Pt = p, ok = false;
      for (let tr = 0; tr < 5 && !ok; tr++) { tip = [p[0] + L * Math.cos(dir), p[1] + L * Math.sin(dir)]; ok = !inside(tip[0], tip[1]) && !inside((p[0] + tip[0]) / 2, (p[1] + tip[1]) / 2); if (!ok) L *= 0.75; }
      if (!ok) continue;
      const mid = [(p[0] + tip[0]) / 2, (p[1] + tip[1]) / 2], pp = [-Math.sin(dir) * L * lk.pp, Math.cos(dir) * L * lk.pp];
      const d = 'M' + n1(p[0]) + ' ' + n1(p[1]) + 'Q' + n1(mid[0] + pp[0]) + ' ' + n1(mid[1] + pp[1]) + ' ' + n1(tip[0]) + ' ' + n1(tip[1]) + 'Q' + n1(mid[0] - pp[0]) + ' ' + n1(mid[1] - pp[1]) + ' ' + n1(p[0]) + ' ' + n1(p[1]);
      const lt = t0 + dur * s * 0.9 + 0.25;
      G.leaves.push(path(d, { stroke: leafCol, 'stroke-width': 1, fill: leafCol }, { draw: [lt, 0.9], fill: [lt + 0.4, 0.7, c.leafFill], sub: i }));
    }

    const tg1 = dbez(B, 1), RH = rng('bdh:' + seed + ':' + i);
    pl.k = head(pl.type, { G, i, hx: pl.hx, hy: pl.hy, hr: pl.hr, col: pl.col, acc: pl.acc, tH: t0 + dur + 0.1, fa: pl.acc ? c.fillAccent : c.fillSoft, R: RH, rot: RH.r(0, TAU), tilt: Math.atan2(tg1[0], -tg1[1]), bx: P3[0], by: P3[1] });
  });

  const k = plants[big].k;
  return {
    W, H: Ht, zone: z, groups: G, subs: {},
    cap: { ...cap, align: 'center', hl: P.apricot, lines: ['r = cos(<b>' + k + '</b>·θ)', 'leaf n turns by n·137.5°', 'numbers change with the text'] },
    meta: { stems: n, k, plants },
  };
}

// a layout is clean when no two heads overlap and no side head reaches into the text
export function isClean(scene: Scene<BirthdayMeta>): boolean {
  const z = scene.zone, ps = scene.meta.plants;
  for (const p of ps) {
    const r = p.hr * 0.9;
    if (p.s && p.hx + r > z.x && p.hx - r < z.x + z.w && p.hy + r > z.y && p.hy - r < z.y + z.h) return false;
  }
  for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
    if (Math.hypot(ps[i].hx - ps[j].hx, ps[i].hy - ps[j].hy) < (ps[i].hr + ps[j].hr) * 0.9) return false;
  }
  return true;
}

// ambient loop: each plant sways around its root; stems, leaves, flowers move together
export function loop(gsap: typeof Gsap, m: Mounted, scene: Scene<BirthdayMeta>) {
  const R = rng('sway');
  return scene.meta.plants.map((pl, i) => {
    const nodes = ['stems', 'leaves', 'flowers'].map((gn) => m.subs[gn][i]).filter(Boolean);
    return gsap.to(nodes, { rotation: (i % 2 ? 1 : -1) * cfg.sway.deg * R.r(0.6, 1), svgOrigin: pl.ox + ' ' + pl.oy, duration: R.r(cfg.sway.dur[0], cfg.sway.dur[1]), yoyo: true, repeat: -1, ease: 'sine.inOut' });
  });
}

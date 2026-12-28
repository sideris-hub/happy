/* card 3: new year. the math in it:
   fir        an L-system (A -> T[+B][-B]!A), a cone with drooping boughs
   garland    a catenary, y = a cosh(x / a), the curve of a hanging chain
   flakes     six-fold symmetry, koch-style branching, plates r = R (1 + c cos 6 phi); five kinds, every flake different */
import type { gsap as Gsap } from 'gsap';
import { clamp, dot, lerp, n1, palette as P, path, poly, rng, smooth, type Caption, type El, type Mode, type Mounted, type Pt, type Rng, type Scene } from './core.ts';

const TAU = Math.PI * 2, RAD = Math.PI / 180;
type FlakeType = 'dendrite' | 'stellar' | 'fern' | 'plate' | 'spike';
type Seg = [number, number, number, number];

const cfg = {
  zones: {
    phone:   { W: 390,  H: 844, x: 40,  y: 96,  w: 310, h: 480, tree: { x: 292,  y: 832, h: 252, maxW: 176 }, cap: { x: 18,  y: 732, w: 184, h: 52, align: 'left' as const },   garland: { n: 3, pin: 14, bulb: 34, gs: 1.0 } },
    desktop: { W: 1440, H: 900, x: 525, y: 130, w: 390, h: 520, tree: { x: 1130, y: 880, h: 470, maxW: 320 }, cap: { x: 520, y: 832, w: 400, h: 52, align: 'center' as const }, garland: { n: 6, pin: 22, bulb: 48, gs: 1.35 } },
    share:   { W: 1200, H: 630, x: 70,  y: 90,  w: 520, h: 420, tree: { x: 900,  y: 612, h: 400, maxW: 280 }, cap: { x: 70,  y: 566, w: 480, h: 52, align: 'left' as const },   garland: { n: 5, pin: 14, bulb: 44, gs: 1.1 } },
  },
  tree: {
    tiers: [10, 13], segs: [4, 5], seg: 0.62, segDecay: 0.84,
    lift: [74, 80], liftTop: [46, 58], droop: [8, 12], needle: [32, 42],
    twig: 0.3, sub: 0.17, trunkStep: 0.5, top: [0.1, 0.16], depth: [1, 2], lights: [16, 24],
  },
  garland: { aRel: [0.6, 1.0], colors: [P.red, P.gold, P.ice, P.mint, P.lilac, P.apricot] },
  flakes: { count: [8, 16], radius: { phone: [11, 24], desktop: [18, 40], share: [16, 36] }, types: ['dendrite', 'stellar', 'fern', 'plate', 'spike'] as FlakeType[], c: [0.08, 0.36] },
  color: { tree: '#d9e6ec', flake: P.ice, light: P.gold, wire: '#ebe6da' },
  width: [2, 1.2, 0.9, 0.7], opacity: [0.95, 0.9, 0.8, 0.7],
  t: { trunk: [0, 1.6] as [number, number], tier: 1.5, level: 0.35, flakeStart: [2.2, 1.4], armGap: 0.08, armDur: 0.8, lights: [3.6, 1.2], wire: 2.4, bulbs: 3.0 },
  snow: { speed: [10, 22], sway: [4, 12], pad: 40 },
};

export const timing = { headline: 4.4, name: 4.7, msg: 4.9, from: 5.4 };

export interface Flake { id: number; x: number; y: number; r: number; type: FlakeType; vy: number; amp: number; ph: number }
export interface NewYearMeta { flakes: Flake[]; treeSide: 'left' | 'right' }

// L-system. A = trunk tier, B = bough, N = needle twig. + / - bend a bough out, v droops it, k shortens it, ! moves up a tier.
function lsystem(R: Rng) {
  const tc = cfg.tree, tiers = R.i(tc.tiers[0], tc.tiers[1]), depth = R.i(tc.depth[0], tc.depth[1]), nSeg = R.i(tc.segs[0], tc.segs[1]);
  let bough = ''; for (let j = 0; j < nSeg; j++) bough += 'L[<N][>N]' + (j < nSeg - 1 ? 'vk' : '');
  const rules: Record<string, string> = { A: 'T[+B][-B]!A', B: bough, N: depth === 2 ? 'n[<q][>q]' : 'n' };
  let s = 'TA';
  for (let i = 0; i < tiers + 3; i++) { let o = ''; for (const ch of s) o += ch === 'A' && i >= tiers ? 'T' : rules[ch] || ch; s = o; }
  return { s, tiers };
}
interface TreeSeg { x0: number; y0: number; x1: number; y1: number; lvl: number; tier: number }
function turtle(R: Rng, ls: { s: string; tiers: number }) {
  const tc = cfg.tree, lift0 = R.r(tc.lift[0], tc.lift[1]), lift1 = R.r(tc.liftTop[0], tc.liftTop[1]), droop = R.r(tc.droop[0], tc.droop[1]) * RAD;
  const tw = R.r(tc.needle[0], tc.needle[1]) * RAD, top = R.r(tc.top[0], tc.top[1]), ds = (1 - top) / ls.tiers;
  const len: Record<string, number> = { L: tc.seg, n: tc.twig, q: tc.sub }, lvl: Record<string, number> = { T: 0, L: 1, n: 2, q: 3 };
  const segs: TreeSeg[] = [], stack: (typeof st)[] = [];
  let st = { x: 0, y: 0, a: 0, s: 1, f: 1, tier: 0 };
  for (const ch of ls.s) {
    if (ch === 'T' || len[ch]) {
      const step = ch === 'T' ? tc.trunkStep : len[ch] * st.s * st.f, nx = st.x + Math.sin(st.a) * step, ny = st.y - Math.cos(st.a) * step;
      segs.push({ x0: st.x, y0: st.y, x1: nx, y1: ny, lvl: lvl[ch], tier: st.tier }); st.x = nx; st.y = ny;
    } else if (ch === '+' || ch === '-') { const lf = lerp(lift0, lift1, st.tier / ls.tiers) * RAD; st.a += ch === '+' ? lf : -lf; }
    else if (ch === '<') st.a += tw; else if (ch === '>') st.a -= tw;
    else if (ch === 'v') st.a += Math.sin(st.a) >= 0 ? droop : -droop;
    else if (ch === 'k') st.f *= tc.segDecay;
    else if (ch === '!') { st.s = Math.max(top, st.s - ds); st.tier++; }
    else if (ch === '[') stack.push({ ...st }); else if (ch === ']') st = stack.pop()!;
  }
  return segs;
}

// ---- snowflakes: one arm along the up axis, six rotated copies; rings are r = rh (1 + c cos 6 phi)
const seg = (arr: Seg[], x: number, y: number, a: number, len: number): Pt => { const ex = x + Math.sin(a) * len, ey = y - Math.cos(a) * len; arr.push([x, y, ex, ey]); return [ex, ey]; };
function twig(arr: Seg[], x: number, y: number, a: number, len: number, depth: number, ang: number) {
  const e = seg(arr, x, y, a, len);
  if (depth > 0) { const bx = (x + e[0]) / 2, by = (y + e[1]) / 2; twig(arr, bx, by, a + ang, len * 0.45, depth - 1, ang); twig(arr, bx, by, a - ang, len * 0.45, depth - 1, ang); }
}
const pair = (arr: Seg[], pos: number, rad: number, len: number, ang: number, depth = 0) => { const y = -pos * rad; twig(arr, 0, y, ang, len, depth, ang); twig(arr, 0, y, -ang, len, depth, ang); };
function flakeGeom(R: Rng, rad: number, type: FlakeType, big: boolean, cOver: number | null) {
  const arm: Seg[] = [], rings: { rh: number; c: number }[] = [], A = (a: number, b: number) => R.r(a, b) * RAD;
  seg(arm, 0, 0, 0, rad);
  if (type === 'dendrite') {
    const nB = R.i(3, 5), ang = A(30, 44), sub = big ? 2 : 1;
    for (let i = 0; i < nB; i++) { const pos = 0.15 + 0.7 * (i + R.r(0.1, 0.9)) / nB; pair(arm, pos, rad, rad * R.r(0.2, 0.34) * (1.15 - 0.9 * pos), ang, sub); }
    if (R.c(0.5)) pair(arm, 1, rad, rad * 0.14, A(28, 36));
  } else if (type === 'stellar') {
    rings.push({ rh: rad * R.r(0.22, 0.34), c: R.r(0.1, 0.4) });
    pair(arm, 0.55, rad, rad * R.r(0.17, 0.24), A(32, 44)); pair(arm, 0.76, rad, rad * R.r(0.11, 0.16), A(32, 44), 1); pair(arm, 1, rad, rad * 0.16, A(26, 34));
  } else if (type === 'fern') {
    const nB = R.i(5, 7), ang = A(26, 36);
    for (let i = 0; i < nB; i++) { const pos = 0.18 + 0.72 * i / (nB - 1); pair(arm, pos, rad, rad * (0.07 + 0.26 * Math.pow(1 - pos, 0.8)), ang); }
  } else if (type === 'plate') {
    const rh = rad * R.r(0.5, 0.68); rings.push({ rh, c: cOver != null ? cOver : Math.round(R.r(cfg.flakes.c[0], cfg.flakes.c[1]) * 100) / 100 }); rings.push({ rh: rh * 0.5, c: R.r(0.2, 0.5) });
    pair(arm, 1, rad, rad * 0.2, A(34, 42)); pair(arm, 0.28, rad, rad * 0.12, A(50, 60));
  } else { // spike
    pair(arm, R.r(0.45, 0.6), rad, rad * 0.38, A(20, 28)); pair(arm, 0.22, rad, rad * 0.14, A(44, 52)); pair(arm, 1, rad, rad * 0.2, A(22, 26));
  }
  return { arm, rings };
}
const ringPts = (rh: number, c: number) => Array.from({ length: 73 }, (_, q): Pt => { const f = (TAU * q) / 72, r = rh * (1 + c * Math.cos(6 * f)); return [r * Math.sin(f), -r * Math.cos(f)]; });

function shuffle<T>(R: Rng, arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(R.f() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  return arr;
}

export function build(seed: string, mode: Mode): Scene<NewYearMeta> {
  const z = cfg.zones[mode], W = z.W, Ht = z.H, R = rng('ny:' + seed), c = cfg.color, sx = mode === 'desktop' ? 1.3 : 1;
  const G: Record<string, El[]> = { tree: [], lights: [], garland: [], flakes: [] }, subs: Scene['subs'] = { flakes: {} };

  // tree, on the right or the left (not in the share frame, where the text sits on the left)
  const flip = R.c(0.5) && mode !== 'share', tr = { ...z.tree, x: flip ? W - z.tree.x : z.tree.x };
  const ls = lsystem(R), segs = turtle(R, ls);
  let minY = 0, maxX = 0; segs.forEach((s) => { minY = Math.min(minY, s.y0, s.y1); maxX = Math.max(maxX, Math.abs(s.x0), Math.abs(s.x1)); });
  const k = Math.min(tr.h / -minY, tr.maxW / 2 / maxX), X = (x: number) => tr.x + x * k, Y = (y: number) => tr.y + y * k;
  const trunk = segs.filter((s) => s.lvl === 0).sort((a, b) => b.y0 - a.y0);
  G.tree.push(path(poly([[X(0), Y(0)] as Pt].concat(trunk.map((s): Pt => [X(s.x1), Y(s.y1)]))), { stroke: c.tree, 'stroke-width': cfg.width[0], 'stroke-opacity': cfg.opacity[0] }, { draw: cfg.t.trunk }));
  const groups: Record<string, { lvl: number; tier: number; d: string }> = {};
  segs.filter((s) => s.lvl > 0).forEach((s) => { const key = s.lvl + ':' + s.tier; (groups[key] = groups[key] || { lvl: s.lvl, tier: s.tier, d: '' }).d += 'M' + n1(X(s.x0)) + ' ' + n1(Y(s.y0)) + 'L' + n1(X(s.x1)) + ' ' + n1(Y(s.y1)); });
  Object.values(groups).forEach((q) => {
    const t0 = 0.9 + (q.tier / ls.tiers) * cfg.t.tier + (q.lvl - 1) * cfg.t.level;
    G.tree.push(path(q.d, { stroke: c.tree, 'stroke-width': cfg.width[q.lvl], 'stroke-opacity': cfg.opacity[q.lvl] }, { draw: [t0, 0.6] }));
  });
  const tips = segs.filter((s) => s.lvl >= 2), nLights = Math.min(tips.length, R.i(cfg.tree.lights[0], cfg.tree.lights[1])), used = new Set<number>();
  while (used.size < nLights) used.add(R.i(0, tips.length - 1));
  used.forEach((i) => G.lights.push(dot(X(tips[i].x1), Y(tips[i].y1), R.r(1.4, 2.2) * sx, { fill: c.light }, { fade: [cfg.t.lights[0] + R.r(0, cfg.t.lights[1]), 0.5, 1] })));
  const sxp = X(0), syp = Y(minY) - 1, sa = 6 * sx, sb = 1.5 * sx;
  const star: Pt[] = [[sxp, syp - sa], [sxp + sb, syp - sb], [sxp + sa, syp], [sxp + sb, syp + sb], [sxp, syp + sa], [sxp - sb, syp + sb], [sxp - sa, syp], [sxp - sb, syp - sb]];
  G.lights.push(path(poly(star, true), { fill: c.light, stroke: 'none' }, { fade: [cfg.t.lights[0] + 1.4, 0.6, 1] }));

  // garland: each swag is a catenary y = a cosh(x / a); a comes from the seed (a bigger a hangs tighter)
  const gz = z.garland, gw = W / gz.n, gs = gz.gs, aRel = Math.round(R.r(cfg.garland.aRel[0], cfg.garland.aRel[1]) * 100) / 100, a = aRel * gw;
  const sag = a * (Math.cosh(gw / (2 * a)) - 1), cols = shuffle(R, cfg.garland.colors.slice());
  let ci = R.i(0, cols.length - 1);
  const cat = (x: number, x0: number) => gz.pin + a * (Math.cosh(gw / (2 * a)) - Math.cosh((x - x0 - gw / 2) / a));
  for (let sw = 0; sw < gz.n; sw++) {
    const x0 = sw * gw, pts = Array.from({ length: 13 }, (_, q): Pt => { const x = x0 + (gw * q) / 12; return [x, cat(x, x0)]; });
    G.garland.push(path(smooth(pts), { stroke: c.wire, 'stroke-width': 1, 'stroke-opacity': 0.55 }, { draw: [cfg.t.wire + sw * 0.15, 0.9] }));
    const m = Math.max(2, Math.round(gw / gz.bulb));
    for (let j = 0; j < m; j++) {
      const bx = x0 + ((j + 0.5) / m) * gw, by = cat(bx, x0), col = cols[ci++ % cols.length], tb = cfg.t.bulbs + (sw * m + j) * 0.04;
      const d = 'M' + n1(bx - 1.9 * gs) + ' ' + n1(by) + 'h' + n1(3.8 * gs) + 'v' + n1(2.6 * gs) + 'h' + n1(-3.8 * gs) + 'Z M' + n1(bx - 1.9 * gs) + ' ' + n1(by + 2.6 * gs) +
        'C' + n1(bx - 5.2 * gs) + ' ' + n1(by + 6.2 * gs) + ' ' + n1(bx - 4.6 * gs) + ' ' + n1(by + 11.2 * gs) + ' ' + n1(bx) + ' ' + n1(by + 11.8 * gs) +
        'C' + n1(bx + 4.6 * gs) + ' ' + n1(by + 11.2 * gs) + ' ' + n1(bx + 5.2 * gs) + ' ' + n1(by + 6.2 * gs) + ' ' + n1(bx + 1.9 * gs) + ' ' + n1(by + 2.6 * gs) + 'Z';
      G.garland.push(dot(bx, by + 7 * gs, 9.5 * gs, { fill: col, stroke: 'none' }, { fade: [tb + 0.3, 0.9, 0.16], role: 'glow' }));
      G.garland.push(path(d, { stroke: col, 'stroke-width': 0.9, fill: col, 'stroke-opacity': 0.95 }, { draw: [tb, 0.6], fill: [tb + 0.2, 0.6, 0.34] }));
    }
    G.garland.push(dot(x0, gz.pin, 1.6, { fill: c.wire }, { fade: [cfg.t.wire + sw * 0.15, 0.5, 0.7] }));
  }
  G.garland.push(dot(W, gz.pin, 1.6, { fill: c.wire }, { fade: [cfg.t.wire + gz.n * 0.15, 0.5, 0.7] }));
  const gBottom = gz.pin + sag + 13 * gs;

  // caption box (tree on the left on a phone: caption goes to the right)
  const cap: Omit<Caption, 'hl' | 'lines'> = { ...z.cap };
  if (flip && mode === 'phone') { cap.x = W - cap.w - 18; cap.align = 'right'; }

  // snowflakes: positions first, then each flake gets its own kind and numbers
  const nF = R.i(cfg.flakes.count[0], cfg.flakes.count[1]), rr = cfg.flakes.radius[mode], placed: { x: number; y: number; r: number }[] = [];
  const rect = (x: number, y: number, r: number) => x > z.x - r - 12 && x < z.x + z.w + r + 12 && y > z.y - r - 12 && y < z.y + z.h + r + 12;
  const inCap = (x: number, y: number, r: number) => x > cap.x - r - 10 && x < cap.x + cap.w + r + 10 && y > cap.y - r - 10 && y < cap.y + cap.h + r + 10;
  const onTree = (x: number, y: number, r: number) => Math.abs(x - tr.x) < tr.maxW / 2 + r + 6 && y > tr.y - tr.h - r - 6;
  for (let i = 0; i < nF; i++) {
    let ok = false, x = 0, y = 0, r = R.r(rr[0], rr[1]);
    for (let tries = 0; tries < 90 && !ok; tries++) {
      if (tries === 60) r *= 0.8;
      x = R.r(r, W - r); y = R.r(gBottom + r + 4, Ht - r);
      ok = !rect(x, y, r) && !onTree(x, y, r) && !inCap(x, y, r) && placed.every((p) => Math.hypot(p.x - x, p.y - y) > p.r + r + 8);
    }
    if (ok) placed.push({ x, y, r });
  }
  let bigI = 0; placed.forEach((p, i) => { if (p.r > placed[bigI].r) bigI = i; });
  const tlist = shuffle(R, cfg.flakes.types.slice());
  const flakes: Flake[] = []; let bigDone = 0;
  const featC = Math.round(rng('nyc:' + seed).r(cfg.flakes.c[0], cfg.flakes.c[1]) * 100) / 100;
  placed.forEach((p, i) => {
    const type = i === bigI ? 'plate' : tlist[i % tlist.length], FR = rng('nyf:' + seed + ':' + i), isBig = p.r > rr[0] + (rr[1] - rr[0]) * 0.6 && bigDone++ < 3;
    const geo = flakeGeom(FR, p.r, type, isBig, i === bigI ? featC : null), id = flakes.length, t0 = cfg.t.flakeStart[0] + FR.r(0, cfg.t.flakeStart[1]);
    subs.flakes[id] = { tx: p.x, ty: p.y };
    for (let q = 0; q < 6; q++) {
      const ca = Math.cos(q * 60 * RAD), sa2 = Math.sin(q * 60 * RAD); let d = '';
      geo.arm.forEach((s) => { d += 'M' + n1(s[0] * ca - s[1] * sa2) + ' ' + n1(s[0] * sa2 + s[1] * ca) + 'L' + n1(s[2] * ca - s[3] * sa2) + ' ' + n1(s[2] * sa2 + s[3] * ca); });
      G.flakes.push(path(d, { stroke: c.flake, 'stroke-width': 0.85, 'stroke-opacity': 0.9, 'stroke-linecap': 'butt', 'stroke-linejoin': 'miter' }, { draw: [t0 + q * cfg.t.armGap, cfg.t.armDur], sub: id }));
    }
    geo.rings.forEach((rg, q) => G.flakes.push(path(poly(ringPts(rg.rh, rg.c), true), { stroke: c.flake, 'stroke-width': 0.8, 'stroke-opacity': 0.8 }, { draw: [t0 + 0.5 + q * 0.2, 0.9], sub: id })));
    flakes.push({ id, x: p.x, y: p.y, r: p.r, type, vy: FR.r(cfg.snow.speed[0], cfg.snow.speed[1]) * (mode === 'desktop' ? 1.5 : 1), amp: FR.r(cfg.snow.sway[0], cfg.snow.sway[1]), ph: FR.r(0, TAU) });
  });

  return {
    W, H: Ht, zone: z, groups: G, subs,
    cap: { ...cap, hl: P.gold, lines: ['y = a·cosh(x/a), &nbsp;a = <b>' + aRel.toFixed(2) + '</b>·w', 'flake: r = 1 + <b>' + featC.toFixed(2) + '</b>·cos 6φ', 'numbers change with the text'] },
    meta: { flakes, treeSide: flip ? 'left' : 'right' },
  };
}

// ambient loop: snow drifts down and re-enters from the top; lights and bulbs glimmer.
// flakes whose column crosses the text zone or the caption fade out while they pass, so nothing ever overlaps the words.
export function loop(gsap: typeof Gsap, m: Mounted, scene: Scene<NewYearMeta>) {
  const z = scene.zone, cp = scene.cap, pad = cfg.snow.pad, span = scene.H + pad * 2, F = scene.meta.flakes, t0 = gsap.ticker.time;
  const fade = (x: number, y: number, r: number, rc: { x: number; y: number; w: number; h: number }) => {
    if (!(x > rc.x - r - 6 && x < rc.x + rc.w + r + 6)) return 1;
    const above = (rc.y - 16 - r - y) / 40, below = (y - (rc.y + rc.h + 16 + r)) / 40;
    return clamp(Math.max(above, below));
  };
  const upd = () => {
    const t = gsap.ticker.time - t0;
    for (const f of F) {
      const y = ((((f.y + pad + f.vy * t) % span) + span) % span) - pad, x = f.x + Math.sin(t * 0.5 + f.ph) * f.amp;
      const op = Math.min(fade(x, y, f.r, z), fade(x, y, f.r, cp));
      const sg = m.subs.flakes[f.id];
      sg.setAttribute('transform', `translate(${n1(x)} ${n1(y)})`);
      sg.setAttribute('opacity', String(n1(op * 100) / 100));
    }
  };
  gsap.ticker.add(upd);
  const R = rng('glim');
  const tw = m.els.filter((x) => x.group === 'lights' || (x.group === 'garland' && x.e.role === 'glow'))
    .map((x) => gsap.to(x.node, { opacity: x.group === 'lights' ? 0.35 : 0.04, duration: R.r(0.9, 2.4), yoyo: true, repeat: -1, ease: 'sine.inOut', delay: R.r(0, 2) }));
  return [...tw, { kill: () => gsap.ticker.remove(upd) }];
}

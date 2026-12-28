// Scene model shared by the three cards: seeded random, path helpers, SVG mount and the time → attributes mapping.
import { createRandom } from '../lib/seed.ts';

export type Pt = [number, number];
export type Mode = 'phone' | 'desktop' | 'share';
export type Attrs = Record<string, string | number>;

// one SVG element and when it appears: draw = stroke drawn on, fill / fade = fill-opacity / opacity rise to a value
export interface El {
  tag: string;
  a: Attrs;
  draw?: [t0: number, dur: number];
  fill?: [t0: number, dur: number, to: number];
  fade?: [t0: number, dur: number, to: number];
  sub?: number;
  role?: string;
}

export interface Rect { x: number; y: number; w: number; h: number }
export interface Caption extends Rect { align: 'left' | 'center' | 'right'; hl: string; lines: string[] }

export interface Scene<M = unknown> {
  W: number;
  H: number;
  zone: Rect;
  groups: Record<string, El[]>;
  subs: Record<string, Record<number, { tx: number; ty: number }>>;
  defs?: string;
  cap: Caption;
  meta: M;
}

export interface Mounted {
  groups: Record<string, SVGGElement>;
  subs: Record<string, Record<string, SVGGElement>>;
  els: { e: El; node: SVGElement; group: string }[];
}

export const palette = {
  ink: '#131b21', line: '#ebe6da', dim: '#8fa1ac',
  red: '#e4585c', lilac: '#c9a8e0', mint: '#a8d8b9', sage: '#9bb58f', apricot: '#f2b27c', rose: '#e8949a',
  ember: '#ef8f7b', gold: '#f3cf85', ice: '#bfe0ee', leaf: '#8fb3a4',
};

// every random value in a card goes through this
export function rng(key: string) {
  const r = createRandom(key);
  return { f: r.next, r: r.range, i: r.int, p: r.pick, c: (p: number) => r.next() < p };
}
export type Rng = ReturnType<typeof rng>;

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = (p: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(p)); // same curve as gsap "sine.inOut"
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const n1 = (v: number) => Math.round(v * 10) / 10;
export const poly = (pts: Pt[], close?: boolean) => 'M' + pts.map((p) => n1(p[0]) + ' ' + n1(p[1])).join('L') + (close ? 'Z' : '');

export const path = (d: string, a: Attrs, o?: Partial<El>): El => ({ tag: 'path', a: { d, ...a }, ...o });
export const dot = (cx: number, cy: number, r: number, a: Attrs, o?: Partial<El>): El =>
  ({ tag: 'circle', a: { cx: n1(cx), cy: n1(cy), r: n1(r), ...a }, ...o });

// catmull-rom through points, written as cubic beziers (smooth, few commands)
export function smooth(pts: Pt[], t = 1 / 6): string {
  let d = 'M' + n1(pts[0][0]) + ' ' + n1(pts[0][1]);
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    d += 'C' + n1(p1[0] + (p2[0] - p0[0]) * t) + ' ' + n1(p1[1] + (p2[1] - p0[1]) * t) + ' ' + n1(p2[0] - (p3[0] - p1[0]) * t) + ' ' + n1(p2[1] - (p3[1] - p1[1]) * t) + ' ' + n1(p2[0]) + ' ' + n1(p2[1]);
  }
  return d;
}

export function attrsAt(e: El, T: number): Attrs {
  const a = { ...e.a };
  const r3 = (v: number) => Math.round(v * 1000) / 1000;
  if (e.draw) { a.pathLength = 1; a['stroke-dasharray'] = '1 2'; a['stroke-dashoffset'] = r3(1 - ease((T - e.draw[0]) / e.draw[1])); }
  if (e.fill) a['fill-opacity'] = r3(e.fill[2] * ease((T - e.fill[0]) / e.fill[1]));
  if (e.fade) a.opacity = r3(e.fade[2] * ease((T - e.fade[0]) / e.fade[1]));
  return a;
}

const NS = 'http://www.w3.org/2000/svg';

// builds the scene's DOM inside an svg element; returns handles for the timeline
export function mount(scene: Scene, svg: SVGSVGElement): Mounted {
  svg.setAttribute('viewBox', `0 0 ${scene.W} ${scene.H}`);
  svg.textContent = '';
  if (scene.defs) svg.insertAdjacentHTML('afterbegin', '<defs>' + scene.defs + '</defs>');
  const out: Mounted = { groups: {}, subs: {}, els: [] };
  for (const gn of Object.keys(scene.groups)) {
    const gEl = document.createElementNS(NS, 'g');
    gEl.setAttribute('fill', 'none');
    gEl.setAttribute('stroke-linecap', 'round');
    gEl.setAttribute('stroke-linejoin', 'round');
    svg.appendChild(gEl);
    out.groups[gn] = gEl;
    out.subs[gn] = {};
    for (const e of scene.groups[gn]) {
      const k = e.sub == null ? '_' : String(e.sub);
      let sg = out.subs[gn][k];
      if (!sg) {
        sg = document.createElementNS(NS, 'g');
        const sb = e.sub == null ? undefined : scene.subs[gn]?.[e.sub];
        if (sb) sg.setAttribute('transform', `translate(${n1(sb.tx)} ${n1(sb.ty)})`);
        gEl.appendChild(sg);
        out.subs[gn][k] = sg;
      }
      const node = document.createElementNS(NS, e.tag);
      sg.appendChild(node);
      out.els.push({ e, node, group: gn });
    }
  }
  return out;
}

export function setTime(m: Mounted, T: number) {
  for (const x of m.els) {
    const a = attrsAt(x.e, T);
    for (const k in a) x.node.setAttribute(k, String(a[k]));
  }
}

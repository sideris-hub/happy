/* card 2: date invitation. one red line: a sine wave carrying a heart drawn from x = cos t, y = |cos t|^p + sin t. */
import type { gsap as Gsap } from 'gsap';
import { clamp, n1, palette as P, path, rng, smooth, type El, type Mode, type Mounted, type Pt, type Scene } from './core.ts';

const PI = Math.PI;

const cfg = {
  zones: {
    phone:   { W: 390,  H: 844, x: 56,  y: 340, w: 278, h: 420, heart: { x: 195, y: 150, S: 62 }, cap: { x: 28,  y: 776, w: 264, h: 52 } },
    desktop: { W: 1440, H: 900, x: 525, y: 340, w: 390, h: 440, heart: { x: 720, y: 130, S: 84 }, cap: { x: 520, y: 832, w: 400, h: 52 } },
    share:   { W: 1200, H: 630, x: 340, y: 230, w: 520, h: 330, heart: { x: 600, y: 60,  S: 52 }, cap: { x: 340, y: 566, w: 520, h: 52 } },
  },
  unit: 0.8,                 // heart unit u = S * unit
  p: [0.5, 0.9],             // exponent of the heart, y = |cos t|^p + sin t   (seed)
  omega: [0.8, 2.4],         // wave frequency, y = A sin(omega x)             (seed)
  amp: [0.2, 0.55], rise: [0.5, 1.1], rise2: [-0.15, 0.7],
  entry: [0.5, 1.0], exit: [0.22, 0.45], step: 0.5,
  width: [1.9, 2.5],
  reds: [P.red, '#ea6670', '#d94a4f'],
  t: { draw: [0.2, 4.0], glow: [3.4, 1.6] },
  pulse: { dur: 3.4, line: [0.82, 1], glow: [0.55, 1] },
};

export const timing = { question: 4.4, details: 5.0, from: 5.4 };

const smoothstep = (x: number) => { x = clamp(x); return x * x * (3 - 2 * x); };

export function build(seed: string, mode: Mode): Scene<{ p: number; omega: number }> {
  const z = cfg.zones[mode], W = z.W, Ht = z.H, hz = z.heart, S = hz.S;
  const R = rng('dt:' + seed), u = S * cfg.unit, C = [hz.x, hz.y + 0.95 * S];
  const p = Math.round(R.r(cfg.p[0], cfg.p[1]) * 100) / 100, om = Math.round(R.r(cfg.omega[0], cfg.omega[1]) * 10) / 10;
  const flip = R.c(0.5) ? -1 : 1, red = R.p(cfg.reds), A1 = R.r(cfg.amp[0], cfg.amp[1]), A2 = R.r(cfg.amp[0], cfg.amp[1]);
  const T1 = R.r(cfg.rise[0], cfg.rise[1]), T2 = R.r(cfg.rise2[0], cfg.rise2[1]), ph1 = R.r(0, 2 * PI), ph2 = R.r(0, 2 * PI);
  const e1 = R.r(cfg.entry[0], cfg.entry[1]), e2 = R.r(cfg.exit[0], cfg.exit[1]);
  const lw = R.r(cfg.width[0], cfg.width[1]) * (mode === 'desktop' ? 1.25 : 1);

  // heart, corners rounded: |cos t|^p becomes (cos^2 t + e^2)^(p/2), so the notch and the tip are soft
  const EPS = 0.17, ep = Math.pow(EPS, p);
  const hp = (t: number): Pt => [1.05 * Math.cos(t), -1.05 * (Math.pow(Math.cos(t) * Math.cos(t) + EPS * EPS, p / 2) - ep + Math.sin(t) - 0.27)];
  const tip = hp(-PI / 2), ymaxU = (z.y - 36 - C[1]) / u, Lw = (C[0] + 30) / u, Rw = (W - C[0] + 30) / u;
  const yB = Math.min(tip[1] + 0.12, ymaxU - 0.7);

  // one line: a wave from the side, a soft hook under the tip, then the far half of the heart up to the notch.
  // The mirrored line does the same from the other side, so the two cross at the tip and meet at the notch.
  function line(Lx: number, A: number, T: number, ph: number, enter: number): Pt[] {
    const x0 = -1.25, pts: Pt[] = [];
    const Tl = Math.min(T, ymaxU - yB - A - 0.1);
    for (let d = 1.25 + cfg.step; d < Math.max(Lx, 2.5); d += cfg.step) { const sh = (d - 1.25) / (Lx - 1.25), env = smoothstep((d - 1.25) / 2.2); pts.push([-d, Math.min(yB + Tl * sh + A * Math.sin(om * (d - 1.25) + ph) * env, ymaxU)]); }
    pts.push([-(Lx + 0.2), pts[pts.length - 1][1] + 0.05]);
    pts.reverse();
    pts.push([x0, yB], [-0.7, yB + 0.2], [-0.22, yB + 0.14]);
    const n = 20, t0 = -PI / 2 + enter;
    for (let i = 0; i <= n; i++) pts.push(hp(t0 + (PI - enter) * Math.pow(i / n, 0.9)));
    return pts;
  }
  const lA = line(Lw, A1, T1, ph1, e1 * 0.5 + 0.2), lB = line(Rw, A2, T2 + 0.3, ph2, e2 * 0.5 + 0.2).map((q): Pt => [-q[0], q[1]]);
  const place = (ln: Pt[]) => ln.map((q): Pt => [C[0] + flip * q[0] * u, C[1] + q[1] * u]);

  const G: Record<string, El[]> = { glow: [], lines: [] };
  const gx = z.x + z.w / 2, gy = z.y + z.h * 0.42;
  G.glow.push({ tag: 'ellipse', a: { cx: n1(gx), cy: n1(gy), rx: n1(z.w * 0.78), ry: n1(z.h * 0.55), fill: 'url(#dglow)', stroke: 'none' }, fade: [cfg.t.glow[0], cfg.t.glow[1], 1] });
  [smooth(place(lA)), smooth(place(lB))].forEach((d, i) => G.lines.push(path(d, { stroke: red, 'stroke-width': n1(lw), 'stroke-opacity': 0.95, 'stroke-linecap': 'round' }, { draw: [cfg.t.draw[0] + i * 0.12, cfg.t.draw[1]] })));
  const defs = '<radialGradient id="dglow"><stop offset="0" stop-color="' + red + '" stop-opacity=".26"/><stop offset=".55" stop-color="' + red + '" stop-opacity=".09"/><stop offset="1" stop-color="' + red + '" stop-opacity="0"/></radialGradient>';

  return {
    W, H: Ht, zone: z, groups: G, subs: {}, defs,
    cap: { ...z.cap, align: 'center', hl: red, lines: ['x = cos t, &nbsp;y = |cos t|<sup><b>' + p.toFixed(2) + '</b></sup> + sin t', 'wave: y = A·sin(<b>' + om.toFixed(1) + '</b>·x)', 'numbers change with the text'] },
    meta: { p, omega: om },
  };
}

export function loop(gsap: typeof Gsap, m: Mounted) {
  return [
    gsap.fromTo(m.groups.glow, { opacity: cfg.pulse.glow[1] }, { opacity: cfg.pulse.glow[0], duration: cfg.pulse.dur, yoyo: true, repeat: -1, ease: 'sine.inOut' }),
    gsap.fromTo(m.groups.lines, { opacity: cfg.pulse.line[1] }, { opacity: cfg.pulse.line[0], duration: cfg.pulse.dur, yoyo: true, repeat: -1, ease: 'sine.inOut' }),
  ];
}

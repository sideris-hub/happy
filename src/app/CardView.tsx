import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { gsap } from 'gsap';
import type { Card, LegacyCardKind } from '../lib/cardLink.ts';
import { buildScene, CARDS, DEFAULT_MESSAGE, DEFAULT_QUESTION } from '../cards/index.ts';
import { mount, setTime, type Mode, type Mounted } from '../cards/core.ts';

const SIZES = {
  phone:   { ms: 16.5, hl: 32, nm: [52, 42, 34, 28], q: [44, 36, 30, 26], fr: 26, dt: 17 },
  desktop: { ms: 18,   hl: 36, nm: [60, 50, 40, 32], q: [46, 38, 32, 28], fr: 28, dt: 18 },
  share:   { ms: 22,   hl: 40, nm: [64, 52, 42, 34], q: [48, 40, 34, 30], fr: 30, dt: 22 },
};
const MIN_MESSAGE_PX = 12;
const HEADLINE = { birthday: { text: 'happy birthday', color: '#f2b27c' }, newyear: { text: 'happy new year', color: '#f3cf85' }, love: { text: 'with love', color: '#f2b27c' }, thanks: { text: 'thank you', color: '#f2b27c' }, justbecause: { text: 'just because', color: '#f2b27c' } };

const charCount = (s: string) => Array.from(s).length;
const bySize = (len: number, sizes: number[], steps: number[]) => sizes[steps.filter((s) => len > s).length];
// share preview: one short line, cut on a word and never inside an emoji
function clip(text: string, n: number) {
  const chars = Array.from(text);
  if (chars.length <= n) return text;
  const head = chars.slice(0, n).join(''), cut = head.lastIndexOf(' ');
  return (cut > 0 ? head.slice(0, cut) : head) + '…';
}

export function CardView({ card, mode, scale }: { card: Card; mode: Mode; scale: number }) {
  const scene = useMemo(() => buildScene(card, mode), [card, mode]);
  const svgRef = useRef<SVGSVGElement>(null);
  const zoneRef = useRef<HTMLDivElement>(null);
  const capRef = useRef<HTMLDivElement>(null);
  const control = useRef({ skip() {}, replay() {} });
  const [playing, setPlaying] = useState(false);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const animated = !reduced && mode !== 'share';
  const size = SIZES[mode];

  // the message shrinks until the text fits its zone; if even the smallest size does not fit, the zone scrolls
  useLayoutEffect(() => {
    const zone = zoneRef.current!, inner = zone.firstElementChild as HTMLElement, msg = zone.querySelector<HTMLElement>('.ms');
    const fit = () => {
      let px = size.ms;
      if (msg) msg.style.fontSize = px + 'px';
      while (msg && inner.scrollHeight > scene.zone.h && px > MIN_MESSAGE_PX) { px -= 0.5; msg.style.fontSize = px + 'px'; }
      zone.classList.toggle('scroll', inner.scrollHeight > scene.zone.h);
    };
    fit();
    document.fonts?.ready.then(fit);
  }, [scene, size]);

  useLayoutEffect(() => {
    const def = CARDS[card.kind as LegacyCardKind], svg = svgRef.current!, cap = capRef.current!;
    const rv = Array.from(zoneRef.current!.querySelectorAll('.rv'));
    let m: Mounted = mount(scene, svg), tl: gsap.core.Timeline | null = null, loops: { kill(): unknown }[] = [];
    const stopLoops = () => { loops.forEach((l) => l.kill()); loops = []; };
    const startLoop = () => { if (animated) loops = def.loop(gsap, m, scene); };

    const finish = () => {
      tl?.kill(); tl = null; stopLoops();
      m = mount(scene, svg); setTime(m, 999);
      gsap.set(rv, { autoAlpha: 1, y: 0 }); gsap.set(cap, { autoAlpha: 1 });
      setPlaying(false); startLoop();
    };
    const play = () => {
      tl?.kill(); stopLoops();
      m = mount(scene, svg); setTime(m, -1);
      gsap.set(rv, { autoAlpha: 0, y: 10 }); gsap.set(cap, { autoAlpha: 0 });
      tl = gsap.timeline({ onComplete() { setPlaying(false); startLoop(); } });
      for (const { e, node } of m.els) {
        if (e.draw) tl.to(node, { attr: { 'stroke-dashoffset': 0 }, duration: e.draw[1], ease: 'sine.inOut' }, e.draw[0]);
        if (e.fill) tl.to(node, { attr: { 'fill-opacity': e.fill[2] }, duration: e.fill[1], ease: 'sine.inOut' }, e.fill[0]);
        if (e.fade) tl.to(node, { attr: { opacity: e.fade[2] }, duration: e.fade[1], ease: 'sine.inOut' }, e.fade[0]);
      }
      const t = def.timing, zone = zoneRef.current!;
      const reveal = (sel: string, at: number, stagger = 0) => {
        const els = zone.querySelectorAll(sel);
        if (els.length) tl!.to(els, { autoAlpha: 1, y: 0, duration: 0.55, ease: 'power2.out', stagger }, at);
      };
      if (card.kind === 'date') { reveal('.to', t.question - 0.2); reveal('.q', t.question); reveal('.d', t.details, 0.15); reveal('.fr', t.from); }
      else { reveal('.hl', t.headline); reveal('.nm', t.name); reveal('.ml', t.msg, 0.04); reveal('.fr', t.from); }
      tl.to(cap, { autoAlpha: 1, duration: 0.7, ease: 'power1.out' }, 5.7);
      setPlaying(true);
    };

    control.current = { skip: () => (tl?.isActive() ? tl.progress(1) : finish()), replay: play };
    if (animated) play(); else finish();
    return () => { tl?.kill(); stopLoops(); };
  }, [scene, card.kind, animated]);

  const z = scene.zone, c = scene.cap;
  const question = card.kind === 'date' ? card.question || DEFAULT_QUESTION : '';
  const message = card.kind === 'date' ? '' : card.message || DEFAULT_MESSAGE[card.kind];
  return (
    <div className={`card mode-${mode}`} style={{ width: scene.W, height: scene.H, transform: `scale(${scale})` }}>
      <svg ref={svgRef} className="art" aria-hidden="true" />
      <div ref={zoneRef} className={`zone ${card.kind}`} style={{ left: z.x, top: z.y, width: z.w, height: z.h }}>
        {card.kind === 'date' ? (
          <div className="inner">
            {card.to && <div className="to rv">{card.to},</div>}
            <h1 className="q rv" style={{ fontSize: bySize(charCount(question), size.q, [30, 60, 90]) }}>{question}</h1>
            {card.when && <p className="d rv" style={{ fontSize: size.dt }}>{card.when}</p>}
            {card.where && <p className="d rv" style={{ fontSize: size.dt }}>{card.where}</p>}
            {card.from && <div className="fr rv" style={{ fontSize: size.fr }}>{card.from}</div>}
          </div>
        ) : (
          <div className="inner">
            <div className="hl rv" style={{ fontSize: size.hl, color: HEADLINE[card.kind].color }}>{HEADLINE[card.kind].text}</div>
            <h1 className="nm rv" style={{ fontSize: bySize(charCount(card.to), size.nm, [10, 16, 22]) }}>{card.to}</h1>
            <div className="ms">
              {(mode === 'share' ? clip(message.replace(/\n+/g, ' / '), 120) : message)
                .split('\n')
                .map((line, i) => (line.trim() ? <p key={i} className="ml rv">{line}</p> : <p key={i} className="gap" />))}
            </div>
            {card.from && <div className="fr rv" style={{ fontSize: size.fr }}>{card.from}</div>}
          </div>
        )}
      </div>
      {/* caption lines are built by the card from its own numbers, never from the card text */}
      <div ref={capRef} className="cap" aria-hidden="true" style={{ left: c.x, top: c.y, width: c.w, textAlign: c.align, ['--hl' as string]: c.hl }}>
        {c.lines.map((line, i) => <div key={i} className={i === c.lines.length - 1 ? 'n' : 'f'} dangerouslySetInnerHTML={{ __html: line }} />)}
      </div>
      {animated && (
        <button type="button" className={`pill${card.kind === 'newyear' && scene.meta.treeSide === 'right' ? ' left' : ''}`} onClick={() => (playing ? control.current.skip() : control.current.replay())}>
          {playing ? 'skip' : 'replay'}
        </button>
      )}
    </div>
  );
}

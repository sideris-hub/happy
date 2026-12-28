import { useEffect, useRef } from 'react';
import type { CardKind } from '../card.ts';
import { createRenderer, type Rect } from './render.ts';
import { SCENES } from './scenes.ts';

const FONT = "'Martian Mono Variable'";
const REVEAL_SECONDS = 1.4;

/** Everything marked with data-hole keeps the characters away from it. */
function holes(canvas: HTMLCanvasElement): Rect[] {
  const { x, y } = canvas.getBoundingClientRect(); // on phones the canvas scrolls with the page
  return Array.from(document.querySelectorAll('[data-hole]')).flatMap((el) =>
    Array.from(el.getClientRects(), (r) => ({ x: r.x - x, y: r.y - y, w: r.width, h: r.height })));
}

const target = (w: number, h: number): Rect => (w < 760 ? { x: 0, y: 0, w, h: h * 0.5 } : { x: w * 0.36, y: 0, w: w * 0.64, h });

/** Full-screen artwork behind the page. */
export function Art({ kind }: { kind: CardKind }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const scene = SCENES[kind];
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const renderer = createRenderer(canvas, scene, FONT);
    const step = 1000 / scene.piece.meta.fps;
    let raf = 0, last = 0, time = 0, stopped = false;

    const draw = () => renderer.render(still ? scene.still : time, target(canvas.clientWidth, canvas.clientHeight), holes(canvas), still ? 1 : time / REVEAL_SECONDS);
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < step) return;
      time += Math.min(now - last, 100) / 1000; // a hidden tab resumes where it stopped
      last = now;
      draw();
    };
    const resize = () => { renderer.resize(); draw(); };

    const start = () => {
      if (stopped) return;
      resize();
      window.addEventListener('resize', resize);
      if (still) window.addEventListener('scroll', draw, { passive: true });
      else raf = requestAnimationFrame(loop);
    };
    document.fonts.load(`500 16px ${FONT}`).then(start, start);

    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', draw);
    };
  }, [kind]);

  return <canvas ref={ref} className="art" aria-hidden="true" />;
}

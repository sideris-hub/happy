import type { Scene } from './scenes.ts';

export interface Rect { x: number; y: number; w: number; h: number }

const RAMP = ' .,:;!+*a2S$OgZ@';
const COVERAGE: Record<string, number> = { ' ': 0, '░': 0.3, '▒': 0.55, '▓': 0.8 };
const EDGE = 5; // artwork cells over which its border fades out

const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const noise = (x: number, y: number) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.3 * r + 0.59 * g + 0.11 * b;
}

/** Turns an artwork into a function that gives its brightness (0..1) in every cell. */
export function createSource({ piece, backdrop, tones }: Scene) {
  const { cols, rows, palette } = piece.meta;
  const draw = piece.default();
  const tone = new Map(Object.entries(palette).map(([key, hex], i) => [key, tones?.[i] ?? (i < backdrop ? luminance(hex) * 0.3 : 0.22 + 0.78 * luminance(hex))]));
  const out = new Float32Array(cols * rows);
  return (time: number) => {
    const frame = draw(time);
    const text = frame.text.split('\n'), color = frame.color.split('\n');
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      out[y * cols + x] = (tone.get(color[y][x]) ?? 0) * (COVERAGE[text[y][x]] ?? 1);
    }
    return out;
  };
}

/** Pre-drawn glyphs: brighter cells get a denser character in a lighter grey. */
function createAtlas(cw: number, ch: number, font: string) {
  const canvas = document.createElement('canvas');
  canvas.width = cw * RAMP.length;
  canvas.height = ch;
  const ctx = canvas.getContext('2d')!;
  ctx.font = `500 ${ch * 0.86}px ${font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  Array.from(RAMP).forEach((char, i) => {
    const grey = Math.round(90 + 165 * (i / (RAMP.length - 1)));
    ctx.fillStyle = `rgb(${grey} ${grey} ${grey})`;
    ctx.fillText(char, (i + 0.5) * cw, ch / 2);
  });
  return canvas;
}

export function createRenderer(canvas: HTMLCanvasElement, scene: Scene, font: string) {
  const ctx = canvas.getContext('2d')!;
  const source = createSource(scene);
  const { cols, rows } = scene.piece.meta;
  let width = 0, height = 0, cw = 0, ch = 0, atlas: HTMLCanvasElement;

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    width = Math.round(canvas.clientWidth * dpr);
    height = Math.round(canvas.clientHeight * dpr);
    canvas.width = width;
    canvas.height = height;
    cw = Math.round((canvas.clientWidth < 760 ? 6 : 8) * dpr);
    ch = Math.round(cw * 1.7);
    atlas = createAtlas(cw, ch, font);
  }

  /** `target` is where the artwork sits, `holes` are the text boxes it makes room for (CSS px), `reveal` runs 0..1. */
  function render(time: number, target: Rect, holes: Rect[], reveal: number) {
    const dpr = width / canvas.clientWidth;
    const light = source(time), frame = scene.frame(time);
    // artwork cells are twice as tall as wide
    const fit = scene.cover ? Math.max : Math.min;
    const scale = fit(target.w / frame.w, target.h / (frame.h * 2)) * dpr;
    const left = (target.x + target.w / 2) * dpr - (frame.x + frame.w / 2) * scale;
    const top = (target.y + target.h / 2) * dpr - (frame.y + frame.h / 2) * scale * 2;
    const at = (x: number, y: number) => (x < 0 || y < 0 || x >= cols || y >= rows ? 0 : light[y * cols + x]);

    const gridCols = Math.ceil(width / cw), gridRows = Math.ceil(height / ch);
    const blocked = new Uint8Array(gridCols * gridRows);
    for (const hole of holes) {
      const x0 = Math.max(0, Math.floor((hole.x * dpr) / cw) - 1), x1 = Math.min(gridCols, Math.ceil(((hole.x + hole.w) * dpr) / cw) + 1);
      const y0 = Math.max(0, Math.floor((hole.y * dpr) / ch)), y1 = Math.min(gridRows, Math.ceil(((hole.y + hole.h) * dpr) / ch));
      for (let y = y0; y < y1; y++) blocked.fill(1, y * gridCols + x0, Math.max(y * gridCols + x0, y * gridCols + x1));
    }

    ctx.clearRect(0, 0, width, height);
    for (let y = 0; y < gridRows; y++) for (let x = 0; x < gridCols; x++) {
      if (blocked[y * gridCols + x] || noise(x, y) >= reveal) continue;
      const u = ((x + 0.5) * cw - left) / scale - 0.5, v = ((y + 0.5) * ch - top) / (scale * 2) - 0.5;
      const x0 = Math.floor(u), y0 = Math.floor(v), fx = u - x0, fy = v - y0;
      const value = (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy;
      const edge = clamp(Math.min(u, cols - 1 - u, v * 2 + EDGE, (rows - 1 - v) * 2 + EDGE) / EDGE);
      // a little per-cell noise keeps flat areas from turning into rows of one character
      const level = Math.round(clamp(value * edge + (noise(y, x) - 0.5) * 0.09 * Math.min(1, value * 6)) * (RAMP.length - 1));
      if (level > 0) ctx.drawImage(atlas, level * cw, 0, cw, ch, x * cw, y * ch, cw, ch);
    }
  }

  return { resize, render };
}

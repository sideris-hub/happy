declare module 'ascii-magic-art/pieces/*.js' {
  export const meta: { slug: string; name: string; cols: number; rows: number; fps: number; palette?: Record<string, string> };
  const create: (values?: Record<string, unknown>) => (time: number) => unknown;
  export default create;
}

declare module 'ascii-magic-art/runtime/player.js' {
  type PieceModule = { meta: { cols: number; rows: number; fps: number; palette?: Record<string, string> }; default: (values?: Record<string, unknown>) => (time: number) => unknown };
  export function play(element: HTMLPreElement, piece: PieceModule, options?: { dom?: boolean; look?: { look?: string; all?: boolean; mono?: boolean } }): () => void;
}

declare module 'ascii-magic-art/lib/kit.js' {
  export class Grid {
    constructor(cols: number, rows: number);
    clear(): void;
    set(x: number, y: number, char: string, color?: string): void;
    text(x: number, y: number, text: string, color?: string): void;
    box(x: number, y: number, width: number, height: number, style?: string, color?: string): void;
    frame(): unknown;
  }
  export function palette(colors: string[]): Record<string, string>;
  export function rng(seed?: number): () => number;
}

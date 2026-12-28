declare module 'ascii-magic-art/pieces/*.js' {
  export const meta: { cols: number; rows: number; fps: number; palette: Record<string, string> };
  export default function create(): (time: number) => { text: string; color: string };
}

import { Grid, palette, rng } from 'ascii-magic-art/lib/kit.js';

export const meta = {
  slug: 'happy-session',
  name: 'HAPPY Greeting Session',
  cols: 80,
  rows: 24,
  fps: 24,
  palette: palette(['#e7ede3', '#92a18f', '#a8f080', '#72c9d6', '#ffc878', '#ff947d', '#bd91ff', '#384239']),
};

const SESSION: [string, string[]][] = [
  ['happy --about', [
    'Personal animated ASCII greeting cards.',
    'Fixed artwork. Your words make it yours.',
  ]],
  ['happy --formats', [
    '  [01]  new year     [02]  birthday',
    '  [03]  love',
    'Choose a format. Add your message.',
  ]],
  ['happy --delivery', [
    'Your card gets a private link.',
    'It expires automatically after 24 hours.',
  ]],
  ['happy --how-it-works', [
    'The ASCII artwork stays fixed.',
    'Only your personal message changes.',
    'Share the link while it is active.',
  ]],
];
const PROMPT = '§2happy §3~/greetings §6(main) §0$ ';

function parse(value: string) {
  const chars: string[] = [], colors: string[] = [];
  let color = '0';
  for (let i = 0; i < value.length; i++) {
    if (value[i] === '§') { color = value[++i]; continue; }
    chars.push(value[i]); colors.push(color);
  }
  return { chars, colors };
}

export default function create() {
  const grid = new Grid(meta.cols, meta.rows), random = rng(9), prompt = parse(PROMPT);
  const lines: { time: number; command?: string; output?: ReturnType<typeof parse>; keys?: number[] }[] = [];
  let time = -4.5;
  for (const [command, output] of SESSION) {
    const keys: number[] = [];
    let keyTime = time + 0.45;
    for (let i = 0; i < command.length; i++) { keys.push(keyTime); keyTime += 0.055 + random() * 0.07; }
    lines.push({ time, command, keys });
    time = keyTime + 0.3;
    for (const line of output) { lines.push({ time, output: parse(line) }); time += 0.09; }
    time += 0.7;
  }
  const period = time + 2.4;
  return (seconds: number) => {
    grid.clear();
    const now = Math.min(seconds, period);
    grid.box(0, 0, meta.cols, meta.rows, 'round', '7');
    grid.text(2, 0, '●', '5'); grid.text(4, 0, '●', '4'); grid.text(6, 0, '●', '2');
    grid.text(28, 0, 'HAPPY :: GREETING TERMINAL', '1');
    const visible = lines.filter((line) => line.time <= now).slice(-meta.rows + 5);
    let cursorX = -1, cursorY = -1;
    visible.forEach((line, row) => {
      const y = row + 1;
      if (line.output) { line.output.chars.forEach((char, x) => grid.set(x + 2, y, char, line.output!.colors[x])); return; }
      prompt.chars.forEach((char, x) => grid.set(x + 2, y, char, prompt.colors[x]));
      const typed = line.keys!.filter((at) => at <= now).length;
      grid.text(prompt.chars.length + 2, y, line.command!.slice(0, typed), '0');
      if (row === visible.length - 1 || typed < line.command!.length) { cursorX = prompt.chars.length + typed + 2; cursorY = y; }
    });
    if (cursorY >= 0 && Math.floor(seconds * 2.5) % 2 === 0) grid.set(cursorX, cursorY, '█', '0');
    return grid.frame();
  };
}

# for you 🌸

A one-page animated birthday greeting: an SVG flower garden grows and blooms, then a short poem fades in on top of it.

**Status:** working prototype (exported from Figma Make). CI runs typecheck and build; no tests, no deploy config yet.

## Stack

- React 18 + TypeScript, Vite 6
- Tailwind CSS v4 (via `@tailwindcss/vite`), `tw-animate-css`
- Flower animation: GSAP 3 with DrawSVGPlugin, installed from npm and bundled
- Fonts: Google Fonts `Great Vibes` and `Special Elite`
- Package manager: pnpm

## Run locally

Requires Node.js and pnpm 9 (`corepack enable` or `npm install -g pnpm`). No environment variables or `.env` are needed.

```sh
git clone https://github.com/sideris-hub/happy.git
cd happy
pnpm install
pnpm dev        # dev server
pnpm typecheck  # TypeScript check
pnpm build      # production build into dist/
```

The only external request at runtime is Google Fonts.

## Tests

There are no tests yet.

## Structure

```
index.html                 HTML entry
src/main.tsx               React entry
src/app/App.tsx            the page: poem text, skip/replay, poem layout
src/app/flowerTimeline.ts  GSAP timeline that draws the flowers
src/app/flower-frame.svg   the flower drawing
src/styles/                fonts, Tailwind, theme and flower CSS
.github/workflows/ci.yml   typecheck + build on every PR and push to main
vite.config.ts             Vite config
```

To edit the poem, change the `stanzas` array at the top of `src/app/App.tsx`. The `isTitle`, `isSpecial` and `isClosing` flags switch a stanza's styling.

## Why it's built this way

- **The SVG is inlined into the page.** `flower-frame.svg` is imported as raw text and inserted with `dangerouslySetInnerHTML`, because the timeline finds parts of the drawing by their IDs (`#Stem1_1_`, `#Leaf2_1_`…). That only works when the SVG is part of the DOM, not an `<img>`.
- **The SVG and animation come from the `flowers_garden` project.** The original plain-JS/jQuery script was ported to `flowerTimeline.ts` tween by tween, so the timing is the same.
- **The poem is shown by the timeline itself** at 14.5 s (`POEM_AT_S`), so skip (`progress(1)`) and replay (`restart()`) need no separate timers. With `prefers-reduced-motion` the flowers appear fully drawn and the poem shows at once; if the timeline fails to build, the poem shows at once too.
- **Poem sizes are relative to the frame** (`min(100vw, 100dvh)`), so the whole poem fits inside the wreath at any desktop size.
- **`postcss.config.mjs` is intentionally empty**: Tailwind v4 is wired in through the Vite plugin, which sets up PostCSS by itself.
- **All fonts are loaded with a single Google Fonts request**, and `index.html` preconnects to the Google Fonts hosts to reduce loading latency.

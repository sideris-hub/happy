# for you 🌸

A one-page animated birthday greeting: an SVG flower garden grows and blooms, then a short poem fades in on top of it.

**Status:** working prototype (exported from Figma Make). CI runs typecheck, tests and build; no deploy config yet.

## Stack

- React 18 + TypeScript, Vite 6
- Tailwind CSS v4 (via `@tailwindcss/vite`), `tw-animate-css`
- Flower animation: GSAP 3 with DrawSVGPlugin, installed from npm and bundled
- Fonts: Google Fonts `Great Vibes` and `Special Elite`
- Package manager: pnpm

## Run locally

Requires Node.js 22.18+ (tests run TypeScript directly) and pnpm 9 (`corepack enable` or `npm install -g pnpm`). No environment variables or `.env` are needed.

```sh
git clone https://github.com/sideris-hub/happy.git
cd happy
pnpm install
pnpm dev        # dev server
pnpm typecheck  # TypeScript check
pnpm test       # unit tests (node:test, no extra deps)
pnpm build      # production build into dist/
```

The only external request at runtime is Google Fonts.

## Tests

`src/lib/*.test.ts` cover the card link format and the seeded random: round-trips, limits, malformed links. They run on Node's built-in test runner, which strips TypeScript types itself, so there is no test framework to install. Test files are excluded from `tsc`, because typing `node:test` would need `@types/node`.

## Structure

```
index.html                 HTML entry
src/main.tsx               React entry
src/app/App.tsx            the page: poem text, skip/replay, poem layout
src/app/flowerTimeline.ts  GSAP timeline that draws the flowers
src/app/flower-frame.svg   the flower drawing
src/styles/                fonts, Tailwind, theme and flower CSS
src/lib/cardLink.ts        card ⇄ URL hash: fields, limits, encoding
src/lib/seed.ts            string hash + seeded random (mulberry32)
.github/workflows/ci.yml   typecheck + tests + build on every PR and push to main
vite.config.ts             Vite config
```

To edit the poem, change the `stanzas` array at the top of `src/app/App.tsx`. The `isTitle`, `isSpecial` and `isClosing` flags switch a stanza's styling.

## Why it's built this way

- **The SVG is inlined into the page.** `flower-frame.svg` is imported as raw text and inserted with `dangerouslySetInnerHTML`, because the timeline finds parts of the drawing by their IDs (`#Stem1_1_`, `#Leaf2_1_`…). That only works when the SVG is part of the DOM, not an `<img>`.
- **The SVG and animation come from the `flowers_garden` project.** The original plain-JS/jQuery script was ported to `flowerTimeline.ts` tween by tween, so the timing is the same.
- **The poem is shown by the timeline itself** at 14.5 s (`POEM_AT_S`), so skip (`progress(1)`) and replay (`restart()`) need no separate timers. With `prefers-reduced-motion` the flowers appear fully drawn and the poem shows at once; if the timeline fails to build, the poem shows at once too.
- **Poem sizes are relative to the frame** (`min(100vw, 100dvh)`), so the whole poem fits inside the wreath at any desktop size.
- **The card text lives in the URL hash, base64url-encoded JSON** (`#1b.eyJ0Ijoi…`). The hash never reaches a server, so there is nothing to store or leak. Base64 keeps the message from showing in plain sight in a messenger's link preview, so the surprise survives. The leading `1` is the format version, the letter is the card (`b` birthday, `d` date, `n` new year). Limits are enforced again when a link is read, because anyone can edit a link by hand.
- **The drawing is seeded from the card text**, so one link always draws the same picture and a different name draws a different one.
- **`postcss.config.mjs` is intentionally empty**: Tailwind v4 is wired in through the Vite plugin, which sets up PostCSS by itself.
- **All fonts are loaded with a single Google Fonts request**, and `index.html` preconnects to the Google Fonts hosts to reduce loading latency.

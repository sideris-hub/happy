# happy

> **Developer:** Sofa Sideris · [GitHub](https://github.com/sideris-hub) · [Telegram: @siderisSA](https://t.me/siderisSA) · [More projects](https://sideris-hub.github.io/)

[![The word happy next to large hearts made of ASCII characters](public/cover.png)](https://sideris-hub.github.io/happy/)

**[Make a card →](https://sideris-hub.github.io/happy/)**

Greeting cards made of moving ASCII characters. Pick an occasion, write a few words, copy the link. The text lives in the link itself, so there is no server and nothing is stored.

## Run locally

Requires Node.js 22.18+ and pnpm 9.

```sh
pnpm install
pnpm dev
pnpm typecheck
pnpm test
pnpm build      # static site in dist/, works on any static host
```

## How it works

```
src/App.tsx          chooses between the editor and a received card
src/Editor.tsx       the card with editable text, and the link
src/card.ts          card ⇄ link (#1b.<base64url JSON>), limits
src/art/scenes.ts    which artwork each occasion uses, and how it is framed
src/art/render.ts    artwork brightness → a full-screen grid of characters
src/art/Art.tsx      canvas, animation loop, reduced motion
src/style.css        all styles
```

The scenes come from `ascii-magic-art`. The renderer keeps only their brightness, draws it again with its own characters in one tone, and leaves gaps around every element marked `data-hole`, so the picture never runs under the text.

The text in a link is encoded, not encrypted: anyone who has the link can read the card.

## Third-party licenses

The artwork, React and the font have their own licenses: [licenses.txt](public/licenses.txt).

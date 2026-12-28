# HAPPY

A one-screen site for making small animated greeting cards. Each format has a fixed ASCII artwork and motion; only the personal text changes. The form opens in a modal, and a generated link works for 24 hours before its stored card data is purged.

## Run locally

Requires Node.js 22.18+ and pnpm 9.

```sh
pnpm install
pnpm dev          # Vite plus local card API
pnpm typecheck
pnpm test
pnpm build
pnpm start        # serve dist/ and the card API on port 4173
```

The dev API and production server keep card records under `.data/cards/`; files are private to the server, named with random tokens, and removed at expiry. Set `HAPPY_DATA_DIR` to place that store elsewhere. Production needs a Node host with writable storage; static-only hosting cannot enforce expiry or purge card data.

## Stack

- React 18 + TypeScript, Vite 6
- Fixed ASCII artwork per card format from ASCII Magic
- Node HTTP API with 24-hour expiry and periodic cleanup; no added server dependency
- Search title, description, Open Graph metadata, and `robots.txt`

## Project structure

```
index.html                      one-screen landing metadata
src/app/App.tsx                 landing, modal, and expiring card view
src/app/AsciiPiece.tsx          ASCII Magic artwork player
src/lib/cardApi.ts              browser API calls
server/cardStore.mjs            validated, expiring card store
server.mjs                      production static and API server
src/styles/card.css             one-screen terminal design and motion
public/robots.txt               crawl policy
.github/workflows/ci.yml        typecheck, tests, and build
```

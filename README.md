# mis-frontend

Vue 3 + Vite admin / data-management app for MIS. Talks to [mis-backend](../mis-backend) at `VITE_API_URL`.

Stack: Vue 3 (JavaScript), Vue Router, Pinia, Axios, Tailwind CSS 4 (no component library), Laravel Echo + pusher-js (real-time RFID card assignment).

## Requirements

- Node **20.19+ or 22.12+** (Vite 8)

## Setup

```bash
npm install          # .npmrc sets legacy-peer-deps (npm 11.3 peer-resolver bug)
cp .env.example .env
```

## Commands

| Task | Command |
|---|---|
| Dev server (http://localhost:5173) | `npm run dev` |
| Production build | `npm run build` |
| Preview build | `npm run preview` |
| Browserless smoke run (remote browser) | `npm run browserless:check` |

## Browserless managed browsers

`scripts/browserlessCheck.mjs` is the project's Playwright workflow. It connects Chromium over CDP to a Browserless managed browser and loads one public page.

1. Create an account at https://browserless.io and copy the API token from the dashboard.
2. Put the token in your local `.env` (git-ignored): `BROWSERLESS_TOKEN=<your token>`.
3. Run `npm run browserless:check`.

A working token prints `Browserless answered: "Example Domain" at https://example.com/`. `BROWSERLESS_ENDPOINT` (default `wss://production-sfo.browserless.io`) picks the Browserless region and `BROWSERLESS_TARGET_URL` (default `https://example.com/`) picks the page. The script never prints the token.

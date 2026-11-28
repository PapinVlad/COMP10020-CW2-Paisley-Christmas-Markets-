# Markthalle: Paisley Christmas Markets proof of concept

University coursework for UWS COMP10020 Internet Technologies (Coursework 2).

A fictional software house pitches a white-label web platform for seasonal markets, and "Paisley Christmas Markets" (also fictional) is its first customer. The core idea is an interactive pixel-art map of a German-style Christmas market:

- Visitors click a stall to see what it sells.
- Traders click a free plot to apply for it.
- Admins review the applications.

Every market is a row of data with its own theme, so the same app serves any other market.

**Live site:** https://paisleychristmasmarkets.vercel.app (redirects to the default market, `/paisley`)

## Tech stack

- [Next.js](https://nextjs.org) 16 (App Router, Cache Components), TypeScript (strict) and Tailwind CSS 4
- [Supabase](https://supabase.com): Postgres with Row Level Security, Auth, Storage and Realtime (EU region)
- zod for validation on the client, the server and in the database
- Vitest for unit and RLS integration tests; Playwright and axe-core for end-to-end and accessibility tests
- Hosted on Vercel; CI runs on GitHub Actions

## Run locally

Requirements: Node.js 22.12 or newer, and npm.

```bash
npm install
cp .env.local.example .env.local   # then fill in the Supabase URL, publishable key and DEFAULT_MARKET_SLUG
npm run dev                        # http://localhost:3000 → redirects to the default market
```

## Data

Pages read through a data access layer (`lib/data`). `DATA_SOURCE=mock` (the default for now) uses the mock API in `mock/db.json`; `supabase` switches to the database once its schema exists. Every row is validated with zod before a page sees it.

## Site structure

- Every market's public pages live under its slug: `/paisley`, `/paisley/stalls`, `/paisley/visit`, `/paisley/faq`, `/paisley/traders`, `/paisley/apply/A7`. The second demo market, `/winter-lights`, uses the same pages with its own data.
- `/` redirects to the market set in `DEFAULT_MARKET_SLUG`.
- Shared pages: `/login`, `/trader`, `/account`, `/admin` (`/admin/applications`, `/admin/content`), `/privacy`, `/accessibility`.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run mock` | Mock API (json-server) on http://localhost:3001, serving `mock/db.json`; set `MOCK_API_URL=http://localhost:3001` in `.env.local` to make the site read from it |
| `npm run lint` | ESLint |
| `npm run typecheck` | Generates Next.js route types, then runs `tsc --noEmit` |
| `npm test` | Unit tests (Vitest, no network) |
| `npm run test:rls` | Integration and RLS tests against the linked Supabase project (needs `.env.local`) |
| `npm run test:e2e` | Playwright end-to-end and axe tests on a production build, at 1280px and 375px (needs `.env.local`; first run `npx playwright install chromium`) |
| `npm run check` | lint + typecheck + unit tests + build (CI runs the same steps) |

## Demo accounts

Coming soon.

## Credits

| Asset | Source | Licence |
| --- | --- | --- |
| Jacquard 24, Pixelify Sans, Atkinson Hyperlegible (fonts) | Google Fonts, via `next/font/google` | SIL Open Font License 1.1 |
| Pixel-art sprites (`public/sprites`) | Original, drawn in code (`pixel-art/market`) | Own work |

All organisations, traders and people in the demo data are fictional.

## Demo accounts

All people are fictional. These details are also shown on the sign-in page.

| Role | Email | Password |
| --- | --- | --- |
| Organiser (admin) | organiser@example.com | Markthalle-Organiser-2026 |
| Trader | trader@example.com | Markthalle-Trader-2026 |

Recreate or reset them with `npm run db:demo-accounts` (needs `SUPABASE_SECRET_KEY` in `.env.local`).

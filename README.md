# Markthalle: Paisley Christmas Markets proof of concept

University coursework for UWS COMP10020 Internet Technologies (Coursework 2).

A fictional software house pitches a white-label web platform for seasonal markets, and "Paisley Christmas Markets" (also fictional) is its first customer. The core idea is an interactive pixel-art map of a German-style Christmas market:

- Visitors click a stall to see what it sells.
- Traders click a free plot to apply for it.
- Organisers review the applications; an approved stall appears on every visitor's map at once.

Every market is a row of data with its own content and theme, so the same app serves any other market: see `/winter-lights`.

**Live site:** https://paisleychristmasmarkets.vercel.app (redirects to the default market, `/paisley`)

## Demo accounts

All people are fictional. These details are not shown on the site; they are listed here and in the report only.

| Role | Email | Password | Try |
| --- | --- | --- | --- |
| Organiser (admin) | organiser@example.com | Markthalle-Organiser-2026 | `/admin`: approve or reject applications, edit texts, hours, FAQ and theme |
| Trader | trader@example.com | Markthalle-Trader-2026 | Claim a free plot on the map, then follow it on `/trader`; `/account` for My data |

The demo accounts cannot be deleted and their passwords cannot be changed; create your own account to try either. Recreate or reset the demo accounts with `npm run db:demo-accounts` (needs `SUPABASE_SECRET_KEY` in `.env.local`).

## Tech stack

- [Next.js](https://nextjs.org) 16 (App Router, Cache Components, Server Actions), TypeScript (strict) and Tailwind CSS 4
- [Supabase](https://supabase.com) in Frankfurt (EU): Postgres with Row Level Security on every table, Auth, Realtime
- zod for validation in the browser and on the server, mirrored by CHECK constraints in the database
- Vitest for unit and RLS integration tests; Playwright and axe-core for end-to-end and accessibility tests
- Hosted on Vercel (functions in `fra1`); CI runs on GitHub Actions

## Run locally

Requirements: Node.js 22.12 or newer, and npm.

```bash
npm install
cp .env.local.example .env.local   # fill in the Supabase URL, publishable key, DEFAULT_MARKET_SLUG and DATA_SOURCE
npm run dev                        # http://localhost:3000 → redirects to the default market
```

`SUPABASE_SECRET_KEY` (server only, never `NEXT_PUBLIC_`) is needed for account deletion, the demo-account script and the integration tests.

## Data

- Pages read through a data access layer (`lib/data`). `DATA_SOURCE=supabase` (production) reads the database; `DATA_SOURCE=mock` reads the mock API in `mock/db.json` (used by CI and unit tests). Every row is validated with zod before a page sees it.
- The schema lives in SQL migrations (`supabase/migrations`); the entity–relationship diagram and the list of RLS policies are generated from the live schema into `docs/ERD.md` (`npm run db:erd`).
- The demo content in `supabase/seed.sql` is generated from `mock/db.json` (`npm run db:seed:build`), so the mock and the database hold the same content.

## Site structure

- Every market's public pages live under its slug: `/paisley`, `/paisley/stalls`, `/paisley/visit`, `/paisley/faq`, `/paisley/traders`, `/paisley/apply/A3`. The second demo market, `/winter-lights`, uses the same pages with its own data and theme.
- `/` redirects to the market set in `DEFAULT_MARKET_SLUG`.
- More market pages: `/paisley/events` (What's on), `/paisley/stalls/<stall>` (a stall's page, with "Find it on the map").
- Shared pages: `/login`, `/trader` (My applications), `/trader/stall` (My stall), `/account` (My data: view, export, delete), `/admin` (`/admin/applications`, `/admin/content`), `/privacy`, `/accessibility`.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run mock` | Mock API (json-server) on http://localhost:3001, serving `mock/db.json`; set `MOCK_API_URL=http://localhost:3001` to read from it |
| `npm run lint` | ESLint |
| `npm run typecheck` | Generates Next.js route types, then runs `tsc --noEmit` |
| `npm test` | Unit tests (Vitest, no network) |
| `npm run test:rls` | Integration and RLS tests against the linked Supabase project, acting as anon, trader and admin (needs `.env.local`) |
| `npm run test:e2e` | Playwright end-to-end and axe tests on a production build reading Supabase, at 1280px and 375px (needs `.env.local`; first run `npx playwright install chromium`) |
| `npm run check` | lint + typecheck + unit tests + build (CI runs the same steps) |
| `npm run db:seed:build` | Writes `supabase/seed.sql` from `mock/db.json` |
| `npm run db:demo-accounts` | Creates or resets the two demo accounts |
| `npm run db:erd` | Writes `docs/ERD.md` from the live schema (read-only) |

Tests write only throwaway users and markets (`e2e-…`, `rls-…`) and delete them afterwards.

## Test results

Last full run, 28 November 2026: `npm run check` passed (283 unit tests), `npm run test:rls` 101/101, `npm run test:e2e` 242 passed and 2 skipped (desktop and mobile, axe clean; specs that write run after the read-only ones). Lighthouse accessibility: 100 on the home, stalls, visit, FAQ, traders, sign-in, apply and privacy pages and on the second market.

## Credits

| Asset | Source | Licence |
| --- | --- | --- |
| Jacquard 24, Pixelify Sans, Atkinson Hyperlegible (fonts) | Google Fonts, via `next/font/google` | SIL Open Font License 1.1 |
| Pixel-art sprites (`public/sprites`, except `sparkle.png`) | Original, drawn in code (`pixel-art/market`) | Own work |
| Falling snow (remix of `weather/snow`) and stall sparkle (`pickups/collect-burst`, recoloured) | [pixelfx](https://github.com/patch-gg/pixelfx) by Patch and Hugo Duprez, in `vendor/pixelfx` | MIT |

All organisations, traders and people in the demo data are fictional.

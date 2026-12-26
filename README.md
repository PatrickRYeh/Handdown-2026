# Handdown

A campus-focused marketplace for university students to buy, sell, and move
second-hand goods safely within a trusted community. Launch campus: UC Berkeley.

- **Product spec:** [`handdown-prd-v1.0.md`](./handdown-prd-v1.0.md)
- **Setup, migrations, and deploy:** [`SETUP.md`](./SETUP.md)

## Stack

Next.js 16 (App Router, TypeScript, Turbopack) · Tailwind CSS v4 · Supabase
(Postgres + Auth + Storage + Realtime) · TanStack Query · Zod · deployed on
Vercel.

## Quick start

```bash
npm install
npm run dev        # http://localhost:3000
```

New project? Follow [`SETUP.md`](./SETUP.md) — it covers the migrations, auth
configuration, and the deploy.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Local dev server |
| `npm run verify` | Lint + typecheck + production build. Must be clean before every deploy. |
| `npm run db:check` | Confirms the migrations have been applied |
| `npm run test:db` | The full database suite, in order |
| `npm run test:hardening` | Attempts each security bypass; every one must be refused |
| `npm run db:seed` | Re-seeds demo profiles and listings |

The `test:*` scripts run against the **live** Supabase project and clean up
after themselves. They are the app's only test suite; wiring them into CI
against a staging project is the next step (PRD §13).

## Project layout

```
app/                    # routes (App Router)
  (tabs)/               # auth-gated tab group: campus, nearby, moving, chats
  listings/             # detail, create, edit
  profile/              # own, public, edit, your listings, saved
  auth/callback/        # email confirmation, magic links, OAuth land here
  api/conversations/    # the one operation that needs to be atomic
components/
  ui/                   # the primitive layer — every button, field, card
  icons.tsx             # every icon, one size and stroke convention
lib/
  supabase/             # browser + server clients, session-refresh helper
  types.ts              # shared types (mirror the DB)
  listings.ts           # feed query + keyset pagination, shared server/client
  profiles.ts           # profile column lists (email is not readable)
  use-realtime-channel.ts  # subscription with reconnect + catch-up
supabase/migrations/    # SQL schema, RLS, policies — source of truth
scripts/                # verification scripts run against the live project
```

## Conventions

- **Styling goes through tokens.** `app/globals.css` defines every colour;
  components use `bg-surface`, `border-hairline`, `text-danger` and never a raw
  Tailwind palette shade.
- **Anything that looks like a button comes from `components/ui`.** Adding a
  one-off `className="rounded-full bg-brand …"` is the thing this layer exists
  to prevent.
- **Reads happen in Server Components; writes happen in Server Actions.** RLS at
  the database is the actual authorization — the UI is never the only check.
- **Never `select('*')` on `profiles`.** Migration 0002 makes `email`
  unreadable, so `*` fails. Use the constants in `lib/profiles.ts`.

## Build status

Built in phases (PRD §11), each verified against its acceptance criteria.

| Phase | Status | Goal |
|---|---|---|
| 0 — Scaffold | ✅ | App runs locally, Supabase wired |
| 1 — Data & Auth | ✅ | Migration, login, auth-gated shell, seed |
| 2 — Browse | ✅ | Campus feed, keyset infinite scroll, search |
| 3 — Sell | ✅ | Create/edit/soft-delete listings + image upload |
| 4 — Detail & Profiles | ✅ | Listing detail, save/share, profiles |
| 5 — Chats | ✅ | Conversations + Realtime messaging |
| 6 — Moving & Nearby | ✅ | Service tiers, region-filtered feed |
| 7 — Polish & Ship | ✅ code | Hardening, UI layer, error boundaries, PWA, `.edu` gate |
| 8 — Deploy | ⬜ | Migrations 0002/0003, Supabase auth config, Vercel |
| 9 — After launch | ⬜ | Monitoring, error reporting, CI |

Phase 8 needs dashboard access, so it is on you — [`SETUP.md`](./SETUP.md) walks
through it.

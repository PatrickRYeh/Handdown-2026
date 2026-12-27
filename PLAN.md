# Handdown: Rebuild-to-Production Plan

> **Spec:** [`handdown-prd-v1.0.md`](./handdown-prd-v1.0.md), the source of truth for *what* to build.
> **This file:** *how* and *when*: the order, the timeline, and the production work the PRD leaves out.
> **Reference build:** git tag `v0-mvp`, the first build. Optional reference, not a style to preserve. Read a file with `git show v0-mvp:<path>`.
> **Timeline:** ~4 weeks of build + 1 week of closed beta. **Target: live before UC Berkeley spring instruction begins (mid/late January 2027; confirm the date).**

---

## 1. Where we're starting from

The v0 build reached "code complete" on PRD Phases 0–7 in about 10 days (Aug 26 – Sep 4). **It never went to production.** Its README lists Phase 8 (Deploy) and Phase 9 (After launch) as not done. Migrations `0002`/`0003` were never applied to the live project, auth was never configured for production, and there was no CI. The only tests were scripts run by hand against the live database.

So the code wasn't the hard part. The schedule slipped at deployment and operations. This plan changes three things:

1. **Deploy on day 1.** Every phase ends with the work live on a Vercel preview backed by a staging database. Launch day is a promotion, not a first deploy.
2. **Bake the hardening in from the first migration.** v0 found 13+ security and correctness problems (S1–S4, C1–C9) and fixed them in a later pass. Each fix goes into the phase where its feature is built (see §5).
3. **Tests run in CI from Phase 1.** RLS and security tests run against a local Supabase stack, not the live project. A policy that hasn't been tested by trying to break it doesn't count as tested.

### How to use the v0 build

- v0 is **optional reference**, kept only as the git tag `v0-mvp`. When a phase touches something v0 already solved, it can be worth a look. Nothing has to be kept.
- Files most worth a look (they encode hard-won fixes):
  - `lib/use-realtime-channel.ts`: Realtime with status, backoff, and catch-up on reconnect (C2)
  - `lib/image-upload.ts`: client compression, uploader-keyed paths, orphan cleanup
  - `lib/listings.ts`: one shared keyset-pagination query for server and client
  - `components/ui/relative-time.tsx`: hydration-safe relative time (C4)
  - `supabase/migrations/0001–0003`: the schema, merged and improved (see Phase 1)
  - `scripts/test-hardening.mjs`: the "attempt every bypass" approach, rewritten as CI tests
  - `app/globals.css`: the design tokens (brand `#6222B1` / `#8B5CF6`)
- Not ported: the `.env.local` keys (rotated, see Phase 0), the demo accounts, and the picsum seed listings.
- There is no archive folder in the working tree.

---

## 2. Decisions to make before Phase 0

Each has a default. If you're happy with the default, there's nothing to do.

| # | Decision | Default (recommended) | Why it matters |
|---|---|---|---|
| D1 | Supabase projects | **New, clean projects for both staging and production.** The v0 project is retired. Local development uses `supabase start` (Docker). | The v0 project has a hand-pasted, partially migrated schema and demo accounts whose password is in the public repo. |
| D2 | Signup gate | **`@berkeley.edu` only** for launch (PRD §8 allows either) | v1 is single-campus. "Any `.edu`" lets other schools' students into a Berkeley-only feed. Easy to widen later. |
| D3 | Domain | **`handdown.app`** (chosen 2026-12-25, not bought yet) | Needed for auth redirect URLs and the email sender domain. |
| D4 | Hosting tiers | Supabase **Pro** ($25/mo) and Vercel **Pro** ($20/mo) **at launch**. Free tiers until then. | Free Supabase projects pause after a week of inactivity and have limited backups. Vercel Hobby is for non-commercial use only, and the Moving tab advertises paid services. Verify current terms on both pricing pages. |
| D5 | UI components | **shadcn/ui** (per PRD), themed with v0's tokens | v0 hand-built its own primitives. shadcn gives the same thing with accessible dialogs and selects out of the box. |
| D6 | Message notifications | **Add a minimal email notification** ("You have a new message about *Desk*"), at most one per conversation per hour | **Declined for v1 (2026-12-25).** Without it, a seller only learns a buyer messaged them by opening the app. For a marketplace that's the main reason listings go cold. About 1 day of work. |
| D7 | Trust & safety | **Add Report listing/user + Block user + a "meet in public" tip in chat** | **Approved for v1 (2026-12-25).** Strangers meet in person to trade, and you need a way to act on bad actors on day 1. About 1–1.5 days of work. |

---

## 3. Timeline at a glance

Days are focused working days. Dates assume a start on **Mon Dec 28**, skip Jan 1, and should shift with your actual availability.

| Week | Days | Phase | Ships to staging | PRD ref |
|---|---|---|---|---|
| 1 | 1–2 | **0 — Foundation**: scaffold, CI, Vercel, Supabase CLI, envs | "hello" page on a preview URL, CI green | §11 P0 |
| 1 | 3–5 | **1 — Data & Auth**: consolidated migration, RLS tests, login, `.edu` gate, SMTP | Sign up → confirm email → land in the app | §4, §8, P1 |
| 2 | 6–7 | **2 — Browse**: tab shell, Campus feed, keyset scroll, search | Seeded feed on staging | §6.1–6.2, P2 |
| 2 | 8–10 | **3 — Sell**: create/edit/soft-delete, photo upload, mark sold | Publish from a phone | §6.4–6.6, P3 |
| 3 | 11–12 | **4 — Detail & Profiles**: carousel, save/share, saved page, profiles | Full listing → seller → profile loop | §6.3, §6.7, P4 |
| 3 | 13–15 | **5 — Chats**: get-or-create, list, thread, optimistic send, Realtime | Two-phone conversation | §7, P5 |
| 4 | 16 | **6 — Moving & Nearby** | All four tabs real | §6.8–6.9, P6 |
| 4 | 17–18 | **7 — Polish**: PWA, a11y audit, skeletons, error boundaries, E2E suite | Installable app, E2E green | §9, P7 |
| 4 | 19–20 | **8 — Production readiness**: prod project, domain, Sentry, legal, safety, ops | Production deploy behind invite | *(not in PRD)* |
| 5 | 21–25 | **9 — Closed beta → Launch** | 15–30 students, then public | *(not in PRD)* |

**Buffer:** Phase 5 (Chats) and Phase 8 (Ops) are the most likely to overrun. If you fall more than 2 days behind, cut in this order: Nearby sort polish → pull-to-refresh on desktop. **Never cut** RLS tests, the `.edu` gate, error reporting, or report/block.

---

## 4. Working rules (every phase)

- **One phase per Claude Code session.** Use the PRD's prompt pattern (§11): *"We're on Phase N of the Handdown PRD and PLAN.md. Build only Phase N. Then list exactly how I verify it, and stop."*
- **Next.js 16 is not the Next.js in anyone's training data.** Before writing code in a phase, read the relevant guide in `node_modules/next/dist/docs/` (`proxy.ts`, not `middleware.ts`; async `cookies()`/`params`; caching defaults).
- **Definition of done for every phase** = the PRD §12 criteria **plus**: CI green (lint, typecheck, build, tests), deployed to a staging preview, verified on a real phone, and the PLAN.md checklist ticked.
- **Schema changes go through migrations only**, using `supabase migration new` and then `supabase db push`. Nobody pastes SQL into the dashboard, including you. That's how v0's live database drifted from its repo.
- **Branch per phase** (`phase-3-sell`), PR into `main`. Vercel gives each PR its own preview URL.
- **Every RLS policy ships with a test that tries to break it.**

---

## 5. Phases

### Phase 0 — Foundation (days 1–2)

**Build**
- [x] `create-next-app@latest` (TypeScript, Tailwind, App Router, Turbopack, ESLint), with `CLAUDE.md` pointing to `PLAN.md` and the PRD.
- [x] Keep the repo free of v0 files (tag `v0-mvp` instead of an archive folder).
- [x] `shadcn init`, themed with the brand purple.
- [x] Supabase CLI: `supabase init`, a local stack (Colima instead of Docker Desktop, to save memory), and `supabase link` to `handdown-staging`. CLI commands target the **local** database unless given `--remote`.
- [x] Create the staging project and fill in `.env.local` (`.env.example` is committed with no values). v0 project retired.
- [x] Vercel project linked to the GitHub repo. Env vars set for Preview (→ staging), confirmed by a real signup on the Phase 1 preview. Production values wait until Phase 8.
- [x] GitHub Actions CI on every PR: `npm ci` → lint → typecheck → build. Add a test job in Phase 1.
- [x] Add `npm run verify` (lint + typecheck + build).

**Done when:** PRD §12 P0 is met, **and** a PR shows a green CI check with a Vercel preview link.

---

### Phase 1 — Data & Auth (days 3–5)

**Build: one consolidated migration** (`supabase/migrations/<ts>_init.sql`), starting from v0's 0001 + 0002 + 0003 with these changes:
- [x] All PRD §4.1 tables and enums, plus the indexes and `updated_at` triggers from v0.
- [x] **Drop `email` from `profiles`** (deviation from PRD §4.1). It already lives in `auth.users`. v0 had to hide it with column-level grants (S2), which made `select('*')` on `profiles` fail everywhere. Not storing it removes the whole class of bug. Keep column-level `UPDATE` grants so users can't edit their own `rating`/`campus`.
- [x] Conversations unique index uses `nulls not distinct` (v0).
- [x] **Signup trigger with the campus gate** (v0 0003, narrowed to `berkeley.edu` per D2). Raising in the trigger aborts the whole signup, so no half-created accounts.
- [x] Storage buckets + **uploader-keyed paths** `listing-images/{uid}/{listing_id}/{uuid}.jpg` and `avatars/{uid}.jpg` (S1; deviation from PRD §4.3, because photos upload before the listing row exists).
- [x] Rate-limit triggers on messages (30/min) and listings (20/hr) (S3).
- [x] `pg_trgm` index on `listings.title` + the `unread_counts()` RPC (C9; PostgREST's 1000-row cap silently broke client-side counting).
- [x] **New:** a `messages` AFTER INSERT trigger (security definer) that sets `conversations.last_message`/`last_message_at`. This replaces v0's separate client-issued update, which could fail half-way or be spoofed.
- [x] Realtime publication on `messages` and `conversations`.
- [x] `supabase/seed.sql` for **local only** (two demo users + ~45 listings, enough for 3 scroll pages). Never runs against staging or production.
- [x] **Also closed (v0 gaps):** the seller must own the listing, message text can't be edited, conversations can't be rewritten, `created_at` can't be faked, and the email gate also covers later email changes.

**Build: auth**
- [x] `lib/supabase/{client,server,middleware}.ts` + `proxy.ts`. Clients are created per request, never at module scope (PRD §8).
- [x] `/login`: email/password and magic link. Google sign-in is **after launch** (decided 2026-12-25). Signup shows a "check your email" state, and errors come back in plain language.
- [x] `/auth/callback` route for confirmation, magic link, and OAuth (v0 had to add this late).
- After launch: Google sign-in. Pass `hd=berkeley.edu` as a hint; the trigger remains the real gate.
- [x] Auth-gated `(tabs)` layout using `auth.getUser()` server-side.
- [ ] **Custom SMTP (Resend or Postmark) on staging now.** Supabase's built-in email is rate-limited to a handful per hour and may only deliver to your own team's addresses, so real students would never get their confirmation link. Check current limits in the Supabase docs. **Blocked on buying the domain.** Then run `npx supabase config push` to install our email templates, which the free plan refuses without custom SMTP. Until then staging uses Supabase's default emails, whose links only work in the browser that requested them.
- [x] Supabase Auth settings on staging: confirm email on, min length 8, redirect URLs for localhost + previews. Leaked-password protection needs the Pro plan, so it moves to Phase 8.

**Build: tests (CI)**
- [x] CI job: `supabase start` → apply migrations → run the RLS/security suite → `supabase stop`.
- [x] Port `test-hardening.mjs` as real tests (Vitest + supabase-js). Each one is an attempt that must be **refused**: read another user's saved listings, edit someone else's listing, upload into another user's storage folder, send a message into a conversation you're not in, mark your own sent message read, sign up with `@gmail.com`, exceed rate limits.

**Done when:** PRD §12 P1 is met, **and** the security suite is green in CI, **and** a real `@berkeley.edu` signup on staging receives its email within a minute.

---

### Phase 2 — Browse (days 6–7)

- [x] Tab bar (Campus / Nearby / Moving / Chats), active tab in brand purple, safe-area aware.
- [x] Campus feed: Server Component first page, then TanStack Query infinite scroll through **one shared query module** (port `lib/listings.ts`). Keyset cursor `(created_at, id)`, 20 per page, loading guard.
- [x] Feed cache key is exported so mutations can invalidate it (C1: v0 showed a stale feed after publishing). The first page is passed with `HydrationBoundary`, so a fresh server render wins (v0's `initialDataUpdatedAt` is ignored once the cache has data).
- [x] Listing card using `next/image`. `remotePatterns` allows **only** the Supabase host in production (S4).
- [x] Search (title `ilike` via the trigram index) + category filter. Refresh control resets to the top.
- [x] Vitest unit tests for `lib/format.ts` (price, class year, relative time).

- The Sell button arrives with Phase 3, since it has nowhere to go yet. The listing page shows only the basics until Phase 4.

**Done when:** PRD §12 P2 is met, **and** a pagination test proves 45 seeded rows come back as exactly 45 unique rows across pages.

---

### Phase 3 — Sell (days 8–10)

- [x] Create Listing: dropzone (1–10 photos), client compression to ≤1600px JPEG, upload to uploader-keyed paths, **one Zod schema shared by client and server** (PRD §8).
- [x] Create Server Action: insert listing + images + `thumbnail_url` in one call. **Prefer a Postgres function** so a failure leaves nothing behind. Clean up orphaned uploads on failure (v0 `lib/image-upload.ts`).
- [x] Your Listings: thumbnail rows, edit/delete, confirm dialog, empty and loading states.
- [x] Update Listing: prefilled, diff-only submit, add/remove/reorder photos.
- [x] Soft delete (`status='deleted'`).
- [x] **Mark as sold / relist** (C5: v0 found sellers could otherwise only retire an item by deleting it). This reuses the existing `status` enum, so it's within PRD scope.
- [x] Invalidate the feed cache after create/update/delete/sold (C1).

- Photos are stored as **paths** (`image_path`, `thumbnail_path`), not URLs, so the database can refuse files the seller didn't upload. A trigger keeps the thumbnail in step with the first photo.
- Every photo is redrawn in the browser, which strips GPS data. One that can't be redrawn is refused, never uploaded as it is.
- Next.js keeps visited pages alive in the background (`cacheComponents`). **Any form must reset itself after saving**, or it reopens with old values. See `ListingForm`.

**Done when:** PRD §12 P3 is met, **and** a listing published **from a phone camera roll** appears on the feed immediately, **and** the RLS suite covers editing and deleting another user's listing.

---

### Phase 4 — Detail & Profiles (days 11–12)

- [x] Listing detail: carousel with dots, price/title/description, seller card → `/profile/[uid]`, back button.
- [x] Action bar: composer prefilled `"Still selling? I'm interested :)"`, **Bid** = prefilled offer message, Save, Share (Web Share API → copy-link fallback). Send is wired up in Phase 5.
- [x] **Saved listings page** `/profile/saved` (C6: v0 found that Save wrote rows nothing ever read).
- [x] `/profile` (own, editable: name, class year, major, region, avatar upload) and `/profile/[uid]` (public).
- [x] Ratings display is a stub (PRD §6.7).
- [x] Sold listings stay viewable with a "Sold" badge, so conversations keep their context.

- Profile pictures follow the same rule as listing photos: `avatar_path` must be in the owner's own folder, and each upload gets a new file name.
- The Send button (`components/message-composer.tsx`) is switched off with a "coming soon" note until Phase 5 connects it.

**Done when:** PRD §12 P4 is met.

---

### Phase 5 — Chats (days 13–15)

- [x] `POST /api/conversations`: Zod body `{listing_id, initial_message}`. **The seller is derived from the listing, never taken from the client.** (The PRD contract includes `seller_uid` in the body; v0 rightly ignored it.) Refuse self-messaging. Idempotent via the unique index plus a re-select on conflict. Port v0's route handler, now simpler because the trigger maintains `last_message`.
- [x] `/chats` list: server-rendered, unread counts via `unread_counts()`, initials avatars, 40×40 listing thumbnail, 50-char preview, relative time (hydration-safe, C4), tinted unread rows, empty state copy from PRD §7.2.
- [x] `/chats/[id]` thread: oldest-to-newest, auto-scroll, load older 50 at a time with a `before` cursor, sent/received bubble styles, "Read" indicator, sticky composer, **optimistic send with revert + toast on error**, debounced mark-read.
- [x] Realtime through the ported `use-realtime-channel.ts` (C2): show connection status, back off and retry, **catch up on missed messages after reconnect**, set the socket's auth to the user's JWT (otherwise RLS drops every event).
- [x] Tab-bar unread badge.
- [x] D7: "Meet in a public place on campus" tip pinned at the top of each new thread.

- Starting a chat is one Postgres function, `start_conversation`, called from the browser, instead of `POST /api/conversations`. The database already checks who may do what, so a route in between added nothing.
- Messages get their id in the browser, so trying again after a lost reply can't post one twice.
- A message that fails stays in the chat with "Try again" and "Remove", instead of disappearing with a toast, so nothing typed is lost.
- One live connection serves the whole app (`components/live-updates.tsx`). After 10+ seconds in the background it is replaced, because it can look open but be dead.
- [ ] Still to do by hand: the two-phone test below.

**Done when:** PRD §12 P5 is met on **two physical phones on cellular data**, **and** a lock-the-phone-for-2-minutes test shows missed messages appearing on unlock.

---

### Phase 6 — Moving & Nearby (day 16)

- [x] Moving: three tiers (Door-to-Door, Full Extraction, Heavy Duty) with "Coming soon" CTAs. Optional: a "Notify me" button that writes to a `moving_interest` table, which is cheap demand validation for the future mover marketplace.
- [x] Nearby: the same feed component filtered to the user's `campus_region`. Prompt users to set a region if it's empty.

- Prices on Moving are v0's estimates. **Confirm them before launch.**
- To see demand, open the `moving_interest` table in the Supabase dashboard: one row per person per service.
- "Somewhere else" can't be browsed on Nearby, because it isn't one place. Those people are asked to pick an area.

**Done when:** PRD §12 P6 is met, and no template content remains.

---

### Phase 7 — Polish (days 17–18)

- [ ] PWA: manifest, icons (port v0's `public/icons`), standalone display, safe areas. Test Add to Home Screen on iOS Safari + Android Chrome.
- [ ] `error.tsx` per route group, `global-error.tsx`, `not-found.tsx` with "Go home", and skeletons for the feed, detail, chats, and your listings.
- [ ] Accessibility: run axe/Lighthouse on every route and fix to zero critical issues. Check aria-labels, focus order (input → send → back), purple-on-white contrast, and image alt text.
- [ ] **Playwright E2E suite in CI** (against local Supabase), five specs: signup gate · publish with photos · browse + search · message seller twice → one conversation · two-user realtime message.
- [ ] Lighthouse mobile performance ≥ 85 on `/campus` and `/listings/[id]`.

**Done when:** PRD §12 P7 is met, and the E2E suite is green in CI.

---

### Phase 8 — Production readiness (days 19–20) *(not in PRD)*

**Infrastructure**
- [ ] Create the **production** Supabase project (D1) and run `supabase db push`. **No seed data.**
- [ ] Production Auth config: Site URL = domain, redirect URLs, confirm email on, leaked-password protection, custom SMTP with SPF/DKIM on your domain, branded email templates.
- After launch: Google OAuth consent screen moved to **Production** (requires privacy policy + terms URLs).
- [ ] Domain on Vercel. Production env vars point at the prod Supabase. Double-check that nothing secret has a `NEXT_PUBLIC_` prefix.
- [ ] Upgrade tiers per D4. Turn on backups and **do one practice restore into staging**. Set a Supabase spend cap and Vercel usage alerts.

**Observability**
- [ ] Sentry (Next.js SDK) for client, server, and edge, with source maps uploaded. Replace v0's `console.error`-only error view.
- [ ] Vercel Analytics (page views only, privacy-friendly) + an uptime check on `/` and `/login`.

**Trust, safety & legal**
- [ ] Terms of Service + Privacy Policy pages, linked from signup. Use a reputable template and have someone review it. Not legal advice.
- [ ] D7: `reports` table + "Report" on listings/profiles, `blocks` table enforced in RLS (blocked users can't message you), and an admin view that is just a saved SQL query or a Supabase dashboard filter (no admin UI in v1).
- [ ] Account deletion from Profile: soft-delete the user's listings, anonymize their profile, keep conversations readable for the other party.
- D6 (new-message emails) is **not in v1**, decided 2026-12-25.

**Security pass**
- [ ] Run `/security-review` on the full codebase. Run Supabase's **Security Advisor** and **Performance Advisor** on prod and fix every error.
- [ ] Re-run the full RLS/security suite against **staging** (not just local) to catch any config drift.

**Done when:** a production deploy is green on the real domain, a fresh `@berkeley.edu` signup works end-to-end there, Sentry receives a test error, and a backup restore has been rehearsed.

---

### Phase 9 — Closed beta → Launch (week 5) *(not in PRD)*

- [ ] Invite 15–30 Berkeley students (friends, a dorm floor, a club). Ask each to post at least one real item and message at least one seller.
- [ ] Daily: triage Sentry, read reports, and fix the top issues. Don't add features this week.
- [ ] Track the numbers that matter: signups → first listing, listings → first message, messages that get a reply within 24h.
- [ ] Launch checklist: Sentry quiet for 48h · no open P0/P1 bugs · backups verified · demo/test accounts deleted · support contact on the site · go/no-go.
- [ ] **Launch** before spring instruction begins. Post in campus channels with a seed of real listings already live (an empty marketplace on day 1 is the most common failure).

---

## 6. Known PRD deviations (intentional)

| PRD says | Plan does | Reason |
|---|---|---|
| §4.1 `profiles.email` | Not stored; read from `auth.users` | Removes the S2 email-leak class of bug |
| §4.3 `listing-images/{listing_id}/{position}.jpg` | `listing-images/{uid}/{listing_id}/{uuid}.jpg` | Photos upload before the listing exists; ownership has to key on the uploader (S1) |
| §5.3 body includes `seller_uid` | Seller derived from the listing server-side | Never trust the client for who receives a conversation |
| §5.3 send updates `last_message` | A DB trigger maintains it | Atomic, not spoofable |
| §8 `.edu` **or** UCB domains | `berkeley.edu` only (D2) | Single-campus v1 |
| §13 Future: reports | Minimal version in v1 (D7) | Approved 2026-12-25; launch-critical for a live marketplace |

## 7. Top risks

| Risk | Mitigation |
|---|---|
| Deployment/ops stalls again (what happened to v0) | Deploy from day 1; Phase 8 is scheduled time, not "after" |
| Confirmation emails don't arrive | Custom SMTP in Phase 1, tested with a real Berkeley inbox |
| Realtime silently drops on phones | Ported reconnect + catch-up hook; tested on cellular with screen-lock |
| Schema drift between local, staging, and prod | CLI migrations only; no dashboard SQL |
| Empty marketplace at launch | Beta users seed real listings during week 5 |
| Holiday / semester schedule pressure | Buffer cut-list in §3; launch date is a target, quality gates are not negotiable |

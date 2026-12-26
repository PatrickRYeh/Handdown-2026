# Handdown — Setup & Deploy

Everything the code cannot do for itself. Work top to bottom; each section ends
with a command that tells you whether it worked.

---

## Run it locally

```bash
npm install
npm run dev          # http://localhost:3000
```

Sign in with a seeded demo account:

| Account | Email | Password |
|---|---|---|
| Seller | `jamie.demo@berkeley.edu` | `handdown-demo-123` |
| Buyer | `sam.demo@berkeley.edu` | `handdown-demo-123` |

> **Delete both accounts before launch.** They are convenient for two-account
> testing and are exactly the kind of thing that gets forgotten.

---

## 1. Apply the database migrations

Migrations live in `supabase/migrations/` and are the source of truth for the
schema. Run them **in order**, once each: Supabase → **SQL Editor** → **New
query** → paste the whole file → **Run**.

| File | What it does | Status |
|---|---|---|
| `0001_init.sql` | Tables, enums, RLS, signup trigger, storage buckets, Realtime | Applied |
| `0002_hardening.sql` | Storage path ownership, private emails, rate limits, search index, unread-count RPC | **Run this** |
| `0003_edu_gate.sql` | `.edu`-only signup, enforced at the database | **Run this** |

Then prove they took effect:

```bash
npm run db:check        # confirms tables + the 0002 RPC exist
npm run test:hardening  # ATTEMPTS each bypass; every one must be refused
```

`test:hardening` is the important one. It tries to read another user's email,
overwrite someone else's avatar, delete their photos, flood messages, and sign
up with a Gmail address. Before `0002`/`0003` all of those succeed.

> **The app depends on `0002`.** Unread badges in Chats call the
> `unread_counts()` function it creates, and photo uploads use the
> `{uid}/{listing_id}/…` storage path its policies expect.

---

## 2. Configure Supabase Auth

Supabase → **Authentication**.

1. **Sign In / Providers → Email**: enabled, and **Confirm email ON**.
   (It was off for early local testing. The app now has
   `/auth/callback` to receive the confirmation link, and the signup form shows
   a "check your email" state, so turning it on no longer breaks signup.)
2. **Providers → Google**: enable it, paste your Google OAuth client ID and
   secret, and copy the callback URL Supabase shows into the Google Cloud
   console as an authorized redirect URI.
3. **URL Configuration**:
   - **Site URL** → your production domain.
   - **Redirect URLs** → add each of:
     - `http://localhost:3000/auth/callback`
     - `https://<your-domain>/auth/callback`
     - `https://<your-vercel-project>-*.vercel.app/auth/callback` (previews)
4. **Policies → Password**: turn on **leaked password protection**, and set the
   minimum length to 8 to match the signup form.

---

## 3. Environment variables

`.env.local` locally, and the same set in Vercel → **Settings → Environment
Variables**. `.env*` is gitignored, so nothing carries over on its own.

| Variable | Value | Exposed to the browser |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<project>.supabase.co` | yes |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_…` (or `anon`) | yes |
| `SUPABASE_SECRET_KEY` | `sb_secret_…` (or `service_role`) | **no — server only** |
| `NEXT_PUBLIC_DEFAULT_CAMPUS` | `ucberkeley` | yes |
| `NEXT_PUBLIC_SITE_URL` | `https://<your-domain>` (production only) | yes |

> **Check the secret key twice.** Any variable prefixed `NEXT_PUBLIC_` is
> compiled into the JavaScript every visitor downloads. Prefixing
> `SUPABASE_SECRET_KEY` would publish full admin access to your database.

---

## 4. Deploy to Vercel

```bash
npm run verify       # lint + typecheck + production build; must be clean
git push
```

1. [vercel.com](https://vercel.com) → sign in with GitHub → **Add New →
   Project** → import `PatrickRYeh/Handdown-2026`.
2. Leave the framework preset and build command alone — Next.js is detected.
3. Add the five environment variables from section 3.
4. Deploy. Every later `git push` to `main` redeploys automatically.
5. Go back to section 2 and add the real production URL to Supabase's redirect
   list, if you had not yet.

---

## 5. Verify the deploy

Scripted — all must exit green:

```bash
npm run verify       # lint, typecheck, build
npm run test:db      # every database + RLS + Realtime check, in order
```

By hand, on a phone, with two accounts:

- **Auth** — a Gmail address is refused at signup; a `.edu` signup emails a
  confirmation link; the link signs you in and a profile row exists.
- **Browse** — the feed loads with no flash; scrolling past 20 items loads more
  with no duplicates or gaps; pull-to-refresh returns to the top; search narrows.
- **Sell** — publish with 3 photos from the camera roll. The listing appears on
  the feed **immediately**. Check this one hardest.
- **Ownership** — as the second account, confirm you cannot open the edit form
  or delete the first account's listing.
- **Chats** — press Send twice on a listing: exactly one conversation. Messages
  appear on the second device with no refresh. Opening a thread clears its badge.
- **Resilience** — a nonsense URL shows the not-found page; airplane mode
  mid-scroll shows a retry, not a white screen.
- **Install** — Add to Home Screen on iOS Safari and Android Chrome: the icon is
  the purple H, it opens without browser chrome, and the tab bar clears the home
  indicator.

---

## 6. Before you share the link

- Delete the two demo accounts and the seeded picsum listings.
- Enable daily backups (Supabase free tier keeps 7 days) and note the restore
  steps somewhere you will find them again.
- Set a Supabase spend cap and a Vercel usage alert.
- Add error reporting (Sentry's Next.js SDK) — right now a client crash only
  reaches the browser console.

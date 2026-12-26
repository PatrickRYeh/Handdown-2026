@AGENTS.md

# Handdown

- `PLAN.md` is how and when: phases, checklists, working rules. `handdown-prd-v1.0.md` is what to build. Read both before starting a phase, and build one phase at a time.
- The first build is kept only in git, under the tag `v0-mvp`. Use it as optional reference: `git show v0-mvp:lib/listings.ts`.
- Run `npm run verify` (lint, typecheck, build) before calling work done.
- Database changes go through `supabase migration new` only, never dashboard SQL.

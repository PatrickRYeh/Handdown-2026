# Handdown

A second-hand marketplace for UC Berkeley students. Next.js, Supabase, Vercel.

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev
```

### Local database

Needs `brew install colima docker` once.

```bash
npm run db:start   # dashboard at http://localhost:54323, test inbox at http://localhost:54324
npm run db:stop    # frees the memory again
npm run dev:local  # the app on the local database (npm run dev uses staging)
npm test           # security tests, always on the local database
```

Demo sign-in: `jamie@berkeley.edu`, password `local-demo-only`.

`npm run verify` runs lint, typecheck and build, the same checks as CI.

See [PLAN.md](./PLAN.md) for the roadmap and [handdown-prd-v1.0.md](./handdown-prd-v1.0.md) for the spec.

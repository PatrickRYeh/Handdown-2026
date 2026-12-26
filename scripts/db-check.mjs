// Quick health check: reads .env.local and confirms the DB migration ran.
// Usage: node scripts/db-check.mjs
import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

function loadEnv() {
  const env = {};
  const text = readFileSync(new URL('../.env.local', import.meta.url), 'utf8');
  for (const line of text.split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) env[m[1]] = m[2];
  }
  return env;
}

const env = loadEnv();
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const secret = env.SUPABASE_SECRET_KEY;

if (!url || url.includes('placeholder') || !secret) {
  console.error('❌ .env.local is missing real Supabase values.');
  process.exit(1);
}

const admin = createClient(url, secret, {
  auth: { persistSession: false },
});

const tables = [
  'profiles',
  'listings',
  'listing_images',
  'conversations',
  'messages',
  'saved_listings',
];

let ok = true;
for (const t of tables) {
  const { error } = await admin.from(t).select('*', { count: 'exact', head: true });
  if (error) {
    ok = false;
    console.log(`❌ ${t}: ${error.message}`);
  } else {
    console.log(`✅ ${t}`);
  }
}

if (!ok) {
  console.log(
    '\n⚠️  Some tables are missing. Run supabase/migrations/0001_init.sql in the Supabase SQL editor.',
  );
  process.exit(1);
}
console.log('✅ 0001_init — all tables present');

// ── 0002_hardening ──────────────────────────────────────────────────────────
// The app calls unread_counts() on every visit to /chats, so its presence is
// the cheapest reliable signal that 0002 ran.
const { error: rpcErr } = await admin.rpc('unread_counts');
const hardened = !rpcErr || !/does not exist/i.test(rpcErr.message);

console.log(
  hardened
    ? '✅ 0002_hardening — unread_counts() present'
    : '❌ 0002_hardening NOT applied — paste supabase/migrations/0002_hardening.sql into the SQL editor',
);

// 0003 can only be confirmed by attempting a non-.edu signup, which belongs in
// the test script rather than a health check that runs on every deploy.
console.log('ℹ️  0003_edu_gate — proved by `npm run test:hardening`');

console.log(
  hardened
    ? '\n🎉 Database looks good. Run `npm run test:hardening` to prove the policies actually hold.'
    : '\n⚠️  Apply the outstanding migration, then re-run.',
);
process.exit(hardened ? 0 : 1);

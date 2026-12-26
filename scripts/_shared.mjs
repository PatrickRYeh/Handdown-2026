// Shared setup for the verification scripts.
//
// Exists mainly so a flaky connection fails loudly. Previously a dropped
// request left `getUser()` returning null and the script died on
// "Cannot read properties of null (reading 'id')" twenty lines later, which
// reads like a bug in the app rather than a network blip.
import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

export const DEMO_PASSWORD = 'handdown-demo-123';
export const JAMIE = 'jamie.demo@berkeley.edu';
export const SAM = 'sam.demo@berkeley.edu';

export function loadEnv() {
  const env = {};
  const text = readFileSync(new URL('../.env.local', import.meta.url), 'utf8');
  for (const line of text.split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) env[m[1]] = m[2];
  }
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SECRET_KEY) {
    console.error('❌ .env.local is missing Supabase values. See SETUP.md.');
    process.exit(1);
  }
  return env;
}

export function adminClient(env) {
  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false },
  });
}

/** Sign in as a demo account, or exit with a message that says what happened. */
export async function signInAs(env, email, password = DEMO_PASSWORD) {
  const client = createClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    console.error(
      `❌ Could not sign in as ${email}: ${error?.message ?? 'no session returned'}`,
    );
    console.error(
      '   If this is a connection error, re-run — the Supabase edge can reset\n' +
        '   idle connections. If it persists, check the seed accounts still exist.',
    );
    process.exit(1);
  }
  return { client, uid: data.user.id };
}

/** Console reporter shared by every script. */
export function reporter() {
  let failures = 0;
  return {
    check(label, ok, detail = '') {
      console.log(`${ok ? '✅' : '❌'} ${label}${detail ? ` — ${detail}` : ''}`);
      if (!ok) failures++;
    },
    finish(successMessage) {
      console.log(
        failures === 0 ? `\n🎉 ${successMessage}` : `\n⚠️ ${failures} check(s) failed.`,
      );
      process.exit(failures === 0 ? 0 : 1);
    },
  };
}

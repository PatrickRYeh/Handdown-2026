'use server';

// Auth actions (PRD §8). Sign-in methods: email + password, magic link, and
// Google. Signup is gated to .edu addresses.
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { getSiteUrl } from '@/lib/site-url';

export type AuthState = {
  error: string | null;
  /** Non-error feedback, e.g. "we emailed you a link". */
  notice?: string | null;
};

/**
 * Campus gate (PRD §8). Any US university address qualifies; the launch campus
 * is enforced separately by the `campus` column. The same rule is repeated as a
 * trigger in migration 0003 so it holds even if this check is bypassed.
 */
const EDU_EMAIL = /^[^@\s]+@([^@\s]+\.)?edu$/i;

const email = z
  .string()
  .trim()
  .toLowerCase()
  .email('Enter a valid email address.');

const eduEmail = email.refine((value) => EDU_EMAIL.test(value), {
  message: 'Use your university email address (must end in .edu).',
});

/**
 * Where to land after signing in. The proxy appends ?next=<path> when it turns
 * an unauthenticated visitor away, so they resume where they were headed. Only
 * same-origin paths are honoured — anything else would make this an open
 * redirect.
 */
function safeNext(value: FormDataEntryValue | null): string {
  const next = typeof value === 'string' ? value : '';
  return next.startsWith('/') && !next.startsWith('//') ? next : '/campus';
}

const credentials = z.object({
  email,
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

const signUpSchema = z.object({
  email: eduEmail,
  password: z.string().min(8, 'Password must be at least 8 characters.'),
  fullName: z.string().trim().min(1, 'Enter your name.').max(80),
});

export async function signIn(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const parsed = credentials.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const destination = safeNext(formData.get('next'));
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    // Supabase returns this when the account exists but is unconfirmed.
    if (error.message.toLowerCase().includes('not confirmed')) {
      return {
        error: 'Confirm your email first — check your inbox for the link we sent.',
      };
    }
    return { error: 'That email and password don’t match an account.' };
  }

  redirect(destination);
}

export async function signUp(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const parsed = signUpSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
    fullName: formData.get('fullName'),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const destination = safeNext(formData.get('next'));
  const siteUrl = await getSiteUrl();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      // full_name flows into raw_user_meta_data, which the handle_new_user()
      // trigger copies into the profiles row (migration 0001).
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: `${siteUrl}/auth/callback?next=${encodeURIComponent(destination)}`,
    },
  });
  if (error) {
    // The .edu trigger raises at the database; translate it back into the
    // message the user needs rather than leaking "Database error".
    if (error.message.toLowerCase().includes('database error')) {
      return { error: 'Use your university email address (must end in .edu).' };
    }
    return { error: error.message };
  }

  // With email confirmation ON (the production setting) signUp returns a user
  // but no session. Redirecting to /campus here would bounce off the auth gate
  // and dump the user back on /login with no explanation.
  if (!data.session) {
    return {
      error: null,
      notice: `Check ${parsed.data.email} for a confirmation link to finish signing up.`,
    };
  }

  redirect(destination);
}

export async function sendMagicLink(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const parsed = eduEmail.safeParse(formData.get('email'));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const destination = safeNext(formData.get('next'));
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data,
    options: {
      emailRedirectTo: `${await getSiteUrl()}/auth/callback?next=${encodeURIComponent(destination)}`,
      // Magic links sign in existing users only; new accounts go through
      // signup so the .edu rule and the name field both apply.
      shouldCreateUser: false,
    },
  });
  if (error) return { error: error.message };

  return {
    error: null,
    notice: `Check ${parsed.data} for a link to sign in. It expires in an hour.`,
  };
}

export async function signInWithGoogle(formData: FormData) {
  const destination = safeNext(formData.get('next'));
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${await getSiteUrl()}/auth/callback?next=${encodeURIComponent(destination)}`,
      queryParams: { prompt: 'select_account' },
    },
  });
  if (error || !data.url) redirect('/login?error=google');
  redirect(data.url);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/login');
}

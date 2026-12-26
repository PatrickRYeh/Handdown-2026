// Auth callback (PRD §8). Every emailed link and OAuth round-trip lands here:
// email confirmation, magic links, and Google. Without it, turning email
// confirmation on in Supabase breaks signup entirely — the link has nowhere to
// exchange its code for a session.
//
// `/auth` is already in the proxy's PUBLIC_PATHS, so this route is reachable
// while the visitor is still signed out.
import { NextResponse, type NextRequest } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get('code');
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type') as EmailOtpType | null;

  // Only ever redirect to a path on this origin — an open redirect here would
  // hand an attacker a link that looks like ours and lands somewhere else.
  const nextParam = searchParams.get('next') ?? '/campus';
  const next = nextParam.startsWith('/') && !nextParam.startsWith('//')
    ? nextParam
    : '/campus';

  const supabase = await createClient();

  // PKCE flow (email confirmation, OAuth).
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, origin));
  }

  // OTP flow (magic links, recovery).
  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (!error) return NextResponse.redirect(new URL(next, origin));
  }

  return NextResponse.redirect(new URL('/login?error=link', origin));
}

// Session-refresh helper run by proxy.ts on every request (PRD §8).
// It keeps the Supabase auth cookie fresh and (from Phase 1 on) redirects
// unauthenticated users away from protected routes.
import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

// Routes reachable without a session. Everything else requires auth.
//
// The PWA manifest and icons must be here: a browser fetches them before the
// user has signed in (and, on iOS, without the session cookie at all). Left
// gated, they 307 to /login, the fetch returns HTML, and "Add to Home Screen"
// silently falls back to a screenshot icon with the wrong name.
const PUBLIC_PATHS = [
  '/login',
  '/auth',
  '/manifest.webmanifest',
  '/icon.png',
  '/apple-icon.png',
];

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // IMPORTANT: getUser() must run to refresh the session token. Do not add code
  // between createServerClient and getUser() — it can cause random logouts.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  const isPublic = PUBLIC_PATHS.some(
    (p) => path === p || path.startsWith(`${p}/`),
  );

  if (!user && !isPublic) {
    // API routes get a status code, not a login page. A 307 to /login makes
    // fetch() resolve with an HTML body, so the client's `await res.json()`
    // throws a parse error instead of surfacing "you must be signed in".
    if (path.startsWith('/api/')) {
      return NextResponse.json({ error: 'You must be signed in.' }, { status: 401 });
    }
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    // Come back to whatever they were trying to reach once they sign in.
    if (path !== '/') url.searchParams.set('next', path);
    return NextResponse.redirect(url);
  }

  // Return supabaseResponse unchanged so refreshed cookies reach the browser.
  return supabaseResponse;
}

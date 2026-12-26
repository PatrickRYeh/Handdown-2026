import { headers } from 'next/headers';

/**
 * Absolute origin for building auth redirect URLs.
 *
 * Prefers NEXT_PUBLIC_SITE_URL (set this in Vercel to the production domain, so
 * a confirmation email opened days later still points at the right place), and
 * otherwise derives the origin from the incoming request — which is what makes
 * localhost and Vercel preview deployments work without configuration.
 */
export async function getSiteUrl(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/$/, '');

  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000';
  const proto =
    h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https');
  return `${proto}://${host}`;
}

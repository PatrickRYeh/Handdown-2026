import { LoginForm } from '@/components/login-form';

// Server component so the sign-in URL's params are read during the render that
// produces the HTML. Reading them with useSearchParams instead would opt the
// whole route out of prerendering (Next's CSR bailout) for no benefit.
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const { error, next } = await searchParams;

  // Only ever hand a same-origin path back to the form, so a crafted ?next=
  // can't turn our login screen into an open redirect.
  const safeNext =
    next && next.startsWith('/') && !next.startsWith('//') ? next : '/campus';

  return <LoginForm linkError={error ?? null} next={safeNext} />;
}

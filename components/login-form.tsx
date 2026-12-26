'use client';

// Sign-in / sign-up / magic-link form (PRD §8). Three modes over one form, so
// the field set changes without the user losing their place.
import { useActionState, useState } from 'react';
import {
  sendMagicLink,
  signIn,
  signInWithGoogle,
  signUp,
  type AuthState,
} from '@/app/login/actions';
import { Button, Field, Input } from '@/components/ui';

const initialState: AuthState = { error: null, notice: null };

type Mode = 'signin' | 'signup' | 'magic';

const COPY: Record<Mode, { title: string; submit: string; pending: string }> = {
  signin: { title: 'Welcome back', submit: 'Sign in', pending: 'Signing in…' },
  signup: {
    title: 'Create your account',
    submit: 'Sign up',
    pending: 'Creating account…',
  },
  magic: {
    title: 'Sign in with a link',
    submit: 'Email me a link',
    pending: 'Sending…',
  },
};

const ACTIONS = { signin: signIn, signup: signUp, magic: sendMagicLink };

export function LoginForm({
  linkError,
  next,
}: {
  linkError: string | null;
  next: string;
}) {
  const [mode, setMode] = useState<Mode>('signin');
  const [state, formAction, pending] = useActionState(ACTIONS[mode], initialState);
  const copy = COPY[mode];

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-8 px-6 py-12">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight text-brand">Handdown</h1>
        <p className="mt-1 text-sm text-muted">{copy.title}</p>
      </div>

      {linkError && !state.error && (
        <p
          role="alert"
          className="rounded-lg bg-danger-soft p-3 text-sm text-danger-strong"
        >
          {linkError === 'link'
            ? 'That link has expired or was already used. Request a new one below.'
            : 'Google sign-in didn’t complete. Try again, or use your email.'}
        </p>
      )}

      {/* key={mode} resets the action state when switching modes, so an error
          from signing in doesn't linger over the signup form. */}
      <form key={mode} action={formAction} className="flex flex-col gap-4">
        <input type="hidden" name="next" value={next} />

        {mode === 'signup' && (
          <Field label="Full name" htmlFor="fullName">
            <Input
              id="fullName"
              name="fullName"
              type="text"
              autoComplete="name"
              required
              placeholder="Jamie Chen"
            />
          </Field>
        )}

        <Field
          label="Email"
          htmlFor="email"
          hint={mode === 'signup' ? 'Must be a .edu address.' : undefined}
        >
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@berkeley.edu"
          />
        </Field>

        {mode !== 'magic' && (
          <Field label="Password" htmlFor="password">
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              required
              minLength={mode === 'signup' ? 8 : 6}
              placeholder="••••••••"
            />
          </Field>
        )}

        {state.error && (
          <p role="alert" className="text-sm text-danger">
            {state.error}
          </p>
        )}
        {state.notice && (
          <p role="status" className="rounded-lg bg-brand-soft p-3 text-sm text-brand">
            {state.notice}
          </p>
        )}

        <Button type="submit" size="lg" fullWidth loading={pending} className="mt-2">
          {pending ? copy.pending : copy.submit}
        </Button>
      </form>

      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-hairline" />
        <span className="text-xs text-muted">or</span>
        <span className="h-px flex-1 bg-hairline" />
      </div>

      <form action={signInWithGoogle}>
        <input type="hidden" name="next" value={next} />
        <Button type="submit" variant="outline" size="lg" fullWidth>
          <GoogleMark />
          Continue with Google
        </Button>
      </form>

      <div className="flex flex-col items-center gap-1 text-sm text-muted">
        <p>
          {mode === 'signup' ? 'Already have an account?' : 'Don’t have an account?'}{' '}
          <button
            type="button"
            onClick={() => setMode(mode === 'signup' ? 'signin' : 'signup')}
            className="font-medium text-brand hover:underline"
          >
            {mode === 'signup' ? 'Sign in' : 'Sign up'}
          </button>
        </p>
        <button
          type="button"
          onClick={() => setMode(mode === 'magic' ? 'signin' : 'magic')}
          className="font-medium text-brand hover:underline"
        >
          {mode === 'magic' ? 'Use a password instead' : 'Email me a sign-in link'}
        </button>
      </div>
    </main>
  );
}

function GoogleMark() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 48 48" aria-hidden>
      <path
        fill="#4285F4"
        d="M45.1 24.5c0-1.6-.1-3.2-.4-4.7H24v8.9h11.8c-.5 2.7-2 5-4.4 6.6v5.5h7.1c4.2-3.8 6.6-9.5 6.6-16.3z"
      />
      <path
        fill="#34A853"
        d="M24 46c6 0 11-2 14.6-5.3l-7.1-5.5c-2 1.3-4.5 2.1-7.5 2.1-5.8 0-10.6-3.9-12.4-9.1H4.3v5.7C7.9 41.1 15.4 46 24 46z"
      />
      <path
        fill="#FBBC05"
        d="M11.6 28.2c-.5-1.3-.7-2.7-.7-4.2s.3-2.9.7-4.2v-5.7H4.3C2.8 17 2 20.4 2 24s.8 7 2.3 9.9l7.3-5.7z"
      />
      <path
        fill="#EA4335"
        d="M24 10.8c3.3 0 6.2 1.1 8.5 3.3l6.3-6.3C35 4.1 30 2 24 2 15.4 2 7.9 6.9 4.3 14.1l7.3 5.7c1.8-5.2 6.6-9 12.4-9z"
      />
    </svg>
  );
}

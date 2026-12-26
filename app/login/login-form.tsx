"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { sendMagicLink, signIn, signUp } from "./actions";

const MODES = {
  signin: { title: "Welcome back", submit: "Sign in", action: signIn },
  signup: { title: "Create your account", submit: "Sign up", action: signUp },
  magic: { title: "Get a sign-in link by email", submit: "Email me a link", action: sendMagicLink },
};
type Mode = keyof typeof MODES;

export function LoginForm({ next, linkError }: { next: string; linkError: boolean }) {
  const [mode, setMode] = useState<Mode>("signin");
  const switchTo = (to: Mode, label: string) => (
    <Button type="button" variant="link" onClick={() => setMode(to)}>
      {label}
    </Button>
  );

  return (
    <>
      <p className="text-center text-muted-foreground">{MODES[mode].title}</p>
      {/* The key gives each mode a fresh form, so old errors don't carry over. */}
      <Fields key={mode} mode={mode} next={next} linkError={linkError} />
      <div className="flex flex-col items-center">
        {mode === "signup"
          ? switchTo("signin", "Already have an account? Sign in")
          : switchTo("signup", "New here? Create an account")}
        {mode === "magic"
          ? switchTo("signin", "Use a password instead")
          : switchTo("magic", "Forgot your password? Get a sign-in link")}
      </div>
    </>
  );
}

function Fields({ mode, next, linkError }: { mode: Mode; next: string; linkError: boolean }) {
  const { action, submit } = MODES[mode];
  const [state, formAction, pending] = useActionState(action, {});
  const error =
    state.error ??
    (linkError && !state.notice ? "That link has expired or was already used. Please request a new one." : null);

  if (state.notice) {
    return (
      <p role="status" className="rounded-lg bg-brand-soft p-4 text-center text-brand">
        {state.notice}
      </p>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      {mode === "signup" && (
        <div className="flex flex-col gap-2">
          <Label htmlFor="fullName">Full name</Label>
          <Input id="fullName" name="fullName" autoComplete="name" required maxLength={80}
            defaultValue={state.fullName} className="h-11 text-base md:text-base" />
        </div>
      )}
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">Berkeley email</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required placeholder="you@berkeley.edu"
          defaultValue={state.email} className="h-11 text-base md:text-base" />
      </div>
      {mode !== "magic" && (
        <div className="flex flex-col gap-2">
          <Label htmlFor="password">Password</Label>
          <Input id="password" name="password" type="password" required minLength={mode === "signup" ? 8 : undefined}
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            className="h-11 text-base md:text-base" />
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" disabled={pending} className="h-11 text-base">
        {pending ? "One moment…" : submit}
      </Button>
    </form>
  );
}

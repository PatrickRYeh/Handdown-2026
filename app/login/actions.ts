"use server";

import { redirect, RedirectType } from "next/navigation";
import type { AuthError } from "@supabase/supabase-js";
import { safeNext } from "@/lib/safe-next";
import { getSiteUrl } from "@/lib/site-url";
import { createClient } from "@/lib/supabase/server";
import { magicLinkSchema, signInSchema, signUpSchema } from "./schema";

/** `email` and `fullName` are handed back so an error doesn't empty the form. */
export type AuthState = { error?: string; notice?: string; email?: string; fullName?: string };

const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
};

const callbackUrl = async (form: FormData) =>
  `${await getSiteUrl()}/auth/callback?next=${encodeURIComponent(safeNext(form.get("next")))}`;

function explain(error: AuthError): string {
  switch (error.code) {
    case "invalid_credentials":
      return "That email and password don't match an account.";
    case "email_not_confirmed":
      return "Confirm your email first. Check your inbox for the link we sent.";
    case "weak_password":
      return "That password is too easy to guess. Try a longer one.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Too many attempts. Wait a few minutes and try again.";
    default:
      console.error("Auth error", error.code, error.message);
      return "Something went wrong. Please try again.";
  }
}

export async function signIn(_: AuthState, form: FormData): Promise<AuthState> {
  const input = signInSchema.safeParse(Object.fromEntries(form));
  const kept = { email: text(form, "email") };
  if (!input.success) return { ...kept, error: input.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(input.data);
  if (error) return { ...kept, error: explain(error) };
  // Replaces /login in the history, so the back button skips it.
  redirect(safeNext(form.get("next")), RedirectType.replace);
}

export async function signUp(_: AuthState, form: FormData): Promise<AuthState> {
  const input = signUpSchema.safeParse(Object.fromEntries(form));
  const kept = { email: text(form, "email"), fullName: text(form, "fullName") };
  if (!input.success) return { ...kept, error: input.error.issues[0].message };

  const { email, password, fullName } = input.data;
  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName }, emailRedirectTo: await callbackUrl(form) },
  });
  if (error) return { ...kept, error: explain(error) };
  return { notice: `Check ${email} for a link to finish signing up.` };
}

export async function sendMagicLink(_: AuthState, form: FormData): Promise<AuthState> {
  const input = magicLinkSchema.safeParse(Object.fromEntries(form));
  const kept = { email: text(form, "email") };
  if (!input.success) return { ...kept, error: input.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: input.data.email,
    options: { shouldCreateUser: false, emailRedirectTo: await callbackUrl(form) },
  });
  // "otp_disabled" means there's no such account. Don't reveal who has one.
  if (error && error.code !== "otp_disabled") return { ...kept, error: explain(error) };
  return { notice: `If ${input.data.email} has an account, a sign-in link is on its way.` };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

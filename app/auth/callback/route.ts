import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/server";

/** Where the links in our emails land. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const token_hash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");

  const supabase = await createClient();
  let ok = false;
  if (token_hash && type) {
    // Works even if the email is opened on a different device.
    ok = !(await supabase.auth.verifyOtp({ token_hash, type })).error;
  } else if (code) {
    ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  }

  const path = ok ? safeNext(searchParams.get("next")) : "/login?error=link";
  return NextResponse.redirect(new URL(path, origin));
}

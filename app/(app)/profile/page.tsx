import type { Metadata } from "next";
import { signOut } from "@/app/login/actions";
import { BackLink } from "@/components/back-link";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const instant = false;
export const metadata: Metadata = { title: "Your profile | Handdown" };

// Phase 4 adds the rest of the profile and editing.
export default async function ProfilePage() {
  const { uid } = await requireUser();
  const supabase = await createClient();
  const { data: profile } = await supabase.from("profiles").select("full_name").eq("uid", uid).single();

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-6 px-4 pt-3 pb-8">
      <BackLink />
      <h1 className="text-2xl font-semibold">{profile?.full_name || "Your profile"}</h1>
      <form action={signOut}>
        <Button type="submit" variant="outline" className="h-11 px-5">
          Sign out
        </Button>
      </form>
    </main>
  );
}

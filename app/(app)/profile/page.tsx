import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { signOut } from "@/app/login/actions";
import { Page } from "@/components/page";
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
    <Page back={{ href: "/campus", label: "Campus" }}>
      <h1 className="text-2xl font-semibold">{profile?.full_name || "Your profile"}</h1>
      <Link href="/profile/listings" className="flex items-center justify-between rounded-xl border p-4 font-medium">
        Your listings
        <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
      </Link>
      <form action={signOut}>
        <Button type="submit" variant="outline" className="h-11 px-5">
          Sign out
        </Button>
      </form>
    </Page>
  );
}

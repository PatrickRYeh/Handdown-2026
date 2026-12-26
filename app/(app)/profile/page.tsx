import { ChevronRight, Heart, Pencil, Tag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { signOut } from "@/app/login/actions";
import { Page } from "@/components/page";
import { PROFILE_COLUMNS, ProfileDetails } from "@/components/profile-details";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const instant = false;
export const metadata: Metadata = { title: "Your profile | Handdown" };

const LINKS = [
  { href: "/profile/listings", label: "Your listings", Icon: Tag },
  { href: "/profile/saved", label: "Saved listings", Icon: Heart },
  { href: "/profile/edit", label: "Edit profile", Icon: Pencil },
] as const;

export default async function ProfilePage() {
  const { uid } = await requireUser();
  const supabase = await createClient();
  const { data: profile, error } = await supabase.from("profiles").select(PROFILE_COLUMNS).eq("uid", uid).single();
  if (error) throw error;

  return (
    <Page back={{ href: "/campus", label: "Campus" }}>
      <ProfileDetails profile={profile} />
      <ul className="divide-y rounded-xl border">
        {LINKS.map(({ href, label, Icon }) => (
          <li key={href}>
            <Link href={href} className="flex items-center gap-3 p-4 font-medium">
              <Icon aria-hidden className="size-5 text-brand" />
              <span className="flex-1">{label}</span>
              <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
      <form action={signOut} className="flex">
        <Button type="submit" variant="outline" className="h-11 flex-1 text-base">
          Sign out
        </Button>
      </form>
    </Page>
  );
}

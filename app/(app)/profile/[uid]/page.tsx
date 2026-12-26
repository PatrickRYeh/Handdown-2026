import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Page } from "@/components/page";
import { PROFILE_COLUMNS, ProfileDetails } from "@/components/profile-details";
import { createClient } from "@/lib/supabase/server";

export const instant = false;
export const metadata: Metadata = { title: "Profile | Handdown" };

export default async function PublicProfilePage({ params }: PageProps<"/profile/[uid]">) {
  const { uid } = await params;
  if (!z.uuid().safeParse(uid).success) notFound();

  const supabase = await createClient();
  const { data: profile, error } = await supabase.from("profiles").select(PROFILE_COLUMNS).eq("uid", uid).maybeSingle();
  if (error) throw error;
  if (!profile) notFound();

  return (
    <Page>
      <ProfileDetails profile={profile} />
    </Page>
  );
}

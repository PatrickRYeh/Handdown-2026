import type { Metadata } from "next";
import { Page } from "@/components/page";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ProfileForm } from "./profile-form";

export const instant = false;
export const metadata: Metadata = { title: "Edit profile | Handdown" };

export default async function EditProfilePage() {
  const { uid } = await requireUser();
  const supabase = await createClient();
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("full_name, class_year, major, campus_region, avatar_path, updated_at")
    .eq("uid", uid)
    .single();
  if (error) throw error;

  return (
    <Page back={{ href: "/profile", label: "Profile" }}>
      <h1 className="text-2xl font-semibold">Edit profile</h1>
      <ProfileForm
        uid={uid}
        version={profile.updated_at}
        avatarPath={profile.avatar_path}
        values={{
          name: profile.full_name,
          classYear: profile.class_year?.toString() ?? "",
          major: profile.major ?? "",
          region: profile.campus_region ?? "",
        }}
      />
    </Page>
  );
}

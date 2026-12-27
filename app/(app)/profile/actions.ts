"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { NEARBY_REGIONS } from "@/lib/listing-schema";
import { AVATAR_BUCKET } from "@/lib/photos";
import { profileSchema, type ProfileInput } from "@/lib/profile-schema";
import { createClient } from "@/lib/supabase/server";

/** Leave `avatarPath` out to keep the current picture, or pass null to remove it. */
export async function updateProfile(input: ProfileInput, avatarPath?: string | null): Promise<{ error?: string }> {
  const { uid } = await requireUser();
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success || (avatarPath != null && typeof avatarPath !== "string")) {
    return { error: "Please check the form and try again." };
  }

  const supabase = await createClient();
  const { data: before } = await supabase.from("profiles").select("avatar_path").eq("uid", uid).single();
  const { name, classYear, major, region } = parsed.data;
  // The database refuses a picture that isn't in this person's own folder.
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: name, class_year: classYear, major, campus_region: region, avatar_path: avatarPath })
    .eq("uid", uid);
  if (error) {
    console.error("Profile error", error.code, error.message);
    return { error: "Something went wrong. Please try again." };
  }

  const old = before?.avatar_path;
  if (avatarPath !== undefined && old && old !== avatarPath) {
    const cleanup = await supabase.storage.from(AVATAR_BUCKET).remove([old]);
    if (cleanup.error) console.error("Couldn't delete the old picture", cleanup.error.message);
  }
  revalidatePath("/", "layout");
  return {};
}

/** Sets just your area, from the Nearby tab. */
export async function setRegion(region: (typeof NEARBY_REGIONS)[number]): Promise<{ error?: string }> {
  const { uid } = await requireUser();
  if (!NEARBY_REGIONS.includes(region)) return { error: "Please choose an area from the list." };
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ campus_region: region }).eq("uid", uid);
  if (error) {
    console.error("Profile error", error.code, error.message);
    return { error: "Something went wrong. Please try again." };
  }
  revalidatePath("/", "layout");
  return {};
}

"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { listingSchema, type ListingInput } from "@/lib/listing-schema";
import { PHOTO_BUCKET } from "@/lib/photos";
import { createClient } from "@/lib/supabase/server";

export type ActionResult = { error?: string };

const idSchema = z.uuid();

function explain(error: { code?: string; message: string }): ActionResult {
  if (error.message.startsWith("Rate limit")) {
    return { error: "You've posted a lot of listings this hour. Please try again later." };
  }
  console.error("Listing error", error.code, error.message);
  return { error: "Something went wrong. Please try again." };
}

// The database checks who owns what (see the policies in supabase/migrations),
// so these actions only have to check the values.

export async function createListing(id: string, input: ListingInput): Promise<ActionResult> {
  const parsed = listingSchema.safeParse(input);
  if (!idSchema.safeParse(id).success || !parsed.success) return { error: "Please check the form and try again." };

  const { title, description, price, condition, category, region, photos } = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("create_listing", {
    p_id: id,
    p_title: title,
    p_description: description,
    p_price_cents: price,
    p_condition: condition,
    p_category: category,
    p_region_id: region,
    p_image_paths: photos,
  });
  // The same id already exists: an earlier try worked but its reply got lost.
  if (error && !(error.code === "23505" && error.message.includes("listings_pkey"))) return explain(error);
  revalidatePath("/", "layout");
  return {};
}

/** Only the fields that changed are sent. */
export async function updateListing(id: string, changes: Partial<ListingInput>): Promise<ActionResult> {
  const parsed = listingSchema.partial().safeParse(changes);
  if (!idSchema.safeParse(id).success || !parsed.success) return { error: "Please check the form and try again." };

  const { title, description, price, condition, category, region, photos } = parsed.data;
  const supabase = await createClient();
  const { data: removed, error } = await supabase.rpc("update_listing", {
    p_id: id,
    p_title: title,
    p_description: description,
    p_price_cents: price,
    p_condition: condition,
    p_category: category,
    p_region_id: region,
    p_image_paths: photos,
  });
  if (error) return explain(error);
  if (removed.length > 0) {
    const cleanup = await supabase.storage.from(PHOTO_BUCKET).remove(removed);
    // The listing itself is saved, so an unused leftover file isn't worth an error.
    if (cleanup.error) console.error("Couldn't delete unused photos", cleanup.error.message);
  }
  revalidatePath("/", "layout");
  return {};
}

/** Deleting only hides a listing, so existing chats about it still make sense. */
export async function setListingStatus(id: string, status: "active" | "sold" | "deleted"): Promise<ActionResult> {
  if (!idSchema.safeParse(id).success || !z.enum(["active", "sold", "deleted"]).safeParse(status).success) {
    return { error: "Something went wrong. Please try again." };
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("listings").update({ status }).eq("id", id).neq("status", "deleted").select("id");
  if (error) return explain(error);
  if (data.length === 0) return { error: "That listing no longer exists." };
  revalidatePath("/", "layout");
  return {};
}

export async function setListingSaved(id: string, saved: boolean): Promise<ActionResult> {
  const { uid } = await requireUser();
  if (!idSchema.safeParse(id).success) return { error: "Something went wrong. Please try again." };
  const supabase = await createClient();
  const table = supabase.from("saved_listings");
  const { error } = saved
    ? await table.upsert({ uid, listing_id: id }, { onConflict: "uid,listing_id", ignoreDuplicates: true })
    : await table.delete().eq("uid", uid).eq("listing_id", id);
  if (error) return explain(error);
  revalidatePath("/", "layout");
  return {};
}

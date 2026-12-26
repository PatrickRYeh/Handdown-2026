import { SUPABASE_URL } from "@/lib/supabase/env";

export const MAX_PHOTOS = 10;
export const PHOTO_BUCKET = "listing-images";

/** The web address of a listing photo, from the path stored in the database. */
export const photoUrl = (path: string) =>
  new URL(`/storage/v1/object/public/${PHOTO_BUCKET}/${path}`, SUPABASE_URL).href;

import { SUPABASE_URL } from "@/lib/supabase/env";

export const MAX_PHOTOS = 10;
export const PHOTO_BUCKET = "listing-images";
export const AVATAR_BUCKET = "avatars";

const publicUrl = (bucket: string, path: string) =>
  new URL(`/storage/v1/object/public/${bucket}/${path}`, SUPABASE_URL).href;

/** The web address of a photo, from the path stored in the database. */
export const photoUrl = (path: string) => publicUrl(PHOTO_BUCKET, path);
export const avatarUrl = (path: string) => publicUrl(AVATAR_BUCKET, path);

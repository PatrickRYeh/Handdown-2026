// Client-side image compression + upload to Supabase Storage (PRD §6.4, §9).
// Phone photos are 5–10 MB; downscaling to ≤1600px JPEG before upload keeps
// publishes fast and the free storage tier roomy.
import { createClient } from '@/lib/supabase/client';

const MAX_DIMENSION = 1600;
const JPEG_QUALITY = 0.85;

async function compress(file: File, maxDim = MAX_DIMENSION): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY),
    );
    if (blob) return blob;
  } catch {
    // Fall through — some formats can't be decoded in this browser.
  }
  return file; // upload the original rather than failing the publish
}

/**
 * Compress and upload one listing photo. Returns the public URL.
 *
 * Path is `{uploaderUid}/{listingId}/{uuid}.jpg`. The UPLOADER leads the path,
 * not the listing, because photos are uploaded before the listing row exists —
 * a listing-keyed storage policy would fail its own ownership check on the very
 * first upload. Keying on the uploader lets migration 0002 scope writes to
 * `(storage.foldername(name))[1] = auth.uid()`, so no one can overwrite or
 * delete another student's photos. Unique filenames mean reordering or
 * replacing a photo never clobbers an old file.
 */
export async function uploadListingImage(
  uploaderUid: string,
  listingId: string,
  file: File,
): Promise<string> {
  const supabase = createClient();
  const blob = await compress(file);
  const path = `${uploaderUid}/${listingId}/${crypto.randomUUID()}.jpg`;

  const { error } = await supabase.storage
    .from('listing-images')
    .upload(path, blob, { contentType: 'image/jpeg' });
  if (error) throw new Error(`Photo upload failed: ${error.message}`);

  return supabase.storage.from('listing-images').getPublicUrl(path).data.publicUrl;
}

/**
 * Best-effort cleanup for photos uploaded before a publish that then failed.
 * Storage keeps the bytes even though the listing row was rolled back, so the
 * form calls this in its error path. Never throws — a failed cleanup must not
 * mask the real error the user needs to see.
 */
export async function deleteUploadedImages(urls: string[]): Promise<void> {
  const marker = '/listing-images/';
  const paths = urls
    .filter((u) => u.includes(marker))
    .map((u) => decodeURIComponent(u.split(marker)[1]?.split('?')[0] ?? ''))
    .filter(Boolean);
  if (paths.length === 0) return;
  try {
    await createClient().storage.from('listing-images').remove(paths);
  } catch {
    // Orphaned files are swept up by housekeeping; nothing to surface here.
  }
}

/**
 * Compress and upload the user's avatar (PRD §4.3: avatars/{uid}.jpg). Upserts
 * over the previous photo; the ?v= suffix busts stale browser/CDN caches so
 * the new photo shows immediately.
 */
export async function uploadAvatar(uid: string, file: File): Promise<string> {
  const supabase = createClient();
  const blob = await compress(file, 512);
  const path = `${uid}.jpg`;

  const { error } = await supabase.storage
    .from('avatars')
    .upload(path, blob, { contentType: 'image/jpeg', upsert: true });
  if (error) throw new Error(`Avatar upload failed: ${error.message}`);

  const { publicUrl } = supabase.storage.from('avatars').getPublicUrl(path).data;
  return `${publicUrl}?v=${Date.now()}`;
}

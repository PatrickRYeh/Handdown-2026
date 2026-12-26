import { notFound } from "next/navigation";
import { z } from "zod";
import { BackLink } from "@/components/back-link";
import { ListingThumbnail } from "@/components/listing-thumbnail";
import { CONDITION_LABELS, formatPrice } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

// The basics only. Phase 4 adds the photo carousel, seller card and messaging.
export default async function ListingPage({ params }: PageProps<"/listings/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const supabase = await createClient();
  const { data: listing, error } = await supabase
    .from("listings")
    .select("id, title, description, price_cents, condition, thumbnail_url")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!listing) notFound();

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-4 px-4 pt-3 pb-8">
      <BackLink />
      <div className="relative aspect-square overflow-hidden rounded-xl bg-muted">
        <ListingThumbnail id={listing.id} title={listing.title} url={listing.thumbnail_url} sizes="(min-width: 512px) 512px, 100vw" />
      </div>
      <div>
        <p className="text-2xl font-semibold">{formatPrice(listing.price_cents)}</p>
        <h1 className="text-xl">{listing.title}</h1>
        <p className="text-sm text-muted-foreground">{CONDITION_LABELS[listing.condition]}</p>
      </div>
      <p className="whitespace-pre-line">{listing.description}</p>
    </main>
  );
}

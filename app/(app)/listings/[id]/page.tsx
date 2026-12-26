import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ListingThumbnail } from "@/components/listing-thumbnail";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { CONDITION_LABELS, formatPrice } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

// The basics only. Phase 4 adds the photo carousel, seller card and messaging.
export default async function ListingPage({ params }: PageProps<"/listings/[id]">) {
  const [{ id }, { uid }] = await Promise.all([params, requireUser()]);
  if (!z.uuid().safeParse(id).success) notFound();

  const supabase = await createClient();
  const { data: listing, error } = await supabase
    .from("listings")
    .select("id, offering_uid, title, description, price_cents, condition, status, region_id, thumbnail_path")
    .eq("id", id)
    .neq("status", "deleted")
    .maybeSingle();
  if (error) throw error;
  if (!listing) notFound();

  return (
    <Page back={{ href: "/campus", label: "Campus" }}>
      <div className="relative aspect-square overflow-hidden rounded-xl bg-muted">
        <ListingThumbnail id={listing.id} title={listing.title} path={listing.thumbnail_path} sizes="(min-width: 512px) 512px, 100vw" />
      </div>
      <div>
        <p className="text-2xl font-semibold">
          {formatPrice(listing.price_cents)}
          {listing.status === "sold" && (
            <span className="ml-2 rounded-full bg-muted px-3 py-1 align-middle text-sm font-medium">Sold</span>
          )}
        </p>
        <h1 className="text-xl break-words">{listing.title}</h1>
        <p className="text-sm text-muted-foreground">
          {[CONDITION_LABELS[listing.condition], listing.region_id].filter(Boolean).join(" · ")}
        </p>
      </div>
      <p className="break-words whitespace-pre-line">{listing.description}</p>
      {listing.offering_uid === uid && (
        <Button asChild variant="outline" className="h-11">
          <Link href={`/listings/${id}/edit`}>Edit your listing</Link>
        </Button>
      )}
    </Page>
  );
}

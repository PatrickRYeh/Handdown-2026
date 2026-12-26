import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Avatar } from "@/components/avatar";
import { ListingThumbnail } from "@/components/listing-thumbnail";
import { MessageSeller } from "@/components/message-seller";
import { Page } from "@/components/page";
import { PhotoCarousel } from "@/components/photo-carousel";
import { displayName, Rating } from "@/components/profile-details";
import { SaveButton } from "@/components/save-button";
import { ShareButton } from "@/components/share-button";
import { SoldBadge } from "@/components/sold-badge";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { CONDITION_LABELS, formatClassYearMajor, formatPrice, formatRelativeTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function ListingPage({ params }: PageProps<"/listings/[id]">) {
  const [{ id }, { uid }] = await Promise.all([params, requireUser()]);
  if (!z.uuid().safeParse(id).success) notFound();

  const supabase = await createClient();
  const [{ data: listing, error }, { data: saved }] = await Promise.all([
    supabase
      .from("listings")
      .select(
        `id, title, description, price_cents, condition, status, region_id, created_at,
        listing_images(image_path),
        seller:profiles!listings_offering_uid_fkey(uid, full_name, avatar_path, class_year, major, campus_region, rating, rating_count)`,
      )
      .eq("id", id)
      .neq("status", "deleted")
      .order("position", { referencedTable: "listing_images" })
      .maybeSingle(),
    supabase.from("saved_listings").select("listing_id").eq("uid", uid).eq("listing_id", id).maybeSingle(),
  ]);
  if (error) throw error;
  if (!listing) notFound();

  const { seller } = listing;
  const mine = seller.uid === uid;
  return (
    <Page>
      {listing.listing_images.length > 0 ? (
        <PhotoCarousel paths={listing.listing_images.map((image) => image.image_path)} title={listing.title} />
      ) : (
        <div className="aspect-square overflow-hidden rounded-xl">
          <ListingThumbnail id={listing.id} title={listing.title} path={null} sizes="" />
        </div>
      )}
      <div>
        <p className="text-2xl font-semibold">
          {formatPrice(listing.price_cents)}
          {listing.status === "sold" && <SoldBadge />}
        </p>
        <h1 className="text-xl break-words">{listing.title}</h1>
        <p className="text-sm text-muted-foreground">
          {[CONDITION_LABELS[listing.condition], listing.region_id, formatRelativeTime(listing.created_at)]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
      <div className="flex gap-3">
        {mine ? (
          <Button asChild variant="outline" className="h-11 flex-1 text-base">
            <Link href={`/listings/${id}/edit`}>Edit</Link>
          </Button>
        ) : (
          <SaveButton id={id} saved={!!saved} />
        )}
        <ShareButton path={`/listings/${id}`} title={listing.title} />
      </div>
      <p className="break-words whitespace-pre-line">{listing.description}</p>
      <Link
        href={mine ? "/profile" : `/profile/${seller.uid}`}
        aria-label={mine ? "Seller: you" : `Seller: ${displayName(seller.full_name)}`}
        className="flex items-center gap-3 rounded-xl border p-4"
      >
        <Avatar name={displayName(seller.full_name)} path={seller.avatar_path} />
        <div className="min-w-0 flex-1 text-sm text-muted-foreground">
          <p className="truncate text-base font-medium text-foreground">
            {displayName(seller.full_name)}
            {mine && " (you)"}
          </p>
          <p className="truncate empty:hidden">{formatClassYearMajor(seller.class_year, seller.major)}</p>
          <p className="truncate empty:hidden">{seller.campus_region}</p>
          <Rating rating={seller.rating} count={seller.rating_count} />
        </div>
        <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
      </Link>
      {!mine && listing.status === "active" && <MessageSeller listingId={id} />}
    </Page>
  );
}

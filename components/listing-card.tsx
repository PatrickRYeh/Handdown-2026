import Link from "next/link";
import { ListingThumbnail } from "@/components/listing-thumbnail";
import { CONDITION_LABELS, formatPrice } from "@/lib/format";
import type { FeedListing } from "@/lib/listings";
import { SoldBadge } from "@/components/sold-badge";

export function ListingCard({ listing, sold }: { listing: Omit<FeedListing, "created_at">; sold?: boolean }) {
  return (
    <Link href={`/listings/${listing.id}`} className="flex flex-col gap-2 rounded-xl outline-offset-4">
      <div className="relative aspect-square overflow-hidden rounded-xl bg-muted">
        <ListingThumbnail
          id={listing.id}
          title={listing.title}
          path={listing.thumbnail_path}
          sizes="(min-width: 1024px) 240px, (min-width: 640px) 33vw, 50vw"
        />
      </div>
      <div>
        <p className="font-semibold">
          {formatPrice(listing.price_cents)}
          {sold && <SoldBadge />}
        </p>
        <p className="line-clamp-2 text-sm">{listing.title}</p>
        <p className="text-xs text-muted-foreground">{CONDITION_LABELS[listing.condition]}</p>
      </div>
    </Link>
  );
}

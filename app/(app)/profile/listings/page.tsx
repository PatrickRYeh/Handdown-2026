import type { Metadata } from "next";
import Link from "next/link";
import { ListingThumbnail } from "@/components/listing-thumbnail";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { CONDITION_LABELS, formatPrice, formatRelativeTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { ListingActions } from "./listing-actions";

export const instant = false;
export const metadata: Metadata = { title: "Your listings | Handdown" };

export default async function YourListingsPage() {
  const { uid } = await requireUser();
  const supabase = await createClient();
  const { data: listings, error } = await supabase
    .from("listings")
    .select("id, title, price_cents, condition, status, thumbnail_path, created_at")
    .eq("offering_uid", uid)
    .neq("status", "deleted")
    .order("created_at", { ascending: false });
  if (error) throw error;

  return (
    <Page back={{ href: "/profile", label: "Profile" }}>
      <h1 className="text-2xl font-semibold">Your listings{listings.length > 0 && ` (${listings.length})`}</h1>
      {listings.length === 0 ? (
        <div className="m-auto flex flex-col items-center gap-2 py-12 text-center">
          <p className="text-lg font-semibold">Nothing for sale yet</p>
          <p className="text-muted-foreground">Post something you don&apos;t need anymore.</p>
          <Button asChild className="mt-2 h-11 px-5">
            <Link href="/listings/new">Sell something</Link>
          </Button>
        </div>
      ) : (
        <ul className="flex flex-col divide-y">
          {listings.map((listing) => (
            <li key={listing.id} className="flex flex-col gap-2 py-4">
              <Link href={`/listings/${listing.id}`} className="flex gap-3 rounded-lg">
                <div className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-muted">
                  <ListingThumbnail id={listing.id} title={listing.title} path={listing.thumbnail_path} sizes="80px" />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-medium">{listing.title}</p>
                  <p className="font-semibold">
                    {formatPrice(listing.price_cents)}
                    {listing.status === "sold" && (
                      <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-xs font-medium">Sold</span>
                    )}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {CONDITION_LABELS[listing.condition]} · {formatRelativeTime(listing.created_at)}
                  </p>
                </div>
              </Link>
              <ListingActions id={listing.id} title={listing.title} sold={listing.status === "sold"} />
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}

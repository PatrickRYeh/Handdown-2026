import type { Metadata } from "next";
import Link from "next/link";
import { GRID } from "@/components/feed-skeleton";
import { ListingCard } from "@/components/listing-card";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const instant = false;
export const metadata: Metadata = { title: "Saved listings | Handdown" };

export default async function SavedPage() {
  const { uid } = await requireUser();
  const supabase = await createClient();
  // "!inner" leaves out listings that have since been deleted.
  const { data: saved, error } = await supabase
    .from("saved_listings")
    .select("listing:listings!inner(id, title, price_cents, condition, status, thumbnail_path)")
    .eq("uid", uid)
    .neq("listing.status", "deleted")
    .order("created_at", { ascending: false });
  if (error) throw error;

  return (
    <Page back={{ href: "/profile", label: "Profile" }}>
      <h1 className="text-2xl font-semibold">Saved listings</h1>
      {saved.length === 0 ? (
        <div className="m-auto flex flex-col items-center gap-2 py-12 text-center">
          <p className="text-lg font-semibold">Nothing saved yet</p>
          <p className="text-muted-foreground">Tap Save on a listing to keep it here.</p>
          <Button asChild className="mt-2 h-11 px-5">
            <Link href="/campus">Browse campus</Link>
          </Button>
        </div>
      ) : (
        <ul className={GRID}>
          {saved.map(({ listing }) => (
            <li key={listing.id}>
              <ListingCard listing={listing} sold={listing.status === "sold"} />
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}

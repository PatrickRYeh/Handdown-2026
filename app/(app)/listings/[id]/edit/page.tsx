import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ListingForm } from "@/components/listing-form";
import { Page } from "@/components/page";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const instant = false;
export const metadata: Metadata = { title: "Edit listing | Handdown" };

export default async function EditListingPage({ params }: PageProps<"/listings/[id]/edit">) {
  const [{ id }, { uid }] = await Promise.all([params, requireUser()]);
  if (!z.uuid().safeParse(id).success) notFound();

  const supabase = await createClient();
  const { data: listing, error } = await supabase
    .from("listings")
    .select("updated_at, title, description, price_cents, condition, category, region_id, listing_images(image_path)")
    .eq("id", id)
    .eq("offering_uid", uid)
    .neq("status", "deleted")
    .order("position", { referencedTable: "listing_images" })
    .maybeSingle();
  if (error) throw error;
  if (!listing) notFound();

  const cents = listing.price_cents;
  return (
    <Page back={{ href: "/profile/listings", label: "Your listings" }}>
      <h1 className="text-2xl font-semibold">Edit listing</h1>
      <ListingForm
        uid={uid}
        existing={{
          id,
          version: listing.updated_at,
          values: {
            title: listing.title,
            description: listing.description,
            price: (cents / 100).toFixed(cents % 100 === 0 ? 0 : 2),
            condition: listing.condition,
            category: listing.category,
            region: listing.region_id ?? "",
          },
          photos: listing.listing_images.map((image) => image.image_path),
        }}
      />
    </Page>
  );
}

import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import type { Metadata } from "next";
import { ListingFeed } from "@/components/listing-feed";
import { requireUser } from "@/lib/auth";
import { NEARBY_REGIONS } from "@/lib/listing-schema";
import { feedQuery } from "@/lib/listings";
import { makeQueryClient } from "@/lib/query-client";
import { createClient } from "@/lib/supabase/server";
import { AreaPicker } from "./area-picker";

export const instant = false;
export const metadata: Metadata = { title: "Nearby | Handdown" };

/** The campus feed, limited to the area on your profile. */
export default async function NearbyPage() {
  const { uid } = await requireUser();
  const supabase = await createClient();
  const { data: profile, error } = await supabase.from("profiles").select("campus_region").eq("uid", uid).single();
  if (error) throw error;

  // "Somewhere else" isn't one place, so there's nothing to call nearby.
  const region = NEARBY_REGIONS.find((name) => name === profile.campus_region);
  if (!region) return <AreaPicker />;

  const queryClient = makeQueryClient();
  await queryClient.prefetchInfiniteQuery(feedQuery(() => supabase, { region }));
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ListingFeed key={region} region={region} />
    </HydrationBoundary>
  );
}

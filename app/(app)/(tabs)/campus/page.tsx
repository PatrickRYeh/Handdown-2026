import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import type { Metadata } from "next";
import { ListingFeed } from "@/components/listing-feed";
import { feedQuery } from "@/lib/listings";
import { makeQueryClient } from "@/lib/query-client";
import { createClient } from "@/lib/supabase/server";

export const instant = false;
export const metadata: Metadata = { title: "Campus | Handdown" };

/** Loads the first page on the server, so listings are there straight away. */
export default async function CampusPage() {
  const supabase = await createClient();
  const queryClient = makeQueryClient();
  // If this fails, the browser tries again and shows an error if it has to.
  await queryClient.prefetchInfiniteQuery(feedQuery(() => supabase));

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ListingFeed />
    </HydrationBoundary>
  );
}

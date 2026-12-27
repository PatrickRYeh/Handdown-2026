"use client";

import { keepPreviousData, useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { MapPin, RefreshCw, Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FeedSkeleton, GRID } from "@/components/feed-skeleton";
import { ListingCard } from "@/components/listing-card";
import { Notice } from "@/components/notice";
import { ProfileLink } from "@/components/profile-link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CATEGORY_LABELS } from "@/lib/format";
import { feedQuery, type Category } from "@/lib/listings";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const CATEGORIES = [[null, "All"], ...Object.entries(CATEGORY_LABELS)] as [Category | null, string][];

/** Pass `region` to show only one area. */
export function ListingFeed({ region }: { region?: string }) {
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<Category | null>(null);

  // Wait for a pause in typing before searching.
  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchText.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchText]);

  const queryClient = useQueryClient();
  const options = feedQuery(createClient, { search, category, region });
  const feed = useInfiniteQuery({ ...options, placeholderData: keepPreviousData });
  const { fetchNextPage, hasNextPage, isFetching, isFetchingNextPage, isFetchNextPageError } = feed;
  const listings = feed.data?.pages.flatMap((page) => page.items) ?? [];

  // Load the next page shortly before the end scrolls into view. After a
  // failure this waits for "Try again" instead of retrying forever.
  const canLoadMore = hasNextPage && !isFetching && !isFetchNextPageError;
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!canLoadMore || !endRef.current) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && fetchNextPage(), {
      rootMargin: "600px",
    });
    observer.observe(endRef.current);
    return () => observer.disconnect();
  }, [canLoadMore, fetchNextPage]);

  async function refresh() {
    window.scrollTo({ top: 0 });
    // Keep only the first page, so refreshing doesn't reload everything scrolled so far.
    queryClient.setQueryData(options.queryKey, (old) =>
      old && { pages: old.pages.slice(0, 1), pageParams: old.pageParams.slice(0, 1) },
    );
    await feed.refetch();
  }

  const filtered = search !== "" || category !== null;
  const refreshing = isFetching && !isFetchingNextPage;

  return (
    <main className="flex flex-1 flex-col">
      <header className="sticky top-0 z-30 flex flex-col gap-3 border-b bg-background px-4 pt-3 pb-3">
        {region ? (
          <div className="flex items-center justify-between">
            <h1 className="flex items-center gap-1.5 text-lg font-semibold">
              <MapPin aria-hidden className="size-5 text-brand" />
              Near {region}
            </h1>
            <Button asChild variant="link" className="h-9 px-0">
              <Link href="/profile/edit">Change area</Link>
            </Button>
          </div>
        ) : (
          <h1 className="sr-only">Campus listings</h1>
        )}
        <div className="flex items-center gap-1">
          <div className="relative flex-1">
            <Search aria-hidden className="absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              aria-label="Search listings"
              placeholder="Search listings"
              maxLength={100}
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              className="h-11 rounded-full pl-10 text-base md:text-base"
            />
          </div>
          <Button asChild className="ml-1 h-11 rounded-full px-4 text-base">
            <Link href="/listings/new">Sell</Link>
          </Button>
          <Button variant="ghost" size="icon" className="size-11" aria-label="Refresh" onClick={refresh} disabled={refreshing}>
            <RefreshCw aria-hidden className={cn("size-5", refreshing && "animate-spin")} />
          </Button>
          <ProfileLink />
        </div>
        <div role="group" aria-label="Category" className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
          {CATEGORIES.map(([value, label]) => (
            <Button
              key={label}
              variant={category === value ? "default" : "outline"}
              aria-pressed={category === value}
              onClick={() => setCategory(value)}
              className="h-9 rounded-full px-4"
            >
              {label}
            </Button>
          ))}
        </div>
      </header>

      <div className="flex flex-1 flex-col px-4 py-4">
        {feed.isPending ? (
          <FeedSkeleton />
        ) : listings.length > 0 ? (
          <ul className={cn(GRID, feed.isPlaceholderData && "opacity-50")}>
            {listings.map((listing) => (
              <li key={listing.id}>
                <ListingCard listing={listing} />
              </li>
            ))}
          </ul>
        ) : feed.isError ? (
          <Notice title="Couldn't load listings" action="Try again" onAction={refresh}>
            Check your connection and try again.
          </Notice>
        ) : filtered ? (
          <Notice
            title="No matches"
            action="Clear search"
            onAction={() => {
              setSearchText("");
              setSearch("");
              setCategory(null);
            }}
          >
            Try another word or category.
          </Notice>
        ) : (
          <Notice title="No listings yet">{`Be the first to sell something ${region ? `near ${region}` : "on campus"}.`}</Notice>
        )}

        <div ref={endRef} />
        {listings.length > 0 && (
          <div role="status" className="py-6 text-center text-sm text-muted-foreground">
            {isFetchingNextPage ? "Loading more…" : !hasNextPage && "You're all caught up"}
            {feed.isError && !isFetching && (
              <>
                <p>Couldn&apos;t load {isFetchNextPageError ? "more listings" : "the latest listings"}.</p>
                <Button variant="link" onClick={() => (isFetchNextPageError ? fetchNextPage() : refresh())}>
                  Try again
                </Button>
              </>
            )}
          </div>
        )}
      </div>
    </main>
  );
}

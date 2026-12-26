"use client";

import { keepPreviousData, useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { CircleUser, RefreshCw, Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FeedSkeleton, GRID } from "@/components/feed-skeleton";
import { ListingCard } from "@/components/listing-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CATEGORY_LABELS } from "@/lib/format";
import { feedQuery, type Category } from "@/lib/listings";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const CATEGORIES = [[null, "All"], ...Object.entries(CATEGORY_LABELS)] as [Category | null, string][];

export function ListingFeed() {
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<Category | null>(null);

  // Wait for a pause in typing before searching.
  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchText.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchText]);

  const queryClient = useQueryClient();
  const options = feedQuery(createClient, { search, category });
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
        <h1 className="sr-only">Campus listings</h1>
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
          <Button asChild variant="ghost" size="icon" className="size-11">
            <Link href="/profile" aria-label="Your profile">
              <CircleUser aria-hidden className="size-6" />
            </Link>
          </Button>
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
          <Message title="Couldn't load listings" action="Try again" onAction={refresh}>
            Check your connection and try again.
          </Message>
        ) : filtered ? (
          <Message
            title="No matches"
            action="Clear search"
            onAction={() => {
              setSearchText("");
              setSearch("");
              setCategory(null);
            }}
          >
            Try another word or category.
          </Message>
        ) : (
          <Message title="No listings yet">Be the first to sell something on campus.</Message>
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

function Message(props: { title: string; children: string; action?: string; onAction?: () => void }) {
  return (
    <div role="status" className="m-auto flex flex-col items-center gap-2 py-12 text-center">
      <p className="text-lg font-semibold">{props.title}</p>
      <p className="text-muted-foreground">{props.children}</p>
      {props.action && (
        <Button variant="outline" className="mt-2 h-11 px-5" onClick={props.onAction}>
          {props.action}
        </Button>
      )}
    </div>
  );
}

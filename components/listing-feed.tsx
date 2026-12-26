'use client';

// The listing feed, shared by Campus (PRD §6.2) and Nearby (§6.9). The server
// passes the first page so there is no loading flash; every page after that is
// fetched in the browser with keyset pagination.
import { useEffect, useRef, useState } from 'react';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase/client';
import {
  fetchListingsPage,
  listingsQueryKey,
  type ListingCursor,
  type ListingsPage,
} from '@/lib/listings';
import type { Category } from '@/lib/types';
import { ListingCard } from '@/components/listing-card';
import { SearchIcon, UserIcon } from '@/components/icons';
import {
  Button,
  Chip,
  ChipLink,
  EmptyState,
  Input,
  LinkButton,
  LinkIconButton,
  IconButton,
  ListingGridSkeleton,
  Spinner,
} from '@/components/ui';

const CATEGORIES: { value: Category | null; label: string }[] = [
  { value: null, label: 'All' },
  { value: 'furniture', label: 'Furniture' },
  { value: 'apparel', label: 'Apparel' },
  { value: 'electronics', label: 'Electronics' },
  { value: 'books', label: 'Books' },
  { value: 'other', label: 'Other' },
];

export function ListingFeed({
  initialPage,
  scope,
  regionId = null,
}: {
  initialPage: ListingsPage;
  /** Which tab this feed is rendering under — drives the header chips. */
  scope: 'campus' | 'nearby';
  /** Campus sub-region, set only by the Nearby tab. */
  regionId?: string | null;
}) {
  const queryClient = useQueryClient();

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState(''); // debounced
  const [category, setCategory] = useState<Category | null>(null);

  // Debounce typing so we don't query on every keystroke.
  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput.trim()), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const isDefaultView = search === '' && category === null;
  const queryKey = listingsQueryKey({ search, category, regionId });

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isPending,
    isError,
    refetch,
  } = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) =>
      fetchListingsPage(createClient(), {
        cursor: pageParam,
        search,
        category,
        regionId,
      }),
    initialPageParam: null as ListingCursor | null,
    getNextPageParam: (last) => last.nextCursor,
    // The server-rendered first page seeds the default (unfiltered) view.
    // initialDataUpdatedAt tells TanStack Query how fresh this data is, so a
    // newer server render supersedes a stale cache instead of losing to it.
    ...(isDefaultView
      ? {
          initialData: { pages: [initialPage], pageParams: [null] },
          initialDataUpdatedAt: initialPage.fetchedAt,
        }
      : {}),
  });

  const listings = data?.pages.flatMap((p) => p.items) ?? [];

  // ── Infinite scroll: observe a sentinel below the grid (PRD §6.2). The
  // isFetchingNextPage guard prevents overlapping fetches.
  const sentinelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { rootMargin: '400px' }, // start loading before the user hits the end
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  // ── Pull-to-refresh: drag down from the top to reset pagination (PRD §6.2).
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const touchStartY = useRef<number | null>(null);

  async function refresh() {
    setRefreshing(true);
    // Reset to a single page, then refetch it — pagination returns to the top.
    queryClient.setQueryData<{
      pages: ListingsPage[];
      pageParams: (ListingCursor | null)[];
    }>(queryKey, (old) =>
      old
        ? { pages: old.pages.slice(0, 1), pageParams: old.pageParams.slice(0, 1) }
        : old,
    );
    await refetch();
    setRefreshing(false);
    window.scrollTo({ top: 0 });
  }

  return (
    <div
      onTouchStart={(e) => {
        if (window.scrollY === 0) touchStartY.current = e.touches[0].clientY;
      }}
      onTouchMove={(e) => {
        if (touchStartY.current === null || window.scrollY > 0) return;
        const dy = e.touches[0].clientY - touchStartY.current;
        if (dy > 0) setPull(Math.min(dy * 0.5, 70));
      }}
      onTouchEnd={() => {
        if (pull > 50 && !refreshing) void refresh();
        setPull(0);
        touchStartY.current = null;
      }}
    >
      {/* Pull-to-refresh indicator */}
      <div
        aria-hidden={pull === 0 && !refreshing}
        className="flex items-center justify-center overflow-hidden transition-[height]"
        style={{ height: refreshing ? 44 : pull }}
      >
        <Spinner
          className={`h-5 w-5 text-brand ${refreshing ? 'animate-spin' : ''}`}
          style={refreshing ? undefined : { rotate: `${pull * 4}deg` }}
        />
      </div>

      <header className="sticky top-0 z-30 flex flex-col gap-3 border-b border-hairline bg-surface/95 px-4 pb-3 pt-4 backdrop-blur">
        {searchOpen ? (
          <div className="flex items-center gap-2">
            <Input
              autoFocus
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search listings…"
              aria-label="Search listings by title"
            />
            <Button
              variant="ghost"
              onClick={() => {
                setSearchOpen(false);
                setSearchInput('');
              }}
            >
              Cancel
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <ChipLink href="/campus" active={scope === 'campus'}>
              Campus Circle
            </ChipLink>
            <ChipLink href="/nearby" active={scope === 'nearby'}>
              Neighborhood
            </ChipLink>
            <div className="flex-1" />
            <LinkButton href="/listings/new" pill>
              Sell
            </LinkButton>
            <IconButton label="Search" onClick={() => setSearchOpen(true)}>
              <SearchIcon className="h-5 w-5" />
            </IconButton>
            <LinkIconButton href="/profile" label="Your profile">
              <UserIcon className="h-5 w-5" />
            </LinkIconButton>
          </div>
        )}

        {/* Category chips */}
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
          {CATEGORIES.map((c) => (
            <Chip
              key={c.label}
              active={category === c.value}
              onClick={() => setCategory(c.value)}
            >
              {c.label}
            </Chip>
          ))}
        </div>

        {scope === 'nearby' && regionId && (
          <p className="text-xs text-muted">
            Showing listings in <span className="font-medium text-foreground">{regionId}</span>
          </p>
        )}
      </header>

      {/* Grid */}
      <div className="px-4 py-4">
        {isError ? (
          <EmptyState
            title="Couldn’t load listings"
            description="Check your connection and try again."
            action={
              <Button variant="outline" onClick={() => refetch()}>
                Retry
              </Button>
            }
          />
        ) : isPending ? (
          <ListingGridSkeleton />
        ) : listings.length === 0 ? (
          <EmptyState
            title={
              search || category
                ? 'No listings match your search'
                : scope === 'nearby'
                  ? 'Nothing nearby yet'
                  : 'No listings yet'
            }
            description={
              search || category
                ? 'Try a different word, or clear the category filter.'
                : 'Be the first to sell something on campus.'
            }
            action={
              search || category ? undefined : (
                <LinkButton href="/listings/new" pill>
                  Sell something
                </LinkButton>
              )
            }
          />
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {listings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        )}

        {/* Infinite-scroll sentinel + footer state */}
        <div ref={sentinelRef} />
        {isFetchingNextPage && (
          <div className="flex justify-center py-6">
            <Spinner className="h-5 w-5 animate-spin text-brand" />
          </div>
        )}
        {!hasNextPage && listings.length > 0 && (
          <p className="py-6 text-center text-xs text-muted">You’re all caught up</p>
        )}
      </div>
    </div>
  );
}

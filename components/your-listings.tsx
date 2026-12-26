'use client';

// Your Listings rows (PRD §6.6): thumbnail, title, price/date, condition, with
// sold, edit, and delete controls. Delete = confirm dialog → soft delete →
// local state update.
import Image from 'next/image';
import { useState, useTransition } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { deleteListing, setListingSold } from '@/app/listings/actions';
import { LISTINGS_QUERY_ROOT } from '@/lib/listings';
import { formatCondition, formatPrice } from '@/lib/format';
import type { Listing } from '@/lib/types';
import { PencilIcon, TagIcon, TrashIcon } from '@/components/icons';
import {
  Badge,
  ConfirmDialog,
  EmptyState,
  IconButton,
  LinkButton,
  LinkIconButton,
  RelativeTime,
} from '@/components/ui';
import { cn } from '@/lib/cn';

export function YourListings({ initial }: { initial: Listing[] }) {
  const queryClient = useQueryClient();
  const [listings, setListings] = useState(initial);
  const [confirming, setConfirming] = useState<Listing | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function invalidateFeed() {
    void queryClient.invalidateQueries({ queryKey: [LISTINGS_QUERY_ROOT] });
  }

  function confirmDelete() {
    const target = confirming;
    if (!target) return;
    setError(null);
    startTransition(async () => {
      const result = await deleteListing(target.id);
      if (result.error) {
        setError(result.error);
      } else {
        setListings((prev) => prev.filter((l) => l.id !== target.id));
        invalidateFeed();
      }
      setConfirming(null);
    });
  }

  function toggleSold(listing: Listing) {
    const nextSold = listing.status !== 'sold';
    setError(null);
    // Optimistic: the badge flips now, and reverts if the server disagrees.
    setListings((prev) =>
      prev.map((l) =>
        l.id === listing.id ? { ...l, status: nextSold ? 'sold' : 'active' } : l,
      ),
    );
    startTransition(async () => {
      const result = await setListingSold(listing.id, nextSold);
      if (result.error) {
        setError(result.error);
        setListings((prev) =>
          prev.map((l) => (l.id === listing.id ? { ...l, status: listing.status } : l)),
        );
      } else {
        invalidateFeed();
      }
    });
  }

  if (listings.length === 0) {
    return (
      <EmptyState
        title="You haven’t listed anything yet"
        description="Post your first item and it shows up on the campus feed straight away."
        action={
          <LinkButton href="/listings/new" pill>
            Sell something
          </LinkButton>
        }
      />
    );
  }

  return (
    <>
      <p className="px-1 pb-2 text-sm text-muted">
        {listings.length} listing{listings.length === 1 ? '' : 's'}
      </p>
      {error && (
        <p role="alert" className="mb-2 rounded-lg bg-danger-soft p-3 text-sm text-danger-strong">
          {error}
        </p>
      )}
      <ul className="flex flex-col divide-y divide-hairline">
        {listings.map((listing) => {
          const sold = listing.status === 'sold';
          return (
            <li key={listing.id} className="flex items-center gap-3 py-3">
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-surface-muted">
                {listing.thumbnail_url && (
                  <Image
                    src={listing.thumbnail_url}
                    alt=""
                    fill
                    sizes="56px"
                    className={cn('object-cover', sold && 'opacity-50')}
                  />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 truncate text-sm font-medium">
                  <span className="truncate">{listing.title}</span>
                  {sold && <Badge tone="neutral">Sold</Badge>}
                </p>
                <p className="text-sm text-muted">
                  {formatPrice(listing.price_cents)} ·{' '}
                  <RelativeTime iso={listing.created_at} />
                </p>
                <p className="text-xs text-muted">{formatCondition(listing.condition)}</p>
              </div>
              <IconButton
                label={sold ? `Relist ${listing.title}` : `Mark ${listing.title} as sold`}
                tone={sold ? 'default' : 'muted'}
                onClick={() => toggleSold(listing)}
                disabled={pending}
                className={cn(sold && 'text-brand')}
              >
                <TagIcon className="h-4 w-4" />
              </IconButton>
              <LinkIconButton
                href={`/listings/${listing.id}/edit`}
                label={`Edit ${listing.title}`}
                tone="muted"
              >
                <PencilIcon className="h-4 w-4" />
              </LinkIconButton>
              <IconButton
                label={`Delete ${listing.title}`}
                tone="danger"
                onClick={() => setConfirming(listing)}
              >
                <TrashIcon className="h-4 w-4" />
              </IconButton>
            </li>
          );
        })}
      </ul>

      <ConfirmDialog
        open={!!confirming}
        title="Delete listing?"
        description={
          confirming
            ? `“${confirming.title}” will be removed from the feed. Chats about it are kept.`
            : undefined
        }
        confirmLabel="Delete"
        confirmingLabel="Deleting…"
        busy={pending}
        onConfirm={confirmDelete}
        onCancel={() => setConfirming(null)}
      />
    </>
  );
}

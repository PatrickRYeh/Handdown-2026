import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { ListingCard } from '@/components/listing-card';
import { BackButton } from '@/components/back-button';
import { EmptyState, LinkButton } from '@/components/ui';
import { HeartIcon } from '@/components/icons';
import type { Listing } from '@/lib/types';

// Saved listings (plan finding C6). The Save action already wrote to
// saved_listings and RLS already kept each user's saves private — there was
// simply no screen that read them back.
export default async function SavedListingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  // RLS restricts saved_listings to uid = auth.uid(); the filter drops any
  // listing that has since been soft-deleted.
  const { data } = await supabase
    .from('saved_listings')
    .select('created_at, listing:listings(*)')
    .order('created_at', { ascending: false });

  const listings = ((data ?? []) as unknown as { listing: Listing | null }[])
    .map((row) => row.listing)
    .filter((l): l is Listing => !!l && l.status !== 'deleted');

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 py-4">
      <header className="flex items-center gap-3 py-2">
        <BackButton fallback="/profile" />
        <h1 className="text-lg font-semibold">Saved</h1>
      </header>

      {listings.length === 0 ? (
        <EmptyState
          icon={<HeartIcon className="h-10 w-10" />}
          title="Nothing saved yet"
          description="Tap Save on a listing and it waits for you here."
          action={
            <LinkButton href="/campus" pill>
              Browse listings
            </LinkButton>
          }
        />
      ) : (
        <div className="grid grid-cols-2 gap-3 py-2">
          {listings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      )}
    </main>
  );
}

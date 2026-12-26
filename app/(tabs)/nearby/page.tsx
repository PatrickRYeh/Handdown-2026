import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { fetchListingsPage } from '@/lib/listings';
import { ListingFeed } from '@/components/listing-feed';
import { EmptyState, LinkButton } from '@/components/ui';
import { NearbyIcon } from '@/components/icons';

// Neighborhood feed (PRD §6.9): the same feed, filtered to the region on the
// signed-in user's profile. The query already supported a region filter —
// nothing called it until now.
export default async function NearbyPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('campus_region')
    .eq('uid', user.id)
    .maybeSingle();

  const regionId = profile?.campus_region ?? null;

  // Without a region there is nothing to filter by, and showing the unfiltered
  // campus feed here would just duplicate the Campus tab.
  if (!regionId) {
    return (
      <div className="flex flex-col">
        <header className="sticky top-0 z-30 border-b border-hairline bg-surface/95 px-5 pb-3 pt-5 backdrop-blur">
          <h1 className="text-2xl font-bold text-brand">Neighborhood</h1>
        </header>
        <EmptyState
          icon={<NearbyIcon className="h-10 w-10" />}
          title="Set your campus region"
          description="Tell us where you live and this tab shows only the listings near you."
          action={
            <LinkButton href="/profile/edit" pill>
              Set your region
            </LinkButton>
          }
        />
      </div>
    );
  }

  const initialPage = await fetchListingsPage(supabase, { regionId });

  return (
    <ListingFeed initialPage={initialPage} scope="nearby" regionId={regionId} />
  );
}

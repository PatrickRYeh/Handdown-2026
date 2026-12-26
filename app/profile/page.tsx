import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { signOut } from '@/app/login/actions';
import { Avatar } from '@/components/avatar';
import { BackButton } from '@/components/back-button';
import { RatingStars } from '@/components/rating-stars';
import { formatClassYearMajor } from '@/lib/format';
import { PROFILE_COLUMNS } from '@/lib/profiles';
import { Card, CardLink, LinkButton, Row, RowGroup } from '@/components/ui';
import { ChevronRightIcon } from '@/components/icons';
import type { Profile } from '@/lib/types';

// Own profile (PRD §6.7): profile card, Location + Ratings rows, Selling and
// Saved sections, edit, sign out.
export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data } = await supabase
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .eq('uid', user.id)
    .maybeSingle();
  const profile = data as Profile | null;
  const name = profile?.full_name || user.email || '';

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 py-4">
      <header className="flex items-center gap-3 py-2">
        <BackButton />
        <h1 className="flex-1 text-lg font-semibold">Profile</h1>
        <LinkButton href="/profile/edit" variant="outline" pill>
          Edit
        </LinkButton>
      </header>

      <Card className="flex items-center gap-4">
        <Avatar name={name} url={profile?.avatar_url ?? null} size={56} />
        <div className="min-w-0">
          <p className="truncate font-semibold">{name}</p>
          <p className="truncate text-sm text-muted">
            {formatClassYearMajor(
              profile?.class_year ?? null,
              profile?.major ?? null,
            ) || 'Add your class year and major'}
          </p>
        </div>
      </Card>

      <RowGroup>
        <Row label="Location">{profile?.campus_region ?? 'Not set'}</Row>
        <Row label="Ratings">
          <RatingStars
            rating={profile?.rating ?? 0}
            count={profile?.rating_count ?? 0}
          />
        </Row>
      </RowGroup>

      <CardLink
        href="/profile/listings"
        className="flex items-center justify-between gap-3"
      >
        <div>
          <p className="font-medium">Your Listings</p>
          <p className="text-sm text-muted">Manage what you’re selling</p>
        </div>
        <ChevronRightIcon className="h-5 w-5 shrink-0 text-muted" />
      </CardLink>

      <CardLink
        href="/profile/saved"
        className="flex items-center justify-between gap-3"
      >
        <div>
          <p className="font-medium">Saved</p>
          <p className="text-sm text-muted">Listings you’ve hearted</p>
        </div>
        <ChevronRightIcon className="h-5 w-5 shrink-0 text-muted" />
      </CardLink>

      <form action={signOut} className="mt-4">
        <button
          type="submit"
          className="w-full rounded-lg border border-hairline px-4 py-2.5 text-sm font-medium text-danger transition-colors hover:bg-danger-soft"
        >
          Sign out
        </button>
      </form>
    </main>
  );
}

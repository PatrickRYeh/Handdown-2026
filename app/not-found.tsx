import { EmptyState, LinkButton } from '@/components/ui';
import { SearchIcon } from '@/components/icons';

// Unknown routes (PRD §6.1). This replaces the draft's "404 if anything goes
// wrong" — real errors are handled by the error.tsx boundaries instead.
export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md items-center justify-center px-6">
      <EmptyState
        icon={<SearchIcon className="h-10 w-10" />}
        title="We couldn’t find that page"
        description="The listing may have been sold or removed, or the link may be wrong."
        action={
          <LinkButton href="/campus" pill>
            Go to the feed
          </LinkButton>
        }
      />
    </main>
  );
}

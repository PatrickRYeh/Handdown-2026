'use client';

// Shared body for every error.tsx boundary (PRD §9). One component so a failure
// on the feed, a listing, or a chat all recover the same way — and so the retry
// button behaves identically everywhere.
import { useEffect } from 'react';
import { Button, EmptyState, LinkButton } from '@/components/ui';
import { AlertIcon } from '@/components/icons';

export function ErrorView({
  error,
  reset,
  title = 'Something went wrong',
  description = 'This is usually a dropped connection. Try again — nothing was lost.',
  homeHref = '/campus',
  homeLabel = 'Go to the feed',
}: {
  error: Error & { digest?: string };
  reset: () => void;
  title?: string;
  description?: string;
  homeHref?: string;
  homeLabel?: string;
}) {
  useEffect(() => {
    // Until an error reporter is wired up (plan Phase 9), the console is the
    // only place a production stack trace survives.
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md items-center justify-center px-6">
      <EmptyState
        icon={<AlertIcon className="h-10 w-10" />}
        title={title}
        description={description}
        action={
          <div className="flex flex-col items-center gap-3">
            <div className="flex gap-2">
              <Button pill onClick={reset}>
                Try again
              </Button>
              <LinkButton href={homeHref} variant="outline" pill>
                {homeLabel}
              </LinkButton>
            </div>
            {error.digest && (
              <p className="font-mono text-[11px] text-muted">
                Reference: {error.digest}
              </p>
            )}
          </div>
        }
      />
    </main>
  );
}

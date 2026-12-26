'use client';

import { ErrorView } from '@/components/error-view';

export default function RouteError(props: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorView
      {...props}
      title="Couldn’t load this listing"
      description="The listing may have just been removed, or the connection dropped."
      homeHref="/campus"
      homeLabel="Go to the feed"
    />
  );
}

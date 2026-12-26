'use client';

import { ErrorView } from '@/components/error-view';

export default function RouteError(props: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorView
      {...props}
      title="Couldn’t load the feed"
      description="We couldn’t reach the listings just now. Try again in a moment."
      homeHref="/profile"
      homeLabel="Go to your profile"
    />
  );
}

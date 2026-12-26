'use client';

import { ErrorView } from '@/components/error-view';

export default function RouteError(props: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorView
      {...props}
      title="Couldn’t load your chats"
      description="Your messages are safe — this was a problem fetching them."
      homeHref="/campus"
      homeLabel="Go to the feed"
    />
  );
}

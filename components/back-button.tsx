'use client';

import { useRouter } from 'next/navigation';
import { BackIcon } from '@/components/icons';
import { IconButton } from '@/components/ui';

// Header back button (PRD §6.3, §6.7). Uses history when there is one so the
// user returns to wherever they came from (feed, Your Listings, a profile).
export function BackButton({ fallback = '/campus' }: { fallback?: string }) {
  const router = useRouter();
  return (
    <IconButton
      label="Back"
      onClick={() => {
        if (window.history.length > 1) router.back();
        else router.push(fallback);
      }}
    >
      <BackIcon className="h-5 w-5" />
    </IconButton>
  );
}

'use client';

// Save toggle (PRD §6.3), backed by saved_listings. Optimistic: the heart
// flips immediately and reverts only if the server action fails.
import { useState, useTransition } from 'react';
import { toggleSave } from '@/app/listings/actions';
import { HeartIcon } from '@/components/icons';
import { Button } from '@/components/ui';
import { cn } from '@/lib/cn';

export function SaveButton({
  listingId,
  initialSaved,
}: {
  listingId: string;
  initialSaved: boolean;
}) {
  const [saved, setSaved] = useState(initialSaved);
  const [, startTransition] = useTransition();

  function handleClick() {
    const next = !saved;
    setSaved(next);
    startTransition(async () => {
      const result = await toggleSave(listingId, next);
      if (result.error) setSaved(!next); // revert on failure
    });
  }

  return (
    <Button
      variant="outline"
      pill
      onClick={handleClick}
      aria-pressed={saved}
      aria-label={saved ? 'Remove from saved' : 'Save listing'}
      className={cn(saved && 'border-brand bg-brand-soft text-brand')}
    >
      <HeartIcon filled={saved} className="h-4 w-4" />
      {saved ? 'Saved' : 'Save'}
    </Button>
  );
}

'use client';

// Share action (PRD §6.3): Web Share API where available (mobile), otherwise
// copy the link with visible feedback.
import { useState } from 'react';
import { ShareIcon } from '@/components/icons';
import { Button } from '@/components/ui';

export function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch {
        // user dismissed the share sheet — not an error
      }
      return;
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Button variant="outline" pill aria-label="Share listing" onClick={handleShare}>
      <ShareIcon className="h-4 w-4" />
      {copied ? 'Link copied' : 'Share'}
    </Button>
  );
}

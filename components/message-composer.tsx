'use client';

// Listing-detail message composer (PRD §6.3, §7.4): pre-filled greeting, Bid
// shortcut ("Bid" = pre-filled offer message in v1), and Send → get-or-create
// conversation → route to the chat. Idempotent server-side: sending twice
// reuses the same conversation.
//
// The seller is resolved server-side from the listing row, so this component
// deliberately does not take (or trust) a seller id.
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { formatPrice } from '@/lib/format';
import { Button, Textarea } from '@/components/ui';

export function MessageComposer({
  listingId,
  priceCents,
}: {
  listingId: string;
  priceCents: number;
}) {
  const router = useRouter();
  const [message, setMessage] = useState("Still selling? I'm interested :)");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  // v1 "Bid": pre-fill an offer at ~90% of asking, rounded to the dollar.
  const bidCents = Math.max(100, Math.round((priceCents * 0.9) / 100) * 100);

  async function handleSend() {
    const content = message.trim();
    if (!content || sending) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ listing_id: listingId, initial_message: content }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? 'Could not send your message. Try again.');
        setSending(false);
        return;
      }
      router.push(`/chats/${json.conversation_id}`);
    } catch {
      setError('Network problem — check your connection and try again.');
      setSending(false);
    }
  }

  return (
    <div className="rounded-2xl border border-hairline bg-surface p-3">
      <label htmlFor="composer" className="sr-only">
        Message the seller
      </label>
      <Textarea
        id="composer"
        value={message}
        onChange={(e) => {
          setMessage(e.target.value);
          setError(null);
        }}
        rows={2}
        maxLength={500}
        className="resize-none border-0 bg-transparent px-1 py-1 focus:shadow-none"
      />
      <div className="mt-2 flex items-center gap-2">
        <Button
          variant="outline"
          pill
          disabled={sending}
          onClick={() => setMessage(`Would you take ${formatPrice(bidCents)}?`)}
        >
          Bid {formatPrice(bidCents)}
        </Button>
        <div className="flex-1" />
        <Button
          pill
          onClick={handleSend}
          disabled={!message.trim()}
          loading={sending}
        >
          {sending ? 'Sending…' : 'Send'}
        </Button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

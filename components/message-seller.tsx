"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { MessageBox } from "@/components/message-box";
import { Button } from "@/components/ui/button";
import { CHATS_KEY, startChat } from "@/lib/chats";
import { createClient } from "@/lib/supabase/client";

const GREETING = "Still selling? I'm interested :)";
const OFFER = "Would you take $?";

/** The message bar on a listing. Sending opens the chat with the seller. */
export function MessageSeller({ listingId }: { listingId: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const draftRef = useRef<{ id: string; content: string }>(null);
  const [text, setText] = useState(GREETING);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string>();

  function bid() {
    setText(OFFER);
    // Wait for the new text, then put the cursor where the amount goes.
    requestAnimationFrame(() => {
      boxRef.current?.focus();
      boxRef.current?.setSelectionRange(OFFER.length - 1, OFFER.length - 1);
    });
  }

  async function send() {
    const content = text.trim();
    // The same text keeps its id, so trying again can't send it twice.
    if (draftRef.current?.content !== content) draftRef.current = { id: crypto.randomUUID(), content };
    setSending(true);
    setProblem(undefined);
    try {
      const chatId = await startChat(createClient(), listingId, draftRef.current);
      draftRef.current = null;
      setText(GREETING);
      void queryClient.invalidateQueries({ queryKey: CHATS_KEY });
      router.push(`/chats/${chatId}`);
    } catch (error) {
      setProblem((error as Error).message);
    }
    setSending(false);
  }

  return (
    <div className="sticky bottom-0 -mx-4 mt-auto -mb-[calc(2rem+env(safe-area-inset-bottom))] flex flex-col gap-2 border-t bg-background px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
      {problem && (
        <p role="alert" className="text-sm text-destructive">
          {problem}
        </p>
      )}
      <MessageBox label="Message to the seller" text={text} onText={setText} onSend={send} sending={sending} boxRef={boxRef}>
        <Button type="button" variant="outline" className="h-11 text-base" onClick={bid} disabled={sending}>
          Bid
        </Button>
      </MessageBox>
    </div>
  );
}

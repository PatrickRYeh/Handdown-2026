"use client";

import { SendHorizontal } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

const OFFER = "Would you take $?";

/** The message bar on a listing. Phase 5 connects Send. */
export function MessageComposer() {
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState("Still selling? I'm interested :)");

  function bid() {
    setText(OFFER);
    // Wait for the new text, then put the cursor where the amount goes.
    requestAnimationFrame(() => {
      boxRef.current?.focus();
      boxRef.current?.setSelectionRange(OFFER.length - 1, OFFER.length - 1);
    });
  }

  return (
    <div className="sticky bottom-0 -mx-4 mt-auto -mb-[calc(2rem+env(safe-area-inset-bottom))] border-t bg-background px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
      <div className="flex items-end gap-2">
        <Button variant="outline" className="h-11 text-base" onClick={bid}>
          Bid
        </Button>
        <Textarea
          ref={boxRef}
          aria-label="Message to the seller"
          rows={1}
          maxLength={2000}
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="max-h-32 min-h-11 flex-1 resize-none py-2.5 text-base md:text-base"
        />
        <Button size="icon" className="size-11" aria-label="Send" aria-describedby="send-note" disabled>
          <SendHorizontal aria-hidden className="size-5" />
        </Button>
      </div>
      <p id="send-note" className="pt-1 text-xs text-muted-foreground">
        Sending messages is coming soon.
      </p>
    </div>
  );
}

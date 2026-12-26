"use client";

import { SendHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MAX_MESSAGE } from "@/lib/chats";

type Props = {
  label: string;
  text: string;
  onText: (text: string) => void;
  onSend: () => void;
  sending?: boolean;
  boxRef?: React.Ref<HTMLTextAreaElement>;
  children?: React.ReactNode;
};

/** The text box and Send button. `children` go in front, such as the Bid button. */
export function MessageBox({ label, text, onText, onSend, sending = false, boxRef, children }: Props) {
  const ready = text.trim() !== "" && !sending;
  return (
    <form
      className="flex items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (ready) onSend();
      }}
    >
      {children}
      <Textarea
        ref={boxRef}
        aria-label={label}
        placeholder="Message"
        rows={1}
        maxLength={MAX_MESSAGE}
        value={text}
        onChange={(event) => onText(event.target.value)}
        onKeyDown={(event) => {
          // Enter sends on a computer. Phone keyboards have no Shift+Enter, so there it adds a line.
          if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
          if (!window.matchMedia("(pointer: fine)").matches) return;
          event.preventDefault();
          if (ready) onSend();
        }}
        className="max-h-32 min-h-11 flex-1 resize-none py-2.5 text-base md:text-base"
      />
      {/* Keeps the keyboard open on phones: tapping Send doesn't take focus from the box. */}
      <Button type="submit" size="icon" className="size-11" aria-label="Send" disabled={!ready} onPointerDown={(event) => event.preventDefault()}>
        <SendHorizontal aria-hidden className="size-5" />
      </Button>
    </form>
  );
}

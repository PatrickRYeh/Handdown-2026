"use client";

import { Share } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

/** Opens the phone's share menu, or copies the link where there isn't one. */
export function ShareButton({ path, title }: { path: string; title: string }) {
  const [message, setMessage] = useState<string>();

  async function share() {
    const url = new URL(path, window.location.origin).href;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        // They closed the share menu.
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Link copied");
    } catch {
      setMessage("Copy the link from your browser's address bar.");
    }
    setTimeout(() => setMessage(undefined), 4000);
  }

  return (
    <div className="flex flex-1 flex-col gap-1">
      <Button variant="outline" className="h-11 text-base" onClick={share}>
        <Share aria-hidden className="size-5" />
        Share
      </Button>
      <p role="status" className="text-center text-sm text-muted-foreground empty:hidden">
        {message}
      </p>
    </div>
  );
}

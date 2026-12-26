"use client";

import { Heart } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { setListingSaved } from "@/app/(app)/listings/actions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function SaveButton({ id, saved }: { id: string; saved: boolean }) {
  // Shows the change at once, and falls back to the real state if saving fails.
  const [shown, setShown] = useOptimistic(saved);
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  const toggle = () =>
    startTransition(async () => {
      setFailed(false);
      setShown(!shown);
      const result = await setListingSaved(id, !shown).catch(() => ({ error: "offline" }));
      setFailed(!!result.error);
    });

  return (
    <div className="flex flex-1 flex-col gap-1">
      <Button variant="outline" className="h-11 text-base" aria-pressed={shown} disabled={pending} onClick={toggle}>
        <Heart aria-hidden className={cn("size-5", shown && "fill-brand text-brand")} />
        {shown ? "Saved" : "Save"}
      </Button>
      {failed && (
        <p role="alert" className="text-sm text-destructive">
          Couldn&apos;t save that. Please try again.
        </p>
      )}
    </div>
  );
}

"use client";

import { Heart } from "lucide-react";
import { setListingSaved } from "@/app/(app)/listings/actions";
import { Button } from "@/components/ui/button";
import { useToggle } from "@/lib/use-toggle";
import { cn } from "@/lib/utils";

export function SaveButton({ id, saved }: { id: string; saved: boolean }) {
  const { on, pending, failed, toggle } = useToggle(saved, (next) => setListingSaved(id, next));
  return (
    <div className="flex flex-1 flex-col gap-1">
      <Button variant="outline" className="h-11 text-base" aria-pressed={on} disabled={pending} onClick={toggle}>
        <Heart aria-hidden className={cn("size-5", on && "fill-brand text-brand")} />
        {on ? "Saved" : "Save"}
      </Button>
      {failed && (
        <p role="alert" className="text-sm text-destructive">
          Couldn&apos;t save that. Please try again.
        </p>
      )}
    </div>
  );
}

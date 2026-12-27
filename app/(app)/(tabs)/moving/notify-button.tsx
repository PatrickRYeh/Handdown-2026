"use client";

import { Bell, BellRing } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Enums } from "@/lib/database.types";
import { useToggle } from "@/lib/use-toggle";
import { setMovingInterest } from "./actions";

type Props = { tier: Enums<"moving_tier">; name: string; interested: boolean };

export function NotifyButton({ tier, name, interested }: Props) {
  const { on, pending, failed, toggle } = useToggle(interested, (next) => setMovingInterest(tier, next));
  const Icon = on ? BellRing : Bell;
  return (
    <>
      <Button
        variant={on ? "outline" : "default"}
        className="h-11 text-base"
        aria-label={`Notify me about ${name}`}
        aria-pressed={on}
        disabled={pending}
        onClick={toggle}
      >
        <Icon aria-hidden className="size-5" />
        {on ? "You're on the list" : "Notify me"}
      </Button>
      {failed && (
        <p role="alert" className="text-sm text-destructive">
          Couldn&apos;t save that. Please try again.
        </p>
      )}
    </>
  );
}

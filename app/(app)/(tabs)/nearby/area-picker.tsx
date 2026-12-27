"use client";

import { MapPin } from "lucide-react";
import { useState, useTransition } from "react";
import { setRegion } from "@/app/(app)/profile/actions";
import { Button } from "@/components/ui/button";
import { NEARBY_REGIONS } from "@/lib/listing-schema";

/** Asks for an area. Once it's saved, the page shows the feed instead. */
export function AreaPicker() {
  const [pending, startTransition] = useTransition();
  const [problem, setProblem] = useState<string>();

  const choose = (region: (typeof NEARBY_REGIONS)[number]) =>
    startTransition(async () => {
      setProblem(undefined);
      const { error } = await setRegion(region).catch(() => ({ error: "Couldn't save that. Check your connection and try again." }));
      setProblem(error);
    });

  return (
    <main className="m-auto flex w-full max-w-sm flex-col items-center gap-3 px-6 py-12 text-center">
      <MapPin aria-hidden className="size-8 text-brand" />
      <h1 className="text-2xl font-semibold">What&apos;s your area?</h1>
      <p className="text-muted-foreground">See listings close to you. Your area also shows on your profile.</p>
      <div className="mt-2 flex w-full flex-col gap-2">
        {NEARBY_REGIONS.map((region) => (
          <Button key={region} variant="outline" className="h-12 text-base" disabled={pending} onClick={() => choose(region)}>
            {region}
          </Button>
        ))}
      </div>
      {problem && (
        <p role="alert" className="text-sm text-destructive">
          {problem}
        </p>
      )}
    </main>
  );
}

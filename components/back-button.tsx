"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

/**
 * Returns to wherever you came from inside Handdown. If you arrived from
 * outside, such as a shared link, it goes to the campus feed instead.
 */
export function BackButton() {
  const router = useRouter();
  return (
    <Button asChild variant="ghost" className="-ml-2 h-11 self-start px-2 text-base">
      <Link
        href="/campus"
        onClick={(event) => {
          // canGoBack only counts pages on this site.
          const { navigation } = window as { navigation?: { canGoBack: boolean } };
          if (!navigation?.canGoBack || event.metaKey || event.ctrlKey) return;
          event.preventDefault();
          router.back();
        }}
      >
        <ChevronLeft aria-hidden className="size-5" />
        Back
      </Link>
    </Button>
  );
}

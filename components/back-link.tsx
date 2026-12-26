import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export function BackLink() {
  return (
    <Button asChild variant="ghost" className="h-11 self-start px-2 text-base">
      <Link href="/campus">
        <ChevronLeft aria-hidden className="size-5" />
        Campus
      </Link>
    </Button>
  );
}

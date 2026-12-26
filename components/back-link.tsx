import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export function BackLink({ href, children }: { href: React.ComponentProps<typeof Link>["href"]; children: string }) {
  return (
    <Button asChild variant="ghost" className="-ml-2 h-11 self-start px-2 text-base">
      <Link href={href}>
        <ChevronLeft aria-hidden className="size-5" />
        {children}
      </Link>
    </Button>
  );
}

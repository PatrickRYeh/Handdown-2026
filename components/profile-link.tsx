import { CircleUser } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export function ProfileLink() {
  return (
    <Button asChild variant="ghost" size="icon" className="size-11">
      <Link href="/profile" aria-label="Your profile">
        <CircleUser aria-hidden className="size-6" />
      </Link>
    </Button>
  );
}

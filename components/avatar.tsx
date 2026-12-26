import Image from "next/image";
import { avatarUrl } from "@/lib/photos";
import { cn } from "@/lib/utils";

/** A profile picture, or the person's initials. Decorative: always show the name next to it. */
export function Avatar({ name, path, className }: { name: string; path: string | null; className?: string }) {
  const words = name.trim().split(/\s+/);
  const initials = [words[0], words.length > 1 ? words.at(-1) : ""].map((word) => [...(word ?? "")][0] ?? "").join("");
  return (
    <span
      aria-hidden
      className={cn("relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-soft font-semibold text-brand", className)}
    >
      {path ? <Image src={avatarUrl(path)} alt="" fill sizes="96px" className="object-cover" /> : initials.toUpperCase() || "?"}
    </span>
  );
}

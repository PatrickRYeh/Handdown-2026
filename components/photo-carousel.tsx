"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";
import { photoUrl } from "@/lib/photos";
import { cn } from "@/lib/utils";

/** Swipe on a phone, arrows on a computer. Shows whole photos, never cropped. */
export function PhotoCarousel({ paths, title }: { paths: string[]; title: string }) {
  const stripRef = useRef<HTMLUListElement>(null);
  const [current, setCurrent] = useState(0);
  const many = paths.length > 1;

  const show = (index: number) => {
    const strip = stripRef.current;
    strip?.scrollTo({ left: index * strip.clientWidth, behavior: "smooth" });
  };

  return (
    <section aria-label="Photos" className="flex flex-col gap-2">
      <div className="relative overflow-hidden rounded-xl bg-muted">
        <ul
          ref={stripRef}
          tabIndex={many ? 0 : undefined}
          aria-label={many ? "Photo gallery, scrolls sideways" : undefined}
          onScroll={({ currentTarget: strip }) => setCurrent(Math.round(strip.scrollLeft / strip.clientWidth))}
          className="flex aspect-square snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none]"
        >
          {paths.map((path, index) => (
            <li key={path} className="relative size-full shrink-0 snap-center snap-always">
              <Image
                src={photoUrl(path)}
                alt={many ? `${title}, photo ${index + 1} of ${paths.length}` : title}
                fill
                sizes="(min-width: 512px) 480px, 100vw"
                preload={index === 0}
                className="object-contain"
              />
            </li>
          ))}
        </ul>
        {many && (
          <>
            <Arrow label="Previous photo" side="left-2" hidden={current === 0} onClick={() => show(current - 1)}>
              <ChevronLeft aria-hidden />
            </Arrow>
            <Arrow label="Next photo" side="right-2" hidden={current === paths.length - 1} onClick={() => show(current + 1)}>
              <ChevronRight aria-hidden />
            </Arrow>
          </>
        )}
      </div>
      {many && (
        <div aria-hidden className="flex justify-center gap-1.5">
          {paths.map((path, index) => (
            <span key={path} className={cn("size-2 rounded-full", index === current ? "bg-brand" : "bg-border")} />
          ))}
        </div>
      )}
    </section>
  );
}

function Arrow({ label, side, hidden, ...props }: { label: string; side: string; hidden: boolean } & React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={hidden}
      className={cn(
        "absolute top-1/2 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full bg-background/90 shadow disabled:invisible sm:flex",
        side,
      )}
      {...props}
    />
  );
}

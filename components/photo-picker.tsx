"use client";

import { ChevronLeft, ChevronRight, ImagePlus, X } from "lucide-react";
import Image from "next/image";
import { useId, useState } from "react";
import { MAX_PHOTOS } from "@/lib/photos";
import { preparePhoto } from "@/lib/prepare-photo";
import { cn } from "@/lib/utils";

/** `path` is set once it's uploaded. Until then `blob` holds the photo. */
export type Photo = { key: string; preview: string; path?: string; blob?: Blob };

type Props = {
  photos: Photo[];
  onChange: (update: (photos: Photo[]) => Photo[]) => void;
  onBusy: (busy: boolean) => void;
  error?: string;
  disabled: boolean;
};

export function PhotoPicker({ photos, onChange, onBusy, error, disabled }: Props) {
  const [dragging, setDragging] = useState(false);
  const [preparing, setPreparing] = useState(0);
  const [problem, setProblem] = useState<string>();
  const helpId = useId();
  const full = photos.length >= MAX_PHOTOS;
  const locked = disabled || preparing > 0;

  async function add(files: File[]) {
    if (locked || files.length === 0) return;
    const room = MAX_PHOTOS - photos.length;
    const chosen = files.slice(0, room);
    const problems = files.length > room ? [`Only ${MAX_PHOTOS} photos fit, so some were left out.`] : [];
    setProblem(undefined);
    onBusy(true);
    // One at a time: decoding ten phone photos at once can crash a phone browser.
    for (const [index, file] of chosen.entries()) {
      setPreparing(chosen.length - index);
      try {
        const blob = await preparePhoto(file);
        const photo = { key: crypto.randomUUID(), preview: URL.createObjectURL(blob), blob };
        onChange((current) => [...current, photo]);
      } catch {
        problems.push(`"${file.name}" couldn't be opened. Try a JPEG or PNG.`);
      }
    }
    setPreparing(0);
    setProblem(problems.join(" ") || undefined);
    onBusy(false);
  }

  const remove = (photo: Photo) => {
    if (photo.blob) URL.revokeObjectURL(photo.preview);
    onChange((current) => current.filter(({ key }) => key !== photo.key));
  };
  const move = (from: number, to: number) =>
    onChange((current) => {
      const next = [...current];
      next.splice(to, 0, ...next.splice(from, 1));
      return next;
    });

  const message = error ?? problem;
  return (
    <fieldset
      className="flex flex-col gap-2"
      aria-describedby={helpId}
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        void add([...event.dataTransfer.files]);
      }}
    >
      <legend className="mb-2 text-sm font-medium">
        Photos ({photos.length}/{MAX_PHOTOS})
      </legend>
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {photos.map((photo, index) => (
          <li key={photo.key} className="flex flex-col gap-1">
            <div className="relative aspect-square overflow-hidden rounded-xl bg-muted">
              <Image src={photo.preview} alt={`Photo ${index + 1}`} fill sizes="160px" unoptimized={!!photo.blob} className="object-cover" />
              {index === 0 && (
                <span className="absolute bottom-1 left-1 rounded-full bg-brand px-2 py-0.5 text-xs font-medium text-white">Cover</span>
              )}
              <PhotoButton label={`Remove photo ${index + 1}`} disabled={locked} onClick={() => remove(photo)}
                className="absolute top-1 right-1 rounded-full bg-black/60 text-white">
                <X aria-hidden className="size-5" />
              </PhotoButton>
            </div>
            {photos.length > 1 && (
              <div className="flex justify-between">
                <PhotoButton label={`Move photo ${index + 1} earlier`} disabled={locked || index === 0} onClick={() => move(index, index - 1)}>
                  <ChevronLeft aria-hidden className="size-5" />
                </PhotoButton>
                <PhotoButton label={`Move photo ${index + 1} later`} disabled={locked || index === photos.length - 1} onClick={() => move(index, index + 1)}>
                  <ChevronRight aria-hidden className="size-5" />
                </PhotoButton>
              </div>
            )}
          </li>
        ))}
        {!full && (
          <li className={cn(photos.length === 0 && "col-span-full")}>
            <label
              className={cn(
                "flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed text-center text-sm text-muted-foreground has-focus-visible:border-ring has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                photos.length === 0 ? "h-44" : "aspect-square",
                dragging && "border-brand bg-brand-soft",
                error && "border-destructive",
                locked && "cursor-default opacity-50",
              )}
            >
              <ImagePlus aria-hidden className="size-7 text-brand" />
              {preparing > 0 ? `Preparing ${preparing}…` : photos.length === 0 ? "Add photos" : "Add more"}
              {/* Naming these types makes iPhones convert their HEIC photos to JPEG. */}
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                disabled={locked}
                aria-invalid={!!error}
                onChange={(event) => {
                  void add([...(event.target.files ?? [])]);
                  event.target.value = "";
                }}
              />
            </label>
          </li>
        )}
      </ul>
      <p id={helpId} role={message ? "alert" : undefined} className={cn("text-sm", message ? "text-destructive" : "text-muted-foreground")}>
        {message ?? "The first photo is the cover. Location details are removed from every photo."}
      </p>
    </fieldset>
  );
}

function PhotoButton({ label, className, ...props }: { label: string } & React.ComponentProps<"button">) {
  return (
    <button type="button" aria-label={label} title={label}
      className={cn("flex size-9 items-center justify-center rounded-lg disabled:opacity-30", className)} {...props} />
  );
}

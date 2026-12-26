import Image from "next/image";
import { photoUrl } from "@/lib/photos";

/** A listing's photo, or its first letter on a soft colour if it has none. */
export function ListingThumbnail({ id, title, path, sizes }: { id: string; title: string; path: string | null; sizes: string }) {
  if (path) return <Image src={photoUrl(path)} alt={title} fill sizes={sizes} className="object-cover" />;
  const hue = [...id].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) % 360, 0);
  return (
    <div
      aria-hidden
      className="flex size-full items-center justify-center text-4xl font-semibold"
      style={{ backgroundColor: `hsl(${hue} 70% 90%)`, color: `hsl(${hue} 55% 35%)` }}
    >
      {title.charAt(0).toUpperCase()}
    </div>
  );
}

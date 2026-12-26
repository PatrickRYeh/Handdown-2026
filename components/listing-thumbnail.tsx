import Image from "next/image";

/** A listing's photo, or its first letter on a soft colour if it has none. */
export function ListingThumbnail({ id, title, url, sizes }: { id: string; title: string; url: string | null; sizes: string }) {
  if (url) return <Image src={url} alt={title} fill sizes={sizes} className="object-cover" />;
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

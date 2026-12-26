import type { Category, Condition } from "@/lib/listings";

/** 4500 → "$45", 4550 → "$45.50", 120000 → "$1,200". */
export function formatPrice(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}

export const CONDITION_LABELS: Record<Condition, string> = {
  new: "New",
  like_new: "Like new",
  good: "Good",
  fair: "Fair",
  used: "Used",
};

export const CATEGORY_LABELS: Record<Category, string> = {
  furniture: "Furniture",
  apparel: "Clothing",
  electronics: "Electronics",
  books: "Books",
  other: "Other",
};

/** "Class of 2027 · Economics", skipping whatever is missing. */
export function formatClassYearMajor(classYear: number | null, major: string | null): string {
  return [classYear && `Class of ${classYear}`, major].filter(Boolean).join(" · ");
}

/** "now", "5m ago", "3h ago", "Yesterday", "4d ago", then "Jan 15" (with the year if it isn't this one). */
export function formatRelativeTime(iso: string, now = new Date()): string {
  const then = new Date(iso);
  const minutes = Math.floor((now.getTime() - then.getTime()) / 60_000);
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days}d ago`;
  return then.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: then.getFullYear() === now.getFullYear() ? undefined : "numeric",
  });
}

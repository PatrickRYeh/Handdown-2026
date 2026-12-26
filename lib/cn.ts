/** Join conditional class names. Kept dependency-free — clsx in eight lines. */
export function cn(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

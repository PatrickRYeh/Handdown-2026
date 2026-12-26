const HOME = "/campus";
const BASE = "http://internal.invalid";

/**
 * Only allows redirects to a path on our own site. Parsing the value the way a
 * browser does catches tricks like "//evil.com" and "/\evil.com".
 */
export function safeNext(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/")) return HOME;
  try {
    const url = new URL(value, BASE);
    const path = url.pathname + url.search;
    // "/.//evil.com" parses to the path "//evil.com", so check the result too.
    return url.origin === BASE && !path.startsWith("//") ? path : HOME;
  } catch {
    return HOME;
  }
}

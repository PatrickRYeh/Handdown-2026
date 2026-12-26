import { describe, expect, it } from "vitest";
import { safeNext } from "../lib/safe-next";

describe("safeNext", () => {
  it.each(["/campus", "/listings/123?from=feed"])("keeps %s", (path) => expect(safeNext(path)).toBe(path));
  it.each(["https://evil.com", "//evil.com", "/\\evil.com", "/\t/evil.com", "/.//evil.com", "/x/..//evil.com", "javascript:alert(1)", "", null, undefined])(
    "sends %j to the home feed", (value) => expect(safeNext(value)).toBe("/campus"));
});

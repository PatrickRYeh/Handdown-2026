import { describe, expect, it } from "vitest";
import { formatClassYearMajor, formatPrice, formatRelativeTime } from "@/lib/format";

it.each([[4500, "$45"], [4550, "$45.50"], [4505, "$45.05"], [120000, "$1,200"], [1, "$0.01"]])(
  "formats %i cents as %s", (cents, text) => expect(formatPrice(cents)).toBe(text));

it.each([
  [2027, "Economics", "Class of 2027 · Economics"],
  [2027, null, "Class of 2027"],
  [null, "Economics", "Economics"],
  [null, null, ""],
])("formats class year %s and major %s", (year, major, text) => expect(formatClassYearMajor(year, major)).toBe(text));

describe("formatRelativeTime", () => {
  const now = new Date("2027-03-15T12:00:00");
  const ago = (minutes: number) => new Date(now.getTime() - minutes * 60_000).toISOString();
  it.each([
    [-5, "now"], [0, "now"], [1, "1m ago"], [59, "59m ago"], [60, "1h ago"], [23 * 60, "23h ago"],
    [24 * 60, "Yesterday"], [2 * 24 * 60, "2d ago"], [6 * 24 * 60, "6d ago"], [14 * 24 * 60, "Mar 1"],
    [365 * 24 * 60, "Mar 15, 2026"],
  ])("%i minutes ago is %s", (minutes, text) => expect(formatRelativeTime(ago(minutes), now)).toBe(text));
});

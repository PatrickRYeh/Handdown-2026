import { describe, expect, it } from "vitest";
import { listingSchema } from "@/lib/listing-schema";

const valid = {
  title: " Desk ", description: "Sturdy", price: "45", condition: "good", category: "furniture", region: "Southside", photos: ["a"],
} as const;
const messages = (change: object) =>
  listingSchema.safeParse({ ...valid, ...change }).error?.issues.map((issue) => issue.message);

describe("listing rules", () => {
  it.each([["45", 4500], ["45.5", 4550], ["$1,200", 120000], ["0.01", 1], [" 19.99 ", 1999], ["1.15", 115], ["100000", 10000000]])(
    "reads the price %s", (price, cents) => expect(listingSchema.parse({ ...valid, price }).price).toBe(cents));

  it.each(["", "0", "0.00", "-5", "free", "12.345", "1,2", "1e3", "100000.01", "99999999999999999999"])(
    "refuses the price %j", (price) => expect(messages({ price })).toHaveLength(1));

  it("trims text and explains what's missing", () => {
    expect(listingSchema.parse({ ...valid, photos: ["a"] }).title).toBe("Desk");
    expect(messages({ title: "  " })).toEqual(["Add a title."]);
    expect(messages({ condition: "" })).toEqual(["Choose a condition."]);
    expect(messages({ region: "Stanford" })).toEqual(["Choose a location."]);
    expect(messages({ photos: [] })).toEqual(["Add at least one photo."]);
    expect(messages({ photos: Array(11).fill("a") })).toHaveLength(1);
  });
});

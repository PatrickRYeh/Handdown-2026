import { expect, it } from "vitest";
import { profileSchema } from "@/lib/profile-schema";

const valid = { name: " Jamie ", classYear: "2027", major: "Math", region: "Southside" } as const;

it("trims text and turns blanks into null", () => {
  expect(profileSchema.parse(valid)).toEqual({ name: "Jamie", classYear: 2027, major: "Math", region: "Southside" });
  expect(profileSchema.parse({ name: "J", classYear: " ", major: " ", region: "" }))
    .toEqual({ name: "J", classYear: null, major: null, region: null });
});

it.each([{ name: "  " }, { name: "x".repeat(81) }, { classYear: "27" }, { classYear: "1900" }, { classYear: "20.7" },
  { major: "x".repeat(101) }, { region: "Stanford" }])(
  "refuses %o", (change) => expect(profileSchema.safeParse({ ...valid, ...change }).success).toBe(false));

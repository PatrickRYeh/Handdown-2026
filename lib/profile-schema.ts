import { z } from "zod";
import { REGIONS } from "@/lib/listing-schema";

/** The rules for a profile. The form and the server both use this. Blank optional fields become null. */
export const profileSchema = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(80, "That name is too long."),
  classYear: z.string().trim().transform((text, context) => {
    if (text === "") return null;
    const year = /^\d{4}$/.test(text) ? Number(text) : 0;
    if (year >= 1950 && year <= 2100) return year;
    context.addIssue("Enter a year like 2027, or leave it blank.");
    return z.NEVER;
  }),
  major: z.string().trim().max(100, "Keep your major under 100 characters.").transform((text) => text || null),
  region: z.enum(["", ...REGIONS], "Choose a location.").transform((region) => region || null),
});

export type ProfileInput = z.input<typeof profileSchema>;

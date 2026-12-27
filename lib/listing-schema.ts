import { z } from "zod";
import { Constants } from "@/lib/database.types";
import { MAX_PHOTOS } from "@/lib/photos";

/** Areas the Nearby tab can show. */
export const NEARBY_REGIONS = ["Southside", "Northside", "Downtown", "West Berkeley"] as const;
export const REGIONS = [...NEARBY_REGIONS, "Somewhere else"] as const;
const { category, condition } = Constants.public.Enums;

/** "45", "45.5" or "$1,200" → cents. Works on the digits, so nothing gets rounded. */
function toCents(text: string): number | null {
  const match = /^\$?(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?$/.exec(text.trim());
  return match && Number(match[1].replaceAll(",", "")) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
}

/** The rules for a listing. The form and the server both use this. */
export const listingSchema = z.object({
  title: z.string().trim().min(1, "Add a title.").max(100, "Keep the title under 100 characters."),
  description: z.string().trim().min(1, "Add a description.").max(4000, "Keep the description under 4,000 characters."),
  price: z.string().transform((text, context) => {
    const cents = toCents(text);
    if (cents !== null && cents >= 1 && cents <= 10_000_000) return cents;
    context.addIssue(
      cents !== null && cents > 0 ? "The most you can ask is $100,000." : "Enter a price above $0, like 45 or 12.50.",
    );
    return z.NEVER;
  }),
  condition: z.enum(condition, "Choose a condition."),
  category: z.enum(category, "Choose a category."),
  region: z.enum(REGIONS, "Choose a location."),
  photos: z.array(z.string().max(200)).min(1, "Add at least one photo.").max(MAX_PHOTOS, `Use at most ${MAX_PHOTOS} photos.`),
});

export type ListingInput = z.input<typeof listingSchema>;

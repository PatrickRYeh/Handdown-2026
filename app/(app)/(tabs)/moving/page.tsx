import type { Metadata } from "next";
import { ProfileLink } from "@/components/profile-link";
import type { Enums } from "@/lib/database.types";
import { createClient } from "@/lib/supabase/server";
import { NotifyButton } from "./notify-button";

export const instant = false;
export const metadata: Metadata = { title: "Moving | Handdown" };

const TIERS: { tier: Enums<"moving_tier">; name: string; price: string; summary: string; detail: string }[] = [
  {
    tier: "door_to_door",
    name: "Door-to-Door",
    price: "$25–40",
    summary: "One carload, from one door to another.",
    detail: "For a dorm move or a single piece of furniture within Berkeley.",
  },
  {
    tier: "full_extraction",
    name: "Full Extraction",
    price: "$80–150",
    summary: "Everything out of a room or apartment.",
    detail: "For the end of a lease: packing, taking apart flat-pack furniture, and a full clear-out.",
  },
  {
    tier: "heavy_duty",
    name: "Heavy Duty",
    price: "Quote",
    summary: "Couches, mattresses and other two-person lifts.",
    detail: "Priced per job, because stairs and doorways make the difference.",
  },
];

/** Shows what's planned and who wants it. Nothing can be booked in v1. */
export default async function MovingPage() {
  const supabase = await createClient();
  // The database only returns your own. If this fails, the services still show.
  const { data } = await supabase.from("moving_interest").select("tier");
  const interested = new Set(data?.map((row) => row.tier));

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 pt-3 pb-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Moving</h1>
        <ProfileLink />
      </header>
      <p className="text-muted-foreground">
        Student movers for whatever won&apos;t fit in a backpack. You can&apos;t book yet, but tell us what you&apos;d use and
        we&apos;ll let you know when it opens.
      </p>
      <ul className="flex flex-col gap-4">
        {TIERS.map(({ tier, name, price, summary, detail }) => (
          <li key={tier} className="flex flex-col gap-3 rounded-xl border p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">{name}</h2>
                <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-medium text-brand">Coming soon</span>
              </div>
              <p className="text-right font-semibold">
                {price}
                {price !== "Quote" && <span className="block text-xs font-normal text-muted-foreground">estimated</span>}
              </p>
            </div>
            <div>
              <p className="font-medium">{summary}</p>
              <p className="text-sm text-muted-foreground">{detail}</p>
            </div>
            <NotifyButton tier={tier} name={name} interested={interested.has(tier)} />
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted-foreground">Need something moved now? Message the seller to arrange pickup.</p>
    </main>
  );
}

import { Card, LinkIconButton } from '@/components/ui';
import { UserIcon } from '@/components/icons';

// Moving tiers (PRD §6.8). v1 is informational: the tiers are real and priced,
// but requests are not routed to movers yet, so each CTA states plainly that
// it is not live rather than pretending to book something.
const TIERS = [
  {
    name: 'Door-to-Door',
    price: '$25–40',
    summary: 'One or two students, one carload, curb to curb.',
    detail:
      'Best for a dorm move or a single piece of furniture within Berkeley. Includes loading and unloading; you meet the driver at both ends.',
    points: ['Up to 2 movers', 'Same-day when available', 'Under 1 mile'],
  },
  {
    name: 'Full Extraction',
    price: '$80–150',
    summary: 'Everything out of one room or apartment, packed and moved.',
    detail:
      'The end-of-lease option. Boxes, disassembly of flat-pack furniture, and a full clear-out, timed around your move-out inspection.',
    points: ['2–3 movers', 'Packing materials included', 'Booked 48h ahead'],
  },
  {
    name: 'Heavy Duty',
    price: 'Quoted',
    summary: 'Couches, mattresses, and anything that needs four hands.',
    detail:
      'For items that will not fit in a car or up a staircase alone. Quoted per job after a photo, because stairs and doorways decide the price.',
    points: ['3+ movers', 'Stair and elevator handling', 'Quote from a photo'],
  },
];

export default function MovingPage() {
  return (
    <div className="flex flex-col gap-5 pb-4">
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-hairline bg-surface/95 px-5 pb-3 pt-5 backdrop-blur">
        <h1 className="flex-1 text-2xl font-bold text-brand">Moving</h1>
        <LinkIconButton href="/profile" label="Your profile">
          <UserIcon className="h-5 w-5" />
        </LinkIconButton>
      </header>

      <div className="flex flex-col gap-4 px-5">
        <p className="text-sm text-muted">
          Student movers for the things that do not fit in a backpack. Pick the
          tier that matches the job.
        </p>

        <ul className="flex flex-col gap-3">
          {TIERS.map((tier) => (
            <li key={tier.name}>
              <Card className="flex flex-col gap-3">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="font-semibold">{tier.name}</h2>
                  <span className="shrink-0 font-semibold text-brand">
                    {tier.price}
                  </span>
                </div>
                <p className="text-sm text-foreground">{tier.summary}</p>
                <p className="text-sm text-muted">{tier.detail}</p>
                <ul className="flex flex-wrap gap-1.5">
                  {tier.points.map((point) => (
                    <li
                      key={point}
                      className="rounded-full bg-surface-muted px-2.5 py-1 text-xs text-muted"
                    >
                      {point}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  disabled
                  aria-describedby="moving-availability"
                  className="w-full cursor-not-allowed rounded-lg border border-hairline-strong px-4 py-2.5 text-sm font-medium text-muted"
                >
                  Booking opens soon
                </button>
              </Card>
            </li>
          ))}
        </ul>

        <p id="moving-availability" className="text-xs text-muted">
          Move requests are not being routed to movers yet. Until then, message a
          seller directly from a listing to arrange pickup.
        </p>
      </div>
    </div>
  );
}

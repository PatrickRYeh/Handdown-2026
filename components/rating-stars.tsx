import { formatRatingStars } from '@/lib/format';

// Star row for a 0–5 rating (PRD §6.3, §6.7).
//
// The half-star gradient uses one fixed id rather than a per-render random one.
// Math.random() during render violates React 19's purity rule (it failed lint),
// and the gradient is identical every time it is drawn, so a constant is both
// correct and stable across server and client renders.
const HALF_GRADIENT_ID = 'handdown-half-star';

export function RatingStars({
  rating,
  count,
}: {
  rating: number;
  count?: number;
}) {
  const { full, half } = formatRatingStars(rating);

  return (
    <span
      className="inline-flex items-center gap-0.5"
      role="img"
      aria-label={
        count === 0
          ? 'No ratings yet'
          : `Rated ${rating} out of 5${count != null ? ` from ${count} ratings` : ''}`
      }
    >
      {/* One shared gradient definition for every half star on the page. */}
      <svg width="0" height="0" className="absolute" aria-hidden focusable="false">
        <defs>
          <linearGradient id={HALF_GRADIENT_ID}>
            <stop offset="50%" stopColor="var(--star)" />
            <stop offset="50%" stopColor="var(--star-empty)" />
          </linearGradient>
        </defs>
      </svg>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} fill={i < full ? 'full' : i === full && half ? 'half' : 'empty'} />
      ))}
      {count != null && (
        <span className="ml-1 text-xs text-muted" aria-hidden>
          {rating > 0 ? `${rating.toFixed(1)} (${count})` : 'No ratings yet'}
        </span>
      )}
    </span>
  );
}

function Star({ fill }: { fill: 'full' | 'half' | 'empty' }) {
  return (
    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" aria-hidden>
      <path
        d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"
        fill={
          fill === 'full'
            ? 'var(--star)'
            : fill === 'half'
              ? `url(#${HALF_GRADIENT_ID})`
              : 'var(--star-empty)'
        }
      />
    </svg>
  );
}

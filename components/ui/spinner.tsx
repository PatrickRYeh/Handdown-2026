import { cn } from '@/lib/cn';

/** Add `animate-spin` where it should spin; static when it shows pull progress. */
export function Spinner({
  className,
  ...props
}: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      aria-hidden
      className={cn('shrink-0', className)}
      {...props}
    >
      <path d="M21 12a9 9 0 1 1-6.2-8.56" />
    </svg>
  );
}

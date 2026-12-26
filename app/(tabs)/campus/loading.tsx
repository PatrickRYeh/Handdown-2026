import { ListingGridSkeleton } from '@/components/ui';

// Shown while the server component fetches the first page, so navigating to the
// feed never parks on the previous screen with nothing happening.
export default function CampusLoading() {
  return (
    <div className="flex flex-col">
      <div className="h-[104px] border-b border-hairline" aria-hidden />
      <div className="px-4 py-4">
        <ListingGridSkeleton />
      </div>
    </div>
  );
}

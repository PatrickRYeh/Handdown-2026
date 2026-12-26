import { Skeleton } from '@/components/ui';

// Tradeoff worth knowing about: having a loading.tsx makes this route stream,
// so the 200 header is flushed with this skeleton before the page can call
// notFound(). A missing listing therefore renders the correct not-found page
// but with a 200 status rather than 404. The skeleton is worth more to a real
// user than the status code is here — the app is auth-gated, so crawlers and
// link previews only ever see /login anyway. Delete this file if that ever
// stops being true.
export default function ListingLoading() {
  return (
    <main className="mx-auto min-h-dvh w-full max-w-md pb-8">
      <div className="h-12" aria-hidden />
      <Skeleton className="aspect-square w-full rounded-none" />
      <div className="flex flex-col gap-3 px-5 py-5">
        <Skeleton className="h-7 w-24" />
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="mt-2 h-20 w-full rounded-lg" />
        <Skeleton className="mt-2 h-20 w-full rounded-2xl" />
      </div>
    </main>
  );
}

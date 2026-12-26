import { ListRowSkeleton } from '@/components/ui';

export default function YourListingsLoading() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 py-4">
      <div className="h-12" aria-hidden />
      <ListRowSkeleton count={4} />
    </main>
  );
}

import { ListRowSkeleton } from '@/components/ui';

export default function ChatsLoading() {
  return (
    <div className="flex flex-col">
      <header className="border-b border-hairline px-5 pb-3 pt-5">
        <h1 className="text-2xl font-bold text-brand">Chats</h1>
      </header>
      <ListRowSkeleton />
    </div>
  );
}

import { ChatListSkeleton } from "@/components/chat-list-skeleton";

export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-2xl pt-16">
      <ChatListSkeleton />
    </div>
  );
}

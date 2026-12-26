import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import type { Metadata } from "next";
import { ChatList } from "@/components/chat-list";
import { ConnectionNotice } from "@/components/live-updates";
import { requireUser } from "@/lib/auth";
import { chatsQuery, unreadQuery } from "@/lib/chats";
import { makeQueryClient } from "@/lib/query-client";
import { createClient } from "@/lib/supabase/server";

export const instant = false;
export const metadata: Metadata = { title: "Chats | Handdown" };

export default async function ChatsPage() {
  const { uid } = await requireUser();
  const supabase = await createClient();
  const queryClient = makeQueryClient();
  await Promise.all([
    queryClient.prefetchInfiniteQuery(chatsQuery(() => supabase, uid)),
    queryClient.prefetchQuery(unreadQuery(() => supabase)),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col">
      <h1 className="px-4 pt-5 pb-3 text-2xl font-semibold">Chats</h1>
      <ConnectionNotice />
      <HydrationBoundary state={dehydrate(queryClient)}>
        <ChatList uid={uid} />
      </HydrationBoundary>
    </main>
  );
}

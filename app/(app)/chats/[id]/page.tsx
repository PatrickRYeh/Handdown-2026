import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ChatThread } from "@/components/chat-thread";
import { requireUser } from "@/lib/auth";
import { fetchChat, messagesQuery } from "@/lib/chats";
import { makeQueryClient } from "@/lib/query-client";
import { createClient } from "@/lib/supabase/server";

export const instant = false;
export const metadata: Metadata = { title: "Chat | Handdown" };

export default async function ChatPage({ params }: PageProps<"/chats/[id]">) {
  const [{ id }, { uid }] = await Promise.all([params, requireUser()]);
  if (!z.uuid().safeParse(id).success) notFound();

  const supabase = await createClient();
  const queryClient = makeQueryClient();
  const [chat] = await Promise.all([
    fetchChat(supabase, uid, id),
    queryClient.prefetchInfiniteQuery(messagesQuery(() => supabase, id)),
  ]);
  if (!chat) notFound();

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ChatThread chat={chat} uid={uid} />
    </HydrationBoundary>
  );
}

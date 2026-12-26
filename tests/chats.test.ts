import { QueryClient } from "@tanstack/react-query";
import { expect, it } from "vitest";
import { messagesQuery, putMessage, type Message } from "@/lib/chats";

const message = (id: string, second: number, extra = {}): Message => ({
  id, conversation_id: "chat", sender_uid: "sam", content: id, read_at: null,
  created_at: `2026-01-01T00:00:${String(second).padStart(2, "0")}+00:00`, ...extra,
});
const { queryKey } = messagesQuery(() => { throw new Error("not used"); }, "chat");
const ids = (client: QueryClient) => client.getQueryData(queryKey)?.pages.map((page) => page.items.map((item) => item.id));

it("adds new messages in order, updates known ones and never repeats one", () => {
  const client = new QueryClient();
  client.setQueryData(queryKey, {
    pages: [{ items: [message("d", 40), message("b", 20)], nextCursor: { createdAt: "", id: "b" } }, { items: [message("a", 10)], nextCursor: null }],
    pageParams: [null, null],
  });
  putMessage(client, message("e", 50));
  putMessage(client, message("c", 30));
  putMessage(client, message("e", 50));
  expect(ids(client)).toEqual([["e", "d", "c", "b"], ["a"]]);

  putMessage(client, message("a", 10, { read_at: "2026-01-01T00:01:00+00:00" }));
  expect(client.getQueryData(queryKey)?.pages[1].items[0].read_at).not.toBeNull();
});

it("ignores messages for a chat that isn't open", () => {
  const client = new QueryClient();
  putMessage(client, message("a", 1));
  expect(ids(client)).toBeUndefined();
});

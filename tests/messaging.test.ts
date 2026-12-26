import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { adminClient, anonClient, createConversation, createListing, createUser, deleteUsers, type TestUser } from "./helpers";

const admin = adminClient();
let buyer: TestUser, seller: TestUser, outsider: TestUser;
let listingId: string, conversationId: string;
beforeAll(async () => {
  [buyer, seller, outsider] = await Promise.all([createUser("buyer"), createUser("seller"), createUser("outsider")]);
  listingId = await createListing(seller);
  conversationId = await createConversation(buyer, seller, listingId);
});
afterAll(() => deleteUsers(buyer, seller, outsider));

const send = (from: TestUser, content = "Hi", extra = {}) =>
  from.db.from("messages").insert({ conversation_id: conversationId, sender_uid: from.uid, content, ...extra });

describe("conversations", () => {
  it("refuses a duplicate for the same listing", async () => {
    await expect(createConversation(buyer, seller, listingId)).rejects.toMatchObject({ code: "23505" });
  });

  it("refuses naming a seller who doesn't own the listing", async () => {
    await expect(createConversation(buyer, outsider, listingId)).rejects.toBeTruthy();
  });

  it("refuses messaging yourself, opening a chat for someone else, or a sold listing", async () => {
    await expect(createConversation(seller, seller, listingId)).rejects.toBeTruthy();
    const { error } = await outsider.db.from("conversations")
      .insert({ listing_id: listingId, buyer_uid: buyer.uid, seller_uid: seller.uid });
    expect(error).not.toBeNull();
    const sold = await createListing(seller);
    await seller.db.from("listings").update({ status: "sold" }).eq("id", sold).throwOnError();
    await expect(createConversation(buyer, seller, sold)).rejects.toBeTruthy();
  });

  it("is invisible to outsiders and can't be rewritten by participants", async () => {
    expect((await outsider.db.from("conversations").select("id")).data).toEqual([]);
    for (const change of [{ seller_uid: outsider.uid }, { last_message: "Fake" }]) {
      expect((await buyer.db.from("conversations").update(change).eq("id", conversationId)).error).not.toBeNull();
    }
  });
});

describe("messages", () => {
  it("updates the chat preview automatically", async () => {
    await send(buyer, "Still selling?").throwOnError();
    const { data } = await seller.db.from("conversations").select("last_message, last_message_at").eq("id", conversationId).single();
    expect(data?.last_message).toBe("Still selling?");
    expect(data?.last_message_at).not.toBeNull();
  });

  it("refuses outsiders reading or sending", async () => {
    expect((await outsider.db.from("messages").select("id")).data).toEqual([]);
    expect((await send(outsider)).error).not.toBeNull();
  });

  it("refuses sending as the other person, or with a fake date", async () => {
    expect((await send(buyer, "I'll take $1", { sender_uid: seller.uid })).error).not.toBeNull();
    expect((await send(buyer, "Hi", { created_at: "2020-01-01T00:00:00Z" })).error).not.toBeNull();
  });

  it("refuses editing a message's text", async () => {
    for (const user of [buyer, seller]) {
      const { error } = await user.db.from("messages").update({ content: "Edited" }).eq("conversation_id", conversationId);
      expect(error).not.toBeNull();
    }
  });

  it("only lets the recipient mark messages read", async () => {
    const unread = () => admin.from("messages").select("*", { count: "exact", head: true })
      .eq("conversation_id", conversationId).is("read_at", null);
    const read = { read_at: new Date().toISOString() };
    const before = (await unread()).count;
    expect(before).toBeGreaterThan(0);
    await buyer.db.from("messages").update(read).eq("conversation_id", conversationId);
    expect((await unread()).count).toBe(before);

    expect((await seller.db.rpc("unread_counts")).data).toEqual([{ conversation_id: conversationId, unread: before }]);
    expect((await buyer.db.rpc("unread_counts")).data).toEqual([]);
    await seller.db.from("messages").update(read).eq("conversation_id", conversationId).throwOnError();
    expect((await seller.db.rpc("unread_counts")).data).toEqual([]);
  });

  it("allows exactly 30 a minute, even when sent all at once", async () => {
    const results = await Promise.all(Array.from({ length: 35 }, () => send(seller)));
    expect(results.filter((r) => !r.error)).toHaveLength(30);
    expect(results.find((r) => r.error)?.error?.message).toContain("Rate limit");
  });
});

describe("messaging a seller from a listing", () => {
  const start = (from: TestUser, listing: string, id = randomUUID(), text = "Is this available?") =>
    from.db.rpc("start_conversation", { p_listing_id: listing, p_message_id: id, p_message: text });
  const saved = async (chat: string) =>
    (await admin.from("messages").select("sender_uid, content").eq("conversation_id", chat).throwOnError()).data;

  it("opens one chat and saves one message, however often it's repeated", async () => {
    const listing = await createListing(seller);
    const id = randomUUID();
    const results = await Promise.all([1, 2, 3, 4].map(() => start(outsider, listing, id)));
    expect(results.map((result) => result.error)).toEqual([null, null, null, null]);
    expect(new Set(results.map((result) => result.data)).size).toBe(1);
    expect(await saved(results[0].data)).toEqual([{ sender_uid: outsider.uid, content: "Is this available?" }]);

    expect((await start(outsider, listing, randomUUID(), "Hello?")).data).toBe(results[0].data);
    expect(await saved(results[0].data)).toHaveLength(2);
  });

  it("refuses your own, deleted and sold listings, but lets an existing chat carry on after a sale", async () => {
    const listing = await createListing(seller);
    expect((await start(seller, listing)).error).not.toBeNull();
    const chat = (await start(outsider, listing)).data;
    await seller.db.from("listings").update({ status: "sold" }).eq("id", listing).throwOnError();
    expect((await start(outsider, listing)).data).toBe(chat);
    expect((await start(buyer, listing)).error?.message).toBe("Listing unavailable");
    await seller.db.from("listings").update({ status: "deleted" }).eq("id", listing).throwOnError();
    expect((await start(buyer, listing)).error?.message).toBe("Listing unavailable");
  });

  it("leaves no empty chat behind when the message is refused", async () => {
    const listing = await createListing(seller);
    expect((await start(outsider, listing, randomUUID(), "  ")).error).not.toBeNull();
    expect((await admin.from("conversations").select("id").eq("listing_id", listing)).data).toEqual([]);
  });

  it("refuses people who aren't signed in", async () => {
    const listing = await createListing(seller);
    const { error } = await anonClient().rpc("start_conversation", { p_listing_id: listing, p_message_id: randomUUID(), p_message: "Hi" });
    expect(error).not.toBeNull();
  });
});

describe("live updates", () => {
  it("only reach the people in the chat", async () => {
    const [ann, ben, eve] = await Promise.all([createUser("ann"), createUser("ben"), createUser("eve")]);
    try {
      const chat = await createConversation(ann, ben, await createListing(ben));
      const heard: Record<string, string[]> = { ben: [], eve: [] };
      const listen = async (user: TestUser, name: string) => {
        await user.db.realtime.setAuth();
        await new Promise<void>((resolve, reject) => {
          user.db.channel(name, { config: { postgres_changes_options: { wait: true } } })
            .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, (event) => heard[name].push(event.new.content))
            .subscribe((status, error) => (status === "SUBSCRIBED" ? resolve() : reject(error ?? new Error(status))));
        });
      };
      await Promise.all([listen(ben, "ben"), listen(eve, "eve")]);
      await ann.db.from("messages").insert({ conversation_id: chat, sender_uid: ann.uid, content: "Private" }).throwOnError();
      await expect.poll(() => heard.ben, { timeout: 10_000 }).toEqual(["Private"]);
      // Eve is listening too, so give a leak time to show up.
      await new Promise((resolve) => setTimeout(resolve, 1500));
      expect(heard.eve).toEqual([]);
    } finally {
      await Promise.all([ben, eve].map((user) => user.db.removeAllChannels()));
      await deleteUsers(ann, ben, eve);
    }
  }, 30_000);
});

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { adminClient, createConversation, createListing, createUser, deleteUsers, type TestUser } from "./helpers";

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

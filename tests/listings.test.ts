import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { adminClient, createListing, createUser, deleteUsers, listing, type TestUser } from "./helpers";

const admin = adminClient();
let jamie: TestUser, sam: TestUser, listingId: string;
beforeAll(async () => {
  [jamie, sam] = await Promise.all([createUser("jamie"), createUser("sam")]);
  listingId = await createListing(jamie);
});
afterAll(() => deleteUsers(jamie, sam));

describe("listings", () => {
  it("refuses publishing as someone else", async () => {
    expect((await sam.db.from("listings").insert(listing(jamie.uid))).error).not.toBeNull();
  });

  it("refuses editing or removing someone else's listing", async () => {
    await sam.db.from("listings").update({ title: "Hacked" }).eq("id", listingId);
    await sam.db.from("listings").update({ status: "deleted" }).eq("id", listingId);
    await sam.db.from("listings").delete().eq("id", listingId);
    const { data } = await admin.from("listings").select("title, status").eq("id", listingId).single();
    expect(data).toEqual({ title: "Desk", status: "active" });
  });

  it("refuses hard deletes, even by the owner", async () => {
    await jamie.db.from("listings").delete().eq("id", listingId);
    const { count } = await admin.from("listings").select("*", { count: "exact", head: true }).eq("id", listingId);
    expect(count).toBe(1);
  });

  it("refuses bumping a listing by changing its date", async () => {
    const { error } = await jamie.db.from("listings")
      .update({ created_at: new Date().toISOString() }).eq("id", listingId);
    expect(error).not.toBeNull();
  });

  it.each([{ price_cents: 0 }, { price_cents: -5 }, { title: "   " }, { description: "" }])(
    "refuses invalid values %o", async (bad) => {
      expect((await jamie.db.from("listings").insert(listing(jamie.uid, bad))).error).not.toBeNull();
    });

  it("hides soft-deleted listings and their photos from others", async () => {
    const id = await createListing(jamie);
    await jamie.db.from("listing_images").insert({ listing_id: id, image_url: "x", position: 0 }).throwOnError();
    expect((await sam.db.from("listing_images").select("id").eq("listing_id", id)).data).toHaveLength(1);
    await jamie.db.from("listings").update({ status: "deleted" }).eq("id", id).throwOnError();
    expect((await sam.db.from("listings").select("id").eq("id", id)).data).toEqual([]);
    expect((await sam.db.from("listing_images").select("id").eq("listing_id", id)).data).toEqual([]);
  });

  it("refuses adding photos to someone else's listing", async () => {
    const { error } = await sam.db.from("listing_images").insert({ listing_id: listingId, image_url: "x", position: 0 });
    expect(error).not.toBeNull();
  });

  it("refuses an eleventh photo", async () => {
    const row = (position: number) => ({ listing_id: listingId, image_url: "x", position });
    await jamie.db.from("listing_images").insert(Array.from({ length: 10 }, (_, i) => row(i))).throwOnError();
    expect((await jamie.db.from("listing_images").insert(row(10))).error).not.toBeNull();
    expect((await jamie.db.from("listing_images").insert(row(9))).error).not.toBeNull();
  });
});

describe("saved listings", () => {
  it("are private to each user", async () => {
    await sam.db.from("saved_listings").insert({ uid: sam.uid, listing_id: listingId }).throwOnError();
    expect((await sam.db.from("saved_listings").select("*")).data).toHaveLength(1);
    expect((await jamie.db.from("saved_listings").select("*")).data).toEqual([]);
    expect((await jamie.db.from("saved_listings").insert({ uid: sam.uid, listing_id: listingId })).error).not.toBeNull();
  });
});

describe("photo storage", () => {
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
  const type = { contentType: "image/png" };
  const photo = (uid: string) => `${uid}/${randomUUID()}/${randomUUID()}.jpg`;

  it("allows your own folder and refuses everyone else's", async () => {
    const path = photo(jamie.uid);
    const bucket = "listing-images";
    expect((await jamie.db.storage.from(bucket).upload(path, png, type)).error).toBeNull();
    expect((await sam.db.storage.from(bucket).upload(photo(jamie.uid), png, type)).error).not.toBeNull();
    expect((await sam.db.storage.from(bucket).list(jamie.uid)).data).toEqual([]);
    await sam.db.storage.from(bucket).remove([path]);
    expect((await admin.storage.from(bucket).download(path)).error).toBeNull();
    expect((await jamie.db.storage.from(bucket).remove([path])).data).toHaveLength(1);
  });

  it("refuses replacing someone else's avatar", async () => {
    const path = `${jamie.uid}.jpg`;
    const upsert = { ...type, upsert: true };
    expect((await jamie.db.storage.from("avatars").upload(path, png, upsert)).error).toBeNull();
    expect((await jamie.db.storage.from("avatars").upload(path, png, upsert)).error).toBeNull();
    expect((await sam.db.storage.from("avatars").upload(path, png, upsert)).error).not.toBeNull();
    await admin.storage.from("avatars").remove([path]);
  });

  it("refuses files that aren't images", async () => {
    const { error } = await jamie.db.storage.from("listing-images")
      .upload(`${jamie.uid}/x/evil.html`, "<script>", { contentType: "text/html" });
    expect(error).not.toBeNull();
  });
});

describe("listing rate limit", () => {
  it("stops the 21st listing in an hour, even in one batch or with a fake date", async () => {
    const batch = await sam.db.from("listings").insert(Array.from({ length: 21 }, () => listing(sam.uid)));
    expect(batch.error?.message).toContain("Rate limit");
    await sam.db.from("listings").insert(Array.from({ length: 20 }, () => listing(sam.uid))).throwOnError();
    expect((await sam.db.from("listings").insert(listing(sam.uid))).error?.message).toContain("Rate limit");
    const backdated = listing(sam.uid, { created_at: "2020-01-01T00:00:00Z" });
    expect((await sam.db.from("listings").insert(backdated)).error).not.toBeNull();
  });
});

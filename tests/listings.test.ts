import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { adminClient, createListing, createUser, deleteUsers, listing, type TestUser } from "./helpers";

const admin = adminClient();
const photoPath = (user: TestUser, id: string) => `${user.uid}/${id}/${randomUUID()}.jpg`;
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
    await jamie.db.from("listing_images").insert({ listing_id: id, image_path: photoPath(jamie, id), position: 0 }).throwOnError();
    expect((await sam.db.from("listing_images").select("id").eq("listing_id", id)).data).toHaveLength(1);
    await jamie.db.from("listings").update({ status: "deleted" }).eq("id", id).throwOnError();
    expect((await sam.db.from("listings").select("id").eq("id", id)).data).toEqual([]);
    expect((await sam.db.from("listing_images").select("id").eq("listing_id", id)).data).toEqual([]);
  });

  it("refuses adding photos to someone else's listing", async () => {
    const { error } = await sam.db.from("listing_images").insert({ listing_id: listingId, image_path: photoPath(sam, listingId), position: 0 });
    expect(error).not.toBeNull();
  });

  it("refuses an eleventh photo", async () => {
    const row = (position: number) => ({ listing_id: listingId, image_path: photoPath(jamie, listingId), position });
    await jamie.db.from("listing_images").insert(Array.from({ length: 10 }, (_, i) => row(i))).throwOnError();
    expect((await jamie.db.from("listing_images").insert(row(10))).error).not.toBeNull();
    expect((await jamie.db.from("listing_images").insert(row(9))).error).not.toBeNull();
  });
});

describe("saving a listing with photos", () => {
  const fields = { p_title: "Chair", p_description: "Comfy", p_price_cents: 2000, p_condition: "good", p_category: "furniture", p_region_id: "Southside" };
  const create = (user: TestUser, id: string, p_image_paths: string[], extra = {}) =>
    user.db.rpc("create_listing", { p_id: id, ...fields, p_image_paths, ...extra });
  const saved = async (id: string) =>
    (await admin.from("listings").select("title, price_cents, status, thumbnail_path, listing_images(image_path, position)")
      .eq("id", id).order("position", { referencedTable: "listing_images" }).maybeSingle()).data;
  const paths = (row: Awaited<ReturnType<typeof saved>>) => row?.listing_images.map((image) => image.image_path);

  it("saves the photos in order and uses the first as the thumbnail", async () => {
    const id = randomUUID();
    const photos = [photoPath(jamie, id), photoPath(jamie, id)];
    expect((await create(jamie, id, photos)).error).toBeNull();
    const row = await saved(id);
    expect(paths(row)).toEqual(photos);
    expect(row?.thumbnail_path).toBe(photos[0]);
  });

  it("leaves nothing behind when any part is refused", async () => {
    const id = randomUUID();
    const own = photoPath(jamie, id);
    const refused: string[][] = [
      [], Array.from({ length: 11 }, () => photoPath(jamie, id)), [own, own],
      [own, photoPath(sam, id)], [own, photoPath(jamie, randomUUID())], [own, "https://evil.example/tracker.png"],
    ];
    for (const photos of refused) expect((await create(jamie, id, photos)).error).not.toBeNull();
    expect((await create(jamie, id, [own], { p_price_cents: 0 })).error).not.toBeNull();
    expect(await saved(id)).toBeNull();
  });

  it("changes only what was edited, and reorders, adds and removes photos", async () => {
    const id = randomUUID();
    const [a, b, c, d] = Array.from({ length: 4 }, () => photoPath(jamie, id));
    await create(jamie, id, [a, b, c]).throwOnError();
    expect((await jamie.db.rpc("update_listing", { p_id: id, p_price_cents: 1500 })).error).toBeNull();
    expect(await saved(id)).toMatchObject({ title: "Chair", price_cents: 1500, thumbnail_path: a });
    const { data: removed, error } = await jamie.db.rpc("update_listing", { p_id: id, p_image_paths: [c, d, a] });
    expect(error).toBeNull();
    expect(removed).toEqual([b]);
    const row = await saved(id);
    expect(paths(row)).toEqual([c, d, a]);
    expect(row?.thumbnail_path).toBe(c);
    expect((await jamie.db.rpc("update_listing", { p_id: id, p_image_paths: [] })).error).not.toBeNull();
  });

  it("refuses updating someone else's listing, or one that was deleted", async () => {
    const id = randomUUID();
    await create(jamie, id, [photoPath(jamie, id)]).throwOnError();
    expect((await sam.db.rpc("update_listing", { p_id: id, p_title: "Hacked" })).error).not.toBeNull();
    await jamie.db.from("listings").update({ status: "deleted" }).eq("id", id).throwOnError();
    expect((await jamie.db.rpc("update_listing", { p_id: id, p_title: "Back" })).error).not.toBeNull();
    expect((await saved(id))?.title).toBe("Chair");
  });

  it("refuses setting the thumbnail or repointing a photo directly", async () => {
    const mine = jamie.db.from("listings").update({ thumbnail_path: "x" }).eq("id", listingId);
    expect((await mine).error).not.toBeNull();
    const photo = jamie.db.from("listing_images").update({ image_path: "x" }).eq("listing_id", listingId);
    expect((await photo).error).not.toBeNull();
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

  it("only lets a profile show a picture its owner uploaded", async () => {
    const avatar = (uid: string) => `${uid}/${randomUUID()}.jpg`;
    const path = avatar(jamie.uid);
    const set = (avatar_path: string | null) => jamie.db.from("profiles").update({ avatar_path }).eq("uid", jamie.uid);
    expect((await jamie.db.storage.from("avatars").upload(path, png, type)).error).toBeNull();
    expect((await sam.db.storage.from("avatars").upload(path, png, { ...type, upsert: true })).error).not.toBeNull();
    expect((await sam.db.storage.from("avatars").upload(avatar(jamie.uid), png, type)).error).not.toBeNull();
    expect((await set(path)).error).toBeNull();
    for (const bad of [avatar(sam.uid), "https://evil.example/tracker.png", `${jamie.uid}/../${sam.uid}/x.jpg`]) {
      expect((await set(bad)).error).not.toBeNull();
    }
    expect((await set(null)).error).toBeNull();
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

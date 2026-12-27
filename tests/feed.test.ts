import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { fetchFeedPage, type FeedCursor, type FeedFilter } from "@/lib/listings";
import { adminClient, createUser, deleteUsers, listing, type TestUser } from "./helpers";

// A made-up word in every title keeps this apart from other listings.
const word = `zq${randomUUID().slice(0, 8)}`;
const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
let user: TestUser;
// A batch insert needs the same columns in every row.
const row = (extra: object) => listing(user.uid, { status: "active", region_id: null, ...extra });

beforeAll(async () => {
  user = await createUser("browser");
  // Groups of three share a timestamp, to test the tiebreaker.
  const rows = Array.from({ length: 45 }, (_, i) =>
    row({
      title: `${word} item ${i}`,
      created_at: daysAgo(1 + Math.floor(i / 3)),
      category: i < 5 ? "books" : "furniture",
      region_id: i < 25 ? "Northside" : "Southside",
    }));
  await adminClient().from("listings").insert([
    ...rows,
    row({ title: `${word}special 50% off_now`, created_at: daysAgo(30) }),
    row({ title: `${word}special 50 dollars`, created_at: daysAgo(30) }),
    row({ title: `${word} item sold`, status: "sold", created_at: daysAgo(30) }),
    row({ title: `${word} item gone`, status: "deleted", created_at: daysAgo(30) }),
  ]).throwOnError();
});
afterAll(() => deleteUsers(user));

async function allPages(filter: FeedFilter, betweenPages?: () => PromiseLike<unknown>) {
  const sizes: number[] = [];
  const ids: string[] = [];
  let cursor: FeedCursor | null = null;
  do {
    const page: Awaited<ReturnType<typeof fetchFeedPage>> = await fetchFeedPage(user.db, filter, cursor);
    sizes.push(page.items.length);
    ids.push(...page.items.map((item) => item.id));
    cursor = page.nextCursor;
    if (cursor) await betweenPages?.();
  } while (cursor);
  return { sizes, ids };
}

describe("campus feed", () => {
  it("returns 45 listings as exactly 45 unique ones, without sold or deleted", async () => {
    const { sizes, ids } = await allPages({ search: `${word} item` });
    expect(sizes).toEqual([20, 20, 5]);
    expect(new Set(ids).size).toBe(45);
  });

  it("doesn't repeat or skip when new listings arrive mid-scroll", async () => {
    const before = (await allPages({ search: `${word} item` })).ids;
    const { ids } = await allPages({ search: `${word} item` }, () =>
      adminClient().from("listings").insert(listing(user.uid, { title: `${word} item new` })).throwOnError());
    expect(ids).toEqual(before);
  });

  it("filters by category, ignoring upper and lower case in the search", async () => {
    expect((await allPages({ search: `${word.toUpperCase()} ITEM`, category: "books" })).ids).toHaveLength(5);
  });

  it("shows only one area on Nearby, page after page", async () => {
    const { sizes, ids } = await allPages({ search: `${word} item`, region: "Northside" });
    expect(sizes).toEqual([20, 5]);
    expect(new Set(ids).size).toBe(25);
    expect((await allPages({ search: `${word} item`, region: "Northside", category: "books" })).ids).toHaveLength(5);
    expect((await allPages({ search: `${word} item`, region: "Downtown" })).ids).toEqual([]);
  });

  it("treats % and _ as ordinary characters", async () => {
    const count = async (search: string) => (await allPages({ search: `${word}special ${search}` })).ids.length;
    expect(await count("50")).toBe(2);
    expect(await count("50%")).toBe(1);
    expect(await count("50% off_")).toBe(1);
    expect(await count("50_")).toBe(0);
  });

  it.each(["a,b", "a)b", "a\\", 'a"b', "a.b"])("survives odd input like %s", async (search) => {
    await expect(fetchFeedPage(user.db, { search: word + search })).resolves.toMatchObject({ items: [] });
  });
});

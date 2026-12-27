import { afterAll, beforeAll, expect, it } from "vitest";
import { anonClient, createUser, deleteUsers, type TestUser } from "./helpers";

let ann: TestUser, ben: TestUser;
beforeAll(async () => {
  [ann, ben] = await Promise.all([createUser("ann"), createUser("ben")]);
});
afterAll(() => deleteUsers(ann, ben));

const tiers = async (user: TestUser) => (await user.db.from("moving_interest").select("tier").throwOnError()).data;

it("keeps moving interest private and only lets you change your own", async () => {
  await ann.db.from("moving_interest").insert({ uid: ann.uid, tier: "heavy_duty" }).throwOnError();
  expect(await tiers(ann)).toEqual([{ tier: "heavy_duty" }]);
  expect(await tiers(ben)).toEqual([]);

  expect((await ben.db.from("moving_interest").insert({ uid: ann.uid, tier: "door_to_door" })).error).not.toBeNull();
  await ben.db.from("moving_interest").delete().eq("uid", ann.uid);
  expect(await tiers(ann)).toHaveLength(1);
  await ann.db.from("moving_interest").delete().eq("uid", ann.uid).throwOnError();
  expect(await tiers(ann)).toEqual([]);

  expect((await ann.db.from("moving_interest").insert({ uid: ann.uid, tier: "rocket" })).error).not.toBeNull();
  expect((await anonClient().from("moving_interest").select("tier")).error).not.toBeNull();
});

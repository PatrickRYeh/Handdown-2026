import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { adminClient, anonClient, createUser, deleteUsers, type TestUser } from "./helpers";

const admin = adminClient();
let jamie: TestUser, sam: TestUser;
beforeAll(async () => {
  [jamie, sam] = await Promise.all([createUser("jamie"), createUser("sam")]);
});
afterAll(() => deleteUsers(jamie, sam));

describe("campus gate", () => {
  it.each(["x@gmail.com", "x@stanford.edu", "x@notberkeley.edu", "x@berkeley.edu.evil.com", "x@alumni.berkeley.edu"])(
    "refuses signup from %s", async (address) => {
      const { error } = await admin.auth.admin.createUser({
        email: `${randomUUID()}${address}`, password: randomUUID(), email_confirm: true,
      });
      expect(error).not.toBeNull();
    });

  it("refuses switching to a non-Berkeley email later", async () => {
    const { error } = await admin.auth.admin.updateUserById(jamie.uid, {
      email: `${randomUUID()}@gmail.com`, email_confirm: true,
    });
    expect(error).not.toBeNull();
    const { data } = await admin.auth.admin.getUserById(jamie.uid);
    expect(data.user?.email).toBe(jamie.email);
  });

  it("creates a profile automatically", async () => {
    const { data } = await jamie.db.from("profiles").select("full_name, campus").eq("uid", jamie.uid).single();
    expect(data).toEqual({ full_name: "jamie", campus: "ucberkeley" });
  });
});

describe("signed-out visitors", () => {
  it.each(["profiles", "listings", "listing_images", "conversations", "messages", "saved_listings"])(
    "can't read %s", async (table) => {
      const { data, error } = await anonClient().from(table).select("*").limit(1);
      expect(error).not.toBeNull();
      expect(data).toBeNull();
    });

  it("can't call unread_counts", async () => {
    expect((await anonClient().rpc("unread_counts")).error).not.toBeNull();
  });
});

describe("profiles", () => {
  it("lets you edit your own details", async () => {
    const { data } = await jamie.db.from("profiles")
      .update({ major: "Math" }).eq("uid", jamie.uid).select("major").single();
    expect(data?.major).toBe("Math");
  });

  it("refuses editing someone else", async () => {
    await sam.db.from("profiles").update({ major: "Hacked" }).eq("uid", jamie.uid);
    const { data } = await admin.from("profiles").select("major").eq("uid", jamie.uid).single();
    expect(data?.major).not.toBe("Hacked");
  });

  it.each([{ rating: 5 }, { rating_count: 99 }, { campus: "stanford" }])(
    "refuses changing your own %o", async (change) => {
      expect((await jamie.db.from("profiles").update(change).eq("uid", jamie.uid)).error).not.toBeNull();
    });

  it("never exposes email addresses", async () => {
    const { data } = await jamie.db.from("profiles").select("*").eq("uid", sam.uid).single();
    expect(data).not.toBeNull();
    expect(JSON.stringify(data)).not.toContain("@");
  });
});

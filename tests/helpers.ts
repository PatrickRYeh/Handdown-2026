import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const options = { auth: { persistSession: false, autoRefreshToken: false } };
const url = () => process.env.TEST_SUPABASE_URL!;

/** Skips every access rule. For setup and for checking what really got saved. */
export const adminClient = () => createClient(url(), process.env.TEST_SECRET_KEY!, options);
export const anonClient = () => createClient(url(), process.env.TEST_PUBLISHABLE_KEY!, options);

export type TestUser = { uid: string; email: string; db: SupabaseClient };

export async function createUser(name: string): Promise<TestUser> {
  const email = `${name}-${randomUUID()}@berkeley.edu`;
  const password = randomUUID();
  const { data, error } = await adminClient().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: name },
  });
  if (error) throw error;
  const db = anonClient();
  const signIn = await db.auth.signInWithPassword({ email, password });
  if (signIn.error) throw signIn.error;
  return { uid: data.user.id, email, db };
}

export const deleteUsers = (...users: (TestUser | undefined)[]) =>
  Promise.all(users.map((u) => u && adminClient().auth.admin.deleteUser(u.uid)));

export const listing = (uid: string, extra = {}) => ({
  offering_uid: uid,
  title: "Desk",
  description: "A sturdy desk",
  price_cents: 4500,
  condition: "good",
  category: "furniture",
  ...extra,
});

export async function createListing(seller: TestUser, extra = {}): Promise<string> {
  const { data, error } = await seller.db
    .from("listings").insert(listing(seller.uid, extra)).select("id").single();
  if (error) throw error;
  return data.id;
}

export async function createConversation(buyer: TestUser, seller: TestUser, listingId: string): Promise<string> {
  const { data, error } = await buyer.db
    .from("conversations")
    .insert({ listing_id: listingId, buyer_uid: buyer.uid, seller_uid: seller.uid })
    .select("id").single();
  if (error) throw error;
  return data.id;
}

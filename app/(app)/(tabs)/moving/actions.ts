"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { Constants, type Enums } from "@/lib/database.types";
import { createClient } from "@/lib/supabase/server";

const tierSchema = z.enum(Constants.public.Enums.moving_tier);

export async function setMovingInterest(tier: Enums<"moving_tier">, interested: boolean): Promise<{ error?: string }> {
  const { uid } = await requireUser();
  const problem = { error: "Something went wrong. Please try again." };
  if (!tierSchema.safeParse(tier).success) return problem;

  const supabase = await createClient();
  const table = supabase.from("moving_interest");
  const { error } = interested
    ? await table.upsert({ uid, tier }, { onConflict: "uid,tier", ignoreDuplicates: true })
    : await table.delete().eq("uid", uid).eq("tier", tier);
  if (error) {
    console.error("Moving interest error", error.code, error.message);
    return problem;
  }
  revalidatePath("/moving");
  return {};
}

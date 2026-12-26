export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

/** False on the live site until launch, where only the "coming soon" page shows. */
export const isConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);

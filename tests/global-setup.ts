import { execFileSync } from "node:child_process";

/** Reads the keys of the running local Supabase, so tests never touch a hosted project. */
export default function setup() {
  let status: Record<string, string>;
  try {
    const out = execFileSync("npx", ["supabase", "status", "-o", "json"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    status = JSON.parse(out.slice(out.indexOf("{")));
  } catch {
    throw new Error("Local Supabase isn't running. Start it with: npm run db:start");
  }
  const host = new URL(status.API_URL).hostname;
  if (host !== "127.0.0.1" && host !== "localhost") {
    throw new Error(`Refusing to run tests against ${host}`);
  }
  process.env.TEST_SUPABASE_URL = status.API_URL;
  process.env.TEST_PUBLISHABLE_KEY = status.PUBLISHABLE_KEY ?? status.ANON_KEY;
  process.env.TEST_SECRET_KEY = status.SECRET_KEY ?? status.SERVICE_ROLE_KEY;
}

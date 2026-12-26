import { signOut } from "@/app/login/actions";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

// Placeholder until the feed arrives in Phase 2.
export default async function CampusPage() {
  const { uid } = await requireUser();
  const supabase = await createClient();
  const { data: profile } = await supabase.from("profiles").select("full_name").eq("uid", uid).single();

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-2xl font-semibold">Welcome{profile?.full_name && `, ${profile.full_name}`}</h1>
      <p className="text-muted-foreground">You&apos;re signed in. The campus feed is coming next.</p>
      <form action={signOut}>
        <Button type="submit" variant="outline">Sign out</Button>
      </form>
    </main>
  );
}

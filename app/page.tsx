import Link from "next/link";
import { Button } from "@/components/ui/button";
import { isConfigured } from "@/lib/supabase/env";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
      <h1 className="text-4xl font-semibold tracking-tight text-brand">Handdown</h1>
      <p className="max-w-sm text-muted-foreground">
        Buy and sell second-hand with UC Berkeley students.{!isConfigured && " Coming soon."}
      </p>
      {isConfigured && (
        <Button asChild className="mt-3 h-11 px-6 text-base">
          <Link href="/campus">Get started</Link>
        </Button>
      )}
    </main>
  );
}

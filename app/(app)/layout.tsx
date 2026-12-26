import { Suspense } from "react";
import { Providers } from "@/components/providers";
import { requireUser } from "@/lib/auth";
import Loading from "./loading";

// Entering the signed-in area always waits for a session check.
export const instant = false;

/** Everything in (app) needs a signed-in user. */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense fallback={<Loading />}>
      <SignedIn>{children}</SignedIn>
    </Suspense>
  );
}

async function SignedIn({ children }: { children: React.ReactNode }) {
  await requireUser();
  return <Providers>{children}</Providers>;
}

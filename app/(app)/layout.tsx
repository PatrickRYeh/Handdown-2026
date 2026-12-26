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
  const { uid } = await requireUser();
  // The key gives each person their own cache, so nobody sees the last user's chats.
  return <Providers key={uid}>{children}</Providers>;
}

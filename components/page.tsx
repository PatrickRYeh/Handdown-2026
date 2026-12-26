import { BackButton } from "@/components/back-button";
import { BackLink } from "@/components/back-link";

/** A narrow page for everything outside the tabs. Without `back`, it returns to the previous page. */
export function Page({ back, children }: { back?: { href: string; label: string }; children: React.ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-4 px-4 pt-3 pb-[calc(2rem+env(safe-area-inset-bottom))]">
      {back ? <BackLink href={back.href}>{back.label}</BackLink> : <BackButton />}
      {children}
    </main>
  );
}

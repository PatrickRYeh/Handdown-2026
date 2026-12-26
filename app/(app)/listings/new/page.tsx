import type { Metadata } from "next";
import { ListingForm } from "@/components/listing-form";
import { Page } from "@/components/page";
import { requireUser } from "@/lib/auth";

export const instant = false;
export const metadata: Metadata = { title: "Sell something | Handdown" };

export default async function NewListingPage() {
  const { uid } = await requireUser();
  return (
    <Page back={{ href: "/campus", label: "Campus" }}>
      <h1 className="text-2xl font-semibold">Sell something</h1>
      <ListingForm uid={uid} />
    </Page>
  );
}

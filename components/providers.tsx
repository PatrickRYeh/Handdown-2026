"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { LiveUpdates } from "@/components/live-updates";
import { makeQueryClient } from "@/lib/query-client";

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(makeQueryClient);
  return (
    <QueryClientProvider client={client}>
      <LiveUpdates>{children}</LiveUpdates>
    </QueryClientProvider>
  );
}

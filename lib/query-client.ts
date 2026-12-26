import { QueryClient } from "@tanstack/react-query";

// No retries here: the Supabase client already retries failed reads itself.
export const makeQueryClient = () =>
  new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: false } } });

import { QueryClient } from "@tanstack/react-query";

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        staleTime: 0,
        refetchOnWindowFocus: false,
        gcTime: 1000 * 60 * 10,
      },
      mutations: {
        retry: false,
      },
    },
  });
}

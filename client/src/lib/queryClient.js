import { QueryClient } from "@tanstack/react-query";

export function createAppQueryClient(overrides = {}) {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
        refetchOnWindowFocus: false,
        retry: 1,
        ...overrides.queries
      },
      mutations: {
        ...overrides.mutations
      }
    }
  });
}

export const queryClient = createAppQueryClient();

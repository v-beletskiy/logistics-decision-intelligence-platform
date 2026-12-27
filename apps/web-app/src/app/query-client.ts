import { QueryClient } from "@tanstack/react-query";

import { ApiError } from "@/shared/api/api-client/api-client";

const MAX_RETRIES = 2;

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // A 4xx response will not change on retry.
        retry: (failureCount, error) =>
          failureCount < MAX_RETRIES &&
          !(error instanceof ApiError && error.status < 500),
      },
    },
  });
}

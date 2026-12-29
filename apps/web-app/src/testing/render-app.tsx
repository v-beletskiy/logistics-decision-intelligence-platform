import { QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { render } from "@testing-library/react";

import { createQueryClient } from "@/app/query-client";
import { createAppRouter } from "@/app/router/router";
import { startSession } from "@/shared/auth/session";

export function signIn(): void {
  startSession({
    accessToken: "test-token",
    email: "dispatcher@example.com",
    expiresAt: Date.now() + 60_000,
  });
}

/** Renders the whole app at a path, as a user would open it. */
export function renderApp(path: string) {
  const queryClient = createQueryClient();
  const router = createAppRouter(queryClient);
  router.update({
    ...router.options,
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
}

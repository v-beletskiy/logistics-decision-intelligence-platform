import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { createQueryClient } from "@/app/query-client";
import { createAppRouter } from "@/app/router/router";
import "@/app/styles.css";

async function enableApiMocking(): Promise<void> {
  // The DEV check keeps mocks out of production bundles.
  if (!import.meta.env.DEV || import.meta.env.VITE_API_MOCKING !== "true") {
    return;
  }
  const [{ network }, { handlers }] = await Promise.all([
    import("virtual:msw"),
    import("@/mocks/handlers"),
  ]);
  network.configure({
    handlers,
    // Page loads and map tiles are not mocked, so only report missing endpoints.
    onUnhandledFrame({ frame, defaults }) {
      const { request } = frame.data as { readonly request?: Request };
      if (request?.url.includes("/api/")) defaults.warn();
    },
  });
  await network.enable();
}

await enableApiMocking();

const container = document.getElementById("root");
if (!container) throw new Error("The #root element is missing.");

const queryClient = createQueryClient();
const router = createAppRouter(queryClient);

createRoot(container).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);

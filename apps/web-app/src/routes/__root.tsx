import type { QueryClient } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  Link,
  Outlet,
  useRouter,
} from "@tanstack/react-router";
import { useEffect } from "react";

import { subscribeToSession } from "@/shared/auth/session";

interface RouterContext {
  readonly queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<RouterContext>()({
  component: Root,
  notFoundComponent: NotFound,
});

function Root() {
  const router = useRouter();
  // Runs the routes' session checks again after signing in or out.
  useEffect(() => subscribeToSession(() => void router.invalidate()), [router]);
  return <Outlet />;
}

function NotFound() {
  return (
    <main className="p-8">
      <h1 className="text-2xl font-medium tracking-tight">Page not found</h1>
      <Link to="/" className="text-primary underline">
        Go to the decision inbox
      </Link>
    </main>
  );
}

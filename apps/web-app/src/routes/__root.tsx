import type { QueryClient } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  Link,
  Outlet,
} from "@tanstack/react-router";

import { currentUser } from "@/shared/session/current-user";

interface RouterContext {
  readonly queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<RouterContext>()({
  component: AppShell,
  notFoundComponent: NotFound,
});

function AppShell() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex h-12 items-center justify-between border-b bg-card px-6">
        <Link to="/" className="font-semibold">
          Logistics Decision Intelligence
        </Link>
        <span className="text-muted-foreground">{currentUser.name}</span>
      </header>
      <main className="flex-1 p-6">
        <Outlet />
      </main>
    </div>
  );
}

function NotFound() {
  return (
    <>
      <h1 className="text-xl font-semibold">Page not found</h1>
      <Link to="/" className="text-primary underline">
        Go to the decision inbox
      </Link>
    </>
  );
}

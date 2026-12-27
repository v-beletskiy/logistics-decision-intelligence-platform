import type { QueryClient } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  Link,
  Outlet,
} from "@tanstack/react-router";
import { Inbox, Waypoints } from "lucide-react";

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
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="flex items-center gap-4 border-b bg-card px-4 py-3 md:sticky md:top-0 md:h-screen md:w-23 md:flex-col md:border-r md:border-b-0 md:px-0 md:py-5">
        <div
          role="img"
          aria-label="Logistics Decision Intelligence"
          className="grid size-10 place-items-center rounded-lg bg-foreground text-background"
        >
          <Waypoints aria-hidden className="size-5" />
        </div>
        <nav aria-label="Main">
          <Link
            to="/"
            className="flex w-17 flex-col items-center gap-1 rounded-lg py-2.5 text-xs text-muted-foreground hover:bg-muted aria-[current=page]:bg-foreground aria-[current=page]:text-background"
          >
            <Inbox aria-hidden className="size-4.5" />
            Inbox
          </Link>
        </nav>
        <p className="ml-auto text-center text-xs text-muted-foreground md:mt-auto md:ml-0 md:px-2">
          {currentUser.name}
        </p>
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-8">
        <Outlet />
      </main>
    </div>
  );
}

function NotFound() {
  return (
    <>
      <h1 className="text-2xl font-medium tracking-tight">Page not found</h1>
      <Link to="/" className="text-primary underline">
        Go to the decision inbox
      </Link>
    </>
  );
}

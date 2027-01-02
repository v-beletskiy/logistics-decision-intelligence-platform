import { Link, type LinkProps } from "@tanstack/react-router";
import {
  Inbox,
  LogOut,
  type LucideIcon,
  Package,
  Route as RouteIcon,
} from "lucide-react";
import type { ReactNode } from "react";

import { endSession, isDemo, useSession } from "@/shared/auth/session";
import { Logo } from "@/shared/ui/logo";

const navigation: readonly {
  readonly to: LinkProps["to"];
  readonly label: string;
  readonly icon: LucideIcon;
}[] = [
  { to: "/", label: "Inbox", icon: Inbox },
  { to: "/routes", label: "Routes", icon: RouteIcon },
  { to: "/shipments", label: "Shipments", icon: Package },
];

// No transition. Fading between the active and the normal colours passes through
// grey text on grey, so the label would blink.
const itemClassName =
  "flex w-17 flex-col items-center gap-1 rounded-lg py-2.5 text-xs text-muted-foreground transition-none hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring";

/** The frame around every signed-in page, with the main navigation. */
export function AppShell({ children }: { readonly children: ReactNode }) {
  const session = useSession();
  const isInDemo = session !== undefined && isDemo(session);

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="flex items-center gap-4 border-b bg-card px-4 py-3 md:sticky md:top-0 md:h-screen md:w-23 md:flex-col md:border-r md:border-b-0 md:px-0 md:py-5">
        <Link
          to="/"
          aria-label="Logistics Decision Intelligence, home"
          className="hidden shrink-0 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:block"
        >
          <Logo className="size-10" />
        </Link>
        <nav aria-label="Main" className="flex gap-1 md:flex-col">
          {navigation.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: to === "/", includeSearch: false }}
              className={`${itemClassName} aria-[current=page]:bg-foreground aria-[current=page]:text-background`}
            >
              <Icon aria-hidden className="size-4.5" />
              {label}
            </Link>
          ))}
        </nav>
        <button
          type="button"
          title={
            session?.email ? `Signed in as ${session.email}` : undefined
          }
          onClick={endSession}
          className={`${itemClassName} ml-auto md:mt-auto md:ml-0`}
        >
          <LogOut aria-hidden className="size-4.5" />
          {isInDemo ? "End demo" : "Sign out"}
        </button>
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
    </div>
  );
}

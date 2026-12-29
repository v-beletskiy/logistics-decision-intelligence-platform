import { Link, type LinkProps, useRouter } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";

export interface PageLink extends Pick<LinkProps, "to" | "search"> {
  readonly label: string;
}

declare module "@tanstack/react-router" {
  interface HistoryState {
    /** The page a link was on. `BackLink` returns there. */
    readonly origin?: PageLink;
  }
}

interface BackLinkProps {
  /** Where to go when the page was opened directly, such as from a shared URL. */
  readonly fallback: PageLink;
}

export function BackLink({ fallback }: BackLinkProps) {
  const { state } = useRouter();
  // Kept from the first render, because the location changes before the page does.
  const [{ label, to, search }] = useState(
    () => state.location.state.origin ?? fallback,
  );
  return (
    <Link
      to={to}
      search={search}
      className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft aria-hidden className="size-4" />
      {label}
    </Link>
  );
}

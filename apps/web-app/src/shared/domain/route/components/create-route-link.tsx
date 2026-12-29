import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";

import type { PageLink } from "@/shared/layout/back-link";
import { Button } from "@/shared/ui/button/button";

interface CreateRouteLinkProps {
  /** The page that the link is on. The new route leads back to it. */
  readonly origin: PageLink;
}

/** Opens the create route dialog over the current page. */
export function CreateRouteLink({ origin }: CreateRouteLinkProps) {
  return (
    <Button asChild>
      <Link
        to="."
        search={(search) => ({ ...search, dialog: "create-route" })}
        state={{ origin }}
      >
        <Plus aria-hidden className="size-4" />
        Create route
      </Link>
    </Button>
  );
}

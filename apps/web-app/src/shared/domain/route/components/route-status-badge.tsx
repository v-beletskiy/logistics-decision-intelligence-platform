import { Badge } from "@/shared/ui/badge/badge";

import type { RouteStatus } from "../route";

const badges = {
  DRAFT: { label: "Draft", variant: "neutral" },
  PLANNED: { label: "Planned", variant: "neutral" },
  IN_PROGRESS: { label: "In progress", variant: "success" },
  COMPLETED: { label: "Completed", variant: "neutral" },
  CANCELLED: { label: "Cancelled", variant: "destructive" },
} as const satisfies Record<RouteStatus, object>;

export function RouteStatusBadge({ status }: { readonly status: RouteStatus }) {
  const { label, variant } = badges[status];
  return <Badge variant={variant}>{label}</Badge>;
}

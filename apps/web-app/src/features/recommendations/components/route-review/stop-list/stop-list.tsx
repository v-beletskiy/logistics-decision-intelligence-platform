import {
  formatDateTime,
  formatDateTimeRange,
} from "@/shared/lib/format/format";
import { useSlideOnMove } from "@/shared/lib/motion";
import { Badge } from "@/shared/ui/badge/badge";

import type { PlannedStop } from "../../../domain/route-plan/route-plan";

interface StopListProps {
  readonly plan: readonly PlannedStop[];
  readonly now: Date;
}

export function StopList({ plan, now }: StopListProps) {
  const list = useSlideOnMove<HTMLOListElement>();
  return (
    <ol ref={list} className="relative">
      {plan.map(({ stop, position, movedFrom, arrivalAt, isLate }) => (
        <li
          key={stop.id}
          className="flex items-start gap-3 border-t py-3.5 first:border-t-0"
        >
          <span
            aria-hidden
            className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-primary text-xs font-medium text-primary-foreground"
          >
            {position}
          </span>
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-medium">{stop.address.city}</span>
              {movedFrom !== undefined && (
                <Badge variant="success">was stop {movedFrom}</Badge>
              )}
              {stop.status === "COMPLETED" && <Badge>Done</Badge>}
            </p>
            <p className="text-xs text-muted-foreground">
              {stop.operationType === "PICKUP" ? "Pick up" : "Deliver"}{" "}
              {stop.shipment.reference} · {stop.address.buildingNumber}{" "}
              {stop.address.street}
            </p>
          </div>
          <div className="text-right tabular-nums">
            <p>{formatDateTime(new Date(arrivalAt), now)}</p>
            {isLate ? (
              <Badge variant="destructive">
                After{" "}
                {formatDateTime(new Date(stop.timeWindow.end), now, {
                  midSentence: true,
                })}
              </Badge>
            ) : (
              <p className="text-xs text-muted-foreground">
                Window{" "}
                {formatDateTimeRange(stop.timeWindow, now, {
                  midSentence: true,
                })}
              </p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}

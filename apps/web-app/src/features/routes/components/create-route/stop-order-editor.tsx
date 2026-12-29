import { ArrowDown, ArrowUp } from "lucide-react";
import { type ReactNode, useState } from "react";

import {
  formatDateTime,
  formatDateTimeRange,
} from "@/shared/lib/format/format";
import { useSlideOnMove } from "@/shared/lib/motion";
import { Badge } from "@/shared/ui/badge/badge";
import { Button } from "@/shared/ui/button/button";

import type { LocatedStop } from "../../domain/plan-schedule/plan-schedule";
import { canMoveStop } from "../../domain/stop-order/stop-order";

interface ScheduledStop extends LocatedStop {
  /** Omitted until the start time is known. */
  readonly plannedArrivalAt?: string;
}

interface StopOrderEditorProps {
  readonly stops: readonly ScheduledStop[];
  readonly now: Date;
  readonly onMove: (index: number, offset: -1 | 1) => void;
}

export function StopOrderEditor({ stops, now, onMove }: StopOrderEditorProps) {
  const list = useSlideOnMove<HTMLOListElement>();
  const [announcement, setAnnouncement] = useState("");

  function move(index: number, offset: -1 | 1) {
    if (!canMoveStop(stops, index, offset)) return;
    onMove(index, offset);
    setAnnouncement(
      `${describeStop(stops[index]!)} is now stop ${index + offset + 1}`,
    );
  }

  return (
    <>
      <p role="status" className="sr-only">
        {announcement}
      </p>
      <ol ref={list} className="relative">
        {stops.map((stop, index) => (
          <li
            key={`${stop.shipmentId}-${stop.operationType}`}
            className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t py-3.5 first:border-t-0"
          >
            <span
              aria-hidden
              className="grid size-6 shrink-0 place-items-center rounded-full bg-primary text-xs font-medium text-primary-foreground"
            >
              {index + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-medium">{stop.address.city}</p>
              <p className="text-xs text-muted-foreground">
                {stop.operationType === "PICKUP" ? "Pick up" : "Deliver"}{" "}
                {stop.reference}
              </p>
            </div>
            <Arrival stop={stop} now={now} />
            <div className="flex gap-1">
              <MoveButton
                label={`Move ${describeStop(stop)} earlier`}
                isAllowed={canMoveStop(stops, index, -1)}
                onClick={() => move(index, -1)}
              >
                <ArrowUp aria-hidden className="size-4" />
              </MoveButton>
              <MoveButton
                label={`Move ${describeStop(stop)} later`}
                isAllowed={canMoveStop(stops, index, 1)}
                onClick={() => move(index, 1)}
              >
                <ArrowDown aria-hidden className="size-4" />
              </MoveButton>
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}

function Arrival({
  stop: { plannedArrivalAt, timeWindow },
  now,
}: {
  readonly stop: ScheduledStop;
  readonly now: Date;
}) {
  if (!plannedArrivalAt) return null;
  const arrival = new Date(plannedArrivalAt);
  const isOutsideWindow =
    arrival < new Date(timeWindow.start) || arrival > new Date(timeWindow.end);
  const window = formatDateTimeRange(timeWindow, now, { midSentence: true });
  return (
    <div className="tabular-nums max-sm:order-last max-sm:basis-full max-sm:pl-9 sm:text-right">
      <p>{formatDateTime(arrival, now)}</p>
      {isOutsideWindow ? (
        <Badge variant="warning">Outside window: {window}</Badge>
      ) : (
        <p className="text-xs text-muted-foreground">Window {window}</p>
      )}
    </div>
  );
}

interface MoveButtonProps {
  readonly label: string;
  readonly isAllowed: boolean;
  readonly onClick: () => void;
  readonly children: ReactNode;
}

/** Stays focusable when it cannot move, so keyboard users keep their place. */
function MoveButton({ label, isAllowed, onClick, children }: MoveButtonProps) {
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      aria-disabled={!isAllowed}
      onClick={onClick}
      className="aria-disabled:opacity-30 aria-disabled:hover:bg-transparent"
    >
      {children}
    </Button>
  );
}

function describeStop({ operationType, address }: ScheduledStop): string {
  return `${operationType === "PICKUP" ? "pickup" : "delivery"} in ${address.city}`;
}

import type {
  ProposedRouteStop,
  Recommendation,
} from "@/shared/domain/recommendation/recommendation";
import type { RouteStop } from "@/shared/domain/route/route";

export interface PlannedStop {
  readonly stop: RouteStop;
  /** Counted from 1. */
  readonly position: number;
  /** The position before the proposal, if the stop moved. */
  readonly movedFrom?: number;
  readonly arrivalAt: string;
  /** The driver arrives after the time window has closed. */
  readonly isLate: boolean;
}

/** The proposal to decide on. Core Platform can keep several pending ones. */
export function findProposal(
  recommendations: readonly Recommendation[],
): Recommendation | undefined {
  return recommendations
    .filter(
      ({ status, proposedRouteStops }) =>
        status === "PENDING" && proposedRouteStops,
    )
    .toSorted((a, b) => b.score - a.score)[0];
}

export function currentPlan(
  stops: readonly RouteStop[],
): readonly PlannedStop[] {
  return stops.map((stop, index) => ({
    stop,
    position: index + 1,
    arrivalAt: stop.plannedArrivalAt,
    isLate: isAfterWindow(stop, stop.plannedArrivalAt),
  }));
}

export function proposedPlan(
  stops: readonly RouteStop[],
  schedule: readonly ProposedRouteStop[],
): readonly PlannedStop[] {
  return schedule.flatMap(({ routeStopId, plannedArrivalAt }, index) => {
    const currentIndex = stops.findIndex(({ id }) => id === routeStopId);
    const stop = stops[currentIndex];
    if (!stop) return [];
    return {
      stop,
      position: index + 1,
      movedFrom: currentIndex === index ? undefined : currentIndex + 1,
      arrivalAt: plannedArrivalAt,
      isLate: isAfterWindow(stop, plannedArrivalAt),
    };
  });
}

function isAfterWindow({ timeWindow }: RouteStop, arrivalAt: string): boolean {
  return new Date(arrivalAt) > new Date(timeWindow.end);
}

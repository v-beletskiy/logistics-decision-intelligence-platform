import { RouteStopReference } from "../../../domain/route-stop-reference.js";
import { ValueObject } from "../../../../../shared/domain/core/value-object.js";
import { DomainException } from "../../../../../shared/domain/domain.exceptions.js";
import { requireValidDate } from "../../../../../shared/domain/validation/primitives/date/require-valid-date.js";

import { RECOMMENDATION_ERROR_CODES } from "./recommendation-error-codes.js";

export interface ProposedStopSchedule {
  readonly plannedArrivalAt: Date;
  readonly plannedDepartureAt: Date;
  readonly serviceDurationSeconds: number;
}

export interface ProposedRouteStop {
  readonly routeStopId: RouteStopReference;
  readonly schedule?: ProposedStopSchedule;
}

export interface ScheduledProposedRouteStop extends ProposedRouteStop {
  readonly schedule: ProposedStopSchedule;
}

/** An ordered plan with a complete schedule, or an order-only legacy plan. */
export class ProposedRoutePlan extends ValueObject<ProposedRoutePlan> {
  private readonly stops: readonly ProposedRouteStop[];

  private constructor(orderedStops: readonly ProposedRouteStop[]) {
    super();
    if (
      orderedStops.length < 2 ||
      !orderedStops.every(
        ({ routeStopId }) => routeStopId instanceof RouteStopReference,
      )
    ) {
      throw new DomainException(
        "A proposed route plan must contain at least two valid route stops.",
        RECOMMENDATION_ERROR_CODES.proposedRoutePlanIsInvalid,
      );
    }
    const ids = orderedStops.map(({ routeStopId }) => routeStopId.value);
    if (new Set(ids).size !== ids.length) {
      throw new DomainException(
        "A proposed route plan cannot contain the same route stop more than once.",
        RECOMMENDATION_ERROR_CODES.proposedRoutePlanHasDuplicateRouteStops,
      );
    }
    const scheduledStops = orderedStops.filter(hasSchedule);
    if (
      scheduledStops.length > 0 &&
      scheduledStops.length !== orderedStops.length
    ) {
      throw new DomainException(
        "A proposed route schedule must cover every stop.",
        RECOMMENDATION_ERROR_CODES.proposedRoutePlanIsInvalid,
      );
    }
    this.stops = orderedStops.map(({ routeStopId, schedule }) => ({
      routeStopId,
      schedule: schedule && copySchedule(schedule),
    }));
    Object.freeze(this);
  }

  get orderedRouteStopIds(): readonly RouteStopReference[] {
    return this.stops.map(({ routeStopId }) => routeStopId);
  }

  get scheduledStops(): readonly ScheduledProposedRouteStop[] | undefined {
    if (!this.stops.every(hasSchedule)) return undefined;
    return this.stops.map(({ routeStopId, schedule }) => ({
      routeStopId,
      schedule: copySchedule(schedule),
    }));
  }

  static create(props: {
    readonly orderedStops: readonly ScheduledProposedRouteStop[];
  }): ProposedRoutePlan {
    return new ProposedRoutePlan(props.orderedStops);
  }

  static reconstitute(
    orderedStops: readonly ProposedRouteStop[],
  ): ProposedRoutePlan {
    return new ProposedRoutePlan(orderedStops);
  }

  protected equalityComponents(): readonly unknown[] {
    return this.stops.flatMap(({ routeStopId, schedule }) => [
      routeStopId.value,
      schedule?.plannedArrivalAt.getTime(),
      schedule?.plannedDepartureAt.getTime(),
      schedule?.serviceDurationSeconds,
    ]);
  }
}

function hasSchedule(
  stop: ProposedRouteStop,
): stop is ScheduledProposedRouteStop {
  return stop.schedule !== undefined;
}

function copySchedule(schedule: ProposedStopSchedule): ProposedStopSchedule {
  const plannedArrivalAt = requireValidDate(
    schedule.plannedArrivalAt,
    "Proposed stop arrival",
  );
  const plannedDepartureAt = requireValidDate(
    schedule.plannedDepartureAt,
    "Proposed stop departure",
  );
  const { serviceDurationSeconds } = schedule;
  if (
    plannedDepartureAt < plannedArrivalAt ||
    !Number.isSafeInteger(serviceDurationSeconds) ||
    serviceDurationSeconds < 0 ||
    serviceDurationSeconds >
      Math.round(plannedDepartureAt.getTime() / 1000) -
        Math.round(plannedArrivalAt.getTime() / 1000)
  ) {
    throw new DomainException(
      "A proposed route stop must have a valid schedule.",
      RECOMMENDATION_ERROR_CODES.proposedRoutePlanIsInvalid,
    );
  }
  return { plannedArrivalAt, plannedDepartureAt, serviceDurationSeconds };
}

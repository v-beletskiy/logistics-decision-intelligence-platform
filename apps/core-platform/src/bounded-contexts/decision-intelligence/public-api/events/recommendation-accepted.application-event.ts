import {
  defineInternalApplicationEvent,
  type InternalApplicationEventOf,
} from "../../../../shared/app/messaging/internal-application-event-bus.js";

export const recommendationAccepted = defineInternalApplicationEvent<{
  readonly tenantId: string;
  readonly routeId: string;
  readonly inputVersion: string;
  readonly orderedStops: readonly {
    readonly routeStopId: string;
    readonly plannedArrivalAt: Date;
    readonly plannedDepartureAt: Date;
    readonly serviceDurationSeconds: number;
  }[];
}>()("decision-intelligence.recommendation-accepted");

export const recommendationAcceptedAppEvent = recommendationAccepted.create;
export type RecommendationAcceptedApplicationEvent = InternalApplicationEventOf<
  typeof recommendationAccepted
>;

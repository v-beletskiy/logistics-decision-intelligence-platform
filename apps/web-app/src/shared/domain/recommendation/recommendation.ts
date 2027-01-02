export type RouteMetric = "TOTAL_DISTANCE" | "TOTAL_DURATION";

export interface RecommendationFact {
  readonly metric: RouteMetric;
  readonly baselineValue: number;
  readonly recommendedValue: number;
  readonly unit: "KILOMETERS" | "SECONDS";
}

export interface RecommendationFinding {
  readonly category: "STRENGTH" | "RISK" | "ASSUMPTION";
  readonly title: string;
  readonly description: string;
}

export interface RecommendationAnalysis {
  readonly summary: string;
  /** The model's rating of its own analysis, from 0 to 100. */
  readonly confidence: number;
  readonly findings: readonly RecommendationFinding[];
}

export interface ProposedRouteStop {
  readonly routeStopId: string;
  readonly plannedArrivalAt: string;
  readonly plannedDepartureAt: string;
}

export type RecommendationStatus =
  "PENDING" | "ACCEPTED" | "REJECTED" | "EXPIRED";

export interface Recommendation {
  readonly id: string;
  readonly status: RecommendationStatus;
  /** The saving in weighted distance and time, from 0 to 100. */
  readonly score: number;
  readonly proposedRouteStops?: readonly ProposedRouteStop[];
  readonly facts: readonly RecommendationFact[];
  /** A failed analysis does not arrive later, so nobody should wait for it. */
  readonly analysisStatus: "PENDING" | "COMPLETED" | "FAILED";
  readonly analysis?: RecommendationAnalysis;
}

/** A recommendation outside its route's page, so it carries a route summary. */
export interface PendingRecommendation extends Recommendation {
  readonly createdAt: string;
  readonly route: {
    readonly id: string;
    readonly reference: string;
    readonly originCity: string;
    readonly destinationCity: string;
    readonly stopCount: number;
    readonly startsAt: string;
  };
}

/**
 * How much a metric changes if the proposal is accepted. Negative values are
 * savings.
 */
export function routeMetricChange(
  { facts }: Pick<Recommendation, "facts">,
  metric: RouteMetric,
): number {
  const fact = facts.find((candidate) => candidate.metric === metric);
  return fact ? fact.recommendedValue - fact.baselineValue : 0;
}

export interface RecommendationRouteSummary {
  readonly id: string;
  readonly reference: string;
  readonly originCity: string;
  readonly destinationCity: string;
  readonly stopCount: number;
  readonly startsAt: string;
}

/** Describes the routes that recommendations refer to. */
export abstract class RouteSummaryQuery {
  abstract getMany(
    tenantId: string,
    routeIds: readonly string[],
  ): Promise<readonly RecommendationRouteSummary[]>;
}

/** What another context may show about a route next to its own data. */
export interface RouteSummary {
  readonly id: string;
  readonly reference: string;
  readonly originCity: string;
  readonly destinationCity: string;
  readonly stopCount: number;
  readonly startsAt: string;
}

/** Provider-owned public query for the summaries of several routes at once. */
export abstract class RouteSummariesQuery {
  /** Routes that do not exist are left out. */
  abstract getMany(
    tenantId: string,
    routeIds: readonly string[],
  ): Promise<readonly RouteSummary[]>;
}

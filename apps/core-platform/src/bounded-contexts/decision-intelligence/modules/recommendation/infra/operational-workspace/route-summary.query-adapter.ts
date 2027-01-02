import { Injectable } from "@nestjs/common";

import { RouteSummariesQuery } from "../../../../../operational-workspace/public-api/queries/route-summaries.query.js";
import {
  RouteSummaryQuery,
  type RecommendationRouteSummary,
} from "../../app/ports/route-summary.query.js";

@Injectable()
export class RouteSummaryQueryAdapter extends RouteSummaryQuery {
  constructor(private readonly routeSummaries: RouteSummariesQuery) {
    super();
  }

  getMany(
    tenantId: string,
    routeIds: readonly string[],
  ): Promise<readonly RecommendationRouteSummary[]> {
    return this.routeSummaries.getMany(tenantId, routeIds);
  }
}

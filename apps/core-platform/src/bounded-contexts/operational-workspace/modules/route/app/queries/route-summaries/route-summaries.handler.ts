import { Injectable } from "@nestjs/common";

import type {
  RouteSummariesQuery,
  RouteSummary,
} from "../../../../../public-api/queries/route-summaries.query.js";
import { RouteReadStore } from "../../ports/route-read-store.js";

/** Maps the Route read model to Operational Workspace's published summaries. */
@Injectable()
export class RouteSummariesHandler implements RouteSummariesQuery {
  constructor(private readonly readStore: RouteReadStore) {}

  async getMany(
    tenantId: string,
    routeIds: readonly string[],
  ): Promise<readonly RouteSummary[]> {
    if (routeIds.length === 0) return [];
    return this.readStore.listByIds(tenantId, routeIds);
  }
}

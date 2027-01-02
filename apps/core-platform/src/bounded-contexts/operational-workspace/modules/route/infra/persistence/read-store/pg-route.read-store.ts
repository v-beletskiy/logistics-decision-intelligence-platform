import { Injectable } from "@nestjs/common";
import {
  createPageResult,
  type PageResult,
} from "@logistics-decision-intelligence/querying";

import { PgDatabase } from "../../../../../../../shared/infra/persistence/pg-database.js";
import {
  RouteReadStore,
  type RouteDetailsItem,
  type RouteListItem,
  type RouteSearchCriteria,
  type RouteSearchOptions,
  type RouteSummaryItem,
} from "../../../app/ports/route-read-store.js";
import type { RouteAnalysisContextResult } from "../../../app/queries/get-route-analysis-context/get-route-analysis-context.result.js";
import { RouteAnalysisContextMapper } from "./mappers/route-analysis-context.mapper.js";
import { RouteReadMapper } from "./mappers/route-read.mapper.js";
import { findRouteAnalysisContextByRouteId } from "./queries/route-analysis-context.find-by-route-id.queries.js";
import { findRouteDetailsById } from "./queries/route-details.find-by-id.queries.js";
import { listRoutesByIds } from "./queries/route.list-by-ids.queries.js";
import { searchRoutesPage } from "./queries/route.search.queries.js";

@Injectable()
export class PgRouteReadStore extends RouteReadStore {
  constructor(private readonly database: PgDatabase) {
    super();
  }

  async search(
    criteria: RouteSearchCriteria,
    options: RouteSearchOptions,
  ): Promise<PageResult<RouteListItem>> {
    const rows = await this.database.exec(
      searchRoutesPage,
      RouteReadMapper.toPageParams(criteria, options),
    );
    return createPageResult(
      options,
      RouteReadMapper.toListItems(rows),
      rows[0]?.totalItems ?? 0,
    );
  }

  async listByIds(
    tenantId: string,
    routeIds: readonly string[],
  ): Promise<readonly RouteSummaryItem[]> {
    const rows = await this.database.exec(listRoutesByIds, {
      tenantId,
      routeIds: [...routeIds],
    });
    return RouteReadMapper.toSummaryItems(rows);
  }

  async getDetails(
    tenantId: string,
    routeId: string,
  ): Promise<RouteDetailsItem | null> {
    const rows = await this.database.exec(findRouteDetailsById, {
      tenantId,
      routeId,
    });
    return RouteReadMapper.toDetails(rows);
  }

  async getAnalysisContext(
    tenantId: string,
    routeId: string,
  ): Promise<RouteAnalysisContextResult | null> {
    const rows = await this.database.exec(findRouteAnalysisContextByRouteId, {
      tenantId,
      routeId,
    });
    return RouteAnalysisContextMapper.toResult(rows);
  }
}

import { Injectable } from "@nestjs/common";
import {
  composePagination,
  type PageResult,
} from "@logistics-decision-intelligence/querying";

import { Authorized } from "../../../../../../../shared/modules/access-control/app/authorization/authorized.decorator.js";
import type { UseCaseRequest } from "../../../../../../../shared/modules/access-control/app/execution/use-case-context.js";
import { Permission } from "../../../../../../../shared/modules/access-control/app/permissions/permission.enum.js";
import { RecommendationReadStore } from "../../ports/recommendation-read-store.js";
import { RouteSummaryQuery } from "../../ports/route-summary.query.js";
import type { SearchRecommendationsQuery } from "./search-recommendations.query.js";
import type { RecommendationSearchItem } from "./search-recommendations.result.js";

@Injectable()
export class SearchRecommendationsHandler {
  constructor(
    private readonly recommendations: RecommendationReadStore,
    private readonly routeSummaries: RouteSummaryQuery,
  ) {}

  @Authorized(Permission.RouteRead)
  async exec({
    context: { tenantId },
    input: query,
  }: UseCaseRequest<SearchRecommendationsQuery>): Promise<
    PageResult<RecommendationSearchItem>
  > {
    const { statuses, routeIds, page, pageSize } = query.input;
    const found = await this.recommendations.search(
      { tenantId, statuses, routeIds },
      composePagination({ mode: "page", page, pageSize }),
    );
    const routes = await this.routeSummaries.getMany(tenantId, [
      ...new Set(found.items.map(({ routeId }) => routeId)),
    ]);
    const routesById = new Map(routes.map((route) => [route.id, route]));

    return {
      ...found,
      items: found.items.flatMap(({ routeId, ...recommendation }) => {
        const route = routesById.get(routeId);
        return route ? [{ ...recommendation, route }] : [];
      }),
    };
  }
}

import assert from "node:assert/strict";
import test from "node:test";

import {
  createPageResult,
  type PagePagination,
  type PageResult,
} from "@logistics-decision-intelligence/querying";

import { AccessManager } from "../../../../../../../shared/modules/access-control/app/authorization/access-manager.js";
import { UseCaseContext } from "../../../../../../../shared/modules/access-control/app/execution/use-case-context.js";
import { IdentityType } from "../../../../../../../shared/modules/access-control/app/identity/identity-type.enum.js";
import { RecommendationType } from "../../../../../domain/recommendation-type.enum.js";
import {
  RecommendationAnalysisStatus,
  RecommendationStatus,
} from "../../../domain/recommendation.enums.js";
import {
  RecommendationReadStore,
  type RecommendationSearchCriteria,
  type RecommendationListItem,
} from "../../ports/recommendation-read-store.js";
import {
  RouteSummaryQuery,
  type RecommendationRouteSummary,
} from "../../ports/route-summary.query.js";
import { SearchRecommendationsHandler } from "./search-recommendations.handler.js";
import { SearchRecommendationsQuery } from "./search-recommendations.query.js";

const tenantId = "00000000-0000-4000-8000-000000000010";

class AllowAccessManager extends AccessManager {
  async authorize(): Promise<void> {}
}

class StubRecommendationReadStore extends RecommendationReadStore {
  constructor(
    private readonly recommendations: readonly RecommendationListItem[],
  ) {
    super();
  }

  async search(
    criteria: RecommendationSearchCriteria,
    pagination: PagePagination,
  ): Promise<PageResult<RecommendationListItem>> {
    assert.deepEqual(criteria, {
      tenantId,
      statuses: [RecommendationStatus.Pending],
      routeIds: ["1", "2", "missing"],
    });
    return createPageResult(pagination, this.recommendations, 40);
  }
}

class StubRouteSummaryQuery extends RouteSummaryQuery {
  readonly requestedRouteIds: (readonly string[])[] = [];

  constructor(private readonly routes: readonly RecommendationRouteSummary[]) {
    super();
  }

  async getMany(
    requestedTenantId: string,
    routeIds: readonly string[],
  ): Promise<readonly RecommendationRouteSummary[]> {
    assert.equal(requestedTenantId, tenantId);
    this.requestedRouteIds.push(routeIds);
    return this.routes;
  }
}

function recommendation(id: string, routeId: string): RecommendationListItem {
  return {
    id,
    routeId,
    optimizationId: "optimization",
    type: RecommendationType.OptimizeRoutePlan,
    status: RecommendationStatus.Pending,
    score: 12,
    proposedRouteStopIds: [],
    facts: [],
    analysisStatus: RecommendationAnalysisStatus.Pending,
    createdAt: "2026-01-01T09:00:00.000Z",
  };
}

function route(id: string): RecommendationRouteSummary {
  return {
    id,
    reference: `RT-${id}`,
    originCity: "Lyon",
    destinationCity: "Paris",
    stopCount: 4,
    startsAt: "2026-01-02T06:00:00.000Z",
  };
}

test("describes the route of every recommendation with one route query", async () => {
  const routes = new StubRouteSummaryQuery([route("1"), route("2")]);
  const handler = new SearchRecommendationsHandler(
    new StubRecommendationReadStore([
      recommendation("a", "2"),
      recommendation("b", "1"),
      recommendation("c", "2"),
      recommendation("d", "missing"),
    ]),
    routes,
  );
  allowAccess(handler);

  const result = await handler.exec({
    context: UseCaseContext.fromIdentity({
      id: "user",
      tenantId,
      type: IdentityType.User,
      roles: [],
    }),
    input: new SearchRecommendationsQuery({
      statuses: [RecommendationStatus.Pending],
      routeIds: ["1", "2", "missing"],
      page: 2,
    }),
  });

  assert.deepEqual(routes.requestedRouteIds, [["2", "1", "missing"]]);
  assert.deepEqual(
    result.items.map(({ id, route: { reference } }) => [id, reference]),
    [
      ["a", "RT-2"],
      ["b", "RT-1"],
      ["c", "RT-2"],
    ],
  );
  const { page, pageSize, totalItems, totalPages } = result;
  assert.deepEqual([page, pageSize, totalItems, totalPages], [2, 25, 40, 2]);
});

function allowAccess(handler: SearchRecommendationsHandler): void {
  const property = Object.getOwnPropertySymbols(
    SearchRecommendationsHandler.prototype,
  ).find(({ description }) => description === "authorizedAccessManager");
  assert.ok(property);
  Reflect.set(handler, property, new AllowAccessManager());
}

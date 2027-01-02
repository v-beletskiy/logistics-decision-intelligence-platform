import {
  type PagePagination,
  pageOffset,
} from "@logistics-decision-intelligence/querying";

import { pageItemRows } from "../../../../../../../../shared/infra/persistence/page-item-rows.js";
import { hydratePersistenceData } from "../../../../../../../../shared/infra/persistence/persistence-hydration.js";
import type {
  RecommendationFindingListItem,
  RecommendationListItem,
  RecommendationSearchCriteria,
} from "../../../../app/ports/recommendation-read-store.js";
import type {
  ISearchRecommendationsPageParams,
  ISearchRecommendationsPageResult,
} from "../queries/recommendation.search.queries.js";

interface ProposedRouteStopProjection {
  readonly routeStopId: string;
  readonly plannedArrivalAt: string | null;
  readonly plannedDepartureAt: string | null;
}

/** Maps PostgreSQL recommendation projections to application read models. */
export class RecommendationReadMapper {
  static toSearchPageParams(
    { tenantId, statuses, routeIds }: RecommendationSearchCriteria,
    pagination: PagePagination,
  ): ISearchRecommendationsPageParams {
    return {
      tenantId,
      statuses: statuses && [...statuses],
      routeIds: routeIds && [...routeIds],
      offset: pageOffset(pagination),
      limit: pagination.pageSize,
    };
  }

  static toListItems(
    rows: readonly ISearchRecommendationsPageResult[],
  ): readonly RecommendationListItem[] {
    return pageItemRows(rows).map((row) => this.toListItem(row));
  }

  private static toListItem(
    row: ISearchRecommendationsPageResult & { id: string },
  ): RecommendationListItem {
    return hydratePersistenceData("recommendation read model", () => {
      const routeStops =
        row.proposed_route_stops as unknown as readonly ProposedRouteStopProjection[];
      return {
        id: row.id,
        routeId: row.route_id,
        optimizationId: row.optimization_id,
        type: row.type as RecommendationListItem["type"],
        status: row.status as RecommendationListItem["status"],
        score: row.score,
        proposedRouteStopIds: routeStops.map(({ routeStopId }) => routeStopId),
        proposedRouteStops: toProposedSchedule(routeStops),
        facts: row.facts as unknown as RecommendationListItem["facts"],
        analysisStatus:
          row.analysis_status as RecommendationListItem["analysisStatus"],
        analysis:
          row.summary === null || row.confidence === null
            ? undefined
            : {
                summary: row.summary,
                confidence: row.confidence,
                findings:
                  row.findings as unknown as readonly RecommendationFindingListItem[],
              },
        createdAt: row.created_at.toISOString(),
      };
    });
  }
}

function toProposedSchedule(
  routeStops: readonly ProposedRouteStopProjection[],
): RecommendationListItem["proposedRouteStops"] {
  if (routeStops.length === 0) return undefined;

  const schedule = [];
  for (const {
    routeStopId,
    plannedArrivalAt,
    plannedDepartureAt,
  } of routeStops) {
    if (plannedArrivalAt === null || plannedDepartureAt === null)
      return undefined;
    schedule.push({
      routeStopId,
      plannedArrivalAt: new Date(plannedArrivalAt).toISOString(),
      plannedDepartureAt: new Date(plannedDepartureAt).toISOString(),
    });
  }
  return schedule;
}

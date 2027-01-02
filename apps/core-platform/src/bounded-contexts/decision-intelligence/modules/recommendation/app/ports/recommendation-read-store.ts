import type {
  PagePagination,
  PageResult,
} from "@logistics-decision-intelligence/querying";

import type { MeasurementUnit } from "../../../../domain/measurement-unit.enum.js";
import type { RecommendationMetric } from "../../../../domain/recommendation-metric.enum.js";
import type { RecommendationType } from "../../../../domain/recommendation-type.enum.js";
import type {
  FindingCategory,
  RecommendationAnalysisStatus,
  RecommendationStatus,
} from "../../domain/recommendation.enums.js";

export interface RecommendationFactListItem {
  readonly metric: RecommendationMetric;
  readonly baselineValue: number;
  readonly recommendedValue: number;
  readonly unit: MeasurementUnit;
  readonly improvement: number;
}

export interface RecommendationFindingListItem {
  readonly category: FindingCategory;
  readonly title: string;
  readonly description: string;
}

export interface RecommendationAnalysisListItem {
  readonly summary: string;
  readonly confidence: number;
  readonly findings: readonly RecommendationFindingListItem[];
}

export interface RecommendationListItem {
  readonly id: string;
  readonly routeId: string;
  readonly optimizationId: string;
  readonly type: RecommendationType;
  readonly status: RecommendationStatus;
  readonly score: number;
  readonly proposedRouteStopIds: readonly string[];
  readonly proposedRouteStops?: readonly {
    readonly routeStopId: string;
    readonly plannedArrivalAt: string;
    readonly plannedDepartureAt: string;
  }[];
  readonly facts: readonly RecommendationFactListItem[];
  readonly analysisStatus: RecommendationAnalysisStatus;
  readonly analysis?: RecommendationAnalysisListItem;
  readonly createdAt: string;
}

export interface RecommendationSearchCriteria {
  readonly tenantId: string;
  readonly statuses?: readonly RecommendationStatus[];
  readonly routeIds?: readonly string[];
}

/** Provides Recommendation projections without reconstituting aggregates. */
export abstract class RecommendationReadStore {
  /** Returns one page of recommendations, newest first. */
  abstract search(
    criteria: RecommendationSearchCriteria,
    pagination: PagePagination,
  ): Promise<PageResult<RecommendationListItem>>;
}

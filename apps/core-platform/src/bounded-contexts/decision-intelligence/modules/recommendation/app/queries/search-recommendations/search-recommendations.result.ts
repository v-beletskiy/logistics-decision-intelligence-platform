import type { RecommendationListItem } from "../../ports/recommendation-read-store.js";
import type { RecommendationRouteSummary } from "../../ports/route-summary.query.js";

/** A recommendation with a summary of its route in place of the bare id. */
export interface RecommendationSearchItem extends Omit<
  RecommendationListItem,
  "routeId"
> {
  readonly route: RecommendationRouteSummary;
}

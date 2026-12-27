import type {
  PendingRecommendation,
  RecommendationFact,
} from "./recommendation";

/**
 * How much a metric changes if the proposal is accepted. Negative values are
 * savings.
 */
export function routeChange(
  { facts }: PendingRecommendation,
  metric: RecommendationFact["metric"],
): number {
  const fact = facts.find((candidate) => candidate.metric === metric);
  return fact ? fact.recommendedValue - fact.baselineValue : 0;
}

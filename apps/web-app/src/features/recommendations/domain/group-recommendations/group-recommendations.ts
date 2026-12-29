import type { PendingRecommendation } from "@/shared/domain/recommendation/recommendation";

const DEPARTING_SOON_MS = 24 * 60 * 60 * 1000;

export interface GroupedRecommendations {
  /** Routes that start within 24 hours, or should already have started. */
  readonly departingSoon: readonly PendingRecommendation[];
  readonly departingLater: readonly PendingRecommendation[];
}

/** Splits recommendations by urgency and puts the biggest saving first. */
export function groupRecommendations(
  recommendations: readonly PendingRecommendation[],
  now: Date,
): GroupedRecommendations {
  const deadline = now.getTime() + DEPARTING_SOON_MS;
  const bySaving = recommendations.toSorted((a, b) => b.score - a.score);
  const isSoon = ({ route }: PendingRecommendation) =>
    new Date(route.startsAt).getTime() <= deadline;

  return {
    departingSoon: bySaving.filter(isSoon),
    departingLater: bySaving.filter((item) => !isSoon(item)),
  };
}

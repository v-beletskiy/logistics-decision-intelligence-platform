import { createFileRoute } from "@tanstack/react-router";

import { DecisionInboxPage } from "@/features/recommendations/pages/decision-inbox-page/decision-inbox-page";
import { pendingRecommendationsQuery } from "@/shared/domain/recommendation/recommendation-queries";

export const Route = createFileRoute("/_authenticated/")({
  // Runs when a link is hovered, so the page usually opens with its data.
  loader: ({ context: { queryClient } }) => {
    void queryClient.prefetchQuery(pendingRecommendationsQuery());
  },
  component: DecisionInboxPage,
});

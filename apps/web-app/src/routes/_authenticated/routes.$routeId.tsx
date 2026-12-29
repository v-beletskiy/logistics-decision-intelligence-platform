import { createFileRoute } from "@tanstack/react-router";

import { RouteReviewPage } from "@/features/recommendations/pages/route-review-page/route-review-page";
import { routeRecommendationsQuery } from "@/shared/domain/recommendation/recommendation-queries";
import { routeQuery } from "@/shared/domain/route/route-queries";

export const Route = createFileRoute("/_authenticated/routes/$routeId")({
  // Runs when a link is hovered, so the page usually opens with its data.
  loader: ({ context: { queryClient }, params: { routeId } }) => {
    void queryClient.prefetchQuery(routeQuery(routeId));
    void queryClient.prefetchQuery(routeRecommendationsQuery(routeId));
  },
  component: function RouteReview() {
    return <RouteReviewPage routeId={Route.useParams().routeId} />;
  },
});

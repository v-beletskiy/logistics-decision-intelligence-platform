import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { routeViews } from "@/features/routes/domain/route-views";
import { RoutesPage } from "@/features/routes/pages/routes-page/routes-page";
import { pendingRecommendationsQuery } from "@/shared/domain/recommendation/recommendation-queries";
import { routesQuery } from "@/shared/domain/route/route-queries";

export const Route = createFileRoute("/_authenticated/routes/")({
  validateSearch: z.object({
    view: z.enum(routeViews).optional().catch(undefined),
  }),
  // Runs when a link is hovered, so the page usually opens with its data.
  loader: ({ context: { queryClient } }) => {
    void queryClient.prefetchQuery(routesQuery());
    void queryClient.prefetchQuery(pendingRecommendationsQuery());
  },
  component: function Routes() {
    const { view = "active" } = Route.useSearch();
    const navigate = Route.useNavigate();
    return (
      <RoutesPage
        view={view}
        onViewChange={(next) => void navigate({ search: { view: next } })}
      />
    );
  },
});

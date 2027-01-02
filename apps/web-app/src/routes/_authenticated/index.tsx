import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { DecisionInboxPage } from "@/features/recommendations/pages/decision-inbox-page/decision-inbox-page";
import { pendingRecommendationsQuery } from "@/shared/domain/recommendation/recommendation-queries";

export const Route = createFileRoute("/_authenticated/")({
  validateSearch: z.object({
    page: z.number().int().min(1).optional().catch(undefined),
  }),
  loaderDeps: ({ search: { page } }) => ({ page }),
  // Runs when a link is hovered, so the page usually opens with its data.
  loader: ({ context: { queryClient }, deps: { page } }) => {
    void queryClient.prefetchQuery(pendingRecommendationsQuery({ page }));
  },
  component: function DecisionInbox() {
    const { page = 1 } = Route.useSearch();
    const navigate = Route.useNavigate();
    return (
      <DecisionInboxPage
        page={page}
        onPageChange={(next) =>
          void navigate({ search: { page: next > 1 ? next : undefined } })
        }
      />
    );
  },
});

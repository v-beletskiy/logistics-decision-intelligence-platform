import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { routeSearch, routeViews } from "@/features/routes/domain/route-views";
import { RoutesPage } from "@/features/routes/pages/routes-page/routes-page";
import { routesQuery } from "@/shared/domain/route/route-queries";

export const Route = createFileRoute("/_authenticated/routes/")({
  validateSearch: z.object({
    view: z.enum(routeViews).optional().catch(undefined),
    page: z.number().int().min(1).optional().catch(undefined),
  }),
  loaderDeps: ({ search: { view, page } }) => ({ view, page }),
  // Runs when a link is hovered, so the page usually opens with its data.
  loader: ({
    context: { queryClient },
    deps: { view = "active", page = 1 },
  }) => {
    void queryClient.prefetchQuery(routesQuery(routeSearch(view, page)));
  },
  component: function Routes() {
    const { view = "active", page = 1 } = Route.useSearch();
    const navigate = Route.useNavigate();
    return (
      <RoutesPage
        view={view}
        page={page}
        onViewChange={(next) => void navigate({ search: { view: next } })}
        onPageChange={(next) =>
          void navigate({
            search: { view, page: next > 1 ? next : undefined },
          })
        }
      />
    );
  },
});

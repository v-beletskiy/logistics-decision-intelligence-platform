import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { shipmentSearch, shipmentViews } from "@/features/shipments/domain/shipment-views";
import { ShipmentsPage } from "@/features/shipments/pages/shipments-page/shipments-page";
import { shipmentsQuery } from "@/shared/domain/shipment/shipment-queries";

export const Route = createFileRoute("/_authenticated/shipments")({
  validateSearch: z.object({
    view: z.enum(shipmentViews).optional().catch(undefined),
    page: z.number().int().min(1).optional().catch(undefined),
  }),
  loaderDeps: ({ search: { view, page } }) => ({ view, page }),
  // Runs when a link is hovered, so the page usually opens with its data.
  loader: ({
    context: { queryClient },
    deps: { view = "waiting", page = 1 },
  }) => {
    void queryClient.prefetchQuery(shipmentsQuery(shipmentSearch(view, page)));
  },
  component: function Shipments() {
    const { view = "waiting", page = 1 } = Route.useSearch();
    const navigate = Route.useNavigate();
    return (
      <ShipmentsPage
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

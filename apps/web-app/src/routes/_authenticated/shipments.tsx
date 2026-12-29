import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { shipmentViews } from "@/features/shipments/domain/shipment-views";
import { ShipmentsPage } from "@/features/shipments/pages/shipments-page/shipments-page";
import { shipmentsQuery } from "@/shared/domain/shipment/shipment-queries";

export const Route = createFileRoute("/_authenticated/shipments")({
  validateSearch: z.object({
    view: z.enum(shipmentViews).optional().catch(undefined),
  }),
  // Runs when a link is hovered, so the page usually opens with its data.
  loader: ({ context: { queryClient } }) => {
    void queryClient.prefetchQuery(shipmentsQuery());
  },
  component: function Shipments() {
    const { view = "waiting" } = Route.useSearch();
    const navigate = Route.useNavigate();
    return (
      <ShipmentsPage
        view={view}
        onViewChange={(next) => void navigate({ search: { view: next } })}
      />
    );
  },
});

import { queryOptions } from "@tanstack/react-query";

import { apiRequest } from "@/shared/api/api-client/api-client";

import type { Shipment } from "./shipment";

export const shipmentKeys = {
  all: ["shipments"] as const,
  list: () => [...shipmentKeys.all, "list"] as const,
};

interface ShipmentsResponse {
  readonly items: readonly Shipment[];
}

/** Core Platform does not serve this yet. It only has shipment commands. */
export const shipmentsQuery = () =>
  queryOptions({
    queryKey: shipmentKeys.list(),
    queryFn: async ({ signal }) =>
      (await apiRequest<ShipmentsResponse>("/shipments", { signal })).items,
  });

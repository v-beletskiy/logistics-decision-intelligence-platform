import {
  infiniteQueryOptions,
  keepPreviousData,
  queryOptions,
} from "@tanstack/react-query";

import { apiRequest } from "@/shared/api/api-client/api-client";
import type { Page } from "@/shared/api/page";

import type { Shipment, ShipmentSearch } from "./shipment";

export const shipmentKeys = {
  all: ["shipments"] as const,
  list: (search: ShipmentSearch) =>
    [...shipmentKeys.all, "list", search] as const,
  waiting: () => [...shipmentKeys.all, "waiting"] as const,
};

function fetchShipments(
  search: ShipmentSearch,
  signal: AbortSignal,
): Promise<Page<Shipment>> {
  return apiRequest("/shipments", { params: { ...search }, signal });
}

export const shipmentsQuery = (search: ShipmentSearch) =>
  queryOptions({
    queryKey: shipmentKeys.list(search),
    queryFn: ({ signal }) => fetchShipments(search, signal),
    placeholderData: keepPreviousData,
  });

/** Shipments to plan, which grow page by page as the user asks for more. */
export const waitingShipmentsQuery = () =>
  infiniteQueryOptions({
    queryKey: shipmentKeys.waiting(),
    queryFn: ({ pageParam, signal }) =>
      fetchShipments(
        { stage: "WAITING_FOR_ROUTE", direction: "asc", page: pageParam },
        signal,
      ),
    initialPageParam: 1,
    getNextPageParam: ({ page, totalPages }) =>
      page < totalPages ? page + 1 : undefined,
  });

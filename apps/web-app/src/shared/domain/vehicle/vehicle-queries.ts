import { queryOptions } from "@tanstack/react-query";

import { apiRequest } from "@/shared/api/api-client/api-client";
import { fetchAllPages, MAX_PAGE_SIZE, type Page } from "@/shared/api/page";

import type { Vehicle, VehicleStatus } from "./vehicle";

interface VehicleFilters {
  readonly status?: VehicleStatus;
}

export const vehicleKeys = {
  all: ["vehicles"] as const,
  list: (filters: VehicleFilters) =>
    [...vehicleKeys.all, "list", filters] as const,
};

/** Every matching vehicle, because the user picks one from the whole list. */
export const vehiclesQuery = (filters: VehicleFilters = {}) =>
  queryOptions({
    queryKey: vehicleKeys.list(filters),
    queryFn: ({ signal }) =>
      fetchAllPages((page) =>
        apiRequest<Page<Vehicle>>("/vehicles", {
          params: { ...filters, page, pageSize: MAX_PAGE_SIZE },
          signal,
        }),
      ),
  });

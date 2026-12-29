import { queryOptions } from "@tanstack/react-query";

import { apiRequest } from "@/shared/api/api-client/api-client";

import type { Vehicle, VehicleStatus } from "./vehicle";

interface VehicleFilters {
  readonly status?: VehicleStatus;
}

export const vehicleKeys = {
  all: ["vehicles"] as const,
  list: (filters: VehicleFilters) =>
    [...vehicleKeys.all, "list", filters] as const,
};

interface VehiclesResponse {
  readonly items: readonly Vehicle[];
}

/** Core Platform does not serve this yet. It only has vehicle commands. */
export const vehiclesQuery = (filters: VehicleFilters = {}) =>
  queryOptions({
    queryKey: vehicleKeys.list(filters),
    queryFn: async ({ signal }) => {
      const { items } = await apiRequest<VehiclesResponse>("/vehicles", {
        params: { ...filters },
        signal,
      });
      return items;
    },
  });

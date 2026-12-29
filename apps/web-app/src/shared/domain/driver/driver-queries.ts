import { queryOptions } from "@tanstack/react-query";

import { apiRequest } from "@/shared/api/api-client/api-client";

import type { Driver, DriverStatus } from "./driver";

interface DriverFilters {
  readonly status?: DriverStatus;
}

interface DriverListParams extends DriverFilters {
  readonly sortBy: "name";
  readonly pageSize: number;
}

export const driverKeys = {
  all: ["drivers"] as const,
  list: (params: DriverListParams) =>
    [...driverKeys.all, "list", params] as const,
};

interface DriversResponse {
  readonly items: readonly Driver[];
}

export const driversQuery = (filters: DriverFilters = {}) => {
  const params: DriverListParams = {
    ...filters,
    sortBy: "name",
    pageSize: 100,
  };
  return queryOptions({
    queryKey: driverKeys.list(params),
    queryFn: async ({ signal }) => {
      const { items } = await apiRequest<DriversResponse>("/drivers", {
        params: { ...params },
        signal,
      });
      return items;
    },
  });
};

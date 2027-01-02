import { queryOptions } from "@tanstack/react-query";

import { apiRequest } from "@/shared/api/api-client/api-client";
import { fetchAllPages, MAX_PAGE_SIZE, type Page } from "@/shared/api/page";

import type { Driver, DriverStatus } from "./driver";

interface DriverFilters {
  readonly status?: DriverStatus;
}

export const driverKeys = {
  all: ["drivers"] as const,
  list: (filters: DriverFilters) =>
    [...driverKeys.all, "list", filters] as const,
};

/** Every matching driver, because the user picks one from the whole list. */
export const driversQuery = (filters: DriverFilters = {}) =>
  queryOptions({
    queryKey: driverKeys.list(filters),
    queryFn: ({ signal }) =>
      fetchAllPages((page) =>
        apiRequest<Page<Driver>>("/drivers", {
          params: { ...filters, sortBy: "name", page, pageSize: MAX_PAGE_SIZE },
          signal,
        }),
      ),
  });

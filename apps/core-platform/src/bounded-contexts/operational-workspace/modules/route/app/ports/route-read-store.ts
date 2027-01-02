import type {
  PagePagination,
  PageResult,
  SortDirection,
} from "@logistics-decision-intelligence/querying";

import type { AddressProps } from "../../../../../../shared/domain/value-objects/location/address.js";
import type { GeoCoordinateProps } from "../../../../../../shared/domain/value-objects/location/geo-coordinate.js";
import type { RouteStatus } from "../../domain/route.aggregate.js";
import type {
  RouteStopOperationType,
  RouteStopStatus,
} from "../../domain/route-stop.aggregate.js";
import type { RouteAnalysisContextResult } from "../queries/get-route-analysis-context/get-route-analysis-context.result.js";

export interface RouteAssignmentItem {
  readonly vehicleRegistrationNumber: string;
  readonly driverName: string;
}

export interface RouteSummaryItem {
  readonly id: string;
  readonly reference: string;
  readonly originCity: string;
  readonly destinationCity: string;
  readonly stopCount: number;
  readonly startsAt: string;
}

export interface RouteListItem extends RouteSummaryItem {
  readonly status: RouteStatus;
  readonly assignment?: RouteAssignmentItem;
}

export interface RouteStopItem {
  readonly id: string;
  readonly sequence: number;
  readonly operationType: RouteStopOperationType;
  readonly status: RouteStopStatus;
  readonly shipment: { readonly id: string; readonly reference: string };
  readonly plannedArrivalAt: string;
  readonly plannedDepartureAt: string;
  readonly address: Omit<AddressProps, "stateOrRegion">;
  readonly location: GeoCoordinateProps;
  readonly timeWindow: { readonly start: string; readonly end: string };
}

export interface RouteDetailsItem {
  readonly id: string;
  readonly reference: string;
  readonly status: RouteStatus;
  readonly assignment?: RouteAssignmentItem;
  readonly stops: readonly RouteStopItem[];
}

export interface RouteSearchCriteria {
  readonly tenantId: string;
  readonly statuses?: readonly RouteStatus[];
}

export type RouteSearchOptions = PagePagination & {
  /** Routes are sorted by start time. */
  readonly direction: SortDirection;
};

/** Provides Route query projections without reconstituting Route aggregates. */
export abstract class RouteReadStore {
  abstract search(
    criteria: RouteSearchCriteria,
    options: RouteSearchOptions,
  ): Promise<PageResult<RouteListItem>>;
  abstract listByIds(
    tenantId: string,
    routeIds: readonly string[],
  ): Promise<readonly RouteSummaryItem[]>;
  abstract getDetails(
    tenantId: string,
    routeId: string,
  ): Promise<RouteDetailsItem | null>;
  abstract getAnalysisContext(
    tenantId: string,
    routeId: string,
  ): Promise<RouteAnalysisContextResult | null>;
}

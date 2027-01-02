import type {
  PagePagination,
  PageResult,
  SortDirection,
} from "@logistics-decision-intelligence/querying";

import type { AddressProps } from "../../../../../../shared/domain/value-objects/location/address.js";
import type { GeoCoordinateProps } from "../../../../../../shared/domain/value-objects/location/geo-coordinate.js";
import type { ShipmentStatus } from "../../domain/shipment.aggregate.js";

export interface ShipmentEndpointItem {
  readonly address: Omit<AddressProps, "stateOrRegion">;
  readonly location: GeoCoordinateProps;
  readonly timeWindow: { readonly start: string; readonly end: string };
}

export interface ShipmentListItem {
  readonly id: string;
  readonly reference: string;
  readonly status: ShipmentStatus;
  readonly pickup: ShipmentEndpointItem;
  readonly delivery: ShipmentEndpointItem;
  readonly weightKg: number;
  readonly volumeM3: number;
  /** The route that carries the shipment. Cancelled routes do not count. */
  readonly route?: { readonly id: string; readonly reference: string };
}

/** How far a shipment is. Its status alone does not show a planned route. */
export enum ShipmentStage {
  WaitingForRoute = "WAITING_FOR_ROUTE",
  OnRoute = "ON_ROUTE",
  /** Completed or cancelled. */
  Closed = "CLOSED",
}

export interface ShipmentSearchCriteria {
  readonly tenantId: string;
  readonly stage?: ShipmentStage;
}

export type ShipmentSearchOptions = PagePagination & {
  /** Shipments are sorted by pickup time. */
  readonly direction: SortDirection;
};

/** Provides Shipment query projections without reconstituting aggregates. */
export abstract class ShipmentReadStore {
  abstract search(
    criteria: ShipmentSearchCriteria,
    options: ShipmentSearchOptions,
  ): Promise<PageResult<ShipmentListItem>>;
}

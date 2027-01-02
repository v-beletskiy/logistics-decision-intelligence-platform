import type { GeoCoordinate } from "@/shared/lib/geo/geo";

export interface TimeWindow {
  readonly start: string;
  readonly end: string;
}

/** Where and when a shipment is picked up or delivered. */
export interface ShipmentEndpoint {
  readonly address: {
    readonly country: string;
    readonly city: string;
    readonly street: string;
    readonly buildingNumber: string;
    readonly postalCode: string;
  };
  readonly location: GeoCoordinate;
  readonly timeWindow: TimeWindow;
}

export interface Shipment {
  readonly id: string;
  readonly reference: string;
  readonly status:
    "CREATED" | "PLANNED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
  readonly pickup: ShipmentEndpoint;
  readonly delivery: ShipmentEndpoint;
  readonly weightKg: number;
  readonly volumeM3: number;
  /** The route that carries the shipment, once it is planned. */
  readonly route?: { readonly id: string; readonly reference: string };
}

/** How far a shipment is. Its status alone does not show a planned route. */
export type ShipmentStage = "WAITING_FOR_ROUTE" | "ON_ROUTE" | "CLOSED";

export interface ShipmentSearch {
  /** Leave out for every shipment. */
  readonly stage?: ShipmentStage;
  /** Shipments are sorted by pickup time. */
  readonly direction: "asc" | "desc";
  readonly page: number;
}

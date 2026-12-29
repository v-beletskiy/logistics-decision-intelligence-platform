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

/** Core Platform never sets `PLANNED`, so only the route shows what is planned. */
export function isWaitingForRoute({ status, route }: Shipment): boolean {
  return status === "CREATED" && !route;
}

import type { ShipmentEndpoint } from "../shipment/shipment";

export const stopOperationTypes = ["PICKUP", "DELIVERY"] as const;

export type StopOperationType = (typeof stopOperationTypes)[number];

export type RouteStatus =
  "DRAFT" | "PLANNED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

interface RouteAssignment {
  readonly vehicleRegistrationNumber: string;
  readonly driverName: string;
}

export interface RouteSummary {
  readonly id: string;
  readonly reference: string;
  readonly status: RouteStatus;
  readonly originCity: string;
  readonly destinationCity: string;
  readonly stopCount: number;
  readonly startsAt: string;
  readonly assignment?: RouteAssignment;
}

export interface RouteStop extends ShipmentEndpoint {
  readonly id: string;
  readonly sequence: number;
  readonly operationType: StopOperationType;
  readonly status: "PLANNED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
  readonly shipment: { readonly id: string; readonly reference: string };
  readonly plannedArrivalAt: string;
  readonly plannedDepartureAt: string;
}

export interface RouteDetails {
  readonly id: string;
  readonly reference: string;
  readonly status: RouteStatus;
  readonly assignment?: RouteAssignment;
  readonly stops: readonly RouteStop[];
}

export interface RouteSearch {
  /** Leave out for routes with any status. */
  readonly statuses?: readonly RouteStatus[];
  /** Routes are sorted by start time. */
  readonly direction: "asc" | "desc";
  readonly page: number;
}

import {
  isWaitingForRoute,
  type Shipment,
} from "@/shared/domain/shipment/shipment";

export const shipmentViews = ["waiting", "on-route", "closed", "all"] as const;

export type ShipmentView = (typeof shipmentViews)[number];

export function shipmentsInView(
  shipments: readonly Shipment[],
  view: ShipmentView,
): readonly Shipment[] {
  if (view === "all") return shipments;
  return shipments.filter((shipment) => viewOf(shipment) === view);
}

function viewOf(shipment: Shipment): ShipmentView {
  if (isWaitingForRoute(shipment)) return "waiting";
  const isClosed =
    shipment.status === "COMPLETED" || shipment.status === "CANCELLED";
  return isClosed ? "closed" : "on-route";
}

import type { ShipmentSearch } from "@/shared/domain/shipment/shipment";

export const shipmentViews = ["waiting", "on-route", "closed", "all"] as const;

export type ShipmentView = (typeof shipmentViews)[number];

/** Work ahead starts with the next pickup, and past work with the latest. */
const searches: Record<ShipmentView, Omit<ShipmentSearch, "page">> = {
  waiting: { stage: "WAITING_FOR_ROUTE", direction: "asc" },
  "on-route": { stage: "ON_ROUTE", direction: "asc" },
  closed: { stage: "CLOSED", direction: "desc" },
  all: { direction: "desc" },
};

export function shipmentSearch(
  view: ShipmentView,
  page: number,
): ShipmentSearch {
  return { ...searches[view], page };
}

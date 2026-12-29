import type { StopOperationType } from "@/shared/domain/route/route";

export interface StopDraft {
  readonly shipmentId: string;
  readonly operationType: StopOperationType;
}

/** Adds a shipment's two stops, with every pickup before the deliveries. */
export function addShipment(
  stops: readonly StopDraft[],
  shipmentId: string,
): StopDraft[] {
  const lastPickup = stops.findLastIndex(
    ({ operationType }) => operationType === "PICKUP",
  );
  return [
    ...stops.slice(0, lastPickup + 1),
    { shipmentId, operationType: "PICKUP" },
    ...stops.slice(lastPickup + 1),
    { shipmentId, operationType: "DELIVERY" },
  ];
}

export function removeShipment(
  stops: readonly StopDraft[],
  shipmentId: string,
): StopDraft[] {
  return stops.filter((stop) => stop.shipmentId !== shipmentId);
}

/** A shipment's pickup must stay before its delivery. */
export function canMoveStop(
  stops: readonly StopDraft[],
  index: number,
  offset: -1 | 1,
): boolean {
  const stop = stops[index];
  const neighbour = stops[index + offset];
  return Boolean(stop && neighbour && stop.shipmentId !== neighbour.shipmentId);
}

export function moveStop(
  stops: readonly StopDraft[],
  index: number,
  offset: -1 | 1,
): StopDraft[] {
  const moved = [...stops];
  if (canMoveStop(stops, index, offset)) {
    moved[index] = stops[index + offset]!;
    moved[index + offset] = stops[index]!;
  }
  return moved;
}

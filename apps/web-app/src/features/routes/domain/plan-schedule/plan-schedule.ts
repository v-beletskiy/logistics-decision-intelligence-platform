import type {
  Shipment,
  ShipmentEndpoint,
} from "@/shared/domain/shipment/shipment";
import type { GeoCoordinate } from "@/shared/lib/geo/geo";

import type { StopDraft } from "../stop-order/stop-order";

const EARTH_RADIUS_KM = 6371;
/** Roads are longer than a straight line. */
const ROAD_FACTOR = 1.25;
const AVERAGE_SPEED_KMH = 70;
const MINUTE_MS = 60_000;

/** Estimates the driving distance. Core Platform's optimizer uses real roads. */
export function estimateKilometers(
  from: GeoCoordinate,
  to: GeoCoordinate,
): number {
  const latitude = toRadians(to.latitude - from.latitude);
  const longitude = toRadians(to.longitude - from.longitude);
  const a =
    Math.sin(latitude / 2) ** 2 +
    Math.cos(toRadians(from.latitude)) *
      Math.cos(toRadians(to.latitude)) *
      Math.sin(longitude / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a)) * ROAD_FACTOR;
}

export function estimateDrivingMinutes(kilometers: number): number {
  return Math.round((kilometers / AVERAGE_SPEED_KMH) * 60);
}

export interface LocatedStop extends StopDraft, ShipmentEndpoint {
  readonly reference: string;
}

/** Adds the place, time window and reference that each stop's shipment has. */
export function locateStops(
  stops: readonly StopDraft[],
  shipments: readonly Shipment[],
): LocatedStop[] {
  return stops.map((stop) => {
    const shipment = shipments.find(({ id }) => id === stop.shipmentId);
    if (!shipment) {
      throw new Error(`Shipment ${stop.shipmentId} is not loaded.`);
    }
    const endpoint =
      stop.operationType === "PICKUP" ? shipment.pickup : shipment.delivery;
    return { ...stop, ...endpoint, reference: shipment.reference };
  });
}

/** Works out when the driver reaches and leaves each stop. */
export function planSchedule<Stop extends { readonly location: GeoCoordinate }>(
  stops: readonly Stop[],
  startsAt: Date,
  serviceMinutes: number,
): (Stop & { plannedArrivalAt: string; plannedDepartureAt: string })[] {
  let time = startsAt.getTime();
  return stops.map((stop, index) => {
    const previous = stops[index - 1];
    if (previous) {
      const kilometers = estimateKilometers(previous.location, stop.location);
      time += estimateDrivingMinutes(kilometers) * MINUTE_MS;
    }
    const plannedArrivalAt = new Date(time).toISOString();
    time += serviceMinutes * MINUTE_MS;
    return {
      ...stop,
      plannedArrivalAt,
      plannedDepartureAt: new Date(time).toISOString(),
    };
  });
}

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

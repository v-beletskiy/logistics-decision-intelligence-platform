import { estimateKilometers } from "@/features/routes/domain/plan-schedule/plan-schedule";
import type { RouteStop } from "@/shared/domain/route/route";

/** Trying every order gets slow above this number of stops. */
const MAX_STOPS = 9;

export function totalKilometers(stops: readonly RouteStop[]): number {
  return stops.slice(1).reduce((total, stop, index) => {
    const previous = stops[index]!;
    return total + estimateKilometers(previous.location, stop.location);
  }, 0);
}

/**
 * Finds the shortest order that keeps the first stop and picks up each shipment
 * before delivering it. Stands in for Core Platform's optimizer.
 */
export function shortestOrder(
  stops: readonly RouteStop[],
): readonly RouteStop[] {
  const [origin, ...others] = stops;
  if (!origin || stops.length > MAX_STOPS) return stops;

  let best = stops;
  let bestKilometers = totalKilometers(stops);

  function visit(path: RouteStop[], left: RouteStop[], kilometers: number) {
    if (kilometers >= bestKilometers) return;
    if (left.length === 0) {
      best = path;
      bestKilometers = kilometers;
      return;
    }
    for (const next of left) {
      const isBlocked = left.some(
        ({ operationType, shipment }) =>
          next.operationType === "DELIVERY" &&
          operationType === "PICKUP" &&
          shipment.id === next.shipment.id,
      );
      if (isBlocked) continue;
      visit(
        [...path, next],
        left.filter((stop) => stop !== next),
        kilometers + estimateKilometers(path.at(-1)!.location, next.location),
      );
    }
  }

  visit([origin], others, 0);
  return best;
}

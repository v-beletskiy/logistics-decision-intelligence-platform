import { useMemo } from "react";

import type { MapLine } from "@/shared/ui/map-view/draw-on-map";
import { MapView } from "@/shared/ui/map-view/map-view";

import type { PlannedStop } from "../../domain/route-plan/route-plan";

interface RouteMapProps {
  readonly stops: readonly PlannedStop[];
  /** The order to compare with, drawn as a dashed line. */
  readonly otherStops: readonly PlannedStop[];
}

export function RouteMap({ stops, otherStops }: RouteMapProps) {
  const lines = useMemo(
    (): MapLine[] => [
      { id: "other-route", points: locationsOf(otherStops), variant: "dashed" },
      { id: "route", points: locationsOf(stops), variant: "primary" },
    ],
    [stops, otherStops],
  );
  const markers = useMemo(
    () =>
      stops.map(({ position, stop }) => ({
        location: stop.location,
        label: String(position),
      })),
    [stops],
  );

  return (
    <MapView
      lines={lines}
      markers={markers}
      errorMessage="The map could not be loaded. The list below shows the same stops."
      className="h-80"
    />
  );
}

function locationsOf(stops: readonly PlannedStop[]) {
  return stops.map(({ stop }) => stop.location);
}

import type { Map as MapLibreMap } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/shared/lib/cn";
import { boundsOf, type GeoBounds } from "@/shared/lib/geo/geo";

import {
  addMarkers,
  drawLines,
  type MapLine,
  type MapMarker,
} from "./draw-on-map";
import { loadMapLibre, MAP_STYLE_URL, type MapLibre } from "./load-maplibre";

const FIT_OPTIONS = { padding: 48 };

interface LoadedMap {
  readonly map: MapLibreMap;
  readonly maplibre: MapLibre;
}

interface MapViewProps {
  /** Later lines are on top. Memoize the array, because a new one is redrawn. */
  readonly lines: readonly MapLine[];
  /** Memoize the array, because a new one is redrawn. */
  readonly markers: readonly MapMarker[];
  /** Shown in place of a map that cannot load. */
  readonly errorMessage: string;
  /** Sets the height. */
  readonly className: string;
}

/**
 * Shows lines and markers on a map, and moves the view when they cover another
 * area. Only this folder uses MapLibre, so the library can be replaced here.
 */
export function MapView({
  lines,
  markers,
  errorMessage,
  className,
}: MapViewProps) {
  const container = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState<LoadedMap>();
  const [hasFailed, setHasFailed] = useState(false);
  const bounds = boundsOf([
    ...lines.flatMap(({ points }) => points),
    ...markers.map(({ location }) => location),
  ]);
  const [firstBounds] = useState(bounds);

  useEffect(() => {
    let map: MapLibreMap | undefined;
    let isUnmounted = false;

    async function load() {
      const maplibre = await loadMapLibre();
      if (isUnmounted || !container.current) return;
      const created = new maplibre.Map({
        container: container.current,
        style: MAP_STYLE_URL,
        bounds: firstBounds,
        fitBoundsOptions: FIT_OPTIONS,
        cooperativeGestures: true,
      });
      map = created;
      created.addControl(
        new maplibre.NavigationControl({ showCompass: false }),
      );
      const fail = () => setHasFailed(true);
      created.once("error", fail);
      created.once("load", () => {
        // A missing tile later on leaves the rest of the map usable. MapLibre
        // logs errors that have no listener.
        created.off("error", fail);
        setHasFailed(false);
        setLoaded({ map: created, maplibre });
      });
    }

    load().catch(() => {
      if (!isUnmounted) setHasFailed(true);
    });
    return () => {
      isUnmounted = true;
      map?.remove();
    };
  }, [firstBounds]);

  // Compared by value, so the user's zoom stays while the area is the same.
  const boundsKey = JSON.stringify(bounds);
  useEffect(() => {
    if (!loaded || !boundsKey) return;
    loaded.map.fitBounds(JSON.parse(boundsKey) as GeoBounds, FIT_OPTIONS);
  }, [loaded, boundsKey]);

  useEffect(() => {
    if (loaded) drawLines(loaded.map, lines);
  }, [loaded, lines]);

  useEffect(() => {
    if (!loaded) return;
    return addMarkers(loaded.map, loaded.maplibre.Marker, markers);
  }, [loaded, markers]);

  return (
    <div
      className={cn("relative overflow-hidden rounded-lg bg-muted", className)}
    >
      {/* Appears once complete. Otherwise tiles, lines and markers pop in one by one. */}
      <div
        className={`size-full motion-safe:transition-opacity motion-safe:duration-300 ${loaded ? "" : "opacity-0"}`}
      >
        <div ref={container} className="size-full" />
      </div>
      {hasFailed && (
        <p className="absolute inset-0 grid place-items-center bg-muted p-6 text-center text-muted-foreground">
          {errorMessage}
        </p>
      )}
    </div>
  );
}

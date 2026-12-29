import type { GeoJSONSource, Map as MapLibreMap, Marker } from "maplibre-gl";

import type { GeoCoordinate } from "@/shared/lib/geo/geo";

export interface MapLine {
  readonly id: string;
  readonly points: readonly GeoCoordinate[];
  readonly variant: keyof typeof linePaints;
}

export interface MapMarker {
  readonly location: GeoCoordinate;
  /** A short text, such as a number. */
  readonly label: string;
}

// MapLibre cannot read CSS variables. The colours match `primary` and `input`.
const linePaints = {
  primary: { "line-color": "#286adc", "line-width": 3 },
  dashed: {
    "line-color": "#838a97",
    "line-width": 2,
    "line-dasharray": [2, 2],
  },
};

/** Sets our layers apart from those of the background map. */
const LAYER_PREFIX = "map-view/";

/** Shows exactly these lines. Later lines are on top. */
export function drawLines(map: MapLibreMap, lines: readonly MapLine[]): void {
  // The variant is in the ID, because a layer keeps its paint once added.
  const layerId = ({ variant, id }: MapLine) =>
    `${LAYER_PREFIX}${variant}/${id}`;
  const wantedIds = new Set(lines.map(layerId));
  for (const id of map.getLayersOrder()) {
    if (!id.startsWith(LAYER_PREFIX) || wantedIds.has(id)) continue;
    map.removeLayer(id);
    map.removeSource(id);
  }
  for (const line of lines) {
    const id = layerId(line);
    const data = {
      type: "Feature" as const,
      properties: {},
      geometry: {
        type: "LineString" as const,
        coordinates: line.points.map(toLngLat),
      },
    };
    const source = map.getSource<GeoJSONSource>(id);
    if (source) {
      source.setData(data);
      map.moveLayer(id);
    } else {
      map.addSource(id, { type: "geojson", data });
      map.addLayer({
        id,
        type: "line",
        source: id,
        paint: linePaints[line.variant],
      });
    }
  }
}

/** Adds the markers and returns a function that removes them. */
export function addMarkers(
  map: MapLibreMap,
  MarkerClass: typeof Marker,
  markers: readonly MapMarker[],
): () => void {
  const added = markers.map(({ location, label }) => {
    const element = document.createElement("span");
    element.className =
      "grid size-6 place-items-center rounded-full border-2 border-card bg-primary text-xs font-medium text-primary-foreground shadow-sm";
    element.textContent = label;
    return new MarkerClass({ element })
      .setLngLat(toLngLat(location))
      .addTo(map);
  });
  return () => added.forEach((marker) => marker.remove());
}

function toLngLat({ longitude, latitude }: GeoCoordinate): [number, number] {
  return [longitude, latitude];
}

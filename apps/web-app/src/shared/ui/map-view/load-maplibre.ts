export type MapLibre = typeof import("maplibre-gl");

export const MAP_STYLE_URL = "https://tiles.openfreemap.org/styles/positron";

/** The library is large, so only pages with a map download it. */
export async function loadMapLibre(): Promise<MapLibre> {
  const [maplibre, { default: workerUrl }] = await Promise.all([
    import("maplibre-gl"),
    import("maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url"),
    import("maplibre-gl/dist/maplibre-gl.css"),
  ]);
  // Vite moves the worker file, so MapLibre cannot find it by itself.
  maplibre.setWorkerUrl(workerUrl);
  return maplibre;
}

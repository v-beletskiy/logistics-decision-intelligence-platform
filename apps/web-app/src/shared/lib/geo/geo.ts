export interface GeoCoordinate {
  readonly latitude: number;
  readonly longitude: number;
}

export type GeoBounds = [
  west: number,
  south: number,
  east: number,
  north: number,
];

/** The smallest area that holds every point, or undefined without points. */
export function boundsOf(
  points: readonly GeoCoordinate[],
): GeoBounds | undefined {
  if (points.length === 0) return undefined;
  const longitudes = points.map(({ longitude }) => longitude);
  const latitudes = points.map(({ latitude }) => latitude);
  return [
    Math.min(...longitudes),
    Math.min(...latitudes),
    Math.max(...longitudes),
    Math.max(...latitudes),
  ];
}

import type { Vehicle } from "@/shared/domain/vehicle/vehicle";

export interface Load {
  readonly weightKg: number;
  readonly volumeM3: number;
}

export function totalLoad(shipments: readonly Load[]): Load {
  return shipments.reduce(
    (total, { weightKg, volumeM3 }) => ({
      weightKg: total.weightKg + weightKg,
      volumeM3: total.volumeM3 + volumeM3,
    }),
    { weightKg: 0, volumeM3: 0 },
  );
}

/** The part of the load that does not fit the vehicle. */
export function excessLoad(load: Load, vehicle: Vehicle): Load {
  return {
    weightKg: Math.max(0, load.weightKg - vehicle.maxWeightKg),
    volumeM3: Math.max(0, load.volumeM3 - vehicle.maxVolumeM3),
  };
}

/**
 * Gives early feedback on weight and volume. Core Platform makes the final
 * check, which also covers whether each item fits a compartment.
 */
export function fitsVehicle(load: Load, vehicle: Vehicle): boolean {
  const { weightKg, volumeM3 } = excessLoad(load, vehicle);
  return weightKg === 0 && volumeM3 === 0;
}

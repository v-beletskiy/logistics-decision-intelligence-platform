export type VehicleStatus =
  "AVAILABLE" | "UNAVAILABLE" | "MAINTENANCE" | "DECOMMISSIONED";

export interface Vehicle {
  readonly id: string;
  readonly registrationNumber: string;
  readonly name?: string;
  readonly status: VehicleStatus;
  /** Totals over all compartments. */
  readonly maxWeightKg: number;
  readonly maxVolumeM3: number;
}

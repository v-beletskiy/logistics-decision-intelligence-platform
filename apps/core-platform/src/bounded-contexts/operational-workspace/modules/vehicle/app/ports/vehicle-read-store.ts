import type {
  PagePagination,
  PageResult,
} from "@logistics-decision-intelligence/querying";

import type { VehicleStatus } from "../../domain/vehicle.aggregate.js";

export interface VehicleListItem {
  readonly id: string;
  readonly registrationNumber: string;
  readonly name?: string;
  readonly status: VehicleStatus;
  /** Totals over all compartments. */
  readonly maxWeightKg: number;
  readonly maxVolumeM3: number;
}

export interface VehicleSearchCriteria {
  readonly tenantId: string;
  readonly status?: VehicleStatus;
}

/** Provides Vehicle query projections without reconstituting aggregates. */
export abstract class VehicleReadStore {
  /** Returns one page of vehicles, sorted by registration number. */
  abstract search(
    criteria: VehicleSearchCriteria,
    pagination: PagePagination,
  ): Promise<PageResult<VehicleListItem>>;
}

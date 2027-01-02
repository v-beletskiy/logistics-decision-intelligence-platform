import {
  type PagePagination,
  pageOffset,
} from "@logistics-decision-intelligence/querying";

import {
  Volume,
  VolumeUnit,
  Weight,
  WeightUnit,
} from "../../../../../../../../shared/domain/value-objects/measurement/index.js";
import { pageItemRows } from "../../../../../../../../shared/infra/persistence/page-item-rows.js";
import { hydratePersistenceData } from "../../../../../../../../shared/infra/persistence/persistence-hydration.js";
import type {
  VehicleListItem,
  VehicleSearchCriteria,
} from "../../../../app/ports/vehicle-read-store.js";
import type {
  ISearchVehiclesPageParams,
  ISearchVehiclesPageResult,
} from "../queries/vehicle.search.queries.js";

type VehicleRow = ISearchVehiclesPageResult & { readonly id: string };

interface CompartmentCapacityData {
  readonly maxWeight: number;
  readonly maxWeightUnit: WeightUnit;
  readonly maxVolume: number;
  readonly maxVolumeUnit: VolumeUnit;
}

/** Maps the Vehicle search contract to and from its PostgreSQL projection. */
export class VehicleSearchMapper {
  static toPageParams(
    criteria: VehicleSearchCriteria,
    pagination: PagePagination,
  ): ISearchVehiclesPageParams {
    return {
      ...criteria,
      offset: pageOffset(pagination),
      limit: pagination.pageSize,
    };
  }

  static toListItems(
    rows: readonly ISearchVehiclesPageResult[],
  ): readonly VehicleListItem[] {
    return pageItemRows(rows).map(VehicleSearchMapper.toListItem);
  }

  private static toListItem(row: VehicleRow): VehicleListItem {
    return hydratePersistenceData("vehicle list item", () => {
      const compartments =
        row.compartments as unknown as readonly CompartmentCapacityData[];
      return {
        id: row.id,
        registrationNumber: row.registration_number,
        name: row.name ?? undefined,
        status: row.status as VehicleListItem["status"],
        maxWeightKg: total(compartments, ({ maxWeight, maxWeightUnit }) =>
          Weight.create({ value: maxWeight, unit: maxWeightUnit }).valueIn(
            WeightUnit.Kilogram,
          ),
        ),
        maxVolumeM3: total(compartments, ({ maxVolume, maxVolumeUnit }) =>
          Volume.create({ value: maxVolume, unit: maxVolumeUnit }).valueIn(
            VolumeUnit.CubicMeter,
          ),
        ),
      };
    });
  }
}

function total(
  compartments: readonly CompartmentCapacityData[],
  valueOf: (compartment: CompartmentCapacityData) => number,
): number {
  return compartments.reduce((sum, item) => sum + valueOf(item), 0);
}

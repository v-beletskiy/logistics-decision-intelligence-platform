import { pageOffset } from "@logistics-decision-intelligence/querying";

import {
  Dimensions,
  type DimensionUnit,
  Weight,
  WeightUnit,
} from "../../../../../../../../shared/domain/value-objects/measurement/index.js";
import { pageItemRows } from "../../../../../../../../shared/infra/persistence/page-item-rows.js";
import { hydratePersistenceData } from "../../../../../../../../shared/infra/persistence/persistence-hydration.js";
import type {
  ShipmentEndpointItem,
  ShipmentListItem,
  ShipmentSearchCriteria,
  ShipmentSearchOptions,
} from "../../../../app/ports/shipment-read-store.js";
import type {
  ISearchShipmentsPageParams,
  ISearchShipmentsPageResult,
} from "../queries/shipment.search.queries.js";

type ShipmentRow = ISearchShipmentsPageResult & { readonly id: string };

/** Maps the Shipment search contract to and from its PostgreSQL projection. */
export class ShipmentSearchMapper {
  static toPageParams(
    criteria: ShipmentSearchCriteria,
    options: ShipmentSearchOptions,
  ): ISearchShipmentsPageParams {
    return {
      ...criteria,
      direction: options.direction,
      offset: pageOffset(options),
      limit: options.pageSize,
    };
  }

  static toListItems(
    rows: readonly ISearchShipmentsPageResult[],
  ): readonly ShipmentListItem[] {
    return pageItemRows(rows).map(ShipmentSearchMapper.toListItem);
  }

  private static toListItem(row: ShipmentRow): ShipmentListItem {
    return hydratePersistenceData("shipment list item", () => ({
      id: row.id,
      reference: row.reference,
      status: row.status as ShipmentListItem["status"],
      pickup: toEndpoint(row, "pickup"),
      delivery: toEndpoint(row, "delivery"),
      weightKg: Weight.create({
        value: row.weight_value,
        unit: row.weight_unit as WeightUnit,
      }).valueIn(WeightUnit.Kilogram),
      volumeM3: Dimensions.create({
        length: row.length,
        width: row.width,
        height: row.height,
        unit: row.dimension_unit as DimensionUnit,
      }).volume().value,
      route:
        row.route_id === null || row.route_reference === null
          ? undefined
          : { id: row.route_id, reference: row.route_reference },
    }));
  }
}

function toEndpoint(
  row: ShipmentRow,
  endpoint: "pickup" | "delivery",
): ShipmentEndpointItem {
  return {
    address: {
      country: row[`${endpoint}_country`],
      city: row[`${endpoint}_city`],
      street: row[`${endpoint}_street`],
      buildingNumber: row[`${endpoint}_building_number`],
      postalCode: row[`${endpoint}_postal_code`],
    },
    location: {
      latitude: row[`${endpoint}_latitude`],
      longitude: row[`${endpoint}_longitude`],
    },
    timeWindow: {
      start: row[`${endpoint}_start_at`].toISOString(),
      end: row[`${endpoint}_end_at`].toISOString(),
    },
  };
}

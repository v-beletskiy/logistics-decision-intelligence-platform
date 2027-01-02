import { Injectable } from "@nestjs/common";
import {
  createPageResult,
  type PageResult,
} from "@logistics-decision-intelligence/querying";

import { PgDatabase } from "../../../../../../../shared/infra/persistence/pg-database.js";
import {
  ShipmentReadStore,
  type ShipmentListItem,
  type ShipmentSearchCriteria,
  type ShipmentSearchOptions,
} from "../../../app/ports/shipment-read-store.js";
import { ShipmentSearchMapper } from "./mappers/shipment-search.mapper.js";
import { searchShipmentsPage } from "./queries/shipment.search.queries.js";

@Injectable()
export class PgShipmentReadStore extends ShipmentReadStore {
  constructor(private readonly database: PgDatabase) {
    super();
  }

  async search(
    criteria: ShipmentSearchCriteria,
    options: ShipmentSearchOptions,
  ): Promise<PageResult<ShipmentListItem>> {
    const rows = await this.database.exec(
      searchShipmentsPage,
      ShipmentSearchMapper.toPageParams(criteria, options),
    );
    return createPageResult(
      options,
      ShipmentSearchMapper.toListItems(rows),
      rows[0]?.totalItems ?? 0,
    );
  }
}

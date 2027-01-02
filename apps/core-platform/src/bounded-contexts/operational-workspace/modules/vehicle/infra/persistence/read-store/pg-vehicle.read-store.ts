import { Injectable } from "@nestjs/common";
import {
  createPageResult,
  type PagePagination,
  type PageResult,
} from "@logistics-decision-intelligence/querying";

import { PgDatabase } from "../../../../../../../shared/infra/persistence/pg-database.js";
import {
  VehicleReadStore,
  type VehicleListItem,
  type VehicleSearchCriteria,
} from "../../../app/ports/vehicle-read-store.js";
import { VehicleSearchMapper } from "./mappers/vehicle-search.mapper.js";
import { searchVehiclesPage } from "./queries/vehicle.search.queries.js";

@Injectable()
export class PgVehicleReadStore extends VehicleReadStore {
  constructor(private readonly database: PgDatabase) {
    super();
  }

  async search(
    criteria: VehicleSearchCriteria,
    pagination: PagePagination,
  ): Promise<PageResult<VehicleListItem>> {
    const rows = await this.database.exec(
      searchVehiclesPage,
      VehicleSearchMapper.toPageParams(criteria, pagination),
    );
    return createPageResult(
      pagination,
      VehicleSearchMapper.toListItems(rows),
      rows[0]?.totalItems ?? 0,
    );
  }
}

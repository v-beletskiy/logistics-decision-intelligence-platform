import { Injectable } from "@nestjs/common";
import {
  composePagination,
  type PageResult,
} from "@logistics-decision-intelligence/querying";

import { Authorized } from "../../../../../../../shared/modules/access-control/app/authorization/authorized.decorator.js";
import type { UseCaseRequest } from "../../../../../../../shared/modules/access-control/app/execution/use-case-context.js";
import { Permission } from "../../../../../../../shared/modules/access-control/app/permissions/permission.enum.js";
import {
  VehicleReadStore,
  type VehicleListItem,
} from "../../ports/vehicle-read-store.js";
import type { SearchVehiclesQuery } from "./search-vehicles.query.js";

@Injectable()
export class SearchVehiclesHandler {
  constructor(private readonly readStore: VehicleReadStore) {}

  @Authorized(Permission.VehicleRead)
  async exec({
    context: { tenantId },
    input: query,
  }: UseCaseRequest<SearchVehiclesQuery>): Promise<PageResult<VehicleListItem>> {
    const { status, page, pageSize } = query.input;
    return this.readStore.search(
      { tenantId, status },
      composePagination({ mode: "page", page, pageSize }),
    );
  }
}

import { Injectable } from "@nestjs/common";
import {
  composePagination,
  type PageResult,
} from "@logistics-decision-intelligence/querying";

import { Authorized } from "../../../../../../../shared/modules/access-control/app/authorization/authorized.decorator.js";
import type { UseCaseRequest } from "../../../../../../../shared/modules/access-control/app/execution/use-case-context.js";
import { Permission } from "../../../../../../../shared/modules/access-control/app/permissions/permission.enum.js";
import {
  ShipmentReadStore,
  type ShipmentListItem,
} from "../../ports/shipment-read-store.js";
import type { SearchShipmentsQuery } from "./search-shipments.query.js";

@Injectable()
export class SearchShipmentsHandler {
  constructor(private readonly readStore: ShipmentReadStore) {}

  @Authorized(Permission.ShipmentRead)
  async exec({
    context: { tenantId },
    input: query,
  }: UseCaseRequest<SearchShipmentsQuery>): Promise<
    PageResult<ShipmentListItem>
  > {
    const { stage, page, pageSize, direction = "asc" } = query.input;
    return this.readStore.search(
      { tenantId, stage },
      {
        ...composePagination({ mode: "page", page, pageSize }),
        direction,
      },
    );
  }
}

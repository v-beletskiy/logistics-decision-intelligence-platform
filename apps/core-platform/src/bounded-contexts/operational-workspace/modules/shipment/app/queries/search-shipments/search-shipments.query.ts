import type { SortDirection } from "@logistics-decision-intelligence/querying";

import type { ShipmentStage } from "../../ports/shipment-read-store.js";

export interface SearchShipmentsQueryInput {
  readonly page?: number;
  readonly pageSize?: number;
  readonly stage?: ShipmentStage;
  readonly direction?: SortDirection;
}

export class SearchShipmentsQuery {
  constructor(readonly input: SearchShipmentsQueryInput) {}
}

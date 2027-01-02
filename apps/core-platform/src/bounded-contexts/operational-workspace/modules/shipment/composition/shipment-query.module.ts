import { Module } from "@nestjs/common";

import { SearchShipmentsHandler } from "../app/queries/search-shipments/search-shipments.handler.js";
import { ShipmentPersistenceModule } from "../infra/persistence/shipment-persistence.module.js";

@Module({
  imports: [ShipmentPersistenceModule],
  providers: [SearchShipmentsHandler],
  exports: [SearchShipmentsHandler],
})
export class ShipmentQueryModule {}

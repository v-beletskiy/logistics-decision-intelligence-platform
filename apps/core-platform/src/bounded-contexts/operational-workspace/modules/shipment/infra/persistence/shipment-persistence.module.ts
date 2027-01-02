import { Module } from "@nestjs/common";

import { ShipmentReadStore } from "../../app/ports/shipment-read-store.js";
import { ShipmentRepository } from "../../domain/shipment.repository.js";
import { PgShipmentReadStore } from "./read-store/pg-shipment.read-store.js";
import { PgShipmentRepository } from "./repository/pg-shipment.repository.js";

@Module({
  providers: [
    {
      provide: ShipmentRepository,
      useClass: PgShipmentRepository,
    },
    {
      provide: ShipmentReadStore,
      useClass: PgShipmentReadStore,
    },
  ],
  exports: [ShipmentRepository, ShipmentReadStore],
})
export class ShipmentPersistenceModule {}

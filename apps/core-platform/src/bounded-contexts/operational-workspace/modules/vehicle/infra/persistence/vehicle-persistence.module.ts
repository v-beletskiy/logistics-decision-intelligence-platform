import { Module } from "@nestjs/common";

import { VehicleReadStore } from "../../app/ports/vehicle-read-store.js";
import { VehicleRepository } from "../../domain/vehicle.repository.js";
import { PgVehicleReadStore } from "./read-store/pg-vehicle.read-store.js";
import { PgVehicleRepository } from "./repository/pg-vehicle.repository.js";

@Module({
  providers: [
    {
      provide: VehicleRepository,
      useClass: PgVehicleRepository,
    },
    {
      provide: VehicleReadStore,
      useClass: PgVehicleReadStore,
    },
  ],
  exports: [VehicleRepository, VehicleReadStore],
})
export class VehiclePersistenceModule {}

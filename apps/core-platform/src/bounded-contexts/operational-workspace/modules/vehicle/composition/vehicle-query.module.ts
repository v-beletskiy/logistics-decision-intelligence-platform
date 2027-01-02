import { Module } from "@nestjs/common";

import { SearchVehiclesHandler } from "../app/queries/search-vehicles/search-vehicles.handler.js";
import { VehiclePersistenceModule } from "../infra/persistence/vehicle-persistence.module.js";

@Module({
  imports: [VehiclePersistenceModule],
  providers: [SearchVehiclesHandler],
  exports: [SearchVehiclesHandler],
})
export class VehicleQueryModule {}

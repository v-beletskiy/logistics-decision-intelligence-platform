import { Module } from "@nestjs/common";

import { AssignmentCommandModule } from "../../assignment/composition/assignment-command.module.js";
import { DriverCommandModule } from "../../driver/composition/driver-command.module.js";
import { RouteCommandModule } from "../../route/composition/route-command.module.js";
import { ShipmentCommandModule } from "../../shipment/composition/shipment-command.module.js";
import { VehicleCommandModule } from "../../vehicle/composition/vehicle-command.module.js";
import { SeedDemoDataHandler } from "../app/commands/seed-demo-data/seed-demo-data.handler.js";
import { DemoTenantCreatedHandler } from "../app/event-handlers/demo-tenant-created/demo-tenant-created.handler.js";

@Module({
  imports: [
    VehicleCommandModule,
    DriverCommandModule,
    ShipmentCommandModule,
    RouteCommandModule,
    AssignmentCommandModule,
  ],
  providers: [SeedDemoDataHandler, DemoTenantCreatedHandler],
})
export class DemoDataApplicationEventHandlersModule {}

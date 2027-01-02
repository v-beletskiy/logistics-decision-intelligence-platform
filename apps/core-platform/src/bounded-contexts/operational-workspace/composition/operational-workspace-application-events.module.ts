import { Module } from "@nestjs/common";

import { DemoDataApplicationEventHandlersModule } from "../modules/demo-data/composition/demo-data-application-event-handlers.module.js";
import { RouteApplicationEventHandlersModule } from "../modules/route/composition/route-application-event-handlers.module.js";

@Module({
  imports: [
    RouteApplicationEventHandlersModule,
    DemoDataApplicationEventHandlersModule,
  ],
})
export class OperationalWorkspaceApplicationEventsModule {}

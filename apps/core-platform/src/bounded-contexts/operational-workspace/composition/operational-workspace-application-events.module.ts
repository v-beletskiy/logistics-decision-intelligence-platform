import { Module } from "@nestjs/common";

import { RouteApplicationEventHandlersModule } from "../modules/route/composition/route-application-event-handlers.module.js";

@Module({
  imports: [RouteApplicationEventHandlersModule],
})
export class OperationalWorkspaceApplicationEventsModule {}

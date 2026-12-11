import { Injectable } from "@nestjs/common";

import { AggregateNotFoundException } from "../../../../../../../shared/app/app.exceptions.js";
import { CommandHandler } from "../../../../../../../shared/app/handlers/command-handler.js";
import { DomainEventBus } from "../../../../../../../shared/app/messaging/domain-event-bus.js";
import { TrxManager } from "../../../../../../../shared/app/trx/trx-manager.js";
import { RoutePlanningSnapshotQuery } from "../../../../../public-api/queries/route-planning-snapshot.query.js";
import { RouteId } from "../../../domain/route-id.js";
import { RoutePlanningPolicy } from "../../../domain/route-planning.policy.js";
import { RouteRepository } from "../../../domain/route.repository.js";
import {
  RouteStopRepository,
  type LoadedRouteStop,
} from "../../../domain/route-stop.repository.js";
import { RoutePlanningInputChangedException } from "../../route.exceptions.js";
import { ApplyRoutePlanCommand } from "./apply-route-plan.command.js";

@Injectable()
export class ApplyRoutePlanHandler extends CommandHandler {
  constructor(
    private readonly routes: RouteRepository,
    private readonly routeStops: RouteStopRepository,
    private readonly snapshots: RoutePlanningSnapshotQuery,
    private readonly planningPolicy: RoutePlanningPolicy,
    trxManager: TrxManager,
    domainEventBus: DomainEventBus,
  ) {
    super(trxManager, domainEventBus);
  }

  async exec(command: ApplyRoutePlanCommand): Promise<void> {
    await this.execUseCaseTrx(async () => {
      const { tenantId } = command;
      const routeId = RouteId.from(command.routeId);
      const route = await this.routes.findByIdForUpdate(tenantId, routeId);
      if (!route) throw new AggregateNotFoundException("Route");

      const snapshot = await this.snapshots.get(tenantId, routeId.value);
      if (snapshot?.inputVersion !== command.expectedInputVersion) {
        throw new RoutePlanningInputChangedException();
      }

      route.aggregate.recordPlanApplied();
      const loadedStops = await this.routeStops.findAllByRouteId(
        tenantId,
        routeId,
      );
      this.planningPolicy.assertCanRescheduleStops(
        loadedStops.map(({ aggregate }) => aggregate),
        command.orderedStops,
      );
      const loadedStopsById = new Map(
        loadedStops.map((stop) => [stop.aggregate.id.value, stop]),
      );
      const changed: LoadedRouteStop[] = [];
      for (const [index, proposed] of command.orderedStops.entries()) {
        if (index === 0) continue;
        // The policy verified that every proposed stop belongs to this route.
        const stop = loadedStopsById.get(proposed.routeStopId)!;
        if (
          stop.aggregate.reschedule(
            index + 1,
            proposed.plannedArrivalAt,
            proposed.plannedDepartureAt,
            proposed.serviceDurationSeconds,
          )
        ) {
          changed.push(stop);
        }
      }

      await this.routeStops.saveSchedules(tenantId, routeId, changed);
      await this.routes.save(tenantId, route);
      return {
        result: undefined,
        eventsFrom: [
          route.aggregate,
          ...changed.map(({ aggregate }) => aggregate),
        ],
      };
    });
  }
}

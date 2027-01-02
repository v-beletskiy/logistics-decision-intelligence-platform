import { pageOffset } from "@logistics-decision-intelligence/querying";

import { pageItemRows } from "../../../../../../../../shared/infra/persistence/page-item-rows.js";
import { hydratePersistenceData } from "../../../../../../../../shared/infra/persistence/persistence-hydration.js";
import type {
  RouteAssignmentItem,
  RouteDetailsItem,
  RouteListItem,
  RouteSearchCriteria,
  RouteSearchOptions,
  RouteStopItem,
  RouteSummaryItem,
} from "../../../../app/ports/route-read-store.js";
import type { IFindRouteDetailsByIdResult } from "../queries/route-details.find-by-id.queries.js";
import type { IListRoutesByIdsResult } from "../queries/route.list-by-ids.queries.js";
import type {
  ISearchRoutesPageParams,
  ISearchRoutesPageResult,
} from "../queries/route.search.queries.js";

type RouteRow = ISearchRoutesPageResult & { readonly id: string };

/** Maps PostgreSQL Route projections to application read models. */
export class RouteReadMapper {
  static toPageParams(
    { tenantId, statuses }: RouteSearchCriteria,
    options: RouteSearchOptions,
  ): ISearchRoutesPageParams {
    return {
      tenantId,
      statuses: statuses && [...statuses],
      direction: options.direction,
      offset: pageOffset(options),
      limit: options.pageSize,
    };
  }

  static toListItems(
    rows: readonly ISearchRoutesPageResult[],
  ): readonly RouteListItem[] {
    return pageItemRows(rows).map(RouteReadMapper.toListItem);
  }

  static toSummaryItems(
    rows: readonly IListRoutesByIdsResult[],
  ): readonly RouteSummaryItem[] {
    return rows.map(RouteReadMapper.toSummaryItem);
  }

  static toDetails(
    rows: readonly IFindRouteDetailsByIdResult[],
  ): RouteDetailsItem | null {
    const [route] = rows;
    if (!route) return null;

    return hydratePersistenceData("route details", () => ({
      id: route.route_id,
      reference: route.route_reference,
      status: route.route_status as RouteDetailsItem["status"],
      assignment: RouteReadMapper.toAssignment(route),
      stops: rows.map(RouteReadMapper.toStop),
    }));
  }

  private static toListItem(row: RouteRow): RouteListItem {
    return {
      ...RouteReadMapper.toSummaryItem(row),
      status: row.status as RouteListItem["status"],
      assignment: RouteReadMapper.toAssignment(row),
    };
  }

  private static toSummaryItem(row: IListRoutesByIdsResult): RouteSummaryItem {
    return hydratePersistenceData("route summary", () => ({
      id: row.id,
      reference: row.reference,
      originCity: row.origin_city,
      destinationCity: row.destination_city,
      stopCount: row.stop_count,
      startsAt: row.starts_at.toISOString(),
    }));
  }

  private static toStop(row: IFindRouteDetailsByIdResult): RouteStopItem {
    return {
      id: row.stop_id,
      sequence: row.sequence,
      operationType: row.operation_type as RouteStopItem["operationType"],
      status: row.stop_status as RouteStopItem["status"],
      shipment: { id: row.shipment_id, reference: row.shipment_reference },
      plannedArrivalAt: row.planned_arrival_at.toISOString(),
      plannedDepartureAt: row.planned_departure_at.toISOString(),
      address: {
        country: row.country,
        city: row.city,
        street: row.street,
        buildingNumber: row.building_number,
        postalCode: row.postal_code,
      },
      location: { latitude: row.latitude, longitude: row.longitude },
      timeWindow: {
        start: row.time_window_start_at.toISOString(),
        end: row.time_window_end_at.toISOString(),
      },
    };
  }

  private static toAssignment(
    row: Pick<
      ISearchRoutesPageResult,
      "vehicle_registration_number" | "driver_first_name" | "driver_last_name"
    >,
  ): RouteAssignmentItem | undefined {
    return row.vehicle_registration_number === null
      ? undefined
      : {
          vehicleRegistrationNumber: row.vehicle_registration_number,
          driverName: `${row.driver_first_name} ${row.driver_last_name}`,
        };
  }
}

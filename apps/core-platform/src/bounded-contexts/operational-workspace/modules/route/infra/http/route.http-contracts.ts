import type { PageResult } from "@logistics-decision-intelligence/querying";
import type { FromSchema } from "json-schema-to-ts";

import type {
  RouteDetailsItem,
  RouteListItem,
} from "../../app/ports/route-read-store.js";
import type {
  createRouteRequestSchema,
  recordRouteStopArrivalRequestSchema,
  recordRouteStopDepartureRequestSchema,
  routeRouteParamsSchema,
  routeStopRouteParamsSchema,
  searchRoutesRequestSchema,
} from "./schemas/index.js";

export type RouteRouteParams = FromSchema<typeof routeRouteParamsSchema>;

export type RouteStopRouteParams = FromSchema<
  typeof routeStopRouteParamsSchema
>;

export type CreateRouteRequest = FromSchema<typeof createRouteRequestSchema>;

export type RecordRouteStopArrivalRequest = FromSchema<
  typeof recordRouteStopArrivalRequestSchema
>;

export type RecordRouteStopDepartureRequest = FromSchema<
  typeof recordRouteStopDepartureRequestSchema
>;

export interface CreatedRouteResponse {
  readonly id: string;
}

export type SearchRoutesRequest = FromSchema<typeof searchRoutesRequestSchema>;

export type SearchRoutesResponse = PageResult<RouteListItem>;

export type RouteDetailsResponse = RouteDetailsItem;

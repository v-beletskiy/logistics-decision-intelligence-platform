import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";

import { formatRouteMetricChange } from "@/shared/domain/recommendation/format-route-metric/format-route-metric";
import {
  type PendingRecommendation,
  routeMetricChange,
} from "@/shared/domain/recommendation/recommendation";
import { RoutePath } from "@/shared/domain/route/components/route-path";
import { RouteStatusBadge } from "@/shared/domain/route/components/route-status-badge";
import type { RouteSummary } from "@/shared/domain/route/route";
import type { PageLink } from "@/shared/layout/back-link";
import { formatDateTime } from "@/shared/lib/format/format";
import { Badge } from "@/shared/ui/badge/badge";
import {
  CellDetail,
  rowLinkClassName,
  Table,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";

interface RouteTableProps {
  readonly routes: readonly RouteSummary[];
  readonly proposals: readonly PendingRecommendation[];
  /** The list to return to from a route. */
  readonly origin: PageLink;
  readonly now: Date;
}

export function RouteTable({ routes, proposals, origin, now }: RouteTableProps) {
  return (
    <Table caption="Routes">
      <TableHeader>
        <th scope="col" className="w-[28%]">
          Route
        </th>
        <th scope="col" className="w-[14%]">
          Status
        </th>
        <th scope="col" className="w-[18%]">
          Departure
        </th>
        <th scope="col" className="w-[20%]">
          Vehicle and driver
        </th>
        <th scope="col">Proposal</th>
        <th className="w-10">
          <span className="sr-only">Open</span>
        </th>
      </TableHeader>
      <tbody>
        {routes.map((route) => (
          <RouteRow
            key={route.id}
            route={route}
            proposal={proposals.find((item) => item.route.id === route.id)}
            origin={origin}
            now={now}
          />
        ))}
      </tbody>
    </Table>
  );
}

interface RouteRowProps {
  readonly route: RouteSummary;
  readonly proposal?: PendingRecommendation;
  /** The list to return to from the route. */
  readonly origin: PageLink;
  readonly now: Date;
}

function RouteRow({ route, proposal, origin, now }: RouteRowProps) {
  const { assignment } = route;
  return (
    <TableRow>
      <td>
        <Link
          to="/routes/$routeId"
          params={{ routeId: route.id }}
          state={{ origin }}
          className={rowLinkClassName}
        >
          <RoutePath from={route.originCity} to={route.destinationCity} />
        </Link>
        <CellDetail>
          {route.reference} · {route.stopCount} stops
        </CellDetail>
      </td>
      <td>
        <RouteStatusBadge status={route.status} />
      </td>
      <td>{formatDateTime(new Date(route.startsAt), now)}</td>
      <td>
        {assignment ? (
          <>
            <p>{assignment.driverName}</p>
            <CellDetail>{assignment.vehicleRegistrationNumber}</CellDetail>
          </>
        ) : (
          <CellDetail>Not assigned</CellDetail>
        )}
      </td>
      <td>
        {proposal && (
          <Badge variant="success">
            {formatRouteMetricChange(
              "TOTAL_DISTANCE",
              routeMetricChange(proposal, "TOTAL_DISTANCE"),
            )}
          </Badge>
        )}
      </td>
      <td>
        <ChevronRight
          aria-hidden
          className="ml-auto size-4 text-muted-foreground"
        />
      </td>
    </TableRow>
  );
}

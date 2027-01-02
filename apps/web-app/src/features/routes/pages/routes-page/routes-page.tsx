import { useQuery } from "@tanstack/react-query";
import { Waypoints } from "lucide-react";
import { useState } from "react";

import { pendingRecommendationsQuery } from "@/shared/domain/recommendation/recommendation-queries";
import { CreateRouteLink } from "@/shared/domain/route/components/create-route-link";
import type { RouteSummary } from "@/shared/domain/route/route";
import { routesQuery } from "@/shared/domain/route/route-queries";
import type { PageLink } from "@/shared/layout/back-link";
import { Page } from "@/shared/layout/page";
import { PageHeader } from "@/shared/layout/page-header";
import { FilterTabs } from "@/shared/ui/filter-tabs/filter-tabs";
import { LoadFailed } from "@/shared/ui/load-failed";
import { Pagination } from "@/shared/ui/pagination/pagination";
import { Skeleton } from "@/shared/ui/skeleton";
import { StateMessage } from "@/shared/ui/state-message/state-message";
import { TableCard } from "@/shared/ui/table";

import { RouteTable } from "../../components/route-table";
import {
  routeSearch,
  type RouteView,
  routeViews,
} from "../../domain/route-views";

const viewLabels: Record<RouteView, string> = {
  active: "Active",
  completed: "Completed",
  cancelled: "Cancelled",
  all: "All",
};

interface RoutesPageProps {
  readonly view: RouteView;
  readonly page: number;
  readonly onViewChange: (view: RouteView) => void;
  readonly onPageChange: (page: number) => void;
}

export function RoutesPage({
  view,
  page,
  onViewChange,
  onPageChange,
}: RoutesPageProps) {
  const { data, dataUpdatedAt, error, isFetching, isPlaceholderData, refetch } =
    useQuery(routesQuery(routeSearch(view, page)));
  // Rows of the previous page have no update time of their own.
  const [openedAt] = useState(() => Date.now());
  const now = new Date(dataUpdatedAt || openedAt);
  const origin: PageLink = {
    label: "Routes",
    to: "/routes",
    search: { view, page: page > 1 ? page : undefined },
  };

  return (
    <Page>
      <PageHeader
        title="Routes"
        description="Every planned trip, with its vehicle and driver."
        actions={<CreateRouteLink origin={origin} />}
      />
      <FilterTabs
        label="Show routes"
        options={routeViews.map((value) => ({
          value,
          label: viewLabels[value],
          count:
            value === view && !isPlaceholderData ? data?.totalItems : undefined,
        }))}
        value={view}
        onChange={onViewChange}
      />
      {data && (
        <div
          aria-busy={isPlaceholderData}
          className="space-y-4 aria-busy:opacity-60"
        >
          <TableCard>
            {data.items.length === 0 ? (
              <StateMessage
                icon={<Waypoints className="size-5" />}
                title="No routes here"
                description="Create a route from waiting shipments, or choose another view."
              />
            ) : (
              <RoutesWithProposals routes={data.items} origin={origin} now={now} />
            )}
          </TableCard>
          <Pagination
            label="Pages of routes"
            page={page}
            totalPages={data.totalPages}
            onChange={onPageChange}
          />
        </div>
      )}
      {!data && error && (
        <LoadFailed
          title="Routes could not be loaded"
          error={error}
          isRetrying={isFetching}
          onRetry={() => void refetch()}
        />
      )}
      {!data && !error && (
        <div role="status">
          <span className="sr-only">Loading routes</span>
          <Skeleton className="h-96 rounded-xl" />
        </div>
      )}
    </Page>
  );
}

interface RoutesWithProposalsProps {
  readonly routes: readonly RouteSummary[];
  readonly origin: PageLink;
  readonly now: Date;
}

function RoutesWithProposals(props: RoutesWithProposalsProps) {
  // Only a planned route can have an open proposal.
  const routeIds = props.routes
    .filter(({ status }) => status === "PLANNED")
    .map(({ id }) => id);
  // The table is still useful when only the proposals fail to load.
  const { data: proposals } = useQuery({
    ...pendingRecommendationsQuery({ routeIds }),
    enabled: routeIds.length > 0,
  });
  return <RouteTable {...props} proposals={proposals?.items ?? []} />;
}

import { useQuery } from "@tanstack/react-query";
import { Waypoints } from "lucide-react";

import { pendingRecommendationsQuery } from "@/shared/domain/recommendation/recommendation-queries";
import { CreateRouteLink } from "@/shared/domain/route/components/create-route-link";
import { routesQuery } from "@/shared/domain/route/route-queries";
import { Page } from "@/shared/layout/page";
import { PageHeader } from "@/shared/layout/page-header";
import { FilterTabs } from "@/shared/ui/filter-tabs/filter-tabs";
import { LoadFailed } from "@/shared/ui/load-failed";
import { Skeleton } from "@/shared/ui/skeleton";
import { StateMessage } from "@/shared/ui/state-message/state-message";
import { TableCard } from "@/shared/ui/table";

import { RouteTable } from "../../components/route-table";
import {
  routesInView,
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
  readonly onViewChange: (view: RouteView) => void;
}

export function RoutesPage(props: RoutesPageProps) {
  return (
    <Page>
      <PageHeader
        title="Routes"
        description="Every planned trip, with its vehicle and driver."
        actions={
          <CreateRouteLink
            origin={{
              label: "Routes",
              to: "/routes",
              search: { view: props.view },
            }}
          />
        }
      />
      <RoutesContent {...props} />
    </Page>
  );
}

function RoutesContent({ view, onViewChange }: RoutesPageProps) {
  const { data, dataUpdatedAt, error, isFetching, refetch } =
    useQuery(routesQuery());
  // The table is still useful when only the proposals fail to load.
  const { data: proposals = [] } = useQuery(pendingRecommendationsQuery());

  if (!data) {
    if (!error) {
      return (
        <div role="status">
          <span className="sr-only">Loading routes</span>
          <Skeleton className="h-96 rounded-xl" />
        </div>
      );
    }
    return (
      <LoadFailed
        title="Routes could not be loaded"
        error={error}
        isRetrying={isFetching}
        onRetry={() => void refetch()}
      />
    );
  }

  const routes = routesInView(data, view);
  const now = new Date(dataUpdatedAt);
  return (
    <>
      <FilterTabs
        label="Show routes"
        options={routeViews.map((value) => ({
          value,
          label: viewLabels[value],
          count: routesInView(data, value).length,
        }))}
        value={view}
        onChange={onViewChange}
      />
      <TableCard>
        {routes.length === 0 ? (
          <StateMessage
            icon={<Waypoints className="size-5" />}
            title="No routes here"
            description="Create a route from waiting shipments, or choose another view."
          />
        ) : (
          <RouteTable
            routes={routes}
            proposals={proposals}
            view={view}
            now={now}
          />
        )}
      </TableCard>
    </>
  );
}

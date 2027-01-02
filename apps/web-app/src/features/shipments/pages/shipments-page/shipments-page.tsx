import { useQuery } from "@tanstack/react-query";
import { Package } from "lucide-react";
import { useState } from "react";

import { CreateRouteLink } from "@/shared/domain/route/components/create-route-link";
import { shipmentsQuery } from "@/shared/domain/shipment/shipment-queries";
import type { PageLink } from "@/shared/layout/back-link";
import { Page } from "@/shared/layout/page";
import { PageHeader } from "@/shared/layout/page-header";
import { FilterTabs } from "@/shared/ui/filter-tabs/filter-tabs";
import { LoadFailed } from "@/shared/ui/load-failed";
import { Pagination } from "@/shared/ui/pagination/pagination";
import { Skeleton } from "@/shared/ui/skeleton";
import { StateMessage } from "@/shared/ui/state-message/state-message";
import { TableCard } from "@/shared/ui/table";

import { ShipmentTable } from "../../components/shipment-table";
import {
  shipmentSearch,
  type ShipmentView,
  shipmentViews,
} from "../../domain/shipment-views";

const viewLabels: Record<ShipmentView, string> = {
  waiting: "Waiting for a route",
  "on-route": "On a route",
  closed: "Closed",
  all: "All",
};

interface ShipmentsPageProps {
  readonly view: ShipmentView;
  readonly page: number;
  readonly onViewChange: (view: ShipmentView) => void;
  readonly onPageChange: (page: number) => void;
}

export function ShipmentsPage({
  view,
  page,
  onViewChange,
  onPageChange,
}: ShipmentsPageProps) {
  const { data, dataUpdatedAt, error, isFetching, isPlaceholderData, refetch } =
    useQuery(shipmentsQuery(shipmentSearch(view, page)));
  // Rows of the previous page have no update time of their own.
  const [openedAt] = useState(() => Date.now());
  const now = new Date(dataUpdatedAt || openedAt);
  const origin: PageLink = {
    label: "Shipments",
    to: "/shipments",
    search: { view, page: page > 1 ? page : undefined },
  };

  return (
    <Page>
      <PageHeader
        title="Shipments"
        description="Goods to pick up and deliver. Put them on a route to plan them."
        actions={<CreateRouteLink origin={origin} />}
      />
      <FilterTabs
        label="Show shipments"
        options={shipmentViews.map((value) => ({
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
                icon={<Package className="size-5" />}
                title="No shipments here"
                description="Choose another view to see the rest."
              />
            ) : (
              <ShipmentTable shipments={data.items} origin={origin} now={now} />
            )}
          </TableCard>
          <Pagination
            label="Pages of shipments"
            page={page}
            totalPages={data.totalPages}
            onChange={onPageChange}
          />
        </div>
      )}
      {!data && error && (
        <LoadFailed
          title="Shipments could not be loaded"
          error={error}
          isRetrying={isFetching}
          onRetry={() => void refetch()}
        />
      )}
      {!data && !error && (
        <div role="status">
          <span className="sr-only">Loading shipments</span>
          <Skeleton className="h-96 rounded-xl" />
        </div>
      )}
    </Page>
  );
}

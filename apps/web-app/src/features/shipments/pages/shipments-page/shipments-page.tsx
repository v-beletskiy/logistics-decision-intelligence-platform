import { useQuery } from "@tanstack/react-query";
import { Package } from "lucide-react";

import { CreateRouteLink } from "@/shared/domain/route/components/create-route-link";
import { shipmentsQuery } from "@/shared/domain/shipment/shipment-queries";
import { Page } from "@/shared/layout/page";
import { PageHeader } from "@/shared/layout/page-header";
import { FilterTabs } from "@/shared/ui/filter-tabs/filter-tabs";
import { LoadFailed } from "@/shared/ui/load-failed";
import { Skeleton } from "@/shared/ui/skeleton";
import { StateMessage } from "@/shared/ui/state-message/state-message";
import { TableCard } from "@/shared/ui/table";

import { ShipmentTable } from "../../components/shipment-table";
import {
  shipmentsInView,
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
  readonly onViewChange: (view: ShipmentView) => void;
}

export function ShipmentsPage(props: ShipmentsPageProps) {
  return (
    <Page>
      <PageHeader
        title="Shipments"
        description="Goods to pick up and deliver. Put them on a route to plan them."
        actions={
          <CreateRouteLink
            origin={{
              label: "Shipments",
              to: "/shipments",
              search: { view: props.view },
            }}
          />
        }
      />
      <ShipmentsContent {...props} />
    </Page>
  );
}

function ShipmentsContent({ view, onViewChange }: ShipmentsPageProps) {
  const { data, dataUpdatedAt, error, isFetching, refetch } =
    useQuery(shipmentsQuery());

  if (!data) {
    if (!error) {
      return (
        <div role="status">
          <span className="sr-only">Loading shipments</span>
          <Skeleton className="h-96 rounded-xl" />
        </div>
      );
    }
    return (
      <LoadFailed
        title="Shipments could not be loaded"
        error={error}
        isRetrying={isFetching}
        onRetry={() => void refetch()}
      />
    );
  }

  const shipments = shipmentsInView(data, view);
  const now = new Date(dataUpdatedAt);
  return (
    <>
      <FilterTabs
        label="Show shipments"
        options={shipmentViews.map((value) => ({
          value,
          label: viewLabels[value],
          count: shipmentsInView(data, value).length,
        }))}
        value={view}
        onChange={onViewChange}
      />
      <TableCard>
        {shipments.length === 0 ? (
          <StateMessage
            icon={<Package className="size-5" />}
            title="No shipments here"
            description="Choose another view to see the rest."
          />
        ) : (
          <ShipmentTable shipments={shipments} view={view} now={now} />
        )}
      </TableCard>
    </>
  );
}

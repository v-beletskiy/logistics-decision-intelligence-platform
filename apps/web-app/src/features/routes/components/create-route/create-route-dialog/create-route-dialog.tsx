import { useInfiniteQuery, useQuery } from "@tanstack/react-query";

import { driversQuery } from "@/shared/domain/driver/driver-queries";
import { waitingShipmentsQuery } from "@/shared/domain/shipment/shipment-queries";
import { vehiclesQuery } from "@/shared/domain/vehicle/vehicle-queries";
import { Dialog, DialogBody } from "@/shared/ui/dialog";
import { LoadFailed } from "@/shared/ui/load-failed";
import { Skeleton } from "@/shared/ui/skeleton";

import { CreateRouteForm } from "./create-route-form";

interface CreateRouteDialogProps {
  readonly onClose: () => void;
}

export function CreateRouteDialog({ onClose }: CreateRouteDialogProps) {
  const shipments = useInfiniteQuery(waitingShipmentsQuery());
  const vehicles = useQuery(vehiclesQuery({ status: "AVAILABLE" }));
  const drivers = useQuery(driversQuery({ status: "AVAILABLE" }));
  const failed = [shipments, vehicles, drivers].find(({ data, error }) =>
    Boolean(error && !data),
  );

  return (
    <Dialog
      title="Create route"
      description="Choose shipments, order the stops, and assign a vehicle and driver."
      onClose={onClose}
    >
      {shipments.data && vehicles.data && drivers.data && (
        <CreateRouteForm
          shipments={shipments.data.pages.flatMap(({ items }) => items)}
          moreShipments={{
            isAvailable: shipments.hasNextPage,
            isLoading: shipments.isFetchingNextPage,
            hasFailed: shipments.isFetchNextPageError,
            load: () => void shipments.fetchNextPage(),
          }}
          vehicles={vehicles.data}
          drivers={drivers.data}
          now={new Date(shipments.dataUpdatedAt)}
          onCancel={onClose}
        />
      )}
      {failed?.error && (
        <DialogBody>
          <LoadFailed
            title="The form could not be loaded"
            error={failed.error}
            isRetrying={failed.isFetching}
            onRetry={() => void failed.refetch()}
          />
        </DialogBody>
      )}
      {!failed &&
        [shipments, vehicles, drivers].some(({ isPending }) => isPending) && (
          <DialogBody role="status">
            <span className="sr-only">Loading form</span>
            <Skeleton className="h-full rounded-lg" />
          </DialogBody>
        )}
    </Dialog>
  );
}

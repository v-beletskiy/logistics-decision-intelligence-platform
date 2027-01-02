import { zodResolver } from "@hookform/resolvers/zod";
import { useBlocker, useNavigate } from "@tanstack/react-router";
import { Package } from "lucide-react";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import type { Driver } from "@/shared/domain/driver/driver";
import type { Shipment } from "@/shared/domain/shipment/shipment";
import type { Vehicle } from "@/shared/domain/vehicle/vehicle";
import { DialogBody } from "@/shared/ui/dialog";
import { StateMessage } from "@/shared/ui/state-message/state-message";

import { useCreateRoute } from "../../../api/use-create-route";
import {
  locateStops,
  planSchedule,
} from "../../../domain/plan-schedule/plan-schedule";
import {
  addShipment,
  moveStop,
  removeShipment,
  type StopDraft,
} from "../../../domain/stop-order/stop-order";
import {
  fitsVehicle,
  totalLoad,
} from "../../../domain/vehicle-fit/vehicle-fit";
import { type MoreShipments, ShipmentPicker } from "../shipment-picker";
import { StopOrderEditor } from "../stop-order-editor";
import { CreateRouteFooter, DiscardPrompt } from "./create-route-footer";
import {
  createDefaultValues,
  type CreateRouteForm as FormValues,
  createRouteSchema,
  startOfRoute,
} from "./create-route-schema";
import { RouteDetailsFields } from "./route-details-fields";

interface CreateRouteFormProps {
  /** Shipments that wait for a route, as far as they are loaded. */
  readonly shipments: readonly Shipment[];
  readonly moreShipments: MoreShipments;
  readonly vehicles: readonly Vehicle[];
  readonly drivers: readonly Driver[];
  readonly now: Date;
  readonly onCancel: () => void;
}

export function CreateRouteForm({
  shipments,
  moreShipments,
  vehicles,
  drivers,
  now,
  onCancel,
}: CreateRouteFormProps) {
  const navigate = useNavigate();
  const [defaultValues] = useState(createDefaultValues);
  const form = useForm<FormValues>({
    resolver: zodResolver(createRouteSchema),
    defaultValues,
  });
  const { control, handleSubmit, setValue, setError, formState } = form;
  const { errors, isDirty, isSubmitted } = formState;
  const [stops, startDate, startTime, serviceMinutes] = useWatch({
    control,
    name: ["stops", "startDate", "startTime", "serviceMinutes"],
  });
  // Kept apart from `shipments`, which drops a shipment once its route exists.
  const [chosenShipments, setChosenShipments] = useState<readonly Shipment[]>(
    [],
  );
  const createRoute = useCreateRoute();
  // The stops are saved once the route exists, so only the crew can change.
  const isRouteCreated = createRoute.createdRouteId !== undefined;
  const hasUnsavedWork = isDirty && !isRouteCreated;
  // Closing the dialog is a navigation, so this covers every way to leave it.
  const leaving = useBlocker({
    shouldBlockFn: () => hasUnsavedWork,
    enableBeforeUnload: hasUnsavedWork,
    withResolver: true,
  });

  const selectedIds = new Set(stops.map(({ shipmentId }) => shipmentId));
  const load = totalLoad(chosenShipments);
  const listedShipments = uniqueShipments([...shipments, ...chosenShipments]);
  const scheduledStops = Number.isInteger(serviceMinutes)
    ? scheduleStops({ stops, startDate, startTime, serviceMinutes })
    : locateStops(stops, chosenShipments);

  function scheduleStops(values: Omit<FormValues, "vehicleId" | "driverId">) {
    return planSchedule(
      locateStops(values.stops, chosenShipments),
      startOfRoute(values),
      values.serviceMinutes,
    );
  }

  function changeStops(next: StopDraft[]) {
    setValue("stops", next, { shouldValidate: isSubmitted, shouldDirty: true });
  }

  function toggleShipment(shipment: Shipment) {
    if (selectedIds.has(shipment.id)) {
      setChosenShipments(chosenShipments.filter(({ id }) => id !== shipment.id));
      changeStops(removeShipment(stops, shipment.id));
    } else {
      setChosenShipments([...chosenShipments, shipment]);
      changeStops(addShipment(stops, shipment.id));
    }
  }

  function submit(values: FormValues) {
    const chosenVehicle = vehicles.find(({ id }) => id === values.vehicleId);
    if (chosenVehicle && !fitsVehicle(load, chosenVehicle)) {
      setError(
        "vehicleId",
        { message: "The load is too big for this vehicle." },
        { shouldFocus: true },
      );
      return;
    }
    createRoute.mutate(
      {
        vehicleId: values.vehicleId,
        driverId: values.driverId,
        stops: scheduleStops(values).map(
          ({
            shipmentId,
            operationType,
            plannedArrivalAt,
            plannedDepartureAt,
          }) => ({
            shipmentId,
            operationType,
            plannedArrivalAt,
            plannedDepartureAt,
          }),
        ),
      },
      {
        onSuccess: (routeId) =>
          navigate({
            to: "/routes/$routeId",
            params: { routeId },
            // Back leads to the list, not to this form.
            replace: true,
            // Keeps the origin of the link that opened the dialog.
            state: true,
          }),
      },
    );
  }

  if (listedShipments.length === 0) {
    return (
      <DialogBody>
        <StateMessage
          icon={<Package className="size-5" />}
          title="No shipments are waiting"
          description="Every shipment is already on a route."
        />
      </DialogBody>
    );
  }

  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(submit)(event)}
      className="flex min-h-0 flex-1 flex-col"
    >
      <DialogBody className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-8">
          <section>
            <fieldset
              disabled={isRouteCreated}
              className="min-w-0 disabled:opacity-60"
            >
              <legend className="mb-3 text-base font-medium">Shipments</legend>
              <ShipmentPicker
                shipments={listedShipments}
                more={moreShipments}
                selectedIds={selectedIds}
                now={now}
                onToggle={toggleShipment}
              />
            </fieldset>
            {errors.stops && (
              <p role="alert" className="mt-3 text-xs text-destructive">
                {errors.stops.message}
              </p>
            )}
          </section>
          {stops.length > 0 && (
            <section>
              <fieldset
                disabled={isRouteCreated}
                className="min-w-0 disabled:opacity-60"
              >
                <legend className="text-base font-medium">Stop order</legend>
                <p className="mb-3 text-muted-foreground">
                  Times are estimates. Once the route exists, the optimizer
                  looks for a better order.
                </p>
                <StopOrderEditor
                  stops={scheduledStops}
                  now={now}
                  onMove={(index, offset) =>
                    changeStops(moveStop(stops, index, offset))
                  }
                />
              </fieldset>
            </section>
          )}
        </div>

        <RouteDetailsFields
          form={form}
          vehicles={vehicles}
          drivers={drivers}
          load={load}
          now={now}
          isRouteCreated={isRouteCreated}
        />
      </DialogBody>

      {leaving.status === "blocked" ? (
        <DiscardPrompt
          onKeepEditing={leaving.reset}
          onDiscard={leaving.proceed}
        />
      ) : (
        <CreateRouteFooter
          shipmentCount={selectedIds.size}
          stopCount={stops.length}
          load={load}
          isPending={createRoute.isPending}
          error={createRoute.error}
          createdRouteId={createRoute.createdRouteId}
          onCancel={onCancel}
        />
      )}
    </form>
  );
}

/** A shipment can come twice when the list changes between two pages. */
function uniqueShipments(shipments: readonly Shipment[]): readonly Shipment[] {
  return [
    ...new Map(shipments.map((shipment) => [shipment.id, shipment])).values(),
  ];
}

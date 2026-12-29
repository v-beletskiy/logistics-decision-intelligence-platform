import { Controller, type UseFormReturn, useWatch } from "react-hook-form";

import type { Driver } from "@/shared/domain/driver/driver";
import type { Vehicle } from "@/shared/domain/vehicle/vehicle";
import { formatVolume, formatWeight } from "@/shared/lib/format/format";
import { DatePicker } from "@/shared/ui/date-picker/date-picker";
import { Field, Input } from "@/shared/ui/field/field";
import { Select, type SelectOption } from "@/shared/ui/select/select";

import {
  excessLoad,
  fitsVehicle,
  type Load,
} from "../../../domain/vehicle-fit/vehicle-fit";
import { LoadBar } from "../load-bar";
import type { CreateRouteForm as FormValues } from "./create-route-schema";

/** Every quarter of an hour in a day. */
const startTimes: readonly SelectOption[] = Array.from(
  { length: 24 * 4 },
  (_, index) => {
    const hours = String(Math.floor(index / 4)).padStart(2, "0");
    const time = `${hours}:${String((index % 4) * 15).padStart(2, "0")}`;
    return { value: time, label: time };
  },
);

interface RouteDetailsFieldsProps {
  readonly form: UseFormReturn<FormValues>;
  readonly vehicles: readonly Vehicle[];
  readonly drivers: readonly Driver[];
  /** What the chosen vehicle has to carry. */
  readonly load: Load;
  readonly now: Date;
  /** The schedule is saved once the route exists, so only the crew can change. */
  readonly isRouteCreated: boolean;
}

export function RouteDetailsFields({
  form: { control, register, formState },
  vehicles,
  drivers,
  load,
  now,
  isRouteCreated,
}: RouteDetailsFieldsProps) {
  const { errors } = formState;
  const vehicleId = useWatch({ control, name: "vehicleId" });
  const chosenVehicle = vehicles.find(({ id }) => id === vehicleId);

  return (
    <section className="space-y-5 lg:sticky lg:top-0">
      <h3 className="text-base font-medium">Route details</h3>
      <fieldset disabled={isRouteCreated} className="min-w-0 space-y-5">
        <legend className="sr-only">Schedule</legend>
        <div className="grid grid-cols-[3fr_2fr] gap-x-3 gap-y-5">
          <Field label="Start date">
            {(props) => (
              <Controller
                control={control}
                name="startDate"
                render={({ field }) => (
                  <DatePicker {...props} {...field} earliest={now} />
                )}
              />
            )}
          </Field>
          <Field label="Start time" error={errors.startTime?.message}>
            {(props) => (
              <Controller
                control={control}
                name="startTime"
                render={({ field }) => (
                  <Select {...props} {...field} options={startTimes} />
                )}
              />
            )}
          </Field>
        </div>
        <Field
          label="Minutes at each stop"
          error={errors.serviceMinutes?.message}
        >
          {(props) => (
            <Input
              type="number"
              min={0}
              max={240}
              suffix="min"
              {...props}
              {...register("serviceMinutes", { valueAsNumber: true })}
            />
          )}
        </Field>
      </fieldset>
      <div className="space-y-3">
        <Field label="Vehicle" error={errors.vehicleId?.message}>
          {(props) => (
            <Controller
              control={control}
              name="vehicleId"
              render={({ field }) => (
                <Select
                  {...props}
                  {...field}
                  placeholder="Choose a vehicle"
                  options={vehicles.map((vehicle) =>
                    vehicleOption(vehicle, load),
                  )}
                />
              )}
            />
          )}
        </Field>
        {chosenVehicle && <LoadBar load={load} vehicle={chosenVehicle} />}
      </div>
      <Field label="Driver" error={errors.driverId?.message}>
        {(props) => (
          <Controller
            control={control}
            name="driverId"
            render={({ field }) => (
              <Select
                {...props}
                {...field}
                placeholder="Choose a driver"
                options={drivers.map(({ id, firstName, lastName }) => ({
                  value: id,
                  label: `${firstName} ${lastName}`,
                }))}
              />
            )}
          />
        )}
      </Field>
    </section>
  );
}

function vehicleOption(vehicle: Vehicle, load: Load): SelectOption {
  const { id, name, registrationNumber, maxWeightKg, maxVolumeM3 } = vehicle;
  const excess = excessLoad(load, vehicle);
  const details = [formatWeight(maxWeightKg), formatVolume(maxVolumeM3)];
  if (excess.weightKg > 0) {
    details.push(`${formatWeight(excess.weightKg)} over`);
  }
  if (excess.volumeM3 > 0) {
    details.push(`${formatVolume(excess.volumeM3)} over`);
  }
  return {
    value: id,
    label: `${name ?? "Vehicle"} · ${registrationNumber}`,
    detail: details.join(" · "),
    isDisabled: !fitsVehicle(load, vehicle),
  };
}

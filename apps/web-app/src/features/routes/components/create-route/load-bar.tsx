import type { Vehicle } from "@/shared/domain/vehicle/vehicle";
import {
  formatNumber,
  formatVolume,
  formatWeight,
} from "@/shared/lib/format/format";

import type { Load } from "../../domain/vehicle-fit/vehicle-fit";

interface LoadBarProps {
  readonly load: Load;
  readonly vehicle: Vehicle;
}

/** Shows how full the vehicle is by weight and by volume. */
export function LoadBar({ load, vehicle }: LoadBarProps) {
  return (
    <dl className="grid grid-cols-2 gap-4 text-xs">
      <Capacity
        label="Weight"
        used={load.weightKg}
        capacity={vehicle.maxWeightKg}
        format={formatWeight}
      />
      <Capacity
        label="Volume"
        used={load.volumeM3}
        capacity={vehicle.maxVolumeM3}
        format={formatVolume}
      />
    </dl>
  );
}

interface CapacityProps {
  readonly label: string;
  readonly used: number;
  readonly capacity: number;
  readonly format: (value: number) => string;
}

function Capacity({ label, used, capacity, format }: CapacityProps) {
  const isOver = used > capacity;
  const percentage = capacity > 0 ? Math.min(100, (used / capacity) * 100) : 0;
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="tabular-nums">
        <span className={isOver ? "text-destructive" : undefined}>
          {formatNumber(used)} of {format(capacity)}
        </span>
        <span
          aria-hidden
          className="mt-1.5 block h-1 overflow-hidden rounded-full bg-border"
        >
          <span
            className={`block h-full rounded-full motion-safe:transition-[width] ${isOver ? "bg-destructive" : "bg-primary"}`}
            style={{ width: `${percentage}%` }}
          />
        </span>
      </dd>
    </div>
  );
}

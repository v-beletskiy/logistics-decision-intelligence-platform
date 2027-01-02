import { RoutePath } from "@/shared/domain/route/components/route-path";
import type { Shipment } from "@/shared/domain/shipment/shipment";
import {
  formatDateTimeRange,
  formatVolume,
  formatWeight,
} from "@/shared/lib/format/format";
import { Button } from "@/shared/ui/button/button";
import { Checkbox } from "@/shared/ui/checkbox";

/** The shipments that are not loaded yet. */
export interface MoreShipments {
  readonly isAvailable: boolean;
  readonly isLoading: boolean;
  readonly hasFailed: boolean;
  readonly load: () => void;
}

interface ShipmentPickerProps {
  readonly shipments: readonly Shipment[];
  readonly more: MoreShipments;
  readonly selectedIds: ReadonlySet<string>;
  readonly now: Date;
  readonly onToggle: (shipment: Shipment) => void;
}

export function ShipmentPicker({
  shipments,
  more,
  selectedIds,
  now,
  onToggle,
}: ShipmentPickerProps) {
  return (
    <>
      {/* The rows are wider than the heading, so their content lines up with it. */}
      <ul className="-mx-3 space-y-1">
        {shipments.map((shipment) => {
          const { id, reference, pickup, delivery, weightKg, volumeM3 } =
            shipment;
          return (
            <li key={id}>
              <label className="grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-2 rounded-md border border-transparent px-3 py-3 not-has-disabled:hover:bg-accent has-checked:border-primary/25 has-checked:bg-primary/5 not-has-disabled:has-checked:hover:bg-primary/8 xl:grid-cols-[auto_5fr_4fr_4fr_4.5rem]">
                <Checkbox
                  checked={selectedIds.has(id)}
                  onChange={() => onToggle(shipment)}
                />
                <span>
                  <span className="block font-medium">
                    <RoutePath
                      from={pickup.address.city}
                      to={delivery.address.city}
                    />
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {reference}
                  </span>
                </span>
                <span className="text-right tabular-nums xl:order-last">
                  <span className="block">{formatWeight(weightKg)}</span>
                  <span className="block text-xs text-muted-foreground">
                    {formatVolume(volumeM3)}
                  </span>
                </span>
                <TimeWindow
                  label="Pick up"
                  className="col-start-2 xl:col-start-auto"
                >
                  {formatDateTimeRange(pickup.timeWindow, now)}
                </TimeWindow>
                <TimeWindow
                  label="Deliver"
                  className="col-start-2 xl:col-start-auto"
                >
                  {formatDateTimeRange(delivery.timeWindow, now)}
                </TimeWindow>
              </label>
            </li>
          );
        })}
      </ul>
      {more.isAvailable && (
        <div className="mt-3 flex items-center gap-3">
          <Button
            variant="secondary"
            size="sm"
            disabled={more.isLoading}
            onClick={more.load}
          >
            {more.isLoading ? "Loading…" : "Load more shipments"}
          </Button>
          {more.hasFailed && (
            <p role="alert" className="text-xs text-destructive">
              More shipments could not be loaded.
            </p>
          )}
        </div>
      )}
    </>
  );
}

interface TimeWindowProps {
  readonly label: string;
  readonly className: string;
  readonly children: string;
}

function TimeWindow({ label, className, children }: TimeWindowProps) {
  return (
    <span className={`text-xs tabular-nums ${className}`}>
      <span className="mr-1.5 text-muted-foreground xl:block">{label}</span>
      {children}
    </span>
  );
}

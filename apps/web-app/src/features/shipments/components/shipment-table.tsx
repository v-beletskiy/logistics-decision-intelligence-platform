import { Link } from "@tanstack/react-router";

import { RoutePath } from "@/shared/domain/route/components/route-path";
import type { Shipment } from "@/shared/domain/shipment/shipment";
import {
  formatDateTimeRange,
  formatVolume,
  formatWeight,
} from "@/shared/lib/format/format";
import { Badge } from "@/shared/ui/badge/badge";
import { CellDetail, Table, TableHeader, TableRow } from "@/shared/ui/table";

import type { ShipmentView } from "../domain/shipment-views";

interface ShipmentTableProps {
  readonly shipments: readonly Shipment[];
  /** The view to return to from a route. */
  readonly view: ShipmentView;
  readonly now: Date;
}

export function ShipmentTable({ shipments, view, now }: ShipmentTableProps) {
  return (
    <Table caption="Shipments">
      <TableHeader>
        <th scope="col" className="w-[26%]">
          Shipment
        </th>
        <th scope="col" className="w-[23%]">
          Pickup
        </th>
        <th scope="col" className="w-[23%]">
          Delivery
        </th>
        <th scope="col" className="w-[10%]">
          Load
        </th>
        <th scope="col" className="w-[18%]">
          Route
        </th>
      </TableHeader>
      <tbody>
        {shipments.map((shipment) => (
          <ShipmentRow
            key={shipment.id}
            shipment={shipment}
            view={view}
            now={now}
          />
        ))}
      </tbody>
    </Table>
  );
}

interface ShipmentRowProps {
  readonly shipment: Shipment;
  /** The view to return to from the route. */
  readonly view: ShipmentView;
  readonly now: Date;
}

function ShipmentRow({ shipment, view, now }: ShipmentRowProps) {
  const { reference, pickup, delivery, weightKg, volumeM3 } = shipment;
  return (
    <TableRow>
      <td>
        <p className="font-medium">
          <RoutePath from={pickup.address.city} to={delivery.address.city} />
        </p>
        <CellDetail>{reference}</CellDetail>
      </td>
      <td>{formatDateTimeRange(pickup.timeWindow, now)}</td>
      <td>{formatDateTimeRange(delivery.timeWindow, now)}</td>
      <td className="tabular-nums">
        <p>{formatWeight(weightKg)}</p>
        <CellDetail>{formatVolume(volumeM3)}</CellDetail>
      </td>
      <td>
        <ShipmentRoute shipment={shipment} view={view} />
      </td>
    </TableRow>
  );
}

function ShipmentRoute({
  shipment,
  view,
}: Pick<ShipmentRowProps, "shipment" | "view">) {
  const { status, route } = shipment;
  return (
    <div className="flex items-center gap-2">
      {route ? (
        <Link
          to="/routes/$routeId"
          params={{ routeId: route.id }}
          state={{
            origin: { label: "Shipments", to: "/shipments", search: { view } },
          }}
          className="text-primary underline underline-offset-2"
        >
          {route.reference}
        </Link>
      ) : (
        status === "CREATED" && <Badge variant="warning">Waiting</Badge>
      )}
      {status === "IN_PROGRESS" && <Badge variant="success">In progress</Badge>}
      {status === "COMPLETED" && <Badge>Delivered</Badge>}
      {status === "CANCELLED" && <Badge variant="destructive">Cancelled</Badge>}
    </div>
  );
}

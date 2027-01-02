# Shipment Use Cases

| Use case | Purpose |
| --- | --- |
| `CreateShipmentCommand` | Create a transportation request with pickup and delivery endpoints. |
| `UpdateShipmentDetailsCommand` | Change mutable shipment details before execution. |
| `CancelShipmentCommand` | Cancel a shipment that will no longer execute. |
| `CompletePickupCommand` | Record completion of pickup. |
| `CompleteDeliveryCommand` | Record completion of delivery after pickup. |
| `SearchShipmentsQuery` | Return one page of Shipments with their Route, optionally by stage: waiting for a Route, on a Route, or closed. |

Routes and Shipments get a short reference per tenant, such as `RT-1001` and
`SH-1001`, when they are stored.

Each command loads or creates the Shipment, invokes Aggregate behavior, and
persists it through `ShipmentRepository` in the shared command-handler
transaction boundary.

## Shipment edits that affect route planning

An edit to pickup or delivery coordinates or the requested time window locks
each planned Route containing the Shipment in its tenant. The use case publishes
`RouteInputChangedApplicationEvent` for each affected Route in the same
transaction. Decision Intelligence queues an Optimization for the new snapshot
fingerprint. The Route revision continues to track writes to the Route itself.
Address text, weight, and dimensions are outside the current optimization inputs.

Route creation holds shared locks on its Shipment rows until the Route and its
initial Optimization request commit. Concurrent Shipment edits can then see
any newly created Routes that reference them.

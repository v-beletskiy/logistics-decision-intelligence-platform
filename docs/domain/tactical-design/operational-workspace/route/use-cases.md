# Route Use Cases

| Use case | Purpose |
| --- | --- |
| `CreateRouteCommand` | Create a Route and its ordered RouteStops for existing Shipments. |
| `ApplyRoutePlanCommand` | Apply an accepted schedule to a planned Route with matching planning inputs. |
| `StartRouteCommand` | Start execution when a running Assignment exists. |
| `CompleteRouteCommand` | Complete a Route after its required stops. |
| `CancelRouteCommand` | Cancel a Route allowed by its lifecycle. |
| `StartRouteStopCommand` | Mark the next permitted stop as active. |
| `RecordRouteStopArrivalCommand` | Record arrival at the active stop. |
| `RecordRouteStopDepartureCommand` | Complete the active stop and advance Route progression. |
| `SearchRoutesQuery` | Return one page of Routes with their crew, optionally by status. |
| `GetRouteDetailsQuery` | Return one Route with its stops and Shipment references. |
| `GetRouteAnalysisContextQuery` | Return the read projection required for recommendation analysis. |

## Create Route

1. Load the referenced Shipments.
2. Validate the proposed structure through the Route planning policy.
3. Create the Route and RouteStop aggregates.
4. Persist them in one transaction.
5. Publish Domain Events and `RouteInputChangedApplicationEvent` after
   successful persistence.

## Apply Route Plan

Lock the Route and compare the current snapshot fingerprint with the one used
to generate the proposal. Validate that the schedule covers the current stops,
preserves the first stop, keeps each pickup before its delivery, and orders the
stop times consistently. Update the stop sequences and planned times in the
acceptance transaction.

## Start or Cancel Route

Both publish `RoutePlanningClosedApplicationEvent`, because the plan can no longer
change.

## Execute Route Stop

The handler locks the Route and addressed RouteStop in a stable order. Arrival
and departure update both aggregates in one transaction so Route progression
and stop state cannot diverge.

## Public Planning Snapshot

Operational Workspace implements its public `RoutePlanningSnapshotQuery` by
mapping the internal Route read model to `orderedStops` and an opaque
`inputVersion` fingerprint derived from the planning inputs. The
contract does not contain optimization-specific concepts.

## Public Route Summaries

`RouteSummariesQuery` returns the reference, first and last city, stop count, and
start of several Routes at once.

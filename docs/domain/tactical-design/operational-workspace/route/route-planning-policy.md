# Route Planning Policy

`RoutePlanningPolicy.assertCanCreate(...)` validates a proposed ordered stop
plan before Aggregate creation:

- the plan contains at least one pickup and one delivery;
- each Shipment has exactly one pickup and one delivery;
- pickup precedes delivery for each Shipment.

`RoutePlanningPolicy.assertCanRescheduleStops(...)` checks that the proposed order
covers the planned stops, preserves the first stop and its times, keeps
pickups before deliveries, and avoids overlapping stop times.

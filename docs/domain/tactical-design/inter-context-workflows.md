# Inter-Context Workflows

## Route Optimization

```text
Operational Workspace
        │ RouteInputChangedApplicationEvent
        ▼
Decision Intelligence
        │ Queue Optimization
        ▼
optimizationJobEnqueuedV1
        │
        ▼
OptimizationExecutionConsumer
```

Decision Intelligence reads current planning data through Operational
Workspace's `RoutePlanningSnapshotQuery` and maps it through its own
consumer-owned query adapter.

When a Route starts or is cancelled, Operational Workspace publishes
`RoutePlanningClosedApplicationEvent`. Decision Intelligence then cancels the
active Optimization and expires the pending Recommendations. Both events are
handled in the transaction that changed the Route, so the inbox never shows a
proposal for an outdated plan.

The inbox shows a Route summary with each Recommendation. Decision Intelligence
reads it through Operational Workspace's `RouteSummariesQuery`.

## AI Recommendation Analysis

```text
Decision Intelligence
        │ recommendationAnalysisRequestedV1
        ▼
AI Platform
        │ gRPC recommendation and route context reads
        │ Generate and persist recommendationAnalysisCompletedV2
        ▼
Decision Intelligence attaches the analysis
```

The AI writes the completed
event to its outbox.
Decision Intelligence correlates the completion using the original request's
event ID and checks that the recommendation can still receive analysis.

When AI Platform exhausts its delivery attempts, it publishes
`recommendationAnalysisFailedV1` before it dead-letters the request. Decision
Intelligence marks the analysis as failed, so nobody waits for it.

## Recommendation Acceptance

Decision Intelligence stores the proposed stop order and schedule with the
Recommendation. The recommendation list exposes the schedule for review.

The acceptance command checks the dispatcher's permission, saves the
Recommendation with its expected revision, and publishes the typed
`recommendationAccepted` application event. The Operational Workspace
subscriber uses the same database transaction. It locks the planned Route,
compares the current planning fingerprint with the Optimization's stored
fingerprint, and applies the proposed sequence and times. A conflict or failed
write rolls back the entire acceptance. Rejection records the decision in
Decision Intelligence.

## Demo Tenant

Administration publishes `DemoTenantCreatedApplicationEvent` when a visitor starts
a demo. Operational Workspace adds the sample data in the same transaction, which
also queues the first Optimizations. See
[ADR-0004](../../architecture/adrs/core-platform/0004-demo-tenants.md).

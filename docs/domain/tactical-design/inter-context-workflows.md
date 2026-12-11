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

## AI Recommendation Analysis

```text
Decision Intelligence
        │ recommendationAnalysisRequestedV1
        ▼
AI Platform
        │ gRPC RecommendationAnalysis context query
        ▼
Decision Intelligence
```

The outbound request and synchronous context query are implemented. Consumption
of `recommendationAnalysisCompletedV1` and attachment of the analysis remain
future work and are not wired into composition.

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

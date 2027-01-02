# Recommendation Use Cases

| Use case | Purpose |
| --- | --- |
| `GetRecommendationAnalysisContextQuery` | Return the Recommendation facts and Route context required by AI analysis. |
| `SearchRecommendationsQuery` | Return one page of Recommendations with their Route summaries, newest first and optionally by status and Route. The decision inbox shows the pending ones. |
| `AcceptRecommendationCommand` | Accept a pending Recommendation and apply its schedule to the Route. |
| `RejectRecommendationCommand` | Reject a pending Recommendation. |
| `CompleteRecommendationAnalysisCommand` | Attach the analysis from AI Platform. |
| `FailRecommendationAnalysisCommand` | Record that AI Platform gave up on the analysis. |

The gRPC adapter maps the analysis context to the published
`RecommendationAnalysis` service contract.

An analysis result can arrive after its Recommendation was decided or expired.
Both analysis commands then ignore it.

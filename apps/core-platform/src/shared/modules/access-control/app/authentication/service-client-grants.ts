import { ServiceScope } from "../scopes/service-scope.enum.js";

/** Core-owned grants for external service identities. */
export const SERVICE_CLIENT_GRANTS = {
  aiPlatform: {
    id: "ai-platform",
    scopes: [
      ServiceScope.RouteAnalysisRead,
      ServiceScope.RecommendationAnalysisRead,
    ],
  },
} as const;

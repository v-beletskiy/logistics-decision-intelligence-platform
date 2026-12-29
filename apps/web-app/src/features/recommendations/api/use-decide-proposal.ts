import { useMutation, useQueryClient } from "@tanstack/react-query";

import { apiRequest } from "@/shared/api/api-client/api-client";
import { recommendationKeys } from "@/shared/domain/recommendation/recommendation-queries";
import { routeKeys } from "@/shared/domain/route/route-queries";

export type ProposalDecision = "acceptance" | "rejection";

interface DecideProposalInput {
  readonly recommendationId: string;
  readonly decision: ProposalDecision;
}

export function useDecideProposal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ recommendationId, decision }: DecideProposalInput) =>
      apiRequest(
        `/recommendations/${encodeURIComponent(recommendationId)}/${decision}`,
        {
          method: "PUT",
        },
      ),
    // Refresh after a failure too, because the route may have changed.
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: routeKeys.all }),
        queryClient.invalidateQueries({ queryKey: recommendationKeys.all }),
      ]),
  });
}

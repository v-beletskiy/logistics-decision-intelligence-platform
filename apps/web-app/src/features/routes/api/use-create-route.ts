import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { apiRequest } from "@/shared/api/api-client/api-client";
import { routeKeys } from "@/shared/domain/route/route-queries";
import { shipmentKeys } from "@/shared/domain/shipment/shipment-queries";

import type { StopDraft } from "../domain/stop-order/stop-order";

interface CreateRouteInput {
  readonly stops: readonly (StopDraft & {
    readonly plannedArrivalAt: string;
    readonly plannedDepartureAt: string;
  })[];
  readonly vehicleId: string;
  readonly driverId: string;
}

/**
 * Creates the route, then assigns its vehicle and driver. If only the assignment
 * fails, submitting again repeats that step and does not create a second route.
 */
export function useCreateRoute() {
  const queryClient = useQueryClient();
  const [createdRouteId, setCreatedRouteId] = useState<string>();

  const mutation = useMutation({
    mutationFn: async ({ stops, vehicleId, driverId }: CreateRouteInput) => {
      const routeId = createdRouteId ?? (await createRoute(stops));
      setCreatedRouteId(routeId);
      await apiRequest("/assignments", {
        method: "POST",
        body: { routeId, vehicleId, driverId },
      });
      return routeId;
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: routeKeys.all }),
        queryClient.invalidateQueries({ queryKey: shipmentKeys.all }),
      ]),
  });

  return { ...mutation, createdRouteId };
}

async function createRoute(stops: CreateRouteInput["stops"]): Promise<string> {
  const { id } = await apiRequest<{ id: string }>("/routes", {
    method: "POST",
    body: { stops },
  });
  return id;
}

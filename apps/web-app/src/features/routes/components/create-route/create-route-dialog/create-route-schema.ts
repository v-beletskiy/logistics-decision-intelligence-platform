import { z } from "zod";

import { stopOperationTypes } from "@/shared/domain/route/route";

export const createRouteSchema = z
  .object({
    stops: z
      .array(
        z.object({
          shipmentId: z.string(),
          operationType: z.enum(stopOperationTypes),
        }),
      )
      .min(2, "Select at least one shipment."),
    startDate: z.date(),
    /** A time of day, such as "08:00". */
    startTime: z.string(),
    serviceMinutes: z
      .number({ error: "Enter the minutes at each stop." })
      .int("Use whole minutes.")
      .min(0, "Use 0 or more minutes.")
      .max(240, "Use 240 minutes or fewer."),
    vehicleId: z.string().min(1, "Choose a vehicle."),
    driverId: z.string().min(1, "Choose a driver."),
  })
  .refine((form) => startOfRoute(form) > new Date(), {
    path: ["startTime"],
    message: "Choose a time in the future.",
  });

export type CreateRouteForm = z.infer<typeof createRouteSchema>;

/** Starts tomorrow at 08:00 in the user's time zone. */
export function createDefaultValues(): CreateRouteForm {
  const now = new Date();
  return {
    stops: [],
    startDate: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1),
    startTime: "08:00",
    serviceMinutes: 20,
    vehicleId: "",
    driverId: "",
  };
}

/** Combines the chosen day and time in the user's time zone. */
export function startOfRoute({
  startDate,
  startTime,
}: {
  readonly startDate: Date;
  readonly startTime: string;
}): Date {
  const [hours, minutes] = startTime.split(":").map(Number);
  const start = new Date(startDate);
  start.setHours(hours ?? 0, minutes ?? 0, 0, 0);
  return start;
}

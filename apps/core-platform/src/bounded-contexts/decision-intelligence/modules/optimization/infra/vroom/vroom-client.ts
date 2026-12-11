import { Injectable } from "@nestjs/common";
import {
  SchemaRegistry,
  SchemaValidationError,
} from "@logistics-decision-intelligence/validation/json-schema";

import { HttpClient } from "../../../../../../shared/infra/http/http-client.js";
import type { VroomRequest } from "./vroom-request.js";
import {
  vroomSolutionSchema,
  type ScheduledVroomTask,
  type SuccessfulVroomSolution,
  type VroomSolution,
} from "./vroom-solution.schema.js";

const vroomResponseSchemas = new SchemaRegistry([vroomSolutionSchema]);

@Injectable()
export class VroomClient {
  constructor(private readonly httpClient: HttpClient) {}

  async optimize(
    baseUrl: string,
    request: VroomRequest,
  ): Promise<SuccessfulVroomSolution> {
    return decodeVroomSolution(
      await this.httpClient.post(`${baseUrl}/`, request),
      request,
    );
  }
}

function decodeVroomSolution(
  value: unknown,
  request: VroomRequest,
): SuccessfulVroomSolution {
  const solution = parseVroomSolution(value);
  if (solution.code !== 0) {
    throw new Error("VROOM failed to solve the optimization problem.");
  }
  const [route] = solution.routes ?? [];
  const expectedVehicleId = request.vehicles[0]?.id;
  if (
    !route ||
    solution.routes?.length !== 1 ||
    expectedVehicleId === undefined ||
    route.vehicle !== expectedVehicleId ||
    (solution.unassigned?.length ?? 0) > 0 ||
    route.steps === undefined
  ) {
    throw new Error("VROOM returned an incomplete optimization solution.");
  }

  const orderedTasks: ScheduledVroomTask[] = [];
  for (const step of route.steps) {
    if (
      step.type !== "job" &&
      step.type !== "pickup" &&
      step.type !== "delivery"
    )
      continue;
    const { id, arrival, waiting_time, setup, service } = step;
    if (
      id === undefined ||
      arrival === undefined ||
      waiting_time === undefined ||
      setup === undefined ||
      service === undefined ||
      ![id, arrival, waiting_time, setup, service].every(Number.isSafeInteger)
    ) {
      throw new Error("VROOM returned a task without valid schedule data.");
    }
    orderedTasks.push({ id, arrival, waiting_time, setup, service });
  }

  const submittedTasks = new Map(
    [
      ...request.jobs,
      ...request.shipments.flatMap(({ pickup, delivery }) => [
        pickup,
        delivery,
      ]),
    ].map((task) => [task.id, task] as const),
  );
  if (
    orderedTasks.length !== submittedTasks.size ||
    new Set(orderedTasks.map(({ id }) => id)).size !== submittedTasks.size
  ) {
    throw new Error("VROOM returned an incomplete optimization solution.");
  }

  let previousDeparture = request.vehicles[0].time_window[0];
  for (const task of orderedTasks) {
    const submitted = submittedTasks.get(task.id);
    if (!submitted) throw new Error("VROOM returned an unexpected task.");
    const serviceStart = task.arrival + task.waiting_time;
    if (
      task.arrival < previousDeparture ||
      task.service !== (submitted.service ?? 0) ||
      (submitted.time_windows !== undefined &&
        !submitted.time_windows.some(
          ([start, end]) => serviceStart >= start && serviceStart <= end,
        ))
    ) {
      throw new Error("VROOM returned an inconsistent task schedule.");
    }
    previousDeparture = serviceStart + task.setup + task.service;
  }
  return { route, orderedTasks };
}

function parseVroomSolution(value: unknown): VroomSolution {
  try {
    return vroomResponseSchemas.assert<VroomSolution>(
      vroomSolutionSchema.$id,
      value,
    );
  } catch (error: unknown) {
    if (error instanceof SchemaValidationError) {
      throw new Error("VROOM returned a malformed optimization response.", {
        cause: error,
      });
    }
    throw error;
  }
}

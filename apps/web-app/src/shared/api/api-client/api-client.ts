import type { ProblemDetails } from "../problem-details";

const API_BASE_PATH = "/api/v1";
const PROBLEM_TYPE_PREFIX = "urn:problem:logistics:";

interface ApiRequestOptions {
  readonly method?: "GET" | "POST" | "PUT" | "DELETE";
  readonly body?: unknown;
  readonly signal?: AbortSignal;
}

export class ApiError extends Error {
  readonly status: number;
  readonly problem?: ProblemDetails;

  constructor(status: number, problem?: ProblemDetails) {
    super(
      problem?.detail ??
        problem?.title ??
        `The request failed with status ${status}.`,
    );
    this.name = "ApiError";
    this.status = status;
    this.problem = problem;
  }

  /** The backend error code, such as `operational-workspace.route.planning-input-changed`. */
  get code(): string | undefined {
    return this.problem?.type.startsWith(PROBLEM_TYPE_PREFIX)
      ? this.problem.type.slice(PROBLEM_TYPE_PREFIX.length)
      : undefined;
  }
}

export async function apiRequest<T = void>(
  path: `/${string}`,
  { method = "GET", body, signal }: ApiRequestOptions = {},
): Promise<T> {
  const response = await fetch(`${API_BASE_PATH}${path}`, {
    method,
    signal,
    headers:
      body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!response.ok) {
    throw new ApiError(response.status, await readProblem(response));
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

async function readProblem(
  response: Response,
): Promise<ProblemDetails | undefined> {
  const contentType = response.headers.get("content-type");
  if (!contentType?.includes("application/problem+json")) return undefined;
  return (await response.json()) as ProblemDetails;
}

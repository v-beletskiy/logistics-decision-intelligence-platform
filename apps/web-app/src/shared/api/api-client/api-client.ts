import { endSession, getSession } from "@/shared/auth/session";

import type { ProblemDetails } from "../problem-details";

const API_BASE_PATH = "/api/v1";
const PROBLEM_TYPE_PREFIX = "urn:problem:logistics:";

type QueryParams = Readonly<Record<string, string | number | undefined>>;

interface ApiRequestOptions {
  readonly method?: "GET" | "POST" | "PUT" | "DELETE";
  /** Query parameters. Undefined values are left out. */
  readonly params?: QueryParams;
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
  { method = "GET", params, body, signal }: ApiRequestOptions = {},
): Promise<T> {
  const headers = new Headers();
  const session = getSession();
  if (session) headers.set("authorization", `Bearer ${session.accessToken}`);
  if (body !== undefined) headers.set("content-type", "application/json");

  const response = await fetch(
    `${API_BASE_PATH}${path}${toQueryString(params)}`,
    {
      method,
      signal,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    },
  );

  // The token is no longer valid, so the user has to sign in again.
  if (response.status === 401) endSession();
  if (!response.ok) {
    throw new ApiError(response.status, await readProblem(response));
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

function toQueryString(params: QueryParams = {}): string {
  const search = new URLSearchParams();
  for (const [name, value] of Object.entries(params)) {
    if (value !== undefined) search.set(name, String(value));
  }
  return search.size > 0 ? `?${search}` : "";
}

async function readProblem(
  response: Response,
): Promise<ProblemDetails | undefined> {
  const contentType = response.headers.get("content-type");
  if (!contentType?.includes("application/problem+json")) return undefined;
  return (await response.json()) as ProblemDetails;
}

import { env } from "node:process";
import { setTimeout as delay } from "node:timers/promises";

const waitTimeoutMs = 60_000;

export const verbose = env.SMOKE_VERBOSE === "true";

interface ApiRequestOptions {
  readonly method?: string;
  readonly body?: unknown;
  readonly status?: number;
}

export function createApiRequest(baseUrl: string, accessToken?: string) {
  return async function request<T = void>(
    path: string,
    { method = "GET", body, status }: ApiRequestOptions = {},
  ): Promise<T> {
    const headers = new Headers();
    if (accessToken) headers.set("authorization", `Bearer ${accessToken}`);
    if (body !== undefined) headers.set("content-type", "application/json");

    const response = await fetch(new URL(path, baseUrl), {
      method,
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(waitTimeoutMs + 5_000),
    });
    const text = await response.text();
    if (status === undefined ? !response.ok : response.status !== status) {
      throw new Error(`${method} ${path} returned ${response.status}: ${text}`);
    }

    return (text ? JSON.parse(text) : undefined) as T;
  };
}

export async function waitFor<T>(
  description: string,
  operation: () => Promise<T | undefined>,
): Promise<T> {
  const deadline = Date.now() + waitTimeoutMs;
  while (Date.now() < deadline) {
    const result = await operation();
    if (result !== undefined) return result;
    await delay(100);
  }
  throw new Error(`Timed out waiting for ${description}.`);
}

export function requiredEnvironment(name: string): string {
  const value = env[name];
  if (!value) throw new Error(`${name} must be configured.`);
  return value;
}

export function showStep(title: string, data: unknown): void {
  if (verbose) console.log(`\n=== ${title}\n${JSON.stringify(data, null, 2)}\n`);
}

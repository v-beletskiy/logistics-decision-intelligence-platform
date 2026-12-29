import { useSyncExternalStore } from "react";

interface Session {
  readonly accessToken: string;
  readonly email: string;
  /** Milliseconds since the epoch. */
  readonly expiresAt: number;
}

const STORAGE_KEY = "session";
const listeners = new Set<() => void>();
let session = readStoredSession();

export function getSession(): Session | undefined {
  return session && session.expiresAt > Date.now() ? session : undefined;
}

export function useSession(): Session | undefined {
  return useSyncExternalStore(subscribeToSession, getSession);
}

export function subscribeToSession(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Keeps the session for this browser tab. Core Platform has no refresh tokens
 * yet, so a token held only in memory would sign the user out on every reload.
 */
export function startSession(next: Session): void {
  session = next;
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  notify();
}

export function endSession(): void {
  session = undefined;
  sessionStorage.removeItem(STORAGE_KEY);
  notify();
}

function readStoredSession(): Session | undefined {
  const stored = sessionStorage.getItem(STORAGE_KEY);
  return stored ? (JSON.parse(stored) as Session) : undefined;
}

function notify(): void {
  for (const listener of listeners) listener();
}

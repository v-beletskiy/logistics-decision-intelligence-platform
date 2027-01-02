import { useSyncExternalStore } from "react";

export interface Session {
  readonly accessToken: string;
  /** Omitted in a demo, because its visitor has no account. */
  readonly email?: string;
  /** Milliseconds since the epoch. */
  readonly expiresAt: number;
}

const STORAGE_KEY = "session";
const listeners = new Set<() => void>();
let session = readStoredSession();
let hasEndedDemo = false;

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
 * Keeps the session for every tab of this browser. Core Platform has no refresh
 * tokens yet, so a token held only in memory would be lost on every reload.
 */
export function startSession(next: Session): void {
  session = next;
  hasEndedDemo = false;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  notify();
}

export function endSession(): void {
  localStorage.removeItem(STORAGE_KEY);
  forgetSession();
}

// Browsers send this event only to the other tabs.
window.addEventListener("storage", ({ key, newValue }) => {
  if (key !== STORAGE_KEY && key !== null) return;
  if (newValue === null) {
    forgetSession();
  } else {
    // It can be another account, so nothing of the old one may stay on screen.
    window.location.reload();
  }
});

export function isDemo({ email }: Session): boolean {
  return email === undefined;
}

/** Whether the visitor lost their demo because its time was up. */
export function hasDemoExpired(): boolean {
  return hasEndedDemo || isExpiredDemo();
}

function isExpiredDemo(): boolean {
  return (
    session !== undefined && isDemo(session) && session.expiresAt <= Date.now()
  );
}

function forgetSession(): void {
  hasEndedDemo ||= isExpiredDemo();
  session = undefined;
  notify();
}

function readStoredSession(): Session | undefined {
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored ? (JSON.parse(stored) as Session) : undefined;
}

function notify(): void {
  for (const listener of listeners) listener();
}

import { afterEach, beforeEach, expect, it, vi } from "vitest";

/** Loads the module again, as a reload or another browser tab does. */
async function openTab() {
  vi.resetModules();
  return import("./session");
}

const inOneHour = () => Date.now() + 60 * 60 * 1_000;

/** Tells this tab what another one stored, as the browser does. */
function storeInAnotherTab(newValue: string | null) {
  window.dispatchEvent(
    new StorageEvent("storage", { key: "session", newValue }),
  );
}

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

it.each([
  ["signed-in user", "dispatcher@example.com"],
  ["demo", undefined],
])("shares the session of a %s between tabs until it ends", async (_, email) => {
  const { startSession, endSession } = await openTab();
  startSession({ accessToken: "token", email, expiresAt: inOneHour() });
  expect((await openTab()).getSession()?.accessToken).toBe("token");

  endSession();
  expect((await openTab()).getSession()).toBeUndefined();
});

it("signs out when another tab does", async () => {
  const { startSession, getSession, subscribeToSession } = await openTab();
  startSession({ accessToken: "token", expiresAt: inOneHour() });
  const onChange = vi.fn();
  subscribeToSession(onChange);

  storeInAnotherTab(null);

  expect(getSession()).toBeUndefined();
  expect(onChange).toHaveBeenCalledOnce();
});

it("starts over when another tab signs in", async () => {
  const reload = vi.fn();
  vi.stubGlobal("location", { reload });
  await openTab();

  storeInAnotherTab("{}");

  expect(reload).toHaveBeenCalled();
});

it("remembers that a demo ran out of time, but not that it was ended", async () => {
  const session = await openTab();

  session.startSession({ accessToken: "demo", expiresAt: Date.now() - 1 });
  session.endSession();
  session.endSession();
  expect(session.hasDemoExpired()).toBe(true);

  session.startSession({ accessToken: "demo", expiresAt: inOneHour() });
  session.endSession();
  expect(session.hasDemoExpired()).toBe(false);
});

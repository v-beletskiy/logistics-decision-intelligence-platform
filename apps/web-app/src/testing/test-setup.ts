import "@testing-library/jest-dom/vitest";
import { cleanup, configure } from "@testing-library/react";
import { afterAll, afterEach, beforeAll } from "vitest";

import { resetDatabase } from "@/mocks/handlers";
import { server } from "@/mocks/server";
import { endSession } from "@/shared/auth/session";

// jsdom has no scrolling, which the router uses after navigation.
window.scrollTo = () => {};

// jsdom has no layout, which dropdowns, popups and animations use.
Element.prototype.scrollIntoView = () => {};
window.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// Pages load their code on demand, which takes longer on a busy machine.
configure({ asyncUtilTimeout: 4_000 });

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  resetDatabase();
  endSession();
});
afterAll(() => server.close());

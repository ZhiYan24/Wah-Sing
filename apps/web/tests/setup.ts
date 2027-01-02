import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, beforeEach, vi } from "vitest";

import { setAdminUsers, setMenu, setOrders, setSession } from "./msw/handlers.ts";
import { server } from "./msw/server.ts";

vi.mock("posthog-js/react", () => ({
  PostHogProvider: ({ children }: { children: unknown }) => children,
  usePostHog: () => ({ identify: vi.fn(), reset: vi.fn() }),
}));

vi.mock("@tanstack/react-devtools", () => ({
  TanStackDevtools: () => null,
}));

vi.mock("@tanstack/react-query-devtools", () => ({
  ReactQueryDevtoolsPanel: () => null,
}));

vi.mock("@tanstack/react-router-devtools", () => ({
  TanStackRouterDevtoolsPanel: () => null,
}));

beforeAll(() => {
  server.listen({ onUnhandledRequest: "error" });
});

beforeEach(() => {
  setSession(null);
  setAdminUsers([]);
  setMenu([]);
  setOrders([]);
  localStorage.clear();
  sessionStorage.clear();
  document.documentElement.lang = "en";
});

afterEach(() => {
  server.resetHandlers();
  cleanup();
});

afterAll(async () => {
  // better-auth session cleanup is deferred by nanostores for 1000ms.
  // If happy-dom tears down first, that timer throws "window is not defined".
  await new Promise((resolve) => setTimeout(resolve, 1100));
  server.close();
});

import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { userSession } from "./fixtures.ts";
import { setOrders, setSession } from "./msw/handlers.ts";
import { renderApp } from "./render.tsx";

const activeOrder = {
  orderNumber: 143,
  customerName: "Alex",
  subtotalCents: 1850,
  submittedAt: "2027-01-01T17:45:00.000Z",
  paid: false,
  ready: false,
  past: false,
  lines: [
    {
      name: "Fried Chicken Wings",
      quantity: 2,
      priceLabel: "w. French Fries",
      preparation: "Regular",
      instructions: "No onions",
      unitPriceCents: 925,
    },
  ],
};

describe("dashboard", () => {
  it("redirects guests home", async () => {
    await renderApp("/dashboard");

    expect(await screen.findByRole("heading", { name: "Welcome to WAH SING" })).toBeDefined();
  });

  it("shows active orders for an admin", async () => {
    setSession(userSession("admin"));
    setOrders([activeOrder]);
    await renderApp("/dashboard");

    expect(await screen.findByRole("heading", { name: "Orders" })).toBeDefined();
    expect(screen.getByText("WAH SING")).toBeDefined();
    expect(screen.queryByText("WahSing")).toBeNull();
    expect(await screen.findByText("#143 · Alex")).toBeDefined();
    expect(screen.getByText("2 × Fried Chicken Wings")).toBeDefined();
    expect(screen.getByText("No onions")).toBeDefined();
    expect(screen.getByRole("button", { name: "Active" })).toBeDefined();
    expect(screen.getByRole("button", { name: "Past" })).toBeDefined();
    expect(screen.getAllByRole("button", { name: "Paid" })).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: "Ready" })).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: "Unpaid" })).toHaveLength(2);
    expect(screen.getAllByRole("button", { name: "Not Ready" })).toHaveLength(2);
  });

  it("updates payment and moves an order to past after confirmation", async () => {
    setSession(userSession("admin"));
    setOrders([activeOrder]);
    await renderApp("/dashboard");
    const user = userEvent.setup();

    expect(await screen.findByText("#143 · Alex")).toBeDefined();
    const unpaidButtons = screen.getAllByRole("button", { name: "Unpaid" });
    await user.click(unpaidButtons[unpaidButtons.length - 1]!);
    await waitFor(() => {
      expect(screen.getAllByRole("button", { name: "Paid" })).toHaveLength(2);
    });

    await user.click(screen.getByRole("button", { name: "✓ Completed · Move to Past" }));
    expect(screen.getByRole("heading", { name: "Move this order to Past?" })).toBeDefined();
    await user.click(screen.getByRole("button", { name: "Move to Past" }));

    await waitFor(() => {
      expect(screen.getByText("No active orders.")).toBeDefined();
    });
    await user.click(screen.getByRole("button", { name: "Past" }));
    expect(await screen.findByText("#143 · Alex")).toBeDefined();
    expect(screen.queryByRole("button", { name: "✓ Completed · Move to Past" })).toBeNull();
  });
});

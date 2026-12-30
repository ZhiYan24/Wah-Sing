import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { setMenu } from "./msw/handlers.ts";
import { renderApp } from "./render.tsx";

const menu = [
  {
    id: 1,
    name: "House Special",
    note: null,
    items: [
      {
        id: 1,
        name: "Fried Chicken Wings (4)",
        isSpicy: false,
        prices: [
          { id: 1, label: "(No Side)", priceCents: 675 },
          { id: 2, label: "w. French Fries", priceCents: 900 },
        ],
      },
    ],
  },
  {
    id: 2,
    name: "Appetizers",
    note: null,
    items: [
      {
        id: 2,
        name: "Shrimp Egg Roll",
        isSpicy: false,
        prices: [{ id: 3, label: null, priceCents: 175 }],
      },
    ],
  },
  {
    id: 3,
    name: "Soup",
    note: "w. Crispy Noodles",
    items: [
      {
        id: 3,
        name: "Hot and Sour Soup",
        isSpicy: true,
        prices: [
          { id: 4, label: "Pint", priceCents: 350 },
          { id: 5, label: "Quart", priceCents: 650 },
        ],
      },
    ],
  },
  {
    id: 4,
    name: "Seafood",
    note: "w. White Rice",
    items: [
      {
        id: 4,
        name: "Lobster, Cantonese Style",
        isSpicy: false,
        prices: [{ id: 6, label: "Seasonal Price", priceCents: null }],
      },
    ],
  },
];

describe("menu homepage", () => {
  it("shows the menu without the dashboard bar", async () => {
    setMenu(menu);
    await renderApp("/");

    expect(await screen.findByRole("heading", { name: "Welcome to WAH SING" })).toBeDefined();
    expect(await screen.findByText("Fried Chicken Wings (4)")).toBeDefined();
    expect(screen.getByText("WAH SING")).toBeDefined();
    expect(screen.queryByText("WahSing")).toBeNull();
    expect(screen.getAllByRole("button", { name: "Show details" })).toHaveLength(2);
    expect(screen.getByText("$1.75")).toBeDefined();
    expect(screen.getByText("Seasonal")).toBeDefined();
    expect(screen.getByText("w. Crispy Noodles")).toBeDefined();
    expect(screen.getByLabelText("Hot and spicy")).toBeDefined();
  });

  it("opens the item sheet and confirms an add", async () => {
    setMenu(menu);
    await renderApp("/");
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Add Fried Chicken Wings (4)" }));
    expect(screen.getByRole("dialog")).toBeDefined();
    expect(screen.getByText("(No Side)")).toBeDefined();

    await user.click(screen.getByRole("radio", { name: "w. French Fries $9.00" }));
    await user.click(screen.getByRole("button", { name: "Add to Cart" }));
    const status = await screen.findByRole("status");
    expect(status.textContent).toBe("Fried Chicken Wings (4) w. French Fries added to cart.");
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
  });

  it("keeps a seasonal item from being added", async () => {
    setMenu(menu);
    await renderApp("/");
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Add Lobster, Cantonese Style" }));
    const addButton = screen.getByRole("button", { name: "Add to Cart" });
    expect(addButton).toHaveProperty("disabled", true);
  });
});

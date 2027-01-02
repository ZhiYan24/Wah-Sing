import { screen, waitFor, within } from "@testing-library/react";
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
        name: "Fried Chicken Wings",
        isSpicy: false,
        prices: [
          { id: 1, label: "(No Side)", priceCents: 700 },
          { id: 2, label: "w. French Fries", priceCents: 925 },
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
    name: "Extras",
    note: null,
    items: [
      {
        id: 3,
        name: "Fortune Cookies",
        isSpicy: false,
        prices: [{ id: 4, label: null, priceCents: 50 }],
      },
    ],
  },
];

async function addWings(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole("button", { name: "Add Fried Chicken Wings" }));
  await user.click(screen.getByRole("radio", { name: "w. French Fries $9.25" }));
  await user.click(screen.getByRole("button", { name: "Add to Cart" }));
  await waitFor(() => {
    expect(screen.queryByRole("dialog")).toBeNull();
  });
}

describe("cart page", () => {
  it("shows the empty cart state", async () => {
    setMenu(menu);
    await renderApp("/cart");

    expect(await screen.findByRole("heading", { name: "My Cart" })).toBeDefined();
    expect(screen.getByRole("heading", { name: "Your cart is empty" })).toBeDefined();
    expect(screen.getByRole("link", { name: "Browse Menu" })).toBeDefined();
  });

  it("shows added items and updates quantity totals", async () => {
    setMenu(menu);
    await renderApp("/");
    const user = userEvent.setup();

    await addWings(user);
    expect(screen.getByRole("link", { name: "Cart, 1 item" })).toBeDefined();
    await user.click(screen.getByRole("link", { name: "Cart, 1 item" }));

    expect(await screen.findByRole("heading", { name: "My Cart" })).toBeDefined();
    expect(screen.getByText("Fried Chicken Wings")).toBeDefined();
    expect(screen.getByText("w. French Fries · Regular")).toBeDefined();
    expect(screen.queryByText("Subtotal")).toBeNull();
    expect(screen.getByText("Total")).toBeDefined();
    expect(screen.getAllByText("$9.25").length).toBeGreaterThan(0);

    await user.click(
      screen.getByRole("button", { name: "Increase quantity of Fried Chicken Wings" }),
    );
    expect(screen.getByText("2")).toBeDefined();
    expect(screen.getAllByText("$18.50").length).toBeGreaterThan(0);
  });

  it("shows Regular on a cart line that has no saved preparation", async () => {
    localStorage.setItem(
      "wahsing-cart",
      JSON.stringify([
        {
          id: "line-1",
          itemId: 2,
          name: "Shrimp Egg Roll",
          isSpicy: false,
          prices: [{ id: 3, label: null, priceCents: 175 }],
          priceId: 3,
          quantity: 1,
          instructions: "",
        },
      ]),
    );
    setMenu(menu);
    await renderApp("/cart");

    expect(await screen.findByText("Shrimp Egg Roll")).toBeDefined();
    expect(screen.getByText("Regular")).toBeDefined();
  });

  it("does not show Regular for extras", async () => {
    setMenu(menu);
    await renderApp("/");
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Add Fortune Cookies" }));
    await user.click(screen.getByRole("button", { name: "Add to Cart" }));
    await user.click(screen.getByRole("link", { name: "Cart, 1 item" }));

    expect(await screen.findByText("Fortune Cookies")).toBeDefined();
    expect(screen.queryByText("Regular")).toBeNull();
  });

  it("asks before removing an item and can empty the cart", async () => {
    setMenu(menu);
    await renderApp("/");
    const user = userEvent.setup();

    await addWings(user);
    await user.click(screen.getByRole("link", { name: "Cart, 1 item" }));
    await user.click(await screen.findByRole("button", { name: "Remove" }));

    expect(
      screen.getByText("Are you sure you want to remove Fried Chicken Wings from your cart?"),
    ).toBeDefined();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByText("Fried Chicken Wings")).toBeDefined();

    await user.click(
      screen.getByRole("button", { name: "Decrease quantity of Fried Chicken Wings" }),
    );
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Remove" }));
    expect(await screen.findByRole("heading", { name: "Your cart is empty" })).toBeDefined();
  });

  it("saves edits and ignores a closed sheet", async () => {
    setMenu(menu);
    await renderApp("/");
    const user = userEvent.setup();

    await addWings(user);
    await user.click(screen.getByRole("link", { name: "Cart, 1 item" }));
    await user.click(await screen.findByRole("button", { name: "Edit" }));
    await user.click(screen.getByRole("radio", { name: "(No Side) $7.00" }));
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.getByText("w. French Fries · Regular")).toBeDefined();
    expect(screen.getAllByText("$9.25").length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: "Edit" }));
    await user.click(screen.getByRole("radio", { name: "(No Side) $7.00" }));
    await user.click(screen.getByRole("radio", { name: "Well done" }));
    await user.type(screen.getByLabelText("Order Notes"), "No onions");
    await user.click(screen.getByRole("button", { name: "Save Changes" }));

    expect(await screen.findByText("(No Side) · Well done")).toBeDefined();
    expect(screen.getByText("No onions")).toBeDefined();
    expect(screen.getAllByText("$7.00").length).toBeGreaterThan(0);
  });

  it("requires a customer name before placing an order", async () => {
    setMenu(menu);
    await renderApp("/");
    const user = userEvent.setup();

    await addWings(user);
    await user.click(screen.getByRole("link", { name: "Check Cart" }));
    await user.click(await screen.findByRole("button", { name: "Place Order" }));

    expect(screen.getByText("Enter your name to place the order.")).toBeDefined();
    expect(screen.queryByRole("heading", { name: "Order Confirmation" })).toBeNull();
  });

  it("places an order only after a successful submit", async () => {
    setMenu(menu);
    await renderApp("/");
    const user = userEvent.setup();

    await addWings(user);
    await user.click(screen.getByRole("link", { name: "Check Cart" }));
    await user.type(await screen.findByLabelText("Name"), "Alex");
    await user.click(screen.getByRole("button", { name: "Place Order" }));

    expect(await screen.findByRole("heading", { name: "Order Confirmation" })).toBeDefined();
    expect(screen.getByText("Your order has been placed.")).toBeDefined();
    expect(screen.getByText("Order #143")).toBeDefined();
    expect(screen.getByText("Total $9.25")).toBeDefined();
  });

  it("keeps the confirmation page from opening before an order is submitted", async () => {
    setMenu(menu);
    await renderApp("/confirmation");

    expect(await screen.findByRole("heading", { name: "My Cart" })).toBeDefined();
    expect(screen.queryByRole("heading", { name: "Order Confirmation" })).toBeNull();
  });

  it("follows the visit language on the cart and confirmation pages", async () => {
    setMenu(menu);
    await renderApp("/");
    const user = userEvent.setup();

    await addWings(user);
    await user.click(screen.getByRole("button", { name: "Language" }));
    await user.click(screen.getByRole("button", { name: "繁體中文" }));
    await user.click(screen.getByRole("link", { name: "查看購物車" }));

    expect(await screen.findByRole("heading", { name: "購物車" })).toBeDefined();
    expect(screen.queryByRole("button", { name: "語言" })).toBeNull();
    expect(screen.getByText("炸雞翅")).toBeDefined();
    expect(screen.getByText("附贈薯條 · 正常")).toBeDefined();
    expect(screen.queryByText("Fried Chicken Wings")).toBeNull();

    await user.type(screen.getByLabelText("姓名"), "Alex");
    await user.click(screen.getByRole("button", { name: "下單" }));
    expect(await screen.findByRole("heading", { name: "訂單確認" })).toBeDefined();
    expect(screen.getByText("華新")).toBeDefined();
    expect(screen.getByRole("button", { name: "語言" })).toBeDefined();
    expect(screen.getByText("您的訂單已送出。")).toBeDefined();
    expect(screen.getByText("訂單編號 #143")).toBeDefined();
    expect(screen.getByText("合計 $9.25")).toBeDefined();
  });
});

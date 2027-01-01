import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { userSession } from "./fixtures.ts";
import { setAdminUsers, setMenu, setSession } from "./msw/handlers.ts";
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
  {
    id: 5,
    name: "Extras",
    note: null,
    items: [
      {
        id: 5,
        name: "Fortune Cookies",
        isSpicy: false,
        prices: [{ id: 7, label: null, priceCents: 50 }],
      },
    ],
  },
];

describe("menu homepage", () => {
  it("shows the menu without the dashboard bar", async () => {
    setMenu(menu);
    await renderApp("/");

    expect(await screen.findByRole("heading", { name: "Welcome to WAH SING" })).toBeDefined();
    expect(await screen.findByText("Fried Chicken Wings")).toBeDefined();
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

    await user.click(await screen.findByRole("button", { name: "Add Fried Chicken Wings" }));
    expect(screen.getByRole("dialog")).toBeDefined();
    expect(screen.getByText("Choose one")).toBeDefined();
    expect(screen.getByText("(No Side)")).toBeDefined();
    expect(screen.getByRole("radio", { name: "Regular" })).toHaveProperty("checked", true);
    expect(screen.getByRole("radio", { name: "Soft" })).toBeDefined();
    expect(screen.getByRole("radio", { name: "Well done" })).toBeDefined();

    await user.click(screen.getByRole("radio", { name: "w. French Fries $9.00" }));
    await user.click(screen.getByRole("button", { name: "Add to Cart" }));
    const status = await screen.findByRole("status");
    expect(status.textContent).toBe("Fried Chicken Wings w. French Fries added to cart.");
    expect(screen.getByRole("link", { name: "Cart, 1 item" })).toBeDefined();
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
  });

  it("hides preparation choices for extras", async () => {
    setMenu(menu);
    await renderApp("/");
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Add Fortune Cookies" }));
    const extrasSheet = screen.getByRole("dialog");
    expect(extrasSheet).toBeDefined();
    expect(within(extrasSheet).queryByText("Choose one")).toBeNull();
    expect(within(extrasSheet).getByText("$0.50")).toBeDefined();
    expect(screen.queryByRole("radio", { name: "Soft" })).toBeNull();
    expect(screen.queryByRole("radio", { name: "Regular" })).toBeNull();
    expect(screen.queryByRole("radio", { name: "Well done" })).toBeNull();
  });

  it("hides the price chooser when an item has one price", async () => {
    setMenu(menu);
    await renderApp("/");
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Add Shrimp Egg Roll" }));
    const sheet = screen.getByRole("dialog");
    expect(sheet).toBeDefined();
    expect(within(sheet).queryByText("Choose one")).toBeNull();
    expect(within(sheet).queryByRole("radio", { name: "$1.75" })).toBeNull();
    expect(within(sheet).getByText("$1.75")).toBeDefined();
  });

  it("keeps a seasonal item from being added", async () => {
    setMenu(menu);
    await renderApp("/");
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Add Lobster, Cantonese Style" }));
    const seasonalSheet = screen.getByRole("dialog");
    expect(within(seasonalSheet).queryByText("Choose one")).toBeNull();
    expect(within(seasonalSheet).getByText("Seasonal")).toBeDefined();
    expect(within(seasonalSheet).queryByText("Seasonal Price")).toBeNull();
    const addButton = screen.getByRole("button", { name: "Add to Cart" });
    expect(addButton).toHaveProperty("disabled", true);
  });

  it("filters the menu by keyword", async () => {
    setMenu(menu);
    await renderApp("/");
    const user = userEvent.setup();

    const search = await screen.findByRole("searchbox", { name: "Search menu" });
    const houseSpecial = await screen.findByRole("button", { name: "House Special" });
    expect(
      screen.getByRole("heading", { name: "Welcome to WAH SING" }).compareDocumentPosition(search),
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(search.compareDocumentPosition(houseSpecial)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);

    await user.type(search, "shrimp");
    expect(screen.getByText("Shrimp Egg Roll")).toBeDefined();
    expect(screen.queryByText("Fried Chicken Wings")).toBeNull();
    expect(screen.queryByRole("button", { name: "House Special" })).toBeNull();
    expect(screen.getByRole("button", { name: "Appetizers" })).toBeDefined();

    await user.clear(search);
    await user.type(search, "soup");
    expect(screen.getByText("Hot and Sour Soup")).toBeDefined();
    expect(screen.getByRole("button", { name: "Soup" })).toBeDefined();

    await user.clear(search);
    await user.type(search, "spicy");
    expect(screen.getByText("Hot and Sour Soup")).toBeDefined();
    expect(screen.getByLabelText("Hot and spicy")).toBeDefined();
    expect(screen.queryByText("Fried Chicken Wings")).toBeNull();
    expect(screen.queryByText("Shrimp Egg Roll")).toBeNull();
    expect(screen.getByRole("button", { name: "Soup" })).toBeDefined();

    await user.clear(search);
    await user.type(search, "pizza");
    expect(screen.getByText("No items match your search.")).toBeDefined();
    expect(screen.queryByText("Shrimp Egg Roll")).toBeNull();

    await user.clear(search);
    expect(await screen.findByText("Fried Chicken Wings")).toBeDefined();
    expect(screen.getByRole("button", { name: "House Special" })).toBeDefined();
  });

  it("switches the menu to Chinese from the globe", async () => {
    setMenu(menu);
    await renderApp("/");
    const user = userEvent.setup();

    expect(await screen.findByText("WAH SING")).toBeDefined();
    await user.click(screen.getByRole("button", { name: "Language" }));
    expect(screen.getByRole("button", { name: "English" }).getAttribute("aria-current")).toBe(
      "true",
    );
    await user.click(screen.getByRole("button", { name: "繁體中文" }));

    expect(await screen.findByRole("heading", { name: "歡迎光臨華新" })).toBeDefined();
    expect(screen.getByText("華新")).toBeDefined();
    expect(screen.queryByText("WAH SING")).toBeNull();
    expect(screen.getByText("炸雞翅")).toBeDefined();
    expect(screen.queryByText("Fried Chicken Wings")).toBeNull();
    expect(screen.getByRole("button", { name: "招牌特色菜" })).toBeDefined();
    expect(screen.getByText("附贈脆麵")).toBeDefined();
    expect(screen.getAllByRole("button", { name: "查看詳情" })).toHaveLength(2);
    expect(screen.getByText("時價")).toBeDefined();

    const search = screen.getByRole("searchbox", { name: "搜尋菜單" });
    await user.type(search, "shrimp");
    expect(screen.getByText("沒有符合的菜式。")).toBeDefined();
    expect(screen.queryByText("蝦卷")).toBeNull();

    await user.clear(search);
    await user.type(search, "蝦卷");
    expect(screen.getByText("蝦卷")).toBeDefined();
    expect(screen.queryByText("炸雞翅")).toBeNull();

    await user.clear(search);
    await user.type(search, "辣");
    expect(screen.getByText("Hot and Sour Soup")).toBeDefined();
    expect(screen.getByLabelText("香辣")).toBeDefined();
    expect(screen.queryByText("炸雞翅")).toBeNull();
  });

  it("uses Simplified Chinese names and keeps cart data in English", async () => {
    setMenu(menu);
    await renderApp("/");
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Language" }));
    await user.click(screen.getByRole("button", { name: "简体中文" }));
    expect(await screen.findByText("炸鸡翅")).toBeDefined();
    expect(screen.getByText("华新")).toBeDefined();
    expect(screen.getByRole("heading", { name: "欢迎光临华新" })).toBeDefined();

    await user.click(screen.getByRole("button", { name: "加入 炸鸡翅" }));
    expect(screen.getByText("无配菜")).toBeDefined();
    await user.click(screen.getByRole("radio", { name: "附赠薯条 $9.00" }));
    await user.click(screen.getByRole("button", { name: "加入购物车" }));
    const status = await screen.findByRole("status");
    expect(status.textContent).toBe("炸鸡翅 附赠薯条 已加入购物车。");

    const stored = JSON.parse(localStorage.getItem("wahsing-cart") ?? "[]") as Array<{
      name: string;
      categoryName: string;
      prices: Array<{ label: string | null }>;
    }>;
    expect(stored[0]?.name).toBe("Fried Chicken Wings");
    expect(stored[0]?.categoryName).toBe("House Special");
    expect(stored[0]?.prices[1]?.label).toBe("w. French Fries");
  });

  it("translates the account menu dashboard link and keeps the dashboard in English", async () => {
    setMenu(menu);
    setSession(userSession("admin"));
    setAdminUsers([{ id: "alice", name: "Alice" }]);
    await renderApp("/");
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Language" }));
    await user.click(screen.getByRole("button", { name: "繁體中文" }));
    await user.click(await screen.findByRole("button", { name: "帳戶" }));
    expect(screen.getByRole("link", { name: "管理員儀表板" })).toBeDefined();
    expect(screen.queryByRole("link", { name: "Admin Dashboard" })).toBeNull();

    await user.click(screen.getByRole("link", { name: "管理員儀表板" }));
    expect(await screen.findByRole("heading", { name: "Admin Dashboard" })).toBeDefined();
    expect(screen.queryByRole("heading", { name: "管理員儀表板" })).toBeNull();
  });
});

import { menuCategory, menuItem, menuItemPrice } from "@wahsing/db/schema";
import request from "supertest";
import { describe, expect, it } from "vitest";

import { app } from "../src/app.ts";
import { testDb } from "./harness.ts";

describe("GET /menu", () => {
  it("returns categories, notes, spicy marks, and prices in stored order", async () => {
    const [house] = await testDb
      .insert(menuCategory)
      .values({ name: "House Special", note: null })
      .returning();
    const [soup] = await testDb
      .insert(menuCategory)
      .values({ name: "Soup", note: "w. Crispy Noodles" })
      .returning();

    if (!house || !soup) {
      throw new Error("Menu categories were not inserted.");
    }

    const [wings] = await testDb
      .insert(menuItem)
      .values({ categoryId: house.id, name: "Fried Chicken Wings (4)", isSpicy: false })
      .returning();
    const [hotSoup] = await testDb
      .insert(menuItem)
      .values({ categoryId: soup.id, name: "Hot and Sour Soup", isSpicy: true })
      .returning();

    if (!wings || !hotSoup) {
      throw new Error("Menu items were not inserted.");
    }

    await testDb.insert(menuItemPrice).values([
      { menuItemId: wings.id, label: "(No Side)", priceCents: 675 },
      { menuItemId: wings.id, label: "w. French Fries", priceCents: 900 },
      { menuItemId: hotSoup.id, label: "Seasonal Price", priceCents: null },
    ]);

    const res = await request(app).get("/menu");

    expect(res.status).toBe(200);
    expect(res.body).toEqual([
      {
        id: house.id,
        name: "House Special",
        note: null,
        items: [
          {
            id: wings.id,
            name: "Fried Chicken Wings (4)",
            isSpicy: false,
            prices: [
              { id: expect.any(Number), label: "(No Side)", priceCents: 675 },
              { id: expect.any(Number), label: "w. French Fries", priceCents: 900 },
            ],
          },
        ],
      },
      {
        id: soup.id,
        name: "Soup",
        note: "w. Crispy Noodles",
        items: [
          {
            id: hotSoup.id,
            name: "Hot and Sour Soup",
            isSpicy: true,
            prices: [{ id: expect.any(Number), label: "Seasonal Price", priceCents: null }],
          },
        ],
      },
    ]);
  });
});

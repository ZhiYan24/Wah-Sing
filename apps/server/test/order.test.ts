import { menuCategory, menuItem, menuItemPrice } from "@wahsing/db/schema";
import request from "supertest";
import { describe, expect, it } from "vitest";

import { app } from "../src/app.ts";
import { adminAuth, aliceAuth, seedAdmin, seedAlice } from "./fixtures.ts";
import { testDb } from "./harness.ts";

async function seedWings() {
  const [category] = await testDb
    .insert(menuCategory)
    .values({ name: "House Special", note: null })
    .returning();
  if (!category) {
    throw new Error("Menu category was not inserted.");
  }
  const [item] = await testDb
    .insert(menuItem)
    .values({ categoryId: category.id, name: "Fried Chicken Wings", isSpicy: false })
    .returning();
  if (!item) {
    throw new Error("Menu item was not inserted.");
  }
  const [price] = await testDb
    .insert(menuItemPrice)
    .values({ menuItemId: item.id, label: "w. French Fries", priceCents: 925 })
    .returning();
  if (!price) {
    throw new Error("Menu price was not inserted.");
  }
  return { item, price };
}

describe("orders", () => {
  it("creates numbered orders from the menu snapshot", async () => {
    const { item, price } = await seedWings();

    const first = await request(app)
      .post("/orders")
      .send({
        customerName: "  Alex  ",
        lines: [
          {
            itemId: item.id,
            priceId: price.id,
            quantity: 2,
            instructions: "No onions",
            preparation: "Regular",
          },
        ],
      });

    expect(first.status).toBe(201);
    expect(first.body).toMatchObject({
      orderNumber: 143,
      customerName: "Alex",
      subtotalCents: 1850,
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
    });

    const second = await request(app)
      .post("/orders")
      .send({
        customerName: "Sam",
        lines: [
          {
            itemId: item.id,
            priceId: price.id,
            quantity: 1,
            instructions: "",
            preparation: "Well done",
          },
        ],
      });
    expect(second.status).toBe(201);
    expect(second.body.orderNumber).toBe(144);
  });

  it("rejects a blank customer name", async () => {
    const { item, price } = await seedWings();
    const res = await request(app)
      .post("/orders")
      .send({
        customerName: "   ",
        lines: [
          {
            itemId: item.id,
            priceId: price.id,
            quantity: 1,
            instructions: "",
            preparation: "Regular",
          },
        ],
      });
    expect(res.status).toBe(400);
  });

  it("lists and updates active orders for an admin", async () => {
    await seedAdmin();
    const { item, price } = await seedWings();
    await request(app)
      .post("/orders")
      .send({
        customerName: "Alex",
        lines: [
          {
            itemId: item.id,
            priceId: price.id,
            quantity: 1,
            instructions: "",
            preparation: "Regular",
          },
        ],
      });

    const unauthenticated = await request(app).get("/admin/orders").query({ status: "active" });
    expect(unauthenticated.status).toBe(401);

    await seedAlice();
    const forbidden = await request(app)
      .get("/admin/orders")
      .query({ status: "active" })
      .set(aliceAuth());
    expect(forbidden.status).toBe(403);

    const listed = await request(app)
      .get("/admin/orders")
      .query({ status: "active" })
      .set(adminAuth());
    expect(listed.status).toBe(200);
    expect(listed.body).toHaveLength(1);
    expect(listed.body[0].orderNumber).toBe(143);

    const paid = await request(app)
      .patch("/admin/orders/143")
      .set(adminAuth())
      .send({ paid: true });
    expect(paid.status).toBe(200);
    expect(paid.body.paid).toBe(true);

    const paidOnly = await request(app)
      .get("/admin/orders")
      .query({ status: "active", payment: "paid", readiness: "not-ready" })
      .set(adminAuth());
    expect(paidOnly.body).toHaveLength(1);

    const moved = await request(app)
      .patch("/admin/orders/143")
      .set(adminAuth())
      .send({ past: true });
    expect(moved.status).toBe(200);
    expect(moved.body.past).toBe(true);

    const active = await request(app)
      .get("/admin/orders")
      .query({ status: "active" })
      .set(adminAuth());
    expect(active.body).toHaveLength(0);

    const past = await request(app).get("/admin/orders").query({ status: "past" }).set(adminAuth());
    expect(past.body).toHaveLength(1);

    const blocked = await request(app)
      .patch("/admin/orders/143")
      .set(adminAuth())
      .send({ ready: true });
    expect(blocked.status).toBe(409);
  });
});

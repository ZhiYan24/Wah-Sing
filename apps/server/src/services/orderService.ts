import {
  customerOrder,
  customerOrderLine,
  menuCategory,
  menuItem,
  menuItemPrice,
} from "@wahsing/db/schema";
import { and, asc, desc, eq, inArray } from "drizzle-orm";

import { db } from "../lib/db.ts";
import { HttpError } from "../middlewares/errorHandler.ts";

const PREPARATIONS = new Set(["Soft", "Regular", "Well done"]);

export interface CreateOrderLineRequest {
  itemId: number;
  priceId: number;
  quantity: number;
  instructions: string;
  preparation: "Soft" | "Regular" | "Well done" | null;
}

export interface CreateOrderRequest {
  customerName: string;
  lines: CreateOrderLineRequest[];
}

export interface UpdateOrderRequest {
  paid?: boolean;
  ready?: boolean;
  past?: boolean;
}

export interface OrderLineResponse {
  name: string;
  quantity: number;
  priceLabel: string | null;
  preparation: string | null;
  instructions: string;
  unitPriceCents: number;
}

export interface OrderResponse {
  orderNumber: number;
  customerName: string;
  subtotalCents: number;
  submittedAt: string;
  paid: boolean;
  ready: boolean;
  past: boolean;
  lines: OrderLineResponse[];
}

type OrderRow = typeof customerOrder.$inferSelect;
type OrderLineRow = typeof customerOrderLine.$inferSelect;

function toLineResponse(line: OrderLineRow): OrderLineResponse {
  return {
    name: line.name,
    quantity: line.quantity,
    priceLabel: line.priceLabel,
    preparation: line.preparation,
    instructions: line.instructions,
    unitPriceCents: line.unitPriceCents,
  };
}

function toOrderResponse(order: OrderRow, lines: OrderLineRow[]): OrderResponse {
  return {
    orderNumber: order.orderNumber,
    customerName: order.customerName,
    subtotalCents: order.subtotalCents,
    submittedAt: order.submittedAt.toISOString(),
    paid: order.paid,
    ready: order.ready,
    past: order.past,
    lines: lines.map(toLineResponse),
  };
}

async function linesForOrders(orderIds: number[]) {
  if (orderIds.length === 0) {
    return [];
  }
  return db
    .select()
    .from(customerOrderLine)
    .where(inArray(customerOrderLine.orderId, orderIds))
    .orderBy(asc(customerOrderLine.position), asc(customerOrderLine.id));
}

export const orderService = {
  async createOrder(input: CreateOrderRequest): Promise<OrderResponse> {
    const customerName = input.customerName.trim();
    if (!customerName) {
      throw new HttpError(400, "Customer name is required.");
    }
    if (input.lines.length === 0) {
      throw new HttpError(400, "Your cart is empty.");
    }

    const resolved: Array<Omit<OrderLineRow, "id" | "orderId">> = [];
    for (const [position, line] of input.lines.entries()) {
      if (!Number.isInteger(line.quantity) || line.quantity < 1) {
        throw new HttpError(400, "Quantity must be at least 1.");
      }

      const [row] = await db
        .select({
          itemName: menuItem.name,
          categoryName: menuCategory.name,
          label: menuItemPrice.label,
          priceCents: menuItemPrice.priceCents,
        })
        .from(menuItemPrice)
        .innerJoin(menuItem, eq(menuItem.id, menuItemPrice.menuItemId))
        .innerJoin(menuCategory, eq(menuCategory.id, menuItem.categoryId))
        .where(and(eq(menuItemPrice.id, line.priceId), eq(menuItem.id, line.itemId)));

      if (!row || row.priceCents == null) {
        throw new HttpError(400, "One or more items cannot be ordered yet.");
      }

      const preparation =
        row.categoryName === "Extras"
          ? null
          : line.preparation && PREPARATIONS.has(line.preparation)
            ? line.preparation
            : "Regular";

      resolved.push({
        position,
        name: row.itemName,
        quantity: line.quantity,
        priceLabel: row.label,
        preparation,
        instructions: line.instructions.trim(),
        unitPriceCents: row.priceCents,
      });
    }

    const subtotalCents = resolved.reduce(
      (sum, line) => sum + line.unitPriceCents * line.quantity,
      0,
    );
    const submittedAt = new Date();

    return db.transaction(async (tx) => {
      const [order] = await tx
        .insert(customerOrder)
        .values({
          customerName,
          subtotalCents,
          submittedAt,
        })
        .returning();
      if (!order) {
        throw new HttpError(500, "Order was not saved.");
      }

      const lines = await tx
        .insert(customerOrderLine)
        .values(resolved.map((line) => ({ ...line, orderId: order.id })))
        .returning();

      return toOrderResponse(
        order,
        lines.sort((left, right) => left.position - right.position),
      );
    });
  },

  async listOrders(query: {
    status: "active" | "past";
    payment?: "paid" | "unpaid";
    readiness?: "ready" | "not-ready";
  }): Promise<OrderResponse[]> {
    const filters = [eq(customerOrder.past, query.status === "past")];
    if (query.status === "active") {
      if (query.payment === "paid") {
        filters.push(eq(customerOrder.paid, true));
      }
      if (query.payment === "unpaid") {
        filters.push(eq(customerOrder.paid, false));
      }
      if (query.readiness === "ready") {
        filters.push(eq(customerOrder.ready, true));
      }
      if (query.readiness === "not-ready") {
        filters.push(eq(customerOrder.ready, false));
      }
    }

    const orders = await db
      .select()
      .from(customerOrder)
      .where(and(...filters))
      .orderBy(desc(customerOrder.submittedAt), desc(customerOrder.orderNumber));

    const lines = await linesForOrders(orders.map((order) => order.id));
    const linesByOrder = new Map<number, OrderLineRow[]>();
    for (const line of lines) {
      const list = linesByOrder.get(line.orderId) ?? [];
      list.push(line);
      linesByOrder.set(line.orderId, list);
    }

    return orders.map((order) => toOrderResponse(order, linesByOrder.get(order.id) ?? []));
  },

  async updateOrder(orderNumber: number, input: UpdateOrderRequest): Promise<OrderResponse> {
    const [existing] = await db
      .select()
      .from(customerOrder)
      .where(eq(customerOrder.orderNumber, orderNumber));
    if (!existing) {
      throw new HttpError(404, "Order not found.");
    }
    if (existing.past) {
      throw new HttpError(409, "Past orders cannot be changed.");
    }
    if (input.past === false) {
      throw new HttpError(400, "Past orders cannot be moved back to Active.");
    }
    if (input.paid === undefined && input.ready === undefined && input.past === undefined) {
      throw new HttpError(400, "Nothing to update.");
    }

    const [updated] = await db
      .update(customerOrder)
      .set({
        ...(input.paid !== undefined ? { paid: input.paid } : {}),
        ...(input.ready !== undefined ? { ready: input.ready } : {}),
        ...(input.past !== undefined ? { past: input.past } : {}),
      })
      .where(eq(customerOrder.id, existing.id))
      .returning();
    if (!updated) {
      throw new HttpError(500, "Order was not updated.");
    }

    const lines = await linesForOrders([updated.id]);
    return toOrderResponse(updated, lines);
  },
};

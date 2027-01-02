import { http, HttpResponse } from "msw";

import { API_URL } from "../fixtures.ts";

export let session: ReturnType<typeof import("../fixtures.ts").userSession> | null = null;
export let adminUsers: Array<{
  id: string;
  name: string;
}> = [];
export let menu: unknown[] = [];
export let orders: Array<{
  orderNumber: number;
  customerName: string;
  subtotalCents: number;
  submittedAt: string;
  paid: boolean;
  ready: boolean;
  past: boolean;
  lines: Array<{
    name: string;
    quantity: number;
    priceLabel: string | null;
    preparation: string | null;
    instructions: string;
    unitPriceCents: number;
  }>;
}> = [];

let nextOrderNumber = 143;

export function setSession(next: typeof session) {
  session = next;
}

export function setAdminUsers(next: typeof adminUsers) {
  adminUsers = next;
}

export function setMenu(next: typeof menu) {
  menu = next;
}

export function setOrders(next: typeof orders) {
  orders = next;
  nextOrderNumber = Math.max(143, ...next.map((order) => order.orderNumber + 1));
}

export const handlers = [
  http.get(`${API_URL}/api/auth/*`, () => {
    return HttpResponse.json(session);
  }),
  http.post(`${API_URL}/api/auth/*`, () => {
    return HttpResponse.json(session);
  }),
  http.get(`${API_URL}/admin/users`, () => {
    return HttpResponse.json(adminUsers);
  }),
  http.get(`${API_URL}/menu`, () => {
    return HttpResponse.json(menu);
  }),
  http.post(`${API_URL}/orders`, async ({ request }) => {
    const body = (await request.json()) as {
      customerName: string;
      lines: Array<{
        itemId: number;
        priceId: number;
        quantity: number;
        instructions: string;
        preparation: string | null;
      }>;
    };
    const customerName = body.customerName.trim();
    if (!customerName) {
      return HttpResponse.json({ message: "Customer name is required." }, { status: 400 });
    }
    const lines = body.lines.map((line) => {
      const item = findMenuItem(line.itemId);
      const price = item?.prices.find((entry) => entry.id === line.priceId);
      return {
        name: item?.name ?? "Item",
        quantity: line.quantity,
        priceLabel: price?.label ?? null,
        preparation: line.preparation,
        instructions: line.instructions,
        unitPriceCents: price?.priceCents ?? 0,
      };
    });
    const order = {
      orderNumber: nextOrderNumber,
      customerName,
      subtotalCents: lines.reduce((sum, line) => sum + line.unitPriceCents * line.quantity, 0),
      submittedAt: new Date().toISOString(),
      paid: false,
      ready: false,
      past: false,
      lines,
    };
    nextOrderNumber += 1;
    orders = [order, ...orders];
    return HttpResponse.json(order, { status: 201 });
  }),
  http.get(`${API_URL}/admin/orders`, ({ request }) => {
    const url = new URL(request.url);
    const status = url.searchParams.get("status") ?? "active";
    const payment = url.searchParams.get("payment");
    const readiness = url.searchParams.get("readiness");
    const listed = orders.filter((order) => {
      if (status === "past" ? !order.past : order.past) {
        return false;
      }
      if (status === "active" && payment === "paid" && !order.paid) {
        return false;
      }
      if (status === "active" && payment === "unpaid" && order.paid) {
        return false;
      }
      if (status === "active" && readiness === "ready" && !order.ready) {
        return false;
      }
      if (status === "active" && readiness === "not-ready" && order.ready) {
        return false;
      }
      return true;
    });
    return HttpResponse.json(listed);
  }),
  http.patch(`${API_URL}/admin/orders/:orderNumber`, async ({ params, request }) => {
    const orderNumber = Number(params.orderNumber);
    const body = (await request.json()) as { paid?: boolean; ready?: boolean; past?: boolean };
    const current = orders.find((order) => order.orderNumber === orderNumber);
    if (!current) {
      return HttpResponse.json({ message: "Order not found." }, { status: 404 });
    }
    if (current.past) {
      return HttpResponse.json({ message: "Past orders cannot be changed." }, { status: 409 });
    }
    const updated = {
      ...current,
      paid: body.paid ?? current.paid,
      ready: body.ready ?? current.ready,
      past: body.past ?? current.past,
    };
    orders = orders.map((order) => (order.orderNumber === orderNumber ? updated : order));
    return HttpResponse.json(updated);
  }),
];

function findMenuItem(itemId: number) {
  for (const category of menu as Array<{
    items: Array<{
      id: number;
      name: string;
      prices: Array<{ id: number; label: string | null; priceCents: number | null }>;
    }>;
  }>) {
    const item = category.items.find((entry) => entry.id === itemId);
    if (item) {
      return item;
    }
  }
  return null;
}

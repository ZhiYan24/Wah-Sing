import type { components } from "@wahsing/server/build/swagger";

export type StaffOrder = components["schemas"]["OrderResponse"];
export type StaffOrderLine = components["schemas"]["OrderLineResponse"];

export type OrderMode = "active" | "past";
export type PaymentFilter = "any" | "paid" | "unpaid";
export type ReadinessFilter = "any" | "ready" | "not-ready";

export function formatOrderTimestamp(iso: string) {
  const date = new Date(iso);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const hours24 = date.getHours();
  const suffix = hours24 >= 12 ? "PM" : "AM";
  const hours = hours24 % 12 || 12;
  return `${month}/${day}, ${hours}:${minutes}${suffix}`;
}

export function orderLineDetails(line: StaffOrderLine) {
  return [line.priceLabel, line.preparation, line.instructions].filter((value): value is string =>
    Boolean(value && value.trim()),
  );
}

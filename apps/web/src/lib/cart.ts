import { fetchClient } from "@/lib/apiClient";
import type { MenuItem, MenuItemPrice } from "@/lib/menu";

export const PREPARATIONS = ["Soft", "Regular", "Well done"] as const;
export type Preparation = (typeof PREPARATIONS)[number];

export type CartLine = {
  id: string;
  itemId: number;
  name: string;
  isSpicy: boolean;
  categoryName: string;
  prices: MenuItemPrice[];
  priceId: number;
  quantity: number;
  instructions: string;
  preparation: Preparation | null;
};

export type SubmittedOrder = {
  orderNumber: number;
  customerName: string;
  lines: CartLine[];
  subtotalCents: number;
  submittedAt: string;
};

const CART_KEY = "wahsing-cart";
const ORDER_KEY = "wahsing-last-order";

export function selectedPrice(line: CartLine) {
  return line.prices.find((price) => price.id === line.priceId) ?? null;
}

export function lineUnitCents(line: CartLine) {
  return selectedPrice(line)?.priceCents ?? 0;
}

export function lineTotalCents(line: CartLine) {
  return lineUnitCents(line) * line.quantity;
}

export function cartSubtotalCents(lines: CartLine[]) {
  return lines.reduce((sum, line) => sum + lineTotalCents(line), 0);
}

export function cartItemCount(lines: CartLine[]) {
  return lines.reduce((sum, line) => sum + line.quantity, 0);
}

export function lineFromItem(
  item: MenuItem,
  price: MenuItemPrice,
  quantity: number,
  instructions: string,
  categoryName: string,
  preparation: Preparation | null,
): CartLine {
  return {
    id: crypto.randomUUID(),
    itemId: item.id,
    name: item.name,
    isSpicy: item.isSpicy,
    categoryName,
    prices: item.prices,
    priceId: price.id,
    quantity,
    instructions: instructions.trim(),
    preparation,
  };
}

export function itemFromLine(line: CartLine): MenuItem {
  return {
    id: line.itemId,
    name: line.name,
    isSpicy: line.isSpicy,
    prices: line.prices,
  };
}

export function displayedPreparation(line: CartLine): Preparation | null {
  if (line.categoryName === "Extras") {
    return null;
  }
  return line.preparation ?? "Regular";
}

export function loadCart(): CartLine[] {
  return (readJson<CartLine[]>(CART_KEY) ?? []).map(normalizeLine);
}

function normalizeLine(line: CartLine): CartLine {
  return {
    ...line,
    instructions: line.instructions ?? "",
    preparation: displayedPreparation(line),
  };
}

export function saveCart(lines: CartLine[]) {
  localStorage.setItem(CART_KEY, JSON.stringify(lines));
}

export function loadSubmittedOrder(): SubmittedOrder | null {
  return readJson<SubmittedOrder>(ORDER_KEY);
}

export async function submitOrder(
  lines: CartLine[],
  customerName: string,
): Promise<SubmittedOrder> {
  const trimmedName = customerName.trim();
  if (!trimmedName) {
    throw new Error("Customer name is required.");
  }
  if (lines.length === 0) {
    throw new Error("Your cart is empty.");
  }
  if (lines.some((line) => selectedPrice(line)?.priceCents == null)) {
    throw new Error("One or more items cannot be ordered yet.");
  }

  const { data, error } = await fetchClient.POST("/orders", {
    body: {
      customerName: trimmedName,
      lines: lines.map((line) => ({
        itemId: line.itemId,
        priceId: line.priceId,
        quantity: line.quantity,
        instructions: line.instructions,
        preparation: displayedPreparation(line),
      })),
    },
  });
  if (error || !data) {
    throw new Error("The order could not be placed.");
  }

  const order: SubmittedOrder = {
    orderNumber: data.orderNumber,
    customerName: data.customerName,
    lines,
    subtotalCents: data.subtotalCents,
    submittedAt: data.submittedAt,
  };
  sessionStorage.setItem(ORDER_KEY, JSON.stringify(order));
  return order;
}

function readJson<T>(key: string): T | null {
  try {
    const raw = key === ORDER_KEY ? sessionStorage.getItem(key) : localStorage.getItem(key);
    if (!raw) {
      return null;
    }
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

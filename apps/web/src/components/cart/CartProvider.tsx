import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

import {
  cartItemCount,
  cartSubtotalCents,
  lineFromItem,
  loadCart,
  loadSubmittedOrder,
  saveCart,
  submitOrder,
  type CartLine,
  type Preparation,
  type SubmittedOrder,
} from "@/lib/cart";
import type { MenuItem, MenuItemPrice } from "@/lib/menu";

type CartContextValue = {
  lines: CartLine[];
  itemCount: number;
  subtotalCents: number;
  lastOrder: SubmittedOrder | null;
  addItem: (
    item: MenuItem,
    price: MenuItemPrice,
    quantity: number,
    instructions: string,
    categoryName: string,
    preparation: Preparation | null,
  ) => void;
  setQuantity: (lineId: string, quantity: number) => void;
  updateLine: (
    lineId: string,
    price: MenuItemPrice,
    instructions: string,
    preparation: Preparation | null,
  ) => void;
  removeLine: (lineId: string) => void;
  placeOrder: (customerName: string) => Promise<SubmittedOrder>;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(() => loadCart());
  const [lastOrder, setLastOrder] = useState<SubmittedOrder | null>(() => loadSubmittedOrder());

  const value = useMemo<CartContextValue>(() => {
    function commit(next: CartLine[]) {
      setLines(next);
      saveCart(next);
    }

    return {
      lines,
      itemCount: cartItemCount(lines),
      subtotalCents: cartSubtotalCents(lines),
      lastOrder,
      addItem(item, price, quantity, instructions, categoryName, preparation) {
        const trimmed = instructions.trim();
        const resolvedPreparation = categoryName === "Extras" ? null : (preparation ?? "Regular");
        const existing = lines.find(
          (line) =>
            line.itemId === item.id &&
            line.priceId === price.id &&
            line.instructions === trimmed &&
            line.preparation === resolvedPreparation,
        );
        if (existing) {
          commit(
            lines.map((line) =>
              line.id === existing.id ? { ...line, quantity: line.quantity + quantity } : line,
            ),
          );
          return;
        }
        commit([
          ...lines,
          lineFromItem(item, price, quantity, trimmed, categoryName, resolvedPreparation),
        ]);
      },
      setQuantity(lineId, quantity) {
        commit(
          lines.map((line) =>
            line.id === lineId ? { ...line, quantity: Math.max(1, quantity) } : line,
          ),
        );
      },
      updateLine(lineId, price, instructions, preparation) {
        commit(
          lines.map((line) =>
            line.id === lineId
              ? {
                  ...line,
                  priceId: price.id,
                  instructions: instructions.trim(),
                  preparation: line.categoryName === "Extras" ? null : (preparation ?? "Regular"),
                }
              : line,
          ),
        );
      },
      removeLine(lineId) {
        commit(lines.filter((line) => line.id !== lineId));
      },
      async placeOrder(customerName: string) {
        const order = await submitOrder(lines, customerName);
        commit([]);
        setLastOrder(order);
        return order;
      },
    };
  }, [lastOrder, lines]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const cart = useContext(CartContext);
  if (!cart) {
    throw new Error("useCart must be used within CartProvider.");
  }
  return cart;
}

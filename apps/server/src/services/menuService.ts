import { menuCategory, menuItem, menuItemPrice } from "@wahsing/db/schema";
import { asc } from "drizzle-orm";

import { db } from "../lib/db.ts";

export interface MenuItemPriceResponse {
  id: number;
  label: string | null;
  priceCents: number | null;
}

export interface MenuItemResponse {
  id: number;
  name: string;
  isSpicy: boolean;
  prices: MenuItemPriceResponse[];
}

export interface MenuCategoryResponse {
  id: number;
  name: string;
  note: string | null;
  items: MenuItemResponse[];
}

export const menuService = {
  /**
   * The full menu in stored order: category, then item, then price.
   */
  async getMenu(): Promise<MenuCategoryResponse[]> {
    const categories = await db.select().from(menuCategory).orderBy(asc(menuCategory.id));
    const items = await db.select().from(menuItem).orderBy(asc(menuItem.id));
    const prices = await db.select().from(menuItemPrice).orderBy(asc(menuItemPrice.id));

    const pricesByItem = new Map<number, MenuItemPriceResponse[]>();
    for (const price of prices) {
      const list = pricesByItem.get(price.menuItemId) ?? [];
      list.push({
        id: price.id,
        label: price.label,
        priceCents: price.priceCents,
      });
      pricesByItem.set(price.menuItemId, list);
    }

    const itemsByCategory = new Map<number, MenuItemResponse[]>();
    for (const item of items) {
      const list = itemsByCategory.get(item.categoryId) ?? [];
      list.push({
        id: item.id,
        name: item.name,
        isSpicy: item.isSpicy,
        prices: pricesByItem.get(item.id) ?? [],
      });
      itemsByCategory.set(item.categoryId, list);
    }

    return categories.map((category) => ({
      id: category.id,
      name: category.name,
      note: category.note,
      items: itemsByCategory.get(category.id) ?? [],
    }));
  },
};

import type { components } from "@wahsing/server/build/swagger";

export type MenuCategory = components["schemas"]["MenuCategoryResponse"];
export type MenuItem = components["schemas"]["MenuItemResponse"];
export type MenuItemPrice = components["schemas"]["MenuItemPriceResponse"];

export function formatCents(cents: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}

export function rowPriceText(prices: Array<{ priceCents: number | null }>) {
  if (prices.length > 1) {
    return "Show details";
  }
  const only = prices[0];
  if (!only) {
    return null;
  }
  if (only.priceCents == null) {
    return "Seasonal";
  }
  return formatCents(only.priceCents);
}

export function priceAmount(price: { priceCents: number | null }) {
  if (price.priceCents == null) {
    return "Seasonal";
  }
  return formatCents(price.priceCents);
}

export function filterMenu(categories: MenuCategory[], query: string) {
  const keyword = query.trim().toLowerCase();
  if (!keyword) {
    return categories;
  }

  return categories.flatMap((category) => {
    const categoryMatches = category.name.toLowerCase().includes(keyword);
    const items = categoryMatches
      ? category.items
      : category.items.filter((item) => itemMatchesKeyword(item, keyword));
    return items.length > 0 ? [{ ...category, items }] : [];
  });
}

function itemMatchesKeyword(item: MenuItem, keyword: string) {
  if (item.name.toLowerCase().includes(keyword)) {
    return true;
  }
  return item.isSpicy && isSpicyKeyword(keyword);
}

function isSpicyKeyword(keyword: string) {
  return keyword === "spicy" || keyword === "hot and spicy" || keyword === "hot & spicy";
}

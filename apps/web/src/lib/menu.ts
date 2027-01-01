import type { components } from "@wahsing/server/build/swagger";

import { isSpicySearch, translateCategoryName, translateItemName } from "@/lib/translate";
import type { Language } from "@/lib/uiText";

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

export function filterMenu(categories: MenuCategory[], query: string, language: Language = "en") {
  const keyword = language === "en" ? query.trim().toLowerCase() : query.trim();
  if (!keyword) {
    return categories;
  }

  return categories.flatMap((category) => {
    const displayedCategory = translateCategoryName(category.name, language);
    const categoryHaystack =
      language === "en" ? displayedCategory.toLowerCase() : displayedCategory;
    const categoryMatches = categoryHaystack.includes(keyword);
    const items = categoryMatches
      ? category.items
      : category.items.filter((item) => itemMatchesKeyword(item, keyword, language));
    return items.length > 0 ? [{ ...category, items }] : [];
  });
}

function itemMatchesKeyword(item: MenuItem, keyword: string, language: Language) {
  const displayedName = translateItemName(item.name, language);
  const nameHaystack = language === "en" ? displayedName.toLowerCase() : displayedName;
  if (nameHaystack.includes(keyword)) {
    return true;
  }
  return item.isSpicy && isSpicySearch(keyword, language);
}

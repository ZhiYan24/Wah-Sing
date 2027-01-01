import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { translatePriceLabel } from "@/lib/translate";

type MenuFile = Array<{
  items: Array<{ prices: Array<{ label: string | null }> }>;
}>;

const menuPath = join(
  dirname(fileURLToPath(import.meta.url)),
  "../../../packages/db/data/menu.json",
);
const menu = JSON.parse(readFileSync(menuPath, "utf8")) as MenuFile;
const labels = [
  ...new Set(
    menu.flatMap((category) =>
      category.items.flatMap((item) =>
        item.prices.map((price) => price.label).filter((label): label is string => Boolean(label)),
      ),
    ),
  ),
];

describe("price label translations", () => {
  it("translates every menu price label into Chinese", () => {
    for (const label of labels) {
      const hant = translatePriceLabel(label, "zh-Hant");
      const hans = translatePriceLabel(label, "zh-Hans");
      expect(hant).not.toBe(label);
      expect(hans).not.toBe(label);
      expect(hant).not.toMatch(/[A-Za-z]/);
      expect(hans).not.toMatch(/[A-Za-z]/);
    }
  });
});

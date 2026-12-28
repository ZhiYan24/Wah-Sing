/**
 * Seed users and menu for local development.
 *
 * Run: bun run db:seed
 */
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { sql } from "drizzle-orm";
import { getGeneratorsFunctions, seed } from "drizzle-seed";

import { createDb } from "./index.ts";
import { user } from "./schema/auth.ts";
import { menuCategory, menuItem, menuItemPrice } from "./schema/menu.ts";

const schema = { user };

const SEED = 42;
const USER_COUNT = 8;

// Menu types
type MenuPrice = {
  label: string | null;
  priceCents: number | null;
};

type MenuItemInput = {
  name: string;
  isSpicy: boolean;
  prices: MenuPrice[];
};

type MenuCategoryInput = {
  name: string;
  note: string | null;
  items: MenuItemInput[];
};

function validateMenu(menu: MenuCategoryInput[]) {
  const seen = new Set<string>();
  for (const category of menu) {
    if (!category.name) {
      throw new Error("Menu category has no name.");
    }
    for (const item of category.items) {
      if (!item.name) {
        throw new Error(`${category.name}: menu item has no name.`);
      }
      const key = `${category.name}:${item.name}`;
      if (seen.has(key)) {
        throw new Error(`${category.name}: menu item "${item.name}" is duplicated.`);
      }
      seen.add(key);
      for (const price of item.prices) {
        if (price.priceCents === null && price.label !== "Seasonal Price") {
          throw new Error(
            `${category.name}: menu item "${item.name}" has null price without Seasonal Price label.`,
          );
        }
        if (price.priceCents !== null && price.priceCents <= 0) {
          throw new Error(`${category.name}: menu item "${item.name}" has invalid price.`);
        }
      }
    }
  }
}

async function seedMenu(db: ReturnType<typeof createDb>, menu: MenuCategoryInput[]) {
  validateMenu(menu);

  await db.transaction(async (transaction) => {
    await transaction.delete(menuItemPrice);
    await transaction.delete(menuItem);
    await transaction.delete(menuCategory);

    const insertedCategories = await transaction
      .insert(menuCategory)
      .values(menu.map(({ name, note }) => ({ name, note })))
      .returning({ id: menuCategory.id, name: menuCategory.name });
    const categoryIds = new Map(insertedCategories.map(({ id, name }) => [name, id]));

    const sourceItems = menu.flatMap((category) => {
      const categoryId = categoryIds.get(category.name);
      if (categoryId === undefined) {
        throw new Error(`Inserted category "${category.name}" could not be resolved.`);
      }
      return category.items.map((item) => ({
        categoryId,
        name: item.name,
        isSpicy: item.isSpicy,
        source: item,
      }));
    });

    const insertedItems = await transaction
      .insert(menuItem)
      .values(
        sourceItems.map(({ categoryId, name, isSpicy }) => ({
          categoryId,
          name,
          isSpicy,
        })),
      )
      .returning({ id: menuItem.id, categoryId: menuItem.categoryId, name: menuItem.name });
    const itemIds = new Map(
      insertedItems.map(({ id, categoryId, name }) => [`${categoryId}:${name}`, id]),
    );

    const priceRows = sourceItems.flatMap(({ categoryId, name, source }) => {
      const menuItemId = itemIds.get(`${categoryId}:${name}`);
      if (menuItemId === undefined) {
        throw new Error(`Inserted menu item "${name}" could not be resolved.`);
      }
      return source.prices.map(({ label, priceCents }) => ({
        menuItemId,
        label,
        priceCents,
      }));
    });

    await transaction.insert(menuItemPrice).values(priceRows);
  });
}

async function resetDatabase(db: ReturnType<typeof createDb>) {
  // Drop all data from tables
  await db.delete(menuItemPrice);
  await db.delete(menuItem);
  await db.delete(menuCategory);
  await db.delete(user);

  // Reset sequences so IDs start from 1 (only for tables with serial IDs)
  await db.execute(sql`ALTER SEQUENCE IF EXISTS menu_category_id_seq RESTART WITH 1`);
  await db.execute(sql`ALTER SEQUENCE IF EXISTS menu_item_id_seq RESTART WITH 1`);
  await db.execute(sql`ALTER SEQUENCE IF EXISTS menu_item_price_id_seq RESTART WITH 1`);

  console.log("Database reset complete.");
}

async function main() {
  const databaseUrl = process.env["DATABASE_URL"];
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required");
  }

  const db = createDb(databaseUrl);

  // Reset database - drop all data and reset sequences
  await resetDatabase(db);

  // Seed users

  const emailGen = getGeneratorsFunctions().email();
  emailGen.init({ count: USER_COUNT, seed: SEED });
  const emails = Array.from({ length: USER_COUNT }, () => emailGen.generate());
  await seed(db, schema, { count: USER_COUNT, seed: SEED }).refine((f) => ({
    user: {
      count: USER_COUNT,
      columns: {
        id: f.uuid(),
        name: f.fullName(),
        email: f.valuesFromArray({ values: emails, isUnique: true }),
        emailVerified: f.default({ defaultValue: false }),
        image: f.default({ defaultValue: null }),
        createdAt: f.timestamp(),
        updatedAt: f.timestamp(),
      },
    },
  }));

  console.log(`Seeded ${USER_COUNT} users.`);

  // Seed menu
  const menuPath = fileURLToPath(new URL("../data/menu.json", import.meta.url));
  if (!existsSync(menuPath)) {
    throw new Error(`Menu JSON not found at ${menuPath}`);
  }
  const menu: MenuCategoryInput[] = JSON.parse(readFileSync(menuPath, "utf-8"));
  await seedMenu(db, menu);

  const itemCount = menu.reduce((count, category) => count + category.items.length, 0);
  console.log(`Seeded ${itemCount} menu items across ${menu.length} categories.`);

  await db.$client.end();
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});

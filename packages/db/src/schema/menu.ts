import { sql } from "drizzle-orm";
import { boolean, check, integer, pgTable, serial, text } from "drizzle-orm/pg-core";

export const menuCategory = pgTable("menu_category", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  note: text("note"),
});

export const menuItem = pgTable("menu_item", {
  id: serial("id").primaryKey(),
  categoryId: integer("category_id")
    .notNull()
    .references(() => menuCategory.id),
  name: text("name").notNull(),
  isSpicy: boolean("is_spicy").notNull().default(false),
});

export const menuItemPrice = pgTable(
  "menu_item_price",
  {
    id: serial("id").primaryKey(),
    menuItemId: integer("menu_item_id")
      .notNull()
      .references(() => menuItem.id),
    label: text("label"),
    priceCents: integer("price_cents"),
  },
  (table) => [
    check(
      "menu_item_price_has_price_or_seasonal",
      sql`${table.priceCents} > 0 OR ${table.label} = 'Seasonal Price'`,
    ),
  ],
);

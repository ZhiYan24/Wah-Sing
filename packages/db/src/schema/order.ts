import { sql } from "drizzle-orm";
import { boolean, integer, pgTable, serial, text, timestamp, unique } from "drizzle-orm/pg-core";

export const customerOrder = pgTable(
  "customer_order",
  {
    id: serial("id").primaryKey(),
    orderNumber: integer("order_number")
      .notNull()
      .default(sql`nextval('customer_order_number_seq')`),
    customerName: text("customer_name").notNull(),
    subtotalCents: integer("subtotal_cents").notNull(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }).notNull(),
    paid: boolean("paid").notNull().default(false),
    ready: boolean("ready").notNull().default(false),
    past: boolean("past").notNull().default(false),
  },
  (table) => [unique("customer_order_order_number_unique").on(table.orderNumber)],
);

export const customerOrderLine = pgTable("customer_order_line", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id")
    .notNull()
    .references(() => customerOrder.id, { onDelete: "cascade" }),
  position: integer("position").notNull(),
  name: text("name").notNull(),
  quantity: integer("quantity").notNull(),
  priceLabel: text("price_label"),
  preparation: text("preparation"),
  instructions: text("instructions").notNull().default(""),
  unitPriceCents: integer("unit_price_cents").notNull(),
});

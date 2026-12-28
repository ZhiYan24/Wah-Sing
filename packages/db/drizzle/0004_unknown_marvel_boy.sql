ALTER TABLE "menu_item_price" ALTER COLUMN "price_cents" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "menu_category" ADD COLUMN "note" text;--> statement-breakpoint
ALTER TABLE "menu_item_price" DROP CONSTRAINT IF EXISTS "menu_item_price_amount_nonnegative";--> statement-breakpoint
ALTER TABLE "menu_item_price" DROP CONSTRAINT IF EXISTS "menu_item_price_has_label_or_amount";--> statement-breakpoint
ALTER TABLE "menu_item_price" ADD CONSTRAINT "menu_item_price_has_price_or_seasonal" CHECK ("menu_item_price"."price_cents" > 0 OR "menu_item_price"."label" = 'Seasonal Price');
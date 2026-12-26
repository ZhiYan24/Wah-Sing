CREATE TABLE "menu_category" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "menu_item" (
	"id" serial PRIMARY KEY NOT NULL,
	"category_id" integer NOT NULL,
	"name" text NOT NULL,
	"is_spicy" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "menu_item" ADD CONSTRAINT "menu_item_category_id_menu_category_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."menu_category"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE TABLE "menu_item_price" (
	"id" serial PRIMARY KEY NOT NULL,
	"menu_item_id" integer NOT NULL,
	"label" text,
	"price_cents" integer NOT NULL,
	CONSTRAINT "menu_item_price_amount_nonnegative" CHECK ("menu_item_price"."price_cents" >= 0)
);
--> statement-breakpoint
ALTER TABLE "menu_item_price" ADD CONSTRAINT "menu_item_price_menu_item_id_menu_item_id_fk" FOREIGN KEY ("menu_item_id") REFERENCES "public"."menu_item"("id") ON DELETE no action ON UPDATE no action;
CREATE SEQUENCE "customer_order_number_seq" START WITH 143 INCREMENT BY 1;--> statement-breakpoint
CREATE TABLE "customer_order" (
	"id" serial PRIMARY KEY NOT NULL,
	"order_number" integer DEFAULT nextval('customer_order_number_seq') NOT NULL,
	"customer_name" text NOT NULL,
	"subtotal_cents" integer NOT NULL,
	"submitted_at" timestamp with time zone NOT NULL,
	"paid" boolean DEFAULT false NOT NULL,
	"ready" boolean DEFAULT false NOT NULL,
	"past" boolean DEFAULT false NOT NULL,
	CONSTRAINT "customer_order_order_number_unique" UNIQUE("order_number")
);
--> statement-breakpoint
CREATE TABLE "customer_order_line" (
	"id" serial PRIMARY KEY NOT NULL,
	"order_id" integer NOT NULL,
	"position" integer NOT NULL,
	"name" text NOT NULL,
	"quantity" integer NOT NULL,
	"price_label" text,
	"preparation" text,
	"instructions" text DEFAULT '' NOT NULL,
	"unit_price_cents" integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE "customer_order_line" ADD CONSTRAINT "customer_order_line_order_id_customer_order_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."customer_order"("id") ON DELETE cascade ON UPDATE no action;
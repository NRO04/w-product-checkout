CREATE TYPE "delivery_status" AS ENUM('PENDING', 'CONFIRMED', 'CANCELLED');--> statement-breakpoint
CREATE TYPE "transaction_status" AS ENUM('PENDING', 'APPROVED', 'DECLINED', 'VOIDED', 'ERROR');--> statement-breakpoint
CREATE TABLE "customers" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7(),
	"full_name" text NOT NULL,
	"email" text NOT NULL UNIQUE,
	"phone_number" text NOT NULL,
	"legal_id_type" text,
	"legal_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "customers_email_lowercase" CHECK ("email" = lower("email"))
);
--> statement-breakpoint
CREATE TABLE "deliveries" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7(),
	"transaction_id" uuid NOT NULL UNIQUE,
	"status" "delivery_status" DEFAULT 'PENDING'::"delivery_status" NOT NULL,
	"recipient_name" text NOT NULL,
	"phone_number" text NOT NULL,
	"address_line_1" text NOT NULL,
	"address_line_2" text,
	"city" text NOT NULL,
	"region" text NOT NULL,
	"country" char(2) DEFAULT 'CO' NOT NULL,
	"postal_code" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7(),
	"sku" text NOT NULL UNIQUE,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"image_url" text NOT NULL,
	"price_in_cents" bigint NOT NULL,
	"currency" char(3) DEFAULT 'COP' NOT NULL,
	"stock" integer NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "products_price_in_cents_positive" CHECK ("price_in_cents" > 0),
	CONSTRAINT "products_stock_not_negative" CHECK ("stock" >= 0)
);
--> statement-breakpoint
CREATE TABLE "transactions" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7(),
	"customer_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"idempotency_key" uuid NOT NULL UNIQUE,
	"reference" text NOT NULL UNIQUE,
	"gateway_transaction_id" text UNIQUE,
	"status" "transaction_status" DEFAULT 'PENDING'::"transaction_status" NOT NULL,
	"status_reason" text,
	"quantity" integer NOT NULL,
	"currency" char(3) NOT NULL,
	"unit_price_in_cents" bigint NOT NULL,
	"base_fee_in_cents" bigint NOT NULL,
	"delivery_fee_in_cents" bigint NOT NULL,
	"total_amount_in_cents" bigint NOT NULL,
	"installments" integer DEFAULT 1 NOT NULL,
	"card_brand" text NOT NULL,
	"card_last_four" text NOT NULL,
	"finalized_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "transactions_quantity_positive" CHECK ("quantity" > 0),
	CONSTRAINT "transactions_installments_positive" CHECK ("installments" > 0),
	CONSTRAINT "transactions_amounts_not_negative" CHECK ("unit_price_in_cents" >= 0 and "base_fee_in_cents" >= 0 and "delivery_fee_in_cents" >= 0),
	CONSTRAINT "transactions_total_amount_matches" CHECK ("total_amount_in_cents" = "unit_price_in_cents" * "quantity" + "base_fee_in_cents" + "delivery_fee_in_cents"),
	CONSTRAINT "transactions_card_last_four_digits" CHECK ("card_last_four" ~ '^[0-9]{4}$')
);
--> statement-breakpoint
CREATE INDEX "transactions_customer_id_idx" ON "transactions" ("customer_id");--> statement-breakpoint
CREATE INDEX "transactions_product_id_idx" ON "transactions" ("product_id");--> statement-breakpoint
ALTER TABLE "deliveries" ADD CONSTRAINT "deliveries_transaction_id_transactions_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_customer_id_customers_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_product_id_products_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT;
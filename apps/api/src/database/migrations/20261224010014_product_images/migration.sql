ALTER TABLE "products" ADD COLUMN "image_urls" text[];--> statement-breakpoint
UPDATE "products" SET "image_urls" = ARRAY["image_url"];--> statement-breakpoint
ALTER TABLE "products" ALTER COLUMN "image_urls" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "products" DROP COLUMN "image_url";--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_image_urls_not_empty" CHECK (cardinality("image_urls") > 0);

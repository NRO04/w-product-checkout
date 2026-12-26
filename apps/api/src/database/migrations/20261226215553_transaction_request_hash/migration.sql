ALTER TABLE "transactions" ADD COLUMN "request_hash" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "transactions" ALTER COLUMN "request_hash" DROP DEFAULT;

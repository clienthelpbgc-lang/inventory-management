CREATE TYPE "public"."sale_return_type" AS ENUM('AGAINST_SALE', 'DIRECT');--> statement-breakpoint
ALTER TABLE "sale_returns" ALTER COLUMN "sale_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "sale_return_items" ALTER COLUMN "sale_item_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "sale_returns" ADD COLUMN "return_type" "sale_return_type" DEFAULT 'AGAINST_SALE' NOT NULL;--> statement-breakpoint
ALTER TABLE "sale_returns" ADD COLUMN "returned_by" text;--> statement-breakpoint
ALTER TABLE "sale_returns" ADD CONSTRAINT "sale_returns_type_sale_id_check" CHECK (("sale_returns"."return_type" = 'AGAINST_SALE' AND "sale_returns"."sale_id" IS NOT NULL) OR ("sale_returns"."return_type" = 'DIRECT' AND "sale_returns"."sale_id" IS NULL));
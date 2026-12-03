ALTER TABLE "instance_settings" ADD COLUMN "brand_logo_light_mime_type" text;--> statement-breakpoint
ALTER TABLE "instance_settings" ADD COLUMN "brand_logo_light_size" integer;--> statement-breakpoint
ALTER TABLE "instance_settings" ADD COLUMN "brand_logo_light_data" "bytea";--> statement-breakpoint
ALTER TABLE "instance_settings" ADD COLUMN "brand_logo_light_updated_at" timestamp;--> statement-breakpoint
ALTER TABLE "instance_settings" ADD COLUMN "brand_logo_dark_mime_type" text;--> statement-breakpoint
ALTER TABLE "instance_settings" ADD COLUMN "brand_logo_dark_size" integer;--> statement-breakpoint
ALTER TABLE "instance_settings" ADD COLUMN "brand_logo_dark_data" "bytea";--> statement-breakpoint
ALTER TABLE "instance_settings" ADD COLUMN "brand_logo_dark_updated_at" timestamp;
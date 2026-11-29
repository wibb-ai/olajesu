import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_food_safety_records_kind" AS ENUM('unit-temp', 'cooking', 'cooling', 'delivery-temp', 'goods-in', 'opening', 'closing', 'cleaning', 'probe', 'pest', 'problem', 'review');
  CREATE TYPE "public"."enum_food_safety_records_outcome" AS ENUM('ok', 'warning', 'problem');
  CREATE TYPE "public"."enum_food_safety_records_slot" AS ENUM('opening', 'closing', 'leaving', 'last-drop');
  CREATE TYPE "public"."enum_food_safety_records_goods_type" AS ENUM('chilled', 'frozen', 'ambient');
  CREATE TYPE "public"."enum_food_safety_settings_kitchen_days" AS ENUM('1', '2', '3', '4', '5', '6', '0');
  CREATE TYPE "public"."enum_food_safety_settings_units_kind" AS ENUM('fridge', 'freezer');
  CREATE TYPE "public"."enum_food_safety_settings_cleaning_tasks_every" AS ENUM('daily', 'weekly', 'monthly');
  CREATE TABLE "food_safety_records_checklist" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"item" varchar,
  	"done" boolean
  );
  
  CREATE TABLE "food_safety_records" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"kind" "enum_food_safety_records_kind" NOT NULL,
  	"day" varchar NOT NULL,
  	"summary" varchar NOT NULL,
  	"outcome" "enum_food_safety_records_outcome" NOT NULL,
  	"reason" varchar,
  	"action" varchar,
  	"note" varchar,
  	"recorded_by_id" integer NOT NULL,
  	"corrects_id" integer,
  	"unit" varchar,
  	"slot" "enum_food_safety_records_slot",
  	"reading" numeric,
  	"reading2" numeric,
  	"minutes" numeric,
  	"batch_id" integer,
  	"supplier" varchar,
  	"item" varchar,
  	"goods_type" "enum_food_safety_records_goods_type",
  	"packaging_ok" boolean,
  	"found" boolean,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "batches" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"meal_id" integer NOT NULL,
  	"meal_name" varchar NOT NULL,
  	"day" varchar NOT NULL,
  	"use_by" varchar NOT NULL,
  	"recorded_by_id" integer NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "food_safety_settings_kitchen_days" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_food_safety_settings_kitchen_days",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "food_safety_settings_units" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"kind" "enum_food_safety_settings_units_kind" DEFAULT 'fridge' NOT NULL,
  	"in_use" boolean DEFAULT true
  );
  
  CREATE TABLE "food_safety_settings_opening_checks" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "food_safety_settings_closing_checks" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "food_safety_settings_cleaning_tasks" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL,
  	"every" "enum_food_safety_settings_cleaning_tasks_every" DEFAULT 'weekly' NOT NULL
  );
  
  CREATE TABLE "food_safety_settings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"limits_fridge_target" numeric DEFAULT 5 NOT NULL,
  	"limits_fridge_max" numeric DEFAULT 8 NOT NULL,
  	"limits_freezer_target" numeric DEFAULT -18 NOT NULL,
  	"limits_freezer_max" numeric DEFAULT -15 NOT NULL,
  	"limits_cook_min" numeric DEFAULT 75 NOT NULL,
  	"limits_cool_minutes" numeric DEFAULT 90 NOT NULL,
  	"limits_cool_max" numeric DEFAULT 8 NOT NULL,
  	"limits_delivery_max" numeric DEFAULT 8 NOT NULL,
  	"limits_chilled_in_max" numeric DEFAULT 8 NOT NULL,
  	"limits_frozen_in_max" numeric DEFAULT -15 NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "food_safety_records_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "batches_id" integer;
  ALTER TABLE "food_safety_records_checklist" ADD CONSTRAINT "food_safety_records_checklist_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."food_safety_records"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "food_safety_records" ADD CONSTRAINT "food_safety_records_recorded_by_id_users_id_fk" FOREIGN KEY ("recorded_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "food_safety_records" ADD CONSTRAINT "food_safety_records_corrects_id_food_safety_records_id_fk" FOREIGN KEY ("corrects_id") REFERENCES "public"."food_safety_records"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "food_safety_records" ADD CONSTRAINT "food_safety_records_batch_id_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."batches"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "batches" ADD CONSTRAINT "batches_meal_id_meals_id_fk" FOREIGN KEY ("meal_id") REFERENCES "public"."meals"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "batches" ADD CONSTRAINT "batches_recorded_by_id_users_id_fk" FOREIGN KEY ("recorded_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "food_safety_settings_kitchen_days" ADD CONSTRAINT "food_safety_settings_kitchen_days_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."food_safety_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "food_safety_settings_units" ADD CONSTRAINT "food_safety_settings_units_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."food_safety_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "food_safety_settings_opening_checks" ADD CONSTRAINT "food_safety_settings_opening_checks_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."food_safety_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "food_safety_settings_closing_checks" ADD CONSTRAINT "food_safety_settings_closing_checks_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."food_safety_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "food_safety_settings_cleaning_tasks" ADD CONSTRAINT "food_safety_settings_cleaning_tasks_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."food_safety_settings"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "food_safety_records_checklist_order_idx" ON "food_safety_records_checklist" USING btree ("_order");
  CREATE INDEX "food_safety_records_checklist_parent_id_idx" ON "food_safety_records_checklist" USING btree ("_parent_id");
  CREATE INDEX "food_safety_records_kind_idx" ON "food_safety_records" USING btree ("kind");
  CREATE INDEX "food_safety_records_day_idx" ON "food_safety_records" USING btree ("day");
  CREATE INDEX "food_safety_records_outcome_idx" ON "food_safety_records" USING btree ("outcome");
  CREATE INDEX "food_safety_records_recorded_by_idx" ON "food_safety_records" USING btree ("recorded_by_id");
  CREATE INDEX "food_safety_records_corrects_idx" ON "food_safety_records" USING btree ("corrects_id");
  CREATE INDEX "food_safety_records_batch_idx" ON "food_safety_records" USING btree ("batch_id");
  CREATE INDEX "food_safety_records_updated_at_idx" ON "food_safety_records" USING btree ("updated_at");
  CREATE INDEX "food_safety_records_created_at_idx" ON "food_safety_records" USING btree ("created_at");
  CREATE INDEX "batches_meal_idx" ON "batches" USING btree ("meal_id");
  CREATE INDEX "batches_day_idx" ON "batches" USING btree ("day");
  CREATE INDEX "batches_recorded_by_idx" ON "batches" USING btree ("recorded_by_id");
  CREATE INDEX "batches_updated_at_idx" ON "batches" USING btree ("updated_at");
  CREATE INDEX "batches_created_at_idx" ON "batches" USING btree ("created_at");
  CREATE INDEX "food_safety_settings_kitchen_days_order_idx" ON "food_safety_settings_kitchen_days" USING btree ("order");
  CREATE INDEX "food_safety_settings_kitchen_days_parent_idx" ON "food_safety_settings_kitchen_days" USING btree ("parent_id");
  CREATE INDEX "food_safety_settings_units_order_idx" ON "food_safety_settings_units" USING btree ("_order");
  CREATE INDEX "food_safety_settings_units_parent_id_idx" ON "food_safety_settings_units" USING btree ("_parent_id");
  CREATE INDEX "food_safety_settings_opening_checks_order_idx" ON "food_safety_settings_opening_checks" USING btree ("_order");
  CREATE INDEX "food_safety_settings_opening_checks_parent_id_idx" ON "food_safety_settings_opening_checks" USING btree ("_parent_id");
  CREATE INDEX "food_safety_settings_closing_checks_order_idx" ON "food_safety_settings_closing_checks" USING btree ("_order");
  CREATE INDEX "food_safety_settings_closing_checks_parent_id_idx" ON "food_safety_settings_closing_checks" USING btree ("_parent_id");
  CREATE INDEX "food_safety_settings_cleaning_tasks_order_idx" ON "food_safety_settings_cleaning_tasks" USING btree ("_order");
  CREATE INDEX "food_safety_settings_cleaning_tasks_parent_id_idx" ON "food_safety_settings_cleaning_tasks" USING btree ("_parent_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_food_safety_records_fk" FOREIGN KEY ("food_safety_records_id") REFERENCES "public"."food_safety_records"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_batches_fk" FOREIGN KEY ("batches_id") REFERENCES "public"."batches"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_food_safety_records_id_idx" ON "payload_locked_documents_rels" USING btree ("food_safety_records_id");
  CREATE INDEX "payload_locked_documents_rels_batches_id_idx" ON "payload_locked_documents_rels" USING btree ("batches_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "food_safety_records_checklist" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "food_safety_records" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "batches" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "food_safety_settings_kitchen_days" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "food_safety_settings_units" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "food_safety_settings_opening_checks" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "food_safety_settings_closing_checks" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "food_safety_settings_cleaning_tasks" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "food_safety_settings" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "food_safety_records_checklist" CASCADE;
  DROP TABLE "food_safety_records" CASCADE;
  DROP TABLE "batches" CASCADE;
  DROP TABLE "food_safety_settings_kitchen_days" CASCADE;
  DROP TABLE "food_safety_settings_units" CASCADE;
  DROP TABLE "food_safety_settings_opening_checks" CASCADE;
  DROP TABLE "food_safety_settings_closing_checks" CASCADE;
  DROP TABLE "food_safety_settings_cleaning_tasks" CASCADE;
  DROP TABLE "food_safety_settings" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_food_safety_records_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_batches_fk";
  
  DROP INDEX IF EXISTS "payload_locked_documents_rels_food_safety_records_id_idx";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_batches_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "food_safety_records_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "batches_id";
  DROP TYPE "public"."enum_food_safety_records_kind";
  DROP TYPE "public"."enum_food_safety_records_outcome";
  DROP TYPE "public"."enum_food_safety_records_slot";
  DROP TYPE "public"."enum_food_safety_records_goods_type";
  DROP TYPE "public"."enum_food_safety_settings_kitchen_days";
  DROP TYPE "public"."enum_food_safety_settings_units_kind";
  DROP TYPE "public"."enum_food_safety_settings_cleaning_tasks_every";`)
}

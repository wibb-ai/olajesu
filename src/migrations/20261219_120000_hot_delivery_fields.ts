import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/*
 * Hot delivery's columns. Written on 1 January 2027 but dated before the launch settings, which read
 * these tables: on a new database the columns have to be there first. Nothing existing changes.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_delivery_settings_delivery_days_hot_from" AS ENUM('8', '9', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20', '21');
  CREATE TYPE "public"."enum_delivery_settings_delivery_days_hot_to" AS ENUM('9', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20', '21', '22');
  CREATE TYPE "public"."enum_delivery_settings_hot_from" AS ENUM('8', '9', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20', '21');
  CREATE TYPE "public"."enum_delivery_settings_hot_to" AS ENUM('9', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20', '21', '22');
  ALTER TYPE "public"."enum_food_safety_records_slot" ADD VALUE 'hot-leaving';
  ALTER TYPE "public"."enum_food_safety_records_slot" ADD VALUE 'hot-last-drop';
  ALTER TYPE "public"."enum_food_safety_records_slot" ADD VALUE 'served-hot';
  ALTER TABLE "orders" ADD COLUMN "hot_hour" numeric;
  ALTER TABLE "delivery_settings_delivery_days" ADD COLUMN "hot_from" "enum_delivery_settings_delivery_days_hot_from";
  ALTER TABLE "delivery_settings_delivery_days" ADD COLUMN "hot_to" "enum_delivery_settings_delivery_days_hot_to";
  ALTER TABLE "delivery_settings" ADD COLUMN "hot_enabled" boolean DEFAULT false;
  ALTER TABLE "delivery_settings" ADD COLUMN "hot_from" "enum_delivery_settings_hot_from" DEFAULT '12' NOT NULL;
  ALTER TABLE "delivery_settings" ADD COLUMN "hot_to" "enum_delivery_settings_hot_to" DEFAULT '21' NOT NULL;
  ALTER TABLE "food_safety_settings" ADD COLUMN "limits_hot_min" numeric DEFAULT 63 NOT NULL;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "food_safety_records" ALTER COLUMN "slot" SET DATA TYPE text;
  DROP TYPE "public"."enum_food_safety_records_slot";
  CREATE TYPE "public"."enum_food_safety_records_slot" AS ENUM('opening', 'closing', 'leaving', 'last-drop');
  ALTER TABLE "food_safety_records" ALTER COLUMN "slot" SET DATA TYPE "public"."enum_food_safety_records_slot" USING "slot"::"public"."enum_food_safety_records_slot";
  ALTER TABLE "orders" DROP COLUMN "hot_hour";
  ALTER TABLE "delivery_settings_delivery_days" DROP COLUMN "hot_from";
  ALTER TABLE "delivery_settings_delivery_days" DROP COLUMN "hot_to";
  ALTER TABLE "delivery_settings" DROP COLUMN "hot_enabled";
  ALTER TABLE "delivery_settings" DROP COLUMN "hot_from";
  ALTER TABLE "delivery_settings" DROP COLUMN "hot_to";
  ALTER TABLE "food_safety_settings" DROP COLUMN "limits_hot_min";
  DROP TYPE "public"."enum_delivery_settings_delivery_days_hot_from";
  DROP TYPE "public"."enum_delivery_settings_delivery_days_hot_to";
  DROP TYPE "public"."enum_delivery_settings_hot_from";
  DROP TYPE "public"."enum_delivery_settings_hot_to";`)
}

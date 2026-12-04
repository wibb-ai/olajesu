import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_meals_allergens" ADD VALUE 'nutmeg';
  ALTER TYPE "public"."enum_add_ons_allergens" ADD VALUE 'nutmeg';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "meals_allergens" ALTER COLUMN "value" SET DATA TYPE text;
  DROP TYPE "public"."enum_meals_allergens";
  CREATE TYPE "public"."enum_meals_allergens" AS ENUM('celery', 'gluten', 'crustaceans', 'eggs', 'fish', 'lupin', 'milk', 'molluscs', 'mustard', 'tree-nuts', 'peanuts', 'sesame', 'soya', 'sulphites');
  ALTER TABLE "meals_allergens" ALTER COLUMN "value" SET DATA TYPE "public"."enum_meals_allergens" USING "value"::"public"."enum_meals_allergens";
  ALTER TABLE "add_ons_allergens" ALTER COLUMN "value" SET DATA TYPE text;
  DROP TYPE "public"."enum_add_ons_allergens";
  CREATE TYPE "public"."enum_add_ons_allergens" AS ENUM('celery', 'gluten', 'crustaceans', 'eggs', 'fish', 'lupin', 'milk', 'molluscs', 'mustard', 'tree-nuts', 'peanuts', 'sesame', 'soya', 'sulphites');
  ALTER TABLE "add_ons_allergens" ALTER COLUMN "value" SET DATA TYPE "public"."enum_add_ons_allergens" USING "value"::"public"."enum_add_ons_allergens";`)
}

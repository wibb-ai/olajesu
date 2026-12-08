import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_delivery_settings_delivery_days_cutoff_hour" ADD VALUE '24';
  ALTER TABLE "delivery_settings_delivery_days" ADD COLUMN "window" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "delivery_settings_delivery_days" ALTER COLUMN "cutoff_hour" SET DATA TYPE text;
  ALTER TABLE "delivery_settings_delivery_days" ALTER COLUMN "cutoff_hour" SET DEFAULT '20'::text;
  DROP TYPE "public"."enum_delivery_settings_delivery_days_cutoff_hour";
  CREATE TYPE "public"."enum_delivery_settings_delivery_days_cutoff_hour" AS ENUM('6', '7', '8', '9', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20');
  ALTER TABLE "delivery_settings_delivery_days" ALTER COLUMN "cutoff_hour" SET DEFAULT '20'::"public"."enum_delivery_settings_delivery_days_cutoff_hour";
  ALTER TABLE "delivery_settings_delivery_days" ALTER COLUMN "cutoff_hour" SET DATA TYPE "public"."enum_delivery_settings_delivery_days_cutoff_hour" USING "cutoff_hour"::"public"."enum_delivery_settings_delivery_days_cutoff_hour";
  ALTER TABLE "delivery_settings_delivery_days" DROP COLUMN "window";`)
}

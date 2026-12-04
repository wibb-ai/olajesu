import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_orders_status" ADD VALUE 'accepted' BEFORE 'preparing';
  ALTER TYPE "public"."enum_orders_status" ADD VALUE 'packed' BEFORE 'ready';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   UPDATE "orders" SET "status" = 'paid' WHERE "status" = 'accepted';
  UPDATE "orders" SET "status" = 'preparing' WHERE "status" = 'packed';
  ALTER TABLE "orders" ALTER COLUMN "status" SET DATA TYPE text;
  ALTER TABLE "orders" ALTER COLUMN "status" SET DEFAULT 'awaiting-payment'::text;
  DROP TYPE "public"."enum_orders_status";
  CREATE TYPE "public"."enum_orders_status" AS ENUM('awaiting-payment', 'paid', 'preparing', 'ready', 'out-for-delivery', 'delivered', 'cancelled', 'partly-refunded', 'refunded', 'expired');
  ALTER TABLE "orders" ALTER COLUMN "status" SET DEFAULT 'awaiting-payment'::"public"."enum_orders_status";
  ALTER TABLE "orders" ALTER COLUMN "status" SET DATA TYPE "public"."enum_orders_status" USING "status"::"public"."enum_orders_status";`)
}

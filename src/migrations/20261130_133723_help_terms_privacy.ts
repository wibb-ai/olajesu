import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "site_pages_help" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"question" varchar NOT NULL,
  	"answer" varchar NOT NULL
  );
  
  CREATE TABLE "site_pages_terms" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar NOT NULL,
  	"body" varchar NOT NULL
  );
  
  CREATE TABLE "site_pages_privacy" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar NOT NULL,
  	"body" varchar NOT NULL
  );
  
  CREATE TABLE "site_pages" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"business_company" varchar,
  	"business_company_number" varchar,
  	"business_registered_address" varchar,
  	"business_ico" varchar,
  	"terms_updated" timestamp(3) with time zone,
  	"privacy_updated" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_site_pages_v_version_help" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"question" varchar NOT NULL,
  	"answer" varchar NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_site_pages_v_version_terms" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar NOT NULL,
  	"body" varchar NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_site_pages_v_version_privacy" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar NOT NULL,
  	"body" varchar NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_site_pages_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_business_company" varchar,
  	"version_business_company_number" varchar,
  	"version_business_registered_address" varchar,
  	"version_business_ico" varchar,
  	"version_terms_updated" timestamp(3) with time zone,
  	"version_privacy_updated" timestamp(3) with time zone,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "site_pages_help" ADD CONSTRAINT "site_pages_help_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_pages_terms" ADD CONSTRAINT "site_pages_terms_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_pages_privacy" ADD CONSTRAINT "site_pages_privacy_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_pages_v_version_help" ADD CONSTRAINT "_site_pages_v_version_help_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_pages_v_version_terms" ADD CONSTRAINT "_site_pages_v_version_terms_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_pages_v_version_privacy" ADD CONSTRAINT "_site_pages_v_version_privacy_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "site_pages_help_order_idx" ON "site_pages_help" USING btree ("_order");
  CREATE INDEX "site_pages_help_parent_id_idx" ON "site_pages_help" USING btree ("_parent_id");
  CREATE INDEX "site_pages_terms_order_idx" ON "site_pages_terms" USING btree ("_order");
  CREATE INDEX "site_pages_terms_parent_id_idx" ON "site_pages_terms" USING btree ("_parent_id");
  CREATE INDEX "site_pages_privacy_order_idx" ON "site_pages_privacy" USING btree ("_order");
  CREATE INDEX "site_pages_privacy_parent_id_idx" ON "site_pages_privacy" USING btree ("_parent_id");
  CREATE INDEX "_site_pages_v_version_help_order_idx" ON "_site_pages_v_version_help" USING btree ("_order");
  CREATE INDEX "_site_pages_v_version_help_parent_id_idx" ON "_site_pages_v_version_help" USING btree ("_parent_id");
  CREATE INDEX "_site_pages_v_version_terms_order_idx" ON "_site_pages_v_version_terms" USING btree ("_order");
  CREATE INDEX "_site_pages_v_version_terms_parent_id_idx" ON "_site_pages_v_version_terms" USING btree ("_parent_id");
  CREATE INDEX "_site_pages_v_version_privacy_order_idx" ON "_site_pages_v_version_privacy" USING btree ("_order");
  CREATE INDEX "_site_pages_v_version_privacy_parent_id_idx" ON "_site_pages_v_version_privacy" USING btree ("_parent_id");
  CREATE INDEX "_site_pages_v_created_at_idx" ON "_site_pages_v" USING btree ("created_at");
  CREATE INDEX "_site_pages_v_updated_at_idx" ON "_site_pages_v" USING btree ("updated_at");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "site_pages_help" CASCADE;
  DROP TABLE "site_pages_terms" CASCADE;
  DROP TABLE "site_pages_privacy" CASCADE;
  DROP TABLE "site_pages" CASCADE;
  DROP TABLE "_site_pages_v_version_help" CASCADE;
  DROP TABLE "_site_pages_v_version_terms" CASCADE;
  DROP TABLE "_site_pages_v_version_privacy" CASCADE;
  DROP TABLE "_site_pages_v" CASCADE;`)
}

import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "site_pages_homepage_reviews" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"quote" varchar NOT NULL,
  	"name" varchar NOT NULL,
  	"source" varchar
  );
  
  CREATE TABLE "_site_pages_v_version_homepage_reviews" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"quote" varchar NOT NULL,
  	"name" varchar NOT NULL,
  	"source" varchar,
  	"_uuid" varchar
  );
  
  ALTER TABLE "site_pages" ADD COLUMN "homepage_story" varchar;
  ALTER TABLE "_site_pages_v" ADD COLUMN "version_homepage_story" varchar;
  ALTER TABLE "site_pages_homepage_reviews" ADD CONSTRAINT "site_pages_homepage_reviews_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_pages_v_version_homepage_reviews" ADD CONSTRAINT "_site_pages_v_version_homepage_reviews_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "site_pages_homepage_reviews_order_idx" ON "site_pages_homepage_reviews" USING btree ("_order");
  CREATE INDEX "site_pages_homepage_reviews_parent_id_idx" ON "site_pages_homepage_reviews" USING btree ("_parent_id");
  CREATE INDEX "_site_pages_v_version_homepage_reviews_order_idx" ON "_site_pages_v_version_homepage_reviews" USING btree ("_order");
  CREATE INDEX "_site_pages_v_version_homepage_reviews_parent_id_idx" ON "_site_pages_v_version_homepage_reviews" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "site_pages_homepage_reviews" CASCADE;
  DROP TABLE "_site_pages_v_version_homepage_reviews" CASCADE;
  ALTER TABLE "site_pages" DROP COLUMN "homepage_story";
  ALTER TABLE "_site_pages_v" DROP COLUMN "version_homepage_story";`)
}

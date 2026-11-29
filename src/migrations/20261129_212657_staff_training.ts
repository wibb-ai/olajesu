import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_training_records_kind" AS ENUM('food-hygiene', 'allergen', 'induction', 'other', 'fit-to-work', 'return-to-work');
  CREATE TABLE "kitchen_team" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"start_date" timestamp(3) with time zone,
  	"login_id" integer,
  	"active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "training_records_checklist" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"item" varchar,
  	"done" boolean
  );
  
  CREATE TABLE "training_records" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"person_id" integer NOT NULL,
  	"kind" "enum_training_records_kind" NOT NULL,
  	"date" timestamp(3) with time zone NOT NULL,
  	"title" varchar,
  	"provider" varchar,
  	"certificate_number" varchar,
  	"renew_by" timestamp(3) with time zone,
  	"seen_original" boolean,
  	"fit" boolean,
  	"symptom_free48h" boolean,
  	"note" varchar,
  	"recorded_by_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "food_safety_settings_induction_checks" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "kitchen_team_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "training_records_id" integer;
  ALTER TABLE "kitchen_team" ADD CONSTRAINT "kitchen_team_login_id_users_id_fk" FOREIGN KEY ("login_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "training_records_checklist" ADD CONSTRAINT "training_records_checklist_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."training_records"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "training_records" ADD CONSTRAINT "training_records_person_id_kitchen_team_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."kitchen_team"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "training_records" ADD CONSTRAINT "training_records_recorded_by_id_users_id_fk" FOREIGN KEY ("recorded_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "food_safety_settings_induction_checks" ADD CONSTRAINT "food_safety_settings_induction_checks_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."food_safety_settings"("id") ON DELETE cascade ON UPDATE no action;
  CREATE UNIQUE INDEX "kitchen_team_login_idx" ON "kitchen_team" USING btree ("login_id");
  CREATE INDEX "kitchen_team_updated_at_idx" ON "kitchen_team" USING btree ("updated_at");
  CREATE INDEX "kitchen_team_created_at_idx" ON "kitchen_team" USING btree ("created_at");
  CREATE INDEX "training_records_checklist_order_idx" ON "training_records_checklist" USING btree ("_order");
  CREATE INDEX "training_records_checklist_parent_id_idx" ON "training_records_checklist" USING btree ("_parent_id");
  CREATE INDEX "training_records_person_idx" ON "training_records" USING btree ("person_id");
  CREATE INDEX "training_records_recorded_by_idx" ON "training_records" USING btree ("recorded_by_id");
  CREATE INDEX "training_records_updated_at_idx" ON "training_records" USING btree ("updated_at");
  CREATE INDEX "training_records_created_at_idx" ON "training_records" USING btree ("created_at");
  CREATE INDEX "food_safety_settings_induction_checks_order_idx" ON "food_safety_settings_induction_checks" USING btree ("_order");
  CREATE INDEX "food_safety_settings_induction_checks_parent_id_idx" ON "food_safety_settings_induction_checks" USING btree ("_parent_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_kitchen_team_fk" FOREIGN KEY ("kitchen_team_id") REFERENCES "public"."kitchen_team"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_training_records_fk" FOREIGN KEY ("training_records_id") REFERENCES "public"."training_records"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_kitchen_team_id_idx" ON "payload_locked_documents_rels" USING btree ("kitchen_team_id");
  CREATE INDEX "payload_locked_documents_rels_training_records_id_idx" ON "payload_locked_documents_rels" USING btree ("training_records_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "kitchen_team" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "training_records_checklist" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "training_records" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "food_safety_settings_induction_checks" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "kitchen_team" CASCADE;
  DROP TABLE "training_records_checklist" CASCADE;
  DROP TABLE "training_records" CASCADE;
  DROP TABLE "food_safety_settings_induction_checks" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_kitchen_team_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_training_records_fk";
  
  DROP INDEX IF EXISTS "payload_locked_documents_rels_kitchen_team_id_idx";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_training_records_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "kitchen_team_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "training_records_id";
  DROP TYPE "public"."enum_training_records_kind";`)
}

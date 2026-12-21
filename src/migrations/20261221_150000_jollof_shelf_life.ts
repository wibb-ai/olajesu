import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres';

/** Jollof Rice had a 5-day shelf life; the owner confirmed 2 days, like every other Meal, on 21 December 2026. */
export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const found = await payload.find({ collection: 'meals', where: { name: { equals: 'Jollof Rice' } }, limit: 1, depth: 0, req, overrideAccess: true });
  const jollof = found.docs[0];
  if (!jollof) return;
  await payload.update({ collection: 'meals', id: jollof.id, req, overrideAccess: true, data: { shelfLifeDays: 2 } as never });
}

export async function down(_args: MigrateDownArgs): Promise<void> {}

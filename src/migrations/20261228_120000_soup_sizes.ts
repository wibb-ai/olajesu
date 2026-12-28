import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres';

/**
 * Soups and stews are sold in two containers: 500ml at £10 and 650ml at £13.50, as the owner
 * asked on 24 December 2026. Rice keeps its protein choice. Data only: no schema change.
 */
const SIZES = [
  { name: '500ml', price: 10 },
  { name: '650ml', price: 13.5 },
];

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const soups = await payload.find({ collection: 'meals', where: { category: { equals: 'soups-stews' } }, limit: 200, depth: 0, req, overrideAccess: true });
  for (const soup of soups.docs) {
    // Any choices already set in Admin are left alone.
    if (soup.options?.length) {
      payload.logger.warn(`Soup sizes: "${soup.name}" already has Options, skipped.`);
      continue;
    }
    await payload.update({ collection: 'meals', id: soup.id, req, overrideAccess: true, data: { price: null, options: SIZES } as never });
  }
}

export async function down(_args: MigrateDownArgs): Promise<void> {}

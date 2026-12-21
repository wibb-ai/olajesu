import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres';

/**
 * Egusi Soup's "May contain" held a stray "13.5", shown to Customers. Clears it and records
 * the Allergen check again (changing "may contain" clears it) in the name of the oldest
 * active Master admin, as the owner confirmed Egusi's allergens on 21 December 2026.
 */
export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const found = await payload.find({
    collection: 'meals',
    where: { and: [{ name: { equals: 'Egusi Soup' } }, { mayContain: { equals: '13.5' } }] },
    limit: 1,
    depth: 0,
    req,
    overrideAccess: true,
  });
  const egusi = found.docs[0];
  if (!egusi) return;

  const owners = await payload.find({
    collection: 'users',
    where: { and: [{ role: { equals: 'master-admin' } }, { active: { not_equals: false } }] },
    sort: 'createdAt',
    limit: 1,
    depth: 0,
    req,
    overrideAccess: true,
  });
  const previousUser = req.user;
  if (owners.docs[0]) req.user = { ...owners.docs[0], collection: 'users' } as typeof req.user;
  try {
    await payload.update({
      collection: 'meals',
      id: egusi.id,
      req,
      overrideAccess: true,
      data: { mayContain: '', allergenCheck: { confirm: true } } as never,
    });
  } finally {
    req.user = previousUser;
  }
}

export async function down(_args: MigrateDownArgs): Promise<void> {}

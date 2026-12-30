import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres';

/**
 * The homepage story the owner chose on 30 December 2026 ("Food from home"). It can be changed in
 * Admin. A story already written there is left alone. Data only: no schema change.
 */
const STORY = `We're a small family kitchen in Manchester, cooking the Nigerian dishes we love the way they should be made: from scratch, with real pepper and plenty of patience.

If you grew up on this food, we hope it tastes like home. If it's your first plate, welcome.`;

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const pages = await payload.findGlobal({ slug: 'site-pages', depth: 0, req, overrideAccess: true });
  if (pages.homepage?.story?.trim()) {
    payload.logger.warn('Homepage story: already written, skipped.');
    return;
  }
  await payload.updateGlobal({ slug: 'site-pages', req, overrideAccess: true, data: { homepage: { ...pages.homepage, story: STORY } } });
}

export async function down(_args: MigrateDownArgs): Promise<void> {}

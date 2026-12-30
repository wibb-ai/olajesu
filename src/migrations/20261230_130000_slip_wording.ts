import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres';

/**
 * Containers carry no labels: allergens and use-by dates come on a printed slip in the bag, as the
 * owner decided on 30 December 2026. Corrects the saved Help, Terms and storage wording that
 * pointed to a label. Only those exact phrases change. Data only: no schema change.
 */
const fix = (text: string) =>
  text.replaceAll('by the use-by date on its label', 'by the use-by date on the slip in your bag').replaceAll('by the use-by date on the label', 'by the use-by date on the slip in your bag');

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const pages = await payload.findGlobal({ slug: 'site-pages', depth: 0, req, overrideAccess: true });
  const help = pages.help?.map(h => ({ ...h, answer: fix(h.answer) }));
  const terms = pages.terms?.map(t => ({ ...t, body: fix(t.body) }));
  if (JSON.stringify([help, terms]) !== JSON.stringify([pages.help, pages.terms])) {
    await payload.updateGlobal({ slug: 'site-pages', req, overrideAccess: true, data: { help, terms } });
  }

  const meals = await payload.find({ collection: 'meals', limit: 200, depth: 0, req, overrideAccess: true });
  for (const meal of meals.docs) {
    const storage = fix(meal.storage ?? '');
    if (storage !== (meal.storage ?? '')) await payload.update({ collection: 'meals', id: meal.id, req, overrideAccess: true, data: { storage } });
  }
}

export async function down(_args: MigrateDownArgs): Promise<void> {}

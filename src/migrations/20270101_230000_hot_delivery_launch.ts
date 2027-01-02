import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-postgres';

import { DEFAULT_HELP } from '../lib/legal';

/*
 * Data only: turns on Hot delivery as the owner chose on 1 January 2027 (12pm to 9pm, same Cut-offs
 * and prices as chilled), and brings the saved Help and Terms up to date. At weekends Orders close
 * at 12 noon the same day, so hot starts at 2pm to leave time to cook, and ends at 8pm like the rest.
 * Change any of it in Admin from now on.
 */
const swap = (text: string, pairs: [string, string][]) => pairs.reduce((t, [from, to]) => t.replaceAll(from, to), text);

const TERMS: [string, string][] = [
  ['If anything is missing, wrong, damaged, warm on arrival or spoiled,', 'If anything is missing, wrong, damaged or spoiled, a chilled Meal arrives warm or a hot Meal arrives cold,'],
  ['- Put your Meals in the fridge (5°C or colder)', "- Eat Meals delivered hot straight away. Don't keep or reheat them.\n- Put chilled Meals in the fridge (5°C or colder)"],
  ['- Eat each Meal by', '- Eat each chilled Meal by'],
  ['- Reheat until piping hot all the way through, and', '- Reheat chilled Meals until piping hot all the way through, and'],
  [
    'The delivery window for your Order is in your confirmation email.',
    'The delivery window for your Order is in your confirmation email. If any of your Meals are delivered hot, your whole Order comes in the hour you chose.',
  ],
  ['If you chose Collection, collect', 'Hot Meals are for delivery only. If you chose Collection, collect'],
];
const HELP: [string, string][] = [['- Put them in the fridge as soon as they arrive.', '- Put chilled Meals in the fridge as soon as they arrive.']];

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    UPDATE "delivery_settings" SET "hot_enabled" = true, "hot_from" = '12', "hot_to" = '21';
    UPDATE "delivery_settings_delivery_days" SET "hot_from" = '14', "hot_to" = '20' WHERE "day" IN ('6', '0') AND "cutoff_days_before" = 0;`);

  const pages = await payload.findGlobal({ slug: 'site-pages', depth: 0, req, overrideAccess: true });
  const terms = pages.terms?.map(t => ({ ...t, body: t.body.includes('delivered hot') ? t.body : swap(t.body, TERMS) }));
  let help = pages.help?.map(h => ({ ...h, answer: swap(h.answer, HELP) }));
  const hot = DEFAULT_HELP.find(h => h.question === 'Can my food be delivered hot?');
  if (help?.length && hot && !help.some(h => h.question === hot.question)) {
    const at = help.findIndex(h => h.question.startsWith('I have an allergy'));
    help = at < 0 ? [...help, hot] : [...help.slice(0, at), hot, ...help.slice(at)];
  }
  if (JSON.stringify([help, terms]) !== JSON.stringify([pages.help, pages.terms])) {
    await payload.updateGlobal({ slug: 'site-pages', req, overrideAccess: true, data: { help, terms } });
  }
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  // Settings and wording, not schema: nothing to undo. Change them in Admin.
}

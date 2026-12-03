import type { Payload } from 'payload';

import { getDeliveryRules } from './deliverySettings';
import { getSitePages } from './legalServer';

export type CheckItem = { group: 'Vercel' | 'Admin'; label: string; done: boolean; fix: string; href?: string };

const has = (k: string) => !!process.env[k]?.trim();

/**
 * Everything that must be in place before the live site takes Orders (docs/go-live-plan.md).
 * Reads only whether each Vercel setting is present, never its value. The Vercel items describe
 * the deployment it runs on: on the preview they show the preview's settings.
 */
export async function launchChecklist(payload: Payload, env = process.env.VERCEL_ENV): Promise<CheckItem[]> {
  const live = env === 'production';
  const stripeKey = process.env.STRIPE_SECRET_KEY ?? '';
  const from = process.env.ORDERS_EMAIL_FROM || process.env.EMAIL_FROM || '';
  const vercel: CheckItem[] = [
    { group: 'Vercel', label: 'Admin sign-in secret (PAYLOAD_SECRET)', done: has('PAYLOAD_SECRET'), fix: 'Add a long random string. Use a different one for Production and Preview.' },
    {
      group: 'Vercel',
      label: live ? 'Stripe live key (STRIPE_SECRET_KEY)' : 'Stripe test key (STRIPE_SECRET_KEY)',
      done: live ? stripeKey.startsWith('sk_live_') || stripeKey.startsWith('rk_live_') : /^(sk|rk)_test_/.test(stripeKey),
      fix: live ? 'Add the live secret key from the Stripe dashboard, for Production only.' : 'Add a test secret key (sk_test_…) from the Stripe dashboard, for Preview.',
    },
    { group: 'Vercel', label: 'Stripe webhook secret (STRIPE_WEBHOOK_SECRET)', done: has('STRIPE_WEBHOOK_SECRET'), fix: 'Create a webhook in Stripe pointing at /api/stripe/webhook, then add its signing secret (whsec_…).' },
    { group: 'Vercel', label: 'Daily job secret (CRON_SECRET)', done: has('CRON_SECRET'), fix: 'Add a long random string. Without it the Cut-off lists and reminders never send.' },
    {
      group: 'Vercel',
      label: 'Order emails from olajesu.com (RESEND_API_KEY, ORDERS_EMAIL_FROM)',
      done: has('RESEND_API_KEY') && /@olajesu\.com>?\s*$/i.test(from),
      fix: 'Verify olajesu.com in Resend, then set ORDERS_EMAIL_FROM to "OlaJesu <orders@olajesu.com>".',
    },
  ];
  if (live) vercel.push({ group: 'Vercel', label: 'Shop switched on (SHOP_ENABLED=true)', done: process.env.SHOP_ENABLED === 'true', fix: 'Set SHOP_ENABLED to true for Production, last of all.' });

  const [pages, rules, kitchen, settings, team, mealsOnSale, mealsUnchecked, addOnsUnchecked, fs, mealsAll] = await Promise.all([
    getSitePages(payload),
    getDeliveryRules(payload),
    payload.count({ collection: 'users', overrideAccess: true, where: { and: [{ role: { equals: 'kitchen' } }, { active: { not_equals: false } }] } }),
    payload.findGlobal({ slug: 'kitchen-settings', overrideAccess: true, depth: 0 }).catch(() => null),
    payload.count({ collection: 'kitchen-team', overrideAccess: true, where: { active: { not_equals: false } } }),
    payload.count({ collection: 'meals', overrideAccess: true, where: { status: { not_equals: 'hidden' } } }),
    payload.count({ collection: 'meals', overrideAccess: true, where: { and: [{ status: { not_equals: 'hidden' } }, { 'allergenCheck.checkedAt': { exists: false } }] } }),
    payload.count({ collection: 'add-ons', overrideAccess: true, where: { and: [{ status: { not_equals: 'hidden' } }, { 'allergenCheck.checkedAt': { exists: false } }] } }),
    payload.findGlobal({ slug: 'food-safety-settings', overrideAccess: true, depth: 0 }).catch(() => null),
    payload.count({ collection: 'meals', overrideAccess: true }),
  ]);
  const unchecked = mealsUnchecked.totalDocs + addOnsUnchecked.totalDocs;

  const admin: CheckItem[] = [
    {
      group: 'Admin',
      label: 'Business details',
      done: !pages.missing.length,
      fix: pages.missing.length ? `Add the ${pages.missing.join(', ')}.` : '',
      href: '/admin/globals/site-pages',
    },
    {
      group: 'Admin',
      label: 'Delivery settings final',
      done: !rules.draft && (rules.areas.length > 0 || rules.collection.enabled),
      fix: 'Set the delivery days, areas and fees (or switch on Collection), then untick Draft.',
      href: '/admin/globals/delivery-settings',
    },
    { group: 'Admin', label: 'Kitchen inbox', done: !!settings?.kitchenInbox, fix: 'Set the address where kitchen emails and Customer replies go.', href: '/admin/globals/kitchen-settings' },
    {
      group: 'Admin',
      label: 'Meals on the menu',
      done: mealsOnSale.totalDocs > 0,
      fix: mealsAll.totalDocs ? 'Set at least one Meal to Available.' : 'There are no Meals yet. Load the starter menu, then check each Meal.',
      href: mealsAll.totalDocs ? '/admin/collections/meals' : '/kitchen/starter-menu',
    },
    {
      group: 'Admin',
      label: 'Allergen check on everything on the menu',
      done: unchecked === 0,
      fix: `${unchecked} Meal${unchecked === 1 ? '' : 's'} or Add-on${unchecked === 1 ? '' : 's'} on the menu still need an Allergen check.`,
      href: '/admin/collections/meals',
    },
    { group: 'Admin', label: 'A Kitchen staff login', done: kitchen.totalDocs > 0, fix: 'Create a login with the Kitchen role for each cook.', href: '/admin/collections/users' },
    { group: 'Admin', label: 'Kitchen team and training', done: team.totalDocs > 0, fix: 'Add everyone who handles the food, with their certificates.', href: '/kitchen/team' },
    { group: 'Admin', label: 'Fridges and freezers named', done: !!fs?.units?.length, fix: 'Save your own fridges and freezers in the Food safety settings.', href: '/admin/globals/food-safety-settings' },
  ];
  return [...vercel, ...admin];
}

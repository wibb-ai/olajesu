import type { CollectionSlug, Payload, Where } from 'payload';

import { logActivityAs } from './activity';
import type { Staff } from './staff';

/**
 * Clearing the test data made before launch (docs/go-live-plan.md, Stage 5). The preview and the
 * live site share one database, so test Orders would otherwise show on the live site.
 *
 * Clears everything made before a UK date: Orders paid in Stripe test mode or never paid,
 * Customers left with no Orders, Login links, and (unless kept) Food safety records and Batches.
 * Test staff logins (.test, .local or example.com emails, plus any named) are switched off, never
 * deleted. Never touches the menu, Allergen checks, settings, the Kitchen team, Training records or
 * the Activity log. Switches itself off for good once any Order has been paid with a live card.
 */

export type ClearOptions = { before: string; staffEmails?: string[]; keepFoodSafety?: boolean };
export type ClearPlan = {
  before: string;
  orders: string[];
  customers: string[];
  loginLinks: number;
  foodSafetyRecords: number;
  batches: number;
  staff: string[];
  keptFoodSafety: boolean;
};

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const TEST_EMAIL = /(\.test|\.local|@example\.com)$/i;

/** Midnight UK time at the start of a UK date, as an instant. */
export function ukMidnight(day: string) {
  const noon = new Date(`${day}T12:00:00Z`);
  const offset = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', timeZoneName: 'shortOffset' }).formatToParts(noon).find(p => p.type === 'timeZoneName')?.value ?? 'GMT';
  const hours = Number(offset.replace(/^GMT/, '') || 0);
  return new Date(Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)), -hours));
}

type Found = {
  orders: { id: number; number: string }[];
  customers: { id: number; email: string }[];
  tokens: number[];
  records: { id: number; corrects?: unknown }[];
  batches: number[];
  staff: { id: number; email: string }[];
};

async function find(payload: Payload, staff: Staff, o: ClearOptions): Promise<{ error: string } | Found> {
  if (!DAY.test(o.before)) return { error: 'Choose the date to clear before.' };
  const all = async <T>(collection: CollectionSlug, where: Where) => (await payload.find({ collection, where, overrideAccess: true, depth: 0, pagination: false })).docs as T[];

  const live = await payload.count({ collection: 'orders', overrideAccess: true, where: { stripeSessionId: { like: 'cs_live_' } } });
  if (live.totalDocs) return { error: 'The shop has taken real card payments, so test data can no longer be cleared from here.' };

  const made: Where = { createdAt: { less_than: ukMidnight(o.before).toISOString() } };
  const orders = await all<{ id: number; number: string }>('orders', made);
  const remaining = await all<{ email?: string | null }>('orders', { id: { not_in: [0, ...orders.map(x => x.id)] } });
  const keep = new Set(remaining.map(x => x.email?.toLowerCase()).filter(Boolean));
  const customers = (await all<{ id: number; email: string }>('customers', made)).filter(c => !keep.has(c.email.toLowerCase()));
  const tokens = (await all<{ id: number }>('login-tokens', made)).map(t => t.id);
  const records = o.keepFoodSafety ? [] : await all<{ id: number; corrects?: unknown }>('food-safety-records', made);
  const batches = o.keepFoodSafety ? [] : (await all<{ id: number }>('batches', made)).map(b => b.id);
  const named = new Set((o.staffEmails ?? []).map(e => e.trim().toLowerCase()).filter(Boolean));
  const users = await all<{ id: number; email: string; role?: string }>('users', { active: { not_equals: false } });
  // Never the person doing the clearing, so there's always a Master admin left.
  const off = users.filter(u => u.id !== staff.id && (TEST_EMAIL.test(u.email) || named.has(u.email.toLowerCase())));
  return { orders, customers, tokens, records, batches, staff: off };
}

const toPlan = (f: Found, o: ClearOptions): ClearPlan => ({
  before: o.before,
  orders: f.orders.map(x => x.number),
  customers: f.customers.map(x => x.email),
  loginLinks: f.tokens.length,
  foodSafetyRecords: f.records.length,
  batches: f.batches.length,
  staff: f.staff.map(x => x.email),
  keptFoodSafety: !!o.keepFoodSafety,
});

/** What clearing would do, changing nothing. */
export async function planClear(payload: Payload, staff: Staff, o: ClearOptions): Promise<{ error: string } | { plan: ClearPlan }> {
  const f = await find(payload, staff, o);
  return 'error' in f ? f : { plan: toPlan(f, o) };
}

/** Clears it, working the list out again on the server rather than trusting the browser's copy. */
export async function clearTestData(payload: Payload, staff: Staff, o: ClearOptions): Promise<{ error: string } | { plan: ClearPlan; summary: string }> {
  const f = await find(payload, staff, o);
  if ('error' in f) return f;
  const del = async (collection: CollectionSlug, ids: number[]) => {
    for (const id of ids) await payload.delete({ collection, id, overrideAccess: true });
  };
  await del('orders', f.orders.map(x => x.id));
  await del('customers', f.customers.map(x => x.id));
  await del('login-tokens', f.tokens);
  // A Correction points at the record it corrects, so it goes first.
  await del('food-safety-records', f.records.filter(r => r.corrects).map(r => r.id));
  await del('food-safety-records', f.records.filter(r => !r.corrects).map(r => r.id));
  await del('batches', f.batches);
  for (const u of f.staff) await payload.update({ collection: 'users', id: u.id, data: { active: false }, overrideAccess: true });

  const p = toPlan(f, o);
  const summary = `Made before ${p.before}: ${p.orders.length} Orders, ${p.customers.length} Customers, ${p.loginLinks} Login links, ${p.foodSafetyRecords} food safety records and ${p.batches} Batches deleted; ${p.staff.length} test staff logins switched off.`;
  await logActivityAs(payload, staff.id, 'Test data cleared', summary);
  return { plan: p, summary };
}

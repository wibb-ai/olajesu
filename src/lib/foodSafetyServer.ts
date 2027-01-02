import type { Payload } from 'payload';

import type { Batch, FoodSafetyRecord, Order } from '../payload-types';
import { card, emailLayout, escapeHtml as e, muted, para, sendEmail, site } from './email';
import {
  DEFAULT_RULES,
  dueFor,
  isKitchenDay,
  judge,
  kindLabel,
  RECORD_KINDS,
  lastUseDay,
  type Delivering,
  type DueItem,
  type FoodSafetyRules,
  type RecordInput,
  type RecordKind,
  type SavedRecord,
} from './foodSafety';
import { kitchenInboxFor, longDate } from './orderEmails';
import type { OrderItem } from './orders';
import { KITCHEN_STATUSES, londonToday, ordersForDay, type Staff } from './staff';

/** The Master admin's Food safety settings, with the usual defaults for anything not set. */
export async function getFoodSafetyRules(payload: Payload): Promise<FoodSafetyRules> {
  const s = await payload.findGlobal({ slug: 'food-safety-settings', overrideAccess: true, depth: 0 }).catch(() => null);
  if (!s) return DEFAULT_RULES;
  const l = s.limits ?? {};
  const num = (v: number | null | undefined, d: number) => (typeof v === 'number' ? v : d);
  const L = DEFAULT_RULES.limits;
  return {
    kitchenDays: s.kitchenDays?.length ? s.kitchenDays : DEFAULT_RULES.kitchenDays,
    units: s.units ? s.units.map(u => ({ name: u.name, kind: u.kind, inUse: u.inUse !== false })) : DEFAULT_RULES.units,
    limits: {
      fridgeTarget: num(l.fridgeTarget, L.fridgeTarget),
      fridgeMax: num(l.fridgeMax, L.fridgeMax),
      freezerTarget: num(l.freezerTarget, L.freezerTarget),
      freezerMax: num(l.freezerMax, L.freezerMax),
      cookMin: num(l.cookMin, L.cookMin),
      coolMinutes: num(l.coolMinutes, L.coolMinutes),
      coolMax: num(l.coolMax, L.coolMax),
      deliveryMax: num(l.deliveryMax, L.deliveryMax),
      hotMin: num(l.hotMin, L.hotMin),
      chilledInMax: num(l.chilledInMax, L.chilledInMax),
      frozenInMax: num(l.frozenInMax, L.frozenInMax),
    },
    openingChecks: s.openingChecks?.length ? s.openingChecks.map(c => c.text) : DEFAULT_RULES.openingChecks,
    closingChecks: s.closingChecks?.length ? s.closingChecks.map(c => c.text) : DEFAULT_RULES.closingChecks,
    cleaningTasks: s.cleaningTasks ? s.cleaningTasks.map(t => ({ text: t.text, every: t.every })) : DEFAULT_RULES.cleaningTasks,
  };
}

const relId = (v: unknown) => (typeof v === 'number' ? v : v && typeof v === 'object' && 'id' in v ? (v as { id: number }).id : null);

const toSaved = (r: FoodSafetyRecord): SavedRecord => ({ id: r.id, kind: r.kind, day: r.day, unit: r.unit, slot: r.slot, checklist: r.checklist, batch: relId(r.batch) });

export async function recordsBetween(payload: Payload, from: string, to: string) {
  const { docs } = await payload.find({
    collection: 'food-safety-records',
    overrideAccess: true,
    depth: 1,
    pagination: false,
    sort: 'createdAt',
    where: { and: [{ day: { greater_than_equal: from } }, { day: { less_than_equal: to } }] },
  });
  return docs;
}

export async function batchesBetween(payload: Payload, from: string, to: string) {
  const { docs } = await payload.find({
    collection: 'batches',
    overrideAccess: true,
    depth: 0,
    pagination: false,
    sort: 'createdAt',
    where: { and: [{ day: { greater_than_equal: from } }, { day: { less_than_equal: to } }] },
  });
  return docs;
}

const addDays = (day: string, n: number) => {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** A Batch's state from its records: the latest cooking reading was hot enough; it has gone into the fridge. */
export function batchState(b: Batch, records: FoodSafetyRecord[]) {
  const mine = records.filter(r => relId(r.batch) === b.id);
  const cooking = mine.filter(r => r.kind === 'cooking');
  const last = cooking[cooking.length - 1];
  return {
    id: b.id,
    label: b.label,
    mealName: b.mealName,
    useBy: b.useBy,
    cooked: !!last && last.outcome !== 'problem',
    cookedAt: cooking[0]?.createdAt ?? b.createdAt,
    cooled: mine.some(r => r.kind === 'cooling'),
    servedHot: mine.filter(r => r.kind === 'cooling').pop()?.slot === 'served-hot',
  };
}

/** What these Orders' deliveries carry; Collections don't count. */
function carrying(orders: Pick<Order, 'fulfilment' | 'hotHour' | 'items'>[]): Delivering {
  const out = orders.filter(o => o.fulfilment !== 'collection');
  return {
    hot: out.some(o => typeof o.hotHour === 'number'),
    chilled: out.some(o => ((o.items ?? []) as OrderItem[]).some(it => it.meals.some(m => !m.hot))),
  };
}

/** Everything the Checks screen and the daily job need for a day. */
export async function checksForDay(payload: Payload, day: string) {
  const rules = await getFoodSafetyRules(payload);
  const [records, recent, batches, orders] = await Promise.all([
    recordsBetween(payload, day, day),
    recordsBetween(payload, addDays(day, -31), addDays(day, -1)),
    batchesBetween(payload, day, day),
    ordersForDay(payload, day),
  ]);
  // A batch can be cooled the next morning, so look a day ahead for its records too.
  const batchRecords = [...records, ...(await recordsBetween(payload, addDays(day, 1), addDays(day, 1)))];
  const states = batches.map(b => batchState(b, batchRecords));
  const delivering = carrying(orders);
  const due = dueFor(day, rules, records.map(toSaved), recent.map(toSaved), states, delivering);
  return { rules, records, batches: states, due, delivering };
}

export type SaveBody = RecordInput & { mealId?: number; batchId?: number; corrects?: number };

/**
 * Save one record from the Checks screen. Judges it against the settings; a Problem needs what
 * was done before it saves, and emails the Kitchen inbox. Cooking a Meal starts its Batch.
 */
export async function saveRecord(payload: Payload, staff: Staff, body: SaveBody): Promise<{ ok: true; outcome: string; summary: string; reason?: string } | { error: string; needsAction?: boolean; reason?: string }> {
  const kind = body.kind as RecordKind;
  if (!RECORD_KINDS.some(k => k.value === kind)) return { error: 'Unknown check.' };
  if (kind === 'review' && staff.role !== 'master-admin') return { error: 'Only the Master admin signs off the 4-weekly review.' };
  const rules = await getFoodSafetyRules(payload);
  const day = londonToday();
  const input: RecordInput = { ...body, kind, reading: num(body.reading), reading2: num(body.reading2) };

  let corrects: FoodSafetyRecord | null = null;
  if (body.corrects) {
    corrects = await payload.findByID({ collection: 'food-safety-records', id: body.corrects, overrideAccess: true, depth: 0, disableErrors: true });
    if (!corrects) return { error: 'The record being corrected wasn’t found.' };
    if (corrects.kind !== kind) return { error: 'A correction must be the same kind of check.' };
    if (!body.note?.trim()) return { error: 'Say what was wrong with the earlier record.' };
  }

  // Cooking: a new Batch for a Meal, or probing an existing Batch again.
  let batch: Batch | null = null;
  if (kind === 'cooking' || kind === 'cooling') {
    const batchId = body.batchId ?? (corrects ? relId(corrects.batch) : null);
    if (batchId) {
      batch = await payload.findByID({ collection: 'batches', id: batchId, overrideAccess: true, depth: 0, disableErrors: true });
      if (!batch) return { error: 'Batch not found.' };
    } else if (kind === 'cooling') return { error: 'Choose the Batch.' };
    input.mealName = batch?.mealName;
    if (kind === 'cooking' && !batch) {
      const meal = body.mealId ? await payload.findByID({ collection: 'meals', id: body.mealId, overrideAccess: true, depth: 0, disableErrors: true }) : null;
      if (!meal) return { error: 'Choose the Meal.' };
      input.mealName = meal.name;
    }
    if (kind === 'cooling' && batch) {
      const { docs } = await payload.find({ collection: 'food-safety-records', overrideAccess: true, depth: 0, limit: 1, sort: 'createdAt', where: { and: [{ batch: { equals: batch.id } }, { kind: { equals: 'cooking' } }] } });
      const started = docs[0]?.createdAt ?? batch.createdAt;
      input.minutes = Math.max(0, Math.round((Date.now() - Date.parse(started)) / 60_000));
    }
  }
  if (kind === 'opening' || kind === 'closing') {
    const list = kind === 'opening' ? rules.openingChecks : rules.closingChecks;
    input.checklist = list.map(item => ({ item, done: !!body.checklist?.find(c => c.item === item)?.done }));
  }
  if (kind === 'cleaning') {
    const known = new Set(rules.cleaningTasks.map(t => t.text));
    input.checklist = (body.checklist ?? []).filter(c => known.has(c.item)).map(c => ({ item: c.item, done: !!c.done }));
  }

  const j = judge(input, rules);
  if ('error' in j) return { error: j.error };
  const action = body.action?.trim() ?? '';
  if (j.outcome === 'problem' && !action) return { error: j.reason ?? 'Say what was done.', needsAction: true, reason: j.reason };

  if (kind === 'cooking' && !batch && body.mealId) {
    const meal = await payload.findByID({ collection: 'meals', id: body.mealId, overrideAccess: true, depth: 0 });
    const count = await payload.count({ collection: 'batches', overrideAccess: true });
    batch = await payload.create({
      collection: 'batches',
      overrideAccess: true,
      data: {
        label: `${meal.name}, ${shortDay(day)}, batch ${count.totalDocs + 1}`,
        meal: meal.id,
        mealName: meal.name,
        day,
        useBy: lastUseDay(day, meal.shelfLifeDays ?? 2),
        recordedBy: staff.id,
      },
    });
  }

  const summary = corrects ? `Correction: ${j.summary}` : j.summary;
  const record = await payload.create({
    collection: 'food-safety-records',
    overrideAccess: true,
    data: {
      kind,
      day,
      summary,
      outcome: j.outcome,
      reason: j.reason,
      action: action || undefined,
      note: body.note?.trim() || undefined,
      recordedBy: staff.id,
      corrects: corrects?.id,
      unit: input.unit,
      slot: input.slot,
      reading: input.reading ?? undefined,
      reading2: input.reading2 ?? undefined,
      minutes: input.minutes ?? undefined,
      batch: batch?.id,
      supplier: input.supplier?.trim() || undefined,
      item: input.item?.trim() || undefined,
      goodsType: kind === 'goods-in' ? (input.goodsType ?? 'chilled') : undefined,
      packagingOk: kind === 'goods-in' ? input.packagingOk !== false : undefined,
      found: kind === 'pest' ? !!input.found : undefined,
      checklist: input.checklist,
    },
  });

  if (j.outcome === 'problem') {
    const inbox = await kitchenInboxFor(payload);
    await sendEmail({ to: inbox, ...problemEmail(record, staff.name ?? 'Kitchen staff'), idempotencyKey: `food-safety-problem-${record.id}` });
  }
  return { ok: true, outcome: j.outcome, summary, reason: j.reason };
}

const num = (v: unknown) => (v === '' || v === null || v === undefined ? null : Number.isFinite(Number(v)) ? Number(v) : null);
const shortDay = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Europe/London' });
const timeOf = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' });

/** Sent to the Kitchen inbox the moment a Problem is recorded. */
export function problemEmail(r: Pick<FoodSafetyRecord, 'kind' | 'summary' | 'reason' | 'action' | 'createdAt' | 'day'>, by: string) {
  const subject = `Food safety problem: ${r.summary}`;
  const html = emailLayout({
    preheader: r.reason ?? r.summary,
    strip: { title: 'Food safety', sub: `${kindLabel(r.kind)} · ${longDate(r.day)}` },
    hero: { label: 'Problem recorded', line1: r.summary, line2: `By ${by} at ${timeOf(r.createdAt)}.` },
    sections: card(
      [
        r.reason ? para(`<b>Why it was flagged:</b> ${e(r.reason)}`, { margin: '0 0 10px' }) : '',
        para(`<b>What was done:</b> ${e(r.action ?? '')}`, { margin: '0 0 10px' }),
        para(muted(`It is in the Food safety records: ${site()}/kitchen/records`), { margin: '0 0 12px' }),
      ].join(''),
      { eyebrow: 'Food safety record', heading: 'Check it has been dealt with' },
    ),
    footer: 'Sent to the Kitchen inbox for every Problem on the Checks screen.',
    signOff: false,
  });
  const text = [`Food safety problem, ${longDate(r.day)} at ${timeOf(r.createdAt)}, by ${by}`, r.summary, r.reason ? `Why: ${r.reason}` : '', `What was done: ${r.action ?? ''}`, `${site()}/kitchen/records`].filter(Boolean).join('\n');
  return { subject, html, text };
}

/** Sent by the daily job when a Kitchen day ended with checks not recorded. */
export function missedChecksEmail(day: string, missed: DueItem[]) {
  const subject = `Food safety: ${missed.length} check${missed.length === 1 ? '' : 's'} missed on ${longDate(day)}`;
  const html = emailLayout({
    preheader: missed.map(m => m.label).join(', '),
    strip: { title: 'Food safety', sub: `Missed checks · ${longDate(day)}` },
    hero: { label: 'Not recorded', line1: `${missed.length} check${missed.length === 1 ? '' : 's'} missed.`, line2: `On ${longDate(day)}.` },
    sections: card(
      missed.map(m => para(`• ${e(m.label)}`, { margin: '0 0 6px' })).join('') +
        para(muted('If a check was done but not recorded, add it with a note on the Checks screen. An inspector will expect a reason for any gap.'), { margin: '12px 0 12px' }),
      { eyebrow: 'Checks screen', heading: 'What wasn’t recorded' },
    ),
    footer: 'Sent to the Kitchen inbox the evening after a Kitchen day with missed checks.',
    signOff: false,
  });
  const text = [`Food safety checks missed on ${longDate(day)}:`, ...missed.map(m => `- ${m.label}`), '', `${site()}/kitchen/checks`].join('\n');
  return { subject, html, text };
}

/** What goes out for delivery on each day in a range. */
async function deliveryDaysBetween(payload: Payload, from: string, to: string) {
  const { docs } = await payload.find({
    collection: 'orders',
    overrideAccess: true,
    depth: 0,
    pagination: false,
    select: { deliveryDate: true, fulfilment: true, hotHour: true, items: true },
    where: {
      and: [
        { deliveryDate: { greater_than_equal: `${from}T00:00:00.000Z` } },
        { deliveryDate: { less_than_equal: `${to}T23:59:59.999Z` } },
        { status: { in: [...KITCHEN_STATUSES] } },
      ],
    },
  });
  return (day: string) => carrying(docs.filter(o => o.deliveryDate.slice(0, 10) === day));
}

/**
 * The diary for a date range (records page): each day's records, oldest first, and the checks
 * missed on it. Today shows what's still due rather than missed.
 */
export async function diary(payload: Payload, from: string, to: string) {
  const rules = await getFoodSafetyRules(payload);
  const [all, batches, delivering] = await Promise.all([recordsBetween(payload, addDays(from, -31), addDays(to, 1)), batchesBetween(payload, from, to), deliveryDaysBetween(payload, from, to)]);
  const today = londonToday();
  const days: { day: string; records: FoodSafetyRecord[]; missed: DueItem[]; past: boolean }[] = [];
  for (let d = to; d >= from; d = addDays(d, -1)) {
    const records = all.filter(r => r.day === d);
    const recent = all.filter(r => r.day < d && r.day >= addDays(d, -31));
    const states = batches.filter(b => b.day === d).map(b => batchState(b, all));
    const missed = d > today ? [] : dueFor(d, rules, records.map(toSaved), recent.map(toSaved), states, delivering(d)).filter(m => !m.masterOnly);
    if (records.length || missed.length) days.push({ day: d, records, missed, past: d < today });
  }
  const corrected = new Set(all.map(r => relId(r.corrects)).filter((x): x is number => !!x));
  return { rules, days, corrected };
}

const MISSED_SENT = 'Missed food safety checks sent';

/**
 * For the daily job: email the Kitchen inbox the checks missed yesterday, if it was a Kitchen
 * day. Sent once per day (recorded in the Activity log).
 */
export async function sendMissedChecks(payload: Payload, now = new Date()) {
  const day = addDays(londonToday(now), -1);
  const rules = await getFoodSafetyRules(payload);
  if (!isKitchenDay(rules, day)) return { day, skipped: 'not a Kitchen day' };
  const done = await payload.count({ collection: 'activity-log', overrideAccess: true, where: { and: [{ action: { equals: MISSED_SENT } }, { details: { equals: day } }] } });
  if (done.totalDocs) return { day, skipped: 'already sent' };
  const { due } = await checksForDay(payload, day);
  // The 4-weekly review is the Master admin's, not a missed kitchen check.
  const missed = due.filter(d => !d.masterOnly);
  if (!missed.length) return { day, missed: 0 };
  const sent = await sendEmail({ to: await kitchenInboxFor(payload), ...missedChecksEmail(day, missed), idempotencyKey: `missed-checks-${day}` });
  if (sent.sent) await payload.create({ collection: 'activity-log', overrideAccess: true, data: { action: MISSED_SENT, details: day, staff: null } });
  return { day, missed: missed.length, sent: sent.sent };
}

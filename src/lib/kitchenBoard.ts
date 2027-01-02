import type { Payload } from 'payload';

import type { Order } from '../payload-types';
import { hourLabelFor } from './delivery';
import { kitchenLists, orderCutoff } from './orderEmails';
import type { OrderItem, OrderMeal } from './orders';
import { stepLabel, stepOf, type StepKey } from './orderSteps';
import { canSeeDeliveryDetails, londonToday, type Staff } from './staff';
import { tallyLines } from './text';

/*
 * What the kitchen screens show of an Order, worked out on the server so the address rule is kept
 * there: Kitchen staff get addresses, phone numbers and delivery notes on the delivery day only,
 * the Master admin always (staff-roles ticket).
 */

const mealLine = (m: OrderMeal) => (m.addOns ? `${m.name} + ${m.addOns}` : m.name);

export type BoardLine = { text: string; meals?: string[] };
export type BoardMeal = { line: string; allergens: string[]; mayContain: string };
export type BoardOrder = {
  id: number;
  number: string;
  status: string;
  step: StepKey;
  stepLabel: string;
  collection: boolean;
  /** "6pm to 7pm" when any of it is delivered hot: the whole Order goes out for that hour. */
  hotTime: string | null;
  name: string;
  day: string;
  lines: BoardLine[];
  mealCount: number;
  /** Each different Meal once, with its allergens as sold. */
  meals: BoardMeal[];
  allergens: string[];
  cutoff: string;
  cutoffPassed: boolean;
  total: number;
  refunded: number;
  paidAt: string | null;
  /** Null when this person mayn't see them today. */
  contact: { address: string; phone: string; notes: string; addressCheck: string } | null;
};

export function boardOrder(o: Order, staff: Staff, now = new Date()): BoardOrder {
  const items = (o.items ?? []) as OrderItem[];
  const lines = items.map(it =>
    it.kind === 'single' ? { text: `${it.qty} × ${it.label}` } : { text: `${it.qty}-Pack`, meals: tallyLines(it.meals.map(mealLine)) },
  );
  const seen = new Map<string, BoardMeal>();
  for (const it of items) for (const m of it.meals) seen.set(mealLine(m), { line: mealLine(m), allergens: m.allergens, mayContain: m.mayContain });
  const meals = [...seen.values()];
  const cutoff = orderCutoff(o);
  const day = o.deliveryDate.slice(0, 10);
  return {
    id: o.id,
    number: o.number,
    status: o.status,
    step: stepOf(o.status) ?? 'new',
    stepLabel: stepLabel(o.status, o.fulfilment),
    collection: o.fulfilment === 'collection',
    hotTime: typeof o.hotHour === 'number' ? hourLabelFor(o.hotHour) : null,
    name: o.customerName || 'Customer',
    day,
    lines,
    mealCount: items.reduce((n, it) => n + (it.kind === 'single' ? it.qty : it.meals.length), 0),
    meals,
    allergens: [...new Set(meals.flatMap(m => m.allergens))],
    cutoff: cutoff.toISOString(),
    cutoffPassed: now >= cutoff,
    total: o.total,
    refunded: o.refundedTotal ?? 0,
    paidAt: o.paidAt ?? null,
    contact: canSeeDeliveryDetails(staff, day)
      ? { address: o.deliveryAddress ?? '', phone: o.phone ?? '', notes: o.deliveryNotes ?? '', addressCheck: o.addressCheck ?? '' }
      : null,
  };
}

/** "What to cook": totals from Accepted and Cooking Orders only (New ones aren't confirmed yet). */
export function cookTotals(orders: Order[]) {
  const lists = kitchenLists(orders.filter(o => o.status === 'accepted' || o.status === 'preparing'));
  return { meals: lists.cook, addOns: lists.addOns };
}

/** Hot Orders first, by their hour, then the rest as they were. */
export const byHotHour = (a: Pick<Order, 'hotHour'>, b: Pick<Order, 'hotHour'>) => (a.hotHour ?? 99) - (b.hotHour ?? 99);

/** How many Orders go out hot in each hour: [["6pm to 7pm", 2]], Orders already out left off. */
export function hotTimes(orders: Order[]): [string, number][] {
  const hours = new Map<number, number>();
  for (const o of orders) if (typeof o.hotHour === 'number' && !['out-for-delivery', 'delivered'].includes(o.status)) hours.set(o.hotHour, (hours.get(o.hotHour) ?? 0) + 1);
  return [...hours].sort((a, b) => a[0] - b[0]).map(([h, n]) => [hourLabelFor(h), n]);
}

/** New Orders on any day from today, so none waits unseen behind the day picker. */
export async function newOrdersAllDays(payload: Payload) {
  const { docs } = await payload.find({
    collection: 'orders',
    overrideAccess: true,
    depth: 0,
    pagination: false,
    sort: 'deliveryDate',
    select: { id: true, deliveryDate: true },
    where: { and: [{ deliveryDate: { greater_than_equal: `${londonToday()}T00:00:00.000Z` } }, { status: { in: ['paid', 'partly-refunded'] } }] },
  });
  return docs.map(d => ({ id: d.id, day: d.deliveryDate.slice(0, 10) }));
}

import type { Payload } from 'payload';

import type { Order } from '../payload-types';
import { kitchenLists, orderCutoff } from './orderEmails';
import type { OrderItem, OrderMeal } from './orders';
import { stepLabel, stepOf, type StepKey } from './orderSteps';
import { canSeeDeliveryDetails, londonToday, type Staff } from './staff';
import { tally } from './text';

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
    it.kind === 'single' ? { text: `${it.qty} × ${it.label}` } : { text: `${it.qty}-Pack`, meals: tally(it.meals.map(mealLine)).split(', ') },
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

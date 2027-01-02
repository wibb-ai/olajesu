import type { Batch, Order } from '../payload-types';
import type { OrderItem, OrderMeal } from './orders';
import { refundedUnits } from './refunds';

/*
 * The Customer slip (CONTEXT.md): the printed sheet that goes in the bag. It gives the allergens
 * in writing at delivery, which the law asks for when food is ordered online, and the use-by dates.
 */

export type SlipMeal = { line: string; qty: number; allergens: string[]; mayContain: string; useBy: string | null; hot: boolean };
type SlipBatch = Pick<Batch, 'meal' | 'mealName' | 'day' | 'useBy'>;

const mealLine = (m: OrderMeal) => (m.addOns ? `${m.name} + ${m.addOns}` : m.name);

/**
 * The use-by date for a Meal: from the oldest Batch that is still in date on the delivery day, so
 * when there are two it could have come from, the slip never promises too long. Null when no
 * Batch was recorded: the date is then written in by hand.
 */
function useByFor(m: OrderMeal, day: string, batches: SlipBatch[]) {
  const dates = batches
    .filter(b => b.day <= day && b.useBy >= day)
    .filter(b => {
      const id = typeof b.meal === 'object' ? b.meal?.id : b.meal;
      return m.choice ? id === m.choice.mealId : m.name === b.mealName || m.name.startsWith(`${b.mealName},`);
    })
    .map(b => b.useBy)
    .sort();
  return dates[0] ?? null;
}

/** Each different Meal in the bag once, with how many. Refunded Meals are left out. */
export function slipMeals(order: Pick<Order, 'items' | 'refundedUnits' | 'deliveryDate'>, batches: SlipBatch[]): SlipMeal[] {
  const day = order.deliveryDate.slice(0, 10);
  const refunded = refundedUnits(order);
  const seen = new Map<string, SlipMeal>();
  ((order.items ?? []) as OrderItem[]).forEach((it, i) => {
    // Numbered the same way as orderUnits, which the refunds are recorded against.
    const units = it.kind === 'single' ? Array.from({ length: it.qty }, () => it.meals[0]) : it.meals;
    units.forEach((m, n) => {
      if (refunded.has(`${i}.${n}`)) return;
      const line = mealLine(m);
      const row = seen.get(line);
      if (row) row.qty += 1;
      else seen.set(line, { line, qty: 1, allergens: m.allergens, mayContain: m.mayContain, useBy: m.hot ? null : useByFor(m, day, batches), hot: !!m.hot });
    });
  });
  return [...seen.values()];
}

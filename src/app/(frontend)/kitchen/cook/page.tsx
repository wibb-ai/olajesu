import Link from 'next/link';

import { BatchPanel } from '../../../../components/kitchen/Checks';
import { StartCookingAll } from '../../../../components/kitchen/Board';
import { DayPicker, KitchenChrome } from '../../../../components/kitchen/KitchenChrome';
import s from '../../../../components/shop/shop.module.css';
import { checksForDay } from '../../../../lib/foodSafetyServer';
import { cookTotals } from '../../../../lib/kitchenBoard';
import { londonToday } from '../../../../lib/staff';
import { longDay, pickDay, requireStaff } from '../shared';

type Props = { searchParams: Promise<{ date?: string }> };

/** Cook list: how many of each Meal and Option, and each Add-on, from a day's Accepted and Cooking Orders; and today's Batches. */
export default async function Cook({ searchParams }: Props) {
  const { payload, staff } = await requireStaff(['master-admin', 'kitchen']);
  const { date, orders, days } = await pickDay(payload, (await searchParams).date);
  const totals = cookTotals(orders);
  const lists = { cook: totals.meals, addOns: totals.addOns };
  const mealCount = lists.cook.reduce((n, [, c]) => n + c, 0);
  const accepted = orders.filter(o => o.status === 'accepted').length;
  const waiting = orders.filter(o => o.status === 'paid' || o.status === 'partly-refunded').length;
  // Food safety: today's checks still due, and today's Batches.
  const checks = await checksForDay(payload, londonToday());
  const due = checks.due.filter(d => staff.role === 'master-admin' || !d.masterOnly);
  const meals = await payload.find({ collection: 'meals', overrideAccess: true, depth: 0, pagination: false, sort: 'sortOrder', select: { name: true, status: true }, where: { status: { not_equals: 'hidden' } } });

  return (
    <KitchenChrome role={staff.role} name={staff.name ?? undefined}>
      {due.length > 0 && (
        <Link href="/kitchen/checks" className={s.calloutWarn} style={{ display: 'block', textDecoration: 'none', fontSize: 15, margin: '0 0 14px' }}>
          <b>{due.length} food safety check{due.length === 1 ? '' : 's'} due today:</b> {due.slice(0, 3).map(d => d.label).join('; ')}
          {due.length > 3 ? '…' : ''} <u>Open Checks</u>
        </Link>
      )}
      <DayPicker days={days} current={date} base="/kitchen/cook" />
      <div className={s.eyebrow}>Cook list</div>
      <h1 className={s.h2}>
        {mealCount} Meal{mealCount === 1 ? '' : 's'} <span className={s.accent}>for {longDay(date)}.</span>
      </h1>
      <p className={s.subtle} style={{ margin: '0 0 14px' }}>
        From Accepted and Cooking Orders.{waiting ? ` ${waiting} New Order${waiting === 1 ? '' : 's'} to accept on the Orders board first.` : ''}
      </p>
      <div style={{ margin: '0 0 16px' }}>
        <StartCookingAll date={date} accepted={accepted} />
      </div>

      {!lists.cook.length && <div className={s.empty}>Nothing to cook for this day yet.</div>}

      {lists.cook.length > 0 && (
        <section className={s.panel}>
          <h2 className={s.panelTitle}>Meals</h2>
          {lists.cook.map(([name, count]) => (
            <div key={name} className={s.row} style={{ fontSize: 17, alignItems: 'center' }}>
              <span style={{ fontWeight: 700 }}>{name}</span>
              <b style={{ color: 'var(--jollof)', fontSize: 24 }}>{count}</b>
            </div>
          ))}
        </section>
      )}
      {lists.addOns.length > 0 && (
        <section className={s.panel}>
          <h2 className={s.panelTitle}>Add-ons</h2>
          {lists.addOns.map(([name, count]) => (
            <div key={name} className={s.row} style={{ fontSize: 17, alignItems: 'center' }}>
              <span style={{ fontWeight: 700 }}>{name}</span>
              <b style={{ color: 'var(--jollof)', fontSize: 24 }}>{count}</b>
            </div>
          ))}
        </section>
      )}
      <BatchPanel meals={meals.docs.map(m => ({ id: m.id, name: m.name }))} batches={checks.batches} cookMin={checks.rules.limits.cookMin} />
    </KitchenChrome>
  );
}

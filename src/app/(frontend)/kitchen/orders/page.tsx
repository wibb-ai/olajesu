import Link from 'next/link';

import { Board, StartCookingAll } from '../../../../components/kitchen/Board';
import b from '../../../../components/kitchen/board.module.css';
import { DayPicker, KitchenChrome } from '../../../../components/kitchen/KitchenChrome';
import s from '../../../../components/shop/shop.module.css';
import { checksForDay } from '../../../../lib/foodSafetyServer';
import { boardOrder, byHotHour, cookTotals, hotTimes, newOrdersAllDays } from '../../../../lib/kitchenBoard';
import { londonToday } from '../../../../lib/staff';
import { longDay, pickDay, requireStaff } from '../shared';

type Props = { searchParams: Promise<{ date?: string }> };

const shortDay = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Europe/London' });

/**
 * The Orders board (kitchen home): each Order moves on by itself, New → Accepted → Cooking →
 * Packed → Out for delivery or Ready to collect → Done, with "What to cook" totals for batch
 * cooking at the top. Everything the kitchen needs day to day, without going into Admin.
 */
export default async function OrdersBoard({ searchParams }: Props) {
  const { payload, staff } = await requireStaff(['master-admin', 'kitchen']);
  const { date, orders, days } = await pickDay(payload, (await searchParams).date);
  const [newAll, checks] = await Promise.all([newOrdersAllDays(payload), checksForDay(payload, londonToday())]);
  const hot = hotTimes(orders);
  const board = [...orders].sort(byHotHour).map(o => boardOrder(o, staff));
  const cook = cookTotals(orders);
  const accepted = orders.filter(o => o.status === 'accepted').length;
  const cookCount = cook.meals.reduce((n, [, c]) => n + c, 0);
  const newHere = board.filter(o => o.step === 'new').length;
  const due = checks.due.filter(d => staff.role === 'master-admin' || !d.masterOnly);

  // New Orders waiting on other days.
  const elsewhere = new Map<string, number>();
  for (const n of newAll) if (n.day !== date) elsewhere.set(n.day, (elsewhere.get(n.day) ?? 0) + 1);

  return (
    <KitchenChrome role={staff.role} name={staff.name ?? undefined} wide>
      {due.length > 0 && (
        <Link href="/kitchen/checks" className={s.calloutWarn} style={{ display: 'block', textDecoration: 'none', fontSize: 15, margin: '0 0 14px' }}>
          <b>{due.length} food safety check{due.length === 1 ? '' : 's'} due today:</b> {due.slice(0, 3).map(d => d.label).join('; ')}
          {due.length > 3 ? '…' : ''} <u>Open Checks</u>
        </Link>
      )}
      {elsewhere.size > 0 && (
        <div className={s.calloutWarn} style={{ fontSize: 15, margin: '0 0 14px', display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <b>New Orders on other days:</b>
          {[...elsewhere].map(([d, n]) => (
            <Link key={d} href={`/kitchen/orders?date=${d}`} className={s.chip} style={{ textDecoration: 'none' }}>
              {shortDay(d)}: {n} New
            </Link>
          ))}
        </div>
      )}
      <DayPicker days={days} current={date} base="/kitchen/orders" />
      <div className={s.eyebrow}>Orders</div>
      <h1 className={s.h2}>
        {board.length} Order{board.length === 1 ? '' : 's'} <span className={s.accent}>for {longDay(date)}.</span>
      </h1>

      <section className={s.panel}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center', margin: '0 0 10px' }}>
          <h2 className={s.panelTitle} style={{ margin: 0 }}>
            What to cook · {cookCount} Meal{cookCount === 1 ? '' : 's'}
          </h2>
          <StartCookingAll date={date} accepted={accepted} />
        </div>
        <p className={s.subtle} style={{ margin: '0 0 10px', fontSize: 14 }}>
          From Accepted and Cooking Orders.{newHere ? ` ${newHere} New Order${newHere === 1 ? ' isn’t' : 's aren’t'} counted until accepted.` : ''}
        </p>
        {hot.length > 0 && (
          <div className={s.calloutWarn} style={{ margin: '0 0 12px', fontSize: 15 }}>
            <b>Hot deliveries:</b> {hot.map(([time, n]) => `${time}, ${n} Order${n === 1 ? '' : 's'}`).join('; ')}
          </div>
        )}
        {cook.meals.length ? (
          <div className={b.cook}>
            {cook.meals.map(([name, n]) => (
              <div key={name} className={b.cookRow}>
                <span>{name}</span>
                <b>{n}</b>
              </div>
            ))}
            {cook.addOns.map(([name, n]) => (
              <div key={`a-${name}`} className={b.cookRow}>
                <span>{name} (Add-on)</span>
                <b>{n}</b>
              </div>
            ))}
          </div>
        ) : (
          <div className={s.subtle}>Nothing to cook yet. Accept the New Orders first.</div>
        )}
      </section>

      <Board date={date} orders={board} newIds={newAll.map(n => n.id)} />
    </KitchenChrome>
  );
}

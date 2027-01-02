import Link from 'next/link';
import { notFound } from 'next/navigation';

import { StepButtons } from '../../../../../components/kitchen/Board';
import b from '../../../../../components/kitchen/board.module.css';
import { KitchenChrome } from '../../../../../components/kitchen/KitchenChrome';
import { RefundForm } from '../../../../../components/kitchen/RefundForm';
import s from '../../../../../components/shop/shop.module.css';
import { cutoffLabel } from '../../../../../lib/delivery';
import { boardOrder } from '../../../../../lib/kitchenBoard';
import { KITCHEN_STATUSES, nextStep, previousStep, STEPS } from '../../../../../lib/orderSteps';
import { orderUnits, refundable, refundedUnits } from '../../../../../lib/refunds';
import { longDay, requireStaff } from '../../shared';

type Props = { params: Promise<{ id: string }> };

const gbp = (n: number) => `£${n.toFixed(2).replace(/\.00$/, '')}`;
const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Europe/London' });
const mapsLink = (address: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address.replace(/\n/g, ', '))}`;

/**
 * One Order, for the kitchen: its step and the buttons to move it on, every Meal with its
 * allergens, and delivery or collection details (Kitchen staff: on the delivery day only).
 * The Master admin also refunds Meals here, or rejects or cancels the Order with a full refund.
 */
export default async function KitchenOrder({ params }: Props) {
  const { payload, staff } = await requireStaff(['master-admin', 'kitchen']);
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const order = await payload.findByID({ collection: 'orders', id: Number(id), overrideAccess: true, showHiddenFields: true, disableErrors: true, depth: 0 });
  if (!order || order.status === 'awaiting-payment' || order.status === 'expired') notFound();

  const o = boardOrder(order, staff);
  const master = staff.role === 'master-admin';
  const onSteps = (KITCHEN_STATUSES as readonly string[]).includes(order.status);
  const fulfilment = order.fulfilment;
  const at = STEPS.findIndex(st => st.key === o.step);
  const left = refundable(order);
  const done = refundedUnits(order);
  const units = orderUnits(order).map(u => ({ ...u, refunded: done.has(u.key) }));

  return (
    <KitchenChrome role={staff.role} name={staff.name ?? undefined}>
      <p style={{ margin: '0 0 10px' }}>
        <Link href={`/kitchen/orders?date=${o.day}`} className={s.linkBtn}>
          All Orders for {longDay(o.day)}
        </Link>
      </p>
      <div className={s.eyebrow}>Order {o.number}</div>
      <h1 className={s.h2}>
        {o.name} <span className={s.accent}>· {o.stepLabel}</span>
      </h1>
      <p className={s.subtle} style={{ margin: '0 0 14px' }}>
        {o.collection ? 'Collecting' : 'Delivery'} on {longDay(o.day)} · {o.mealCount} Meal{o.mealCount === 1 ? '' : 's'} · {gbp(o.total)} paid
        {o.paidAt ? ` ${when(o.paidAt)}` : ''} · cut-off {cutoffLabel(o.cutoff)}
        {o.refunded > 0 && ` · ${gbp(o.refunded)} refunded`}
      </p>

      {o.hotTime && <div className={b.hot} style={{ margin: '0 0 14px' }}>HOT: deliver between {o.hotTime.replace(' to ', ' and ')}</div>}

      {onSteps && (
        <>
          <div className={b.steps} aria-label="Steps">
            {STEPS.map((st, i) => (
              <span key={st.key} className={`${b.step} ${i < at ? b.stepDone : i === at ? b.stepNow : ''}`}>
                {i < at ? '✓ ' : ''}
                {st.key === 'out' ? (o.collection ? 'Ready to collect' : 'Out for delivery') : st.key === 'done' ? (o.collection ? 'Collected' : 'Delivered') : st.label}
              </span>
            ))}
          </div>
          {o.step === 'new' && o.cutoffPassed && <div className={b.late}>Not accepted yet, and the cut-off has passed. Accept it now, or reject it.</div>}
          <StepButtons id={o.id} slip={o.step !== 'new' && o.step !== 'accepted'} next={nextStep(order.status, fulfilment)} back={previousStep(order.status, fulfilment)} />
          {o.step === 'accepted' || o.step === 'new' ? null : (
            <p className={s.subtle} style={{ margin: '-6px 0 14px', fontSize: 13 }}>
              Tapped by mistake? Use “Back to…” to undo one step. Redoing a step the same day doesn’t email the Customer again.
            </p>
          )}
        </>
      )}

      <section className={s.panel}>
        <h2 className={s.panelTitle}>What’s in it</h2>
        <ul className={b.lines} style={{ fontSize: 17 }}>
          {o.lines.map((l, i) => (
            <li key={i} style={{ marginBottom: 6 }}>
              <b>{l.text}</b>
              {l.meals && (
                <div className={b.packMeals}>
                  {l.meals.map(m => (
                    <div key={m}>{m}</div>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
        <h3 style={{ fontSize: 15, margin: '14px 0 6px', textTransform: 'uppercase' }}>Allergens, as sold</h3>
        {o.meals.map(m => (
          <div key={m.line} className={s.rowCol} style={{ fontSize: 14 }}>
            <b>{m.line}</b>
            <span className={s.subtle}>
              {m.allergens.length ? `Contains ${m.allergens.join(', ')}` : 'None of the 14 allergens'}
              {m.mayContain ? `. May contain ${m.mayContain}` : ''}
            </span>
          </div>
        ))}
      </section>

      <section className={s.panel}>
        <h2 className={s.panelTitle}>{o.collection ? 'Collection' : 'Delivery'}</h2>
        {o.contact ? (
          <>
            {!o.collection && <div style={{ whiteSpace: 'pre-line', fontSize: 16, lineHeight: 1.5, margin: '0 0 8px' }}>{o.contact.address || 'No address'}</div>}
            {o.contact.addressCheck && <div className={s.calloutWarn} style={{ margin: '0 0 10px' }}>Check: {o.contact.addressCheck}</div>}
            {o.contact.notes && <div className={s.calloutWarn} style={{ margin: '0 0 10px' }}>Note from the Customer: {o.contact.notes}</div>}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {!o.collection && o.contact.address && (
                <a className={s.smallPillLight} href={mapsLink(o.contact.address)} target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, padding: '12px 14px' }}>
                  Open in maps
                </a>
              )}
              {o.contact.phone && (
                <a className={s.smallPillLight} href={`tel:${o.contact.phone.replace(/[^\d+]/g, '')}`} style={{ fontSize: 12, padding: '12px 14px' }}>
                  Call {o.contact.phone}
                </a>
              )}
            </div>
          </>
        ) : (
          <p className={s.subtle} style={{ margin: 0 }}>
            The address, phone number and any note show here on {longDay(o.day)}, the delivery day.
          </p>
        )}
      </section>

      {(order.refunds ?? []).length > 0 && (
        <section className={s.panel}>
          <h2 className={s.panelTitle}>Refunds so far</h2>
          {(order.refunds ?? []).map((r, i) => (
            <div key={i} className={s.rowCol}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <b>{gbp(r.amount ?? 0)}</b>
                <span className={s.subtle}>{r.at ? when(r.at) : ''}</span>
              </div>
              <div className={s.subtle}>{r.reason}</div>
              <div className={s.subtle} style={{ whiteSpace: 'pre-line' }}>
                {r.details}
              </div>
            </div>
          ))}
        </section>
      )}

      {!onSteps ? (
        <div className={s.empty}>{order.status === 'cancelled' ? `This Order was ${order.cancelledBy === 'kitchen' ? 'rejected or cancelled by the kitchen' : 'cancelled by the Customer'}.` : 'Everything on this Order has been refunded.'}</div>
      ) : master ? (
        left > 0 && <RefundForm orderId={order.id} units={units} left={left} hasPayment={!!order.stripePaymentIntentId} rejecting={o.step === 'new'} />
      ) : (
        o.step === 'new' && (
          <p className={s.subtle}>Can’t make this Order? Ask the Master admin to reject it: the Customer gets a full refund and an apology.</p>
        )
      )}

      {master && (
        <p style={{ marginTop: 18 }}>
          <a href={`/admin/collections/orders/${order.id}`} className={s.linkBtn}>
            The full record in the dashboard
          </a>
        </p>
      )}
    </KitchenChrome>
  );
}

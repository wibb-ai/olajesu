import { notFound } from 'next/navigation';

import { ReceiptFrame } from '../../../../../../components/kitchen/Receipt';
import r from '../../../../../../components/kitchen/receipt.module.css';
import { businessConfig } from '../../../../../../config/businessConfig';
import { slipMeals } from '../../../../../../lib/customerSlip';
import { batchesBetween } from '../../../../../../lib/foodSafetyServer';
import { requireStaff } from '../../../shared';

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ print?: string }> };

const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/London' });
const shortDay = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Europe/London' });
/** Far enough back for any Shelf life. */
const daysBefore = (iso: string, n: number) => new Date(Date.parse(`${iso}T12:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10);

/**
 * The Customer slip for one Order, printed when it's packed: each Meal's allergens and use-by
 * date, and how to keep and reheat them. No address, phone number or prices.
 */
export default async function Slip({ params, searchParams }: Props) {
  const { payload } = await requireStaff(['master-admin', 'kitchen']);
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const order = await payload.findByID({ collection: 'orders', id: Number(id), overrideAccess: true, disableErrors: true, depth: 0 });
  if (!order || ['awaiting-payment', 'expired', 'cancelled', 'refunded'].includes(order.status)) notFound();

  const deliveryDay = order.deliveryDate.slice(0, 10);
  const meals = slipMeals(order, await batchesBetween(payload, daysBefore(deliveryDay, 31), deliveryDay));
  const undated = meals.filter(m => !m.useBy && !m.hot);
  const anyHot = meals.some(m => m.hot);
  const anyChilled = meals.some(m => !m.hot);
  const name = (order.customerName ?? '').trim().split(/\s+/)[0];
  const { business, contact } = businessConfig;

  return (
    <ReceiptFrame
      back={`/kitchen/orders/${order.id}`}
      autoPrint={(await searchParams).print === '1'}
      warning={
        undated.length > 0
          ? `No batch in Checks for ${undated.map(m => m.line).join(', ')}. Write the use-by date on the slip by hand, or record the batch and print again.`
          : undefined
      }
    >
      <div className={r.center}>
        <div className={r.brand}>OLAJESU</div>
        <div className={r.big}>{name ? `Enjoy your meals, ${name}` : 'Enjoy your meals'}</div>
        <div>
          Order {order.number} · {day(deliveryDay)}
        </div>
      </div>
      <hr className={r.rule} />
      <div style={{ fontWeight: 800 }}>{anyChilled ? 'ALLERGENS AND USE-BY DATES' : 'ALLERGENS'}</div>
      {meals.map(m => (
        <div key={m.line} className={r.slipMeal}>
          <div style={{ fontWeight: 800 }}>
            {m.qty} × {m.line}
          </div>
          {m.hot ? (
            <div>
              <b>Eat straight away</b>
            </div>
          ) : (
            <div>
              Use by: <b>{m.useBy ? shortDay(m.useBy) : '____ / ____ / ____'}</b>
            </div>
          )}
          <div>{m.allergens.length ? <>Contains: <b>{m.allergens.join(', ')}</b></> : 'Contains none of the 14 allergens'}</div>
          {m.mayContain && <div>May contain: {m.mayContain}</div>}
        </div>
      ))}
      <div className={r.small}>Everything is cooked in one kitchen that handles all 14 major allergens, so we can&apos;t promise any meal is free from traces.</div>
      <hr className={r.rule} />
      {anyHot && (
        <>
          <div style={{ fontWeight: 800 }}>DELIVERED HOT</div>
          <div>Eat these meals while they&apos;re hot. Please don&apos;t keep or reheat them.</div>
        </>
      )}
      {anyChilled && (
        <>
          <div style={{ fontWeight: 800, marginTop: anyHot ? '2mm' : 0 }}>{anyHot ? 'CHILLED MEALS' : 'KEEP IT FRESH'}</div>
          <div>Put {anyHot ? 'these' : 'your meals'} in the fridge (5°C or colder) straight away.</div>
          <div>Heat until piping hot all the way through. Don&apos;t reheat more than once.</div>
        </>
      )}
      <hr className={r.rule} />
      <div className={`${r.center} ${r.small}`}>
        Something not right? Tell us within 24 hours.
        <br />
        {contact.email}
        <br />
        {business.name}, {contact.address.full}
      </div>
    </ReceiptFrame>
  );
}

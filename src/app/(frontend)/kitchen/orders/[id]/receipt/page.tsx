import { notFound } from 'next/navigation';

import { ReceiptFrame } from '../../../../../../components/kitchen/Receipt';
import r from '../../../../../../components/kitchen/receipt.module.css';
import { boardOrder } from '../../../../../../lib/kitchenBoard';
import { requireStaff } from '../../../shared';

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ print?: string }> };

const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/London' });
const printedAt = () => new Date().toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' });

/**
 * The kitchen ticket for one Order, for a receipt printer: what's in it with allergens, and
 * delivery details under the same rule as the screens (Kitchen staff: on the delivery day only).
 * No prices. ?print=1 opens the print dialog straight away.
 */
export default async function Receipt({ params, searchParams }: Props) {
  const { payload, staff } = await requireStaff(['master-admin', 'kitchen']);
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const order = await payload.findByID({ collection: 'orders', id: Number(id), overrideAccess: true, disableErrors: true, depth: 0 });
  if (!order || order.status === 'awaiting-payment' || order.status === 'expired') notFound();
  const o = boardOrder(order, staff);
  const cancelled = order.status === 'cancelled' || order.status === 'refunded';

  return (
    <ReceiptFrame back={`/kitchen/orders/${o.id}`} autoPrint={(await searchParams).print === '1' && !cancelled}>
      <div className={r.center}>
        <div className={r.brand}>OLAJESU</div>
        <div className={r.number}>{o.number}</div>
        <div className={r.big}>{o.collection ? 'COLLECTION' : 'DELIVERY'}</div>
        <div>{day(o.day)}</div>
      </div>
      {o.hotTime && <div className={r.box}>HOT: {o.hotTime}</div>}
      {cancelled && <div className={r.box}>CANCELLED: DO NOT MAKE</div>}
      <hr className={r.rule} />
      <div className={r.big}>{o.name}</div>
      <div className={r.small}>
        {o.mealCount} Meal{o.mealCount === 1 ? '' : 's'}
      </div>
      <hr className={r.rule} />
      {o.lines.map((l, i) => (
        <div key={i} className={r.line}>
          {l.text}
          {l.meals?.map(m => (
            <div key={m} className={r.sub}>
              - {m}
            </div>
          ))}
        </div>
      ))}
      {o.refunded > 0 && <div className={r.box}>Part refunded: check the Order before packing</div>}
      <hr className={r.rule} />
      <div style={{ fontWeight: 800 }}>ALLERGENS</div>
      {o.meals.map(m => (
        <div key={m.line} className={r.small} style={{ margin: '0 0 1mm' }}>
          <b>{m.line}:</b> {m.allergens.length ? m.allergens.join(', ') : 'none of the 14'}
          {m.mayContain ? `. May contain ${m.mayContain}` : ''}
        </div>
      ))}
      {o.contact && (
        <>
          <hr className={r.rule} />
          {!o.collection && <div style={{ whiteSpace: 'pre-line', fontWeight: 700 }}>{o.contact.address || 'No address'}</div>}
          {o.contact.phone && <div>{o.contact.phone}</div>}
          {o.contact.notes && <div className={r.box}>Note: {o.contact.notes}</div>}
          {o.contact.addressCheck && <div className={r.box}>Check: {o.contact.addressCheck}</div>}
        </>
      )}
      <hr className={r.rule} />
      <div className={`${r.center} ${r.small}`}>Printed {printedAt()}</div>
    </ReceiptFrame>
  );
}

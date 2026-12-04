import config from '@payload-config';
import { getPayload } from 'payload';

import { logActivityAs } from '../../../../../lib/activity';
import { fromThisSite, json } from '../../../../../lib/http';
import { DELIVERY_DAY_STATUSES, KITCHEN_STATUSES, nextStep, previousStep, stepLabel } from '../../../../../lib/orderSteps';
import { canSeeDeliveryDetails, currentStaff } from '../../../../../lib/staff';

/**
 * Moves one Order to its next kitchen step, or one step back after a mistaken tap. Body: { to }.
 * Kitchen staff and the Master admin. Out for delivery, Ready to collect and Delivered are
 * for the delivery day only, unless you're the Master admin (staff-roles ticket). Accepted, Out
 * for delivery and Ready to collect email the Customer (Orders collection hook).
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!fromThisSite(request)) return json({ error: 'Not allowed.' }, 403);
  const payload = await getPayload({ config });
  const staff = await currentStaff(payload);
  if (!staff) return json({ error: 'Please sign in again.' }, 401);

  const { id } = await params;
  const body = (await request.json().catch(() => ({}))) as { to?: unknown };
  const order = /^\d+$/.test(id) ? await payload.findByID({ collection: 'orders', id: Number(id), overrideAccess: true, disableErrors: true, depth: 0 }) : null;
  if (!order || !(KITCHEN_STATUSES as readonly string[]).includes(order.status)) return json({ error: 'This Order isn’t on the kitchen screens any more. Refresh the page.' }, 404);

  const to = typeof body.to === 'string' ? body.to : '';
  if (to === order.status) return json({ ok: true, status: order.status });
  const forward = nextStep(order.status, order.fulfilment)?.status === to;
  const back = previousStep(order.status, order.fulfilment)?.status === to;
  if (!forward && !back) return json({ error: `Someone else has moved this Order: it’s now ${stepLabel(order.status, order.fulfilment)}. Refresh the page.` }, 409);
  if ((DELIVERY_DAY_STATUSES.includes(to) || DELIVERY_DAY_STATUSES.includes(order.status)) && !canSeeDeliveryDetails(staff, order.deliveryDate)) {
    return json({ error: 'That can only be done on the delivery day.' }, 403);
  }

  const packedAt = to === 'packed' ? new Date().toISOString() : order.status === 'packed' && back ? null : undefined;
  await payload.update({
    collection: 'orders',
    id: order.id,
    overrideAccess: true,
    data: { status: to as typeof order.status, ...(packedAt !== undefined ? { packedAt } : {}) },
  });
  if (back) await logActivityAs(payload, staff.id, 'Order step undone', `${order.number}: back to ${stepLabel(to, order.fulfilment)}`);
  return json({ ok: true, status: to });
}

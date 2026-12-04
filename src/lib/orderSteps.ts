/*
 * The kitchen steps an Order moves through, one Order at a time (CONTEXT.md: Order step):
 * New (paid) → Accepted → Cooking → Packed → Out for delivery or Ready to collect → Delivered or Collected.
 * Cancelled and refunded Orders leave the steps. A part refund leaves the Order on its step.
 * Pure data, so the collection, emails and screens can all import it.
 */

/** Orders the kitchen works on: paid and not cancelled or fully refunded. "partly-refunded" is from before part refunds kept the step. */
export const KITCHEN_STATUSES = ['paid', 'accepted', 'preparing', 'packed', 'ready', 'out-for-delivery', 'delivered', 'partly-refunded'] as const;

/** Paid and still to go out: the Customer can cancel (before the Cut-off). */
export const NOT_YET_OUT = ['paid', 'accepted', 'preparing', 'packed', 'partly-refunded'] as const;

export type StepKey = 'new' | 'accepted' | 'cooking' | 'packed' | 'out' | 'done';

export const STEPS: { key: StepKey; label: string; statuses: readonly string[] }[] = [
  { key: 'new', label: 'New', statuses: ['paid', 'partly-refunded'] },
  { key: 'accepted', label: 'Accepted', statuses: ['accepted'] },
  { key: 'cooking', label: 'Cooking', statuses: ['preparing'] },
  { key: 'packed', label: 'Packed', statuses: ['packed'] },
  { key: 'out', label: 'Out or ready', statuses: ['out-for-delivery', 'ready'] },
  { key: 'done', label: 'Done', statuses: ['delivered'] },
];

export const stepOf = (status: string): StepKey | null => STEPS.find(s => s.statuses.includes(status))?.key ?? null;

type Fulfilment = 'delivery' | 'collection' | string | null | undefined;

/** The status for a step, for this Order (collections are "Ready to collect" rather than "Out for delivery"). */
export const statusFor = (step: StepKey, fulfilment: Fulfilment) =>
  ({ new: 'paid', accepted: 'accepted', cooking: 'preparing', packed: 'packed', out: fulfilment === 'collection' ? 'ready' : 'out-for-delivery', done: 'delivered' })[step];

/** What this Order's step is called, in the kitchen's words. */
export function stepLabel(status: string, fulfilment: Fulfilment) {
  const collect = fulfilment === 'collection';
  switch (status) {
    case 'paid':
    case 'partly-refunded':
      return 'New';
    case 'accepted':
      return 'Accepted';
    case 'preparing':
      return 'Cooking';
    case 'packed':
      return 'Packed';
    case 'ready':
      return 'Ready to collect';
    case 'out-for-delivery':
      return 'Out for delivery';
    case 'delivered':
      return collect ? 'Collected' : 'Delivered';
    case 'cancelled':
      return 'Cancelled';
    case 'refunded':
      return 'Refunded';
    case 'awaiting-payment':
      return 'Not paid';
    case 'expired':
      return 'Checkout abandoned';
    default:
      return status;
  }
}

/** The button that moves an Order on from this status, or null at the end. */
export function nextStep(status: string, fulfilment: Fulfilment): { status: string; label: string } | null {
  const i = STEPS.findIndex(s => s.key === stepOf(status));
  if (i < 0 || i === STEPS.length - 1) return null;
  const next = STEPS[i + 1].key;
  const to = statusFor(next, fulfilment);
  const label = { accepted: 'Accept', cooking: 'Start cooking', packed: 'Packed', out: fulfilment === 'collection' ? 'Ready to collect' : 'Out for delivery', done: fulfilment === 'collection' ? 'Collected' : 'Delivered', new: '' }[next];
  return { status: to, label };
}

/** One step back, for a tap made by mistake. Never back to New: an accepted Order stays accepted. */
export function previousStep(status: string, fulfilment: Fulfilment): { status: string; label: string } | null {
  const i = STEPS.findIndex(s => s.key === stepOf(status));
  if (i < 2) return null;
  const prev = STEPS[i - 1];
  return { status: statusFor(prev.key, fulfilment), label: `Back to ${stepLabel(statusFor(prev.key, fulfilment), fulfilment)}` };
}

/** Steps that happen on the delivery day itself, so Kitchen staff (who see addresses only that day) can do them. */
export const DELIVERY_DAY_STATUSES = ['ready', 'out-for-delivery', 'delivered'];

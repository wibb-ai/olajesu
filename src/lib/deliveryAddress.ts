/**
 * The delivery address, asked for on our own checkout (not on Stripe's page, where Customers
 * mistook "Shipping" for their card's billing address). The postcode is asked for separately,
 * because it sets the delivery area and fee.
 */
export type AddressLines = { line1: string; line2: string; city: string };

export const ADDRESS_LIMITS = { line1: 120, line2: 120, city: 60, deliveryNotes: 300 } as const;

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');

/** The address lines from a request, tidied; null when a required line is missing. */
export function parseAddressLines(value: unknown): AddressLines | null {
  const v = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  const lines = { line1: text(v.line1, ADDRESS_LIMITS.line1), line2: text(v.line2, ADDRESS_LIMITS.line2), city: text(v.city, ADDRESS_LIMITS.city) };
  return lines.line1 && lines.city ? lines : null;
}

/** Delivery notes from a request, or null. */
export const parseDeliveryNotes = (value: unknown) => (typeof value === 'string' ? value.trim().slice(0, ADDRESS_LIMITS.deliveryNotes) : '') || null;

/**
 * The address as the kitchen, the Delivery list and emails show it: one line each for the
 * name, the address lines, the town and the postcode (detailsFromOrder in account.ts reads it back).
 */
export const formatDeliveryAddress = (name: string | null | undefined, a: AddressLines, postcode: string) =>
  [name, a.line1, a.line2, a.city, postcode].map(l => l?.trim()).filter(Boolean).join('\n');

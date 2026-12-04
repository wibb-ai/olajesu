import { redirect } from 'next/navigation';

/** Packing is now a step on the Orders board. Kept so old links still work. */
export default async function Pack({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const { date } = await searchParams;
  redirect(date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? `/kitchen/orders?date=${date}` : '/kitchen/orders');
}

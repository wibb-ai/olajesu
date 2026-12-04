import { redirect } from 'next/navigation';

/** The Cook screen is gone: its totals are on the Orders board, and Batches are on Checks. Kept so old links still work. */
export default function Cook() {
  redirect('/kitchen/orders');
}

import config from '@payload-config';
import { timingSafeEqual } from 'crypto';
import { getPayload } from 'payload';

import { inactivityEmail } from '../../../../lib/accountEmails';
import { logActivityAs } from '../../../../lib/activity';
import { cutoffsBetween } from '../../../../lib/delivery';
import { getDeliveryRules } from '../../../../lib/deliverySettings';
import { sendEmail } from '../../../../lib/email';
import { sendMissedChecks } from '../../../../lib/foodSafetyServer';
import { sendRenewals } from '../../../../lib/trainingServer';
import { sendCutoffLists, sendOrderConfirmation } from '../../../../lib/orderEmails';
import { shopEnabled } from '../../../../lib/shop';

/**
 * Run twice a day by Vercel Cron (vercel.json): just after midnight and just after 12 noon (UTC,
 * so 1:15am and 1:15pm in summer), after the midnight and same-day noon Cut-offs. Every step is
 * safe to repeat: each send is recorded or de-duplicated, so the second run only catches up.
 * - After each Cut-off, emails the kitchen the Cook, Packing and Delivery lists.
 * - Emails the kitchen any food safety checks missed on the last Kitchen day.
 * - On Mondays, emails the kitchen any training expired or renewing within 30 days.
 * - Every day, retries any paid Order's confirmation email that failed to send.
 * Vercel sends "Authorization: Bearer $CRON_SECRET"; anything else is refused.
 */
const LISTS_SENT = 'Kitchen lists sent';

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get('authorization') ?? '';
  const expected = `Bearer ${secret}`;
  if (!secret || auth.length !== expected.length || !timingSafeEqual(Buffer.from(auth), Buffer.from(expected))) {
    return new Response('Unauthorized', { status: 401 });
  }

  const payload = await getPayload({ config });
  const report: Record<string, unknown> = {};

  // Food safety: the kitchen keeps its records whether or not the shop is live.
  report.foodSafety = await sendMissedChecks(payload).catch(err => ({ error: String(err) }));
  report.training = await sendRenewals(payload).catch(err => ({ error: String(err) }));

  // Nothing more to do until ordering is live.
  if (!shopEnabled()) return Response.json({ ...report, skipped: 'shop not live' });

  // Kitchen lists for each delivery date whose Cut-off has passed in the last 3 days, once each:
  // a send is recorded in the Activity log, so a late or missed run catches up without repeats.
  const now = new Date();
  const due = cutoffsBetween(await getDeliveryRules(payload), new Date(now.getTime() - 3 * 864e5), now);
  report.lists = [];
  for (const date of due) {
    const already = await payload.count({ collection: 'activity-log', overrideAccess: true, where: { and: [{ action: { equals: LISTS_SENT } }, { details: { equals: date } }] } });
    if (already.totalDocs) continue;
    const sent = await sendCutoffLists(payload, date);
    if (sent.sent) await logActivityAs(payload, null, LISTS_SENT, date);
    (report.lists as unknown[]).push({ deliveryDate: date, sent: sent.sent, error: sent.error });
  }

  const since = new Date(Date.now() - 3 * 864e5).toISOString();
  const { docs } = await payload.find({
    collection: 'orders',
    overrideAccess: true,
    depth: 0,
    pagination: false,
    where: { and: [{ status: { in: ['paid', 'accepted', 'preparing', 'packed'] } }, { confirmationSentAt: { exists: false } }, { paidAt: { greater_than: since } }] },
  });
  let retried = 0;
  for (const o of docs) if (await sendOrderConfirmation(payload, o.id)) retried++;
  report.confirmations = { unsent: docs.length, sentNow: retried };

  // Used or expired Login links are only kept a day.
  await payload.delete({ collection: 'login-tokens', overrideAccess: true, where: { createdAt: { less_than: new Date(Date.now() - 864e5).toISOString() } } });

  // Accounts unused for 3 years: warn, then delete a month later (Accounts ticket).
  const year = 365.25 * 864e5;
  const warnBefore = new Date(Date.now() - 3 * year + 30 * 864e5).toISOString();
  const toWarn = await payload.find({
    collection: 'customers',
    overrideAccess: true,
    pagination: false,
    where: { and: [{ lastActiveAt: { less_than: warnBefore } }, { inactivityWarnedAt: { exists: false } }] },
  });
  for (const c of toWarn.docs) {
    const sent = await sendEmail({ to: c.email, ...inactivityEmail(new Date(Date.now() + 30 * 864e5).toISOString()) });
    if (sent.sent) await payload.update({ collection: 'customers', id: c.id, overrideAccess: true, data: { inactivityWarnedAt: new Date().toISOString() } });
  }
  const warnedLongAgo = new Date(Date.now() - 30 * 864e5).toISOString();
  const toDelete = await payload.find({
    collection: 'customers',
    overrideAccess: true,
    pagination: false,
    where: { and: [{ inactivityWarnedAt: { less_than: warnedLongAgo } }, { lastActiveAt: { less_than: warnBefore } }] },
  });
  for (const c of toDelete.docs) await payload.delete({ collection: 'customers', id: c.id, overrideAccess: true });
  report.accounts = { warned: toWarn.docs.length, deleted: toDelete.docs.length };

  payload.logger.info({ msg: 'daily job', ...report });
  return Response.json(report);
}

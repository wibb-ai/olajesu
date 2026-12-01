import config from '@payload-config';
import { getPayload } from 'payload';

import { fromThisSite, json } from '../../../../lib/http';
import { currentStaff } from '../../../../lib/staff';
import { clearTestData, planClear, type ClearOptions } from '../../../../lib/testData';

/** Show, then clear, the test data made before launch. Master admin only. */
export async function POST(request: Request) {
  if (!fromThisSite(request)) return json({ error: 'Not allowed.' }, 403);
  const payload = await getPayload({ config });
  const staff = await currentStaff(payload);
  if (!staff) return json({ error: 'Please sign in again.' }, 401);
  if (staff.role !== 'master-admin') return json({ error: 'Only the Master admin can clear test data.' }, 403);
  const body = (await request.json().catch(() => null)) as (ClearOptions & { action?: string }) | null;
  if (!body) return json({ error: 'Nothing to do.' }, 400);
  const options: ClearOptions = { before: String(body.before ?? ''), staffEmails: Array.isArray(body.staffEmails) ? body.staffEmails.map(String) : [], keepFoodSafety: !!body.keepFoodSafety };
  const result = body.action === 'clear' ? await clearTestData(payload, staff, options) : await planClear(payload, staff, options);
  return 'error' in result ? json(result, 400) : json(result);
}

import config from '@payload-config';
import { getPayload } from 'payload';

import { saveRecord, type SaveBody } from '../../../../lib/foodSafetyServer';
import { fromThisSite, json } from '../../../../lib/http';
import { currentStaff } from '../../../../lib/staff';

/**
 * Saves a Food safety record from the kitchen Checks screen (food safety ticket). Kitchen staff
 * and the Master admin only. A Problem without what was done comes back as 400 with
 * `needsAction`, so the screen can ask for it.
 */
export async function POST(request: Request) {
  if (!fromThisSite(request)) return json({ error: 'Not allowed.' }, 403);
  const payload = await getPayload({ config });
  const staff = await currentStaff(payload);
  if (!staff) return json({ error: 'Please sign in again.' }, 401);
  const body = (await request.json().catch(() => null)) as SaveBody | null;
  if (!body || typeof body.kind !== 'string') return json({ error: 'Nothing to save.' }, 400);
  const result = await saveRecord(payload, staff, body);
  return 'error' in result ? json(result, 400) : json(result);
}

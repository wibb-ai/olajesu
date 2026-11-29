import config from '@payload-config';
import { getPayload } from 'payload';

import { fromThisSite, json } from '../../../../lib/http';
import { currentStaff } from '../../../../lib/staff';
import { saveTraining } from '../../../../lib/trainingServer';

/** The Team screen's actions: add a Kitchen team member, add a Training record, switch someone off. Master admin only. */
export async function POST(request: Request) {
  if (!fromThisSite(request)) return json({ error: 'Not allowed.' }, 403);
  const payload = await getPayload({ config });
  const staff = await currentStaff(payload);
  if (!staff) return json({ error: 'Please sign in again.' }, 401);
  if (staff.role !== 'master-admin') return json({ error: 'Only the Master admin records training.' }, 403);
  const body = (await request.json().catch(() => null)) as Parameters<typeof saveTraining>[2] | null;
  if (!body) return json({ error: 'Nothing to save.' }, 400);
  const result = await saveTraining(payload, staff, body);
  return 'error' in result ? json(result, 400) : json(result);
}

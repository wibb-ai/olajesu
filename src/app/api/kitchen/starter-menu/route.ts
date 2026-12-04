import config from '@payload-config';
import { getPayload } from 'payload';

import { logActivityAs } from '../../../../lib/activity';
import { fromThisSite, json } from '../../../../lib/http';
import { currentStaff } from '../../../../lib/staff';
import { loadStarterMenu } from '../../../../lib/starterMenu';

/** Load the launch menu (all "Not on the menu"). Master admin only; never changes what is already there. */
export async function POST(request: Request) {
  if (!fromThisSite(request)) return json({ error: 'Not allowed.' }, 403);
  const payload = await getPayload({ config });
  const staff = await currentStaff(payload);
  if (!staff) return json({ error: 'Please sign in again.' }, 401);
  if (staff.role !== 'master-admin') return json({ error: 'Only the Master admin can load the starter menu.' }, 403);
  const result = await loadStarterMenu(payload);
  if (result.added.length || result.filled.length) await logActivityAs(payload, staff.id, 'Starter menu loaded', `${result.added.length} added, ${result.filled.length} filled in`);
  return json(result);
}

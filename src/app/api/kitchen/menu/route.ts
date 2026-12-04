import config from '@payload-config';
import { getPayload } from 'payload';

import { ON_MENU } from '../../../../fields/allergens';
import { fromThisSite, json } from '../../../../lib/http';
import { currentStaff } from '../../../../lib/staff';

/**
 * Sold out, or back on: the one menu change made from the kitchen screens. Only for a Meal or
 * Add-on already on the menu; adding, hiding and editing stay in Admin. Kitchen and Master admin.
 * The change is logged by the menu's own hook ("Availability changed").
 */
export async function POST(request: Request) {
  if (!fromThisSite(request)) return json({ error: 'Not allowed.' }, 403);
  const payload = await getPayload({ config });
  const staff = await currentStaff(payload);
  if (!staff) return json({ error: 'Please sign in again.' }, 401);

  const body = (await request.json().catch(() => ({}))) as { collection?: unknown; id?: unknown; status?: unknown };
  const collection = body.collection === 'meals' || body.collection === 'add-ons' ? body.collection : null;
  const status = body.status === 'available' || body.status === 'sold-out' ? body.status : null;
  if (!collection || !status || typeof body.id !== 'number') return json({ error: 'Something went wrong.' }, 400);

  const doc = await payload.findByID({ collection, id: body.id, overrideAccess: true, disableErrors: true, depth: 0 });
  if (!doc || !ON_MENU.includes(doc.status ?? '')) return json({ error: 'That isn’t on the menu. Change it in the dashboard.' }, 404);
  if (doc.status === status) return json({ ok: true });
  try {
    await payload.update({ collection, id: doc.id, overrideAccess: true, user: staff, data: { status } });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'That couldn’t be changed.' }, 400);
  }
  return json({ ok: true });
}

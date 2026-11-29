import { ChecksScreen, type TodayRecord } from '../../../../components/kitchen/Checks';
import { KitchenChrome } from '../../../../components/kitchen/KitchenChrome';
import s from '../../../../components/shop/shop.module.css';
import { isKitchenDay } from '../../../../lib/foodSafety';
import { checksForDay } from '../../../../lib/foodSafetyServer';
import { londonToday } from '../../../../lib/staff';
import { longDay, requireStaff } from '../shared';

/** Food safety records for today (food safety ticket): what's due, and a form for each kind. */
export default async function Checks() {
  const { payload, staff } = await requireStaff(['master-admin', 'kitchen']);
  const day = londonToday();
  const { rules, records, due } = await checksForDay(payload, day);
  const corrected = new Set(records.map(r => (typeof r.corrects === 'object' && r.corrects ? r.corrects.id : r.corrects)).filter(Boolean));
  const today: TodayRecord[] = records.map(r => ({
    id: r.id,
    kind: r.kind,
    summary: r.summary,
    outcome: r.outcome,
    time: new Date(r.createdAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' }),
    by: typeof r.recordedBy === 'object' ? (r.recordedBy.name ?? 'Staff') : 'Staff',
    corrected: corrected.has(r.id),
    unit: r.unit,
    slot: r.slot,
    batchId: typeof r.batch === 'object' && r.batch ? r.batch.id : (r.batch ?? null),
  }));

  return (
    <KitchenChrome role={staff.role} name={staff.name ?? undefined}>
      <div className={s.eyebrow}>Food safety checks</div>
      <h1 className={s.h2}>
        {longDay(day)} <span className={s.accent}>{isKitchenDay(rules, day) ? 'is a Kitchen day.' : 'is not a Kitchen day.'}</span>
      </h1>
      <p className={s.subtle} style={{ margin: '0 0 14px' }}>
        Record each check as you do it. Saved records can’t be changed: use Correct to fix a mistake.
      </p>
      <ChecksScreen rules={rules} due={due.filter(d => staff.role === 'master-admin' || !d.masterOnly)}records={today} isMaster={staff.role === 'master-admin'} />
    </KitchenChrome>
  );
}

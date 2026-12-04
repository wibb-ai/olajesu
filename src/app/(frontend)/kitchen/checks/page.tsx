import Link from 'next/link';

import { BatchPanel, ChecksScreen, type TodayRecord } from '../../../../components/kitchen/Checks';
import { KitchenChrome } from '../../../../components/kitchen/KitchenChrome';
import { StatusList } from '../../../../components/kitchen/Team';
import s from '../../../../components/shop/shop.module.css';
import { isKitchenDay } from '../../../../lib/foodSafety';
import { checksForDay } from '../../../../lib/foodSafetyServer';
import { londonToday } from '../../../../lib/staff';
import { needsAttention } from '../../../../lib/training';
import { ownTraining, teamWithStatus } from '../../../../lib/trainingServer';
import { longDay, requireStaff } from '../shared';

/** Food safety records for today (food safety ticket): what's due, and a form for each kind. */
export default async function Checks() {
  const { payload, staff } = await requireStaff(['master-admin', 'kitchen']);
  const day = londonToday();
  const { rules, records, due, batches } = await checksForDay(payload, day);
  const meals = await payload.find({ collection: 'meals', overrideAccess: true, depth: 0, pagination: false, sort: 'sortOrder', select: { name: true }, where: { status: { not_equals: 'hidden' } } });
  // Training: the Master admin sees anyone needing attention; others see their own.
  const isMaster = staff.role === 'master-admin';
  const attention = isMaster ? (await teamWithStatus(payload, { activeOnly: true })).map(p => ({ name: p.name, items: needsAttention(p.status) })).filter(p => p.items.length) : [];
  const mine = isMaster ? null : await ownTraining(payload, staff.id);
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
      <ChecksScreen rules={rules} due={due.filter(d => staff.role === 'master-admin' || !d.masterOnly)} records={today} isMaster={staff.role === 'master-admin'} />
      <BatchPanel meals={meals.docs.map(m => ({ id: m.id, name: m.name }))} batches={batches} cookMin={rules.limits.cookMin} />
      {isMaster && (
        <section className={s.panel}>
          <h2 className={s.panelTitle}>Staff training</h2>
          {!attention.length && <p className={s.ok} style={{ margin: 0, fontWeight: 700 }}>✓ Everyone’s training is up to date.</p>}
          {attention.map(p => (
            <div key={p.name} style={{ marginBottom: 10 }}>
              <div style={{ fontWeight: 800 }}>{p.name}</div>
              <StatusList items={p.items} />
            </div>
          ))}
          <Link href="/kitchen/team" className={s.smallPillLight} style={{ display: 'inline-block', marginTop: 8, textDecoration: 'none' }}>
            Open the Team screen
          </Link>
        </section>
      )}
      {mine && (
        <section className={s.panel}>
          <h2 className={s.panelTitle}>Your training</h2>
          <StatusList items={mine} />
        </section>
      )}
    </KitchenChrome>
  );
}

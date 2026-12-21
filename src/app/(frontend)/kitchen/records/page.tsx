import Link from 'next/link';

import { KitchenChrome } from '../../../../components/kitchen/KitchenChrome';
import { PrintButton } from '../../../../components/shop/PrintButton';
import s from '../../../../components/shop/shop.module.css';
import { isKitchenDay, kindLabel } from '../../../../lib/foodSafety';
import { diary } from '../../../../lib/foodSafetyServer';
import { londonToday } from '../../../../lib/staff';
import { teamWithStatus } from '../../../../lib/trainingServer';
import { longDay, requireStaff } from '../shared';

type Props = { searchParams: Promise<{ from?: string; to?: string }> };
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const back = (day: string, n: number) => {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
};
const relId = (v: unknown) => (typeof v === 'object' && v ? (v as { id: number }).id : (v as number | null | undefined));

/**
 * The food safety diary for inspectors (food safety ticket): every record in a date range and
 * the checks missed each day, printable or as a CSV. Master admin only.
 */
export default async function Records({ searchParams }: Props) {
  const { payload, staff } = await requireStaff(['master-admin']);
  const q = await searchParams;
  const today = londonToday();
  const to = q.to && DAY.test(q.to) && q.to <= today ? q.to : today;
  // One week by default; Older and Newer step a week at a time. Any range up to a year can be picked for an inspector.
  let from = q.from && DAY.test(q.from) ? q.from : back(to, 6);
  if (from > to) from = to;
  if (from < back(to, 366)) from = back(to, 366);
  // The last day of the week after this one; past today, Newer goes back to the latest week.
  const newer = back(to, -7);
  const [{ rules, days, corrected }, team] = await Promise.all([diary(payload, from, to), teamWithStatus(payload, { activeOnly: true })]);
  const all = days.flatMap(d => d.records);
  const problems = all.filter(r => r.outcome === 'problem').length;
  const missed = days.filter(d => d.past).reduce((n, d) => n + d.missed.length, 0);
  const time = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' });

  return (
    <KitchenChrome role={staff.role} name={staff.name ?? undefined}>
      <div className={s.eyebrow}>Food safety records</div>
      <h1 className={s.h2}>
        {longDay(from)} <span className={s.accent}>to {longDay(to)}.</span>
      </h1>
      <p className={s.subtle} style={{ margin: '0 0 12px' }}>
        {all.length} record{all.length === 1 ? '' : 's'}, {problems} Problem{problems === 1 ? '' : 's'}, {missed} missed check{missed === 1 ? '' : 's'}. Records are kept for at least 2 years and
        can’t be edited.
      </p>
      <form className={`${s.fieldRow} ${s.noPrint}`} style={{ flexWrap: 'wrap', alignItems: 'flex-end', margin: '0 0 12px' }}>
        <label className={s.field}>
          From
          <input className={s.input} type="date" name="from" defaultValue={from} max={today} />
        </label>
        <label className={s.field}>
          To
          <input className={s.input} type="date" name="to" defaultValue={to} max={today} />
        </label>
        <button className={s.smallPill} style={{ padding: '14px 16px', fontSize: 12 }}>
          Show
        </button>
      </form>
      <div className={s.noPrint} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '0 0 16px' }}>
        <PrintButton label="Print the diary" />
        <a className={s.smallPillLight} style={{ fontSize: 12, padding: '10px 14px', textDecoration: 'none' }} href={`/api/kitchen/records?from=${from}&to=${to}`}>
          Download CSV
        </a>
        <Link className={s.smallPillLight} style={{ fontSize: 12, padding: '10px 14px', textDecoration: 'none' }} href="/admin/globals/food-safety-settings">
          Settings
        </Link>
        <Link className={s.smallPillLight} style={{ fontSize: 12, padding: '10px 14px', textDecoration: 'none' }} href="/kitchen/team">
          Kitchen team
        </Link>
      </div>

      <section className={s.panel} style={{ breakInside: 'avoid' }}>
        <h2 className={s.panelTitle} style={{ fontSize: 17 }}>
          Staff training <span className={s.subtle}>as of today</span>
        </h2>
        {!team.length && <p className={s.subtle}>No one on the Kitchen team yet.</p>}
        {team.length > 0 && (
          <div style={{ overflowX: 'auto' }}>
            <table className={s.diary}>
              <thead>
                <tr>
                  <th>Name</th>
                  {team[0].status.map(i => (
                    <th key={i.key}>{i.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {team.map(p => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 700 }}>{p.name}</td>
                    {p.status.map(i => (
                      <td key={i.key} className={i.state === 'ok' ? s.ok : i.state === 'expired' ? s.problemText : s.warnText}>
                        {i.detail}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {!days.length && <div className={s.empty}>No records in these dates.</div>}
      {days.map(d => (
        <section key={d.day} className={s.panel} style={{ breakInside: 'avoid' }}>
          <h2 className={s.panelTitle} style={{ fontSize: 17 }}>
            {longDay(d.day)} <span className={s.subtle}>{isKitchenDay(rules, d.day) ? 'Kitchen day' : ''}</span>
          </h2>
          {d.missed.length > 0 && (
            <div className={s.calloutWarn} style={{ margin: '0 0 10px' }}>
              <b>{d.past ? 'Missed' : 'Still due'}:</b> {d.missed.map(m => m.label).join('; ')}
            </div>
          )}
          {d.records.length > 0 && (
            <div style={{ overflowX: 'auto' }}>
              <table className={s.diary}>
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Record</th>
                    <th>Result</th>
                    <th>By</th>
                  </tr>
                </thead>
                <tbody>
                  {d.records.map(r => {
                    const was = corrected.has(r.id);
                    return (
                      <tr key={r.id} style={was ? { opacity: 0.6 } : undefined}>
                        <td>{time(r.createdAt)}</td>
                        <td>
                          <div style={{ fontWeight: 700, textDecoration: was ? 'line-through' : undefined }}>{r.summary}</div>
                          <div className={s.subtle} style={{ fontSize: 11 }}>
                            {kindLabel(r.kind)} · no. {r.id}
                            {was ? ' · corrected later' : ''}
                            {r.corrects ? ` · corrects no. ${relId(r.corrects)}` : ''}
                          </div>
                          {r.reason && <div className={s.subtle}>Flagged: {r.reason}</div>}
                          {r.action && <div>Done: {r.action}</div>}
                          {r.note && <div className={s.subtle}>Note: {r.note}</div>}
                        </td>
                        <td className={r.outcome === 'problem' ? s.problemText : r.outcome === 'warning' ? s.warnText : s.ok} style={{ fontWeight: 800 }}>
                          {r.outcome === 'problem' ? 'Problem' : r.outcome === 'warning' ? 'Warning' : 'OK'}
                        </td>
                        <td>{typeof r.recordedBy === 'object' ? (r.recordedBy.name ?? '') : ''}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ))}

      <div className={s.noPrint} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'space-between', margin: '8px 0 0' }}>
        <Link className={s.smallPill} style={{ fontSize: 12, padding: '12px 16px', textDecoration: 'none' }} href={`/kitchen/records?from=${back(from, 7)}&to=${back(from, 1)}`}>
          Older: the week before
        </Link>
        {to < today && (
          <Link className={s.smallPillLight} style={{ fontSize: 12, padding: '12px 16px', textDecoration: 'none' }} href={newer <= today ? `/kitchen/records?from=${back(newer, 6)}&to=${newer}` : '/kitchen/records'}>
            Newer
          </Link>
        )}
      </div>
    </KitchenChrome>
  );
}

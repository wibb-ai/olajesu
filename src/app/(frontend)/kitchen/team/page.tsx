import { KitchenChrome } from '../../../../components/kitchen/KitchenChrome';
import { TeamScreen, type TeamRow } from '../../../../components/kitchen/Team';
import s from '../../../../components/shop/shop.module.css';
import { trainingLabel } from '../../../../lib/training';
import { inductionChecklist, teamWithStatus } from '../../../../lib/trainingServer';
import { requireStaff } from '../shared';

/** The Kitchen team and their Training records (training ticket). Master admin only. */
export default async function Team() {
  const { payload, staff } = await requireStaff(['master-admin']);
  const [team, users, induction] = await Promise.all([
    teamWithStatus(payload),
    payload.find({ collection: 'users', overrideAccess: true, depth: 0, pagination: false, sort: 'name', where: { active: { not_equals: false } } }),
    inductionChecklist(payload),
  ]);
  const linked = new Set(team.map(p => p.loginId).filter(Boolean));
  const rows: TeamRow[] = team.map(p => ({
    id: p.id,
    name: p.name,
    startDate: p.startDate,
    active: p.active,
    hasLogin: !!p.loginId,
    status: p.status,
    history: [...p.records].reverse().map(r => ({
      id: r.id,
      date: r.date.slice(0, 10),
      label: `${r.kind === 'other' && r.title ? r.title : trainingLabel(r.kind)}${r.provider ? `, ${r.provider}` : ''}${r.certificateNumber ? ` (no. ${r.certificateNumber})` : ''}${r.kind === 'induction' && r.checklist ? `: ${r.checklist.filter(c => c.done).length} of ${r.checklist.length} done` : ''}${r.kind.endsWith('to-work') ? (r.fit ? ': fit' : ': not fit') : ''}`,
    })),
  }));

  return (
    <KitchenChrome role={staff.role} name={staff.name ?? undefined}>
      <div className={s.eyebrow}>Kitchen team</div>
      <h1 className={s.h2}>
        Training <span className={s.accent}>and fitness to work.</span>
      </h1>
      <p className={s.subtle} style={{ margin: '0 0 14px' }}>
        Everyone who handles the food, with or without a login. Keep paper copies of certificates in the kitchen folder. Records are never deleted: add a new one for a renewal.
      </p>
      <TeamScreen team={rows} logins={users.docs.filter(u => !linked.has(u.id)).map(u => ({ id: u.id, name: u.name ?? u.email }))} induction={induction} />
    </KitchenChrome>
  );
}

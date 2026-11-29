import type { Payload } from 'payload';

import type { KitchenTeam, TrainingRecord } from '../payload-types';
import { card, emailLayout, escapeHtml as e, muted, para, sendEmail, site } from './email';
import { kitchenInboxFor } from './orderEmails';
import { londonToday, type Staff } from './staff';
import { checkTraining, DEFAULT_INDUCTION, needsAttention, trainingStatus, type StatusItem, type TrainingInput, type TrainingRow } from './training';

const toDay = (v: string | null | undefined) => (v ? v.slice(0, 10) : null);
const relId = (v: unknown) => (typeof v === 'number' ? v : v && typeof v === 'object' && 'id' in v ? (v as { id: number }).id : null);

export const toRow = (r: TrainingRecord): TrainingRow => ({
  id: r.id,
  kind: r.kind,
  date: toDay(r.date) ?? '',
  renewBy: toDay(r.renewBy),
  title: r.title,
  checklist: r.checklist,
  fit: r.fit,
});

export type TeamMember = { id: number; name: string; startDate: string | null; loginId: number | null; active: boolean; status: StatusItem[]; records: TrainingRecord[] };

/** The Kitchen team with each person's Training records and status. */
export async function teamWithStatus(payload: Payload, opts: { activeOnly?: boolean } = {}): Promise<TeamMember[]> {
  const today = londonToday();
  const [team, records] = await Promise.all([
    payload.find({ collection: 'kitchen-team', overrideAccess: true, depth: 0, pagination: false, sort: 'name', where: opts.activeOnly ? { active: { not_equals: false } } : undefined }),
    payload.find({ collection: 'training-records', overrideAccess: true, depth: 0, pagination: false, sort: 'date' }),
  ]);
  return team.docs.map((p: KitchenTeam) => {
    const mine = records.docs.filter(r => relId(r.person) === p.id);
    return { id: p.id, name: p.name, startDate: toDay(p.startDate), loginId: relId(p.login), active: p.active !== false, status: trainingStatus(mine.map(toRow), today), records: mine };
  });
}

/** A signed-in staff member's own training status, if they are on the Kitchen team. */
export async function ownTraining(payload: Payload, userId: number) {
  const { docs } = await payload.find({ collection: 'kitchen-team', overrideAccess: true, depth: 0, limit: 1, where: { login: { equals: userId } } });
  if (!docs[0]) return null;
  const records = await payload.find({ collection: 'training-records', overrideAccess: true, depth: 0, pagination: false, where: { person: { equals: docs[0].id } } });
  return trainingStatus(records.docs.map(toRow), londonToday());
}

export async function inductionChecklist(payload: Payload) {
  const s = await payload.findGlobal({ slug: 'food-safety-settings', overrideAccess: true, depth: 0 }).catch(() => null);
  return s?.inductionChecks?.length ? s.inductionChecks.map(c => c.text) : DEFAULT_INDUCTION;
}

/** Adds a Kitchen team member, or a Training record for one, as the signed-in Master admin. */
export async function saveTraining(
  payload: Payload,
  staff: Staff,
  body: { action?: string; name?: string; startDate?: string; loginId?: number | null; personId?: number } & Partial<TrainingInput>,
): Promise<{ ok: true; id: number } | { error: string }> {
  const user = { ...staff, collection: 'users' as const };
  if (body.action === 'add-person') {
    const name = body.name?.trim();
    if (!name) return { error: 'Enter their name.' };
    if (body.startDate && !/^\d{4}-\d{2}-\d{2}$/.test(body.startDate)) return { error: 'Check the start date.' };
    if (body.loginId) {
      const taken = await payload.count({ collection: 'kitchen-team', overrideAccess: true, where: { login: { equals: body.loginId } } });
      if (taken.totalDocs) return { error: 'That login already belongs to someone on the team.' };
    }
    const doc = await payload.create({ collection: 'kitchen-team', overrideAccess: true, user, data: { name, startDate: body.startDate || undefined, login: body.loginId || undefined, active: true } });
    return { ok: true, id: doc.id };
  }
  if (body.action === 'add-training') {
    const person = body.personId ? await payload.findByID({ collection: 'kitchen-team', id: body.personId, overrideAccess: true, depth: 0, disableErrors: true }) : null;
    if (!person) return { error: 'Choose the person.' };
    const input = { ...body } as TrainingInput;
    if (input.kind === 'induction') {
      const list = await inductionChecklist(payload);
      input.checklist = list.map(item => ({ item, done: !!body.checklist?.find(c => c.item === item)?.done }));
    }
    const checked = checkTraining(input, londonToday());
    if ('error' in checked) return { error: checked.error };
    const r = checked.record;
    const doc = await payload.create({
      collection: 'training-records',
      overrideAccess: true,
      user,
      data: {
        person: person.id,
        kind: r.kind,
        date: r.date,
        title: r.title,
        provider: r.provider,
        certificateNumber: r.certificateNumber,
        renewBy: r.renewBy,
        seenOriginal: r.seenOriginal,
        checklist: r.checklist,
        fit: r.fit,
        symptomFree48h: r.symptomFree48h,
        note: r.note,
        recordedBy: staff.id,
      },
    });
    return { ok: true, id: doc.id };
  }
  if (body.action === 'set-active') {
    const person = body.personId ? await payload.findByID({ collection: 'kitchen-team', id: body.personId, overrideAccess: true, depth: 0, disableErrors: true }) : null;
    if (!person) return { error: 'Choose the person.' };
    await payload.update({ collection: 'kitchen-team', id: person.id, overrideAccess: true, user, data: { active: !!(body as { active?: boolean }).active } });
    return { ok: true, id: person.id };
  }
  return { error: 'Unknown action.' };
}

/** Sent each Monday while anyone's training has expired or renews within 30 days. */
export function renewalsEmail(rows: { name: string; items: StatusItem[] }[]) {
  const subject = `Training renewals: ${rows.length} ${rows.length === 1 ? 'person needs' : 'people need'} attention`;
  const html = emailLayout({
    preheader: rows.map(r => r.name).join(', '),
    strip: { title: 'Food safety', sub: 'Staff training' },
    hero: { label: 'Training renewals', line1: `${rows.length} ${rows.length === 1 ? 'person needs' : 'people need'} training renewed.`, line2: 'Book it before it lapses.' },
    sections: card(
      rows.map(r => para(`<b>${e(r.name)}</b><br>${r.items.map(i => `${e(i.label)}: ${e(i.detail)}`).join('<br>')}`, { margin: '0 0 12px' })).join('') +
        para(muted(`Record the new certificate on the Team screen: ${site()}/kitchen/team`), { margin: '0 0 12px' }),
      { eyebrow: 'Kitchen team', heading: 'Expired or due soon' },
    ),
    footer: 'Sent to the Kitchen inbox each Monday while any training has expired or renews within 30 days.',
    signOff: false,
  });
  const text = ['Training renewals:', ...rows.map(r => `${r.name}: ${r.items.map(i => `${i.label} ${i.detail}`).join('; ')}`), '', `${site()}/kitchen/team`].join('\n');
  return { subject, html, text };
}

/** For the daily job: on Mondays, email the Kitchen inbox certificates expired or due within 30 days. */
export async function sendRenewals(payload: Payload, now = new Date()) {
  const day = londonToday(now);
  if (new Date(`${day}T12:00:00Z`).getUTCDay() !== 1) return { skipped: 'not Monday' };
  const team = await teamWithStatus(payload, { activeOnly: true });
  const rows = team
    .map(p => ({ name: p.name, items: needsAttention(p.status).filter(i => (i.key === 'food-hygiene' || i.key === 'allergen') && (i.state === 'expired' || i.state === 'soon')) }))
    .filter(r => r.items.length);
  if (!rows.length) return { due: 0 };
  const sent = await sendEmail({ to: await kitchenInboxFor(payload), ...renewalsEmail(rows), idempotencyKey: `training-renewals-${day}` });
  return { due: rows.length, sent: sent.sent };
}

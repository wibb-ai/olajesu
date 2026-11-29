import config from '@payload-config';
import { getPayload } from 'payload';

import { kindLabel } from '../../../../lib/foodSafety';
import { recordsBetween } from '../../../../lib/foodSafetyServer';
import { currentStaff } from '../../../../lib/staff';
import { teamWithStatus } from '../../../../lib/trainingServer';

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const cell = (v: unknown) => {
  const s = v === null || v === undefined ? '' : String(v);
  // Quote everything; a leading = + - @ could run as a formula in a spreadsheet.
  return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};

/** The Food safety records for a date range as a CSV file, for the Master admin (records page). */
export async function GET(request: Request) {
  const payload = await getPayload({ config });
  const staff = await currentStaff(payload);
  if (staff?.role !== 'master-admin') return new Response('Not allowed', { status: 403 });
  const url = new URL(request.url);
  const from = url.searchParams.get('from') ?? '';
  const to = url.searchParams.get('to') ?? '';
  if (!DAY.test(from) || !DAY.test(to) || from > to) return new Response('Choose a date range', { status: 400 });

  const records = await recordsBetween(payload, from, to);
  const corrected = new Set(records.map(r => (typeof r.corrects === 'object' && r.corrects ? r.corrects.id : r.corrects)).filter(Boolean));
  const rows = [
    ['Date', 'Time', 'Record', 'Details', 'Result', 'Why flagged', 'What was done', 'Note', 'Recorded by', 'Record no.', 'Corrects record no.', 'Corrected later'],
    ...records.map(r => [
      r.day,
      new Date(r.createdAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' }),
      kindLabel(r.kind),
      r.summary,
      r.outcome,
      r.reason,
      r.action,
      r.note,
      typeof r.recordedBy === 'object' ? (r.recordedBy.name ?? r.recordedBy.email) : r.recordedBy,
      r.id,
      typeof r.corrects === 'object' && r.corrects ? r.corrects.id : r.corrects,
      corrected.has(r.id) ? 'yes' : '',
    ]),
  ];
  // Staff training as of today, after the records.
  const team = await teamWithStatus(payload, { activeOnly: true });
  const all: unknown[][] = rows;
  if (team.length) {
    all.push([], ['Staff training (as of today)'], ['Name', ...team[0].status.map(i => i.label)]);
    for (const p of team) all.push([p.name, ...p.status.map(i => i.detail)]);
  }
  const csv = all.map(r => r.map(cell).join(',')).join('\r\n');
  return new Response(`﻿${csv}`, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="olajesu-food-safety-${from}-to-${to}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}

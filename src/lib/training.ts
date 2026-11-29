/*
 * Training records (CONTEXT.md): each Kitchen team member's food hygiene certificate, allergen
 * awareness training, induction, other training and Fitness to work. Pure, so the screens, the
 * records page and the daily job agree on what's current.
 */

export const TRAINING_KINDS = [
  { label: 'Food hygiene certificate', value: 'food-hygiene' },
  { label: 'Allergen awareness training', value: 'allergen' },
  { label: 'Induction', value: 'induction' },
  { label: 'Other training', value: 'other' },
  { label: 'Fitness to work (on starting)', value: 'fit-to-work' },
  { label: 'Return to work after illness', value: 'return-to-work' },
] as const;

export type TrainingKind = (typeof TRAINING_KINDS)[number]['value'];
export const trainingLabel = (k: string) => TRAINING_KINDS.find(t => t.value === k)?.label ?? k;

/** Kinds that are certificates: they renew, and the Master admin confirms seeing the original. */
export const CERTIFICATES: TrainingKind[] = ['food-hygiene', 'allergen'];
export const RENEW_YEARS = 3;
export const RENEW_WARNING_DAYS = 30;

export const DEFAULT_INDUCTION = [
  'Handwashing: when and how',
  'The 14 allergens, the allergen table and keeping allergens apart',
  'Using and cleaning the probe thermometer',
  'Fridge, cooking, cooling and delivery temperatures',
  'Cleaning and the cleaning schedule',
  'Recording checks on the Checks screen, and reporting Problems',
  'Reporting illness: stay away until 48 hours after vomiting or diarrhoea stop',
  'Protective clothing, hair and jewellery',
];

export const addYears = (day: string, years: number) => {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCFullYear(d.getUTCFullYear() + years);
  return d.toISOString().slice(0, 10);
};
const daysUntil = (from: string, to: string) => Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 864e5);

export type TrainingRow = {
  id: number;
  kind: string;
  date: string;
  renewBy?: string | null;
  title?: string | null;
  checklist?: { item?: string | null; done?: boolean | null }[] | null;
  fit?: boolean | null;
};

export type TrainingState = 'ok' | 'soon' | 'expired' | 'missing';
export type StatusItem = { key: 'food-hygiene' | 'allergen' | 'induction' | 'fitness'; label: string; state: TrainingState; detail: string; renewBy?: string };

const fmt = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/London' });
const latest = (rows: TrainingRow[], kinds: string[]) => rows.filter(r => kinds.includes(r.kind)).sort((a, b) => (a.date === b.date ? a.id - b.id : a.date < b.date ? -1 : 1)).pop();

/** One person's training status: each certificate, the induction and Fitness to work. */
export function trainingStatus(rows: TrainingRow[], today: string): StatusItem[] {
  const cert = (key: 'food-hygiene' | 'allergen', label: string): StatusItem => {
    const r = latest(rows, [key]);
    if (!r) return { key, label, state: 'missing', detail: 'Not recorded' };
    const renewBy = r.renewBy ?? addYears(r.date, RENEW_YEARS);
    const left = daysUntil(today, renewBy);
    if (left < 0) return { key, label, state: 'expired', detail: `Expired ${fmt(renewBy)}`, renewBy };
    if (left <= RENEW_WARNING_DAYS) return { key, label, state: 'soon', detail: `Renew by ${fmt(renewBy)} (${left} day${left === 1 ? '' : 's'})`, renewBy };
    return { key, label, state: 'ok', detail: `Passed ${fmt(r.date)}, renew by ${fmt(renewBy)}`, renewBy };
  };
  const ind = latest(rows, ['induction']);
  const indDone = !!ind && !!ind.checklist?.length && ind.checklist.every(c => c.done);
  const fit = latest(rows, ['fit-to-work', 'return-to-work']);
  return [
    cert('food-hygiene', 'Food hygiene'),
    cert('allergen', 'Allergen awareness'),
    {
      key: 'induction',
      label: 'Induction',
      state: indDone ? 'ok' : 'missing',
      detail: !ind ? 'Not recorded' : indDone ? `Done ${fmt(ind.date)}` : `Started ${fmt(ind.date)}, not finished`,
    },
    {
      key: 'fitness',
      label: 'Fitness to work',
      state: fit?.fit ? 'ok' : 'missing',
      detail: !fit ? 'Not recorded' : fit.fit ? `${fit.kind === 'return-to-work' ? 'Cleared to return' : 'Declared fit'} ${fmt(fit.date)}` : `Not cleared (${fmt(fit.date)})`,
    },
  ];
}

/** The items that need the Master admin: expired, renewing soon, or missing. */
export const needsAttention = (items: StatusItem[]) => items.filter(i => i.state !== 'ok');

export type TrainingInput = {
  kind: TrainingKind;
  date: string;
  title?: string;
  provider?: string;
  certificateNumber?: string;
  renewBy?: string;
  seenOriginal?: boolean;
  checklist?: { item: string; done: boolean }[];
  fit?: boolean;
  symptomFree48h?: boolean;
  note?: string;
};

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Checks a new Training record. Returns the cleaned record or why it can't be saved. */
export function checkTraining(input: TrainingInput, today: string): { record: TrainingInput } | { error: string } {
  if (!TRAINING_KINDS.some(k => k.value === input.kind)) return { error: 'Choose the kind of record.' };
  if (!DAY.test(input.date ?? '')) return { error: 'Enter the date.' };
  if (input.date > today) return { error: 'The date can’t be in the future.' };
  const record: TrainingInput = { kind: input.kind, date: input.date, note: input.note?.trim() || undefined };
  if (CERTIFICATES.includes(input.kind) || input.kind === 'other') {
    if (input.kind === 'other' && !input.title?.trim()) return { error: 'Enter the name of the training.' };
    if (input.kind === 'food-hygiene' && !input.provider?.trim()) return { error: 'Enter who ran the course.' };
    if (CERTIFICATES.includes(input.kind) && !input.seenOriginal) return { error: 'Tick that you have seen the original certificate.' };
    if (input.renewBy && (!DAY.test(input.renewBy) || input.renewBy <= input.date)) return { error: 'The renewal date must be after the date passed.' };
    Object.assign(record, {
      title: input.title?.trim() || undefined,
      provider: input.provider?.trim() || undefined,
      certificateNumber: input.certificateNumber?.trim() || undefined,
      seenOriginal: CERTIFICATES.includes(input.kind) ? true : undefined,
      renewBy: input.renewBy || (CERTIFICATES.includes(input.kind) ? addYears(input.date, RENEW_YEARS) : undefined),
    });
  }
  if (input.kind === 'induction') {
    const list = (input.checklist ?? []).filter(c => c.item?.trim());
    if (!list.length) return { error: 'Nothing to tick.' };
    record.checklist = list.map(c => ({ item: c.item, done: !!c.done }));
  }
  if (input.kind === 'fit-to-work' || input.kind === 'return-to-work') {
    if (input.kind === 'return-to-work' && input.fit && !input.symptomFree48h) return { error: 'They can only return once 48 hours free of vomiting or diarrhoea.' };
    record.fit = !!input.fit;
    record.symptomFree48h = input.kind === 'return-to-work' ? !!input.symptomFree48h : undefined;
  }
  return { record };
}

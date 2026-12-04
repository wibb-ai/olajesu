import { APIError, type CollectionConfig } from 'payload';

import { isMasterAdmin } from '../access/roles';
import { logActivity } from '../lib/activity';
import { londonDate } from '../lib/delivery';
import { checkTraining, trainingLabel, TRAINING_KINDS, type TrainingInput } from '../lib/training';

const day = { date: { pickerAppearance: 'dayOnly' as const, displayFormat: 'd MMM yyyy' } };
const toDay = (v: unknown) => (typeof v === 'string' ? v.slice(0, 10) : undefined);

/**
 * Training records (CONTEXT.md). Usually added from the kitchen Team screen; the dashboard can
 * add one too, and fix a typo (each edit goes in the Activity log). Never deleted: a renewal is a
 * new record. Health details are never stored, only Fitness to work and its dates.
 */
export const TrainingRecords: CollectionConfig = {
  slug: 'training-records',
  labels: { singular: 'Training record', plural: 'Training records' },
  admin: {
    group: 'Food safety',
    // Added on the kitchen Team screen.
    hidden: true,
    defaultColumns: ['person', 'kind', 'date', 'renewBy'],
    description: 'Never deleted. For a renewal, add a new record. Health details are never kept here, only whether someone is fit to work.',
  },
  defaultSort: '-date',
  access: { read: isMasterAdmin, create: isMasterAdmin, update: isMasterAdmin, delete: () => false },
  hooks: {
    beforeChange: [
      ({ data, originalDoc, req }) => {
        const merged = { ...(originalDoc ?? {}), ...data } as Record<string, unknown>;
        const input: TrainingInput = {
          kind: merged.kind as TrainingInput['kind'],
          date: toDay(merged.date) ?? '',
          title: merged.title as string | undefined,
          provider: merged.provider as string | undefined,
          certificateNumber: merged.certificateNumber as string | undefined,
          renewBy: toDay(merged.renewBy),
          seenOriginal: !!merged.seenOriginal,
          checklist: (merged.checklist as { item: string; done: boolean }[] | undefined) ?? [],
          fit: !!merged.fit,
          symptomFree48h: !!merged.symptomFree48h,
          note: merged.note as string | undefined,
        };
        const checked = checkTraining(input, londonDate());
        if ('error' in checked) throw new APIError(checked.error, 400, undefined, true);
        const user = req.user as { id: number; collection?: string } | null | undefined;
        return {
          ...data,
          renewBy: checked.record.renewBy ?? null,
          recordedBy: data.recordedBy ?? originalDoc?.recordedBy ?? (user?.collection === 'users' ? user.id : null),
        };
      },
    ],
    afterChange: [
      async ({ doc, operation, req }) => {
        const who = typeof doc.person === 'object' && doc.person ? doc.person.name : `team member ${doc.person}`;
        await logActivity(req, operation === 'create' ? 'Training record added' : 'Training record changed', `${trainingLabel(doc.kind)} for ${who}, ${toDay(doc.date)}`);
      },
    ],
  },
  fields: [
    { name: 'person', type: 'relationship', relationTo: 'kitchen-team', required: true, index: true },
    { name: 'kind', type: 'select', required: true, options: [...TRAINING_KINDS] },
    { name: 'date', type: 'date', required: true, admin: { ...day, description: 'The date passed, done or cleared.' } },
    { name: 'title', type: 'text', label: 'Training', admin: { condition: (_, s) => s?.kind === 'other' } },
    { name: 'provider', type: 'text', label: 'Course provider', admin: { condition: (_, s) => ['food-hygiene', 'allergen', 'other'].includes(s?.kind) } },
    { name: 'certificateNumber', type: 'text', label: 'Certificate number', admin: { condition: (_, s) => ['food-hygiene', 'allergen', 'other'].includes(s?.kind) } },
    { name: 'renewBy', type: 'date', label: 'Renew by', admin: { ...day, description: '3 years after the date passed for certificates, unless set.', condition: (_, s) => ['food-hygiene', 'allergen', 'other'].includes(s?.kind) } },
    {
      name: 'seenOriginal',
      type: 'checkbox',
      label: 'I have seen the original certificate',
      admin: { description: 'Keep the paper copy in the kitchen folder.', condition: (_, s) => ['food-hygiene', 'allergen'].includes(s?.kind) },
    },
    {
      name: 'checklist',
      type: 'array',
      label: 'Induction checklist',
      admin: { condition: (_, s) => s?.kind === 'induction' },
      fields: [
        { name: 'item', type: 'text' },
        { name: 'done', type: 'checkbox' },
      ],
    },
    { name: 'fit', type: 'checkbox', label: 'Fit to work with food', admin: { condition: (_, s) => ['fit-to-work', 'return-to-work'].includes(s?.kind) } },
    {
      name: 'symptomFree48h',
      type: 'checkbox',
      label: '48 hours free of vomiting and diarrhoea',
      admin: { condition: (_, s) => s?.kind === 'return-to-work' },
    },
    { name: 'note', type: 'textarea', admin: { description: 'Never write symptoms or a diagnosis here.' } },
    { name: 'recordedBy', type: 'relationship', relationTo: 'users', admin: { readOnly: true } },
  ],
};

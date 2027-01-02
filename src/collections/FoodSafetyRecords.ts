import type { CollectionConfig } from 'payload';

import { isMasterAdmin } from '../access/roles';
import { RECORD_KINDS } from '../lib/foodSafety';

const OUTCOMES = [
  { label: 'OK', value: 'ok' },
  { label: 'Warning', value: 'warning' },
  { label: 'Problem', value: 'problem' },
];

/**
 * Food safety records (CONTEXT.md): the kitchen's diary for inspectors. Made only from the
 * kitchen Checks screen, which judges each reading against the Food safety settings. Nobody can
 * edit or delete one; a mistake is fixed by a Correction that points back to it.
 */
export const FoodSafetyRecords: CollectionConfig = {
  slug: 'food-safety-records',
  labels: { singular: 'Food safety record', plural: 'Food safety records' },
  admin: {
    group: 'Food safety',
    // Recorded on the kitchen Checks screen; read and printed from the Records screen.
    hidden: true,
    useAsTitle: 'summary',
    defaultColumns: ['createdAt', 'kind', 'summary', 'outcome', 'recordedBy'],
    listSearchableFields: ['summary', 'action', 'note'],
    description: 'Added from the kitchen Checks screen. For an inspector, open the printable diary from the dashboard home.',
  },
  defaultSort: '-createdAt',
  access: {
    read: isMasterAdmin,
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    { name: 'kind', type: 'select', required: true, options: [...RECORD_KINDS], index: true },
    { name: 'day', type: 'text', required: true, index: true, admin: { description: 'The UK date it was recorded (YYYY-MM-DD).' } },
    { name: 'summary', type: 'text', required: true },
    { name: 'outcome', type: 'select', required: true, options: OUTCOMES, index: true },
    { name: 'reason', type: 'text', label: 'Why it was flagged' },
    { name: 'action', type: 'textarea', label: 'What was done' },
    { name: 'note', type: 'textarea' },
    { name: 'recordedBy', type: 'relationship', relationTo: 'users', required: true },
    { name: 'corrects', type: 'relationship', relationTo: 'food-safety-records', label: 'Corrects', admin: { description: 'The earlier record this one fixes.' } },
    {
      type: 'collapsible',
      label: 'Readings',
      admin: { initCollapsed: true },
      fields: [
        { name: 'unit', type: 'text', label: 'Fridge or freezer' },
        {
          name: 'slot',
          type: 'select',
          options: [
            { label: 'Opening', value: 'opening' },
            { label: 'Closing', value: 'closing' },
            { label: 'Leaving the kitchen', value: 'leaving' },
            { label: 'Last drop', value: 'last-drop' },
            { label: 'Hot, leaving the kitchen', value: 'hot-leaving' },
            { label: 'Hot, last drop', value: 'hot-last-drop' },
            { label: 'All delivered hot', value: 'served-hot' },
          ],
        },
        { name: 'reading', type: 'number', label: 'Reading (°C)' },
        { name: 'reading2', type: 'number', label: 'Second reading (°C)' },
        { name: 'minutes', type: 'number', label: 'Cooling time (minutes)' },
        { name: 'batch', type: 'relationship', relationTo: 'batches' },
        { name: 'supplier', type: 'text' },
        { name: 'item', type: 'text' },
        {
          name: 'goodsType',
          type: 'select',
          options: [
            { label: 'Chilled', value: 'chilled' },
            { label: 'Frozen', value: 'frozen' },
            { label: 'Ambient', value: 'ambient' },
          ],
        },
        { name: 'packagingOk', type: 'checkbox', label: 'Packaging intact and in date' },
        { name: 'found', type: 'checkbox', label: 'Signs of pests found' },
        {
          name: 'checklist',
          type: 'array',
          fields: [
            { name: 'item', type: 'text' },
            { name: 'done', type: 'checkbox' },
          ],
        },
      ],
    },
  ],
};

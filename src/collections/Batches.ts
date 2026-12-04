import type { CollectionConfig } from 'payload';

import { isMasterAdmin } from '../access/roles';

/**
 * Batches (CONTEXT.md): one cooking run of a Meal. Started from the kitchen Checks screen with its
 * cooking temperature; its cooling is recorded when it goes into the fridge. The use-by date is
 * the cook day plus the Meal's Shelf life.
 */
export const Batches: CollectionConfig = {
  slug: 'batches',
  labels: { singular: 'Batch', plural: 'Batches' },
  admin: {
    group: 'Food safety',
    // Recorded on the kitchen Checks screen and shown in the Records diary.
    hidden: true,
    useAsTitle: 'label',
    defaultColumns: ['label', 'day', 'useBy', 'recordedBy'],
    description: 'Started from the kitchen Checks screen. Its temperatures are in the Food safety records.',
  },
  defaultSort: '-createdAt',
  access: {
    read: isMasterAdmin,
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    { name: 'label', type: 'text', required: true, admin: { description: 'e.g. "Jollof Rice, 4 Dec, batch 12".' } },
    { name: 'meal', type: 'relationship', relationTo: 'meals', required: true },
    { name: 'mealName', type: 'text', required: true },
    { name: 'day', type: 'text', required: true, index: true, label: 'Cook date' },
    { name: 'useBy', type: 'text', required: true, label: 'Use by' },
    { name: 'recordedBy', type: 'relationship', relationTo: 'users', required: true },
  ],
};

import type { CollectionConfig } from 'payload';

import { isMasterAdmin } from '../access/roles';
import { logActivity } from '../lib/activity';

/**
 * The Kitchen team (CONTEXT.md): everyone who works with the food, with or without a staff
 * login. Their Training records hang off them. Switched off, never deleted, so records keep
 * their name. Master admin only.
 */
export const KitchenTeam: CollectionConfig = {
  slug: 'kitchen-team',
  labels: { singular: 'Kitchen team member', plural: 'Kitchen team' },
  admin: {
    group: 'Food safety',
    // Managed on the kitchen Team screen.
    hidden: true,
    useAsTitle: 'name',
    defaultColumns: ['name', 'startDate', 'login', 'active'],
    description: 'Record training on the kitchen Team screen (/kitchen/team). Untick "Still working here" rather than removing anyone.',
  },
  access: { read: isMasterAdmin, create: isMasterAdmin, update: isMasterAdmin, delete: () => false },
  hooks: {
    afterChange: [
      async ({ doc, operation, req }) => {
        await logActivity(req, operation === 'create' ? 'Kitchen team member added' : 'Kitchen team member changed', doc.name);
      },
    ],
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'startDate', type: 'date', label: 'Started', admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'd MMM yyyy' } } },
    {
      name: 'login',
      type: 'relationship',
      relationTo: 'users',
      unique: true,
      label: 'Staff login',
      admin: { description: 'Optional. Lets them see their own training on the Checks screen.' },
    },
    { name: 'active', type: 'checkbox', label: 'Still working here', defaultValue: true },
    { name: 'training', type: 'join', collection: 'training-records', on: 'person', admin: { defaultColumns: ['kind', 'date', 'renewBy'] } },
  ],
};

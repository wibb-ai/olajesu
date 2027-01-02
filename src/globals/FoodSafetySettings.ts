import type { Field, GlobalConfig } from 'payload';

import { hiddenFromKitchen, isMasterAdmin, isStaff } from '../access/roles';
import { logActivity } from '../lib/activity';
import { DEFAULT_INDUCTION } from '../lib/training';
import { DEFAULT_CLEANING, DEFAULT_CLOSING, DEFAULT_LIMITS, DEFAULT_OPENING, DEFAULT_RULES } from '../lib/foodSafety';
import { WEEKDAYS } from './DeliverySettings';

const limit = (name: keyof typeof DEFAULT_LIMITS, label: string, description?: string): Field => ({
  name,
  type: 'number',
  label,
  required: true,
  defaultValue: DEFAULT_LIMITS[name],
  admin: { step: 1, width: '50%', description },
});

const checklist = (name: string, label: string, defaults: string[], description: string): Field => ({
  name,
  type: 'array',
  label,
  labels: { singular: 'Check', plural: 'Checks' },
  defaultValue: defaults.map(text => ({ text })),
  admin: { description, initCollapsed: true },
  fields: [{ name: 'text', type: 'text', required: true }],
});

/**
 * What the kitchen records, and the safe limits each reading is judged against (food safety
 * ticket). Kitchen staff read it on the Checks screen; only the Master admin changes it.
 */
export const FoodSafetySettings: GlobalConfig = {
  slug: 'food-safety-settings',
  label: 'Food safety settings',
  admin: { group: 'Settings', hidden: hiddenFromKitchen },
  access: { read: isStaff, update: isMasterAdmin },
  hooks: {
    afterChange: [
      async ({ req }) => {
        await logActivity(req, 'Food safety settings changed', 'Food safety settings were saved.');
      },
    ],
  },
  fields: [
    {
      name: 'kitchenDays',
      type: 'select',
      hasMany: true,
      label: 'Kitchen days',
      options: WEEKDAYS,
      defaultValue: DEFAULT_RULES.kitchenDays,
      admin: { description: 'Days the kitchen is open. Opening and closing checks, fridge temperatures and cleaning are due on these days.' },
    },
    {
      name: 'units',
      type: 'array',
      label: 'Fridges and freezers',
      labels: { singular: 'Fridge or freezer', plural: 'Fridges and freezers' },
      defaultValue: DEFAULT_RULES.units,
      admin: { description: 'Each one gets an opening and a closing temperature on Kitchen days. Untick "In use" rather than removing one, so its old readings keep their name.' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'name', type: 'text', required: true, admin: { width: '45%', placeholder: 'e.g. Fridge 1' } },
            {
              name: 'kind',
              type: 'select',
              required: true,
              defaultValue: 'fridge',
              options: [
                { label: 'Fridge', value: 'fridge' },
                { label: 'Freezer', value: 'freezer' },
              ],
              admin: { width: '30%' },
            },
            { name: 'inUse', type: 'checkbox', label: 'In use', defaultValue: true, admin: { width: '25%' } },
          ],
        },
      ],
    },
    {
      name: 'limits',
      type: 'group',
      label: 'Safe limits (°C and minutes)',
      admin: { description: 'The usual UK limits are filled in. Readings past a warning show amber; past a limit they are a Problem, need what was done, and email the Kitchen inbox.' },
      fields: [
        {
          type: 'row',
          fields: [limit('fridgeTarget', 'Fridge: aim for at most', 'Warning above this.'), limit('fridgeMax', 'Fridge: limit', 'Problem above this. The legal limit is 8°C.')],
        },
        {
          type: 'row',
          fields: [limit('freezerTarget', 'Freezer: aim for at most', 'Warning above this.'), limit('freezerMax', 'Freezer: limit', 'Problem above this.')],
        },
        { type: 'row', fields: [limit('cookMin', 'Cooking: core at least', 'Probe the centre of each Batch.')] },
        {
          type: 'row',
          fields: [limit('coolMinutes', 'Cooling: into the fridge within (minutes)'), limit('coolMax', 'Cooling: warning above', 'Temperature when it goes in.')],
        },
        { type: 'row', fields: [limit('deliveryMax', 'Chilled delivery: food at most', 'Leaving the kitchen and at the last drop.'), limit('hotMin', 'Hot delivery: food at least', 'Leaving the kitchen and at the last drop. The legal limit is 63°C.')] },
        {
          type: 'row',
          fields: [limit('chilledInMax', 'Supplier deliveries: chilled at most'), limit('frozenInMax', 'Supplier deliveries: frozen at most')],
        },
      ],
    },
    checklist('openingChecks', 'Opening checks', DEFAULT_OPENING, 'Ticked once at the start of each Kitchen day.'),
    checklist('closingChecks', 'Closing checks', DEFAULT_CLOSING, 'Ticked once at the end of each Kitchen day.'),
    checklist('inductionChecks', 'Induction checklist', DEFAULT_INDUCTION, 'What the Master admin goes through with each new Kitchen team member, ticked on the Team screen.'),
    {
      name: 'cleaningTasks',
      type: 'array',
      label: 'Cleaning schedule',
      labels: { singular: 'Task', plural: 'Tasks' },
      defaultValue: DEFAULT_CLEANING,
      admin: { description: 'Daily cleaning belongs in the closing checks. List the weekly and monthly jobs here; each shows as due when it has not been done for 7 or 31 days.', initCollapsed: true },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'text', type: 'text', required: true, admin: { width: '70%' } },
            {
              name: 'every',
              type: 'select',
              required: true,
              defaultValue: 'weekly',
              options: [
                { label: 'Every Kitchen day', value: 'daily' },
                { label: 'Weekly', value: 'weekly' },
                { label: 'Monthly', value: 'monthly' },
              ],
              admin: { width: '30%' },
            },
          ],
        },
      ],
    },
  ],
};

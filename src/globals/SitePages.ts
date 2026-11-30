import type { GlobalConfig } from 'payload';

import { isMasterAdmin, isStaff } from '../access/roles';
import { DEFAULT_HELP, DEFAULT_PRIVACY, DEFAULT_TERMS, type Section } from '../lib/legal';

const strip = (rows: unknown) => JSON.stringify(((rows as Section[] | undefined) ?? []).map(r => ({ heading: r.heading, body: r.body })));
const today = () => new Date().toISOString().slice(0, 10);

const HOW = 'Separate paragraphs with a blank line. Start lines with "- " for a list. {company}, {companyNumber}, {registeredAddress}, {ico}, {email} and {kitchenAddress} fill in from the business details; a paragraph is hidden until its details are entered.';

const sections = (name: string, label: string, defaultValue: Section[]) => ({
  name,
  type: 'array' as const,
  label,
  labels: { singular: 'Section', plural: 'Sections' },
  defaultValue,
  admin: { description: HOW },
  fields: [
    { name: 'heading', type: 'text' as const, required: true },
    { name: 'body', type: 'textarea' as const, required: true, admin: { rows: 8 } },
  ],
});

/**
 * The Help, Terms and Privacy pages and the business details they show. Starts with the first
 * drafts (lib/legal.ts); every save is kept in the version history. The "last updated" date on
 * Terms and Privacy moves only when that page's wording changes.
 */
export const SitePages: GlobalConfig = {
  slug: 'site-pages',
  label: 'Help, Terms and Privacy',
  admin: { group: 'Admin' },
  access: { read: isStaff, update: isMasterAdmin },
  versions: { max: 50 },
  hooks: {
    beforeChange: [
      ({ data, originalDoc }) => {
        if (strip(data.terms) !== strip(originalDoc?.terms)) data.termsUpdated = today();
        if (strip(data.privacy) !== strip(originalDoc?.privacy)) data.privacyUpdated = today();
        return data;
      },
    ],
  },
  fields: [
    {
      name: 'business',
      type: 'group',
      label: 'Business details',
      admin: { description: 'Shown in the Terms, the Privacy notice and the footer. Find them on your Companies House and ICO certificates.' },
      fields: [
        { name: 'company', type: 'text', label: 'Company name', admin: { description: 'Exactly as registered, e.g. "OlaJesu Kitchen Ltd".' } },
        { name: 'companyNumber', type: 'text', label: 'Company number' },
        { name: 'registeredAddress', type: 'textarea', label: 'Registered office address', admin: { rows: 3 } },
        { name: 'ico', type: 'text', label: 'ICO registration number', admin: { description: 'From your data protection fee certificate, e.g. ZA123456.' } },
      ],
    },
    {
      name: 'help',
      type: 'array',
      label: 'Help: questions and answers',
      labels: { singular: 'Question', plural: 'Questions' },
      defaultValue: DEFAULT_HELP,
      admin: { description: `Delivery areas, fees, days and Cut-offs are added below these from the Delivery settings, so they never go out of date. ${HOW}` },
      fields: [
        { name: 'question', type: 'text', required: true },
        { name: 'answer', type: 'textarea', required: true, admin: { rows: 4 } },
      ],
    },
    sections('terms', 'Terms', DEFAULT_TERMS),
    { name: 'termsUpdated', type: 'date', label: 'Terms last updated', admin: { readOnly: true, date: { pickerAppearance: 'dayOnly' } } },
    sections('privacy', 'Privacy notice', DEFAULT_PRIVACY),
    { name: 'privacyUpdated', type: 'date', label: 'Privacy notice last updated', admin: { readOnly: true, date: { pickerAppearance: 'dayOnly' } } },
  ],
};

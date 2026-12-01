import config from '@payload-config';
import { getPayload, type Payload } from 'payload';

import { businessConfig } from '../config/businessConfig';
import { DEFAULT_HELP, DEFAULT_PRIVACY, DEFAULT_TERMS, DRAFT_UPDATED, missingDetails, type Faq, type Homepage, type LegalDetails, type Section } from './legal';

export type SitePagesContent = { homepage: Homepage; details: LegalDetails; help: Faq[]; terms: Section[]; privacy: Section[]; termsUpdated: string; privacyUpdated: string; missing: string[] };

/** The Help, Terms and Privacy wording and business details, falling back to the first drafts. */
export async function getSitePages(payload: Payload): Promise<SitePagesContent> {
  const s = await payload.findGlobal({ slug: 'site-pages', overrideAccess: true, depth: 0 }).catch(() => null);
  const b = s?.business ?? {};
  const details: LegalDetails = {
    company: b.company ?? '',
    companyNumber: b.companyNumber ?? '',
    registeredAddress: (b.registeredAddress ?? '').replace(/\s*\n\s*/g, ', '),
    ico: b.ico ?? '',
    email: businessConfig.contact.email,
    kitchenAddress: businessConfig.contact.address.full,
  };
  return {
    homepage: {
      story: s?.homepage?.story?.trim() ?? '',
      reviews: (s?.homepage?.reviews ?? []).map(r => ({ quote: r.quote, name: r.name, source: r.source ?? '' })),
    },
    details,
    help: s?.help?.length ? s.help.map(h => ({ question: h.question, answer: h.answer })) : DEFAULT_HELP,
    terms: s?.terms?.length ? s.terms.map(t => ({ heading: t.heading, body: t.body })) : DEFAULT_TERMS,
    privacy: s?.privacy?.length ? s.privacy.map(t => ({ heading: t.heading, body: t.body })) : DEFAULT_PRIVACY,
    termsUpdated: s?.termsUpdated?.slice(0, 10) ?? DRAFT_UPDATED,
    privacyUpdated: s?.privacyUpdated?.slice(0, 10) ?? DRAFT_UPDATED,
    missing: missingDetails(details),
  };
}

export const loadSitePages = async () => getSitePages(await getPayload({ config }));

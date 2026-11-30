import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';

import { DocShell, LegalSections, updatedLabel } from '../../../components/shop/LegalText';
import { loadSitePages } from '../../../lib/legalServer';
import { shopEnabled } from '../../../lib/shop';

export const metadata: Metadata = {
  title: 'Privacy | OlaJesu',
  description: 'What personal data OlaJesu keeps, why, who it is shared with, and your rights.',
  alternates: { canonical: '/privacy' },
};

/** The Privacy notice (Admin > Help, Terms and Privacy). */
export default async function PrivacyPage() {
  await connection();
  if (!shopEnabled()) notFound();
  const c = await loadSitePages();
  return (
    <DocShell
      eyebrow="Privacy"
      title="Your data,"
      accent="kept simple."
      intro={
        <>
          Last updated {updatedLabel(c.privacyUpdated)}. See also our <Link href="/terms">Terms</Link>.
        </>
      }
    >
      <LegalSections sections={c.privacy} details={c.details} />
    </DocShell>
  );
}

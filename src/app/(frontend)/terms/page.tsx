import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';

import { DocShell, LegalSections, updatedLabel } from '../../../components/shop/LegalText';
import { loadSitePages } from '../../../lib/legalServer';
import { shopEnabled } from '../../../lib/shop';

export const metadata: Metadata = {
  title: 'Terms | OlaJesu',
  description: 'The terms for ordering OlaJesu meal prep: Orders, delivery, cancelling, refunds and food safety.',
  alternates: { canonical: '/terms' },
};

/** The Terms (Admin > Help, Terms and Privacy). */
export default async function TermsPage() {
  await connection();
  if (!shopEnabled()) notFound();
  const c = await loadSitePages();
  return (
    <DocShell
      eyebrow="Terms"
      title="Ordering from"
      accent="OlaJesu."
      intro={
        <>
          Last updated {updatedLabel(c.termsUpdated)}. Quick answers are on our <Link href="/help">Help page</Link>; how we use your details is in our{' '}
          <Link href="/privacy">Privacy notice</Link>.
        </>
      }
    >
      <LegalSections sections={c.terms} details={c.details} />
    </DocShell>
  );
}

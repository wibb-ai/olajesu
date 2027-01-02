import config from '@payload-config';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { getPayload } from 'payload';

import { DocShell, LegalText } from '../../../components/shop/LegalText';
import s from '../../../components/shop/shop.module.css';
import { businessConfig, whatsappLink } from '../../../config/businessConfig';
import { cutoffLabel, dateLabel, hotHoursText, scheduleText } from '../../../lib/delivery';
import { getDeliveryRules, shopDates } from '../../../lib/deliverySettings';
import { getSitePages } from '../../../lib/legalServer';
import { shopEnabled } from '../../../lib/shop';

export const metadata: Metadata = {
  title: 'Help | OlaJesu',
  description: 'How ordering, delivery, Cut-offs, cancelling, storing and reheating work at OlaJesu.',
  alternates: { canonical: '/help' },
};

const pounds = (n: number) => `£${n.toFixed(2).replace(/\.00$/, '')}`;

/**
 * The Help page: the Master admin's questions and answers, then delivery days, Cut-offs, areas,
 * fees and Collection read live from the Delivery settings.
 */
export default async function HelpPage() {
  await connection();
  if (!shopEnabled()) notFound();
  const payload = await getPayload({ config });
  const [c, rules] = await Promise.all([getSitePages(payload), getDeliveryRules(payload)]);
  const dates = await shopDates(payload, rules);

  return (
    <DocShell eyebrow="Help" title="Questions," accent="answered." intro="Can’t find what you need? Message us and we’ll help.">
      <section className={s.doc}>
        {c.help.map(f => (
          <details key={f.question} className={s.faq}>
            <summary>{f.question}</summary>
            <LegalText text={f.answer} details={c.details} />
          </details>
        ))}
      </section>

      <section className={s.doc}>
        <h2 className={s.panelTitle}>Delivery days and Cut-offs</h2>
        {rules.draft && <p className={s.note}>Delivery days, areas and fees may still change before launch.</p>}
        <p>{scheduleText(rules.days)}</p>
        {rules.hot.enabled && rules.areas.length > 0 && <p>Hot delivery: choose an hour from {hotHoursText(rules)}. Same order times as chilled Meals.</p>}
        {dates.length ? (
          <ul>
            {dates.map(d => (
              <li key={d.date}>
                <b>{dateLabel(d.date)}</b>: {d.full ? 'fully booked' : `order by ${cutoffLabel(d.cutoff)}`}
                {d.window && `. Delivered ${d.window}.`}
              </li>
            ))}
          </ul>
        ) : (
          <p>No delivery days are open for ordering right now.</p>
        )}
      </section>

      <section className={s.doc}>
        <h2 className={s.panelTitle}>Where we deliver</h2>
        {rules.areas.length ? (
          <ul>
            {rules.areas.map(a => (
              <li key={a.name}>
                <b>{a.name}</b> ({a.postcodes.join(', ')}): {a.fee ? pounds(a.fee) : 'free'}
                {a.fee > 0 && a.freeOver !== null && `, free on Orders of ${pounds(a.freeOver)} or more`}
              </li>
            ))}
          </ul>
        ) : (
          <p>Our delivery areas are being finalised. Message us to check your postcode.</p>
        )}
        {rules.failedDelivery && (
          <>
            <h3 className={s.docSub}>If no one is in</h3>
            <p style={{ whiteSpace: 'pre-line' }}>{rules.failedDelivery}</p>
          </>
        )}
        {rules.collection.enabled && (
          <>
            <h3 className={s.docSub}>Collection</h3>
            <p style={{ whiteSpace: 'pre-line' }}>
              Free, from {rules.collection.address || businessConfig.contact.address.full}
              {rules.collection.times && `, ${rules.collection.times}`}.
            </p>
          </>
        )}
      </section>

      <section className={s.doc}>
        <h2 className={s.panelTitle}>Get in touch</h2>
        <p>
          Message us on{' '}
          <a href={whatsappLink()} target="_blank" rel="noopener noreferrer">
            WhatsApp
          </a>
          , email <a href={`mailto:${businessConfig.contact.email}`}>{businessConfig.contact.email}</a>, or reply to any email from us.
        </p>
        <p>
          See also: <Link href="/allergens">Allergen table</Link> · <Link href="/terms">Terms</Link> · <Link href="/privacy">Privacy notice</Link>
        </p>
      </section>
    </DocShell>
  );
}

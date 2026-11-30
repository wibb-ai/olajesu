import type { ReactNode } from 'react';

import { currentCustomer, summary } from '../../lib/account';
import { loadShopDelivery } from '../../lib/deliverySettings';
import { blocks, type LegalDetails, type Section } from '../../lib/legal';
import { getMenu } from '../../lib/menu';
import { ShopShell } from './ShopShell';
import s from './shop.module.css';

/** One piece of editable page text: paragraphs and lists, details filled in. */
export function LegalText({ text, details }: { text: string; details: LegalDetails }) {
  return (
    <>
      {blocks(text, details).map((b, i) =>
        b.kind === 'p' ? (
          <p key={i}>{b.text}</p>
        ) : (
          <ul key={i}>
            {b.items.map((item, j) => (
              <li key={j}>{item}</li>
            ))}
          </ul>
        ),
      )}
    </>
  );
}

/** Headed sections, each hidden if none of its text can be shown yet. */
export function LegalSections({ sections, details }: { sections: Section[]; details: LegalDetails }) {
  return (
    <>
      {sections
        .filter(sec => blocks(sec.body, details).length)
        .map(sec => (
          <section key={sec.heading} className={s.doc}>
            <h2 className={s.panelTitle}>{sec.heading}</h2>
            <LegalText text={sec.body} details={details} />
          </section>
        ))}
    </>
  );
}

export const updatedLabel = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' });

/** The shop frame around a Help, Terms or Privacy page. */
export async function DocShell({ eyebrow, title, accent, intro, children }: { eyebrow: string; title: string; accent: string; intro?: ReactNode; children: ReactNode }) {
  const [menu, delivery, customer] = await Promise.all([getMenu(), loadShopDelivery(), currentCustomer()]);
  return (
    <ShopShell menu={menu} delivery={delivery} account={summary(customer)}>
      <div className={s.container} style={{ paddingTop: 24, paddingBottom: 32, maxWidth: 760 }}>
        <div className={s.eyebrow}>{eyebrow}</div>
        <h1 className={s.h2} style={{ marginTop: 0 }}>
          {title} <span className={s.accent}>{accent}</span>
        </h1>
        {intro && <div className={s.subtle} style={{ fontSize: 14, lineHeight: 1.6, marginBottom: 8 }}>{intro}</div>}
        {children}
      </div>
    </ShopShell>
  );
}

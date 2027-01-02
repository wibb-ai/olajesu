import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import QRCode from 'qrcode';

import { PrintButton } from '../../../components/shop/PrintButton';
import { ShopShell } from '../../../components/shop/ShopShell';
import s from '../../../components/shop/shop.module.css';
import { currentCustomer, summary } from '../../../lib/account';
import { DECLARABLE } from '../../../lib/allergens';
import { loadShopDelivery } from '../../../lib/deliverySettings';
import { getMenu } from '../../../lib/menu';
import { shopEnabled } from '../../../lib/shop';

export const metadata: Metadata = {
  title: 'Allergens | OlaJesu',
  description: 'Every OlaJesu Meal and Add-on against the 14 allergens.',
  alternates: { canonical: '/allergens' },
};

/** Where the QR code leads: always the live site, because printed copies outlast a preview. */
const TABLE_URL = 'https://olajesu.com/allergens';

type Row = { id: string; name: string; href?: string; allergens: string[]; mayContain: string };

/**
 * The Allergen table (CONTEXT.md): every Meal and Add-on on the menu against the 14 allergens.
 * Built from the same fields as the Allergen checks, so it can't drift from them. Prints on A4
 * for the kitchen wall, with a QR code Customers can scan to open this page on their own phone.
 */
export default async function AllergensPage() {
  await connection();
  if (!shopEnabled()) notFound();
  const menu = await getMenu();
  const customer = await currentCustomer();

  const meals: Row[] = menu.meals.map(m => ({ id: `m${m.id}`, name: m.name, href: `/meals/${m.slug}`, allergens: m.allergens, mayContain: m.mayContain }));
  const addOns: Row[] = menu.addOns.map(a => ({ id: `a${a.id}`, name: a.name, allergens: a.allergens, mayContain: a.mayContain }));
  const printed = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' });

  const qr = await QRCode.toString(TABLE_URL, { type: 'svg', margin: 4, errorCorrectionLevel: 'M' });

  return (
    <ShopShell menu={menu} delivery={await loadShopDelivery()} account={summary(customer)}>
      <div className={s.container} style={{ paddingTop: 24 }}>
        <div className={s.allergenTop}>
          <div>
            <div className={s.eyebrow}>Allergens</div>
            <h1 className={s.h2} style={{ marginTop: 0 }}>
              What’s in <span className={s.accent}>every Meal.</span>
            </h1>
            <p className={s.subtle} style={{ maxWidth: 640, fontSize: 14, lineHeight: 1.6 }}>
              A ● means the item contains that allergen. Each Meal page lists the full ingredients, with allergens in bold. Everything is cooked in one kitchen that
              also handles the other allergens, so if you have a severe allergy, message us before you order.
            </p>
          </div>
          <div className={s.allergenQr}>
            <img src={`data:image/svg+xml,${encodeURIComponent(qr)}`} alt="QR code that opens olajesu.com/allergens" width={150} height={150} />
            <b>Scan for allergens</b>
            <span>olajesu.com/allergens</span>
          </div>
        </div>
        <div className={s.noPrint} style={{ margin: '12px 0 16px' }}>
          <PrintButton />
        </div>

        {[
          { title: 'Meals', rows: meals },
          { title: 'Add-ons', rows: addOns },
        ]
          .filter(g => g.rows.length)
          .map(g => (
            <section key={g.title} style={{ marginBottom: 22 }}>
              <h2 className={s.panelTitle}>{g.title}</h2>
              <div className={s.allergenScroll}>
                <table className={s.allergenTable}>
                  <thead>
                    <tr>
                      <th scope="col">{g.title === 'Meals' ? 'Meal' : 'Add-on'}</th>
                      {DECLARABLE.map(a => (
                        <th key={a.value} scope="col" className={s.allergenHead}>
                          <span>{a.label}</span>
                        </th>
                      ))}
                      <th scope="col" className={s.allergenHead}>
                        <span>May contain</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {g.rows.map(r => (
                      <tr key={r.id}>
                        <th scope="row">{r.href ? <Link href={r.href}>{r.name}</Link> : r.name}</th>
                        {DECLARABLE.map(a => {
                          const has = r.allergens.includes(a.value);
                          return (
                            <td key={a.value} className={has ? s.allergenYes : undefined} aria-label={`${a.label}: ${has ? 'contains' : 'no'}`}>
                              {has ? '●' : ''}
                            </td>
                          );
                        })}
                        <td className={s.allergenMay}>{r.mayContain}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}

        {!meals.length && !addOns.length && <div className={s.empty}>The menu is being updated. Check back soon.</div>}
        <p className={s.subtle}>Printed {printed}. The menu can change; this page always shows today’s.</p>
      </div>
    </ShopShell>
  );
}

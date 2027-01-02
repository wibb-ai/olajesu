import { Fragment } from 'react';

import { GuidePrint } from '../../../../components/kitchen/GuidePrint';
import g from '../../../../components/kitchen/guide.module.css';
import { KitchenChrome } from '../../../../components/kitchen/KitchenChrome';
import s from '../../../../components/shop/shop.module.css';
import { requireStaff } from '../shared';

const STEPS = ['New', 'Accepted', 'Cooking', 'Packed', 'Out for delivery or Ready to collect', 'Delivered or Collected'];

/** How the kitchen screens work, for staff: on the iPad, or printed on one A4 sheet to pin up. */
export default async function Guide() {
  const { staff } = await requireStaff(['master-admin', 'kitchen']);
  return (
    <KitchenChrome role={staff.role} name={staff.name ?? undefined} wide>
      <div style={{ maxWidth: 1000 }}>
        <div className={s.eyebrow}>Staff guide</div>
        <h1 className={s.h2} style={{ margin: '0 0 6px' }}>
          How the kitchen screens <span className={s.accent}>work.</span>
        </h1>
        <p className={s.subtle} style={{ margin: '0 0 12px' }}>
          Open <b>olajesu.com/kitchen</b> and sign in with your own email and password. Never share a login.
        </p>
        <GuidePrint />

        <section className={g.section}>
          <h2>Every Order goes through these steps</h2>
          <div className={g.flow} aria-label="Order steps">
            {STEPS.map((st, i) => (
              <Fragment key={st}>
                <span className={g.step}>
                  {i + 1}. {st}
                </span>
              </Fragment>
            ))}
          </div>
          <ul>
            <li>Tap the green button on an Order to move it to its next step. Tap the Order number to see everything in it.</li>
            <li>Tapped the wrong one? Open the Order and tap <b>Back to…</b> to undo one step.</li>
          </ul>
        </section>

        <div className={g.grid}>
          <section className={g.section}>
            <h2>Orders: the board</h2>
            <ul>
              <li>Keep the board open on the iPad. It updates by itself and chimes for a New Order once sound is turned on.</li>
              <li><b>Accept every New Order as soon as you see it.</b> A red card means its cut-off has passed and nobody has accepted it.</li>
              <li>Accepting prints the Order’s ticket. Keep it with the Order while you cook and pack.</li>
              <li><b>Tapping Packed prints the customer slip. Put it in every bag:</b> it has the allergens and use-by dates.</li>
              <li>A blank use-by date means no batch was recorded. Write the date in by hand before the bag goes out.</li>
              <li><b>A HOT label</b> means the whole Order goes out in the hour shown. Only the Meals marked “delivered hot” are hot.</li>
              <li><b>What to cook</b> adds up every Accepted and Cooking Order. <b>Start cooking all</b> moves every Accepted Order to Cooking.</li>
              <li>Pick another day from the dates at the top. New Orders for other days show in an orange box.</li>
            </ul>
            <div className={g.tip}>The customer gets an email when you Accept, and again when it goes Out for delivery or is Ready to collect.</div>
          </section>

          <section className={g.section}>
            <h2>Can’t make an Order?</h2>
            <ul>
              <li>Tell the Master admin straight away. Only they can reject an Order or refund it.</li>
              <li>Rejecting refunds the customer in full and emails them the reason.</li>
              <li>Customers can cancel their own Order until its cut-off. It disappears from the board when they do.</li>
            </ul>
          </section>

          <section className={g.section}>
            <h2>Deliver</h2>
            <ul>
              <li>On the delivery day, Deliver lists each Order by postcode, with a map link and a call button.</li>
              <li>Tap <b>Out for delivery</b> when it leaves, then <b>Delivered</b>. For collections: <b>Ready to collect</b>, then <b>Collected</b>.</li>
              <li><b>Hot Orders come first,</b> with the hour the customer chose. Carry hot and chilled food in separate bags.</li>
              <li>An Order has to be Packed before it can go out.</li>
              <li>Addresses and phone numbers only show on the delivery day. Keep them to yourself.</li>
            </ul>
          </section>

          <section className={g.section}>
            <h2>Menu: sold out</h2>
            <ul>
              <li>Run out of something? Tap it on Menu to mark it <b>Sold out</b>. Customers can’t order it until you tap it again.</li>
              <li>Orders already placed don’t change.</li>
              <li>Prices, ingredients and allergens are changed by the Master admin.</li>
            </ul>
          </section>

          <section className={g.section}>
            <h2>Checks: food safety</h2>
            <ul>
              <li>Do everything under <b>Due today</b>: opening and closing checks, fridge temperatures and cleaning.</li>
              <li>Cooking a batch: probe the centre, at least 75°C, and record it under <b>Batches</b>. This sets the use-by date on the customer slip. Record it again when it goes in the fridge.</li>
              <li>Hot deliveries: probe the food as it leaves and at the last drop. It must be at least 63°C.</li>
              <li>A reading that’s too warm or too cold asks what you did about it. Write what you actually did.</li>
              <li>Made a mistake? Use <b>Correct</b>. Records can’t be changed or deleted.</li>
            </ul>
          </section>

          <section className={g.section}>
            <h2>Allergens</h2>
            <ul>
              <li>Every Order card, Order page and ticket lists the allergens for each Meal, as they were when it was sold.</li>
              <li>Pack each Meal exactly as ordered. Never swap a Meal or an Add-on.</li>
              <li>A customer asks about allergens? Never guess. Ask them to scan the QR code on the printed allergen table: it opens the full table on their phone. If they still have a question, ask the Master admin.</li>
            </ul>
          </section>
        </div>
      </div>
    </KitchenChrome>
  );
}

'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

import { fromPrice, gbp, type MenuMeal, portionLabel } from '../../lib/basket';
import { arrivals, dateLabel, daysLabel, scheduleText, shortCutoffLabel, windowsText } from '../../lib/delivery';
import type { Homepage, Review } from '../../lib/legal';
import { useShop } from './basketStore';
import { PackSlots, PhotoBox } from './parts';
import s from './shop.module.css';

const CATEGORIES = [
  { value: 'rice', label: 'Rice' },
  { value: 'soups-stews', label: 'Soups and stews' },
] as const;

const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

/** The homepage is the shop (site-restructure ticket), in the A4 "Bold landing" design. */
export function ShopHome({ homepage }: { homepage: Homepage }) {
  useOldCateringLinks();
  useCancelledCheckout();
  return (
    <>
      <Hero />
      <div className={s.container}>
        <Featured />
        <Trust />
        <HowItWorks />
        <WaysToOrder />
        <MenuSection />
        <NewToNigerianFood />
        <Standard />
        {homepage.story && <Story story={homepage.story} />}
        {homepage.reviews.length > 0 && <Reviews reviews={homepage.reviews} />}
        <Delivery />
        <CateringBanner />
      </div>
    </>
  );
}

/** Old shared links like olajesu.com/#order were catering's enquiry form. The server never sees "#…". */
function useOldCateringLinks() {
  useEffect(() => {
    if (window.location.hash === '#order') window.location.replace('/catering#order');
  }, []);
}

/** Back from Stripe without paying: reopen the basket, which is still saved. */
function useCancelledCheckout() {
  const { setBasketOpen, priced } = useShop();
  const hasItems = priced.mealCount > 0;
  useEffect(() => {
    const url = new URL(window.location.href);
    // Wait until the saved basket has loaded in the browser.
    if (url.searchParams.get('checkout') !== 'cancelled' || !hasItems) return;
    url.searchParams.delete('checkout');
    window.history.replaceState(null, '', url);
    queueMicrotask(() => setBasketOpen(true));
  }, [hasItems, setBasketOpen]);
}

function Hero() {
  const { hotOffered } = useShop();
  return (
    <section className={s.hero}>
      <div className={s.container}>
        <span className={s.heroLabel}>● Meal prep in Manchester</span>
        <h1 className={s.h1}>
          Real Nigerian home cooking,
          <br />
          <span className={s.accent}>ready when you are.</span>
        </h1>
        <p className={s.heroText}>Jollof, egusi, efo riro and more, cooked fresh in our Manchester kitchen and delivered to your door, {hotOffered ? 'hot and ready to eat, or chilled for later' : 'chilled and ready to heat'}.</p>
        <div className={s.heroButtons}>
          <button className={s.pillDark} onClick={() => scrollTo('ways')}>
            Order meals
          </button>
          <Link href="/catering" className={s.pill}>
            Catering for events
          </Link>
        </div>
      </div>
    </section>
  );
}

function Featured() {
  const shop = useShop();
  const meals = shop.menu.meals;
  const [index, setIndex] = useState(0);
  const meal = meals[index] ?? meals[0];
  if (!meal) return null;
  return (
    <section style={{ marginTop: -6 }}>
      <div className={s.featured}>
        <div className={s.eyebrow} style={{ textAlign: 'center', marginBottom: 12 }}>
          On the menu now
        </div>
        <button className={s.plainBtn} onClick={() => shop.openMeal(meal.id)} aria-label={`Choose ${meal.name}`}>
          <PhotoBox meal={meal} height={240} radius={16} />
        </button>
        <div className={s.featuredRow}>
          <div>
            <div className={s.featuredName}>{meal.name}</div>
            <div className={s.small}>
              <Price meal={meal} /> · {portionLabel(meal)}
            </div>
          </div>
          {shop.isSoldOut(meal.id) ? (
            <span className={s.soldOut}>Sold out</span>
          ) : (
            <button className={s.smallPill} onClick={() => shop.openMeal(meal.id)}>
              Add
            </button>
          )}
        </div>
        <div className={s.thumbs}>
          {meals.map((m, i) => (
            <button key={m.id} className={i === index ? s.thumbOn : s.thumb} onClick={() => setIndex(i)} aria-label={`Show ${m.name}`} aria-pressed={i === index}>
              <PhotoBox meal={m} height={48} radius={9} label={false} />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function Trust() {
  const { hotOffered } = useShop();
  return (
    <section className={s.trust}>
      {['Cooked fresh in Manchester', 'Real family recipes', hotOffered ? 'Delivered hot or chilled' : 'Delivered chilled'].map(t => (
        <div key={t}>
          <span className={s.tick}>✓</span>
          <div>{t}</div>
        </div>
      ))}
    </section>
  );
}

function HowItWorks() {
  const { menu, delivery, hotOffered } = useShop();
  const saving = Math.max(0, ...menu.packs.map(p => p.discountPercent));
  const steps = [
    ['Pick your meals', `Mix soups, stews and rice however you like.${saving ? ` Order a Pack and save up to ${saving}%.` : ''}`],
    hotOffered
      ? ['We cook', `Everything is made fresh in our Manchester kitchen. Have it delivered hot at an hour you choose, or chilled for later${delivery.collection.enabled ? '. You can collect chilled meals too' : ''}.`]
      : ['We cook', `Everything is made fresh in our Manchester kitchen, then chilled and ${delivery.collection.enabled ? 'delivered or ready to collect' : 'delivered to your door'}.`],
    hotOffered
      ? ['Eat now or later', 'Tuck into hot meals as soon as they arrive. Keep chilled ones in the fridge, then heat until piping hot.']
      : ['Heat and eat', 'Keep your meals in the fridge. When you’re hungry, heat until piping hot and tuck in.'],
  ];
  return (
    <section className={s.section}>
      <div className={`${s.eyebrow} ${s.center}`}>How it works</div>
      <h2 className={`${s.h2} ${s.center} ${s.upper}`}>From our pots to your plate</h2>
      <ol className={s.steps}>
        {steps.map(([title, text], i) => (
          <li key={title} className={s.step}>
            <span className={s.stepNumber} aria-hidden>
              {i + 1}
            </span>
            <div>
              <h3 className={s.cardTitle}>{title}</h3>
              <p className={s.cardText}>{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function WaysToOrder() {
  const shop = useShop();
  const [mode, setMode] = useState<'pack' | 'single'>('pack');
  const packs = shop.menu.packs;
  const best = packs.reduce((b, p) => (p.discountPercent > (b?.discountPercent ?? -1) ? p : b), packs[0]);
  if (!packs.length) return null;

  return (
    <section id="ways" className={s.section}>
      <div className={`${s.eyebrow} ${s.center}`}>Two ways to order</div>
      <h2 className={`${s.h2} ${s.center} ${s.upper}`}>Your meals, your way</h2>
      <div className={s.toggle} role="tablist">
        {(['pack', 'single'] as const).map(m => (
          <button key={m} role="tab" aria-selected={mode === m} className={mode === m ? s.toggleOn : s.toggleBtn} onClick={() => setMode(m)}>
            {m === 'pack' ? 'Build a Pack' : 'Single Meals'}
          </button>
        ))}
      </div>
      {mode === 'pack' ? (
        <div className={s.packCards}>
          {packs.map(p => {
            const isBest = p === best && packs.length > 1;
            return (
              <div key={p.size} className={isBest ? s.packCardBest : s.packCard}>
                {isBest && <span className={s.badge}>BEST VALUE</span>}
                <div className={s.packSize}>{p.size} Meals</div>
                <div className={s.packSave}>Save {p.discountPercent}% on every Meal</div>
                <ul className={s.packList}>
                  <li>Mix any Meals, repeats welcome</li>
                  <li>Choose the protein or size, and sides, for each</li>
                  <li>Sides are added at full price</li>
                </ul>
                <button className={isBest ? `${s.pillWhite} ${s.full}` : `${s.pillDark} ${s.full}`} onClick={() => shop.startPack(p.size)}>
                  Start my {p.size}-Pack
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <p className={`${s.body} ${s.center}`}>Just want one or two? Pick any Meal below at full price. You can start a Pack at any time.</p>
      )}
    </section>
  );
}

function MenuSection() {
  const shop = useShop();
  const { activePack, activeOffer, menu } = shop;
  return (
    <section id="menu" className={s.section} style={{ scrollMarginTop: 70 }}>
      <div className={s.eyebrow}>The menu</div>
      <h2 className={s.h2}>
        Our <span className={s.accent}>pots</span>
      </h2>

      {activePack && (
        <div className={s.packTray} aria-live="polite">
          <div className={s.trayTop}>
            <span>
              {activePack.size}-Pack · {activePack.size - activePack.items.length} to go
              {activeOffer && <span className={s.subtle} style={{ fontWeight: 600 }}> · {activeOffer.discountPercent}% off each Meal</span>}
            </span>
            <button className={s.linkBtn} onClick={shop.stopFillingPack}>
              {activePack.items.length ? 'Finish later' : 'Cancel'}
            </button>
          </div>
          <PackSlots menu={menu} pack={activePack} onRemove={i => shop.removeFromPack(activePack.key, i)} />
        </div>
      )}

      {!menu.meals.length && <div className={s.empty}>The menu is being prepared. Check back soon.</div>}

      {CATEGORIES.map(cat => {
        const meals = menu.meals.filter(m => m.category === cat.value);
        if (!meals.length) return null;
        return (
          <div key={cat.value}>
            <h3 className={s.label} style={{ fontSize: 13 }}>
              {cat.label}
            </h3>
            <div className={s.menuGrid}>
              {meals.map(m => (
                <MealCard key={m.id} meal={m} />
              ))}
            </div>
          </div>
        );
      })}
    </section>
  );
}

function MealCard({ meal }: { meal: MenuMeal }) {
  const shop = useShop();
  const soldOut = shop.isSoldOut(meal.id);
  return (
    <button className={s.mealCard} onClick={() => shop.openMeal(meal.id)} disabled={soldOut} aria-label={soldOut ? `${meal.name}, sold out` : `Choose ${meal.name}`}>
      <PhotoBox meal={meal} height={130} radius={12} />
      <div className={s.mealName}>{meal.name}</div>
      <div className={s.mealMeta}>
        <span className={s.mealPrice}>
          <Price meal={meal} />
        </span>
        {soldOut ? <span className={s.soldOut}>Sold out</span> : <span className={s.plus}>+</span>}
      </div>
    </button>
  );
}

function Price({ meal }: { meal: MenuMeal }) {
  return (
    <>
      {meal.options.length > 1 ? 'from ' : ''}
      {gbp(fromPrice(meal))}
    </>
  );
}

const FIRST_DISHES = [
  { name: 'Jollof Rice', lead: 'Start here', text: 'Smoky, tomatoey rice with a gentle kick. The one everybody knows, and a great first plate.' },
  { name: 'Egusi Soup', lead: 'Try something new', text: 'A rich, savoury soup made with ground melon seeds and leafy greens. Scoop it up with pounded yam.' },
  { name: 'Ayamase', lead: 'Like it hot?', text: 'A bold green pepper stew with assorted meat and real heat. Lovely with plantain.' },
];

/** A way in for first-timers. A dish that comes off the menu drops out by itself. */
function NewToNigerianFood() {
  const shop = useShop();
  const dishes = FIRST_DISHES.flatMap(d => {
    const meal = shop.menu.meals.find(m => m.name === d.name);
    return meal && !shop.isSoldOut(meal.id) ? [{ ...d, meal }] : [];
  });
  if (!dishes.length) return null;
  return (
    <section className={s.section}>
      <div className={s.eyebrow}>New to Nigerian food?</div>
      <h2 className={s.h2}>
        Here&apos;s <span className={s.accent}>where to start</span>
      </h2>
      <div className={s.guide}>
        {dishes.map(d => (
          <button key={d.name} className={s.guideCard} onClick={() => shop.openMeal(d.meal.id)}>
            <span className={s.guideLead}>{d.lead}</span>
            <span className={s.cardTitle}>{d.name}</span>
            <span className={s.cardText}>{d.text}</span>
            <span className={s.guideLink}>Choose {d.name}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

function Standard() {
  return (
    <section className={s.section}>
      <div className={s.standard}>
        <div className={s.eyebrow} style={{ color: 'var(--amber)' }}>
          The OlaJesu standard
        </div>
        <h2 className={`${s.h2} ${s.upper}`}>From our kitchen to yours</h2>
        <div className={s.standardGrid}>
          {[
            ['Cooked from scratch', 'Peppers blended, stews simmered and seasoning built up slowly.'],
            ['A size for every appetite', 'Soups and stews come in 500ml, or 650ml when you want a bit more.'],
            ['Allergens made clear', 'Check the 14 major allergens for every dish before you order.'],
            ['Dinner in minutes', 'Heat chilled meals until piping hot, add your swallow or plantain, and tuck in.'],
          ].map(([title, text]) => (
            <div key={title} className={s.standardRow}>
              <h3 className={s.standardTitle}>{title}</h3>
              <p className={s.standardText}>{text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** The founder story from Admin > Help, Terms and Privacy; hidden until written. */
function Story({ story }: { story: string }) {
  return (
    <section className={s.section}>
      <div className={s.storyText}>
        <div className={s.eyebrow}>Meet the kitchen</div>
        <h2 className={`${s.h2} ${s.upper}`}>Food that carries the flavour of home</h2>
        {story.split(/\n\s*\n/).map((p, i) => (
          <p key={i} className={s.body}>
            {p.trim()}
          </p>
        ))}
        <button className={s.pillDark} onClick={() => scrollTo('ways')}>
          Order now
        </button>
      </div>
    </section>
  );
}

/** Real customer reviews entered in Admin; hidden until there is at least one. */
function Reviews({ reviews }: { reviews: Review[] }) {
  return (
    <section className={`${s.section} ${s.center}`}>
      <div className={s.eyebrow}>Customer stories</div>
      <h2 className={s.h2}>
        Hear it from <span className={s.accentOrange}>our customers</span>
      </h2>
      <div className={s.reviews}>
        {reviews.map((r, i) => (
          <figure key={i} className={s.review}>
            <blockquote>&ldquo;{r.quote}&rdquo;</blockquote>
            <figcaption>
              {r.name}
              {r.source && <span className={s.subtle}> · {r.source}</span>}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

function CateringBanner() {
  return (
    <section className={s.section}>
      <div className={s.cateringBanner}>
        <div>
          <div className={s.eyebrow} style={{ color: 'var(--amber)' }}>
            Catering
          </div>
          <h2 className={s.h2}>Feeding a crowd?</h2>
          <p className={s.cateringText}>From birthdays to weddings, we bring the jollof, small chops and soups. Tell us about your event and we&apos;ll send you a quote.</p>
        </div>
        <Link href="/catering" className={s.pillWhite}>
          Plan my event
        </Link>
      </div>
    </section>
  );
}

const gbpPounds = (n: number) => `£${n.toFixed(2).replace(/\.00$/, '')}`;

function Delivery() {
  const { delivery } = useShop();
  const first = delivery.dates[0];
  const fees = delivery.areas.map(a => a.fee);
  const free = delivery.areas.map(a => a.freeOver).filter((n): n is number => n !== null);
  const feeText = !fees.length ? 'Areas to come' : Math.min(...fees) === Math.max(...fees) ? (fees[0] ? gbpPounds(fees[0]) : 'Free') : `From ${gbpPounds(Math.min(...fees))}`;
  const week = arrivals(delivery.days);
  const times = windowsText(delivery);
  const facts: [string, string][] = [
    ['Times', times ? times[0].toUpperCase() + times.slice(1) : ''],
    ['Area', delivery.areas.length ? delivery.areas.map(a => a.name).join(', ') : 'Areas to come'],
    ['Free delivery', free.length ? `On orders over ${gbpPounds(Math.min(...free))}` : ''],
  ];
  return (
    <section className={s.section}>
      <div className={s.eyebrow}>How it gets to you</div>
      <h2 className={`${s.h2} ${s.upper}`}>We bring the kitchen to you</h2>
      <div className={s.deliveryGrid}>
        <div className={s.deliveryCard}>
          <div className={s.deliveryTop}>
            <span>Delivery {daysLabel(delivery.days.map(d => d.day))}</span>
            <span className={s.accentOrange}>{feeText}</span>
          </div>

          {first && (
            <div className={s.nextDelivery}>
              <span className={s.nextLabel}>Next delivery</span>
              <strong>{dateLabel(first.date)}</strong>
              <span>Order by {shortCutoffLabel(first.cutoff)}</span>
            </div>
          )}

          {week.some(w => w.arrives) && (
            <>
              <div className={s.weekLabel}>When it arrives</div>
              <div className={s.week}>
                {week.map(w => (
                  <div key={w.order} className={`${s.weekDay} ${w.sameDay ? s.weekSameDay : ''}`}>
                    <span className={s.weekOrder}>{w.order}</span>
                    <span className={s.weekArrow} aria-hidden />
                    <span className={s.weekArrives}>{w.sameDay ? 'Same day' : (w.arrives ?? 'n/a')}</span>
                  </div>
                ))}
              </div>
              <p className={s.weekNote}>{scheduleText(delivery.days)}</p>
            </>
          )}

          <dl className={s.deliveryFacts}>
            {facts
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
          </dl>

          {delivery.collection.enabled && (
            <div className={s.collectRow}>
              <div className={s.deliveryTop}>
                <span>Collect from the kitchen</span>
                <span className={s.accentOrange}>Free</span>
              </div>
              <dl className={s.deliveryFacts}>
                <div>
                  <dt>Where</dt>
                  <dd>{delivery.collection.address || 'Our kitchen'}</dd>
                </div>
                {delivery.collection.times && (
                  <div>
                    <dt>When</dt>
                    <dd>{delivery.collection.times}</dd>
                  </div>
                )}
              </dl>
            </div>
          )}
        </div>
      </div>
      {delivery.draft && <p className={s.note}>Delivery days, areas and fees may still change before launch.</p>}
    </section>
  );
}

'use client';

import Link from 'next/link';

import { allHot, describeChoice, gbp, singlesPrice } from '../../lib/basket';
import { hourLabelFor, shortCutoffLabel, shortDateLabel } from '../../lib/delivery';
import { ADDRESS_LIMITS } from '../../lib/deliveryAddress';
import { useShop } from './basketStore';
import { PackSlots } from './parts';
import { Sheet } from './Sheet';
import s from './shop.module.css';

/**
 * The basket: Packs and single Meals, Pack savings, and the Pack edge-case rules: a part-filled
 * Pack is either filled or turned into single Meals, by the Customer's choice, and two 5-Packs
 * can become a 10-Pack only if the Customer says so.
 */
export function BasketSheet() {
  const shop = useShop();
  const { menu, priced, merge, notices } = shop;
  if (!shop.basketOpen) return null;
  const empty = priced.mealCount === 0;

  return (
    <Sheet onClose={() => shop.setBasketOpen(false)} label="Your basket">
      <h2 className={s.sheetTitle} style={{ marginTop: 4 }}>
        Your basket
      </h2>

      {notices.length > 0 && (
        <div className={s.calloutWarn} role="status">
          {notices.map(n => (
            <div key={n}>{n}</div>
          ))}
          <button className={s.linkBtn} onClick={shop.dismissNotices} style={{ marginTop: 6 }}>
            OK
          </button>
        </div>
      )}

      {empty && <p className={s.body}>Nothing here yet. Tap a Meal to add it, or start a Pack to save.</p>}

      {priced.packs.map(p => {
        const offerPercent = p.discountPercent;
        const missedSaving = p.potentialSaving;
        return (
          <div key={p.pack.key} className={s.rowCol}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <b>
                {p.pack.size}-Pack · {offerPercent}% off
              </b>
              <span>{gbp(p.total)}</span>
            </div>
            {p.pack.items.map((it, i) => {
              const d = describeChoice(menu, it);
              return (
                <div key={i} className={s.subtle}>
                  {d.name}
                  {d.addOns && ` + ${d.addOns}`}
                </div>
              );
            })}
            {!p.complete && (
              <div className={s.callout}>
                <div style={{ marginBottom: 8 }}>
                  {p.pack.items.length} of {p.pack.size} chosen.
                  {p.pack.items.length > 0 && <> Add {p.missing} more to save about {gbp(missedSaving)}, or buy {p.pack.items.length === 1 ? 'it' : 'these'} as single Meals for {gbp(singlesPrice(menu, p.pack))}.</>}
                </div>
                <PackSlots menu={menu} pack={p.pack} onRemove={i => shop.removeFromPack(p.pack.key, i)} />
                <div className={s.calloutActions}>
                  <button className={s.smallPill} onClick={() => shop.resumePack(p.pack.key)}>
                    Add {p.missing} more
                  </button>
                  {p.pack.items.length > 0 && (
                    <button className={s.smallPillLight} onClick={() => shop.packToSingles(p.pack.key)}>
                      Buy as single Meals
                    </button>
                  )}
                  <button className={s.linkBtn} onClick={() => shop.removePack(p.pack.key)}>
                    Remove Pack
                  </button>
                </div>
              </div>
            )}
            {p.complete && (
              <button className={s.linkBtn} onClick={() => shop.removePack(p.pack.key)} style={{ alignSelf: 'flex-start' }}>
                Remove Pack
              </button>
            )}
          </div>
        );
      })}

      {merge && (
        <div className={s.calloutGreen}>
          Make it a {merge.size}-Pack and save {gbp(merge.extra)} more.
          <div className={s.calloutActions}>
            <button className={s.smallPill} onClick={() => shop.mergePacks(merge.from, merge.size)}>
              Make it a {merge.size}-Pack
            </button>
          </div>
        </div>
      )}

      {priced.lines.map(({ line, unit, total }) => {
        const d = describeChoice(menu, line.choice);
        return (
          <div key={line.key} className={s.row}>
            <div>
              {d.name}
              {d.addOns && <div className={s.subtle}>+ {d.addOns}</div>}
              <div className={s.stepper} style={{ marginTop: 6 }}>
                <button className={s.stepBtn} style={{ width: 30, height: 30, fontSize: 16 }} onClick={() => shop.setLineQty(line.key, line.qty - 1)} aria-label={`One fewer ${d.name}`}>
                  −
                </button>
                <b>{line.qty}</b>
                <button className={s.stepBtn} style={{ width: 30, height: 30, fontSize: 16 }} onClick={() => shop.setLineQty(line.key, line.qty + 1)} aria-label={`One more ${d.name}`}>
                  +
                </button>
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              {gbp(total)}
              {line.qty > 1 && <div className={s.subtle}>{gbp(unit)} each</div>}
            </div>
          </div>
        );
      })}

      {!empty && shop.hotOffered && (
        <div className={s.calloutActions} style={{ margin: '10px 0 0' }}>
          {!allHot(shop.basket) && shop.fulfilment === 'delivery' && (
            <button className={s.linkBtn} onClick={() => shop.setAllHot(true)}>
              Have everything delivered hot
            </button>
          )}
          {shop.hotInBasket && (
            <button className={s.linkBtn} onClick={() => shop.setAllHot(false)}>
              Have everything chilled
            </button>
          )}
        </div>
      )}

      {priced.saved > 0 && (
        <div className={s.row} style={{ color: 'var(--green)' }}>
          <span>Pack savings</span>
          <span>−{gbp(priced.saved)}</span>
        </div>
      )}
      {!empty && <HowAndWhen />}

      {!empty && (
        <div className={s.total}>
          <span>Total</span>
          <span>{gbp(shop.totalPence)}</span>
        </div>
      )}

      {!empty && (
        <label className={s.subtle} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginTop: 14, cursor: 'pointer' }}>
          <input type="checkbox" checked={shop.marketingConsent} onChange={e => shop.setMarketingConsent(e.target.checked)} style={{ marginTop: 3 }} />
          <span>Email me about new Meals and offers. Optional; you can stop any time.</span>
        </label>
      )}

      {!empty && shop.account && (
        <label className={s.subtle} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginTop: 10, cursor: 'pointer' }}>
          <input type="checkbox" checked={shop.updateSavedDetails} onChange={e => shop.setUpdateSavedDetails(e.target.checked)} style={{ marginTop: 3 }} />
          <span>Update my saved details with the address and phone I use for this Order.</span>
        </label>
      )}

      {shop.checkoutError && (
        <div className={s.calloutWarn} role="alert">
          {shop.checkoutError}
        </div>
      )}

      <div className={s.sheetBar} style={{ flexDirection: 'column', alignItems: 'stretch' }}>
        {priced.incompletePacks.length > 0 && !empty && <p className={s.subtle} style={{ margin: 0 }}>Finish or change your part-filled Pack before checkout.</p>}
        {!empty && shop.howProblem && priced.incompletePacks.length === 0 && <p className={s.subtle} style={{ margin: 0 }}>{shop.howProblem}</p>}
        <button className={s.pillDark} disabled={empty || priced.incompletePacks.length > 0 || !!shop.howProblem || shop.checkingOut} onClick={shop.checkout}>
          {shop.checkingOut ? 'Opening secure payment…' : `Checkout · ${gbp(shop.totalPence)}`}
        </button>
        <p className={s.subtle} style={{ margin: 0, fontSize: 11, textAlign: 'center' }}>
          Secure card payment by Stripe. You can cancel for a full refund until the order cut-off. By paying you agree to our <Link href="/terms">Terms</Link>; see how we
          use your details in our <Link href="/privacy">Privacy notice</Link>.
        </p>
      </div>
    </Sheet>
  );
}

/**
 * Where to deliver, once the postcode is one we deliver to. Asked for here, not on Stripe's page,
 * so it can't be mixed up with the card's billing address.
 */
function DeliveryAddress() {
  const shop = useShop();
  const { address } = shop;
  return (
    <>
      <label className={s.subtle} htmlFor="basket-line1">
        Delivery address
      </label>
      <input
        id="basket-line1"
        className={s.input}
        autoComplete="address-line1"
        maxLength={ADDRESS_LIMITS.line1}
        placeholder="House number and street"
        value={address.line1}
        onChange={e => shop.setAddress('line1', e.target.value)}
      />
      <input
        className={s.input}
        aria-label="Address line 2 (optional)"
        autoComplete="address-line2"
        maxLength={ADDRESS_LIMITS.line2}
        placeholder="Flat, building (optional)"
        value={address.line2}
        onChange={e => shop.setAddress('line2', e.target.value)}
      />
      <input
        className={s.input}
        aria-label="Town or city"
        autoComplete="address-level2"
        maxLength={ADDRESS_LIMITS.city}
        placeholder="Town or city"
        value={address.city}
        onChange={e => shop.setAddress('city', e.target.value)}
      />
      <label className={s.subtle} htmlFor="basket-notes">
        Delivery notes (optional)
      </label>
      <textarea
        id="basket-notes"
        className={s.input}
        rows={2}
        maxLength={ADDRESS_LIMITS.deliveryNotes}
        placeholder="e.g. Ring the top bell, or leave with the neighbour at number 14"
        value={shop.deliveryNotes}
        onChange={e => shop.setDeliveryNotes(e.target.value)}
      />
      <div className={s.subtle} style={{ fontSize: 12 }}>
        This is where we bring your Meals. You’ll pay by card on the next page.
      </div>
    </>
  );
}

/** Delivery or collection, the day, and the postcode that sets the delivery fee. */
function HowAndWhen() {
  const shop = useShop();
  const { delivery, fulfilment, day, area } = shop;
  const canDeliver = delivery.areas.length > 0;
  const canCollect = delivery.collection.enabled;
  return (
    <div className={s.rowCol} style={{ gap: 10 }}>
      <b>{fulfilment === 'collection' ? 'Collection' : 'Delivery'}</b>
      {canDeliver && canCollect && (
        <div className={s.chips} role="radiogroup" aria-label="Delivery or collection">
          {(['delivery', 'collection'] as const).map(f => (
            <button key={f} type="button" role="radio" aria-checked={fulfilment === f} className={fulfilment === f ? s.chipOn : s.chip} onClick={() => shop.setFulfilment(f)}>
              {f === 'delivery' ? 'Deliver to me' : 'I’ll collect, free'}
            </button>
          ))}
        </div>
      )}

      {delivery.dates.length > 0 && (
        <div className={s.chips} role="radiogroup" aria-label="Day">
          {delivery.dates.map(d => (
            <button
              key={d.date}
              type="button"
              role="radio"
              aria-checked={day?.date === d.date}
              disabled={d.full}
              className={day?.date === d.date ? s.chipOn : s.chip}
              onClick={() => shop.setDeliveryDate(d.date)}
            >
              {shortDateLabel(d.date)}
              {d.full ? ' · full' : ''}
            </button>
          ))}
        </div>
      )}
      {day && (
        <div className={s.subtle}>
          Order by {shortCutoffLabel(day.cutoff)}. You can cancel for a full refund until then.
          {fulfilment === 'delivery' && day.window && !shop.hotInBasket && ` We deliver ${day.window}.`}
        </div>
      )}
      {day && shop.hotInBasket && fulfilment === 'delivery' && (
        <>
          <div className={s.subtle} id="basket-hot-hour">
            {allHot(shop.basket) ? 'What time would you like your hot Meals?' : 'What time would you like your Order? Your chilled Meals come with your hot ones.'}
          </div>
          <div className={s.chips} role="radiogroup" aria-labelledby="basket-hot-hour">
            {day.hotHours.map(h => (
              <button key={h} type="button" role="radio" aria-checked={shop.hotHour === h} className={shop.hotHour === h ? s.chipOn : s.chip} onClick={() => shop.setHotHour(h)}>
                {hourLabelFor(h)}
              </button>
            ))}
          </div>
          {!day.hotHours.length && <div className={s.subtle}>We don’t deliver hot on this day. Choose another day, or have everything chilled.</div>}
        </>
      )}

      {fulfilment === 'delivery' ? (
        <>
          <label className={s.subtle} htmlFor="basket-postcode">
            Delivery postcode
          </label>
          <input
            id="basket-postcode"
            className={s.input}
            autoComplete="postal-code"
            inputMode="text"
            maxLength={10}
            placeholder="e.g. M14 5AB"
            value={shop.postcode}
            onChange={e => shop.setPostcode(e.target.value)}
          />
          {area && (
            <div className={s.row} style={{ padding: 0, border: 0 }}>
              <span>Delivery to {area.name}</span>
              <span>{shop.feePence ? gbp(shop.feePence) : 'Free'}</span>
            </div>
          )}
          {area && area.freeOver !== null && shop.feePence > 0 && <div className={s.subtle}>Free delivery from {gbp(Math.round(area.freeOver * 100))}.</div>}
          {area && <DeliveryAddress />}
        </>
      ) : (
        <div className={s.subtle}>
          Collect from {delivery.collection.address || 'our kitchen'}
          {delivery.collection.times ? `, ${delivery.collection.times}` : ''}.
        </div>
      )}
    </div>
  );
}

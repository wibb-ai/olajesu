'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import s from '../shop/shop.module.css';

type Item = { id: number; name: string; status: string };

function Toggle({ collection, item }: { collection: 'meals' | 'add-ons'; item: Item }) {
  const router = useRouter();
  const [status, setStatus] = useState(item.status);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const soldOut = status === 'sold-out';
  return (
    <div className={s.row} style={{ alignItems: 'center', flexWrap: 'wrap' }}>
      <span style={{ fontWeight: 700, fontSize: 16, opacity: soldOut ? 0.6 : 1 }}>{item.name}</span>
      <button
        className={soldOut ? s.chip : s.chipOn}
        disabled={busy}
        aria-pressed={!soldOut}
        style={{ minWidth: 130 }}
        onClick={async () => {
          const next = soldOut ? 'available' : 'sold-out';
          setBusy(true);
          setError(null);
          const res = await fetch('/api/kitchen/menu', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ collection, id: item.id, status: next }) }).catch(() => null);
          setBusy(false);
          if (res?.ok) {
            setStatus(next);
            router.refresh();
          } else setError(((await res?.json().catch(() => ({}))) as { error?: string } | undefined)?.error ?? 'No connection. Try again.');
        }}
      >
        {busy ? 'Saving…' : soldOut ? 'Sold out' : '✓ Available'}
      </button>
      {error && (
        <div className={s.calloutWarn} role="alert" style={{ width: '100%' }}>
          {error}
        </div>
      )}
    </div>
  );
}

/** Tap to mark a Meal or Add-on sold out, and tap again when it's back. */
export function MenuToggles({ meals, addOns }: { meals: Item[]; addOns: Item[] }) {
  return (
    <>
      <section className={s.panel}>
        <h2 className={s.panelTitle}>Meals</h2>
        {meals.map(m => (
          <Toggle key={m.id} collection="meals" item={m} />
        ))}
        {!meals.length && <div className={s.subtle}>Nothing is on the menu yet.</div>}
      </section>
      {addOns.length > 0 && (
        <section className={s.panel}>
          <h2 className={s.panelTitle}>Add-ons</h2>
          {addOns.map(a => (
            <Toggle key={a.id} collection="add-ons" item={a} />
          ))}
        </section>
      )}
    </>
  );
}

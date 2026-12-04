'use client';

import Link from 'next/link';
import { useState } from 'react';

import s from '../shop/shop.module.css';

/** One button: adds the launch Meals, Add-ons and Packs that aren't there yet. */
export function LoadStarterMenu() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: 'ok' | 'warn'; text: string } | null>(null);

  async function load() {
    setBusy(true);
    const res = await fetch('/api/kitchen/starter-menu', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).catch(() => null);
    const r = ((await res?.json().catch(() => null)) ?? { error: 'No connection. Try again; nothing was changed.' }) as { error?: string; added?: string[]; filled?: string[]; kept?: string[] };
    setBusy(false);
    if (r.error) return setMessage({ tone: 'warn', text: r.error });
    const added = r.added ?? [];
    const filled = r.filled ?? [];
    const parts = [added.length ? `Added ${added.length}: ${added.join(', ')}.` : '', filled.length ? `Filled in the draft allergens for ${filled.length}: ${filled.join(', ')}.` : ''];
    setMessage({ tone: 'ok', text: parts.filter(Boolean).join(' ') || 'Everything was already there, so nothing was changed.' });
  }

  return (
    <div>
      <button className={s.pillDark} onClick={load} disabled={busy}>
        {busy ? 'Loading…' : 'Load the starter menu'}
      </button>
      {message && (
        <div className={message.tone === 'ok' ? s.calloutGreen : s.calloutWarn} style={{ marginTop: 14 }} role="status">
          {message.text}
          {message.tone === 'ok' && (
            <>
              {' '}
              <Link href="/admin/collections/meals">Go to Meals</Link>
            </>
          )}
        </div>
      )}
    </div>
  );
}

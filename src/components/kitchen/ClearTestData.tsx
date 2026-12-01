'use client';

import { useState } from 'react';

import type { ClearPlan } from '../../lib/testData';
import s from '../shop/shop.module.css';

async function send(body: unknown): Promise<{ error?: string; plan?: ClearPlan; summary?: string }> {
  const res = await fetch('/api/kitchen/clear-test-data', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
  if (!res) return { error: 'No connection. Try again; nothing was changed.' };
  return ((await res.json().catch(() => ({}))) as { error?: string }) ?? { error: 'Something went wrong.' };
}

const list = (items: string[]) => (items.length ? items.join(', ') : 'none');

/** Pick a date, see exactly what would go, then confirm. */
export function ClearTestData({ today }: { today: string }) {
  const [before, setBefore] = useState(today);
  const [staffEmails, setStaffEmails] = useState('');
  const [keepFoodSafety, setKeepFoodSafety] = useState(false);
  const [plan, setPlan] = useState<ClearPlan | null>(null);
  const [message, setMessage] = useState<{ tone: 'ok' | 'warn'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const options = () => ({ before, keepFoodSafety, staffEmails: staffEmails.split(/[\s,]+/).filter(Boolean) });
  const changed = () => {
    setPlan(null);
    setMessage(null);
  };

  async function show() {
    setBusy(true);
    const r = await send({ action: 'plan', ...options() });
    setBusy(false);
    if (r.error) return setMessage({ tone: 'warn', text: r.error });
    setMessage(null);
    setPlan(r.plan ?? null);
  }
  async function clear() {
    setBusy(true);
    const r = await send({ action: 'clear', ...options() });
    setBusy(false);
    setPlan(null);
    setMessage(r.error ? { tone: 'warn', text: r.error } : { tone: 'ok', text: `Done. ${r.summary}` });
  }

  const nothing = plan && !plan.orders.length && !plan.customers.length && !plan.loginLinks && !plan.foodSafetyRecords && !plan.batches && !plan.staff.length;

  return (
    <section className={s.panel}>
      <label className={s.field}>
        <span>Clear everything made before</span>
        <input
          className={s.input}
          type="date"
          value={before}
          max={today}
          onChange={e => {
            setBefore(e.target.value);
            changed();
          }}
        />
      </label>
      <label className={s.field}>
        <span>Other test staff logins to switch off (optional)</span>
        <input
          className={s.input}
          type="text"
          placeholder="e.g. test.cook@gmail.com"
          value={staffEmails}
          onChange={e => {
            setStaffEmails(e.target.value);
            changed();
          }}
        />
      </label>
      <label className={s.subtle} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', margin: '4px 0 12px', cursor: 'pointer' }}>
        <input
          type="checkbox"
          checked={keepFoodSafety}
          onChange={e => {
            setKeepFoodSafety(e.target.checked);
            changed();
          }}
          style={{ marginTop: 3 }}
        />
        <span>Keep the food safety records and Batches (tick if any of them are real checks, not tests)</span>
      </label>

      {message && <div className={message.tone === 'ok' ? s.calloutGreen : s.calloutWarn}>{message.text}</div>}

      {!plan && (
        <button className={s.pillDark} onClick={show} disabled={busy || !before}>
          {busy ? 'Checking…' : 'Show what will be cleared'}
        </button>
      )}

      {plan && (
        <div className={s.calloutWarn}>
          {nothing ? (
            <p style={{ margin: 0 }}>Nothing to clear before that date.</p>
          ) : (
            <>
              <b>This will:</b>
              <ul style={{ margin: '6px 0 10px', paddingLeft: 20 }}>
                <li>delete {plan.orders.length} Orders: {list(plan.orders)}</li>
                <li>delete {plan.customers.length} Customers and their Accounts: {list(plan.customers)}</li>
                <li>delete {plan.loginLinks} Login links</li>
                {plan.keptFoodSafety ? <li>keep the food safety records and Batches</li> : <li>delete {plan.foodSafetyRecords} food safety records and {plan.batches} Batches</li>}
                <li>switch off {plan.staff.length} staff logins: {list(plan.staff)}</li>
              </ul>
              <p style={{ margin: '0 0 10px' }}>Deleted data can’t be brought back. The menu, Allergen checks, settings, Kitchen team, training and Activity log are kept.</p>
            </>
          )}
          <div className={s.calloutActions}>
            {!nothing && (
              <button className={s.smallPill} onClick={clear} disabled={busy}>
                {busy ? 'Clearing…' : 'Yes, clear it'}
              </button>
            )}
            <button className={s.linkBtn} onClick={changed} disabled={busy}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

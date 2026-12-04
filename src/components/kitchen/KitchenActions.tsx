'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { DELIVERY_DAY_STATUSES, nextStep, stepLabel } from '../../lib/orderSteps';
import s from '../shop/shop.module.css';

async function post(url: string, body: unknown) {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
  if (!res) return 'No connection. Try again.';
  if (res.ok) return null;
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  return data.error ?? 'Something went wrong.';
}

/** On the delivery list: the next step for an Order, once it's packed (each first step emails the Customer). */
export function DeliveryButtons({ orderId, status, collection = false }: { orderId: number; status: string; collection?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (status === 'delivered') return <span className={s.tag} style={{ background: '#e3efe7', color: 'var(--green)', fontSize: 13 }}>✓ {collection ? 'Collected' : 'Delivered'}</span>;
  const next = nextStep(status, collection ? 'collection' : 'delivery');
  if (!next || !DELIVERY_DAY_STATUSES.includes(next.status)) return <span className={s.tag}>{stepLabel(status, collection ? 'collection' : 'delivery')}: not packed yet</span>;
  return (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      <button
        className={s.smallPill}
        disabled={busy}
        style={{ fontSize: 12, padding: '12px 16px' }}
        onClick={async () => {
          setBusy(true);
          setError(null);
          const err = await post(`/api/kitchen/orders/${orderId}`, { to: next.status });
          setBusy(false);
          if (err) setError(err);
          else router.refresh();
        }}
      >
        {next.label}
      </button>
      {error && <div className={s.calloutWarn} style={{ width: '100%' }}>{error}</div>}
    </div>
  );
}

/** Sign-in for kitchen staff, straight into the screens. Uses Payload's own login. */
export function StaffLogin() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className={s.form}
      onSubmit={async e => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        const res = await fetch('/api/users/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) }).catch(() => null);
        setBusy(false);
        // Master admins enter their two-step code first; Kitchen staff pass straight through.
        if (res?.ok) return router.replace('/staff/two-step?next=%2Fkitchen');
        const data = (await res?.json().catch(() => ({}))) as { errors?: { message?: string }[] } | undefined;
        setError(data?.errors?.[0]?.message ?? 'That email or password didn’t work.');
      }}
    >
      <label className={s.field}>
        <span>Email</span>
        <input className={s.input} type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} />
      </label>
      <label className={s.field}>
        <span>Password</span>
        <input className={s.input} type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} />
      </label>
      {error && (
        <div className={s.calloutWarn} role="alert">
          {error}
        </div>
      )}
      <button className={s.pillDark} disabled={busy}>
        {busy ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  );
}

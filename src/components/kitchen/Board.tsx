'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type MouseEvent } from 'react';

import type { BoardOrder } from '../../lib/kitchenBoard';
import { nextStep, STEPS, type StepKey } from '../../lib/orderSteps';
import s from '../shop/shop.module.css';
import b from './board.module.css';
import { openPrintTab, PrintButton, receiptUrl, usePrintOnAccept } from './Receipt';

const REFRESH_MS = 30_000;

// Whether this device plays the chime, remembered in the browser.
const SOUND_KEY = 'kitchen-sound';
const soundListeners = new Set<() => void>();
const readSound = () => {
  try {
    return localStorage.getItem(SOUND_KEY) === 'on';
  } catch {
    return false;
  }
};
const writeSound = (on: boolean) => {
  try {
    localStorage.setItem(SOUND_KEY, on ? 'on' : 'off');
  } catch {}
  soundListeners.forEach(l => l());
};
const subscribeSound = (l: () => void) => {
  soundListeners.add(l);
  return () => soundListeners.delete(l);
};

export async function moveOrder(id: number, to: string) {
  const res = await fetch(`/api/kitchen/orders/${id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to }) }).catch(() => null);
  if (!res) return 'No connection. Try again.';
  if (res.ok) return null;
  return ((await res.json().catch(() => ({}))) as { error?: string }).error ?? 'Something went wrong.';
}

/**
 * Moves an Order on and, when this device prints by itself, prints the kitchen ticket on Accept
 * and the Customer slip on Packed. The tab is opened at the tap itself (browsers block tabs opened later) and
 * pointed at the page once the move has worked.
 */
async function moveAndPrint(id: number, to: string, print: boolean) {
  const sheet = to === 'accepted' ? 'receipt' : to === 'packed' ? 'slip' : null;
  const tab = sheet && print ? openPrintTab() : null;
  const err = await moveOrder(id, to);
  if (tab && sheet) {
    if (err) tab.close();
    else tab.location.href = receiptUrl(id, sheet);
  }
  return err;
}

const cutoffText = (iso: string) => new Date(iso).toLocaleString('en-GB', { weekday: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Europe/London' });

/** A short two-note chime, made in the browser so there's no sound file to load. */
function chime(ctx: AudioContext) {
  const t = ctx.currentTime;
  [880, 1320].forEach((f, i) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t + i * 0.18);
    g.gain.exponentialRampToValueAtTime(0.3, t + i * 0.18 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.18 + 0.5);
    o.connect(g).connect(ctx.destination);
    o.start(t + i * 0.18);
    o.stop(t + i * 0.18 + 0.55);
  });
}

/**
 * Keeps the screen fresh: reloads its data every 30 seconds, and when a New Order appears
 * (on any day) highlights it and, if sound is on, chimes.
 */
function useNewOrderAlerts(newIds: number[]) {
  const router = useRouter();
  const known = useRef<Set<number> | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const [fresh, setFresh] = useState<Set<number>>(new Set());
  const sound = useSyncExternalStore(subscribeSound, readSound, () => false);

  useEffect(() => {
    const timer = setInterval(() => router.refresh(), REFRESH_MS);
    return () => clearInterval(timer);
  }, [router]);

  // Keep the iPad's screen on while the board is open, so New Orders are seen and heard.
  // The browser drops the lock when the tab is hidden, so take it again on return.
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    const take = () => {
      if (document.visibilityState === 'visible' && 'wakeLock' in navigator) {
        navigator.wakeLock.request('screen').then(l => (lock = l), () => {});
      }
    };
    take();
    document.addEventListener('visibilitychange', take);
    return () => {
      document.removeEventListener('visibilitychange', take);
      void lock?.release();
    };
  }, []);

  // Browsers only allow sound after a tap, so the first tap anywhere wakes it up.
  useEffect(() => {
    if (!sound) return;
    const wake = () => {
      audio.current ??= new AudioContext();
      void audio.current.resume();
    };
    wake();
    document.addEventListener('pointerdown', wake);
    return () => document.removeEventListener('pointerdown', wake);
  }, [sound]);

  const key = newIds.join(',');
  useEffect(() => {
    const ids = key ? key.split(',').map(Number) : [];
    if (known.current) {
      const arrived = ids.filter(id => !known.current!.has(id));
      if (arrived.length) {
        setFresh(f => new Set([...f, ...arrived]));
        if (sound && audio.current) chime(audio.current);
        if (typeof document !== 'undefined') document.title = `(${arrived.length}) New Order · Kitchen`;
      }
    }
    known.current = new Set(ids);
  }, [key, sound]);

  const toggleSound = () => {
    const next = !sound;
    writeSound(next);
    if (next) {
      audio.current ??= new AudioContext();
      void audio.current.resume().then(() => audio.current && chime(audio.current));
    }
  };
  return { fresh, sound, toggleSound };
}

function OrderCard({ order, fresh, onMoved }: { order: BoardOrder; fresh: boolean; onMoved: () => void }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [printOnAccept] = usePrintOnAccept();
  const next = nextStep(order.status, order.collection ? 'collection' : 'delivery');
  const late = order.step === 'new' && order.cutoffPassed;
  const href = `/kitchen/orders/${order.id}`;
  // The whole card opens the Order; its buttons do their own job instead.
  const open = (e: MouseEvent | KeyboardEvent) => {
    if ((e.target as HTMLElement).closest('button, a')) return;
    router.push(href);
  };
  return (
    <article
      className={`${b.card} ${b.cardTap} ${late ? b.cardLate : fresh ? b.cardFresh : ''}`}
      onClick={open}
      onKeyDown={e => e.key === 'Enter' && open(e)}
      tabIndex={0}
      aria-label={`Open Order ${order.number}`}
    >
      {late && <div className={b.late}>Not accepted yet: cut-off was {cutoffText(order.cutoff)}</div>}
      <div className={b.cardTop}>
        <Link href={href} className={b.number}>
          {order.number}
        </Link>
        <span className={s.tag}>{order.collection ? 'Collect' : 'Delivery'}</span>
      </div>
      {order.hotTime && <div className={b.hot}>HOT, {order.hotTime}</div>}
      <div style={{ fontWeight: 700 }}>{order.name}</div>
      <ul className={b.lines}>
        {order.lines.map((l, i) => (
          <li key={i}>
            {l.text}
            {l.meals && (
              <div className={b.packMeals}>
                {l.meals.map(m => (
                  <div key={m}>{m}</div>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
      <div className={b.allergens}>{order.allergens.length ? `Allergens: ${order.allergens.join(', ')}` : 'None of the 14 allergens'}</div>
      {order.contact?.addressCheck && <div className={s.calloutWarn} style={{ margin: '0 0 8px', fontSize: 13 }}>Check the address</div>}
      {order.refunded > 0 && <div className={b.allergens}>£{order.refunded.toFixed(2)} refunded: check the Order</div>}
      <div className={b.actions}>
      {next && (
        <button
          className={b.move}
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setError(null);
            const err = await moveAndPrint(order.id, next.status, printOnAccept);
            setBusy(false);
            if (err) setError(err);
            else onMoved();
          }}
        >
          {busy ? 'Moving…' : next.label}
        </button>
      )}
      {order.step !== 'new' && (
        <PrintButton id={order.id} className={b.print}>
          Print ticket
        </PrintButton>
      )}
      {order.step !== 'new' && order.step !== 'accepted' && (
        <PrintButton id={order.id} sheet="slip" className={b.print}>
          Print slip
        </PrintButton>
      )}
      </div>
      {error && (
        <div className={s.calloutWarn} role="alert" style={{ marginTop: 8, fontSize: 14 }}>
          {error}
        </div>
      )}
    </article>
  );
}

export type BoardProps = {
  date: string;
  orders: BoardOrder[];
  /** New Orders on every day from today, for the alerts. */
  newIds: number[];
};

/** The Orders board for one delivery day. */
export function Board({ orders, newIds }: BoardProps) {
  const router = useRouter();
  const { fresh, sound, toggleSound } = useNewOrderAlerts(newIds);
  const [printOnAccept, setPrintOnAccept] = usePrintOnAccept();
  const [tab, setTab] = useState<StepKey>(() => (orders.some(o => o.step === 'new') ? 'new' : 'accepted'));
  const by = (k: StepKey) => orders.filter(o => o.step === k);

  return (
    <>
      <div className={b.toolbar}>
        <button className={sound ? s.chipOn : s.chip} onClick={toggleSound} aria-pressed={sound}>
          {sound ? 'Sound on for New Orders' : 'Turn on sound for New Orders'}
        </button>
        <button className={printOnAccept ? s.chipOn : s.chip} onClick={() => setPrintOnAccept(!printOnAccept)} aria-pressed={printOnAccept}>
          {printOnAccept ? 'Prints on Accept and Packed' : 'Print on Accept and Packed: off'}
        </button>
        <span className={s.subtle} style={{ fontSize: 13 }}>
          Updates by itself every 30 seconds.
        </span>
      </div>

      <div className={b.tabs} role="tablist">
        {STEPS.map(st => (
          <button key={st.key} role="tab" aria-selected={tab === st.key} className={`${b.tab} ${tab === st.key ? b.tabOn : st.key === 'new' && by('new').length ? b.tabAlert : ''}`} onClick={() => setTab(st.key)}>
            {st.label} {by(st.key).length}
          </button>
        ))}
      </div>

      <div className={b.board}>
        {STEPS.map(st => {
          const list = by(st.key);
          return (
            <section key={st.key} className={`${b.column} ${tab === st.key ? b.columnOn : ''}`} aria-label={st.label}>
              <div className={b.columnHead}>
                {st.label} <span className={b.count}>{list.length}</span>
              </div>
              {list.map(o => (
                <OrderCard key={o.id} order={o} fresh={fresh.has(o.id)} onMoved={() => router.refresh()} />
              ))}
              {!list.length && (
                <div className={s.subtle} style={{ fontSize: 13, padding: '6px 4px' }}>
                  None
                </div>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}

/** "Start cooking all": every Accepted Order for the day to Cooking, for batch cooking. */
export function StartCookingAll({ date, accepted }: { date: string; accepted: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  if (!accepted) return null;
  return (
    <button
      className={s.pillDark}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await fetch('/api/kitchen/start-cooking', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ date }) }).catch(() => null);
        router.refresh();
        setBusy(false);
      }}
    >
      {busy ? 'Moving…' : `Start cooking all ${accepted} Accepted`}
    </button>
  );
}

/** The step buttons on an Order's own page: on to the next step, or back one after a mistake. */
export function StepButtons({ id, next, back, slip }: { id: number; slip: boolean; next: { status: string; label: string } | null; back: { status: string; label: string } | null }) {
  const router = useRouter();
  const [printOnAccept] = usePrintOnAccept();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const go = async (to: string, print: boolean) => {
    setBusy(true);
    setError(null);
    const err = await moveAndPrint(id, to, print);
    setBusy(false);
    if (err) setError(err);
    else router.refresh();
  };
  return (
    <div style={{ margin: '0 0 14px' }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        {next && (
          <button className={s.pillDark} disabled={busy} onClick={() => go(next.status, printOnAccept)}>
            {busy ? 'Moving…' : next.label}
          </button>
        )}
        <PrintButton id={id} className={s.pill}>
          Print ticket
        </PrintButton>
        {slip && (
          <PrintButton id={id} sheet="slip" className={s.pill}>
            Print slip
          </PrintButton>
        )}
        {back && (
          <button className={s.pill} disabled={busy} onClick={() => go(back.status, false)}>
            {back.label}
          </button>
        )}
      </div>
      {error && (
        <div className={s.calloutWarn} role="alert" style={{ marginTop: 8 }}>
          {error}
        </div>
      )}
    </div>
  );
}

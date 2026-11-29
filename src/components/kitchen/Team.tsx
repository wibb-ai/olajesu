'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import type { StatusItem, TrainingKind } from '../../lib/training';
import s from '../shop/shop.module.css';

export type TeamRow = { id: number; name: string; startDate: string | null; active: boolean; hasLogin: boolean; status: StatusItem[]; history: { id: number; label: string; date: string }[] };

const tone = (state: string) => (state === 'expired' ? s.problemText : state === 'ok' ? s.ok : s.warnText);
const mark = (state: string) => (state === 'expired' ? '✕' : state === 'ok' ? '✓' : '!');

async function send(body: unknown) {
  const res = await fetch('/api/kitchen/training', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
  if (!res) return 'No connection. Try again; nothing was saved.';
  if (res.ok) return null;
  return ((await res.json().catch(() => ({}))) as { error?: string }).error ?? 'Something went wrong.';
}

/** A person's training at a glance: food hygiene, allergens, induction, Fitness to work. */
export function StatusList({ items }: { items: StatusItem[] }) {
  return (
    <>
      {items.map(i => (
        <div key={i.key} className={s.row} style={{ fontSize: 14 }}>
          <span style={{ fontWeight: 700 }}>
            <span className={tone(i.state)}>{mark(i.state)}</span> {i.label}
          </span>
          <span className={tone(i.state)} style={{ textAlign: 'right' }}>
            {i.detail}
          </span>
        </div>
      ))}
    </>
  );
}

const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(new Date());

/** The Team screen: the Kitchen team, each person's training, and forms to add people and records. */
export function TeamScreen({ team, logins, induction }: { team: TeamRow[]; logins: { id: number; name: string }[]; induction: string[] }) {
  const router = useRouter();
  const [adding, setAdding] = useState<{ personId: number; kind: TrainingKind } | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [showOld, setShowOld] = useState(false);
  const shown = team.filter(p => showOld || p.active);

  if (adding) {
    const person = team.find(p => p.id === adding.personId)!;
    return (
      <TrainingForm
        person={person.name}
        personId={person.id}
        kind={adding.kind}
        induction={induction}
        onDone={msg => {
          setAdding(null);
          setFlash(msg);
          router.refresh();
          window.scrollTo({ top: 0 });
        }}
        onCancel={() => setAdding(null)}
      />
    );
  }

  return (
    <>
      {flash && (
        <div className={s.calloutGreen} role="status">
          ✓ {flash}
        </div>
      )}
      {!shown.length && <div className={s.empty}>No one on the Kitchen team yet. Add the first person below.</div>}
      {shown.map(p => (
        <section key={p.id} className={s.panel} style={{ opacity: p.active ? 1 : 0.6 }}>
          <h2 className={s.panelTitle} style={{ fontSize: 18 }}>
            {p.name}{' '}
            <span className={s.subtle} style={{ textTransform: 'none', fontWeight: 600 }}>
              {p.startDate ? `since ${new Date(`${p.startDate}T12:00:00Z`).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}` : ''}
              {p.hasLogin ? ' · has a login' : ''}
              {p.active ? '' : ' · no longer working here'}
            </span>
          </h2>
          <StatusList items={p.status} />
          {p.active && (
            <div className={s.chips} style={{ marginTop: 12 }}>
              {(
                [
                  ['food-hygiene', 'Food hygiene certificate'],
                  ['allergen', 'Allergen training'],
                  ['induction', 'Induction'],
                  ['fit-to-work', 'Fit to work'],
                  ['return-to-work', 'Return after illness'],
                  ['other', 'Other training'],
                ] as [TrainingKind, string][]
              ).map(([kind, label]) => (
                <button key={kind} className={s.chip} style={{ fontSize: 13, padding: '10px 12px' }} onClick={() => setAdding({ personId: p.id, kind })}>
                  + {label}
                </button>
              ))}
            </div>
          )}
          {p.history.length > 0 && (
            <details style={{ marginTop: 10 }}>
              <summary className={s.subtle} style={{ cursor: 'pointer' }}>
                All records ({p.history.length})
              </summary>
              {p.history.map(h => (
                <div key={h.id} className={s.subtle} style={{ padding: '4px 0' }}>
                  {new Date(`${h.date}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}: {h.label}
                </div>
              ))}
            </details>
          )}
          <button
            className={s.smallPillLight}
            style={{ marginTop: 12, fontSize: 11 }}
            onClick={async () => {
              const err = await send({ action: 'set-active', personId: p.id, active: !p.active });
              if (err) setFlash(err);
              else router.refresh();
            }}
          >
            {p.active ? 'No longer working here' : 'Working here again'}
          </button>
        </section>
      ))}
      {team.some(p => !p.active) && (
        <button className={s.smallPillLight} style={{ margin: '0 0 14px' }} onClick={() => setShowOld(v => !v)}>
          {showOld ? 'Hide' : 'Show'} people who have left
        </button>
      )}
      <AddPerson logins={logins} onDone={name => setFlash(`${name} added to the Kitchen team.`)} />
    </>
  );
}

function AddPerson({ logins, onDone }: { logins: { id: number; name: string }[]; onDone: (name: string) => void }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [loginId, setLoginId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <section className={s.panel}>
      <h2 className={s.panelTitle}>Add a team member</h2>
      <div className={s.form}>
        <label className={s.field}>
          Name
          <input className={s.input} value={name} onChange={e => setName(e.target.value)} />
        </label>
        <label className={s.field}>
          Started (optional)
          <input className={s.input} type="date" value={startDate} max={today()} onChange={e => setStartDate(e.target.value)} />
        </label>
        {logins.length > 0 && (
          <label className={s.field}>
            Their staff login (optional)
            <select className={s.input} value={loginId} onChange={e => setLoginId(e.target.value)}>
              <option value="">No login</option>
              {logins.map(l => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </label>
        )}
        {error && <div className={s.calloutWarn}>{error}</div>}
        <button
          className={s.pillDark}
          disabled={busy}
          style={{ alignSelf: 'flex-start' }}
          onClick={async () => {
            setBusy(true);
            const err = await send({ action: 'add-person', name, startDate, loginId: loginId ? Number(loginId) : null });
            setBusy(false);
            if (err) return setError(err);
            onDone(name.trim());
            setName('');
            setStartDate('');
            setLoginId('');
            setError(null);
            router.refresh();
          }}
        >
          {busy ? 'Adding…' : 'Add to the team'}
        </button>
      </div>
    </section>
  );
}

const TITLES: Record<TrainingKind, string> = {
  'food-hygiene': 'Food hygiene certificate',
  allergen: 'Allergen awareness training',
  induction: 'Induction',
  'fit-to-work': 'Fitness to work',
  'return-to-work': 'Return to work after illness',
  other: 'Other training',
};

function TrainingForm({ person, personId, kind, induction, onDone, onCancel }: { person: string; personId: number; kind: TrainingKind; induction: string[]; onDone: (msg: string) => void; onCancel: () => void }) {
  const [date, setDate] = useState(today());
  const [title, setTitle] = useState('');
  const [provider, setProvider] = useState(kind === 'allergen' ? 'Food Standards Agency (online)' : '');
  const [certificateNumber, setCertificateNumber] = useState('');
  const [renewBy, setRenewBy] = useState('');
  const [seenOriginal, setSeenOriginal] = useState(false);
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const [fit, setFit] = useState(true);
  const [symptomFree48h, setSymptomFree48h] = useState(false);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const cert = kind === 'food-hygiene' || kind === 'allergen' || kind === 'other';
  const tick = (label: string, on: boolean, set: (v: boolean) => void) => (
    <button type="button" className={on ? s.chipOn : s.chip} aria-pressed={on} onClick={() => set(!on)} style={{ fontSize: 15, padding: '14px 16px', textAlign: 'left', borderRadius: 14 }}>
      {on ? '✓ ' : '○ '}
      {label}
    </button>
  );

  return (
    <section className={s.panel}>
      <h2 className={s.panelTitle}>{TITLES[kind]}</h2>
      <p className={s.subtle} style={{ marginTop: -6 }}>
        For {person}
      </p>
      <div className={s.form}>
        <label className={s.field}>
          {kind === 'induction' ? 'Date' : kind === 'fit-to-work' || kind === 'return-to-work' ? 'Date cleared' : 'Date passed'}
          <input className={s.input} type="date" value={date} max={today()} onChange={e => setDate(e.target.value)} />
        </label>
        {kind === 'other' && (
          <label className={s.field}>
            Training
            <input className={s.input} value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Level 3 Food Safety" />
          </label>
        )}
        {cert && (
          <>
            <label className={s.field}>
              Course provider
              <input className={s.input} value={provider} onChange={e => setProvider(e.target.value)} placeholder="e.g. High Speed Training" />
            </label>
            <label className={s.field}>
              Certificate number (optional)
              <input className={s.input} value={certificateNumber} onChange={e => setCertificateNumber(e.target.value)} />
            </label>
            <label className={s.field}>
              Renew by {kind === 'other' ? '(optional)' : '(leave blank for 3 years)'}
              <input className={s.input} type="date" value={renewBy} onChange={e => setRenewBy(e.target.value)} />
            </label>
            {kind !== 'other' && tick('I have seen the original certificate', seenOriginal, setSeenOriginal)}
          </>
        )}
        {kind === 'induction' && (
          <>
            <p className={s.subtle} style={{ margin: 0 }}>
              Tick each one you have gone through together. Save part-way if needed and record it again when finished.
            </p>
            {induction.map(i => tick(i, ticked.has(i), v => setTicked(t => (v ? new Set(t).add(i) : new Set([...t].filter(x => x !== i))))))}
          </>
        )}
        {(kind === 'fit-to-work' || kind === 'return-to-work') && (
          <>
            <p className={s.subtle} style={{ margin: 0 }}>
              {kind === 'fit-to-work'
                ? 'Ask whether they have had vomiting, diarrhoea or an infection they could pass on through food. Record only whether they are fit to work.'
                : 'Anyone who has had vomiting or diarrhoea stays away until 48 hours after it stops. Record only the clearance, never symptoms.'}
            </p>
            {kind === 'return-to-work' && tick('48 hours free of vomiting and diarrhoea', symptomFree48h, setSymptomFree48h)}
            {tick('Fit to work with food', fit, setFit)}
          </>
        )}
        <label className={s.field}>
          Note (optional, never symptoms)
          <textarea className={s.input} rows={2} value={note} onChange={e => setNote(e.target.value)} />
        </label>
        {error && <div className={s.calloutWarn}>{error}</div>}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            className={s.pillDark}
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setError(null);
              const err = await send({
                action: 'add-training',
                personId,
                kind,
                date,
                title,
                provider,
                certificateNumber,
                renewBy,
                seenOriginal,
                checklist: induction.map(item => ({ item, done: ticked.has(item) })),
                fit,
                symptomFree48h,
                note,
              });
              setBusy(false);
              if (err) setError(err);
              else onDone(`${TITLES[kind]} recorded for ${person}.`);
            }}
          >
            {busy ? 'Saving…' : 'Save'}
          </button>
          <button className={s.smallPillLight} disabled={busy} onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    </section>
  );
}

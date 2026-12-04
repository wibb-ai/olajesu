'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import type { DueItem, FoodSafetyRules, RecordKind } from '../../lib/foodSafety';
import s from '../shop/shop.module.css';

export type TodayRecord = { id: number; kind: string; summary: string; outcome: string; time: string; by: string; corrected: boolean; unit?: string | null; slot?: string | null; batchId?: number | null };
export type BatchRow = { id: number; label: string; mealName: string; useBy: string; cooked: boolean; cooled: boolean };

/** What a form opens for: a due item, a new record of a kind, or a correction of an earlier one. */
type Open = { kind: RecordKind; unit?: string; slot?: string; batchId?: number; tasks?: string[]; corrects?: TodayRecord };

const ADD: { kind: RecordKind; label: string; master?: boolean }[] = [
  { kind: 'unit-temp', label: 'Fridge or freezer' },
  { kind: 'goods-in', label: 'Supplier delivery' },
  { kind: 'delivery-temp', label: 'Delivery temperature' },
  { kind: 'opening', label: 'Opening checks' },
  { kind: 'closing', label: 'Closing checks' },
  { kind: 'cleaning', label: 'Cleaning' },
  { kind: 'probe', label: 'Probe check' },
  { kind: 'pest', label: 'Pest check' },
  { kind: 'problem', label: 'Report a problem' },
  { kind: 'review', label: '4-weekly review', master: true },
];

const tone = (o: string) => (o === 'problem' ? s.problemText : o === 'warning' ? s.warnText : s.ok);
const mark = (o: string) => (o === 'problem' ? '✕' : o === 'warning' ? '!' : '✓');

/** The Checks screen: what's due today, a form for each kind of record, and today's records. */
export function ChecksScreen({ rules, due, records, isMaster }: { rules: FoodSafetyRules; due: DueItem[]; records: TodayRecord[]; isMaster: boolean }) {
  const [open, setOpen] = useState<Open | null>(null);
  const [flash, setFlash] = useState<{ outcome: string; text: string } | null>(null);
  const shown = due.filter(d => isMaster || !d.masterOnly);

  if (open) {
    return (
      <RecordForm
        open={open}
        rules={rules}
        onDone={result => {
          setOpen(null);
          setFlash(result);
          window.scrollTo({ top: 0 });
        }}
        onCancel={() => setOpen(null)}
      />
    );
  }

  return (
    <>
      {flash && (
        <div className={flash.outcome === 'ok' ? s.calloutGreen : s.calloutWarn} role="status" style={{ fontSize: 15 }}>
          <b>{mark(flash.outcome)} Saved.</b> {flash.text}
        </div>
      )}
      <section className={s.panel}>
        <h2 className={s.panelTitle}>Due today</h2>
        {!shown.length && <p className={s.ok} style={{ fontWeight: 800, fontSize: 17, margin: 0 }}>✓ All done for today.</p>}
        {shown.map(d => (
          <button
            key={d.key}
            className={s.row}
            style={{ width: '100%', background: 'none', border: 'none', borderBottom: '1px solid var(--border)', textAlign: 'left', cursor: 'pointer', fontSize: 16, alignItems: 'center' }}
            onClick={() => setOpen({ kind: d.kind, unit: d.unit, slot: d.slot, batchId: d.batchId, tasks: d.tasks })}
          >
            <span style={{ fontWeight: 700 }}>{d.label}</span>
            <span className={s.smallPill} style={{ whiteSpace: 'nowrap' }}>
              Record
            </span>
          </button>
        ))}
      </section>

      <section className={s.panel}>
        <h2 className={s.panelTitle}>Add a record</h2>
        <div className={s.chips}>
          {ADD.filter(a => isMaster || !a.master).map(a => (
            <button key={a.kind} className={s.chip} style={{ fontSize: 14, padding: '12px 14px' }} onClick={() => setOpen({ kind: a.kind, tasks: a.kind === 'cleaning' ? (shown.find(d => d.kind === 'cleaning')?.tasks ?? rules.cleaningTasks.map(t => t.text)) : undefined })}>
              {a.label}
            </button>
          ))}
        </div>
      </section>

      <section className={s.panel}>
        <h2 className={s.panelTitle}>Recorded today</h2>
        {!records.length && <p className={s.subtle}>Nothing yet.</p>}
        {[...records].reverse().map(r => (
          <div key={r.id} className={s.row} style={{ alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 700, textDecoration: r.corrected ? 'line-through' : undefined }}>
                <span className={tone(r.outcome)}>{mark(r.outcome)}</span> {r.summary}
              </div>
              <div className={s.subtle}>
                {r.time} · {r.by}
                {r.corrected ? ' · corrected' : ''}
              </div>
            </div>
            {!r.corrected && r.kind !== 'review' && (
              <button className={s.smallPillLight} onClick={() => setOpen({ kind: r.kind as RecordKind, unit: r.unit ?? undefined, slot: r.slot ?? undefined, batchId: r.batchId ?? undefined, corrects: r })}>
                Correct
              </button>
            )}
          </div>
        ))}
      </section>
    </>
  );
}

/** A temperature box with a +/− switch: phone number pads often have no minus key. */
function Temp({ label, value, onChange, negative = false }: { label: string; value: string; onChange: (v: string) => void; negative?: boolean }) {
  const flip = () => onChange(value.startsWith('-') ? value.slice(1) : `-${value}`);
  return (
    <label className={s.field}>
      {label}
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" className={s.stepBtn} style={{ width: 52, height: 52, fontSize: 22 }} onClick={flip} aria-label="Switch between above and below zero">
          {value.startsWith('-') ? '−' : '+'}
        </button>
        <input
          className={s.input}
          style={{ fontSize: 26, fontWeight: 800 }}
          inputMode="decimal"
          autoComplete="off"
          placeholder={negative ? '-18' : '0'}
          value={value}
          onChange={e => onChange(e.target.value.replace(/[^0-9.\-]/g, ''))}
          onFocus={() => {
            if (negative && value === '') onChange('-');
          }}
        />
        <span style={{ alignSelf: 'center', fontSize: 20, fontWeight: 800 }}>°C</span>
      </div>
    </label>
  );
}

function RecordForm({ open, rules, onDone, onCancel }: { open: Open; rules: FoodSafetyRules; onDone: (r: { outcome: string; text: string }) => void; onCancel: () => void }) {
  const router = useRouter();
  const units = rules.units.filter(u => u.inUse);
  const { kind } = open;
  const [unit, setUnit] = useState(open.unit ?? units[0]?.name ?? '');
  const [slot, setSlot] = useState(open.slot ?? (kind === 'delivery-temp' ? 'leaving' : new Date().getHours() < 14 ? 'opening' : 'closing'));
  const [reading, setReading] = useState('');
  const [reading2, setReading2] = useState('');
  const [supplier, setSupplier] = useState('');
  const [item, setItem] = useState('');
  const [goodsType, setGoodsType] = useState<'chilled' | 'frozen' | 'ambient'>('chilled');
  const [packagingOk, setPackagingOk] = useState(true);
  const [found, setFound] = useState(false);
  const list = kind === 'opening' ? rules.openingChecks : kind === 'closing' ? rules.closingChecks : kind === 'cleaning' ? (open.tasks ?? []) : [];
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const [note, setNote] = useState('');
  const [action, setAction] = useState('');
  const [needsAction, setNeedsAction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const unitKind = units.find(u => u.name === unit)?.kind;
  const title = open.corrects ? `Correct: ${open.corrects.summary}` : ADD.find(a => a.kind === kind)?.label ?? (kind === 'cooling' ? 'Into the fridge' : kind === 'cooking' ? 'Probe again' : 'Record');

  const submit = async () => {
    setBusy(true);
    setError(null);
    const res = await fetch('/api/kitchen/checks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind,
        unit,
        slot,
        reading,
        reading2,
        supplier,
        item,
        goodsType,
        packagingOk,
        found,
        batchId: open.batchId,
        checklist: list.map(i => ({ item: i, done: ticked.has(i) })),
        note,
        action,
        corrects: open.corrects?.id,
      }),
    }).catch(() => null);
    setBusy(false);
    if (!res) return setError('No connection. Try again; nothing was saved.');
    const data = (await res.json().catch(() => ({}))) as { error?: string; needsAction?: boolean; reason?: string; outcome?: string; summary?: string };
    if (!res.ok) {
      if (data.needsAction) setNeedsAction(data.reason ?? data.error ?? 'Say what was done.');
      else setError(data.error ?? 'Something went wrong.');
      return;
    }
    router.refresh();
    onDone({ outcome: data.outcome ?? 'ok', text: `${data.summary ?? ''}${data.reason ? `. ${data.reason}` : ''}${data.outcome === 'problem' ? ' The Kitchen inbox has been told.' : ''}` });
  };

  const big = { fontSize: 15, padding: '12px 16px' };
  return (
    <section className={s.panel}>
      <h2 className={s.panelTitle}>{title}</h2>
      <div className={s.form}>
        {kind === 'unit-temp' && (
          <>
            <div className={s.chips}>
              {units.map(u => (
                <button key={u.name} type="button" className={u.name === unit ? s.chipOn : s.chip} style={big} onClick={() => setUnit(u.name)}>
                  {u.name}
                </button>
              ))}
            </div>
            <div className={s.chips}>
              {(['opening', 'closing'] as const).map(x => (
                <button key={x} type="button" className={x === slot ? s.chipOn : s.chip} style={big} onClick={() => setSlot(x)}>
                  {x === 'opening' ? 'Opening' : 'Closing'}
                </button>
              ))}
            </div>
            <Temp label="Temperature" value={reading} onChange={setReading} negative={unitKind === 'freezer'} />
          </>
        )}

        {(kind === 'cooking' || kind === 'cooling') && <Temp label={kind === 'cooking' ? 'Core temperature (centre of the pot)' : 'Temperature going into the fridge'} value={reading} onChange={setReading} />}

        {kind === 'delivery-temp' && (
          <>
            <div className={s.chips}>
              {(['leaving', 'last-drop'] as const).map(x => (
                <button key={x} type="button" className={x === slot ? s.chipOn : s.chip} style={big} onClick={() => setSlot(x)}>
                  {x === 'leaving' ? 'Leaving the kitchen' : 'Last drop'}
                </button>
              ))}
            </div>
            <Temp label="Food temperature (probe a spare pack)" value={reading} onChange={setReading} />
          </>
        )}

        {kind === 'goods-in' && (
          <>
            <label className={s.field}>
              Supplier
              <input className={s.input} value={supplier} onChange={e => setSupplier(e.target.value)} placeholder="e.g. Halal butcher" />
            </label>
            <label className={s.field}>
              What came in
              <input className={s.input} value={item} onChange={e => setItem(e.target.value)} placeholder="e.g. 10 kg chicken thighs" />
            </label>
            <div className={s.chips}>
              {(['chilled', 'frozen', 'ambient'] as const).map(x => (
                <button key={x} type="button" className={x === goodsType ? s.chipOn : s.chip} style={big} onClick={() => setGoodsType(x)}>
                  {x === 'chilled' ? 'Chilled' : x === 'frozen' ? 'Frozen' : 'Dry or tinned'}
                </button>
              ))}
            </div>
            {goodsType !== 'ambient' && <Temp label="Temperature" value={reading} onChange={setReading} negative={goodsType === 'frozen'} />}
            <Tick label="Packaging intact and within its dates" on={packagingOk} set={setPackagingOk} />
          </>
        )}

        {list.length > 0 && list.map(i => <Tick key={i} label={i} on={ticked.has(i)} set={v => setTicked(t => (v ? new Set(t).add(i) : new Set([...t].filter(x => x !== i))))} />)}
        {kind === 'cleaning' && !list.length && <p className={s.subtle}>No cleaning tasks are due. Add tasks in the Food safety settings.</p>}

        {kind === 'probe' && (
          <>
            <Temp label="In iced water (should be -1 to 1)" value={reading} onChange={setReading} />
            <Temp label="In boiling water (should be 99 to 101)" value={reading2} onChange={setReading2} />
          </>
        )}

        {kind === 'pest' && (
          <>
            <p className={s.subtle} style={{ margin: 0 }}>
              Look for droppings, gnaw marks, insects, damaged packets and gaps around doors and pipes.
            </p>
            <div className={s.chips}>
              <button type="button" className={!found ? s.chipOn : s.chip} style={big} onClick={() => setFound(false)}>
                No signs
              </button>
              <button type="button" className={found ? s.chipOn : s.chip} style={big} onClick={() => setFound(true)}>
                Signs found
              </button>
            </div>
          </>
        )}

        {(kind === 'problem' || kind === 'review' || open.corrects) && (
          <label className={s.field}>
            {open.corrects ? 'What was wrong with the earlier record?' : kind === 'problem' ? 'What happened?' : 'Notes (optional)'}
            <textarea className={s.input} rows={3} value={note} onChange={e => setNote(e.target.value)} />
          </label>
        )}

        {kind === 'review' && <p className={s.subtle}>Sign off that the last 4 weeks’ records were kept and every Problem was dealt with. Check the records page first.</p>}

        {(needsAction || kind === 'problem') && (
          <div className={s.calloutWarn} style={{ margin: 0 }}>
            {needsAction && kind !== 'problem' && <p style={{ margin: '0 0 8px', fontWeight: 800, fontSize: 15 }}>{needsAction}</p>}
            <label className={s.field}>
              What did you do about it?
              <textarea className={s.input} rows={3} value={action} onChange={e => setAction(e.target.value)} placeholder="e.g. Moved the food to Fridge 2, called the engineer, threw away the chicken" autoFocus={!!needsAction} />
            </label>
          </div>
        )}

        {error && <div className={s.calloutWarn}>{error}</div>}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className={s.pillDark} disabled={busy} onClick={submit} style={{ fontSize: 15, padding: '16px 22px' }}>
            {busy ? 'Saving…' : 'Save'}
          </button>
          <button className={s.smallPillLight} disabled={busy} onClick={onCancel} style={{ fontSize: 13, padding: '14px 16px' }}>
            Cancel
          </button>
        </div>
      </div>
    </section>
  );
}

function Tick({ label, on, set }: { label: string; on: boolean; set: (v: boolean) => void }) {
  return (
    <button type="button" className={on ? s.chipOn : s.chip} aria-pressed={on} onClick={() => set(!on)} style={{ fontSize: 15, padding: '14px 16px', textAlign: 'left', borderRadius: 14 }}>
      {on ? '✓ ' : '○ '}
      {label}
    </button>
  );
}

/** On the Checks screen: start a Batch with its cooking temperature, then record when it goes into the fridge. */
export function BatchPanel({ meals, batches, cookMin }: { meals: { id: number; name: string }[]; batches: BatchRow[]; cookMin: number }) {
  const router = useRouter();
  const [mealId, setMealId] = useState<number | null>(meals[0]?.id ?? null);
  const [reading, setReading] = useState('');
  const [action, setAction] = useState('');
  const [needsAction, setNeedsAction] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const start = async () => {
    setBusy(true);
    setMsg(null);
    const res = await fetch('/api/kitchen/checks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: 'cooking', mealId, reading, action }) }).catch(() => null);
    setBusy(false);
    const data = (await res?.json().catch(() => ({}))) as { error?: string; needsAction?: boolean; reason?: string; summary?: string; outcome?: string } | undefined;
    if (!res || !res.ok) {
      if (data?.needsAction) setNeedsAction(data.reason ?? 'Say what you did.');
      else setMsg({ ok: false, text: data?.error ?? 'No connection. Try again.' });
      return;
    }
    setReading('');
    setAction('');
    setNeedsAction(null);
    setMsg({ ok: data?.outcome === 'ok', text: `${data?.summary ?? 'Saved'}${data?.reason ? `. ${data.reason}` : ''}` });
    router.refresh();
  };

  return (
    <section className={s.panel}>
      <h2 className={s.panelTitle}>Batches</h2>
      {batches.map(b => (
        <div key={b.id} className={s.row} style={{ alignItems: 'center' }}>
          <div>
            <div style={{ fontWeight: 700 }}>{b.label}</div>
            <div className={s.subtle}>Use by {new Date(`${b.useBy}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</div>
          </div>
          <span className={b.cooled ? s.ok : b.cooked ? s.warnText : s.problemText} style={{ fontWeight: 800, fontSize: 13 }}>
            {b.cooled ? '✓ In the fridge' : b.cooked ? 'Cooling: record it on Checks' : 'Not hot enough: probe again on Checks'}
          </span>
        </div>
      ))}
      <div className={s.form} style={{ marginTop: 12 }}>
        <div className={s.label} style={{ margin: 0 }}>
          Start a Batch: probe the centre, at least {cookMin}°C
        </div>
        <div className={s.chips}>
          {meals.map(m => (
            <button key={m.id} type="button" className={m.id === mealId ? s.chipOn : s.chip} style={{ fontSize: 14, padding: '12px 14px' }} onClick={() => setMealId(m.id)}>
              {m.name}
            </button>
          ))}
        </div>
        <Temp label="Core temperature" value={reading} onChange={setReading} />
        {needsAction && (
          <div className={s.calloutWarn} style={{ margin: 0 }}>
            <p style={{ margin: '0 0 8px', fontWeight: 800 }}>{needsAction}</p>
            <label className={s.field}>
              What did you do about it?
              <textarea className={s.input} rows={2} value={action} onChange={e => setAction(e.target.value)} placeholder="e.g. Back on the heat for 10 minutes" autoFocus />
            </label>
          </div>
        )}
        {msg && <div className={msg.ok ? s.calloutGreen : s.calloutWarn}>{msg.text}</div>}
        <button className={s.pillDark} disabled={busy || !mealId} onClick={start} style={{ fontSize: 15, padding: '16px 22px', alignSelf: 'flex-start' }}>
          {busy ? 'Saving…' : 'Start Batch'}
        </button>
      </div>
    </section>
  );
}

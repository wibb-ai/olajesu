/*
 * Food safety records (CONTEXT.md): the kitchen's diary for inspectors. Pure, so the kitchen
 * screens, the API and the daily job all judge a reading the same way.
 */

export const RECORD_KINDS = [
  { label: 'Fridge or freezer temperature', value: 'unit-temp' },
  { label: 'Cooking temperature', value: 'cooking' },
  { label: 'Cooling', value: 'cooling' },
  { label: 'Delivery temperature', value: 'delivery-temp' },
  { label: 'Supplier delivery', value: 'goods-in' },
  { label: 'Opening checks', value: 'opening' },
  { label: 'Closing checks', value: 'closing' },
  { label: 'Cleaning', value: 'cleaning' },
  { label: 'Probe thermometer check', value: 'probe' },
  { label: 'Pest check', value: 'pest' },
  { label: 'Problem', value: 'problem' },
  { label: '4-weekly review', value: 'review' },
] as const;

export type RecordKind = (typeof RECORD_KINDS)[number]['value'];
export const kindLabel = (k: string) => RECORD_KINDS.find(r => r.value === k)?.label ?? k;

export type Outcome = 'ok' | 'warning' | 'problem';

export type Limits = {
  fridgeTarget: number;
  fridgeMax: number;
  freezerTarget: number;
  freezerMax: number;
  cookMin: number;
  coolMinutes: number;
  coolMax: number;
  deliveryMax: number;
  hotMin: number;
  chilledInMax: number;
  frozenInMax: number;
};

export const DEFAULT_LIMITS: Limits = {
  fridgeTarget: 5,
  fridgeMax: 8,
  freezerTarget: -18,
  freezerMax: -15,
  cookMin: 75,
  coolMinutes: 90,
  coolMax: 8,
  deliveryMax: 8,
  hotMin: 63,
  chilledInMax: 8,
  frozenInMax: -15,
};

export type Unit = { name: string; kind: 'fridge' | 'freezer'; inUse: boolean };
export type CleaningTask = { text: string; every: 'daily' | 'weekly' | 'monthly' };

export type FoodSafetyRules = {
  kitchenDays: string[];
  units: Unit[];
  limits: Limits;
  openingChecks: string[];
  closingChecks: string[];
  cleaningTasks: CleaningTask[];
};

export const DEFAULT_OPENING = [
  'Fridges and freezers working',
  'Hand-wash sink has soap, hot water and paper towels',
  'Work surfaces and equipment clean',
  'Probe thermometer clean and working',
  'Staff fit for work, in clean clothes, hair tied back',
  'No food past its use-by date',
];
export const DEFAULT_CLOSING = [
  'Food covered, labelled and in the fridge',
  'Out-of-date food thrown away',
  'Surfaces and equipment cleaned and sanitised',
  'Floors swept and mopped',
  'Bins emptied',
  'Dirty cloths taken for washing',
];
export const DEFAULT_CLEANING: CleaningTask[] = [
  { text: 'Clean inside the fridges', every: 'weekly' },
  { text: 'Clean the oven and hob', every: 'weekly' },
  { text: 'Clean the delivery cool boxes', every: 'weekly' },
  { text: 'Defrost and clean the freezers', every: 'monthly' },
  { text: 'Clean the extractor hood and filters', every: 'monthly' },
];

export const DEFAULT_RULES: FoodSafetyRules = {
  kitchenDays: ['5', '6'],
  units: [
    { name: 'Fridge 1', kind: 'fridge', inUse: true },
    { name: 'Freezer 1', kind: 'freezer', inUse: true },
  ],
  limits: DEFAULT_LIMITS,
  openingChecks: DEFAULT_OPENING,
  closingChecks: DEFAULT_CLOSING,
  cleaningTasks: DEFAULT_CLEANING,
};

/** What a staff member enters on the Checks screen. */
export type RecordInput = {
  kind: RecordKind;
  unit?: string;
  /** `hot-…` are the delivery checks on food delivered hot; `served-hot` is a Batch with none left to cool. */
  slot?: 'opening' | 'closing' | 'leaving' | 'last-drop' | 'hot-leaving' | 'hot-last-drop' | 'served-hot';
  reading?: number | null;
  reading2?: number | null;
  minutes?: number | null;
  mealName?: string;
  supplier?: string;
  item?: string;
  goodsType?: 'chilled' | 'frozen' | 'ambient';
  packagingOk?: boolean;
  checklist?: { item: string; done: boolean }[];
  found?: boolean;
  note?: string;
  action?: string;
};

export const isHotSlot = (slot: string | null | undefined) => !!slot?.startsWith('hot-');

/** Whether a day's deliveries include chilled Meals, hot ones, or both. */
export type Delivering = { chilled: boolean; hot: boolean };

export type Judgement = { outcome: Outcome; summary: string; reason?: string };

const deg = (n: number | null | undefined) => `${n}°C`;
const isNum = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);

/**
 * Judge a record against the limits: ok, warning (worth a look) or problem (outside the safe
 * limit; needs what was done about it). Returns a one-line summary for the diary, or a reason
 * the input isn't complete.
 */
export function judge(input: RecordInput, rules: FoodSafetyRules): Judgement | { error: string } {
  const L = rules.limits;
  const r = input.reading;
  switch (input.kind) {
    case 'unit-temp': {
      const unit = rules.units.find(u => u.name === input.unit);
      if (!unit) return { error: 'Choose the fridge or freezer.' };
      if (!isNum(r)) return { error: 'Enter the temperature.' };
      const slot = input.slot === 'closing' ? 'closing' : 'opening';
      const summary = `${unit.name} (${slot}): ${deg(r)}`;
      if (unit.kind === 'fridge') {
        if (r <= L.fridgeTarget) return { outcome: 'ok', summary };
        if (r <= L.fridgeMax) return { outcome: 'warning', summary, reason: `Above ${deg(L.fridgeTarget)}. Check the door seal and don’t overfill it.` };
        return { outcome: 'problem', summary, reason: `Above ${deg(L.fridgeMax)}: food in it may not be safe.` };
      }
      if (r <= L.freezerTarget) return { outcome: 'ok', summary };
      if (r <= L.freezerMax) return { outcome: 'warning', summary, reason: `Warmer than ${deg(L.freezerTarget)}. Check it again soon.` };
      return { outcome: 'problem', summary, reason: `Warmer than ${deg(L.freezerMax)}: food may be thawing.` };
    }
    case 'cooking': {
      if (!input.mealName) return { error: 'Choose the Meal.' };
      if (!isNum(r)) return { error: 'Enter the core temperature.' };
      const summary = `${input.mealName} cooked: ${deg(r)} in the centre`;
      return r >= L.cookMin ? { outcome: 'ok', summary } : { outcome: 'problem', summary, reason: `Below ${deg(L.cookMin)}. Keep cooking and probe it again.` };
    }
    case 'cooling': {
      if (input.slot === 'served-hot') return { outcome: 'ok', summary: `${input.mealName ?? 'Batch'}: all delivered hot, none left to cool` };
      if (!isNum(r)) return { error: 'Enter the temperature going into the fridge.' };
      if (!isNum(input.minutes)) return { error: 'The cooling time is missing.' };
      const summary = `${input.mealName ?? 'Batch'} into the fridge after ${input.minutes} min: ${deg(r)}`;
      if (input.minutes > L.coolMinutes) return { outcome: 'problem', summary, reason: `Took longer than ${L.coolMinutes} minutes to get into the fridge.` };
      if (r > L.coolMax) return { outcome: 'warning', summary, reason: `Still above ${deg(L.coolMax)}. Spread it into shallow trays.` };
      return { outcome: 'ok', summary };
    }
    case 'delivery-temp': {
      if (!isNum(r)) return { error: 'Enter the food temperature.' };
      if (isHotSlot(input.slot)) {
        const hot = `Hot delivery food ${input.slot === 'hot-last-drop' ? 'at the last drop' : 'leaving the kitchen'}: ${deg(r)}`;
        return r >= L.hotMin ? { outcome: 'ok', summary: hot } : { outcome: 'problem', summary: hot, reason: `Below ${deg(L.hotMin)}: reheat it to at least ${deg(L.cookMin)}, or don’t serve it.` };
      }
      const summary = `Delivery food ${input.slot === 'last-drop' ? 'at the last drop' : 'leaving the kitchen'}: ${deg(r)}`;
      return r <= L.deliveryMax ? { outcome: 'ok', summary } : { outcome: 'problem', summary, reason: `Above ${deg(L.deliveryMax)}.` };
    }
    case 'goods-in': {
      if (!input.supplier?.trim() || !input.item?.trim()) return { error: 'Enter the supplier and what came in.' };
      const type = input.goodsType ?? 'chilled';
      const summary = `${input.supplier.trim()}: ${input.item.trim()} (${type}${type === 'ambient' ? '' : `, ${deg(r)}`})${input.packagingOk === false ? ', packaging or dates not right' : ''}`;
      if (type !== 'ambient' && !isNum(r)) return { error: 'Enter the temperature.' };
      if (type === 'chilled' && (r as number) > L.chilledInMax) return { outcome: 'problem', summary, reason: `Chilled food above ${deg(L.chilledInMax)}: reject it.` };
      if (type === 'frozen' && (r as number) > L.frozenInMax) return { outcome: 'problem', summary, reason: `Frozen food warmer than ${deg(L.frozenInMax)}: reject it.` };
      if (input.packagingOk === false) return { outcome: 'problem', summary, reason: 'Damaged packaging or out of date: reject it.' };
      return { outcome: 'ok', summary };
    }
    case 'opening':
    case 'closing':
    case 'cleaning': {
      const list = (input.checklist ?? []).filter(c => c.item?.trim());
      if (!list.length) return { error: 'Nothing to tick.' };
      const missed = list.filter(c => !c.done);
      const what = input.kind === 'cleaning' ? 'Cleaning' : input.kind === 'opening' ? 'Opening checks' : 'Closing checks';
      const summary = `${what}: ${list.length - missed.length} of ${list.length} done${missed.length ? ` (not done: ${missed.map(m => m.item).join('; ')})` : ''}`;
      return missed.length ? { outcome: 'problem', summary, reason: 'Some checks weren’t done. Say why, and what you did.' } : { outcome: 'ok', summary };
    }
    case 'probe': {
      if (!isNum(r) || !isNum(input.reading2)) return { error: 'Enter both readings.' };
      const summary = `Probe in iced water ${deg(r)}, in boiling water ${deg(input.reading2)}`;
      const good = r >= -1 && r <= 1 && input.reading2 >= 99 && input.reading2 <= 101;
      return good ? { outcome: 'ok', summary } : { outcome: 'problem', summary, reason: 'Outside -1 to 1°C or 99 to 101°C: replace or recalibrate the probe.' };
    }
    case 'pest': {
      const summary = input.found ? 'Pest check: signs found' : 'Pest check: no signs of pests';
      return input.found ? { outcome: 'problem', summary, reason: 'Signs of pests: call pest control and stop using anything affected.' } : { outcome: 'ok', summary };
    }
    case 'problem': {
      if (!input.note?.trim()) return { error: 'Describe the problem.' };
      return { outcome: 'problem', summary: `Problem: ${input.note.trim()}`, reason: 'Say what was done about it.' };
    }
    case 'review': {
      return { outcome: 'ok', summary: `4-weekly review signed off${input.note?.trim() ? `: ${input.note.trim()}` : ''}` };
    }
  }
}

/** A saved record, as the due list needs it. */
export type SavedRecord = {
  id: number;
  kind: string;
  day: string;
  unit?: string | null;
  slot?: string | null;
  checklist?: { item?: string | null; done?: boolean | null }[] | null;
  batch?: number | null;
};

export type DueItem = { key: string; label: string; kind: RecordKind; unit?: string; slot?: string; batchId?: number; tasks?: string[]; masterOnly?: boolean; servedHot?: boolean };

const WEEKDAY = (day: string) => String(new Date(`${day}T12:00:00Z`).getUTCDay());
export const isKitchenDay = (rules: FoodSafetyRules, day: string) => rules.kitchenDays.includes(WEEKDAY(day));
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 864e5);

/**
 * What's still due on a day. `today` is the records of that day; `recent` covers the last 31
 * days (for weekly and monthly checks); `batches` are the Batches cooked that day; `delivering`
 * says what goes out that day. A Batch may be used up by hot deliveries, so then cooling can be skipped.
 */
export function dueFor(
  day: string,
  rules: FoodSafetyRules,
  today: SavedRecord[],
  recent: SavedRecord[],
  batches: { id: number; mealName: string; cooked: boolean; cooled: boolean }[],
  delivering: Delivering,
): DueItem[] {
  const due: DueItem[] = [];
  const has = (kind: string, f: (r: SavedRecord) => boolean = () => true) => today.some(r => r.kind === kind && f(r));
  const kitchenDay = isKitchenDay(rules, day);

  if (kitchenDay) {
    if (!has('opening')) due.push({ key: 'opening', label: 'Opening checks', kind: 'opening' });
    for (const u of rules.units.filter(x => x.inUse)) {
      for (const slot of ['opening', 'closing'] as const) {
        if (!has('unit-temp', r => r.unit === u.name && r.slot === slot)) due.push({ key: `unit-${u.name}-${slot}`, label: `${u.name}: ${slot} temperature`, kind: 'unit-temp', unit: u.name, slot });
      }
    }
  }
  for (const b of batches) {
    if (!b.cooked) due.push({ key: `cook-${b.id}`, label: `${b.mealName}: probe again (not hot enough yet)`, kind: 'cooking', batchId: b.id });
    else if (!b.cooled) due.push({ key: `cool-${b.id}`, label: `${b.mealName}: into the fridge`, kind: 'cooling', batchId: b.id, servedHot: delivering.hot });
  }
  if (delivering.hot) {
    for (const slot of ['hot-leaving', 'hot-last-drop'] as const) {
      if (!has('delivery-temp', r => r.slot === slot))
        due.push({ key: `delivery-${slot}`, label: slot === 'hot-leaving' ? 'Hot delivery food temperature as it leaves' : 'Hot delivery food temperature at the last drop', kind: 'delivery-temp', slot });
    }
  }
  if (delivering.chilled) {
    for (const slot of ['leaving', 'last-drop'] as const) {
      if (!has('delivery-temp', r => r.slot === slot)) due.push({ key: `delivery-${slot}`, label: slot === 'leaving' ? 'Chilled delivery food temperature as it leaves' : 'Chilled delivery food temperature at the last drop', kind: 'delivery-temp', slot });
    }
  }
  if (kitchenDay) {
    // Cleaning tasks: daily ones each Kitchen day, weekly and monthly ones when not done in 7 or 31 days.
    const doneOn = (text: string) =>
      [...today, ...recent]
        .filter(r => r.kind === 'cleaning' && r.checklist?.some(c => c.item === text && c.done))
        .map(r => r.day)
        .sort()
        .pop();
    const cleaningDue = rules.cleaningTasks.filter(t => {
      const last = doneOn(t.text);
      if (!last) return true;
      if (t.every === 'daily') return last !== day;
      return daysBetween(last, day) >= (t.every === 'weekly' ? 7 : 31);
    });
    if (cleaningDue.length) due.push({ key: 'cleaning', label: `Cleaning: ${cleaningDue.map(t => t.text).join('; ')}`, kind: 'cleaning', tasks: cleaningDue.map(t => t.text) });

    const lastOf = (kind: string) => [...today, ...recent].filter(r => r.kind === kind).map(r => r.day).sort().pop();
    const pest = lastOf('pest');
    if (!pest || daysBetween(pest, day) >= 7) due.push({ key: 'pest', label: 'Weekly pest check', kind: 'pest' });
    const probe = lastOf('probe');
    if (!probe || daysBetween(probe, day) >= 30) due.push({ key: 'probe', label: 'Monthly probe thermometer check', kind: 'probe' });
    const review = lastOf('review');
    if (!review || daysBetween(review, day) >= 28) due.push({ key: 'review', label: '4-weekly review (Master admin)', kind: 'review', masterOnly: true });
    if (!has('closing')) due.push({ key: 'closing', label: 'Closing checks', kind: 'closing' });
  }
  return due;
}

/** The cleaning tasks to tick today: daily ones, plus weekly and monthly ones that are due. */
export function cleaningToTick(due: DueItem[], rules: FoodSafetyRules) {
  const item = due.find(d => d.kind === 'cleaning');
  if (!item) return rules.cleaningTasks.filter(t => t.every === 'daily').map(t => t.text);
  return item.tasks ?? [];
}

/** Use-by date: cook day plus the Meal's Shelf life. */
export const lastUseDay = (day: string, shelfLifeDays: number) => {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + shelfLifeDays);
  return d.toISOString().slice(0, 10);
};

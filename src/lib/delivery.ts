/**
 * The delivery rules and the dates worked out from them. Pure functions, safe in the browser:
 * the rules themselves are the Master admin's "Delivery and collection" settings, loaded on
 * the server by `getDeliveryRules` (deliverySettings.ts) and passed in.
 *
 * All dates are UK calendar dates (YYYY-MM-DD) and every Cut-off is a UK wall-clock time,
 * since the server runs in UTC.
 */

/**
 * A delivery day and its Cut-off. `cutoffDaysBefore` 0 is same-day delivery; `cutoffHour` 24 is
 * midnight at the end of that day. `window` is that day's delivery times, and `hotFrom` and
 * `hotTo` its Hot delivery hours, if not the usual ones.
 */
export type DayRule = { day: number; cutoffDaysBefore: number; cutoffHour: number; window?: string; hotFrom?: number | null; hotTo?: number | null };
/** Hot delivery (CONTEXT.md): the Customer chooses an hour between `from` and `to` (24-hour clock). */
export type HotRule = { enabled: boolean; from: number; to: number };
export type Area = { name: string; fee: number; freeOver: number | null; postcodes: string[] };
export type DeliveryRules = {
  draft: boolean;
  days: DayRule[];
  closed: string[];
  dailyMealLimit: number | null;
  areas: Area[];
  deliveryWindow: string;
  failedDelivery: string;
  collection: { enabled: boolean; address: string; times: string };
  hot: HotRule;
};
export type Fulfilment = 'delivery' | 'collection';

/** Used until the settings are saved for the first time: Saturday delivery, Cut-off Thursday 8pm. */
export const DEFAULT_DAY: DayRule = { day: 6, cutoffDaysBefore: 2, cutoffHour: 20, window: '' };
export const DEFAULT_RULES: DeliveryRules = {
  draft: true,
  days: [DEFAULT_DAY],
  closed: [],
  dailyMealLimit: null,
  areas: [],
  deliveryWindow: '',
  failedDelivery: '',
  collection: { enabled: false, address: '', times: '' },
  hot: { enabled: false, from: 12, to: 21 },
};

const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function londonParts(now: Date) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', weekday: 'short', hourCycle: 'h23' })
      .formatToParts(now)
      .map(x => [x.type, x.value]),
  );
  return { iso: `${p.year}-${p.month}-${p.day}`, dow: WEEKDAY.indexOf(p.weekday), hour: Number(p.hour) };
}

/** Today's date in the UK. */
export const londonDate = (now = new Date()) => londonParts(now).iso;

export function addDays(iso: string, n: number) {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

export const weekdayOf = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00Z`).getUTCDay();

/** A UK wall-clock time (London, with summer time) as a real instant. */
export function londonTime(year: number, month: number, day: number, hour: number) {
  // Start from that time read as UTC, then correct by London's offset at that moment.
  const guess = new Date(Date.UTC(year, month - 1, day, hour));
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hourCycle: 'h23', hour: '2-digit', day: '2-digit' }).formatToParts(guess).map(p => [p.type, p.value]),
  );
  const shown = Date.UTC(year, month - 1, Number(parts.day), Number(parts.hour));
  return new Date(guess.getTime() - (shown - guess.getTime()));
}

const ruleFor = (rules: Pick<DeliveryRules, 'days'>, iso: string) => rules.days.find(r => r.day === weekdayOf(iso));

/**
 * The Cut-off for a delivery date: after it, cooking has started, so it can't be ordered for or
 * cancelled. A date that is no longer a delivery day keeps the default rule.
 */
export function cutoffFor(rules: DeliveryRules, deliveryDate: string) {
  const rule = ruleFor(rules, deliveryDate) ?? DEFAULT_DAY;
  // Midnight is the start of the next day, so the date rolls over rather than the hour.
  const midnight = rule.cutoffHour >= 24;
  const [y, m, d] = addDays(deliveryDate, -rule.cutoffDaysBefore + (midnight ? 1 : 0)).split('-').map(Number);
  return londonTime(y, m, d, midnight ? 0 : rule.cutoffHour);
}

/** Delivery times read mid-sentence: "We deliver 12pm to 8pm", never "We deliver Between...". */
const midSentence = (s: string) => s.trim().replace(/^(Between|From)\b/, w => w.toLowerCase());

/** The delivery times for a date: its own day's, else the usual ones. */
export function windowFor(rules: Pick<DeliveryRules, 'days' | 'deliveryWindow'>, deliveryDate: string) {
  return midSentence(ruleFor(rules, deliveryDate)?.window || rules.deliveryWindow || '');
}

/** A delivery date still open for Orders, with its Cut-off. */
export type OpenDate = { date: string; cutoff: string; window: string; hotHours: number[] };

/**
 * The hours a hot delivery can be booked for on a date, each by its start: 18 is 6pm to 7pm. On a
 * same-day date none starts before the kitchen has had an hour after the Cut-off to cook.
 */
export function hotHours(rules: Pick<DeliveryRules, 'days' | 'hot'>, deliveryDate: string) {
  const rule = ruleFor(rules, deliveryDate);
  if (!rules.hot.enabled || !rule) return [];
  const from = Math.max(rule.hotFrom ?? rules.hot.from, rule.cutoffDaysBefore === 0 ? rule.cutoffHour + 1 : 0);
  const to = rule.hotTo ?? rules.hot.to;
  return Array.from({ length: Math.max(0, to - from) }, (_, i) => from + i);
}

const clock = (h: number) => (h >= 24 ? 'midnight' : `${h % 12 || 12}${h < 12 ? 'am' : 'pm'}`);
/** "6pm to 7pm" */
export const hourLabelFor = (start: number) => `${clock(start)} to ${clock(start + 1)}`;
/** "hot, 6pm to 7pm", or '' for an Order with no hot Meals. */
export const hotLabel = (hotHour: number | null | undefined) => (hotHour === null || hotHour === undefined ? '' : `hot, ${hourLabelFor(hotHour)}`);

/** Hot delivery hours for the shop: "12pm to 9pm (Saturday and Sunday 2pm to 8pm)". */
export function hotHoursText(rules: Pick<DeliveryRules, 'days' | 'hot'>) {
  const usual = `${clock(rules.hot.from)} to ${clock(rules.hot.to)}`;
  return windowsText({
    deliveryWindow: usual,
    days: rules.days.map(d => ({ ...d, window: `${clock(d.hotFrom ?? rules.hot.from)} to ${clock(d.hotTo ?? rules.hot.to)}` })),
  });
}

/** The next delivery dates whose Cut-off hasn't passed, skipping closed dates, soonest first. */
export function openDates(rules: DeliveryRules, now = new Date(), count = 4): OpenDate[] {
  const today = londonDate(now);
  const closed = new Set(rules.closed);
  const out: OpenDate[] = [];
  for (let i = 0; i <= 42 && out.length < count; i++) {
    const date = addDays(today, i);
    if (!ruleFor(rules, date) || closed.has(date)) continue;
    const cutoff = cutoffFor(rules, date);
    if (cutoff > now) out.push({ date, cutoff: cutoff.toISOString(), window: windowFor(rules, date), hotHours: hotHours(rules, date) });
  }
  return out;
}

/** Delivery dates whose Cut-off fell after `from` and by `to`: their kitchen lists are due. */
export function cutoffsBetween(rules: DeliveryRules, from: Date, to: Date) {
  const today = londonDate(to);
  const closed = new Set(rules.closed);
  const out: string[] = [];
  for (let i = -7; i <= 8; i++) {
    const date = addDays(today, i);
    if (!ruleFor(rules, date) || closed.has(date)) continue;
    const cutoff = cutoffFor(rules, date);
    if (cutoff > from && cutoff <= to) out.push(date);
  }
  return out;
}

/** "SW1A 1AA" style, or null if it isn't a UK postcode. */
export function normalisePostcode(input: string) {
  const compact = input.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!/^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/.test(compact)) return null;
  return `${compact.slice(0, -3)} ${compact.slice(-3)}`;
}

/** The delivery area a postcode is in, if any. "M14" matches only M14; "M" matches every M postcode. */
export function areaFor(rules: Pick<DeliveryRules, 'areas'>, postcode: string): Area | null {
  const pc = normalisePostcode(postcode);
  if (!pc) return null;
  const outward = pc.split(' ')[0];
  return (
    rules.areas.find(a =>
      a.postcodes.some(entry => (/^[A-Z]+$/.test(entry) ? outward.startsWith(entry) && /^\d/.test(outward.slice(entry.length)) : outward === entry)),
    ) ?? null
  );
}

/** The delivery fee in pounds for an area and an Order's Meals total. */
export const deliveryFee = (area: Area, subtotal: number) => (area.freeOver !== null && subtotal >= area.freeOver ? 0 : area.fee);

const fmt = (d: Date, opts: Intl.DateTimeFormatOptions) => d.toLocaleString('en-GB', { timeZone: 'Europe/London', ...opts });
const hourLabel = (d: Date) => {
  const h = Number(fmt(d, { hour: '2-digit', hourCycle: 'h23' }));
  return h === 0 ? 'midnight' : h === 12 ? '12 noon' : h < 12 ? `${h}am` : `${h - 12}pm`;
};

/** A midnight Cut-off is named by the day it ends ("Monday, midnight"), not the day it starts. */
const dayOf = (d: Date) => (hourLabel(d) === 'midnight' ? new Date(d.getTime() - 60_000) : d);

/** "Thursday 3 December, 8pm" or "Monday 7 December, midnight" */
export const cutoffLabel = (cutoff: Date | string) => {
  const d = new Date(cutoff);
  return `${fmt(dayOf(d), { weekday: 'long', day: 'numeric', month: 'long' })}, ${hourLabel(d)}`;
};
/** "Thu 8pm" or "Mon midnight" */
export const shortCutoffLabel = (cutoff: Date | string) => {
  const d = new Date(cutoff);
  return `${fmt(dayOf(d), { weekday: 'short' })} ${hourLabel(d)}`;
};

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const ruleHour = (h: number) => (h >= 24 ? 'midnight' : h === 12 ? '12 noon' : h < 12 ? `${h}am` : `${h - 12}pm`);

/** "Tuesday to Sunday", or "Tuesday, Thursday and Saturday", weeks starting on Monday. */
export function daysLabel(days: number[]) {
  const sorted = [...new Set(days)].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
  if (!sorted.length) return '';
  const run = sorted.every((d, i) => i === 0 || (sorted[i - 1] + 1) % 7 === d);
  if (run && sorted.length > 2) return `${DAY_NAMES[sorted[0]]} to ${DAY_NAMES[sorted[sorted.length - 1]]}`;
  const names = sorted.map(d => DAY_NAMES[d]);
  return names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

const groupBy = <T,>(items: T[], key: (t: T) => string) => {
  const out = new Map<string, T[]>();
  for (const i of items) out.set(key(i), [...(out.get(key(i)) ?? []), i]);
  return out;
};

/**
 * The delivery schedule in a sentence or two, for the shop:
 * "Order by midnight and we deliver 2 days later. On Saturday and Sunday, order by 12 noon for same-day delivery."
 */
export function scheduleText(days: DayRule[]) {
  const parts: string[] = [];
  const ahead = days.filter(d => d.cutoffDaysBefore > 0);
  for (const [, group] of groupBy(ahead, d => `${d.cutoffDaysBefore}-${d.cutoffHour}`)) {
    const { cutoffDaysBefore: n, cutoffHour: h } = group[0];
    const later = n === 1 ? 'the next day' : `${n} days later`;
    const on = group.length === ahead.length ? '' : ` for ${daysLabel(group.map(d => d.day))}`;
    parts.push(`Order by ${ruleHour(h)}${on} and we deliver ${later}.`);
  }
  for (const [, group] of groupBy(days.filter(d => d.cutoffDaysBefore === 0), d => String(d.cutoffHour))) {
    parts.push(`${daysLabel(group.map(d => d.day))}: order by ${ruleHour(group[0].cutoffHour)} for same-day delivery.`);
  }
  return parts.join(' ');
}

export type Arrival = { order: string; arrives: string | null; sameDay: boolean };

/**
 * For each day of the week, Monday first, the earliest day an order arrives.
 * Days with same-day delivery are marked sameDay (order before their Cut-off).
 * Other days assume an evening order: in time for a day k ahead if its Cut-off is still to come.
 */
export function arrivals(days: DayRule[]): Arrival[] {
  return [1, 2, 3, 4, 5, 6, 0].map(order => {
    const own = days.find(r => r.day === order);
    if (own?.cutoffDaysBefore === 0) return { order: WEEKDAY[order], arrives: WEEKDAY[order], sameDay: true };
    for (let k = 1; k < 8; k++) {
      const rule = days.find(r => r.day === (order + k) % 7);
      const left = rule ? k - rule.cutoffDaysBefore : -1;
      if (rule && (left > 0 || (left === 0 && rule.cutoffHour > 18)))
        return { order: WEEKDAY[order], arrives: WEEKDAY[(order + k) % 7], sameDay: false };
    }
    return { order: WEEKDAY[order], arrives: null, sameDay: false };
  });
}

/** Delivery times for the shop: "12pm to 8pm (Saturday and Sunday 4pm to 8pm)". */
export function windowsText(rules: Pick<DeliveryRules, 'days' | 'deliveryWindow'>) {
  const usual = midSentence(rules.deliveryWindow);
  const own = rules.days.filter(d => d.window?.trim() && midSentence(d.window) !== usual);
  const extra = [...groupBy(own, d => midSentence(d.window ?? ''))].map(([w, g]) => `${daysLabel(g.map(d => d.day))} ${w}`);
  if (!usual) return extra.join('; ');
  return extra.length ? `${usual} (${extra.join('; ')})` : usual;
}
/** "Saturday 5 December" */
export const dateLabel = (iso: string) => fmt(new Date(`${iso.slice(0, 10)}T12:00:00Z`), { weekday: 'long', day: 'numeric', month: 'long' });
/** "Sat 5 Dec" */
export const shortDateLabel = (iso: string) => fmt(new Date(`${iso.slice(0, 10)}T12:00:00Z`), { weekday: 'short', day: 'numeric', month: 'short' });

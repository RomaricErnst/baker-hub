// The Bake Line (round 43, owner: "Vertical line + Dough route's big durations"). One drawing of the bake, seen
// at several zooms: the Recipe's Your plan (vertical, beside the rows), the "Before your recipe" options
// (a 24 px horizontal line on a shared time scale), the bake-day bar (a horizontal line with Now) and home.
//
// This file is the geometry only, pure and display-only: it reads the arrays the plan's rows, the guide and the
// calendar already read (the rows' events, `schedule.availabilityActions`, the busy times, the starter's ready
// band) and never changes a plan. Owner guardrails: no rise curve, no vertical axis, no dragging; every duration
// is written in words; a busy band never carries a step count (a step in busy time is shown on its own dot);
// the starter is a plain "ready" band, never a curve; no "Work" label.
import { busyHit } from './scheduleAvailability';
import { busyShadeLabel, busyKind, hoursRange } from './busyWords';
import { formatCountdown, formatDuration, formatSpell } from './duration';
import { formatClock, enDateTag } from './units';
import { readyHours, readyLabel } from './peakTime';

const HOUR = 3600000;
const QUARTER = 900000;
const quarter = (ms: number) => Math.round(ms / QUARTER) * QUARTER;

export type LineSpellKind = 'room' | 'fridge' | 'out' | 'oven';
export type LineDot = 'step' | 'quick' | 'preheat' | 'bake' | 'starter';

export interface LineStepIn { key: string; at: Date; label: string; end?: Date; busy?: boolean }
export interface LineBlock { from: Date; to: Date; label?: string }
export interface LineAction { id: string; at: Date; end?: Date }

export interface BakeLineInput {
  locale: string;
  /** The plan's first action (the rows' own first row), its key, label and busy tag as the rows have them. */
  start: Date; startKey?: string | null; startLabel?: string; startBusy?: boolean;
  /** The first action is a starter step (a take-out or a feed): its dot sits on the starter lane. */
  startStarter?: boolean;
  /** The rows' steps after the first one: the calendar's events (planCalendarEvents), each with the rows' busy tag. */
  steps: LineStepIn[];
  bakeAt: Date; bakeEnd?: Date | null; bakeLabel?: string;
  /** Where the dough is: the scheduler's hands-on actions (schedule.availabilityActions). */
  actions: LineAction[];
  blocks?: LineBlock[];
  /** Make Poolish / Make Biga, when the plan has one: its start and its name ("Poolish", "Biga"). */
  preferment?: { at: Date; name: string } | null;
  /** The starter's ready window (the solver's green band, `readyBand`), for a levain plan with a pre-mix feed. */
  starterBand?: { from: number; to: number } | null;
  /** Keys whose time the baker edits from the plan: such a row never shares its line (as the rows). */
  editable?: string[];
}

export interface LineRow {
  key: string; keys: string[]; at: Date; labels: string[];
  bake: boolean; own: boolean;
  /** The rows' own busy tag (rule E1, `busyHit`): drawn as a gold ring on the dot, never as a count on the band. */
  busy: boolean;
  /** The row's moment sits strictly inside a busy time (shading only). */
  inBusy: boolean;
  dot: LineDot;
  /** Where the dough is at this row (the spell starting here, else the one it sits in). */
  spell: LineSpellKind | null;
  starterLane: 'line' | 'ready' | null;
  /** "Starter ready 6–9am" under Start Dough, kept clear of the night shading (round 43, sourdough tester). */
  starterReady?: string;
  day: string;
}

export interface LineSpell { kind: LineSpellKind; from: number; to: number; label: string; words: string; preferment?: boolean }
/** Round 48 (8): sleep and work are hatched differently on every line; other busy times as work. */
export type LineBusyKind = 'sleep' | 'work';
export const lineBusyKind = (label: string | undefined): LineBusyKind => (label ?? '').endsWith(' night') ? 'sleep' : 'work';
export interface LineBusy { from: number; to: number; label: string; note?: string; kind?: LineBusyKind }

export interface LinePart {
  from: number; to: number; height: number; broken: boolean;
  spell: LineSpellKind | null;
  busy: LineBusy | null;
  /** The busy time's name and note, once per busy time (its first part); later parts are hatched only. */
  busyLabel?: string; busyNote?: string;
  /** The spell's length in words, once per spell, in the first part of its first gap: "Fridge · 18 h 45". */
  spellLabel?: string;
  /** Fractions of the part (0 top, 1 bottom). */
  starter: { from: number; to: number; kind: 'line' | 'ready' }[];
  folds: number[];
  /** Round 50 (7): the busy times inside a merged long wait, as fractions of the part, each hatched by its kind. */
  shades?: { from: number; to: number; kind: LineBusy['kind'] }[];
}
export interface LineGap { from: number; to: number; parts: LinePart[] }

export interface BakeLineModel {
  rows: LineRow[];
  /** gaps[i]: the time from rows[i] to rows[i + 1] (null after the last row). */
  gaps: (LineGap | null)[];
  /** The oven, after the bake row, when the bake has an end. */
  tail: LineGap | null;
  spells: LineSpell[];
  busy: LineBusy[];
  starterBand: { from: number; to: number; label: string } | null;
  /** Count of rows whose step is in a busy time (rule E1), for the summary. */
  busySteps: number;
  /** Round 65 (P4): when the mixing ends (the bulk's start) and when the shaping ends (the shaped rise's start), so the
   *  strip's words give the rows' own lengths ("Shaped 2 h", not 2 h 15 from the start of the shaping). */
  mixEnd?: number; shapeEnd?: number;
  from: number; to: number;
  /** The visually hidden sentence that leads the section. */
  summary: string;
}

const isFr = (locale: string) => locale.startsWith('fr');
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const base = (id: string) => id.replace(/-batch-\d+$/, '');

const SPELL_NAME: Record<LineSpellKind, [string, string]> = {
  room: ['Ambiante', 'Room temp'], fridge: ['Frigo', 'Fridge'], out: ['Hors du frigo', 'Out of the fridge'], oven: ['Four', 'Oven'],
};
function spellWords(kind: LineSpellKind, hours: string, fr: boolean, preferment?: string): string {
  if (preferment) return fr ? `${hours} pour ${preferment === 'Biga' ? 'la biga' : 'le poolish'}` : `${hours} for the ${preferment.toLowerCase()}`;
  if (kind === 'room') return fr ? `${hours} à température ambiante` : `${hours} at room temperature`;
  if (kind === 'fridge') return fr ? `${hours} au frigo` : `${hours} in the fridge`;
  if (kind === 'out') return fr ? `${hours} hors du frigo` : `${hours} out`;
  return fr ? `${hours} au four` : `${hours} in the oven`;
}

/** Where the dough is between its actions: the bowl from the mix, the fridge between a cold-in and its cold-out,
 *  the counter after the last exit, the oven from the bake. Times on the plan's quarter grid (as the rows). */
export function lineSpells(input: Pick<BakeLineInput, 'actions' | 'bakeAt' | 'bakeEnd' | 'preferment' | 'locale'>): LineSpell[] {
  const fr = isFr(input.locale);
  const acts = input.actions.map(a => ({ id: base(a.id), at: quarter(+a.at) })).filter(a => Number.isFinite(a.at));
  const bake = quarter(+input.bakeAt);
  const spells: LineSpell[] = [];
  const push = (kind: LineSpellKind, from: number, to: number, preferment?: string) => {
    if (!(to > from)) return;
    const hours = formatSpell((to - from) / HOUR, input.locale);
    spells.push({ kind, from, to, preferment: !!preferment,
      label: `${preferment ?? SPELL_NAME[kind][fr ? 0 : 1]} · ${hours}`, words: spellWords(kind, hours, fr, preferment) });
  };
  const mixes = acts.filter(a => a.id === 'mix' || a.id === 'autolyse').map(a => a.at);
  const mix = mixes.length ? Math.min(...mixes) : null;
  // The preferment, before the mix: one label for the whole of it, its fridge stretch drawn as the fridge.
  if (input.preferment && mix !== null && quarter(+input.preferment.at) < mix) {
    const p0 = quarter(+input.preferment.at);
    const pin = acts.find(a => a.id === 'preferment-cold-in' && a.at >= p0 && a.at <= mix)?.at;
    const pout = pin !== undefined ? acts.find(a => a.id === 'preferment-cold-out' && a.at >= pin && a.at <= mix)?.at ?? mix : undefined;
    const name = input.preferment.name;
    const total = formatSpell((mix - p0) / HOUR, input.locale);
    const label = `${name} · ${total}`, words = spellWords('room', total, fr, name);
    const parts: [LineSpellKind, number, number][] = pin === undefined ? [['room', p0, mix]]
      : [['room', p0, pin], ['fridge', pin, pout!], ['room', pout!, mix]];
    parts.filter(([, a, b]) => b > a).forEach(([kind, a, b], i) => spells.push({ kind, from: a, to: b, preferment: true, label: i === 0 ? label : '', words: i === 0 ? words : '' }));
  }
  if (mix !== null && mix < bake) {
    const edges = acts.filter(a => /^cold-(?:in|out)(?:-2)?$/.test(a.id) && a.at >= mix && a.at <= bake).sort((a, b) => a.at - b.at);
    let at = mix, inFridge = false, exited = false;
    for (const e of edges) {
      const into = e.id.startsWith('cold-in');
      if (into === inFridge) continue;
      push(inFridge ? 'fridge' : exited ? 'room' : 'room', at, e.at);
      at = e.at; inFridge = into; if (!into) exited = true;
    }
    // After the last exit the dough is "out of the fridge" until the bake; a dough never chilled is at room temperature.
    if (inFridge) push('fridge', at, bake);
    else push(exited ? 'out' : 'room', at, bake);
  }
  const end = input.bakeEnd && +input.bakeEnd > +input.bakeAt ? quarter(+input.bakeEnd) : null;
  if (end && end > bake) push('oven', bake, end);
  return spells;
}

function spellAt(spells: LineSpell[], t: number, edge: 'start' | 'mid' = 'mid'): LineSpellKind | null {
  // At a row the spell that starts there wins (the dough goes into the fridge AT this row).
  const s = edge === 'start' ? spells.find(x => x.from <= t && t < x.to) ?? spells.find(x => x.to === t)
    : spells.find(x => x.from <= t && t < x.to);
  return s?.kind ?? null;
}

function dotFor(keys: string[], bake: boolean, starter = false): LineDot {
  if (bake) return 'bake';
  if (starter) return 'starter';
  if (keys.every(k => k.startsWith('starter-'))) return 'starter';
  if (keys.includes('preheat') && keys.length === 1) return 'preheat';
  if (keys.every(k => k === 'folds' || /^fold-\d+$/.test(k) || /^cold-(?:in|out)(?:-2)?$/.test(k))) return 'quick';
  return 'step';
}

/** The rows exactly as Your plan groups them: the first action, the steps, the bake, on the quarter grid; steps at
 *  the same shown time share a row unless one of them is the first action, the bake or a time the baker edits. */
export function lineRows(input: BakeLineInput): Omit<LineRow, 'inBusy' | 'spell' | 'starterLane' | 'starterReady' | 'dot' | 'day'>[] {
  const fr = isFr(input.locale);
  const editable = input.editable ?? [];
  const all = [
    { key: input.startKey ?? 'start', at: new Date(quarter(+input.start)), label: input.startLabel ?? (fr ? 'Commencer' : 'Start'), bake: false, own: true, busy: !!input.startBusy },
    ...input.steps.map(s => ({ key: s.key, at: new Date(quarter(+s.at)), label: s.label, bake: false, own: false, busy: !!s.busy })),
    { key: 'bake', at: new Date(quarter(+input.bakeAt)), label: input.bakeLabel ?? (fr ? 'Enfourner' : 'Bake'), bake: true, own: false, busy: false },
  ].sort((a, b) => +a.at - +b.at || (a.own ? -1 : b.own ? 1 : 0));
  const rows: { key: string; keys: string[]; at: Date; labels: string[]; bake: boolean; own: boolean; busy: boolean }[] = [];
  for (const item of all) {
    const last = rows[rows.length - 1];
    if (last && +last.at === +item.at && !item.bake && !last.bake && !item.own && !last.own && !editable.includes(item.key) && !editable.includes(last.key)) {
      last.labels.push(item.label); last.keys.push(item.key); last.busy = last.busy || item.busy;
    } else rows.push({ key: item.key, keys: [item.key], at: item.at, labels: [item.label], bake: item.bake, own: item.own, busy: item.busy });
  }
  return rows;
}

/** The day header a row sits under ("Friday 4 Dec" / « vendredi 4 déc. »), as Your plan writes it. */
export function lineDay(at: Date, locale: string): string {
  const d = at.toLocaleDateString(isFr(locale) ? 'fr-FR' : enDateTag(), { weekday: 'long', day: 'numeric', month: 'short' });
  return cap(d);
}
const shortDay = (ms: number, locale: string) => new Date(ms).toLocaleDateString(isFr(locale) ? 'fr-FR' : enDateTag(), { weekday: 'short' });
const sameDay = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString();
/** "7:00am", or "Sat 7:00am" / « sam. 7h00 » when the day differs from `ref`. */
function clockFrom(ms: number, ref: number, locale: string): string {
  const c = formatClock(new Date(ms), locale);
  return sameDay(ms, ref) ? c : `${shortDay(ms, locale)} ${c}`;
}

/** "Mon 7 – Thu 10 Dec" / « lun. 7 – jeu. 10 déc. » (round 48, 6); both months when they differ. */
function dayRange(a: number, b: number, locale: string): string {
  const fr = isFr(locale), lang = fr ? 'fr-FR' : 'en-GB';
  const A = new Date(a), B = new Date(b);
  const wd = (d: Date) => d.toLocaleDateString(lang, { weekday: 'short' }), mo = (d: Date) => d.toLocaleDateString(lang, { month: 'short' });
  if (A.toDateString() === B.toDateString()) return `${wd(A)} ${A.getDate()} ${mo(A)}`;
  return A.getMonth() === B.getMonth() ? `${wd(A)} ${A.getDate()} – ${wd(B)} ${B.getDate()} ${mo(B)}` : `${wd(A)} ${A.getDate()} ${mo(A)} – ${wd(B)} ${B.getDate()} ${mo(B)}`;
}
/** A part's drawn height: short spells at their time (about 20 px an hour, nothing under 15 minutes), a spell over
 *  3 h compressed to 72 px with a break mark, and room for its words. */
export function partHeight(hours: number, text: boolean): { height: number; broken: boolean } {
  const broken = hours > 3;
  let height = hours <= 0.25 ? 0 : broken ? 72 : Math.round(hours * 20);
  if (text) height = Math.max(height, 56);
  return { height, broken };
}

/** Starter lane over [a, b]: the line from the first starter step to the mix, the ready band over it (fractions). */
function starterSpans(a: number, b: number, lane: { from: number; to: number } | null, band: { from: number; to: number } | null) {
  const out: { from: number; to: number; kind: 'line' | 'ready' }[] = [];
  if (!(b > a)) return out;
  const frac = (t: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const clip = (from: number, to: number, kind: 'line' | 'ready') => { const f = Math.max(a, from), t = Math.min(b, to); if (t > f) out.push({ from: frac(f), to: frac(t), kind }); };
  if (lane) clip(lane.from, lane.to, 'line');
  if (band) clip(band.from, band.to, 'ready');
  return out;
}

export function buildBakeLine(input: BakeLineInput): BakeLineModel {
  const fr = isFr(input.locale), locale = input.locale;
  const grouped = lineRows(input);
  const spells = lineSpells(input);
  const from = +grouped[0].at;
  const bake = quarter(+input.bakeAt);
  const tailEnd = input.bakeEnd && +input.bakeEnd > +input.bakeAt ? quarter(+input.bakeEnd) : null;
  const to = tailEnd ?? bake;
  // Starter lane: from the first starter row to the mix (or the band's end when the mix is not a row).
  const mixRow = grouped.find(r => r.keys.includes('mix'));
  const isStarterRow = (r: { keys: string[]; own: boolean }) => r.keys.some(k => k.startsWith('starter-')) || (r.own && !!input.startStarter);
  const firstStarter = grouped.find(isStarterRow);
  const rawBand = input.starterBand && Number.isFinite(input.starterBand.from) ? input.starterBand : null;
  const laneEnd = mixRow ? +mixRow.at : rawBand ? rawBand.to : null;
  const lane = firstStarter && laneEnd !== null && +firstStarter.at < laneEnd ? { from: +firstStarter.at, to: laneEnd } : null;
  const hours = rawBand ? readyHours(rawBand) : null;
  const band = rawBand && rawBand.to > from ? { from: rawBand.from, to: rawBand.to,
    label: hours ? `${fr ? 'Levain' : 'Starter'} ${readyLabel(hours, fr)}` : '' } : null;
  // Busy times inside the line, labelled with their own name (never "Work").
  const steps = grouped.map(r => +r.at);
  const busy: LineBusy[] = (input.blocks ?? []).map(b => ({ from: Math.max(+b.from, from), to: Math.min(+b.to, to), label: cap(busyShadeLabel(b.label ?? '', fr)), raw: b }))
    .filter(b => b.to > b.from).sort((a, b) => a.from - b.from)
    .map(b => {
      // A long busy span with no step inside: "Nothing to do until 3:30pm" (the next step after its start).
      const inside = steps.some(t => t > b.from && t < b.to);
      const next = steps.find(t => t >= b.to);
      // Round 48 (9): no "nothing to do until 7:00am" when the busy time itself ends at 7:00 (it said the same twice).
      const note = !inside && b.to - b.from >= 2 * HOUR && next !== undefined && quarter(next) > quarter(+b.raw.to)
        ? (fr ? `rien à faire avant ${clockFrom(next, b.to, locale)}` : `nothing to do until ${clockFrom(next, b.to, locale)}`) : undefined;
      // Round 44: one dark line, "Asleep until 7:00am · nothing to do until 3:30pm"; the end's day only when it is
      // more than a day after the start (a night ends the next morning, the day header says which).
      const end = +b.raw.to, until = end - b.from < 24 * HOUR ? formatClock(new Date(end), locale) : clockFrom(end, b.from, locale);
      // Round 52 (P2, Edinburgh): a busy time under a day says when it starts too, "Asleep 11pm–7am" / « Nuit 23h–7h ».
      const hm = (t: number) => { const d = new Date(t); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
      const label = end - +b.raw.from < 24 * HOUR ? `${b.label} ${hoursRange(hm(+b.raw.from), hm(end), fr)}` : `${b.label} ${fr ? 'jusqu’à' : 'until'} ${until}`;
      return { from: b.from, to: b.to, label, kind: lineBusyKind(b.raw.label), ...(note ? { note } : {}) };
    });
  const strictlyBusy = (t: number) => busy.some(b => b.from < t && t < b.to);
  const folds = input.actions.filter(a => /^fold-\d+$/.test(base(a.id))).map(a => quarter(+a.at));
  const labelled = new Set<LineSpell>();
  const named = new Set<LineBusy>();
  const gapFor = (a: number, b: number): LineGap | null => {
    if (!(b > a)) return { from: a, to: b, parts: [] };
    // Cut the gap at busy edges, so a busy time is a part of its own with its label.
    const cuts = [a, b, ...busy.flatMap(x => [x.from, x.to]).filter(t => t > a && t < b)].sort((x, y) => x - y);
    const uniq = cuts.filter((t, i) => i === 0 || t !== cuts[i - 1]);
    const parts: LinePart[] = [];
    for (let i = 0; i < uniq.length - 1; i++) {
      const p0 = uniq[i], p1 = uniq[i + 1], mid = (p0 + p1) / 2;
      const inBusy = busy.find(x => x.from <= p0 && p1 <= x.to) ?? null;
      const spell = spells.find(s => s.from <= mid && mid < s.to && s.label) ?? null;
      const spellLabel = spell && spell.label && !labelled.has(spell) ? spell.label : undefined;
      if (spell && spellLabel) labelled.add(spell);
      const busyText = inBusy && !named.has(inBusy) ? inBusy : null;
      if (busyText) named.add(busyText);
      const { height, broken } = partHeight((p1 - p0) / HOUR, !!spellLabel || !!busyText);
      parts.push({ from: p0, to: p1, height, broken, spell: spellAt(spells, mid), busy: inBusy, ...(spellLabel ? { spellLabel } : {}),
        ...(busyText ? { busyLabel: busyText.label, ...(busyText.note ? { busyNote: busyText.note } : {}) } : {}),
        starter: starterSpans(p0, p1, lane, band), folds: broken ? [] : folds.filter(t => t > p0 && t < p1).map(t => (t - p0) / (p1 - p0)) });
    }
    // Round 48 (6): several busy times in one long gap (a working week of nights and days while the starter rests)
    // read as one row: "Mon 7 – Thu 10 Dec · starter rests in the fridge · nothing to do until Fri 9:15pm", hatched once.
    const named3 = parts.filter(x => x.busyLabel);
    // Round 50 (7): a preferment's long wait (a biga's two days) is one block with its own words, the sleep and work
    // shading inside it: "Biga · Wed 5:30pm → Fri 5:00pm · nothing to do" (a +30 min edit took the wait under 48 h
    // and split it into four day-less blocks).
    const prefSpell = spells.find(x => x.preferment && x.label && x.from <= a && b <= Math.max(x.to, ...spells.filter(y => y.preferment).map(y => y.to)));
    const shadesOf = () => parts.filter(x => x.busy).map(x => ({ from: (x.from - a) / (b - a), to: (x.to - a) / (b - a), kind: x.busy!.kind }));
    if (prefSpell && named3.length >= 2 && b - a >= 24 * HOUR && input.preferment) {
      const mid = (a + b) / 2;
      const label = `${input.preferment.name} · ${clockFrom(a, b + 2 * 86400000, locale)} → ${clockFrom(b, b + 2 * 86400000, locale)}`;
      const spellLabel = parts.find(x => x.spellLabel)?.spellLabel;
      return { from: a, to: b, parts: [{ from: a, to: b, height: 88, broken: true, spell: spellAt(spells, mid), busy: null,
        busyLabel: label, busyNote: fr ? 'rien à faire' : 'nothing to do', ...(spellLabel ? { spellLabel } : {}), shades: shadesOf(),
        starter: starterSpans(a, b, lane, band), folds: [] }] };
    }
    // Round 55 (Bangkok: a 43 h fridge spell read four busy labels in a row, no Thursday): from 20 h and two busy times.
    if (named3.length >= 2 && b - a >= 20 * HOUR) {
      const first = named3[0], last = [...parts].reverse().find(x => x.busy)!;
      const before = grouped.find(r => +r.at === a), mid = (a + b) / 2;
      const kind = spellAt(spells, mid);
      const what = before && before.keys.some(k => /^starter-fridge_in/.test(k)) ? (fr ? 'le levain repose au frigo' : 'starter rests in the fridge')
        : kind === 'fridge' ? (fr ? 'la pâte au frigo' : 'dough in the fridge') : kind === 'room' ? (fr ? 'la pâte lève' : 'dough rising') : '';
      const range = dayRange(first.from, last.to - 1, locale);
      const label = [range, what].filter(Boolean).join(' · ');
      const note = fr ? `rien à faire avant ${clockFrom(b, a, locale)}` : `nothing to do until ${clockFrom(b, a, locale)}`;
      const spellLabel = parts.find(x => x.spellLabel)?.spellLabel;
      return { from: a, to: b, parts: [{ from: a, to: b, height: 72, broken: true, spell: spellAt(spells, mid), busy: first.busy,
        busyLabel: cap(label), busyNote: note, ...(spellLabel ? { spellLabel } : {}), shades: shadesOf(), starter: starterSpans(a, b, lane, band), folds: [] }] };
    }
    return { from: a, to: b, parts };
  };
  // A spell whose first part has no room (a quarter-hour gap) is labelled in its next gap: label pass in order.
  const gaps = grouped.map((r, i) => i < grouped.length - 1 ? gapFor(+r.at, +grouped[i + 1].at) : null);
  const tail = tailEnd && tailEnd > bake ? gapFor(bake, tailEnd) : null;
  const rows: LineRow[] = grouped.map(r => {
    const t = +r.at;
    const ready = band && mixRow && r.key === mixRow.key && band.label ? band.label : undefined;
    return { ...r, inBusy: strictlyBusy(t), dot: dotFor(r.keys, r.bake, r.own && !!input.startStarter), spell: r.bake ? 'oven' : spellAt(spells, t, 'start'),
      starterLane: band && t >= band.from && t <= band.to && lane && t <= lane.to ? 'ready' : lane && t >= lane.from && t <= lane.to ? 'line' : null,
      ...(ready ? { starterReady: ready } : {}), day: lineDay(r.at, locale) };
  });
  const busySteps = rows.filter(r => r.busy).length;
  const endOf = (re: RegExp) => { const ends = input.actions.filter(a => re.test(base(a.id))).map(a => +(a.end ?? a.at)).filter(Number.isFinite); return ends.length ? Math.max(...ends) : undefined; };
  return { rows, gaps, tail, spells, busy, starterBand: band, busySteps, mixEnd: endOf(/^(?:mix|mix-finish)$/), shapeEnd: endOf(/^divide$/), from, to,
    summary: lineSummary({ spells, from, bake, busySteps, hasBusy: busy.length > 0, band, locale }) };
}

/** "Fri 6:00pm to Sat 7:30pm: 2 h 45 at room temperature, 18 h 45 in the fridge, 4 h out, then the bake.
 *  No steps in your busy times." / « Du ven. 18h00 au sam. 19h30 : … puis la cuisson. Aucune étape pendant vos
 *  indisponibilités. » */
export function lineSummary(o: { spells: LineSpell[]; from: number; bake: number; busySteps: number; hasBusy: boolean; band: { label: string } | null; locale: string }): string {
  const fr = isFr(o.locale);
  const when = (ms: number) => `${shortDay(ms, o.locale)} ${formatClock(new Date(ms), o.locale)}`;
  const pieces = o.spells.filter(s => s.kind !== 'oven' && s.words).map(s => s.words);
  const head = fr ? `Du ${when(o.from)} au ${when(o.bake)} : ` : `${when(o.from)} to ${when(o.bake)}: `;
  const body = pieces.length ? `${pieces.join(', ')}, ${fr ? 'puis la cuisson' : 'then the bake'}.` : (fr ? 'puis la cuisson.' : 'then the bake.');
  const parts = [head + body];
  if (o.band?.label) parts.push(`${o.band.label}.`);
  if (o.hasBusy) parts.push(o.busySteps === 0 ? (fr ? 'Aucune étape pendant vos indisponibilités.' : 'No steps in your busy times.')
    : fr ? `${o.busySteps} étape${o.busySteps > 1 ? 's' : ''} pendant vos indisponibilités.` : `${o.busySteps} step${o.busySteps > 1 ? 's' : ''} in your busy times.`);
  return parts.join(' ');
}

/** Round 44: the words under an option's mini line: "No steps while you sleep" / "2 steps while you sleep"
 *  (« Aucune étape pendant la nuit » / « 2 étapes pendant la nuit »), with the busy time's own words when it
 *  is not sleep ("No steps in your weekday daytime"); null without busy times on the line's scale. */
/** `count`: the steps in busy times as the clash sheet counts them (each fold its own step); else the line's busy rows. */
export function busyStepsLine(model: BakeLineModel, blocks: readonly LineBlock[], locale: string, scale?: { from: number; to: number }, count?: number): string | null {
  const fr = isFr(locale);
  const from = scale?.from ?? model.from, to = scale?.to ?? model.to;
  const shown = blocks.filter(b => +b.to > from && +b.from < to);
  if (!shown.length) return null;
  const n = count ?? model.rows.filter(r => r.busy).length;
  // Round 61 (item 14, Julien: "3 steps while you sleep or at work" for three steps all at work): with steps in busy
  // times, the words name the busy times those steps fall in (the line's busy rows); with none, every busy time shown.
  const hitBlocks = n > 0 ? shown.filter(b => model.rows.some(r => r.busy && +r.at >= +b.from && +r.at < +b.to)) : [];
  const named = hitBlocks.length ? hitBlocks : shown;
  const kinds = new Set(named.map(b => busyKind(b.label ?? '')));
  const labels = [...new Set(named.map(b => b.label ?? ''))];
  const kind = kinds.size === 1 ? [...kinds][0] : 'mixed';
  let where: string;
  if (kind === 'sleep') where = fr ? 'pendant la nuit' : 'while you sleep';
  // Round 48 (8): the two presets together are named, not "busy times": "No steps while you sleep or at work".
  else if (kinds.size === 2 && kinds.has('sleep') && kinds.has('weekday')) where = fr ? 'pendant la nuit ou au travail' : 'while you sleep or at work';
  else if (kind === 'weekday') where = fr ? 'pendant vos journées en semaine' : 'in your weekday daytime';
  else if (kind === 'other-bake' && labels.length === 1) { const name = labels[0].replace(/ · (?:other bake|autre fournée)$/, ''); where = fr ? `pendant votre autre fournée, ${name}` : `during your other bake, ${name}`; }
  else if (kind === 'named' && labels.length === 1) where = fr ? `pendant « ${labels[0]} »` : `during “${labels[0]}”`;
  else where = fr ? 'pendant vos indisponibilités' : 'in your busy times';
  const steps = n === 0 ? (fr ? 'Aucune étape' : 'No steps') : fr ? `${n} étape${n > 1 ? 's' : ''}` : `${n} step${n > 1 ? 's' : ''}`;
  return `${steps} ${where}`;
}

// ── Horizontal zooms ──────────────────────────────────────────────────────────────────────────────────────

export interface HLine {
  width: number;
  segments: { kind: LineSpellKind; x0: number; x1: number }[];
  busy: { x0: number; x1: number; label: string; kind: LineBusyKind }[];
  dots: { key: string; x: number; dot: LineDot; busy: boolean; label: string; at: number }[];
  folds: number[];
  breaks: number[];
  band: { x0: number; x1: number } | null;
  now: number | null;
}

/** The time scale several lines share (the clash sheet's options): the earliest start to the latest end. */
export function sharedScale(models: BakeLineModel[]): { from: number; to: number } {
  return { from: Math.min(...models.map(m => m.from)), to: Math.max(...models.map(m => m.to)) };
}

/** Positions on a horizontal line of `width` px. `compress`: spells over 3 h shrink (a break mark each), as the
 *  vertical line; off for the clash sheet, whose options compare on one true scale. */
export function horizontalLine(model: BakeLineModel, opts: { width: number; from?: number; to?: number; compress?: boolean; now?: number; blocks?: readonly LineBlock[] }): HLine {
  const from = opts.from ?? model.from, to = Math.max(opts.to ?? model.to, from + QUARTER);
  const W = opts.width;
  let x: (t: number) => number;
  const breaks: number[] = [];
  if (opts.compress) {
    const anchors = [from, to, ...model.rows.map(r => +r.at), ...model.spells.flatMap(s => [s.from, s.to]), ...model.busy.flatMap(b => [b.from, b.to])]
      .filter(t => t >= from && t <= to).sort((a, b) => a - b).filter((t, i, a) => i === 0 || t !== a[i - 1]);
    const weight = (h: number) => h <= 3 ? h : 3 + (h - 3) * 0.15;
    const cum: number[] = [0];
    for (let i = 1; i < anchors.length; i++) cum.push(cum[i - 1] + weight((anchors[i] - anchors[i - 1]) / HOUR));
    const total = cum[cum.length - 1] || 1;
    x = (t: number) => {
      const c = Math.min(to, Math.max(from, t));
      let i = 0; while (i < anchors.length - 2 && anchors[i + 1] < c) i++;
      const a = anchors[i], b = anchors[i + 1] ?? a;
      const f = b > a ? (c - a) / (b - a) : 0;
      return (cum[i] + f * ((cum[i + 1] ?? cum[i]) - cum[i])) / total * W;
    };
    for (let i = 1; i < anchors.length; i++) if (anchors[i] - anchors[i - 1] > 3 * HOUR) breaks.push(x((anchors[i] + anchors[i - 1]) / 2));
  } else x = (t: number) => (Math.min(to, Math.max(from, t)) - from) / (to - from) * W;
  const round = (n: number) => Math.round(n * 10) / 10;
  return {
    width: W,
    segments: model.spells.filter(s => s.to > from && s.from < to).map(s => ({ kind: s.kind, x0: round(x(s.from)), x1: round(x(s.to)) })),
    // On a shared scale the busy times are drawn across the whole scale (`blocks`), so every option shows the same night.
    busy: (opts.blocks ? opts.blocks.map(b => ({ from: Math.max(+b.from, from), to: Math.min(+b.to, to), label: b.label ?? '', kind: lineBusyKind(b.label) })).filter(b => b.to > b.from) : model.busy)
      .map(b => ({ x0: round(x(b.from)), x1: round(x(b.to)), label: b.label, kind: b.kind ?? 'work' })),
    dots: model.rows.map(r => ({ key: r.key, x: round(x(+r.at)), dot: r.dot, busy: r.busy, label: r.labels.join(' · '), at: +r.at })),
    folds: model.gaps.flatMap(g => g?.parts.flatMap(p => p.folds.map(f => round(x(p.from + f * (p.to - p.from))))) ?? []),
    breaks: breaks.map(round),
    band: model.starterBand ? { x0: round(x(model.starterBand.from)), x1: round(x(model.starterBand.to)) } : null,
    now: opts.now !== undefined && opts.now >= from && opts.now <= to ? round(x(opts.now)) : null,
  };
}

// ── Now (bake day) ────────────────────────────────────────────────────────────────────────────────────────

const PLACE: Record<LineSpellKind, [string, string]> = {
  room: ['à température ambiante', 'at room temperature'], fridge: ['au frigo', 'in the fridge'],
  out: ['hors du frigo', 'out of the fridge'], oven: ['au four', 'in the oven'],
};
/** The next step in a few words: "out at 3:30pm" / « sortie à 15h30 ». */
function nextWords(key: string, label: string, fr: boolean): string {
  const k = base(key);
  if (/^cold-out/.test(k)) return fr ? 'sortie à' : 'out at';
  if (k === 'preheat') return fr ? 'préchauffage à' : 'preheat at';
  if (k === 'bake') return fr ? 'cuisson à' : 'bake at';
  if (/^cold-in/.test(k)) return fr ? 'au frigo à' : 'into the fridge at';
  if (k === 'divide') return fr ? 'façonnage à' : 'shaping at';
  if (k === 'folds' || /^fold-/.test(k)) return fr ? 'rabat à' : 'fold at';
  return `${label.charAt(0).toLowerCase() + label.slice(1)} ${fr ? 'à' : 'at'}`;
}

/** The bar's sentence once the plan has started (round 44, owner B: one line at 320 px, EN and FR): where the dough
 *  is and the next step's time, "In the fridge · out 3:30pm" / « Au frigo · sortie 15h30 » (`text` may shorten with an
 *  ellipsis, `time` never does); the countdown "5 h 30" (`left`) is a small label at the line's Now mark; screen
 *  readers get the whole sentence (`full`): "Now: in the fridge · out at 3:30pm, in 5 h 30" / « Maintenant : au frigo ·
 *  sortie à 15h30, dans 5 h 30 ». The next step is the caller's (the clock's mark, `clockMark`), so it never moves on a
 *  tick. Null before the dough is made or after the bake. */
export function nowState(model: BakeLineModel, now: number, next: { key: string; label: string; at: number } | null, locale: string, opts?: { outEarly?: boolean; early?: { at: number; since?: number }; exact?: boolean }): { text: string; time: string; full: string; left: string; due?: boolean } | null {
  const fr = isFr(locale);
  const found = model.spells.find(s => s.from <= now && now < s.to && !s.preferment) ?? null;
  // Round 52 (2): the dough's place follows a take-out ticked early ("Out of the fridge · preheat 5:45pm").
  // Round 55: any fridge step ticked early (the balls into the fridge too), by the place of the spell it starts.
  // Round 110 (2.2): the spell that starts nearest the step (the first within 15 minutes was the 15-minute shaping before
  // the balls' fridge spell: "Rising · at room temperature" with the balls in the fridge).
  const earlySpell = opts?.early ? model.spells.filter(s => !s.preferment && Math.abs(s.from - opts.early!.at) <= 15 * 60000)
    .sort((a, b) => Math.abs(a.from - opts.early!.at) - Math.abs(b.from - opts.early!.at))[0] ?? null : null;
  const spell = earlySpell && found ? { ...found, kind: earlySpell.kind } : found && opts?.outEarly && found.kind === 'fridge' ? { ...found, kind: 'out' as LineSpellKind } : found;
  if (!spell || !next) return null;
  const since = earlySpell && opts?.early?.since !== undefined && (spell.kind === 'out' || spell.kind === 'fridge')
    ? ` ${fr ? 'depuis' : 'since'} ${formatClock(new Date(opts.early.since), locale)}` : '';
  // Round 52 (1): a next step whose time has come (a fold due now, a fold a few minutes late) reads "Rising · fold 1 now" /
  // « En pousse · rabat 1 maintenant », never "in 0 min"; it read "Now: Let the dough rise" once the fold's time passed.
  // Round 75 (1): `exact`, a batch's fold at its own minute (the engine staggers batches), never its quarter hour.
  const shownAt = opts?.exact ? next.at : quarter(next.at);
  if (shownAt <= now || next.at <= now) {
    const what = next.label.charAt(0).toLowerCase() + next.label.slice(1);
    const place = PLACE_SHORT[spell.kind][fr ? 0 : 1] + since;
    return { text: `${place} · ${what} ${fr ? 'maintenant' : 'now'}`, time: '', left: '', due: true,
      full: fr ? `Maintenant : ${PLACE[spell.kind][0]}${since} · ${what} maintenant` : `Now: ${PLACE[spell.kind][1]}${since} · ${what} now` };
  }
  // Round 55: the same count as the step's own line (to the quarter-hour time, by 5 min).
  const left = formatCountdown(Math.max(300000, Math.round((shownAt - now) / 300000) * 300000) / HOUR, locale);
  const time = formatClock(new Date(shownAt), locale);
  const words = nextWords(next.key, next.label, fr);
  const short = words.replace(/ (?:at|à)$/, '');
  const place = PLACE_SHORT[spell.kind][fr ? 0 : 1] + since;
  return {
    text: `${place} · ${short}`, time, left,
    full: fr ? `Maintenant : ${PLACE[spell.kind][0]}${since} · ${words} ${time}, dans ${left}` : `Now: ${PLACE[spell.kind][1]}${since} · ${words} ${time}, in ${left}`,
  };
}
/** The bar's place words, short enough for one line at 320 px. */
const PLACE_SHORT: Record<LineSpellKind, [string, string]> = {
  room: ['En pousse', 'Rising'], fridge: ['Au frigo', 'In the fridge'], out: ['Hors du frigo', 'Out of the fridge'], oven: ['Au four', 'In the oven'],
};
/** The full sentence alone (screen readers, tests). */
export function nowLine(model: BakeLineModel, now: number, next: { key: string; label: string; at: number } | null, locale: string): string | null {
  return nowState(model, now, next, locale)?.full ?? null;
}

/** Round 44 (owner A): home's mini line for a bake is drawn only from the plan already stored with it, the guide's
 *  `:plan` snapshot (its steps' times, titles and ticks). Nothing is rebuilt from an old session: a bake without a
 *  snapshot gets no line. The snapshot does not say where the dough is, so the line carries the steps only (no
 *  spells); `done` lists the ticked steps' keys. */
export function snapshotModel(steps: readonly { step: number; at: number; title: string; done?: boolean; action?: boolean }[], locale: string): { model: BakeLineModel; done: Set<string> } | null {
  const sorted = steps.filter(s => Number.isFinite(s.at)).slice().sort((a, b) => a.at - b.at);
  if (sorted.length < 2) return null;
  const rows: LineRow[] = sorted.map(s => ({ key: `s${s.step}`, keys: [`s${s.step}`], at: new Date(quarter(s.at)), labels: [s.title], bake: false, own: false,
    busy: false, inBusy: false, dot: s.action === false ? 'quick' : 'step', spell: null, starterLane: null, day: lineDay(new Date(s.at), locale) }));
  const from = +rows[0].at, to = +rows[rows.length - 1].at;
  return { model: { rows, gaps: rows.map(() => null), tail: null, spells: [], busy: [], starterBand: null, busySteps: 0, from, to: Math.max(to, from + QUARTER), summary: '' },
    done: new Set(sorted.filter(s => s.done).map(s => `s${s.step}`)) };
}

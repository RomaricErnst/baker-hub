/**
 * Round 54 (owner): one plan-shape model. Every rule that chooses a dough's fermentation SHAPE (no fridge, one trip,
 * two trips, a bedtime bulk retard, the same-day levain plan, a style's optional overnight cold, the weekday evening
 * before, a style's own apprêt, a tray's proof after the fridge, the one-trip levain mix) is a row of PLAN_SHAPES, and
 * buildSchedule chooses among the rows through one path, `selectPlanShape` (its one-trip ladder is
 * `selectLadderShape`). The hours a style ferments (coldH, rtH, preferredColdH, minColdH, optionalColdH,
 * shapedProofH24) stay in the three STYLE_FERM_DEFAULTS (utils.ts, SchedulePicker.tsx, FermentChart.tsx: the
 * multi-engine rule); a row reads them from the context it is given, it never repeats them.
 *
 * Step 1 (this round) is a restructuring only: every plan is byte-identical to the rules it replaced (sweeps in
 * CLAUDE.md, Round 54). Adding a shape (step 2) is one row here, with its condition, its place in the preference
 * order, its acceptance test and its source, then the sweeps.
 *
 * Pure: this module imports types only, so utils.ts, SchedulePicker.tsx and the tests can all read it.
 *
 * Entered yeast amounts (utils.ts `PlanShape`, buildSchedule's last argument) map onto the table as follows:
 * `ROOM_PLAN` ({rtScale: 1, room: true}) → the 'enteredRoom' row (shape 'room'); `{oneTrip: true}` → the
 * 'enteredOneTrip' row (shape 'shapeFirst'); `{rtScale}` and `{rtScale, proof: true}` are not shapes: they size the
 * room-temperature phases of whatever shape the selection picks (buildSchedulePhases, BALL_PROOF_STYLES), and a
 * number is Bake again's fridge-exit lead, which only limits the ladder to the rows that keep a shaped spell.
 */
import type { ScheduleResult } from '../utils';

/** How a plan uses the fridge (buildSchedulePhases' `hotPlan`): 'engine' the engine's own structure (one or two
 *  fridge spells as the window allows); 'room' no fridge; 'shapeFirst' shaped at the end of the warm bulk, the shaped
 *  dough takes the whole cold; 'bulkCold' the bulk in the fridge, shaped after it; 'bulkRetard' a levain bulk ended in
 *  the fridge at bedtime; 'sameDay' a levain dough mixed and baked the same day, no fridge. */
export type DoughShape = 'engine' | 'room' | 'shapeFirst' | 'bulkCold' | 'bulkRetard' | 'sameDay';

/** How buildSchedulePhases bounds the final proof: 'generic' is the bound every style had before
 * 20 Nov 2026 (maxFinalProofHours); 'style' the style's own apprêt (styleMaxFinalProofHours); 'styleRoom'
 * the style's apprêt in a room-temperature plan; 'styleBulk' the style's apprêt with the whole cold
 * before shaping (no shaped cold spell). */
export type FinalProofMode = 'generic' | 'style' | 'styleRoom' | 'styleBulk';

/** Which plans the one-trip ladder may use: 'hot' only in a kitchen at 28 °C or more (both modes); 'all' in
 * every kitchen (Simple, owner 21 Nov 2026: one trip to the fridge whatever the temperature); 'off' none (a
 * saved bake under way keeps the plan shape it was made with). */
export type PlanLadder = 'hot' | 'all' | 'off';

/** What a shape does when it is built (buildSchedulePhases): `noShapedSpell` never splits the cold into a bulk spell
 *  and a shaped spell (the plan has at most one fridge spell, or none). */
export const SHAPE_TRAITS: Readonly<Record<DoughShape, { noShapedSpell: boolean }>> = {
  engine: { noShapedSpell: false },
  room: { noShapedSpell: true },
  shapeFirst: { noShapedSpell: false },
  bulkCold: { noShapedSpell: true },
  bulkRetard: { noShapedSpell: true },
  sameDay: { noShapedSpell: false },
};

// ── Numbers the rows own (the style hours stay in STYLE_FERM_DEFAULTS) ─────────────────────────────────────────
/** A hot kitchen (°C): the hot-kitchen ladder's room plan and its 'hot' scope. */
export const HOT_KITCHEN_C = 28;
/** Lowest instant-yeast dose (% of flour) a hot kitchen's room-temperature plan may call for: the
 * low end of Naples' room-temperature doses (0.10–0.20 %, Gemignani, Pizza Today), and weighable on a
 * kitchen scale for a usual batch (0.6 g for 600 g of flour). */
export const HOT_ROOM_MIN_IDY_PCT = 0.1;
/** A levain room plan that drops a short fridge spell (round 61e, item 4) lengthens the modelled levain bulk by at most
 *  this share: the starter % is not re-dosed to the longer warm time (a yeast dough's dose is), and beyond it the fridge,
 *  which slows the dough, stays. The bulk is a planning estimate the guide reads with rise cues. */
export const LEVAIN_BULK_STRETCH_MAX = 0.25;
/** A levain bulk finished in the fridge runs at least this share of its room-temperature time first (round 28, B2). */
export const BULK_RETARD_MIN_SHARE = 0.5;
/** Round 115 (owner, 26 Dec 2026: "no baker loses a plan"): in a cool kitchen a plan that runs more of the warm bulk before
 *  the bedtime fridge is PREFERRED, never required: three quarters from BULK_RETARD_FULL_C down, a straight line to half at
 *  BULK_RETARD_COOL_C. The engine's own limit stays BULK_RETARD_MIN_SHARE (buildSchedule); the picker's search reads this
 *  share as a preference (coolBulkPreferenceG). "Half first" is said of dough at 23–24 °C (The Perfect Loaf, bulk
 *  fermentation guide; The Sourdough Journey, two-stage bulk: 2.5–3 h at 26 °C). No source gives a share for a cool
 *  kitchen: three quarters is a judgement. */
export const BULK_RETARD_COOL_C = 21;
export const BULK_RETARD_FULL_C = 20;
export const BULK_RETARD_COOL_SHARE = 0.75;
/** The share of a levain dough's warm bulk preferred before the bedtime retard, in this kitchen. */
export function bulkRetardMinShare(kitchenTemp: number): number {
  const cool = (BULK_RETARD_COOL_C - kitchenTemp) / (BULK_RETARD_COOL_C - BULK_RETARD_FULL_C);
  return BULK_RETARD_MIN_SHARE + (BULK_RETARD_COOL_SHARE - BULK_RETARD_MIN_SHARE) * Math.max(0, Math.min(1, cool));
}
/** From this kitchen temperature (°C) a levain dough may take the same-day room plan (round 53). */
export const SAME_DAY_LEVAIN_MIN_C = 26;
/** Weekday dinners (round 26, B2): the readiness window of a lean cold-retarded dough reaches back to this many hours
 *  with busy times (mix about 6pm, bake about 7:30–8pm the next evening: 26–27 h). */
export const OVERNIGHT_FROM_H = 27;
/** Styles the evening-before reach leaves out: rye shortens the useful fermentation. */
export const OVERNIGHT_EXCLUDED: ReadonlySet<string> = new Set(['pain_au_seigle', 'pain_seigle']);
/** Least time a shaped dough spends out of the fridge before the bake, by style (round 28, H3; see buildSchedule). */
export const TRAY_PROOF_AFTER_COLD_H: Record<string, number> = { focaccia: 2, brioche: 2, pain_mie: 2, pain_viennois: 2 };
/** Styles whose own apprêt keeps round 7's rule exactly: the round-39 final-plan guard is not applied to them
 *  (it would re-time 44 of 3,840 swept Simple baguette plans: an owner question, not part of round 39). */
export const ROUND7_APPRET_STYLES: ReadonlySet<string> = new Set(['baguette']);

/** A style's fermentation hours as the engine that asks has them (one of the three STYLE_FERM_DEFAULTS). */
export interface ShapeStyle { coldH: number; rtH: number; coldHRequired?: boolean; optionalColdH?: number; shapedProofH24?: number }

/** What a row's condition reads. Only the fields a row needs are required by the function that asks. */
export interface ShapeContext {
  styleKey: string;
  ferm: ShapeStyle | undefined;
  kitchenTemp: number;
  /** Planned with the levain bulk (buildSchedule's isSourdough). */
  isSourdough: boolean;
  /** A levain style (data.ts isLevainStyle), for the rows that ask about the style rather than the plan. */
  levainStyle?: boolean;
  /** The one-trip scope (Simple 'all', Custom 'hot', a bake under way 'off'). */
  scope?: PlanLadder;
  /** The baker has busy times. */
  busy?: boolean;
  /** Hours from the mix to the bake. */
  windowH?: number;
  /** A shaped fridge spell the baker chose for this bake (bake from the fridge, the shortest warm-up, an arranged
   *  take-out, Bake again's exit lead): only a shape that keeps it may replace the plan. */
  shapedSpellChosen?: boolean;
  /** An entered amount may be planned without its fridge (utils.ts roomPlanAllowed). */
  roomAllowed?: boolean;
  /** A bedtime busy time (bedtimeBlock) starts between the mix and the bake (round 61e: Custom's bulk retard). */
  bedtime?: boolean;
}

/** A busy time that is a bedtime: the Nights preset, a baker's own night, or any busy time starting 21:00–24:00 (the
 *  bulk retard's bed, round 28 B2). */
export function bedtimeBlock(b: { from: Date; label?: string }): boolean {
  return / night$/.test(b.label ?? '') || b.from.getHours() >= 21;
}

/** How the selection judges a ladder shape against the plan it would replace (every test also requires no new
 *  clash, no newly invalid preparation and no hands-on step newly between 22:00 and 07:00):
 *  'roomDose' no fridge and the room plan still calls for HOT_ROOM_MIN_IDY_PCT; 'oneSpell' one fridge spell;
 *  'oneSpellNoMoreRoom' one spell and no more room-temperature time than the plan (+15 min);
 *  'oneSpellFewerNight' that, and fewer night steps plus clashes than the plan. */
export type ShapeAccept = 'roomDose' | 'oneSpell' | 'oneSpellNoMoreRoom' | 'oneSpellFewerNight';

/** Where a row acts: 'ladder' the one-trip ladder (tried in table order); 'fallback' a shape used only where the
 *  style's own plan cannot be; 'entry' an entered yeast amount's shape; 'cold' a style's optional cold; 'window' the
 *  readiness window; 'proof' the final proof; 'mix' the sourdough solver's choice of mix. */
export type ShapeStage = 'ladder' | 'fallback' | 'entry' | 'cold' | 'window' | 'proof' | 'mix';

export interface ShapeRow {
  id: string;
  stage: ShapeStage;
  shape?: DoughShape;
  when: (c: ShapeContext) => boolean;
  accept?: ShapeAccept;
  /** Keeps a shaped fridge spell the baker chose (ShapeContext.shapedSpellChosen). */
  keepsShapedSpell?: boolean;
  source: string;
}

const hot = (c: ShapeContext) => c.kitchenTemp >= HOT_KITCHEN_C;
const hasCold = (c: ShapeContext) => !!c.ferm && c.ferm.coldH > 0;

/** The table. Ladder rows are in preference order. */
export const PLAN_SHAPES: readonly ShapeRow[] = [
  // ── The one-trip ladder (round 8, owner 21 Nov 2026; levain round 9 decision 4; bedtime retard round 28 B2) ──
  { id: 'hotRoom', stage: 'ladder', shape: 'room', accept: 'roomDose',
    when: c => !c.isSourdough && hot(c) && !c.ferm?.coldHRequired,
    source: 'Hot kitchens only, no fridge, while the room plan calls for at least 0.1 % instant yeast: the low end of Naples\' room-temperature doses (Gemignani, Pizza Today).' },
  { id: 'shapeFirst', stage: 'ladder', shape: 'shapeFirst', accept: 'oneSpell', keepsShapedSpell: true,
    when: c => c.isSourdough ? c.scope === 'all' : !c.ferm?.coldHRequired && (hot(c) || c.scope === 'all'),
    source: 'One trip: shaped at the end of the warm bulk, the balls take the whole cold (Modernist Pizza, Kitchen Manual pp. 17, 24, 41; Gemignani: cool the balls).' },
  { id: 'bulkCold', stage: 'ladder', shape: 'bulkCold', accept: 'oneSpellNoMoreRoom',
    when: c => c.isSourdough ? c.scope === 'all' : hot(c) || c.scope === 'all',
    source: 'One trip: the bulk in the fridge, shaped after it, with no more room time than the engine\'s plan; the one shape of an enriched dough that requires the fridge (brioche practice: shaped cold).' },
  // Round 61e (owner, 14 Dec 2026): Custom ('hot') too, only when a bedtime busy time starts inside the bake's window (without
  // that gate, 120 plans with no busy times took the bulk-cold shape the retard falls back to without a bed).
  { id: 'bulkRetard', stage: 'ladder', shape: 'bulkRetard', accept: 'oneSpellFewerNight',
    when: c => c.isSourdough && (c.scope === 'all' || (c.scope === 'hot' && !!c.bedtime)),
    source: 'Levain bulk ended in the fridge at bedtime (The Perfect Loaf, "Bulk fermentation retard"; Hamelman, Bread, retarding during bulk).' },
  // ── A levain plan's short fridge spell (round 61e, item 4) ──
  { id: 'levainShortCold', stage: 'cold', shape: 'room',
    when: c => c.isSourdough && !hot(c) && !c.ferm?.coldHRequired,
    source: 'A fridge spell under about 4 h barely cools a dough and adds two trips: a yeast dough near its minimum window is planned at room temperature (the engine\'s rule since 20 Nov 2026); a levain dough likewise, where its bulk is not cut short, gains no more warm time than the plan held, and nothing the plan promised is lost.' },
  // ── Fallbacks ──
  { id: 'sameDayLevain', stage: 'fallback', shape: 'sameDay',
    when: c => !!c.levainStyle && hasCold(c) && c.kitchenTemp >= SAME_DAY_LEVAIN_MIN_C,
    source: 'Same-day levain loaf in a hot kitchen, only where no plan with the cold fits (The Perfect Loaf, same-day sourdough; Weekend Bakery; The Sourdough Journey; Hamelman\'s Vermont Sourdough).' },
  // ── Entered yeast amounts (round 9 bug I, round 17 finding 4) ──
  { id: 'enteredRoom', stage: 'entry', shape: 'room',
    when: c => !c.isSourdough && !!c.roomAllowed,
    source: 'An entered amount timed at room temperature, up to 24 h (the Neapolitan disciplinare\'s 8–24 h at room temperature, AVPN).' },
  { id: 'enteredOneTrip', stage: 'entry', shape: 'shapeFirst',
    when: c => !c.isSourdough && hasCold(c) && !c.ferm?.coldHRequired,
    source: 'An entered amount\'s one-trip candidate: shaped at the end of the warm bulk (as the ladder\'s shapeFirst).' },
  // ── A style's optional cold and the readiness window ──
  { id: 'optionalCold', stage: 'cold',
    when: c => !c.isSourdough && !!c.busy && !!c.ferm && !(c.ferm.coldH > 0) && !!c.ferm.optionalColdH
      && (c.windowH ?? 0) > c.ferm.rtH + Math.round(c.ferm.rtH * .75),
    source: 'Roman tray and pan pizza take an overnight cold only with busy times and a window longer than the room plan (Bonci\'s teglia, Katie Parla: 12–24 h cold; Detroit-style pan, Alexandra Stafford: 24–48 h in the fridge).' },
  { id: 'eveningBefore', stage: 'window',
    when: c => !!c.styleKey && !OVERNIGHT_EXCLUDED.has(c.styleKey) && !!c.ferm && !c.ferm.coldHRequired
      && (c.ferm.coldH > 0 ? c.ferm.coldH : c.ferm.optionalColdH ?? 0) > 0,
    source: 'Weekday dinners: mixed the evening before and kept in the fridge through the working day (King Arthur\'s focaccia, refrigerated 12–72 h; Bouabsa\'s baguette, about 21 h in the fridge).' },
  // ── The final proof ──
  { id: 'styleAppret', stage: 'proof',
    when: c => !c.isSourdough && !!c.ferm?.shapedProofH24,
    source: 'A lean loaf\'s own apprêt at 24 °C (baguette 1.5 h, country, wholemeal and rye loaves 1.25 h): Hamelman; Grands Moulins de Paris; Bouabsa; King Arthur Pro.' },
  { id: 'trayProof', stage: 'proof',
    when: c => !hot(c) && !!TRAY_PROOF_AFTER_COLD_H[c.styleKey],
    source: 'A focaccia out of the fridge proofs in its tray at least 2 h (Alexandra Stafford, overnight refrigerator focaccia: 2–4 h in the pan after the fridge); so do the soft doughs shaped cold (America\'s Test Kitchen, no-knead brioche: 1½–2 h; King Arthur, brioche: 2½–3 h).' },
  // ── The sourdough solver ──
  { id: 'levainOneTripMix', stage: 'mix',
    when: c => c.scope === 'all',
    source: 'Simple levain: the nearest mix whose dough goes into the fridge once replaces a two-trip plan (round 11, owner decision 4).' },
];

const ROWS: Readonly<Record<string, ShapeRow>> = Object.fromEntries(PLAN_SHAPES.map(row => [row.id, row]));

/** Whether a row applies in this context. */
export function shapeAllowed(id: string, c: ShapeContext): boolean {
  const row = ROWS[id];
  if (!row) throw new Error(`Unknown plan shape ${id}`);
  return row.when(c);
}

/** The one-trip ladder's rows for a dough, in preference order: none for a bake under way ('off') or a style with no
 *  cold retard; with a shaped spell the baker chose, only the rows that keep it. */
export function ladderFor(c: ShapeContext): ShapeRow[] {
  if (c.scope === 'off' || !hasCold(c)) return [];
  return PLAN_SHAPES.filter(row => row.stage === 'ladder' && row.when(c) && (!c.shapedSpellChosen || !!row.keepsShapedSpell));
}

/** The optional overnight cold (hours) of a room-temperature style (roman, pan), else 0. */
export function optionalColdHours(c: ShapeContext): number {
  return shapeAllowed('optionalCold', c) ? c.ferm!.optionalColdH! : 0;
}

/** The weekday-dinner reach of a style (hours before the bake), or null where it takes none. */
export function eveningBeforeReachH(styleKey: string | undefined, d: { coldH: number; rtH: number; coldHRequired?: boolean; optionalColdH?: number }): number | null {
  if (!styleKey || !shapeAllowed('eveningBefore', { styleKey, ferm: d, kitchenTemp: 0, isSourdough: false })) return null;
  const coldH = d.coldH > 0 ? d.coldH : d.optionalColdH ?? 0;
  return Math.min(OVERNIGHT_FROM_H, 2 * coldH + d.rtH);
}

/** The least time out of the fridge before the bake (ms) of a style's shaped dough in this kitchen. */
export function trayProofAfterColdMs(c: ShapeContext): number {
  return shapeAllowed('trayProof', c) ? TRAY_PROOF_AFTER_COLD_H[c.styleKey] * 3600000 : 0;
}

/** The measures the selection judges a candidate with (utils.ts supplies them). */
export interface ShapeJudge {
  /** Hands-on steps the plan puts between 22:00 and 07:00 that the baker did not declare free. */
  night: (plan: ScheduleResult) => Set<string>;
  /** Clashes with busy times. */
  conflicts: (plan: ScheduleResult) => number;
  /** Fridge spells. */
  spells: (plan: ScheduleResult) => number;
  /** The room plan still calls for at least HOT_ROOM_MIN_IDY_PCT of instant yeast. */
  roomDoseOk: (plan: ScheduleResult) => boolean;
  /** Main's busy-time edges are active (rule E1's night guard): the ladder's clash-clearing rung is off. */
  mainEdges: () => boolean;
}

/** The one-trip ladder (21 Nov 2026 round 8, owner: "simplify for hot kitchen on short plan, especially for the Simple
 * protocol"). The engine's two-phase plan moved the dough in and out of the fridge twice. In table order, the first
 * shape that keeps what the plan promised (no new clash, no newly invalid preparation, no hands-on step newly between
 * 22:00 and 07:00): the room plan ('roomDose'), tried first and only on a plan with a fridge spell; then, on a plan
 * with two spells, the one-spell shapes. A plan with at most one spell that the room plan does not replace is returned
 * as is. A later rung replaces the first one that keeps those promises only when it clears a clash the first keeps
 * (round 21, rule E1), never with more night steps. */
export function selectLadderShape(plan: ScheduleResult, build: (shape: DoughShape) => ScheduleResult, ladder: readonly ShapeRow[], j: ShapeJudge): ScheduleResult {
  const night = j.night(plan);
  const keeps = (other: ScheduleResult) => (!other.preparationInvalid || !!plan.preparationInvalid)
    && j.conflicts(other) <= j.conflicts(plan)
    && [...j.night(other)].every(id => night.has(id));
  const spells = j.spells(plan);
  const roomRow = ladder.find(row => row.accept === 'roomDose');
  if (spells > 0 && roomRow) {
    const room = build(roomRow.shape!);
    if (room.totalColdHours === 0 && j.roomDoseOk(room) && keeps(room)) return room;
  }
  if (spells <= 1) return plan;
  let chosen: ScheduleResult | null = null;
  for (const row of ladder) {
    if (row.accept === 'roomDose') continue;
    const one = build(row.shape!);
    if (!(j.spells(one) === 1 && keeps(one) && (row.accept === 'oneSpell' || one.totalRTHours <= (plan.genericRTHours ?? plan.totalRTHours) + 0.25))) continue;
    if (row.accept === 'oneSpellFewerNight' && !(j.night(one).size + j.conflicts(one) < night.size + j.conflicts(plan))) continue;
    if (!chosen) chosen = one;
    else if (!j.mainEdges() && j.conflicts(one) < j.conflicts(chosen)
      && j.night(one).size <= j.night(chosen).size) chosen = one;
    if (!j.conflicts(chosen)) break;
  }
  return chosen ?? plan;
}

/** The style's own apprêt (baguette, the lean loaves), kept only where it keeps what the generic bound's plan
 *  promised: a room plan stays at room temperature, else the split cold, else the whole cold before shaping (within
 *  the style's bound), else the generic plan. */
export function styleBoundPlan(build: (mode: FinalProofMode) => ScheduleResult, boundH: () => number, j: ShapeJudge): { plan: ScheduleResult; mode: FinalProofMode } {
  const generic = build('generic');
  const night = j.night(generic);
  const keeps = (plan: ScheduleResult) => (!plan.preparationInvalid || generic.preparationInvalid)
    && j.conflicts(plan) <= j.conflicts(generic)
    && [...j.night(plan)].every(id => night.has(id));
  if (!(generic.totalColdHours > 0)) {
    const room = build('styleRoom');
    if (room.totalColdHours > 0 || !keeps(room)) return { plan: generic, mode: 'generic' };
    return { plan: { ...room, scheduleNote: generic.scheduleNote, finalProofBound: 'style' }, mode: 'styleRoom' };
  }
  const styled = build('style');
  if (styled.totalColdHours > 0 && keeps(styled)) return { plan: { ...styled, finalProofBound: 'style' }, mode: 'style' };
  const bulk = build('styleBulk');
  if (bulk.totalColdHours > 0 && keeps(bulk) && (+bulk.bakeStart - +bulk.finalProofStart) / 3600000 <= boundH() + 1e-9) return { plan: { ...bulk, finalProofBound: 'style' }, mode: 'styleBulk' };
  return { plan: generic, mode: 'generic' };
}

/** The style's plan keeps what main's plan promised (owner limits, round 7 and round 39): no newly invalid
 * preparation, no more clashes, no hands-on step between 22:00 and 07:00 that main has by day (in its final plan
 * and in its plan before the ladder, the round-7 test), and a room plan stays at room temperature. */
function keepsMainPlan(plan: ScheduleResult, main: ScheduleResult, mainBeforeLadder: ScheduleResult, j: ShapeJudge): boolean {
  const night = new Set([...j.night(main), ...j.night(mainBeforeLadder)]);
  return (!plan.preparationInvalid || !!main.preparationInvalid)
    && j.conflicts(plan) <= j.conflicts(main)
    && [...j.night(plan)].every(id => night.has(id))
    && (main.totalColdHours > 0 || !(plan.totalColdHours > 0))
    && j.spells(plan) <= j.spells(main);
}

/** What buildSchedule hands the selection beyond the row context. */
export interface ShapeRequest extends ShapeContext {
  /** An entered amount timed at room temperature (PlanShape `room`). */
  enteredRoom: boolean;
  /** An entered amount's one-trip candidate (PlanShape `oneTrip`). */
  enteredOneTrip: boolean;
  /** The window is no longer than the same-day levain plan's (only read for a levain plan). */
  sameDayFits: () => boolean;
  /** TRIAL: the shaping decided by the busy times alone (selectBlockerShape). */
  blockerShape?: (engine: ScheduleResult, j: ShapeJudge) => ScheduleResult;
  /** The style's apprêt bound after the fridge, hours (styleMaxFinalProofHours). */
  styleBoundH: () => number;
}

/** The one selection path of buildSchedule: which shape a plan takes, in this order. (1) An entered amount at room
 *  temperature. (2) A levain window no longer than the same-day plan's. (3) An entered amount's one-trip candidate.
 *  (4) The engine's plan, with the style's own apprêt where the style has one, then the one-trip ladder; a style
 *  apprêt plan is kept only where it keeps what main's final plan promised (round 39), except ROUND7_APPRET_STYLES. */
export function selectPlanShape(c: ShapeRequest, build: (mode: FinalProofMode, shape?: DoughShape) => ScheduleResult, j: ShapeJudge): ScheduleResult {
  const plan = selectPlanShapeCore(c, build, j);
  if (!plan.shortColdSpell) return plan;
  const { shortColdSpell, ...marked } = plan; void shortColdSpell;
  return shapeAllowed('levainShortCold', c) ? levainShortColdPlan(marked, () => build('style', 'room'), j) : marked;
}

/** Round 61e (item 4, owner 14 Dec 2026): a levain plan's short fridge spell (ScheduleResult.shortColdSpell: under
 *  SHORT_COLD_SPELL_MAX_H + 15 min, set by the window, bridging no busy time; Dana's "Fridge 1 h 15, then out 5 h" for a
 *  6:45pm bake, 30 % levain) is dropped as a yeast dough's is: the room plan (no fridge, shaped at the end of the bulk,
 *  the room proof) replaces it when (1) the levain bulk is not cut short (at least the plan's warm bulk, 8 min of
 *  rounding), (2) the bulk gains no more warm time than the plan held, its fridge time included, and at most
 *  LEVAIN_BULK_STRETCH_MAX of its modelled length (the starter % is not re-dosed to it), and (3) it keeps what the plan promised: no new clash, no newly
 *  invalid preparation, no hands-on step newly between 22:00 and 07:00. Else the plan with its spell stands. */
export function levainShortColdPlan(plan: ScheduleResult, buildRoom: () => ScheduleResult, j: ShapeJudge): ScheduleResult {
  const room = buildRoom();
  const night = j.night(plan);
  const bulkFits = room.bulkFermHours >= plan.bulkFermHours - 8 / 60
    && room.bulkFermHours <= plan.bulkFermHours + Math.min(plan.totalColdHours + 0.25, plan.bulkFermHours * LEVAIN_BULK_STRETCH_MAX);
  const keeps = (!room.preparationInvalid || !!plan.preparationInvalid)
    && j.conflicts(room) <= j.conflicts(plan)
    && [...j.night(room)].every(id => night.has(id));
  return room.totalColdHours === 0 && bulkFits && keeps ? room : plan;
}

/** TRIAL (29 Dec 2026, owner; not to be merged without his yes): the yeast doughs whose shaping follows the baker's busy
 *  times alone, in Simple and Custom, whatever the preferment. */
export const BLOCKER_SHAPED: ReadonlySet<string> = new Set(['neapolitan', 'contemporary']);
/** How a blocker-shaped plan is built: the first rise cut to `bulkH` (null: the style's own), the shaping at the first
 *  free moment after the whole dough went into the fridge. */
export interface BlockerBuild { shape: DoughShape; bulkH: number | null; firstFree: boolean }
/** Shape at the end of the first rise when nothing blocks it (one fridge trip); else the whole dough in the fridge and
 *  shaping at the first free moment after the busy time: the balls stay out when the bake is within their own time out
 *  (`maxOutH`), else go back in. The first rise is cut only when neither fits, by as little as clears the clash and never
 *  under `minBulkH`. No clock time decides: only the busy times. */
export function selectBlockerShape(engine: ScheduleResult, build: (b: BlockerBuild) => ScheduleResult, o: { bakeAt: number; maxOutH: number; minOutH: number; fullBulkH: number; minBulkH: number; longestBulkH: number; shortSpellH: number; mayCut: boolean; keepShapedSpell: boolean }, j: ShapeJudge): ScheduleResult {
  if (!(j.spells(engine) > 0)) return engine;
  const ok = (p: ScheduleResult) => !p.preparationInvalid && j.spells(p) > 0 && !j.conflicts(p);
  const at = (bulkH: number | null): ScheduleResult | null => {
    // A short interruption: the dough waits on the counter, within the published first rise (`longestBulkH`), rather than
    // go into the fridge and out again.
    for (let h = bulkH; ; h = (h ?? o.fullBulkH) + .25) {
      if (h !== null && h > (bulkH ?? o.longestBulkH) + 1e-9) break;
      const one = build({ shape: 'shapeFirst', bulkH: h, firstFree: false });
      if (ok(one) && j.spells(one) === 1) return one;
      if (bulkH !== null) break;
    }
    const two = build({ shape: 'engine', bulkH, firstFree: true });
    const outH = (o.bakeAt - +two.divideBallTime) / 3600000;
    if (!o.keepShapedSpell && outH <= o.maxOutH && outH >= o.minOutH) {
      const stay = build({ shape: 'bulkCold', bulkH, firstFree: true });
      if (ok(stay) && Math.abs(+stay.divideBallTime - +two.divideBallTime) < 60000) return stay;
    }
    // A second fridge stay too short to serve (the engine's own limit, America's Test Kitchen: 4 to 24 h after balling):
    // the whole dough stays in and is shaped when the balls would have come out.
    const backH = two.coldRetard2Start && two.coldRetard2End ? (+two.coldRetard2End - +two.coldRetard2Start) / 3600000 : 0;
    if (!o.keepShapedSpell && backH > 0 && backH < o.shortSpellH) {
      const late = build({ shape: 'bulkCold', bulkH, firstFree: false });
      if (ok(late) && j.spells(late) === 1) return late;
    }
    return ok(two) ? two : null;
  };
  const full = at(null);
  if (full) return full;
  if (o.mayCut) for (let h = o.fullBulkH - .25; h >= o.minBulkH - 1e-9; h -= .25) { const cut = at(h); if (cut) return cut; }
  // Nothing clears every busy time: the plan with the fewest clashes, one trip first.
  const all = [build({ shape: 'shapeFirst', bulkH: null, firstFree: false }), build({ shape: 'engine', bulkH: null, firstFree: true }), engine].filter(p => !p.preparationInvalid && j.spells(p) > 0);
  return all.length ? all.reduce((a, b) => j.conflicts(b) < j.conflicts(a) ? b : a) : engine;
}

function selectPlanShapeCore(c: ShapeRequest, build: (mode: FinalProofMode, shape?: DoughShape) => ScheduleResult, j: ShapeJudge): ScheduleResult {
  const ferm = c.ferm;
  if (c.enteredRoom && shapeAllowed('enteredRoom', c)) {
    const room = build('style', 'room');
    return ferm?.shapedProofH24 ? { ...room, finalProofBound: 'style' } : room;
  }
  // Cold-retard plans start at least 10 h before the bake (the solver's dough window), so no plan they make changes.
  if (c.isSourdough && c.sameDayFits()) return build('style', 'sameDay');
  if (c.blockerShape) { const room = shapeAllowed('hotRoom', c) && !c.shapedSpellChosen ? selectLadderShape(build('style'), s => build('style', s), ladderFor(c).filter(r => r.accept === 'roomDose'), j) : null;
    return room && !(room.totalColdHours > 0) ? room : c.blockerShape(build('style'), j); }
  const ladder = ladderFor(c);
  const styleBound = () => styleBoundPlan(mode => build(mode), c.styleBoundH, j);
  if (c.enteredOneTrip && shapeAllowed('enteredOneTrip', c)) {
    const mode: FinalProofMode = ferm!.shapedProofH24 ? styleBound().mode : 'style';
    const one = build(mode, 'shapeFirst');
    if (j.spells(one) === 1) return mode === 'generic' || !ferm!.shapedProofH24 ? one : { ...one, finalProofBound: 'style' };
  }
  if (!shapeAllowed('styleAppret', c)) {
    const plan = build('style');
    return ladder.length ? selectLadderShape(plan, shape => build('style', shape), ladder, j) : plan;
  }
  const chosen = styleBound();
  if (!ladder.length) return chosen.plan;
  const styled = selectLadderShape(chosen.plan, shape => {
    const plan = build(chosen.mode, shape);
    return chosen.mode === 'generic' ? plan : { ...plan, finalProofBound: 'style' };
  }, ladder, j);
  if (chosen.mode === 'generic' || ROUND7_APPRET_STYLES.has(c.styleKey)) return styled;
  const generic = build('generic');
  const main = selectLadderShape(generic, shape => build('generic', shape), ladder, j);
  return keepsMainPlan(styled, main, generic, j) ? styled : main;
}

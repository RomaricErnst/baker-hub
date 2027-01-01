// Round 113: ONE rule for a late step and a moved bake (CLAUDE.md, "Late steps and moved bakes"). Every way in uses it:
// "Done just now", "Not yet" then "Start now", "Different time?", "Reset remaining times" and Adjust timing's bake time.
//  R1  the plan depends on what the baker recorded (which step, when), the bake time and the inputs, never on the button;
//  R2  the past is fixed: no step up to the last one done is moved, renamed, added or removed, none appears in the past;
//  R3  a bake moved and moved back gives the previous plan exactly: every move is built from the plan recorded, not from
//      the last move, and what is shown, checked and applied is one plan;
//  R4  dinner first: the planned bake while it works, else the nearest later one, never an earlier one;
//  R5  the advice never contradicts the change just made;
//  R6  a mix ticked before its planned end (plus 15 minutes) is on time.
// Pure: the plans, the readiness band and the night rule are the caller's (`check`, `build`, `judge`). Nothing here is
// recorded by the clock, and nothing gates a section.
import type { PlanShape } from '../utils';
import { RECORDED_ON_PLAN_MS } from './bakeExecution';
import { findLaterBakeStartingNow } from './startNow';
import { BULK_RETARD_MIN_SHARE } from './planShapes';

const Q = 900000, HOUR = 3600000, MINUTE = 60000;

/** What the baker had before a record: undoing it gives this plan back, changing its time starts from it again. */
export interface PlanPoint { mix: number; bake: number; prefH: number; extra: number; shape?: PlanShape }
/** The plan after a recorded mix, saved with the bake. `shape` holds while the plan is this one (`remainingShape`). */
export interface RemainingPlan {
  /** The inputs it was made for; never the clock. */
  key: string;
  mix: number; bake: number; shape?: PlanShape;
  /** The dough is mixed: `shape` is the plan's. Before the mix (a preferment recorded) the plan's own derivation gives it. */
  mixed?: true;
  /** The plan the bake moves are built from (R3): the one on screen at the first move after the mix. */
  base?: { bake: number; extra: number; shape?: PlanShape; /** Round 115: made with the longer bulk. */ long?: true };
  before?: { pref?: PlanPoint; mix?: PlanPoint };
  /** Round 123: the balls went back in the fridge for this bake, to come out this many minutes before it: a bake moved
   *  again keeps that time out (it went back to the first plan's, 45 minutes longer on balls already warmed once). */
  backLead?: number;
  /** Round 124: hours those balls had already been out before going back: their limit out of the fridge is one, not a new one. */
  backUsedH?: number;
  /** Round 146 (Paolo: 1.6 g weighed, 1.7 g once dinner moved): the recipe of a dough mixed but never recorded as mixed, kept
   *  as it was weighed through a moved bake. */
  weighed?: unknown;
  /** The bake time the baker chose since, if they moved it. */
  asked?: number;
}

/** A start is recorded on the clock the plan is shown on, so its step adds up: a mix on the quarter hour (tapped at
 *  7:10pm: "7:15pm · 45 min", rest until 7:45pm, rise from 8:00pm; it read 30 min), a poolish or biga on five minutes. */
export function startedAt(now: number, step: 'preferment' | 'mix'): number {
  return step === 'mix' ? Math.round(now / Q) * Q : Math.floor(now / 300000) * 300000;
}

/** R6: how long after its start a step is still on time. The mix's start is its first action (an autolyse included). */
export function onTimeMs(mixH?: number, autolyseH = 0): number {
  return RECORDED_ON_PLAN_MS + (mixH === undefined ? 0 : Math.round((mixH + autolyseH) * HOUR));
}

/** Round 149 (owner, 1 Jan 2027; Erik: a rye mixed 75 min late kept its bake with 5 minutes of first rise for the 1 h 30
 *  planned): a sourdough mixed late keeps its bake only while its first rise keeps three quarters of the planned one (the
 *  share `coolBulkPreferenceG` keeps too), or half of it where the rise goes on in the fridge before the shaping (the
 *  engine's own half, `BULK_RETARD_MIN_SHARE`). A yeast dough is judged by the yeast in the bowl (`recordedYeastFits`). */
export const LATE_BULK_SHARE = 0.75;
type FirstRise = { bulkFermHours: number; coldRetard1Start?: Date | null };
export const firstRiseKept = (planned: FirstRise | null | undefined, next: FirstRise): boolean =>
  !planned || next.bulkFermHours >= planned.bulkFermHours * (next.coldRetard1Start ? BULK_RETARD_MIN_SHARE : LATE_BULK_SHARE) - 1 / 60;

type Action = { id: string; at: Date };
type Nights = { steps: number; wakeUps: number };
/** `ok`: the plan works. `early`: it does not because the dough is ready before the bake (a later bake cannot help). */
export interface PlanCheck { ok: boolean; early?: boolean; actions: Action[] }
export interface RemainingInput {
  step: 'preferment' | 'mix';
  /** When the step was done, or is being started. */
  at: number;
  planned: { mix: number; bake: number };
  /** The planned dough's own length, mix to bake: what a later bake keeps nearest. */
  doughMs: number;
  /** The preferment's own window in hours (step 'preferment'). */
  prefWindow: { min: number; max: number } | null;
  check: (mix: Date, bake: Date) => PlanCheck | null;
  nights: (actions: Action[]) => Nights;
  allowedNights: Nights;
  /** Round 117 (F1): with no plan clear of new night steps, the nearest bake that has one (the "Not yet" card names them). */
  lastResort?: boolean;
}
export interface RemainingAnswer { mix: number; bake: number; sameBake: boolean; ok: boolean }

/** R1 and R4: the rest of the plan from a preferment or a mix done (or started) at `at`. Null: no plan within two days. */
export function remainingPlan(o: RemainingInput): RemainingAnswer | null {
  const { at, planned } = o, bake = new Date(planned.bake);
  const allowed = (actions: Action[]) => { const n = o.nights(actions); return n.steps <= o.allowedNights.steps && n.wakeUps <= o.allowedNights.wakeUps; };
  if (o.step === 'mix') {
    const kept = o.check(new Date(at), bake);
    if (kept?.ok || kept?.early) return { mix: at, bake: planned.bake, sameBake: true, ok: !!kept.ok };
  } else {
    if (planned.mix >= at - MINUTE && o.check(new Date(planned.mix), bake)?.ok) return { mix: planned.mix, bake: planned.bake, sameBake: true, ok: true };
    // The bake kept: the mix nearest the planned one inside the preferment's window, with no more night steps.
    let best: number | null = null;
    if (o.prefWindow) for (let h = o.prefWindow.min; h <= o.prefWindow.max + 1e-9; h += 0.25) {
      const mix = Math.ceil((at + h * HOUR) / Q) * Q;
      if (mix >= planned.bake || best !== null && Math.abs(mix - planned.mix) >= Math.abs(best - planned.mix)) continue;
      const r = o.check(new Date(mix), bake);
      if (r?.ok && allowed(r.actions)) best = mix;
    }
    if (best !== null) return { mix: best, bake: planned.bake, sameBake: true, ok: true };
  }
  // The nearest later bake, under the bake-time search's night rule; then once more with the step itself set aside (the
  // baker is doing it now, at night by their own choice).
  const itself = (a: Action) => Math.abs(+a.at - at) <= MINUTE && ['preferment', 'mix', 'autolyse'].includes(a.id);
  const search = (nights: (actions: Action[]) => Nights) => findLaterBakeStartingNow({ at, plannedBake: planned.bake, doughMs: o.doughMs, prefWindow: o.step === 'mix' ? null : o.prefWindow,
    check: (mix, later) => { const r = o.check(mix, later); return r ? { valid: r.ok, actions: r.actions } : null; }, nights, allowedNights: o.allowedNights, budgetMs: 1000 });
  const later = search(o.nights) ?? search(actions => o.nights(actions.filter(a => !itself(a)))) ?? (o.lastResort ? search(() => ({ steps: 0, wakeUps: 0 })) : null);
  return later ? { ...later, sameBake: false, ok: true } : null;
}

// Round 125 (Mei: the oven on, a bake moved to 7:25pm refused, 7:15pm taken): a preheat is planned on the quarter hour, so one
// already on stays the same step within a quarter.
const same = (a: Action, b: Action) => a.id === b.id && Math.abs(+a.at - +b.at) <= (a.id === 'preheat' ? 15 : 1) * MINUTE;
/** R2: `next` leaves the past of `old` as it is. Up to the last step done every step keeps its place and none is new; a
 *  step not done may still move, to a time still to come. Null: it holds; else which half does not. */
export function pastBroken(old: readonly Action[], next: readonly Action[], done: readonly number[], now: number): 'done' | 'past' | null {
  const last = done.length ? Math.max(...done) + MINUTE : -Infinity;
  const steps = (list: readonly Action[]) => list.filter(a => a.id !== 'bake');
  if (steps(old).some(a => +a.at <= last && !next.some(n => same(a, n)))) return 'done';
  if (steps(next).some(a => +a.at <= last && !old.some(n => same(a, n)))) return 'done';
  if (steps(next).some(a => +a.at < now - MINUTE && !old.some(n => same(a, n)))) return 'past';
  return null;
}

export interface BakeMoveChoice { shape?: PlanShape; extra: number }
export type BakeMove<P> = { ok: true; plan: P; fine: boolean } & BakeMoveChoice | { ok: false; why: 'done' | 'past' };
/** R3: the plan for a bake moved after the mix. `choices` in order: the recorded plan's own shape, then the ways to keep a
 *  take-out or a preheat already done. The first that leaves the past alone and works is the plan; else the first that
 *  leaves the past alone. The caller shows, checks and applies this very plan. */
export function moveBake<P extends { availabilityActions?: Action[] }>(o: { old: readonly Action[]; done: readonly number[]; now: number;
  choices: readonly BakeMoveChoice[]; build: (choice: BakeMoveChoice) => P | null; fine: (plan: P) => boolean }): BakeMove<P> {
  let held: BakeMove<P> | null = null, why: 'done' | 'past' = 'past';
  for (const choice of o.choices) {
    const plan = o.build(choice);
    if (!plan) continue;
    const broken = pastBroken(o.old, plan.availabilityActions ?? [], o.done, o.now);
    if (broken) { if (broken === 'done') why = 'done'; continue; }
    const move: BakeMove<P> = { ok: true, plan, fine: o.fine(plan), ...choice };
    if (move.ok && move.fine) return move;
    held ??= move;
  }
  return held ?? { ok: false, why };
}

/** The ways to build a moved bake: the recorded plan's shape first, then with a take-out done (or due) kept at its time,
 *  and a preheat done kept by a longer one. */
export function bakeMoveChoices(o: { base: { extra: number; shape?: PlanShape }; bake: number; now: number; done: readonly number[]; old: readonly Action[]; preheatMin: number }): BakeMoveChoice[] {
  const last = o.done.length ? Math.max(...o.done) + MINUTE : -Infinity;
  const exit = o.old.filter(a => a.id.startsWith('cold-out')).pop(), preheat = o.old.find(a => a.id === 'preheat');
  const kept = (at: Date) => Math.max(0, (o.bake - +at) / MINUTE - o.preheatMin);
  // Done, a preheat stays; due and not ticked (the oven may well be on), it stays only when it cannot be still to come.
  const extras = !preheat || +preheat.at > Math.max(last, o.now) ? [o.base.extra] : +preheat.at <= last ? [kept(preheat.at)] : [o.base.extra, kept(preheat.at)];
  const shapes: (PlanShape | undefined)[] = [o.base.shape, ...(exit && +exit.at <= Math.max(last, o.now) ? [Math.round((o.bake - +exit.at) / MINUTE)] : [])];
  return extras.flatMap(extra => shapes.map(shape => ({ ...(shape !== undefined ? { shape } : {}), extra })));
}

/** Round 149 (owner, 1 Jan 2027): how far a take-out still to come moves with a bake moved by `by` ms while the steps done stay
 *  (`holdForBake`): the same, so the dough keeps the rise its yeast was weighed for and the fridge takes the difference; else
 *  the nearest to it, by the quarter hour, that is still ahead, free, and an hour or more before the bake. */
export function exitMove(o: { exit: number; by: number; bake: number; now: number; busy: (at: number) => boolean }): number {
  const step = o.by > 0 ? -Q : Q;
  for (let move = o.by; o.by > 0 ? move > 0 : move < 0; move += step) { const at = o.exit + move; if (at > o.now && o.bake - at >= HOUR && !o.busy(at)) return move; }
  return 0;
}

/** R5: what is said when the yeast in the bowl is outside the band of the plan on screen. Null: nothing (the balls are
 *  still good to stretch at the bake by the app's own limit, said on the same page). Never "bake earlier". */
export function doughAdvice(o: { verdict: 'early' | 'late' | 'none'; moved: 'earlier' | 'later' | null; ballsGoodUntil: number | null; bake: number }, fr: boolean): string | null {
  if (o.verdict === 'early') {
    if (o.ballsGoodUntil !== null && o.ballsGoodUntil >= o.bake) return null;
    return fr ? 'La pâte sera prête avant l’heure de cuisson\u00a0: surveillez-la plus tôt.' : 'The dough will be ready before the bake time: check it earlier.';
  }
  if (o.verdict === 'late') return o.moved === 'earlier'
    ? (fr ? 'La pâte aura besoin de plus de temps que cette heure n’en laisse.' : 'The dough will need more time than this bake leaves.')
    : (fr ? 'La pâte aura besoin de plus de temps\u00a0: retardez la cuisson.' : 'The dough will need more time: move the bake later.');
  return fr ? 'Les étapes restantes ne tiennent plus avant la cuisson\u00a0: retardez la cuisson.' : 'The remaining steps no longer fit before the bake: move the bake later.';
}

/** The saved shape while the plan on screen is the one it was applied to. */
export function remainingShape(saved: RemainingPlan | null | undefined, key: string | null, mix: number, bake: number): { shape?: PlanShape } | null {
  return saved?.mixed && key !== null && saved.key === key && saved.mix === mix && saved.bake === bake ? { shape: saved.shape } : null;
}

export function normalizeRemainingPlan(value: unknown): RemainingPlan | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as RemainingPlan;
  const point = (p: PlanPoint | undefined) => p === undefined || !!p && [p.mix, p.bake, p.prefH, p.extra].every(Number.isFinite);
  if (typeof v.key !== 'string' || !Number.isFinite(v.mix) || !Number.isFinite(v.bake)) return null;
  if (v.base !== undefined && !(v.base && Number.isFinite(v.base.bake) && Number.isFinite(v.base.extra))) return null;
  if (v.before !== undefined && !(v.before && point(v.before.pref) && point(v.before.mix))) return null;
  if (v.asked !== undefined && !Number.isFinite(v.asked)) return null;
  if (v.backLead !== undefined && !Number.isFinite(v.backLead)) return null;
  if (v.backUsedH !== undefined && !Number.isFinite(v.backUsedH)) return null;
  return v;
}

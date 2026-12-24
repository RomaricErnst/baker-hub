// Round 31, item 7 (blind review P3: a "Traditional pizza oven" got a 45-min preheat while its step said to follow the
// oven's own heat-up). A masonry or wood-fired oven needs about an hour and a half: Texas Oven Co., "Time to Heat a
// Wood-fired Pizza Oven": "On average it takes an hour and a half for the oven to reach 900 to 1000 degree".
// The longer fire moves the Preheat step alone (as a longer preheat chosen on the plan does, round 4): the dough is
// planned with the oven's own figure, so no dough step moves. The fire starts earlier only where that adds no clash with
// a busy time and no hands-on step between 22:00 and 07:00 the baker did not declare free (rule D4): there it starts at
// the latest free quarter hour, as the 45-min preheat would.
import type { AvailabilityBlock, ScheduleResult } from '../utils';
import { BREAD_STYLES } from '../data';
import { getBreadProtocol } from './breadProfiles';
import { findAvailabilityConflicts, newNightHandsOn } from './scheduleAvailability';

export const TRADITIONAL_OVEN_PREHEAT_MIN = 90;

/** A built-in brick or stone oven: the bread wood-fired oven, or the pizza oven built as masonry. */
export function isTraditionalOven(ovenType: string | null | undefined, construction: string | null | undefined): boolean {
  return ovenType === 'wood_fired' || (ovenType === 'pizza_oven' && construction === 'masonry');
}

/** The minutes the fire starts before the oven's own preheat: up to the 90-min total, on the quarter grid, never
 *  into a busy time or an undeclared night the oven's own start was not in. */
export function traditionalPreheatExtraMin(bake: Date, blocks: AvailabilityBlock[], baseMin: number): number {
  const want = Math.max(0, TRADITIONAL_OVEN_PREHEAT_MIN - baseMin);
  if (!want || !Number.isFinite(+bake)) return 0;
  const at = (extra: number) => [{ id: 'preheat', at: new Date(+bake - (baseMin + extra) * 60000) }];
  const clashes = (extra: number) => findAvailabilityConflicts(at(extra), blocks).length;
  const night = (extra: number) => newNightHandsOn(at(extra), blocks).length;
  const c0 = clashes(0), n0 = night(0);
  for (let extra = Math.ceil(want / 15) * 15; extra > 0; extra -= 15) {
    if (clashes(extra) <= c0 && night(extra) <= n0) return extra;
  }
  return 0;
}

// Round 112 (B2, owner 24 Dec 2026): at 28 °C and above a shaped bread proofing at room temperature can be ready before
// its oven is. The oven is turned on one hour before the bake: the Preheat step alone moves, after the plan is made, so
// the dough is planned as before. It is not moved where that would add or remove a clash with a busy time or a night
// step (a plan is judged exactly as before), nor before the shaped pieces are proofing at room temperature.
export const HOT_PROOF_KITCHEN_C = 28, HOT_PROOF_PREHEAT_MIN = 60;
export function withHotProofPreheat(schedule: ScheduleResult, styleKey: string, kitchenTemp: number, blocks: AvailabilityBlock[]): ScheduleResult {
  if (!(kitchenTemp >= HOT_PROOF_KITCHEN_C) || !(styleKey in BREAD_STYLES) || schedule.doughMethod === 'unleavened') return schedule;
  if (getBreadProtocol(styleKey)?.cooking === 'griddle' || !schedule.preheatStart || !schedule.divideBallTime) return schedule;
  const at = +schedule.bakeStart - HOT_PROOF_PREHEAT_MIN * 60000, extraMin = (+schedule.preheatStart - at) / 60000;
  if (!(extraMin > 0)) return schedule;
  // The shaped pieces are out of the fridge and rising by then (never a bake from the fridge, nor an exit at the preheat).
  const out = schedule.coldRetard2End ?? schedule.coldRetardEnd;
  if (at < +schedule.divideBallTime + (schedule.divisionMinutes ?? 0) * 60000 || at < +schedule.finalProofStart || (out && at < +out)) return schedule;
  const step = (time: number) => [{ id: 'preheat', at: new Date(time) }];
  const judged = (time: number) => findAvailabilityConflicts(step(time), blocks).length + ':' + newNightHandsOn(step(time), blocks).length;
  if (judged(at) !== judged(+schedule.preheatStart)) return schedule;
  const actions = (schedule.availabilityActions ?? []).map(action => action.id === 'preheat' ? { ...action, at: new Date(at) } : action).sort((a, b) => +a.at - +b.at);
  return { ...schedule, preheatStart: new Date(at), hotPreheatExtraMin: extraMin, availabilityActions: actions, availabilityConflicts: findAvailabilityConflicts(actions, blocks) };
}

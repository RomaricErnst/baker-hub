// Round 31, item 7 (blind review P3: a "Traditional pizza oven" got a 45-min preheat while its step said to follow the
// oven's own heat-up). A masonry or wood-fired oven needs about an hour and a half: Texas Oven Co., "Time to Heat a
// Wood-fired Pizza Oven": "On average it takes an hour and a half for the oven to reach 900 to 1000 degree".
// The longer fire moves the Preheat step alone (as a longer preheat chosen on the plan does, round 4): the dough is
// planned with the oven's own figure, so no dough step moves. The fire starts earlier only where that adds no clash with
// a busy time and no hands-on step between 22:00 and 07:00 the baker did not declare free (rule D4): there it starts at
// the latest free quarter hour, as the 45-min preheat would.
import type { AvailabilityBlock } from '../utils';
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

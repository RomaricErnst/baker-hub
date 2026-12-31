import { buildSchedule, type PlanLadder } from '../utils';
import type { MixerType } from '../data';

/** Soft doughs whose rise after the fridge a busy time can cut (round 131). */
export const SOFT_RISE_STYLES = ['brioche', 'pain_mie', 'pain_viennois'];

/** Round 131, one rule since round 142 (the bake time's own line and the options of the "Before your recipe" sheet): the
 *  hours a plan leaves between the fridge and the oven when busy times cut them by more than a quarter, and the hours the
 *  same dough gets without them. Null: not a soft dough, no fridge, or nothing to say. It reads plans, it changes none. */
export function softRiseCut(o: { exit: Date | null | undefined; start: Date; bake: Date; styleKey: string; kitchenTemp: number; preheatMin: number; mixerType: MixerType; numItems: number | undefined; mixingBatches: number; planLadder: PlanLadder }): { outH: number; freeH: number } | null {
  if (!o.exit || !SOFT_RISE_STYLES.includes(o.styleKey)) return null;
  const free = buildSchedule(o.start, o.bake, [], o.kitchenTemp, o.preheatMin, o.mixerType, o.styleKey, o.numItems, o.mixingBatches, false, 1, undefined, o.planLadder);
  const freeExit = free.coldRetard2End ?? free.coldRetardEnd;
  const outH = (+o.bake - +o.exit) / 3600000, freeH = freeExit ? (+o.bake - +freeExit) / 3600000 : 0;
  return outH <= freeH * 0.75 ? { outH, freeH } : null;
}
/** « 45 min de pousse après le frigo ; 1 h 45 idéalement » / "45 min to rise after the fridge; 1 h 45 is ideal". */
export const softRiseWords = (outH: number, freeH: number, fr: boolean, hours: (h: number) => string): string =>
  fr ? `${hours(outH)} de pousse après le frigo\u00a0; ${hours(freeH)} idéalement` : `${hours(outH)} to rise after the fridge; ${hours(freeH)} is ideal`;

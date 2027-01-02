// Round 145 (owner, 1 Jan 2027, "yes" to the limits below): dinner moves later once a loaf or a tray is shaped. The dough may
// go back in the fridge only while it stays under 115 % of what it needs: a big piece cools slowly and goes on rising.
// Round 154 (owner, 2 Jan 2027, "Yes. Go ahead"): the same limit on the counter, where a tray could wait 3 h 20 more at 22 °C,
// and both read the whole dough's fermentation, from the mix (`beforeHeq`), not only what follows the shaping. The 15 % is a
// judgement, not a published number; the hours it gives follow the kitchen and the plan (about 1 h 30 more at 20 °C, 1 h at 30). Read with the yeast model along the piece's own temperature. Sources: King Arthur's hotline (a loaf just shaped or
// only partly risen can wait in the fridge), its guide to refrigerating dough (up to about 16 hours; above 27 °C the fridge may
// not cool it before it over-rises: the model's own path says the same), Nigella.com (an already risen loaf over-proofs).
// Pizza balls keep their own rule (`ballTimeOut`). Beyond the limit the words are: bake it as planned, warm it for dinner.
import { pathHeq, thermalTauH, type ThermalPhase } from './yeastModel';
import type { AvailabilityAction } from './scheduleAvailability';

export const MOVE_MAX_SHARE = 1.15, CHILL_BACK_MAX_SHARE = MOVE_MAX_SHARE;
/** Equivalent hours of a moved plan against those of the plan the dough was weighed for. */
export const overFermented = (heq: number, planned: number): boolean => Number.isFinite(heq) && planned > 0 && heq / planned > MOVE_MAX_SHARE + 1e-9;
/** Hours in the fridge: under one it does not cool, over sixteen King Arthur does not vouch for it. */
export const CHILL_BACK_MIN_H = 1, CHILL_BACK_MAX_H = 16;
const H = 3600000;
export interface ChillSpell { from: number; to: number }

/** The share of its fermentation the dough gets: what it had before `beforeHeq`, then from its shaping (or its way out of the
 *  fridge, when it was shaped cold). */
export function shapedRiseShare(o: { from: number; startC: number; plannedBake: number; planned: readonly ChillSpell[]; bake: number; chill: ChillSpell; kitchenTemp: number; fridgeTemp: number; massG: number; hydrationPct: number; /** Equivalent hours before `from`: both sides count them. */ beforeHeq?: number }): number {
  const tauH = thermalTauH(o.massG, o.hydrationPct);
  const heq = (end: number, cold: readonly ChillSpell[]) => {
    const cuts = [...new Set([o.from, end, ...cold.flatMap(c => [c.from, c.to])])].filter(t => t >= o.from && t <= end).sort((a, b) => a - b);
    const phases: ThermalPhase[] = cuts.slice(1).map((to, i) => ({ hours: (to - cuts[i]) / H, tauH,
      envC: cold.some(c => (to + cuts[i]) / 2 > c.from && (to + cuts[i]) / 2 < c.to) ? o.fridgeTemp : o.kitchenTemp }));
    return pathHeq(o.startC, phases).heq;
  };
  const before = o.beforeHeq ?? 0, need = before + heq(o.plannedBake, o.planned);
  return need > 0 ? (before + heq(o.bake, [...o.planned, o.chill])) / need : Infinity;
}

/** The fridge from now, and the time out that brings the rise nearest to the one it needs: a quarter hour before the bake or
 *  more, straight into the oven only when it must be. Null when every way over-rises it, or none is clear of `busy`. */
export function chillBack(o: Omit<Parameters<typeof shapedRiseShare>[0], 'chill'> & { now: number; busy?: (at: number) => boolean; earliestOut?: number }): { chill: ChillSpell; share: number } | null {
  if (!(o.now >= o.from) || o.bake <= o.plannedBake || o.planned.some(c => o.now >= c.from && o.now < c.to)) return null;
  const Q = 900000, last = Math.ceil(o.bake / Q) * Q - Q;
  let best: { chill: ChillSpell; share: number } | null = null;
  for (const to of [o.bake, ...Array.from({ length: Math.max(0, Math.floor((last - o.now) / Q) + 1) }, (_, i) => last - i * Q)]) {
    const hours = (to - o.now) / H;
    if (hours < CHILL_BACK_MIN_H || hours > CHILL_BACK_MAX_H || to < (o.earliestOut ?? -Infinity) || o.busy?.(to)) continue;
    const chill = { from: o.now, to }, share = shapedRiseShare({ ...o, chill });
    if (share <= CHILL_BACK_MAX_SHARE && (!best || Math.abs(share - 1) < Math.abs(best.share - 1) - 1e-9)) best = { chill, share };
  }
  return best;
}

export const chillOutTitle = (fr: boolean): string => fr ? 'Sortir la pâte du réfrigérateur' : 'Take the dough out of the fridge';
/** The plan's steps with the spell back in the fridge, for the line that says where the dough is. */
export function withChillActions(s: { availabilityActions?: AvailabilityAction[]; chill?: ChillSpell } | null | undefined): AvailabilityAction[] {
  const acts = s?.availabilityActions ?? [];
  return s?.chill ? [...acts, { id: 'cold-in-2', at: new Date(s.chill.from) }, { id: 'cold-out-2', at: new Date(s.chill.to) }].sort((a, b) => +a.at - +b.at) as AvailabilityAction[] : acts;
}

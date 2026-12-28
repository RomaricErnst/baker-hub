// How long a bake keeps the oven busy, and two bakes on one device that need the same oven at once
// (18 Nov 2026 retention round 3). Planning allowances, not measurements.
import { breadActiveCookMinutes } from './breadProfiles';
import { finishMinutesPerPizza } from './partyPacing';
import { breadOvenLoads, leanBreadMinutes, nextLoadMinutes } from './leanBreadBake';

const QUARTER = 15 * 60000;
const roundUpToQuarter = (ms: number) => Math.ceil(ms / QUARTER) * QUARTER;

/** Minutes from the first piece in to the last one out. Pizzas in a home oven bake one at a time
 *  (the guide's "about 8–12 min each", with a few minutes for the surface to reheat between two);
 *  a pizza oven takes a couple of minutes each; a loaf bake is about 45 min. */
export function ovenBusyMinutes(bakeType: string | null | undefined, styleKey: string | null | undefined, numItems: number, ovenType: string | null | undefined,
  /** Round 70 (4): a loaf's weight, for a Dutch oven baking its loaves one after the other. */
  itemWeightG?: number): number {
  const count = Math.max(1, Math.ceil(Number.isFinite(numItems) ? numItems : 1));
  const griddle = breadActiveCookMinutes(styleKey ?? '', count);
  if (griddle) return griddle;
  if (bakeType === 'pizza') {
    // Round 122 (p4, p7: the last pizza at 22h00 in the editor, 22h10 on the bake step): one sum, the pace line's own.
    return count * finishMinutesPerPizza(ovenType);
  }
  // Round 70 (4): one loaf per load in a Dutch oven: each load's longest bake and the pot's reheat between them.
  const next = itemWeightG && styleKey ? nextLoadMinutes(styleKey, itemWeightG, ovenType, count) : null;
  if (next) return (breadOvenLoads(styleKey, ovenType, count) - 1) * next + (leanBreadMinutes(styleKey!, itemWeightG!)?.[1] ?? 45);
  return 45;
}

/** When the last pizza comes out, on the 5-minute grid of `lastPizzaOut`; null when it is one short bake. */
export function bakeEndAt(bakeAt: number, busyMinutes: number): number | null {
  if (busyMinutes < 30) return null;
  return Math.round((bakeAt + busyMinutes * 60000) / 300000) * 300000;
}

/** When this bake frees the oven: the last piece out, on the plan's 15-minute grid (round 9 S6: "in the oven
 *  6:45pm–8:27pm"). Every oven window ends here, so the sheet, the clash and the next free slot agree. A saved
 *  end (session ovenTo, before 22 Nov 2026) is put on the grid the same way. */
export function ovenFreeAt(endMs: number): number {
  return roundUpToQuarter(endMs);
}
/** When this bake takes the oven (its preheat), on the same grid: earlier, never later. */
export function ovenTakenAt(startMs: number): number {
  return Math.floor(startMs / QUARTER) * QUARTER;
}
export function ovenUseEnd(bakeAt: number, busyMinutes: number): number {
  return ovenFreeAt(bakeAt + busyMinutes * 60000);
}

export interface OvenUse { id: string; from: number; to: number; ovenType: string | null; name?: string;
  /** How a sentence names it ("Les baguettes", from bakeSubject) and whether its verb is plural. */
  subject?: string; plural?: boolean }

/** "Les baguettes occupent le four de 9h15 à 10h45" / "The baguettes are in the oven 9:15–10:45am"
 *  (no full stop: the "Before your recipe" sheet joins it to a fridge-exit clause). */
export function ovenBusyClause(other: OvenUse, fr: boolean, at: (ms: number) => string): string {
  const subject = other.subject ?? other.name ?? (fr ? 'Votre autre fournée' : 'Your other bake');
  return fr ? `${subject} ${other.plural ? 'occupent' : 'occupe'} le four de ${at(other.from)} à ${at(other.to)}`
    : `${subject} ${other.plural ? 'are' : 'is'} in the oven ${at(other.from)}–${at(other.to)}`;
}

/** One oven at home: every home-oven setup (tray, stone, steel, Dutch oven) shares it; a pizza oven is its own. */
export function sameOven(a: string | null | undefined, b: string | null | undefined): boolean {
  const home = (oven: string | null | undefined) => !oven || oven.startsWith('home_oven') || oven === 'dutch_oven' || oven === 'steam_oven';
  return home(a) && home(b) ? true : a === b;
}

/** The other bake already using this oven during [from, to); edges exclusive, as busy blocks are. */
export function ovenClash(current: Omit<OvenUse, 'id'>, others: readonly OvenUse[]): OvenUse | null {
  return others.find(other => sameOven(current.ovenType, other.ovenType) && current.from < other.to && other.from < current.to) ?? null;
}

/** The shift (ms, later, on the 15-minute grid) after which this bake's oven time overlaps none of the others. */
export function nextFreeOvenShift(current: Omit<OvenUse, 'id'>, others: readonly OvenUse[]): number {
  let shift = 0;
  for (let guard = 0; guard < 48; guard++) {
    const clash = ovenClash({ ...current, from: current.from + shift, to: current.to + shift }, others);
    if (!clash) return shift;
    shift = roundUpToQuarter(clash.to - current.from);
  }
  return shift;
}

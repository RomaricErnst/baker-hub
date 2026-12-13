// Round 58 (2): the flour layer of the suggested hydration. A flour's water follows, in this order of confidence:
//   1. its measured water absorption (a Brabender farinograph figure from the mill's sheet, or from a named specialist's
//      own laboratory test), read against the reference flour of its type: what one flour drinks more or less than the
//      flour the style's water was written for;
//   2. its flour type (FLOUR_DATA.hydrationDelta), as before.
// No protein step: across mills protein does not predict absorption (round 57 research: pooled slope 0.09 points per
// 1 % protein, R² 0.00, mills 56–67 % at equal protein), so a protein estimate would move the water on noise.
// Only mill or specialist values are read (a catalogue estimate never is). No imports from '../data' (data.ts reads this).
import * as catalogueModule from '../../lib/flourCatalogue.json';
import type { FlourEntry } from '../../lib/flourDatabase';

const CATALOGUE: FlourEntry[] = (((catalogueModule as unknown as { default?: unknown }).default ?? catalogueModule) as unknown as FlourEntry[]);

/** The reference flour of each type, by its mill's farinograph absorption. The type's own water (hydrationDelta) is
 *  written for a flour like it, so a measured flour moves the water by how far it sits from it.
 *  - pizza 00: Caputo Pizzeria, 58–60 % (Caputo technical sheet), the classic Neapolitan flour;
 *  - bread flour: King Arthur Special Patent, 62 % ± 2 (King Arthur pro sheet, 2017);
 *  - all-purpose: King Arthur Sir Galahad, 59 % ± 2 (King Arthur pro sheet, 2017).
 *  Other types (manitoba, semolina, wholemeal, rye) have no published reference here and keep their type. */
export const ABSORPTION_REFERENCE: Readonly<Record<string, { pct: number; id: string }>> = {
  pizza00: { pct: 59, id: 'caputo_pizzeria' },
  bread: { pct: 62, id: 'ka_special_patent' },
  allpurpose: { pct: 59, id: 'ka_sir_galahad' },
};
/** At most 3 points either way: the mills' own tolerance is ±2 (King Arthur), laboratories differ by 1–3 points on the
 *  same flour (Caputo 00: 58–60 on the sheet, 61.6 in an importer's test), and the Neapolitan specification spans
 *  55–62 (Pizza Napoletana TSG, Regulation (EU) No 97/2010). Water follows absorption point for point: the farinograph
 *  absorption is the water that brings the dough to the same consistency (500 BU). */
export const ABSORPTION_CAP = 3;

const plain = (s: string) => s.replace(/[’‘]/g, "'").trim();
const sourced = (e: FlourEntry, field: string) => { const t = e.sourcing?.[field]?.tier; return t === 'mill' || t === 'specialist'; };

export function catalogueEntryByName(name: string | undefined | null): FlourEntry | undefined {
  if (!name) return undefined;
  const n = plain(name);
  return CATALOGUE.find(f => plain(`${f.brand} ${f.name}`) === n);
}

export type FlourWater = {
  /** Points of water added to the type's own value (0 when the flour sits on its reference). */
  points: number;
  entry: FlourEntry;
  /** The measured absorption (a range's middle) and the range as published. */
  pct: number; range?: [number, number];
  /** Read against: the type's reference, or the same laboratory's measure of Caputo Pizzeria. */
  referencePct: number;
  /** Round 59 (owner): false when the figure is not on the reference's moisture basis (or its basis is unknown): the
   *  absorption is said, the water stays the type's (points 0). */
  comparable: boolean;
  tier: 'mill' | 'specialist';
};

/** The absorption step for one named flour of a type (null: no measured absorption, the type alone sets the water). */
/** Round 59 (owner, 13 Dec 2026): two farinograph absorptions are compared only on the same moisture basis (an
 *  absorption read at 14 % moisture and one read "as is" can differ by a point or more for the same flour). The same
 *  basis holds when both figures state it alike (King Arthur's sheets: 14 % moisture basis, `absorptionBasis`), when
 *  they come from one mill's own sheets (a mill reports its whole range one way: Caputo against Caputo Pizzeria), or
 *  from one laboratory's own tests (`absorptionReference`: an importer against its own measure of Caputo Pizzeria).
 *  Otherwise, or where a basis is unknown, there is no adjustment: the type sets the water. */
export function sameAbsorptionBasis(entry: FlourEntry, refEntry: FlourEntry | undefined): boolean {
  if (typeof (entry as { absorptionReference?: { pct?: number } }).absorptionReference?.pct === 'number') return true;
  if (!refEntry) return false;
  if (entry.id === refEntry.id || entry.brand === refEntry.brand) return true;
  const basis = (e: FlourEntry) => (e as { absorptionBasis?: string }).absorptionBasis;
  return !!basis(entry) && basis(entry) === basis(refEntry);
}

export function flourWaterTerm(name: string | undefined | null, tile: string): FlourWater | null {
  const entry = catalogueEntryByName(name);
  const ref = ABSORPTION_REFERENCE[tile];
  if (!entry || !ref || typeof entry.absorptionPct !== 'number' || !sourced(entry, 'absorptionPct')) return null;
  const sameLab = (entry as { absorptionReference?: { pct?: number } }).absorptionReference?.pct;
  const referencePct = typeof sameLab === 'number' ? sameLab : ref.pct;
  const comparable = sameAbsorptionBasis(entry, CATALOGUE.find(f => f.id === ref.id));
  const raw = entry.absorptionPct - referencePct;
  const points = comparable ? Math.round(Math.max(-ABSORPTION_CAP, Math.min(ABSORPTION_CAP, raw))) || 0 : 0;
  const range = (entry as { absorptionRange?: [number, number] }).absorptionRange;
  return { points, entry, pct: entry.absorptionPct, range, referencePct, comparable, tier: entry.sourcing!.absorptionPct!.tier as 'mill' | 'specialist' };
}

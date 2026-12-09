// Round 55 (Montréal): one comparable strength for every flour of a blend, so the preferment takes the strongest.
// A W the bag, the baker or a product states is the flour's W. Any other white-wheat flour is read through ONE
// estimator from its protein (the catalogue's "~W" values are type guesses that did not compare: Robin Hood Best for
// Bread, 13.3 % protein, read W ~260 beside Caputo Pizzeria, 12.5 %, W ~270, so the 00 went into the poolish).
// Rye, wholemeal and semolina keep their type's W: protein does not say their strength.
import * as catalogueModule from '../../lib/flourCatalogue.json';
import type { FlourEntry } from '../../lib/flourDatabase';
import { FLOUR_DATA, W_TOLERANCE_FLOURS, wIsStated, type FlourKey, type WSource } from '../data';

/** The Italian millers' table pairing W with protein (W 90–160 ≈ 9–10.5 %, W 160–250 ≈ 10.5–12 %, W 250–310 ≈ 12–13 %,
 *  W 310–370 ≈ 13–15.5 %), read as straight lines between its bounds: a direction, not a measurement. */
// The catalogue itself, read the same way with or without default-import interop (the engine also runs in plain Node tests).
const CATALOGUE: FlourEntry[] = (((catalogueModule as unknown as { default?: unknown }).default ?? catalogueModule) as unknown as FlourEntry[]);
const PROTEIN_W: [number, number][] = [[9, 90], [10.5, 160], [12, 250], [13, 310], [15.5, 370]];
export function wFromProtein(protein: number): number {
  const pts = PROTEIN_W;
  if (protein <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    const [p1, w1] = pts[i];
    if (protein <= p1) { const [p0, w0] = pts[i - 1]; return Math.round(w0 + (w1 - w0) * (protein - p0) / (p1 - p0)); }
  }
  return pts[pts.length - 1][1];
}

/** The protein a named flour publishes or carries in the catalogue (null when unknown). */
export function catalogueProtein(name: string | undefined): number | null {
  if (!name) return null;
  // Round 57: one spelling of a brand (Bob's); a name saved with a curly apostrophe still finds its flour.
  const plain = (s: string) => s.replace(/[’‘]/g, "'").trim();
  const n = plain(name);
  const entry = CATALOGUE.find(f => plain(`${f.brand} ${f.name}`) === n);
  if (!entry) return null;
  if (typeof entry.protein === 'number' && Number.isFinite(entry.protein)) return entry.protein;
  if (entry.proteinRange) return (entry.proteinRange[0] + entry.proteinRange[1]) / 2;
  return null;
}

/** One flour's comparable strength (a W): stated W; else, for a white-wheat type, the W its protein reads on the one
 *  estimator; else the W on record, else the type's. */
export function comparableW(part: { key: FlourKey; w?: number; source?: WSource; name?: string; protein?: number | null }): number {
  if (wIsStated(part.source) && typeof part.w === 'number' && Number.isFinite(part.w) && part.w > 0) return part.w;
  if (W_TOLERANCE_FLOURS.has(part.key)) {
    const protein = typeof part.protein === 'number' && Number.isFinite(part.protein) ? part.protein : catalogueProtein(part.name);
    if (protein != null && protein > 0) return wFromProtein(protein);
  }
  return part.w ?? FLOUR_DATA[part.key]?.w ?? 0;
}

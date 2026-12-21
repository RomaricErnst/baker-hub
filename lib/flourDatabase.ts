import catalogue from './flourCatalogue.json';
import archived from './flourArchive.json';
import legacy from './flourLegacyCatalogue.json';
import provenance from './flourPhotoProvenance.json';

/** Published facts stay distinct from calculation estimates; null is unknown. */
export type FlourEntry = {
  id: string; brand: string; name: string; type: string; country: string;
  w: number | null; wPublished: boolean; protein: number | null;
  hydration: [number, number] | null; bestFor: string[]; crowdFavourite: string[];
  note: string; bagImage: string; logo: string | null;
  proteinPublished?: boolean; hydrationPublished?: boolean;
  proteinRange?: [number, number]; proteinRangePublished?: boolean;
  proteinSpec?: {operator: string; value?: number; min?: number; max?: number; published?: boolean};
  wRange?: [number, number]; wRangePublished?: boolean; wApproximate?: boolean;
  manufacturerType?: string; catalogStatus?: string; bagImageSource?: string;
  verification?: {status?: string; fields?: string[]; source?: string; checked?: string};
  specificationNote?: {en: string; fr: string; enShort?: string; frShort?: string};
  // Round 57a (data only; no engine reads these yet). Each value below carries its evidence in `sourcing[field]`.
  /** Alveograph P/L range as published. */
  plRange?: [number, number];
  /** Farinograph water absorption, % (the mill's lab figure, not a recipe hydration). */
  absorptionPct?: number;
  /** Water of the mill's own test recipe, % of flour (e.g. a fiche technique's 700 g ± 20 g per kg). */
  millRecipeHydration?: [number, number];
  /** Published fermentation hours: room temperature, cold (about 4 °C), or total when the sheet does not split them. */
  riseRoomH?: [number, number]; riseColdH?: [number, number]; riseTotalH?: [number, number];
  /** Uses the miller (or a specialist source) names: neapolitan, contemporary, pan, focaccia, newyork, bread,
   *  baguette_tradition, viennoiserie, biga, poolish, sourdough, direct, indirect, short_ferment, medium_ferment,
   *  long_ferment, high_hydration, … */
  usesPublished?: string[];
  /** Preferment suitability, only where a source names it. */
  preferments?: {biga?: boolean; poolish?: boolean};
  /** Evidence per value. tier: 'mill' (the mill's own page or technical sheet), 'specialist' (a named, credible
   *  specialist source: official importer sheet, AVPN, regulatory specification, book with page), 'provisional'
   *  (no source: a catalogue estimate). Only 'mill' and 'specialist' values may drive the engine. When a specialist
   *  source disagrees with the mill, the mill's value is kept and the other is recorded in `other`. */
  sourcing?: Record<string, FlourValueSource>;
  /** Round 89: other names the same flour is sold under ("Cuoco" for Caputo Saccorosso): found by search and the scan. */
  aliases?: string[];
  [key: string]: unknown;
};
export type FlourValueSource = {
  /** Round 89 (owner decision 3): 'importer' and 'retailer' are rise hours from a seller that cites no mill sheet. They
   *  are shown in Details with their origin and are never published (no green, never a "mill" figure). */
  tier: 'mill' | 'specialist' | 'provisional' | 'importer' | 'retailer';
  sources?: string[]; checked?: string; quote?: string; sourceKind?: string; note?: string;
  /** Round 89: the mill's own sheet as its distributor quotes it (Petra's, via Marchi SpA). */
  via?: 'distributor';
  /** Round 89: the temperature a seller's hours are given at, and whether they were given in days. */
  tempC?: [number, number]; unit?: 'days';
  other?: {field?: string; value: unknown; tier: 'mill' | 'specialist'; source: string; quote?: string; note?: string;
    /** Round 87: the other statement in a few words, for Details ("long-rising doughs"). */
    phrase?: {en: string; fr: string}}[];
};
export const FLOUR_DB = catalogue as unknown as FlourEntry[];
/** Round 57 (2): the W a product's mill (or a named specialist source) publishes, read as the flour's stated W:
 *  a published range reads as its middle (Caputo, Petra, Pasini…), else a published single value. A catalogue
 *  estimate (tier 'provisional') is no stated W: null. One rule for every product; it sets fermentation only
 *  (flourTolerance), never hydration (that follows the flour type). */
export function publishedW(entry: Pick<FlourEntry, 'w' | 'wRange' | 'sourcing'>): number | null {
  const sourced = (field: string) => { const t = entry.sourcing?.[field]?.tier; return t === 'mill' || t === 'specialist'; };
  if (entry.wRange && sourced('wRange')) return Math.round((entry.wRange[0] + entry.wRange[1]) / 2);
  if (typeof entry.w === 'number' && entry.w > 0 && sourced('w')) return entry.w;
  return null;
}
export const FLOUR_ARCHIVE = archived as unknown as FlourEntry[];
/** Round 89 (owner decision 5): products folded into another (`lib/flourAliases.ts`): Caputo Cuoco → Caputo Saccorosso. */
export { FLOUR_ID_ALIASES, migrateFlourName, migrateFlourBlend } from './flourAliases';
import { FLOUR_ID_ALIASES } from './flourAliases';
const keptId = (id: string) => FLOUR_ID_ALIASES[id]?.id ?? id;
export const FLOUR_PHOTO_PROVENANCE = provenance;
const current = new Map(FLOUR_DB.map(flour => [flour.id, flour]));
const history = new Map([...legacy, ...archived].map(flour => [flour.id, flour as unknown as FlourEntry]));
/** Recovery is explicit: never substitute a different SKU or enable an archived one. */
export function resolveSavedFlour(id: string): {status: 'selectable' | 'archived' | 'unknown'; flour?: FlourEntry} {
  const active = current.get(keptId(id));
  if (active) return {status: 'selectable', flour: active};
  const prior = history.get(id);
  return prior ? {status: 'archived', flour: prior} : {status: 'unknown'};
}
export function getFlourById(id: string): FlourEntry | undefined { return current.get(keptId(id)); }
export function isSelectableFlour(id: string): boolean { return current.has(keptId(id)); }

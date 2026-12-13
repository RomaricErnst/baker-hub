// Round 57 (3, owner): a biga wants a strong flour (W over 300: Giorilli, a 16 h classic biga at 18–20 °C; Zaghini,
// scattidigusto.it "Le 10 regole"; Caputo and Petra sheets name their W 300+ flours for long bigas). The biga takes the
// strongest flour of the blend (Round 52 A); when that flour's W is known (published by its mill, read off the bag or
// typed) and under 300, one quiet line says so and points to the poolish. An unknown W says nothing.
import catalogue from '../../lib/flourCatalogue.json';
import { publishedW, type FlourEntry } from '../../lib/flourDatabase';
import { FLOUR_DATA, wIsStated, type FlourBlend, type FlourKey, type WSource } from '../data';
import { comparableW } from './flourStrength';

export const BIGA_MIN_W = 300;
const DB = catalogue as unknown as FlourEntry[];
const plain = (s: string) => s.replace(/[’‘]/g, "'").trim();

export type BigaFlourNote = { name: string; wText: string; w: number };

/** The biga's flour when it is light for a long biga (stated W < 300), else null. */
export function bigaLightFlour(blend: FlourBlend | null | undefined): BigaFlourNote | null {
  if (!blend) return null;
  const hasSecond = !!blend.flour2 && blend.ratio1 < 100;
  const hasThird = hasSecond && !!blend.flour3 && blend.ratio2 !== undefined && blend.ratio1 + blend.ratio2 < 100;
  const manual = blend as FlourBlend & { manualFlour1?: { protein?: number }; manualFlour2?: { protein?: number }; manualFlour3?: { protein?: number } };
  const parts: { key: FlourKey; w?: number; source?: WSource; name?: string; protein?: number }[] = [
    { key: blend.flour1, w: blend.w1 ?? blend.wOverride, source: blend.w1Source, name: blend.brandProduct, protein: manual.manualFlour1?.protein },
    ...(hasSecond ? [{ key: blend.flour2!, w: blend.w2, source: blend.w2Source, name: blend.customFlour2Name, protein: manual.manualFlour2?.protein }] : []),
    ...(hasThird ? [{ key: blend.flour3!, w: blend.w3, source: blend.w3Source, name: blend.customFlour3Name, protein: manual.manualFlour3?.protein }] : []),
  ];
  // The same order the recipe fills the biga with (utils.ts calculateRecipe, Round 52 A).
  const strength = (p: typeof parts[number]) => [comparableW(p), FLOUR_DATA[p.key]?.fermTolerance ?? 1, FLOUR_DATA[p.key]?.protein ?? 0];
  const strongest = parts.map((p, i) => ({ p, i })).sort((x, y) => {
    const a = strength(x.p), b = strength(y.p); return b[0] - a[0] || b[1] - a[1] || b[2] - a[2] || x.i - y.i;
  })[0].p;
  if (!wIsStated(strongest.source) || typeof strongest.w !== 'number' || !(strongest.w > 0) || strongest.w >= BIGA_MIN_W) return null;
  const entry = strongest.name ? DB.find(f => plain(`${f.brand} ${f.name}`) === plain(strongest.name!)) : undefined;
  const range = entry?.wRange && publishedW(entry) != null && strongest.source === 'exact' ? entry.wRange : null;
  if (range && range[1] >= BIGA_MIN_W) return null;
  return {
    name: entry?.name ?? strongest.name ?? '',
    wText: range ? `W ${range[0]}–${range[1]}` : `W ${Math.round(strongest.w)}`,
    w: strongest.w,
  };
}

/** "Nuvola (W 270–290) is light for a long biga: a poolish suits it better." */
export function bigaLightFlourLine(note: BigaFlourNote, fr: boolean): string {
  const who = note.name ? `${note.name} (${note.wText})` : (fr ? `Cette farine (${note.wText})` : `This flour (${note.wText})`);
  return fr ? `${who} est un peu faible pour une biga longue : un poolish lui convient mieux.`
    : `${who} is light for a long biga: a poolish suits it better.`;
}

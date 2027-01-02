// Spoons, cups and millilitres for a baker without a scale (round 31: blind review finding 3, design pass B) and the
// same values for Maestro, which must never convert grams itself (finding 1: 28 g of salt became "4½ tbsp").
// One source for every volume the app shows: the Recipe's sub-lines, the no-scale mode, the shopping list, the guide's
// text and Maestro's context and answer check.
import type { UnitSystem } from './units';
import { TABLE_SALT_G_PER_TSP, eighthSpoons, usReader, weightUnits } from './units';
import { YEAST_G_PER_TSP } from './yeastMeasure';

/** How the baker measures: with a scale (default) or with cups and spoons (design pass B (ii), a setting apart from
 *  metric/imperial). Flour in cups is never the default (design pass, "Must not get worse" 4). */
export type MeasureMode = 'scale' | 'noScale';

/** Olive oil: 1 tbsp ≈ 13.5 g (King Arthur ingredient weight chart: vegetable oil 1 tbsp 14 g; olive oil density 0.91). */
export const OIL_G_PER_TBSP = 13.5;
/** Granulated sugar: 1 tbsp = 12.5 g (King Arthur: 1 cup 198 g). */
export const SUGAR_G_PER_TBSP = 12.5;
/** Honey: 1 tbsp = 21 g (King Arthur: ¼ cup 85 g). */
export const HONEY_G_PER_TBSP = 21;
/** Butter: one US tablespoon (the stick's marks) = 14.2 g. */
export const BUTTER_G_PER_US_TBSP = 14.2;
/** Flour: 120 g per US cup, spooned in and levelled (King Arthur; a packed cup "can hold up to 160 g", Mel's Kitchen
 *  measured 130–157 g), so flour by cups is only ever approximate and always says so. */
export const FLOUR_G_PER_US_CUP = 120;
/** A stirred-down 100 % starter: 1 cup = 227 g (King Arthur ingredient weight chart). */
export const STARTER_G_PER_US_CUP = 227;
export const US_CUP_ML = 236.6;
export const METRIC_CUP_ML = 250;
export const US_TBSP_ML = 14.79;
export const METRIC_TBSP_ML = 15;
/** One tray ice cube holds about 25–30 ml; 25 g keeps the count on the generous side of "about". */
export const ICE_CUBE_G = 25;

const fr = (locale: string) => locale.startsWith('fr');

/** Halves on spoons and cups ("1 ½", "½", "3"), quarters under one. */
function spoonCount(n: number, quarters = false): string {
  const step = quarters && n < 1 ? 4 : 2;
  const q = Math.max(1, Math.round(n * step));
  const whole = Math.floor(q / step), rest = q % step;
  const glyph = step === 4 ? ['', '¼', '½', '¾'][rest] : ['', '½'][rest];
  return whole ? (glyph ? `${whole} ${glyph}` : String(whole)) : glyph;
}

/** Millilitres for a liquid: water 1 g/ml, milk 1.03 g/ml; whole millilitres. */
export function displayVolume(g: number, kind: 'water' | 'milk' = 'water', units: UnitSystem = 'metric', locale = 'en'): string {
  const ml = g / (kind === 'milk' ? 1.03 : 1);
  if (units === 'imperial') {
    const cups = ml / US_CUP_ML;
    if (cups >= 0.25) return cupsWords(cups, locale, US_TBSP_ML / US_CUP_ML);
    return tbspWords(ml / US_TBSP_ML, locale);
  }
  // Round 32 (8): whole millilitres, so the line beside the grams agrees with them (413 g read "415 ml").
  const r = Math.round(ml);
  return `${r.toLocaleString(fr(locale) ? 'fr-FR' : 'en-US')} ml`;
}

/** Table-salt teaspoons ("4 ⅝ tsp" / « 4 ⅝ c. à café »). */
export function saltSpoons(g: number, locale = 'en'): string {
  return `${eighthSpoons(g / TABLE_SALT_G_PER_TSP)} ${fr(locale) ? 'c. à café' : 'tsp'}`;
}
/** Tablespoons of oil, sugar or honey; under a tablespoon, teaspoons. */
export function tbspFor(g: number, gPerTbsp: number, locale = 'en'): string {
  const tbsp = g / gPerTbsp;
  if (tbsp < 0.75) return `${spoonCount(tbsp * 3, true)} ${fr(locale) ? 'c. à café' : 'tsp'}`;
  return `${spoonCount(tbsp)} ${fr(locale) ? 'c. à soupe' : 'tbsp'}`;
}
/** Flour in cups: 1 US cup in imperial, 250 ml in metric; always "about". */
/** The cup a reader measures with (round 61, item 17, Dana: water read "≈ 1 ¼ cup" in ounces and "≈ 1 ⅛ cup" after "Show
 *  grams"): the US cup for imperial units or an American reader, whatever weight unit is on screen; else the 250 ml cup. */
export function usCups(units: UnitSystem): boolean { return units === 'imperial' || usReader(); }
export function flourCups(g: number, units: UnitSystem, locale = 'en'): string {
  const perCup = FLOUR_G_PER_US_CUP * (usCups(units) ? 1 : METRIC_CUP_ML / US_CUP_ML);
  return cupsWords(g / perCup, locale, tbspPerCup(units));
}
/** Starter in cups, stirred down. */
export function starterCups(g: number, units: UnitSystem, locale = 'en'): string {
  const perCup = STARTER_G_PER_US_CUP * (usCups(units) ? 1 : METRIC_CUP_ML / US_CUP_ML);
  return cupsWords(g / perCup, locale, tbspPerCup(units));
}
const tbspPerCup = (units: UnitSystem) => usCups(units) ? US_TBSP_ML / US_CUP_ML : METRIC_TBSP_ML / METRIC_CUP_ML;
/** A cup amount within 5 % of the true volume (round 37, item 1: 413 g of water read "1 ½ cups", 14 % short).
 *  The nearest ¼ cup when it is within 5 %, else the nearest ⅛ cup when it is, else the cups on the ¼ grid below
 *  plus whole tablespoons ("½ cup + 1 tbsp"), else tablespoons on the ½ grid. Never rounded down by rule. */
export function cupAmount(cups: number, tbspCup: number): { cups: number; tbsp: number } {
  const within = (v: number) => v > 0 && Math.abs(v - cups) / cups <= 0.05;
  const q = Math.round(cups * 4) / 4; if (within(q)) return { cups: q, tbsp: 0 };
  const e = Math.round(cups * 8) / 8; if (within(e)) return { cups: e, tbsp: 0 };
  const base = Math.floor(cups * 4) / 4;
  const t = Math.round((cups - base) / tbspCup);
  if (base > 0 && t > 0 && within(base + t * tbspCup)) return { cups: base, tbsp: t };
  return { cups: 0, tbsp: cups / tbspCup };
}
/** Tablespoons with teaspoons on the ½ grid beside them ("3 tbsp + 2 tsp"), so a small volume stays within 5 %. */
function tbspWords(tbsp: number, locale: string): string {
  const f = fr(locale);
  const tsp = Math.round(tbsp * 3 * 2) / 2, whole = Math.floor(tsp / 3 + 1e-9), rest = tsp - whole * 3;
  const tb = whole ? `${whole} ${f ? 'c. à soupe' : 'tbsp'}` : '';
  const ts = rest ? `${rest % 1 ? (Math.floor(rest) ? `${Math.floor(rest)} ½` : '½') : rest} ${f ? 'c. à café' : 'tsp'}` : '';
  return tb && ts ? `${tb} + ${ts}` : tb || ts || `½ ${f ? 'c. à café' : 'tsp'}`;
}
const EIGHTHS = ['', '⅛', '¼', '⅜', '½', '⅝', '¾', '⅞'];
function cupNumber(n: number): string {
  const q = Math.round(n * 8), whole = Math.floor(q / 8), glyph = EIGHTHS[q % 8];
  return whole ? (glyph ? `${whole} ${glyph}` : String(whole)) : glyph;
}
function tbspNumber(n: number): string {
  const whole = Math.floor(n), half = n - whole >= 0.5;
  return whole ? (half ? `${whole} ½` : String(whole)) : '½';
}
function cupsWords(cups: number, locale: string, tbspCup: number): string {
  const a = cupAmount(cups, tbspCup);
  const f = fr(locale);
  if (!a.cups) return tbspWords(a.tbsp, locale);
  const spoons = a.tbsp ? `${tbspNumber(a.tbsp)} ${f ? 'c. à soupe' : 'tbsp'}` : '';
  const n = cupNumber(a.cups);
  let c: string;
  if (f) {
    // « 9 tasses ½ », « ½ tasse », « 2 tasses »
    const [whole, glyph] = n.includes(' ') ? n.split(' ') : /^\d+$/.test(n) ? [n, ''] : ['', n];
    c = !whole ? `${glyph} tasse` : `${whole} ${+whole > 1 ? 'tasses' : 'tasse'}${glyph ? ` ${glyph}` : ''}`;
  } else c = `${n} ${a.cups > 1.25 ? 'cups' : 'cup'}`;
  return spoons ? `${c} + ${spoons}` : c;
}
/** "about 4 ice cubes" / « environ 4 glaçons ». */
export function iceCubes(g: number, locale = 'en'): string {
  const n = Math.max(1, Math.round(g / ICE_CUBE_G));
  return fr(locale) ? `environ ${n} ${n > 1 ? 'glaçons' : 'glaçon'}` : `about ${n} ice ${n > 1 ? 'cubes' : 'cube'}`;
}

export const FLOUR_CUP_CAVEAT = {
  en: 'Cups are approximate. Spoon the flour into the cup and level it; don\'t scoop or pack. Keep the last cup aside and add it only if the dough is too sticky to handle.',
  fr: 'Les tasses sont approximatives. Versez la farine à la cuillère et arasez, sans tasser. Gardez la dernière tasse de côté et ajoutez-la seulement si la pâte colle trop.',
};

/** One ingredient's volume as the app gives it: the key Maestro's answer is checked against, the value in teaspoons
 *  (cups as 48 tsp) and the line shown. */
export interface KitchenMeasure { key: 'salt' | 'yeast' | 'oil' | 'sugar' | 'honey' | 'flour' | 'starter' | 'water'; tsp: number; line: string }

/** The spoon values the app shows for a recipe (round 31, item 1: Maestro is given these and told never to convert
 *  itself). Flour and starter only in the no-scale mode (cups are approximate). */
export function kitchenMeasures(input: { salt?: number; oil?: number; sugar?: number; honey?: number; flour?: number; starter?: number; water?: number;
  yeast?: { grams: number; spoon: string } | null; units?: UnitSystem; measure?: MeasureMode; locale?: string }): KitchenMeasure[] {
  const locale = input.locale ?? 'en', f = fr(locale), units = input.units ?? 'metric';
  const out: KitchenMeasure[] = [];
  if (input.salt && input.salt > 0) out.push({ key: 'salt', tsp: input.salt / TABLE_SALT_G_PER_TSP, line: f ? `sel : ${saltSpoons(input.salt, locale)} de sel fin (${Math.round(input.salt)} g)` : `salt: ${saltSpoons(input.salt, locale)} table salt (${Math.round(input.salt)} g)` });
  if (input.yeast && input.yeast.spoon && input.yeast.grams > 0) out.push({ key: 'yeast', tsp: input.yeast.grams / YEAST_G_PER_TSP, line: f ? `levure : ${input.yeast.spoon}` : `yeast: ${input.yeast.spoon}` });
  if (input.oil && input.oil > 0) out.push({ key: 'oil', tsp: input.oil / OIL_G_PER_TBSP * 3, line: f ? `huile : ${tbspFor(input.oil, OIL_G_PER_TBSP, locale)} (${Math.round(input.oil)} g)` : `oil: ${tbspFor(input.oil, OIL_G_PER_TBSP, locale)} (${Math.round(input.oil)} g)` });
  if (input.sugar && input.sugar > 0) out.push({ key: 'sugar', tsp: input.sugar / SUGAR_G_PER_TBSP * 3, line: f ? `sucre : ${tbspFor(input.sugar, SUGAR_G_PER_TBSP, locale)} (${Math.round(input.sugar)} g)` : `sugar: ${tbspFor(input.sugar, SUGAR_G_PER_TBSP, locale)} (${Math.round(input.sugar)} g)` });
  if (input.honey && input.honey > 0) out.push({ key: 'honey', tsp: input.honey / HONEY_G_PER_TBSP * 3, line: f ? `miel : ${tbspFor(input.honey, HONEY_G_PER_TBSP, locale)} (${Math.round(input.honey)} g)` : `honey: ${tbspFor(input.honey, HONEY_G_PER_TBSP, locale)} (${Math.round(input.honey)} g)` });
  if (input.water && input.water > 0) out.push({ key: 'water', tsp: input.water / 4.93, line: f ? `eau : ${displayVolume(input.water, 'water', units, locale)}` : `water: ${displayVolume(input.water, 'water', units, locale)}` });
  if (input.measure === 'noScale') {
    const cupMl = units === 'imperial' ? US_CUP_ML : METRIC_CUP_ML;
    if (input.flour && input.flour > 0) out.push({ key: 'flour', tsp: input.flour / (FLOUR_G_PER_US_CUP * cupMl / US_CUP_ML) * 48, line: f ? `farine : environ ${flourCups(input.flour, units, locale)}` : `flour: about ${flourCups(input.flour, units, locale)}` });
    if (input.starter && input.starter > 0) out.push({ key: 'starter', tsp: input.starter / (STARTER_G_PER_US_CUP * cupMl / US_CUP_ML) * 48, line: f ? `levain : environ ${starterCups(input.starter, units, locale)}, remué` : `starter: about ${starterCups(input.starter, units, locale)}, stirred down` });
  }
  return out;
}

// ── Maestro's answer check ─────────────────────────────────────────────────────────────────────────────────────────
const GLYPH: Record<string, number> = { '½': 0.5, '⅓': 1 / 3, '⅔': 2 / 3, '¼': 0.25, '¾': 0.75, '⅛': 0.125, '⅜': 0.375, '⅝': 0.625, '⅞': 0.875 };
const WORD_NUM: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, half: 0.5, un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six_: 6, demi: 0.5, 'demi-': 0.5 };
const UNIT_TSP: [RegExp, number][] = [
  [/^(?:tsp|teaspoons?|c\.\s?à\s?café|c\.\s?à\s?c\.?|cuill(?:è|e)res?\s+à\s+café|cc)(?![A-Za-zÀ-ÿ])/i, 1],
  [/^(?:tbsp|tablespoons?|c\.\s?à\s?soupe|c\.\s?à\s?s\.?|cuill(?:è|e)res?\s+à\s+soupe|cs)(?![A-Za-zÀ-ÿ])/i, 3],
  [/^(?:cups?|tasses?)\b/i, 48],
];
const INGREDIENT: [KitchenMeasure['key'], RegExp][] = [
  ['salt', /\b(?:salt|sel)\b/i], ['yeast', /\b(?:yeast|levure)\b/i], ['oil', /\b(?:oil|huile)\b/i], ['sugar', /\b(?:sugar|sucre)\b/i],
  ['honey', /\b(?:honey|miel)\b/i], ['flour', /\b(?:flour|farine)\b/i], ['starter', /\b(?:starter|levain)\b/i], ['water', /\b(?:water|eau)\b/i],
];
const AMOUNT = /(\d+(?:[.,]\d+)?(?:\s?\/\s?\d+)?)?\s?([½⅓⅔¼¾⅛⅜⅝⅞])?\s?(?:(\b(?:a|an|one|two|three|four|five|six|half(?:\s+a)?|un|une|deux|trois|quatre|cinq|demi-?)\b)\s+)?((?:level|heaped|scant|rase|bombée)\s+)?(tsp|teaspoons?|tbsp|tablespoons?|cups?|tasses?|c\.\s?à\s?café|c\.\s?à\s?soupe|c\.\s?à\s?[cs]\.?|cuill(?:è|e)res?\s+à\s+(?:café|soupe))(?![A-Za-zÀ-ÿ])/gi;

/** Every spoon or cup amount in a sentence, in teaspoons, with where it stands. */
export function spoonAmounts(sentence: string): { tsp: number; at: number }[] {
  const out: { tsp: number; at: number }[] = [];
  for (const m of sentence.matchAll(AMOUNT)) {
    let n = 0;
    if (m[1]) {
      const frac = m[1].match(/^(\d+)\s?\/\s?(\d+)$/);
      n = frac ? +frac[1] / +frac[2] : parseFloat(m[1].replace(',', '.'));
    }
    if (m[2]) n += GLYPH[m[2]];
    if (!m[1] && !m[2]) {
      if (!m[3]) continue;
      const w = m[3].toLowerCase().replace(/\s+a$/, '');
      n = WORD_NUM[w] ?? 0;
    }
    const unit = UNIT_TSP.find(([re]) => re.test(m[5]));
    if (!unit || !(n > 0)) continue;
    out.push({ tsp: n * unit[1], at: m.index ?? 0 });
  }
  return out;
}

/** Maestro's answer, with every sentence that gives a spoon or cup amount of an ingredient more than 30 % away from
 *  the app's own value replaced by the app's line (round 31, item 1). The ingredient is the one named nearest the
 *  amount in that sentence. */
export function guardSpoonAmounts(answer: string, measures: KitchenMeasure[], locale = 'en'): { text: string; replaced: number } {
  if (!measures.length) return { text: answer, replaced: 0 };
  const byKey = new Map(measures.map(m => [m.key, m]));
  // "c. à café", "e.g.": a single letter before a full stop is an abbreviation, not a sentence end.
  const parts = answer.split(/(?<=[.!?…])(?<!(?:^|[\s(])[A-Za-zÀ-ÿ]\.)\s+/);
  let replaced = 0;
  const used = new Set<string>();
  const out: string[] = [];
  for (const sentence of parts) {
    let wrong: KitchenMeasure | null = null;
    for (const amount of spoonAmounts(sentence)) {
      let best: { key: KitchenMeasure['key']; d: number } | null = null;
      for (const [key, re] of INGREDIENT) {
        const g = new RegExp(re.source, 'gi');
        for (const hit of sentence.matchAll(g)) {
          const d = Math.abs((hit.index ?? 0) - amount.at);
          if (!best || d < best.d) best = { key, d };
        }
      }
      const app = best && byKey.get(best.key);
      if (app && Math.abs(amount.tsp / app.tsp - 1) > 0.3) { wrong = app; break; }
    }
    if (!wrong) { out.push(sentence); continue; }
    replaced++;
    if (used.has(wrong.key)) continue;
    used.add(wrong.key);
    const line = wrong.line.charAt(0).toUpperCase() + wrong.line.slice(1);
    out.push(`${fr(locale) ? 'Mesure de l’app' : 'The app’s measure'}: ${line}.`.replace(/^Mesure de l’app:/, 'Mesure de l’app :'));
  }
  return { text: out.join(' '), replaced };
}

export type VolumeKind = 'flour' | 'water' | 'milk' | 'salt' | 'oil' | 'sugar' | 'starter' | 'butter';
/** The volume beside (or, without a scale in Simple, instead of) a weight on the Recipe (design pass B):
 *  "750 ml", "4 ⅝ tsp table salt", "1 ½ tbsp", "About 9 ½ cups", "About ½ cup, stirred down". */
export function volumeText(kind: VolumeKind, g: number, units: UnitSystem, locale: string): string | null {
  if (!(g > 0)) return null;
  const f = fr(locale);
  switch (kind) {
    case 'water': return displayVolume(g, 'water', units, locale);
    case 'milk': return displayVolume(g, 'milk', units, locale);
    case 'salt': return f ? `${saltSpoons(g, locale)} de sel fin` : `${saltSpoons(g, locale)} table salt`;
    case 'oil': return tbspFor(g, OIL_G_PER_TBSP, locale);
    case 'sugar': return tbspFor(g, SUGAR_G_PER_TBSP, locale);
    // Round 128 (Élise, Camille: cups chosen, 113 g of butter with no spoon on any screen).
    case 'butter': return tbspFor(g, BUTTER_G_PER_US_TBSP, locale);
    case 'flour': return f ? `Environ ${flourCups(g, units, locale)}` : `About ${flourCups(g, units, locale)}`;
    case 'starter': return f ? `Environ ${starterCups(g, units, locale)}, remué` : `About ${starterCups(g, units, locale)}, stirred down`;
  }
}
/** Which volumes show: in Simple, water, milk, salt (metric), oil and sugar always; without a scale, flour and starter
 *  too, in every mode. Flour in cups is never the default ("Must not get worse" 4). */
export function volumeShown(kind: VolumeKind, o: { simple: boolean; measure: MeasureMode; units: UnitSystem }): boolean {
  if (kind === 'salt' && weightUnits(o.units) === 'imperial') return false; // already in teaspoons (round 29, H1)
  // Round 56 (owner): water and milk in grams only where the scale is the measure: "404 ml" under "404 g" said the same
  // amount twice. Without a scale the volume stays (it is then the measure).
  if ((kind === 'water' || kind === 'milk') && o.units === 'metric' && o.measure !== 'noScale') return false;
  if (o.measure === 'noScale') return true;
  return o.simple && kind !== 'flour' && kind !== 'starter' && kind !== 'butter';
}

// ── Round 41 (1): the Recipe's view chips, "+ %" and "+ Cups" ───────────────────────────────────────────────────
/** No cups line under this weight: a spoon or the scale is the measure there. */
export const CUP_MIN_G = 15;
/** The bulk ingredients that read in cups when the Cups chip is on. Salt, yeast, oil and sugar keep their spoons. */
export type CupKind = 'flour' | 'water' | 'milk' | 'starter';
export const isCupKind = (kind: VolumeKind): kind is CupKind => kind === 'flour' || kind === 'water' || kind === 'milk' || kind === 'starter';
/** Grams of flour in one cup of the baker's system (120 g a US cup, the 250 ml cup in metric). */
export function flourGramsPerCup(units: UnitSystem): number {
  return Math.round(FLOUR_G_PER_US_CUP * (usCups(units) ? 1 : METRIC_CUP_ML / US_CUP_ML));
}
/** The grey sub-line under a bulk row: "≈ 5 cups" / « ≈ 5 tasses » (round 37's within-5 % cups), none under 15 g. */
export function cupsLine(kind: CupKind, g: number, units: UnitSystem, locale: string): string | null {
  if (!(g >= CUP_MIN_G)) return null;
  const tbspCup = tbspPerCup(units), cupMl = usCups(units) ? US_CUP_ML : METRIC_CUP_ML;
  const words = kind === 'flour' ? flourCups(g, units, locale)
    : kind === 'starter' ? starterCups(g, units, locale)
    : cupsWords(g / (kind === 'milk' ? 1.03 : 1) / cupMl, locale, tbspCup);
  return `≈ ${words}`;
}
/** The one note under the list while Cups is on. */
export function cupsNote(units: UnitSystem, locale: string): string {
  const g = flourGramsPerCup(units);
  // Round 50 (11, owner copy): a plain fact, never discouraging.
  return fr(locale)
    // Round 150 (Ken: a scooped cup holds about 140 g, and his dough would be far too stiff): how to fill it.
    ? `Versez la farine à la cuillère, puis arasez\u00a0: environ ${g}\u00a0g par tasse.`
    : `Spoon the flour into the cup and level it: about ${g} g each.`;
}

/** What the Recipe's ingredient list adds to the weights: the baker's % column and the cups line. Weight is always
 *  the main figure; both default off in every locale (owner: weight first). Remembered per device. */
export interface RecipeView { pct: boolean; cups: boolean }
export const RECIPE_VIEW_KEY = 'bh_recipe_view_v1';
/** The stored view; before round 41 the two were "Baker's %" (bh_bakers_pct '1') and the no-scale setting
 *  (bh_measure 'noScale'), migrated once. */
export function readRecipeView(get: (key: string) => string | null): RecipeView {
  const raw = get(RECIPE_VIEW_KEY);
  if (raw) { try { const v = JSON.parse(raw); return { pct: v?.pct === true, cups: v?.cups === true }; } catch { /* fall through */ } }
  return { pct: get('bh_bakers_pct') === '1', cups: get('bh_measure') === 'noScale' };
}
export function writeRecipeView(set: (key: string, value: string) => void, view: RecipeView): void {
  set(RECIPE_VIEW_KEY, JSON.stringify({ pct: view.pct, cups: view.cups }));
}
/** The Cups chip is the no-scale setting of rounds 31–37: the shopping list and Preparation's "Use now" read it. */
export const measureOf = (view: RecipeView): MeasureMode => view.cups ? 'noScale' : 'scale';

// ── Round 48 (3): no scale all the way, yeast included ───────────────────────────────────────────────────────────
/** A cube of fresh yeast in France and most of Europe: 42 g. Cut on the eighth: a cube is marked or halves twice. */
export const FRESH_CUBE_G = 42;
/** Fresh yeast crumbled into a spoon: a 42 g cube is about 3 tablespoons crumbled, 14 g a tablespoon. */
export const FRESH_YEAST_G_PER_TSP = 14 / 3;
const CUBE_EIGHTHS = ['', '⅛', '¼', '⅜', '½', '⅝', '¾', '⅞'];
/** Fresh yeast without a scale: a cube fraction from ⅛ cube (≈ 5 g, within 15 %): "≈ ¼ cube (42 g)" / « ≈ ¼ de cube
 *  (42 g) »; between 2 and 5 g, crumbled teaspoons ("≈ ½ tsp crumbled"); less, nothing (the dilution says it). */
export function freshYeastMeasure(g: number, locale = 'en'): string {
  if (!(g > 0)) return '';
  const f = fr(locale);
  const eighths = Math.round(g / FRESH_CUBE_G * 8);
  if (eighths >= 1 && Math.abs(eighths * FRESH_CUBE_G / 8 - g) / g <= 0.15) {
    const whole = Math.floor(eighths / 8), glyph = CUBE_EIGHTHS[eighths % 8];
    const n = whole ? (glyph ? `${whole} ${glyph}` : String(whole)) : glyph;
    const cube = f ? (whole && !glyph ? (whole > 1 ? `${n} cubes` : '1 cube') : `${n} de cube`) : (whole > 1 || (whole && glyph) ? `${n} cubes` : `${n} cube`);
    return `≈ ${cube} (${FRESH_CUBE_G} g)`;
  }
  if (g < 2 || g > 12) return '';
  const tsp = Math.round(g / FRESH_YEAST_G_PER_TSP * 4) / 4;
  const whole = Math.floor(tsp), rest = ['', '¼', '½', '¾'][Math.round((tsp - whole) * 4)];
  const n = whole ? (rest ? `${whole} ${rest}` : String(whole)) : rest;
  return f ? `≈ ${n} c. à café émiettée` : `≈ ${n} tsp crumbled`;
}
/** A yeast dose too small to spoon, in spoons (round 48, 3): a level teaspoon of dry yeast (or ⅛ of a fresh cube)
 *  stirred into one cup of water, and the spoons of that water that carry the dose. The solution is part of the
 *  recipe's water. Null when the dose is spooned directly. */
export function yeastSpoonDilution(g: number, type: string, units: UnitSystem, locale = 'en'): string | null {
  if (!(g > 0)) return null;
  const f = fr(locale);
  const fresh = type === 'fresh';
  const baseG = fresh ? FRESH_CUBE_G / 8 : YEAST_G_PER_TSP;
  const cupMl = units === 'imperial' ? US_CUP_ML : METRIC_CUP_ML;
  const ml = g / (baseG / cupMl);
  if (ml > cupMl / 2) return null;
  const tbspMl = units === 'imperial' ? US_TBSP_ML : METRIC_TBSP_ML;
  const take = tbspWords(ml / tbspMl, locale);
  const base = fresh ? (f ? '⅛ de cube de levure fraîche' : '⅛ cube of fresh yeast') : (f ? '1 c. à café rase de levure' : '1 level tsp of yeast');
  return f ? `Sans balance : délayez ${base} dans 1 tasse d’eau ; prélevez-en ${take} (cette eau compte dans celle de la recette).`
    : `No scale: stir ${base} into 1 cup of water; use ${take} of it (count it in the recipe’s water).`;
}

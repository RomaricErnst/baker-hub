/** The dough part of the shopping list: what to buy for the recipe, named and
 * measured the way the recipe card does. Pure, so the page can build its list
 * from the live recipe with one call.
 */
import { displayWeight, displaySaltWeight, weightUnits, shoppingPlace, eighthSpoons, TABLE_SALT_G_PER_TSP, type UnitSystem } from '../utils/units';
import { formatYeastDose, prefermentDilution } from '../utils/prefermentDose';
import { stageYeastDoses } from '../utils/recipeStages';
import { volumeText, type MeasureMode } from '../utils/kitchenMeasures';
import { yeastSpoonMeasure, needsScaleHelp, DILUTION_BASE_YEAST_G, SCALE_HELP_BELOW_G } from '../utils/yeastMeasure';

export interface DoughShoppingItem { name: string; amount: string; tickKey?: string; hint?: string; kind?: 'oil' | 'yeast' }

interface DoughShoppingRecipe {
  flour: number; salt: number; oil?: number; sugar?: number;
  flourParts?: { key: string; name: string; nameFr: string; grams: number }[];
  yeast?: { convertedGrams: number; yeastType?: string } | null;
  sourdough?: unknown | null;
  preferment?: { prefYeastGrams: number; prefWater?: number; finalYeastGrams?: number; prefYeastType?: string } | null;
  enrichment?: { milk: number; eggs: number; butter: number } | null;
}

/** The name on the packet, so the baker buys the yeast the amount was computed for. */
/** Round 95 (1): one identity per blend part. Two flours of one type (Caputo Nuvola and Manitoba Oro are both 'pizza00')
 *  shared `dough_flour_pizza00`: one tick ticked both rows and the cups line read the first flour's grams twice. A part
 *  whose key an earlier part already uses gets its index; every other part keeps its key, so ticks already saved match. */
export function flourPartIds(parts: { key: string }[]): string[] {
  const seen = new Set<string>();
  return parts.map((part, index) => { const id = seen.has(part.key) ? `${part.key}_${index}` : part.key; seen.add(part.key); return id; });
}

export function yeastShoppingName(yeastType: string | undefined, locale: string): string {
  const fr = locale === 'fr';
  switch (yeastType) {
    case 'fresh': return fr ? 'Levure de boulanger fraîche' : 'Fresh yeast';
    case 'active_dry': return fr ? 'Levure de boulanger sèche active' : 'Active dry yeast';
    default: return fr ? 'Levure de boulanger sèche instantanée' : 'Instant dry yeast';
  }
}

/** A buying hint for a dry yeast dose far below one sachet, so the baker does
 * not buy a jar for 0.75 g. French shops sell levure sèche de boulanger in
 * 5.5 g sachets; English-language packs are 7 g (¼ oz). Fresh yeast is sold
 * by the cube and gets no hint. */
export function yeastBuyingHint(grams: number, yeastType: string | undefined, locale: string, units: UnitSystem = 'metric'): string | undefined {
  if (!(grams > 0) || yeastType === 'fresh' || yeastType === 'sourdough') return undefined;
  if (locale === 'fr') return grams <= 5 ? 'un sachet suffit' : undefined;
  return grams <= 7 ? (units === 'imperial' ? 'one ¼ oz packet is plenty' : 'one 7 g sachet is plenty') : undefined;
}

/** "1 sachet (7 g)" when a dry-yeast dose fits in one sachet (FR packs: 5.5 g). */
export function yeastSachet(grams: number, yeastType: string | undefined, locale: string, units: UnitSystem = 'metric', place: string = typeof window === 'undefined' ? 'international' : shoppingPlace()): string | undefined {
  if (!(grams > 0) || yeastType === 'fresh' || yeastType === 'sourdough') return undefined;
  // Round 107 (Thomas, Ho Chi Minh City: "1 sachet (5,5 g)" is the French sachet): the pack size follows the country the
  // baker shops in, not the language: 5.5 g in France, 7 g where the packs are the English-language ones; a country whose
  // pack the app does not know gets the sachet without a size.
  if (locale === 'fr' && place !== 'france' && place !== 'international') return grams > 7 ? undefined : ['uk', 'us', 'australia'].includes(place) ? '1 sachet (7 g)' : '1 sachet';
  if (locale === 'fr') return grams <= 5.5 ? '1 sachet (5,5 g)' : undefined;
  if (grams > 7) return undefined;
  return units === 'imperial' ? '1 packet (¼ oz)' : '1 sachet (7 g)';
}

/** What the bread steps ask for besides the dough: the fougasse's olive oil and
 * fleur de sel, the rice flour for a banneton, semolina for batbout, the egg of
 * a brioche's optional egg wash, a pain viennois's egg wash. Only styles whose steps use them. */
export interface FinishShoppingRow { id: string; name: string; grams: number; note?: string }
export function breadFinishShopping(styleKey: string, count: number, locale: string): FinishShoppingRow[] {
  const fr = locale === 'fr', n = Math.max(1, Math.round(count || 1));
  switch (styleKey) {
    case 'fougasse': return [
      { id: 'finish_olive_oil', name: fr ? 'Huile d’olive, pour badigeonner à la sortie du four' : 'Olive oil, to brush on after baking', grams: 10 * n },
      { id: 'finish_fleur_de_sel', name: fr ? 'Fleur de sel (facultatif)' : 'Flaky salt (optional)', grams: n },
    ];
    case 'pain_campagne': case 'pain_levain': case 'pain_complet': case 'pain_au_seigle':
      // Round 37 (B.md 3.8): the beginner's way without a banneton.
      return [{ id: 'finish_rice_flour', name: fr ? 'Farine de riz, pour fleurer le banneton' : 'Rice flour, for dusting the banneton', grams: Math.max(20, 15 * n),
        note: fr ? 'Pas de banneton ? Un saladier tapissé d’un torchon fariné fait l’affaire.' : 'No banneton? A bowl lined with a floured cloth works.' }];
    case 'batbout':
      return [{ id: 'finish_semolina', name: fr ? 'Semoule fine, pour fleurer' : 'Fine semolina, for dusting', grams: 20 + 5 * n }];
    case 'brioche':
      return [{ id: 'finish_egg_wash', name: fr ? 'Œuf pour la dorure (facultatif)' : 'Egg for the egg wash (optional)', grams: 50 * Math.ceil(n / 3) }];
    case 'pain_viennois':
      return [{ id: 'finish_egg_wash', name: fr ? 'Œuf pour la dorure' : 'Egg for the egg wash', grams: 50 * Math.ceil(n / 4) }];
    default: return [];
  }
}

/** Round 49 (3, owner: "add it, but don't treat it as certain"): the tray or pan oil the steps call for, on the one
 *  olive-oil line: "Olive oil · 52 g (25 g for the dough + about 2 tbsp for the tray)". A tablespoon of olive oil is
 *  about 13.5 g (14.8 ml at 0.91 g/ml). */
export interface TrayOil { tbsp: number; vessel: 'tray' | 'pan'; count: number }
export const OLIVE_OIL_G_PER_TBSP = 13.5;
export function trayOilGrams(tray: TrayOil | undefined): number {
  return tray && tray.tbsp > 0 ? Math.round(tray.tbsp * OLIVE_OIL_G_PER_TBSP) : 0;
}
export function trayOilHint(doughOilG: number, tray: TrayOil | undefined, locale: string, weight: (grams: number) => string): string | undefined {
  if (!tray || !(tray.tbsp > 0)) return undefined;
  const fr = locale === 'fr', many = tray.count > 1;
  const where = fr ? (tray.vessel === 'pan' ? (many ? 'les moules' : 'le moule') : (many ? 'les plaques' : 'la plaque'))
    : (tray.vessel === 'pan' ? (many ? 'the pans' : 'the pan') : (many ? 'the trays' : 'the tray'));
  const spoon = fr ? `environ ${tray.tbsp} c. à soupe pour ${where}` : `about ${tray.tbsp} tbsp for ${where}`;
  return doughOilG > 0 ? (fr ? `${weight(Math.round(doughOilG))} pour la pâte + ${spoon}` : `${weight(Math.round(doughOilG))} for the dough + ${spoon}`) : spoon;
}

/** One format for every quantity on the list: a space before the unit
 * ("616 g", never "616g"), and "1 pc" / "2 pcs". Leaves other text alone. */
export function shoppingAmount(amount: string): string {
  return amount.replace(/(\d)(g|kg|ml|cl|l|oz|lb)\b/g, '$1 $2').replace(/\b1 pcs\b/, '1 pc');
}

export function doughShoppingItems(input: {
  recipe: DoughShoppingRecipe; yeastType: string; locale: string; units?: UnitSystem; flourName: string;
  /** The starter feeds' flour has its own line (page.tsx): the levain's flour comes from those feeds, so the dough's
   *  flour line leaves it out instead of counting it twice (round 20, item 4). */
  feedsListed?: boolean;
  /** Simple (round 35). Round 71: no longer changes the list (the fresh-yeast alternative went with the yeast sheet). */
  simple?: boolean;
  /** Without a scale (round 37, item 5) each weighed line carries its cups or spoons beside the grams. */
  measure?: MeasureMode;
  /** Round 49 (3): the oil the steps put in the pans or trays (`trayOilTbsp` × their number), added to the olive-oil line. */
  trayOil?: TrayOil;
}): DoughShoppingItem[] {
  const { recipe, yeastType, locale, units = 'metric', flourName, feedsListed = false, measure = 'scale', trayOil } = input;
  const fr = locale === 'fr';
  // Whole grams on a shopping list; the selected unit system like the recipe.
  const weightIn = (grams: number, system: UnitSystem) => displayWeight(Math.round(grams), system, locale).replace(' ', ' ');
  const weight = (grams: number) => weightIn(grams, units);
  // The recipe card lists the dough's flour without the starter's; the list buys
  // both, so the first flour line says how much of it is in the starter.
  const starterGrams = yeastType === 'sourdough' && !recipe.preferment && recipe.sourdough && typeof recipe.sourdough === 'object'
    ? Number((recipe.sourdough as { starterGramsMid?: number }).starterGramsMid) || 0 : 0;
  const starterFlour = Math.round(starterGrams / 2);
  const starterHint = starterFlour > 0 ? (fr ? `dont ${weight(starterFlour)} dans le levain` : `includes ${weight(starterFlour)} in the starter`) : undefined;
  const less = feedsListed ? starterFlour : 0;
  const partIds = flourPartIds(recipe.flourParts ?? []);
  const flourRows: DoughShoppingItem[] = recipe.flourParts?.length
      ? recipe.flourParts.map((part, index) => ({ tickKey: `dough_flour_${partIds[index]}`, name: fr ? part.nameFr : part.name, amount: weight(part.grams - (index === 0 ? less : 0)) }))
      : [{ tickKey: 'dough_0', name: flourName, amount: weight(recipe.flour - less) }];
  if (starterHint && !feedsListed && flourRows[0]) flourRows[0] = { ...flourRows[0], hint: starterHint };
  const items: DoughShoppingItem[] = [
    ...flourRows,
    // Salt in imperial: table-salt teaspoons with grams beside them, as everywhere (round 29 H1).
    // Batch D (E2): on the list the spoons and the grams are the amount and "table salt" is the name: "3 tsp table salt ·
    // 18 g" beside "Salt" broke between 18 and g at 390 px. A number never leaves its unit (no-break spaces).
    weightUnits(units) === 'imperial' && recipe.salt > 0
      ? { tickKey: 'dough_1', name: fr ? 'Sel fin' : 'Table salt', amount: `${eighthSpoons(Math.round(recipe.salt) / TABLE_SALT_G_PER_TSP)}\u00a0${fr ? 'c.\u00a0à\u00a0café' : 'tsp'} · ${Math.round(recipe.salt)}\u00a0g` }
      : { tickKey: 'dough_1', name: fr ? 'Sel' : 'Salt', amount: displaySaltWeight(Math.round(recipe.salt), units, locale) },
  ];
  const yeastGrams = recipe.preferment != null ? recipe.preferment.prefYeastGrams + (recipe.preferment.finalYeastGrams ?? 0) : recipe.yeast?.convertedGrams;
  const leavened = yeastType === 'sourdough' || (!!yeastGrams && yeastGrams > 0);
  if (yeastType === 'sourdough') {
    // Nothing to buy: the starter is the baker's jar (round 20: "Active starter —").
    items.push({ tickKey: 'dough_2', name: fr ? 'Levain' : 'Starter', amount: fr ? 'votre bocal' : 'from your jar' });
  } else if (yeastGrams && yeastGrams > 0) {
    // The amount is the one for this yeast type, so the name must say which.
    const type = recipe.preferment?.prefYeastType ?? recipe.yeast?.yeastType ?? yeastType;
    // What is bought: one sachet when the dose fits in it; the dose itself stays beside it.
    // Round 65 (Claire: the list said 5.7 g; the poolish's dilution takes 5 g and the final dough 5.2 g): a preferment dose
    // too small to weigh is diluted from a 5 g base (RecipeOutput, the guide), so the list buys that base and the rest.
    const diluted = recipe.preferment != null && measure !== 'noScale' && needsScaleHelp(recipe.preferment.prefYeastGrams)
      // Round 142 (Dev's biga): only where the recipe gives a dilution; a biga's water is often too little for one.
      && !!prefermentDilution(recipe.preferment.prefYeastGrams, recipe.preferment.prefWater ?? 1e6, SCALE_HELP_BELOW_G);
    const buyGrams = diluted ? DILUTION_BASE_YEAST_G + (recipe.preferment!.finalYeastGrams ?? 0) : yeastGrams;
    const sachet = yeastSachet(buyGrams, type, locale, units);
    // Round 50 (8): with a preferment, the whole dough's figure as the Recipe shows it (its stages add up to it), never a
    // second rounding of the total (the list read "you'll use 2.9 g" beside the Recipe's 2.95 g).
    const dose = (recipe.preferment != null ? stageYeastDoses([recipe.preferment.prefYeastGrams, recipe.preferment.finalYeastGrams ?? 0], locale).total : formatYeastDose(yeastGrams, locale)).replace(' ', ' ');
    // Round 71 (owner): no "or 3.1 g fresh yeast" beside it: the yeast's name opens the yeast sheet (YeastChoice).
    const withFresh = (hint: string | undefined) => hint || undefined;
    const buying = yeastBuyingHint(buyGrams, type, locale, units);
    const dilutionNote = diluted ? (fr ? `plus ${DILUTION_BASE_YEAST_G} g pour la dilution du préferment` : `plus ${DILUTION_BASE_YEAST_G} g to dilute for the preferment`) : undefined;
    const dilutionIncl = diluted ? (fr ? `dont ${DILUTION_BASE_YEAST_G} g pour la dilution du préferment` : `includes ${DILUTION_BASE_YEAST_G} g to dilute for the preferment`) : undefined;
    const buyDose = diluted ? formatYeastDose(buyGrams, locale).replace(' ', ' ') : dose;
    items.push(sachet
      ? { tickKey: 'dough_2', kind: 'yeast', name: yeastShoppingName(type, locale), amount: sachet, hint: withFresh(diluted ? `${fr ? `vous en utiliserez ${dose}` : `you’ll use ${dose}`} · ${dilutionNote}` : (fr ? `vous en utiliserez ${dose}` : `you’ll use ${dose}`)) }
      : { tickKey: 'dough_2', kind: 'yeast', name: yeastShoppingName(type, locale), amount: buyDose, ...(withFresh([buying, dilutionIncl].filter(Boolean).join(' · ') || undefined) ? { hint: withFresh([buying, dilutionIncl].filter(Boolean).join(' · ') || undefined) } : {}) });
    if (measure === 'noScale' && !recipe.preferment) {
      const spoon = yeastSpoonMeasure(yeastGrams, type, locale);
      const last = items[items.length - 1];
      // Round 42 (9): weight first with Cups on ("you’ll use 1 g · ≈ ⅓ tsp"); the spoon follows the grams.
      if (spoon) { const parts = (last.hint ?? '').split(' · ').filter(Boolean); const at = sachet ? 1 : 0; parts.splice(Math.min(at, parts.length), 0, spoon); items[items.length - 1] = { ...last, hint: parts.join(' · ') }; }
    }
  }
  if ((recipe.sugar ?? 0) > 0) {
    const sugar = recipe.sugar ?? 0;
    items.push({ tickKey: 'dough_sugar', name: fr ? 'Sucre' : 'Sugar', amount: sugar < 10 ? displayWeight(sugar, units, locale).replace(' ', ' ') : weight(sugar) });
  }
  const oilG = (recipe.oil ?? 0) + trayOilGrams(trayOil);
  if (oilG > 0) {
    const hint = trayOilHint(recipe.oil ?? 0, trayOil, locale, g => weight(g));
    items.push({ tickKey: leavened ? 'dough_3' : 'dough_2', name: fr ? 'Huile d’olive' : 'Olive oil', amount: weight(oilG), kind: 'oil', ...(hint ? { hint } : {}) });
  }
  // Milk, eggs and butter of an enriched dough (brioche, pain de mie, pain viennois).
  const enrichment = recipe.enrichment;
  if (enrichment) {
    if (enrichment.milk > 0) items.push({ tickKey: 'dough_milk', name: fr ? 'Lait' : 'Milk', amount: weight(enrichment.milk) });
    if (enrichment.eggs > 0) items.push({ tickKey: 'dough_eggs', name: fr ? 'Œufs, pesés sans coquille' : 'Eggs, weighed without shells', amount: weight(enrichment.eggs) });
    if (enrichment.butter > 0) items.push({ tickKey: 'dough_butter', name: fr ? 'Beurre' : 'Butter', amount: weight(enrichment.butter) });
  }
  if (measure !== 'noScale') return items;
  // Without a scale: cups for the flour, spoons for salt (metric; imperial salt is already in teaspoons), sugar and
  // oil, millilitres or cups for milk, beside the grams (round 37, item 5).
  const kindOf = (item: DoughShoppingItem): ['flour' | 'salt' | 'sugar' | 'oil' | 'milk', number] | null => {
    if (item.tickKey === 'dough_1') return weightUnits(units) === 'imperial' ? null : ['salt', recipe.salt];
    if (item.tickKey === 'dough_sugar') return ['sugar', recipe.sugar ?? 0];
    if (item.kind === 'oil') return ['oil', oilG];
    if (item.tickKey === 'dough_milk') return ['milk', enrichment?.milk ?? 0];
    if (item.tickKey === 'dough_0') return ['flour', recipe.flour - less];
    // Each flour row reads its own grams (round 95: the lookup by type found the first of two flours of one type).
    const part = partIds.findIndex(id => item.tickKey === `dough_flour_${id}`);
    if (part >= 0) return ['flour', recipe.flourParts![part].grams - (part === 0 ? less : 0)];
    return null;
  };
  return items.map(item => {
    const k = kindOf(item);
    const vol = k ? volumeText(k[0], k[1], units, locale) : null;
    return vol ? { ...item, hint: [k![0] === 'flour' ? vol.charAt(0).toLowerCase() + vol.slice(1) : vol, item.hint].filter(Boolean).join(' · ') } : item;
  });
}

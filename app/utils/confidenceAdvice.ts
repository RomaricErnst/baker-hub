/*
 * Round 75 (4): where the models are least sure, one line of baking advice instead of a score or a warning.
 *
 * The yeast model's methodology (How Baker Hub calculates, "Where the evidence is thin"; docs/YEAST-MODEL.md §12.3,
 * "Coverage per regime") names the regimes that rest on fewer than three strong independent sources: hot kitchens
 * from 28 °C, cool kitchens below 18 °C, the long fridge hold and the fridge poolish. The thresholds are the fit's own
 * regime rule (`regime_of` in docs/yeast-model/fit3/data3.py): a dough whose fridge time is more than half its
 * fermentation is "cold"; a room phase at 27.5 °C or more is "hot" (a kitchen set in whole degrees: 28 °C and up);
 * below 18 °C is "cool"; a poolish with any time in the fridge is "fridge poolish". A sourdough bake's timing rests on
 * the starter, which the engine cannot see. tests/round75.test.cjs checks these numbers against the fit's rule and the
 * page's sentence.
 *
 * Display only: nothing here changes a plan or a recipe.
 */

/** A kitchen at or above this is the hot regime (whole degrees; the fit's rule is 27.5 °C). */
export const HOT_KITCHEN_C = 28;
/** A kitchen below this is the cool regime. */
export const COOL_KITCHEN_C = 18;
/** A plan whose fridge hours are more than this share of Start Dough → bake is the long-fridge (cold) regime. */
export const LONG_FRIDGE_SHARE = 0.5;

export type ConfidenceKey = 'warm' | 'cool' | 'fridge' | 'poolishFridge' | 'starter';

export type ConfidenceInput = {
  /** The kitchen temperature the plan uses, °C. */
  kitchenC: number;
  /** Hours from Start Dough to the bake, and the plan's hours in the fridge. */
  planH: number | null;
  fridgeH: number;
  /** A levain dough (sourdough): only the starter's line. */
  sourdough: boolean;
  /** A poolish stored in the fridge (any fridge time). */
  poolishInFridge: boolean;
  /** No finger test in this bake's steps (round 115): a loaf out of the fridge as the oven heats, a bread with its own sign. */
  noFingerTest?: boolean;
};

/** The scenarios this bake is in, in reading order: the kitchen, the fridge, the poolish; or the starter. */
export function confidenceKeys(i: ConfidenceInput): ConfidenceKey[] {
  if (i.sourdough) return ['starter'];
  const out: ConfidenceKey[] = [];
  if (i.kitchenC >= HOT_KITCHEN_C) out.push('warm');
  else if (i.kitchenC < COOL_KITCHEN_C) out.push('cool');
  if (!i.noFingerTest && i.planH != null && i.planH > 0 && i.fridgeH > LONG_FRIDGE_SHARE * i.planH) out.push('fridge');
  if (i.poolishInFridge) out.push('poolishFridge');
  return out;
}

const LINES: Record<ConfidenceKey, [string, string]> = {
  warm: ['Warm kitchen: check the rise a little earlier.', 'Cuisine chaude : vérifiez la pousse un peu plus tôt.'],
  cool: ['Your dough may need longer: check its volume before moving on.', 'Votre pâte peut demander plus de temps : vérifiez son volume avant de passer à la suite.'],
  fridge: ['Fridges vary: the finger test decides, not the clock.', 'Chaque frigo est différent : fiez-vous au test du doigt.'],
  poolishFridge: ['Check for bubbles and a surface starting to flatten.', 'Vérifiez les bulles et une surface qui commence à s’aplanir.'],
  starter: ['Your starter’s condition comes before the estimated time.', 'L’état de votre levain passe avant l’heure estimée.'],
};

export function confidenceLine(key: ConfidenceKey, locale: string): string {
  return LINES[key][locale.startsWith('fr') ? 1 : 0];
}

/** The lines for "Why this recipe?", one per scenario. */
export function confidenceLines(i: ConfidenceInput, locale: string): { key: ConfidenceKey; text: string }[] {
  return confidenceKeys(i).map(key => ({ key, text: confidenceLine(key, locale) }));
}

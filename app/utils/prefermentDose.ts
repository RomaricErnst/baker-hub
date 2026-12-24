// Yeast is shown to what a kitchen scale reads (14 Nov 2026 audit: "0.524 g" beside advice to use
// a scale reading 0.1 g): one decimal from 0.1 g, one significant figure below. The exact dose
// stays in the dilution arithmetic and, in Custom, in the baker's percentage.
export function formatPrefermentDose(grams: number, locale='en'): string {
  if (!Number.isFinite(grams) || grams <= 0) return '0 g';
  const nf = grams >= 0.1 ? new Intl.NumberFormat(locale,{maximumFractionDigits:grams < 10 ? 1 : 0}) : new Intl.NumberFormat(locale,{maximumSignificantDigits:1});
  return `${nf.format(grams)} g`;
}

export function prefermentDilution(doseGrams: number, prefermentWaterGrams: number, limitGrams = 0.5) {
  if (!Number.isFinite(doseGrams) || !Number.isFinite(prefermentWaterGrams)
    || doseGrams <= 0 || doseGrams >= limitGrams) return null;
  // 1 g of the selected yeast in 99 g water makes a 1% suspension by mass.
  // Only the water in the aliquot enters the dough, not the discarded stock.
  const solutionGrams = doseGrams * 100;
  const waterInSolutionGrams = doseGrams * 99;
  if (waterInSolutionGrams > prefermentWaterGrams) return null;
  return { solutionGrams, waterInSolutionGrams,
    remainingWaterGrams: prefermentWaterGrams - waterInSolutionGrams };
}



// Final-dough yeast is split to hundredths of a gram between mixing batches.
export function formatYeastDose(grams:number, locale='en') {
  if (!(grams > 0) || !Number.isFinite(grams)) return '0 g';
  // One rule with the preferment dose: 0.5 g, 1.6 g, 4.5 g.
  if (grams < 10) return formatPrefermentDose(grams,locale);
  return `${new Intl.NumberFormat(locale,{maximumFractionDigits:1}).format(grams)} g`;
}

/** All the yeast the baker weighs for a recipe, in the selected yeast: the preferment's dose plus the
 * final dough's share when a poolish would be past its peak with all of it (data.ts), else the direct dose. */
export function recipeYeastTotal(recipe: { preferment?: { prefYeastGrams: number; finalYeastGrams?: number } | null; yeast?: { convertedGrams: number } | null } | null | undefined): number | undefined {
  if (!recipe) return undefined;
  return recipe.preferment != null ? recipe.preferment.prefYeastGrams + (recipe.preferment.finalYeastGrams ?? 0) : recipe.yeast?.convertedGrams;
}

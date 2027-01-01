// The styles' hydration zones: Fine-tune's box bounds and its "Classic for this style" range, and Maestro's range
// (round 61, item 1: Maestro told a Nuvola baker 62–68 % beside the app's 65–73 %). Moved from page.tsx.
export const STYLE_HYDRATION_ZONES: Record<string, {
  min: number; classicMin: number; classicMax: number; advancedMax: number; max: number; name: string;
}> = {
  neapolitan:    { min: 55, classicMin: 60, classicMax: 65, advancedMax: 70, max: 80, name: 'Neapolitan' },
  // Round 59: the canotto manifesto's 65–78 %, the central band of the recipes 65–73 % (median 70).
  contemporary:  { min: 60, classicMin: 65, classicMax: 73, advancedMax: 78, max: 85, name: 'Contemporary Neapolitan' },
  newyork:       { min: 57, classicMin: 62, classicMax: 67, advancedMax: 72, max: 82, name: 'New York' },
  roman:         { min: 65, classicMin: 72, classicMax: 80, advancedMax: 85, max: 90, name: 'Roman Teglia' },
  // Round 124: thin pizza rolled with a pin or a sheeter. Tonda romana about 55–57 %; US thin crust 50 % with oil, some
  // pizzerias 40 % (Pizza Today, "Tackling the New Craze of Thin Crusted Pizzas"). It had no range: 40 % was refused.
  pizza_romana:  { min: 40, classicMin: 52, classicMax: 60, advancedMax: 65, max: 72, name: 'Thin Roman' },
  pan:           { min: 60, classicMin: 65, classicMax: 72, advancedMax: 78, max: 85, name: 'Pan/Detroit' },
  sourdough:     { min: 60, classicMin: 68, classicMax: 76, advancedMax: 82, max: 88, name: 'Sourdough Pizza' },
  pain_campagne: { min: 60, classicMin: 68, classicMax: 75, advancedMax: 80, max: 85, name: 'Pain de Campagne' },
  pain_levain:   { min: 62, classicMin: 70, classicMax: 78, advancedMax: 84, max: 90, name: 'Pain au Levain' },
  baguette:      { min: 58, classicMin: 65, classicMax: 70, advancedMax: 75, max: 80, name: 'Baguette' },
  pain_complet:  { min: 62, classicMin: 68, classicMax: 75, advancedMax: 80, max: 85, name: 'Pain Complet' },
  pain_seigle:   { min: 65, classicMin: 72, classicMax: 80, advancedMax: 85, max: 90, name: 'Pain de Seigle' },
  pain_au_seigle: { min: 62, classicMin: 68, classicMax: 75, advancedMax: 80, max: 85, name: 'Pain au Seigle' },
  fougasse:      { min: 65, classicMin: 70, classicMax: 78, advancedMax: 83, max: 88, name: 'Fougasse' },
  brioche:       { min: 45, classicMin: 50, classicMax: 58, advancedMax: 65, max: 72, name: 'Brioche' },
  pain_mie:      { min: 55, classicMin: 60, classicMax: 65, advancedMax: 70, max: 75, name: 'Pain de Mie' },
  pain_viennois: { min: 48, classicMin: 52, classicMax: 65, advancedMax: 70, max: 75, name: 'Pain Viennois' },
};
export const FALLBACK_ZONE = { min: 50, classicMin: 60, classicMax: 70, advancedMax: 78, max: 85, name: 'Custom' };

/** Round 124: a rolled dough under half its flour in water does not come together or roll out on water alone; 8–15 % oil
 *  does it (Pizza Today: 10–15 % in thin-crust dough, mixed in before the water; the owner's restaurant: 40 %, 10 % oil). */
export function dryRolledDough(styleKey: string | null | undefined, hydration: number): boolean { return styleKey === 'pizza_romana' && hydration < 50; }
export const DRY_DOUGH_OIL_FROM = 8, DRY_DOUGH_OIL = 10, ROLLED_OIL_MAX = 15;

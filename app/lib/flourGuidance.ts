import { FLOUR_DATA, type FlourBlend } from '../data';

// Buying guidance for the existing style formulas, not a change to their hydration.
const recommendations: Record<string, {fr:string;en:string}> = {
  neapolitan: {fr:'Farine à pizza 00 (type Pizzeria ou équivalent)',en:'00 pizza flour (Pizzeria type or equivalent)'},
  newyork: {fr:'Farine de blé panifiable forte (13 % de protéines ou plus)',en:'Strong bread flour (13% protein or more)'},
  pizza_romana: {fr:'Farine à pizza mi-forte (W250–280)',en:'Medium-strong pizza flour (W250–280)'},
  roman: {fr:'Farine de blé forte pour pizza (W300 ou plus)',en:'Strong pizza flour (W300 or higher)'},
  sourdough: {fr:'Farine de blé panifiable forte (T65 ou 00 forte)',en:'Strong bread flour or strong 00 flour'},
  pain_campagne: {fr:'Farine de blé panifiable T65 (85 %) et farine de seigle T130 (15 %)',en:'White bread flour, French T65 (85%), and rye flour, French T130 (15%)'},
  pain_levain: {fr:'Farine de blé panifiable forte T65 ou équivalent',en:'Strong white bread flour (French T65 or equivalent)'},
  pain_complet: {fr:'Farine de blé complète T110 ou T150',en:'Wholemeal wheat flour (French T110 or T150)'},
  pain_seigle: {fr:'Farine de seigle T130/T170 (70 %) et farine de blé panifiable T65 (30 %)',en:'Rye flour, French T130/T170 (70%), and white bread flour, French T65 (30%)'},
  pain_au_seigle: {fr:'Farine de blé panifiable T65 (70 %) et farine de seigle T130 (30 %)',en:'White bread flour, French T65 (70%), and rye flour, French T130 (30%)'},
  brioche: {fr:'Farine de blé de force pour brioche (T45/T55 de gruau ou équivalent)',en:'Strong white flour suitable for brioche (bread flour or equivalent)'},
  pain_viennois: {fr:'Farine de blé T45 ou T55, sans levure incorporée',en:'Plain white wheat flour (French T45 or T55), not self-raising'},
  pain_mie: {fr:'Farine de blé T55, sans levure incorporée',en:'Plain white wheat flour (French T55), not self-raising'},
  piadina: {fr:'Farine de blé T55, sans levure incorporée',en:'Plain white wheat flour (French T55), not self-raising'},
};

// US names (round 29, H1: en-US read "Strong bread flour", a UK term; US mills sell "bread flour", 12.5–13 % protein:
// King Arthur 12.7 %, Gold Medal Better for Bread 12–13 %), whole wheat, all-purpose, not self-rising.
const usRecommendations: Record<string, string> = {
  newyork: 'Bread flour (12.5%+ protein)',
  sourdough: 'Bread flour (12.5%+ protein) or strong 00 flour',
  pain_campagne: 'Bread flour, French T65 (85%), and rye flour, French T130 (15%)',
  pain_levain: 'Bread flour (12.5%+ protein, French T65 or equivalent)',
  pain_complet: 'Whole wheat flour (French T110 or T150)',
  pain_seigle: 'Rye flour, French T130/T170 (70%), and bread flour, French T65 (30%)',
  pain_au_seigle: 'Bread flour, French T65 (70%), and rye flour, French T130 (30%)',
  brioche: 'Bread flour (12.5%+ protein), for brioche',
  pain_viennois: 'All-purpose flour (French T45 or T55), not self-rising',
  pain_mie: 'All-purpose flour (French T55), not self-rising',
  piadina: 'All-purpose flour (French T55), not self-rising',
};

export function flourProductName(name:string, locale:string):string {
  return locale==='fr' ? name.replace(/^King Arthur Bread Flour$/i, 'Farine à pain King Arthur') : name;
}

export function recommendedFlourName(styleKey: string, locale: string, us = false): string {
  if (us && locale !== 'fr') return usRecommendations[styleKey] ?? recommendations[styleKey]?.en ?? 'Bread flour (French T65 or equivalent)';
  return (recommendations[styleKey] ?? {
    fr:'Farine de blé panifiable (T65 ou équivalent)',
    en:'White bread flour (French T65 or equivalent)',
  })[locale === 'fr' ? 'fr' : 'en'];
}

export function flourShoppingName(styleKey: string, locale: string, mode: 'simple'|'custom', blend?: FlourBlend, includeBlendPercentages = true, us = false): string {
  if (mode !== 'custom' || !blend) return recommendedFlourName(styleKey, locale, us);
  const name = (key: keyof typeof FLOUR_DATA, custom?: string) => (custom ? flourProductName(custom,locale) : undefined) || (locale === 'fr' ? FLOUR_DATA[key]?.nameFr : FLOUR_DATA[key]?.name) || key;
  const primary = name(blend.flour1, blend.brandProduct);
  if (!blend.flour2 || blend.ratio1 >= 100) return primary;
  const third = blend.flour3 && blend.ratio2 !== undefined && blend.ratio1 + blend.ratio2 < 100;
  // A primary-flour preferment or starter changes total-flour proportions.
  // Their aggregate buying label must not present final-dough ratios as totals.
  if (!includeBlendPercentages) {
    const names = [primary, name(blend.flour2, blend.customFlour2Name)];
    if (third) names.push(name(blend.flour3!, blend.customFlour3Name));
    return names.join(' + ');
  }
  const parts = [`${blend.ratio1} % ${primary}`, `${third ? blend.ratio2 : 100-blend.ratio1} % ${name(blend.flour2, blend.customFlour2Name)}`];
  if (third) parts.push(`${100-blend.ratio1-blend.ratio2!} % ${name(blend.flour3!, blend.customFlour3Name)}`);
  return parts.join(' + ');
}

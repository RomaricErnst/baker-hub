import { FLOUR_DATA, type FlourBlend } from '../data';
import { canadaReader, shoppingPlace } from '../utils/units';

// Buying guidance for the existing style formulas, not a change to their hydration.
const recommendations: Record<string, {fr:string;en:string}> = {
  // Round 107 (Camille, Lyon: "a decision she cannot make"; owner's plan: supermarket T45/T55 works).
  neapolitan: {fr:'Farine à pizza 00 (ou T45/T55 du supermarché)',en:'00 pizza flour (Pizzeria type or equivalent)'},
  contemporary: {fr:'Farine à pizza 00 ou type 0 de force moyenne (W 250–340, par ex. Caputo Nuvola)',en:'00 or type 0 pizza flour of medium strength (W 250–340, e.g. Caputo Nuvola)'},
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
  // Round 131 (Dan twice: "W250–280 means nothing on an American bag"): the protein these bags print, not W.
  contemporary: '00 or bread flour (12.5–13.5% protein, e.g. Caputo Nuvola)',
  pizza_romana: '00 or bread flour (12–13% protein)',
  roman: 'Strong 00 or bread flour (13% protein or more)',
  newyork: 'Bread flour (12.5%+ protein)',
  sourdough: 'Bread flour (12.5%+ protein) or strong 00 flour',
  // Round 50 (11): American names only (an American list read "French T65 or equivalent").
  pain_campagne: 'Bread flour (85%) and rye flour (15%)',
  pain_levain: 'Bread flour (12.5%+ protein)',
  pain_complet: 'Whole wheat flour',
  pain_seigle: 'Rye flour (70%) and bread flour (30%)',
  pain_au_seigle: 'Bread flour (70%) and rye flour (30%)',
  brioche: 'Bread flour (12.5%+ protein), for brioche',
  pain_viennois: 'All-purpose flour, not self-rising',
  pain_mie: 'All-purpose flour, not self-rising',
  piadina: 'All-purpose flour, not self-rising',
};

// Round 52 (P2, Edinburgh: "White bread flour (French T65 or equivalent)" is not on a UK shelf): British names for a
// British reader (en-GB), as the shops label them.
const ukRecommendations: Record<string, string> = {
  // Round 131: British bags print protein, not W.
  contemporary: '00 or strong white bread flour (12.5–13.5% protein, e.g. Caputo Nuvola)',
  pizza_romana: '00 or strong white bread flour (12–13% protein)',
  roman: 'Strong 00 or white bread flour (13% protein or more)',
  newyork: 'Strong white bread flour (13% protein or more)',
  sourdough: 'Strong white bread flour or strong 00 flour',
  pain_campagne: 'Strong white bread flour (85%) and rye flour (15%)',
  pain_levain: 'Strong white bread flour',
  pain_complet: 'Strong wholemeal bread flour',
  pain_seigle: 'Rye flour (70%) and strong white bread flour (30%)',
  pain_au_seigle: 'Strong white bread flour (70%) and rye flour (30%)',
  brioche: 'Strong white bread flour, for brioche',
  pain_viennois: 'Plain flour, not self-raising',
  pain_mie: 'Plain flour, not self-raising',
  piadina: 'Plain flour, not self-raising',
};

// Round 56 (owner, Montréal: "French T65 or equivalent" on a Canadian shelf): Canadian names, with the mills' own
// products as examples (Robin Hood Best for Bread 13.3 %, Rogers bread flour 13.5 %; Canadian all-purpose is a hard-wheat
// flour, Five Roses 13.3 %), and the Canadian French terms where they differ from France's (« farine tout usage »,
// « farine à pain », « blé entier »).
const caRecommendations: Record<string, {fr:string;en:string}> = {
  newyork: {fr:'Farine à pain (13 % de protéines ou plus, p. ex. Robin Hood)',en:'Bread flour (13% protein or more, e.g. Robin Hood Best for Bread)'},
  sourdough: {fr:'Farine à pain ou farine 00 forte',en:'Bread flour or strong 00 flour'},
  pain_campagne: {fr:'Farine à pain (85 %) et farine de seigle (15 %)',en:'Bread flour (85%) and rye flour (15%)'},
  pain_levain: {fr:'Farine à pain (p. ex. Robin Hood)',en:'Bread flour (e.g. Robin Hood Best for Bread)'},
  pain_complet: {fr:'Farine de blé entier',en:'Whole wheat flour'},
  pain_seigle: {fr:'Farine de seigle (70 %) et farine à pain (30 %)',en:'Rye flour (70%) and bread flour (30%)'},
  pain_au_seigle: {fr:'Farine à pain (70 %) et farine de seigle (30 %)',en:'Bread flour (70%) and rye flour (30%)'},
  brioche: {fr:'Farine à pain, pour brioche',en:'Bread flour, for brioche'},
  pain_viennois: {fr:'Farine tout usage (p. ex. Five Roses), sans levure incorporée',en:'All-purpose flour (e.g. Five Roses), not self-rising'},
  pain_mie: {fr:'Farine tout usage (p. ex. Five Roses), sans levure incorporée',en:'All-purpose flour (e.g. Five Roses), not self-rising'},
  piadina: {fr:'Farine tout usage (p. ex. Five Roses), sans levure incorporée',en:'All-purpose flour (e.g. Five Roses), not self-rising'},
};

// Round 96 (owner: country names worth the setting): Australian and Singapore shelf names. Australia sells "plain flour"
// and "baker's flour" or "bread & pizza flour" (Woolworths: Laucke Wallaby Bakers Flour; Coles: Lighthouse Bread & Pizza);
// Singapore "bread flour (high protein)" and "plain flour (all purpose)" (FairPrice: Bake King). Sources: round 96 file.
const auRecommendations: Record<string, string> = {
  newyork: 'Bread flour or baker’s flour (13% protein or more)',
  sourdough: 'Bread flour or baker’s flour, or strong 00 flour',
  pain_campagne: 'Baker’s flour (85%) and rye flour (15%)',
  pain_levain: 'Bread flour or baker’s flour',
  pain_complet: 'Wholemeal plain flour',
  pain_seigle: 'Rye flour (70%) and baker’s flour (30%)',
  pain_au_seigle: 'Baker’s flour (70%) and rye flour (30%)',
  brioche: 'Bread flour or baker’s flour, for brioche',
  pain_viennois: 'Plain flour, not self-raising',
  pain_mie: 'Plain flour, not self-raising',
  piadina: 'Plain flour, not self-raising',
};
const sgRecommendations: Record<string, string> = {
  newyork: 'Bread flour (high protein, 13% or more)',
  sourdough: 'Bread flour (high protein) or strong 00 flour',
  pain_campagne: 'Bread flour (85%) and rye flour (15%)',
  pain_levain: 'Bread flour (high protein)',
  pain_complet: 'Wholemeal flour',
  pain_seigle: 'Rye flour (70%) and bread flour (30%)',
  pain_au_seigle: 'Bread flour (70%) and rye flour (30%)',
  brioche: 'Bread flour (high protein), for brioche',
  pain_viennois: 'Plain flour (all-purpose), not self-raising',
  pain_mie: 'Plain flour (all-purpose), not self-raising',
  piadina: 'Plain flour (all-purpose), not self-raising',
};
// Round 97 (owner: Vietnam as a shopping country): the shelf names in Vietnam, with the Vietnamese shelf word in brackets.
// Supermarkets sell "bột mì bánh mì" (Meizan, at WinMart, Bách Hóa Xanh, AEON, MM Mega Market) and Bakers' Choice
// "bột mì số 13" (LOTTE Mart), and "bột mì đa dụng" (all-purpose). Sources: round 97 file. EN and FR.
const vnRecommendations: Record<string, {fr:string;en:string}> = {
  newyork: {fr:'Farine à pain (bột mì bánh mì ou số 13)',en:'Bread flour (bột mì bánh mì or số 13)'},
  sourdough: {fr:'Farine à pain (bột mì bánh mì ou số 13) ou farine 00 forte',en:'Bread flour (bột mì bánh mì or số 13) or strong 00 flour'},
  pain_campagne: {fr:'Farine à pain (85 %) et farine de seigle (15 %)',en:'Bread flour (85%) and rye flour (15%)'},
  pain_levain: {fr:'Farine à pain (bột mì bánh mì ou số 13)',en:'Bread flour (bột mì bánh mì or số 13)'},
  pain_complet: {fr:'Farine complète (bột mì nguyên cám)',en:'Wholemeal flour (bột mì nguyên cám)'},
  pain_seigle: {fr:'Farine de seigle (70 %) et farine à pain (30 %)',en:'Rye flour (70%) and bread flour (30%)'},
  pain_au_seigle: {fr:'Farine à pain (70 %) et farine de seigle (30 %)',en:'Bread flour (70%) and rye flour (30%)'},
  brioche: {fr:'Farine à pain (bột mì bánh mì), pour brioche',en:'Bread flour (bột mì bánh mì), for brioche'},
  pain_viennois: {fr:'Farine tout usage (bột mì đa dụng), sans levure incorporée',en:'All-purpose flour (bột mì đa dụng), not self-raising'},
  pain_mie: {fr:'Farine tout usage (bột mì đa dụng), sans levure incorporée',en:'All-purpose flour (bột mì đa dụng), not self-raising'},
  piadina: {fr:'Farine tout usage (bột mì đa dụng), sans levure incorporée',en:'All-purpose flour (bột mì đa dụng), not self-raising'},
};
// Thailand (owner, 24 Dec 2026): the shelf names in Thailand, with the Thai shelf word in brackets. Supermarkets sell
// "แป้งขนมปัง" (bread flour: White Swan at Tops, Red Bell at Big C and Lotus's), "แป้งอเนกประสงค์" (all-purpose: Kite at
// Tops, Frog at Big C, Blue Bell at Lotus's), "แป้งโฮลวีท" (whole wheat) and "แป้งไรย์" (rye). Sources: the round's file.
const thRecommendations: Record<string, {fr:string;en:string}> = {
  newyork: {fr:'Farine à pain (แป้งขนมปัง)',en:'Bread flour (แป้งขนมปัง)'},
  sourdough: {fr:'Farine à pain (แป้งขนมปัง) ou farine 00 forte',en:'Bread flour (แป้งขนมปัง) or strong 00 flour'},
  pain_campagne: {fr:'Farine à pain (85 %) et farine de seigle (15 %)',en:'Bread flour (85%) and rye flour (15%)'},
  pain_levain: {fr:'Farine à pain (แป้งขนมปัง)',en:'Bread flour (แป้งขนมปัง)'},
  pain_complet: {fr:'Farine complète (แป้งโฮลวีท)',en:'Whole wheat flour (แป้งโฮลวีท)'},
  pain_seigle: {fr:'Farine de seigle (70 %) et farine à pain (30 %)',en:'Rye flour (70%) and bread flour (30%)'},
  pain_au_seigle: {fr:'Farine à pain (70 %) et farine de seigle (30 %)',en:'Bread flour (70%) and rye flour (30%)'},
  brioche: {fr:'Farine à pain (แป้งขนมปัง), pour brioche',en:'Bread flour (แป้งขนมปัง), for brioche'},
  pain_viennois: {fr:'Farine tout usage (แป้งอเนกประสงค์), sans levure incorporée',en:'All-purpose flour (แป้งอเนกประสงค์), not self-raising'},
  pain_mie: {fr:'Farine tout usage (แป้งอเนกประสงค์), sans levure incorporée',en:'All-purpose flour (แป้งอเนกประสงค์), not self-raising'},
  piadina: {fr:'Farine tout usage (แป้งอเนกประสงค์), sans levure incorporée',en:'All-purpose flour (แป้งอเนกประสงค์), not self-raising'},
};
/** The shopping country, read only in a browser (the menu's choice, else the browser's region). */
const placeIs = (place: string) => typeof window !== 'undefined' && shoppingPlace() === place;

export function flourProductName(name:string, locale:string):string {
  return locale==='fr' ? name.replace(/^King Arthur Bread Flour$/i, 'Farine à pain King Arthur') : name;
}

export function recommendedFlourName(styleKey: string, locale: string, us = false): string {
  const ca = canadaReader() ? caRecommendations[styleKey] : undefined;
  if (ca) return ca[locale === 'fr' ? 'fr' : 'en'];
  if (us && locale !== 'fr') return usRecommendations[styleKey] ?? recommendations[styleKey]?.en ?? 'Bread flour';
  // Round 96: British names follow the shopping country (en-GB browsers default to it, as before), not the browser alone.
  if (locale !== 'fr' && placeIs('uk')) return ukRecommendations[styleKey] ?? (recommendations[styleKey] ? recommendations[styleKey].en : 'Strong white bread flour');
  if (locale !== 'fr' && placeIs('australia')) return auRecommendations[styleKey] ?? (recommendations[styleKey] && !/French/.test(recommendations[styleKey].en) ? recommendations[styleKey].en : 'Bread flour or baker’s flour');
  const vn = placeIs('vietnam') ? vnRecommendations[styleKey] : placeIs('thailand') ? thRecommendations[styleKey] : undefined;
  if (vn) return vn[locale === 'fr' ? 'fr' : 'en'];
  if (locale !== 'fr' && placeIs('singapore')) return sgRecommendations[styleKey] ?? (recommendations[styleKey] && !/French/.test(recommendations[styleKey].en) ? recommendations[styleKey].en : 'Bread flour (high protein)');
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

/** Round 93 (owner's design): the Recipe's flour sub-line as two short lines instead of one parenthesised wrap, same
 *  facts and words: "00 or type 0 pizza flour · medium strength" then "W 250–340 · e.g. Caputo Nuvola". Only a name
 *  that ends in one parenthesis is split; any other name stays one line. */
export function flourGuidanceLines(name: string): string[] {
  const m = /^([^()]+?) \(([^()]+)\)$/.exec(name);
  if (!m) return [name];
  const first = m[1].replace(/ of (medium strength)$/, ' · $1').replace(/ de (force moyenne)$/, ' · $1');
  const second = m[2].replace(/, (e\.g\.|par ex\.|p\. ex\.) /, ' · $1 ');
  return [first, second];
}

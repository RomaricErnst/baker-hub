/** Each bread appears once; grouping describes its shape/use, not a required meal. */
export const BREAD_GROUPS = [
 {id:'loaves',fr:'Pains à trancher',en:'Loaves',keys:['pain_campagne','pain_levain','pain_complet','pain_seigle','pain_au_seigle','pain_mie']},
 {id:'sandwich',fr:'Pains à garnir',en:'Sandwich breads',keys:['baguette','ciabatta','bagel','pan_bagnat','panuozzo']},
 {id:'flat',fr:'Pitas & wraps',en:'Pitas & wraps',keys:['pita','greek_pita','kebab_bread','batbout','laffa','piadina']},
 {id:'sharing',fr:'Brioches & partage',en:'Brioches & sharing',keys:['focaccia','brioche','pain_viennois','fougasse']},
] as const;

/** Round 56 (owner, 9 Dec): the breads that offer fillings, the one list every fillings door reads (the Recipe's
 * "Choose fillings (optional)", the navigator, the meal idea, shopping, preparation and serving, through
 * `sandwichFamilyForStyle`). Every other bread has none: the loaves to slice (campagne, levain, complet, seigle, au
 * seigle), brioche, pain viennois and fougasse. A saved bake of those with fillings picked keeps them in its data; they
 * are simply not offered. */
export const FILLINGS_BREADS: ReadonlySet<string> = new Set(['pain_mie','baguette','ciabatta','bagel','pan_bagnat','panuozzo','pita','greek_pita','kebab_bread','batbout','laffa','piadina','focaccia']);
export function breadOffersFillings(styleKey: string | null | undefined): boolean { return !!styleKey && FILLINGS_BREADS.has(styleKey === 'bagels' ? 'bagel' : styleKey); }

/** Meal ideas illustrate possible uses; selecting a bread does not select its filling (breads with fillings only). */
export const BREAD_MEAL_EXAMPLES: Record<string, {recipeId:string; kind:'tartine'|'sandwich'|'wrap'; image?:string}> = {
  pain_mie:{recipeId:'pain_mie-club-sandwich',kind:'sandwich'},
  baguette:{recipeId:'baguette-jambon-beurre',kind:'sandwich'},
  focaccia:{recipeId:'focaccia-caprese',kind:'sandwich'},
  ciabatta:{recipeId:'ciabatta-caprese',kind:'sandwich'},
  bagel:{recipeId:'bagel-saumon-cream-cheese',kind:'sandwich'},
  pan_bagnat:{recipeId:'pan_bagnat-nicois',kind:'sandwich'},
  panuozzo:{recipeId:'panuozzo-pancetta-mozza',kind:'sandwich'},
  pita:{recipeId:'pita-poulet-cru-citron',kind:'sandwich'},
  greek_pita:{recipeId:'greek_pita-poulet-tzatziki',kind:'wrap'},
  kebab_bread:{recipeId:'kebab_bread-boeuf-classique',kind:'sandwich'},
  batbout:{recipeId:'batbout-thon-olive',kind:'sandwich'},
  laffa:{recipeId:'laffa-falafel-houmous',kind:'wrap'},
  piadina:{recipeId:'piadina-crudo-squacquerone',kind:'wrap'},
};

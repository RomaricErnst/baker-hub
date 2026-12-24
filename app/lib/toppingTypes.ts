// Types only — no data.
// RULE: Every user-facing string uses Locale { en: string; fr: string }
// Components always render value[locale] — never value.en directly
// To add a filter: add to the union here → TypeScript flags every pizza missing it
// To rename: change here → compiler shows every affected location

export type Locale = { en: string; fr: string }

export type Season = 'spring' | 'summer' | 'autumn' | 'winter' | 'all'

export type BaseType =
  | 'tomato_raw'
  | 'tomato_cooked'
  | 'tomato_concentrate'
  | 'bianca_cream'
  | 'bianca_oil'
  | 'bianca_ricotta'
  | 'pesto'
  | 'nduja'
  | 'truffle_cream'
  | 'bbq'
  | 'miso'
  | 'harissa'
  | 'zaatar'
  | 'vodka_cream'
  | 'other'

export type Category =
  | 'classic_italian'
  | 'meat'
  | 'seafood'
  | 'veg'
  | 'white'
  | 'modern'
  | 'fusion'
  | 'gourmet'
  | 'french_regional'
  | 'dessert'

export type RegionTag =
  | 'neapolitan' | 'roman'    | 'sicilian'
  | 'ligurian'   | 'venetian' | 'calabrian'
  | 'italian'
  | 'alsace'     | 'bretagne' | 'savoie'
  | 'provence'   | 'basque'   | 'lyonnais'
  | 'nord'       | 'normandie'
  | 'french'
  | 'american'   | 'asian'    | 'fusion'
  | 'spanish'    | 'middle_eastern' | 'north_african'
  | 'japanese'   | 'korean'
  | 'chinese'    | 'singaporean' | 'thai'
  | 'vietnamese' | 'indonesian'
  | 'northern_italian'

export type OccasionTag =
  | 'classic' | 'spicy' | 'kids'
  | 'party'   | 'impress' | 'quick'

export type FlavorChip = 'light' | 'rich' | 'mild' | 'bold' | 'creative' | 'spicy'

export type DietaryTag =
  | 'veg' | 'vegan' | 'pescatarian'
  | 'dairy_free' | 'gluten_aware'
  | 'halal' | 'kosher'
  | 'no_pork' | 'no_nuts' | 'no_fish'

export type BudgetTier     = 1 | 2 | 3
export type ComplexityTier = 1 | 2 | 3
export type OvenTempTag    = 'high' | 'mid' | 'low'

export type StyleKey =
  | 'neapolitan' | 'contemporary' | 'sourdough' | 'pizza_romana'
  | 'roman'      | 'newyork'   | 'pan'

export type ShoppingContext =
  | 'singapore' | 'france' | 'uk'
  | 'us' | 'australia' | 'canada' | 'vietnam' | 'thailand' | 'international'

export type ShopEntry = {
  shops: string[]
  online?: string[]
  note?: string | Locale
}

export type WhereToFind = Partial<Record<ShoppingContext, ShopEntry>>

// Wine: category only — all wines in same category produce identical filter results
export type WineCategory =
  | 'lr'   // light red:   Pinot Noir, Gamay, Beaujolais
  | 'fr'   // full red:    Barolo, Cabernet, Syrah, Malbec
  | 'cw'   // crisp white: Sauvignon Blanc, Pinot Grigio, Chablis
  | 'rw'   // rich white:  Chardonnay, Viognier, White Burgundy
  | 'sp'   // sparkling:   Champagne, Prosecco, Crémant
  | 'ro'   // rosé:        Provence, Tavel, Bandol

export type IngredientCategory =
  | 'sauce' | 'cheese' | 'meat' | 'seafood'
  | 'veg'   | 'finish' | 'base' | 'spice'

export type BakeOrder = 'before' | 'after'
// before = goes on before baking
// after  = added after baking — shown separately in Party Time tab

export type IngredientUnit =
  | 'g'      // grams
  | 'ml'     // millilitres
  | 'pcs'    // whole pieces (burrata, eggs, figs)
  | 'slices' // charcuterie slices
  | 'leaves' // herb leaves (basil)
  | 'sprigs' // herb sprigs (thyme, rosemary)
  | 'tbsp'   // tablespoons (capers, honey, oil)
  | 'pinch'  // pinch (oregano, pepper, salt)
  | 'drizzle' // finishing drizzle (olive oil, caramel)

export type IngredientQty = {
  amount: number
  unit: IngredientUnit
  noteEN?: string
  noteFR?: string
}

export type IngredientSubstitution = {
  name: Locale
  note?: Locale
  availableIn?: ShoppingContext[]
  brandExamples?: Partial<Record<ShoppingContext, string[]>>
}

export type Ingredient = {
  id: string
  name: Locale
  category: IngredientCategory
  bakeOrder: BakeOrder
  prepNote?: { en: string; fr: string; timing?: number }
  prepNoteByStyle?: Partial<Record<StyleKey, { en: string; fr: string; timing?: number }>>
  goodEnough?: IngredientSubstitution   // close alternative — "Also great:"
  compromise?: IngredientSubstitution   // works but noticeably different — "If not available:"
  localSwap?: Partial<Record<ShoppingContext, IngredientSubstitution>>
  whereToFind?: WhereToFind
  confusingNote?: Locale    // triggers ⓘ badge in UI
  isCommonPantry?: boolean  // pre-ticked in shopping list
  qtyPerPizza?: IngredientQty  // quantity for one 30cm pizza
  hardToFind?: boolean         // true = show substitution proactively in shopping list
  // Quantity multiplier per style relative to base qtyPerPizza
  // e.g. { roman: 1.4, pan: 1.5 } = 40% more for Teglia, 50% more for Pan
  qtyMultiplierByStyle?: Partial<Record<StyleKey, number>>
  // Override bakeOrder for specific styles
  // e.g. { pan: 'after' } = sauce goes on TOP for Detroit
  bakeOrderByStyle?: Partial<Record<StyleKey, BakeOrder>>
}

export type Pizza = {
  preparationSequence?: Locale
  // Core identity
  id: string
  name: Locale
  story?: Locale
  // Classification
  category: Category
  region?: RegionTag
  base: BaseType
  season: Season[]          // ['all'] = year-round
  // Filters
  occasion: OccasionTag[]
  dietary: DietaryTag[]
  budget: BudgetTier
  complexity: ComplexityTier
  prepMinutes: number
  ovenTemp: OvenTempTag
  wine: WineCategory[]      // empty = no specific pairing
  // Ingredients — bakeOrder on each drives before/after split in Party Time tab
  ingredients: Ingredient[]
  // Flavour profile — powers sliders (numeric, no translation needed)
  flavour: {
    richness: 1 | 2 | 3 | 4 | 5   // 1=light    5=rich
    boldness: 1 | 2 | 3 | 4 | 5   // 1=delicate 5=bold
    creative: 1 | 2 | 3 | 4 | 5   // 1=classic  5=creative
    refined:  1 | 2 | 3 | 4 | 5   // 1=comfort  5=refined
  }
  // Style compatibility — drives filtering in Pizza Party when baker selects a style
  // If omitted, pizza shows for ALL styles
  compatibleStyles?: StyleKey[]
  // V3 fields — optional, not rendered in V2 UI
  wineNote?: Locale
  funNote?: Locale
  winePairing?: Locale[]
  photoUrl?: string
  bakerPhotoUrl?: string
  shareableId?: string
}

export type PizzaSlot = {
  pizzaId: string | null
  quantity: number
  customizations?: {
    swaps?: Record<string, string>
    notes?: string
  }
}

export type PizzaPartySession = {
  slots: PizzaSlot[]
  shoppingContext: ShoppingContext
  locationConfirmed: boolean
}

export type FilterState = {
  base: BaseType | null
  region: RegionTag | null
  regions: RegionTag[] | null
  occasion: OccasionTag[]
  dietary: DietaryTag[]
  season: Season              // 'all' = no season filter
  wine: WineCategory[]        // empty = no wine filter
  budget: BudgetTier | null
  complexity: ComplexityTier | null
  flavour: FlavorChip[]
  ingredientSearch: string    // free text — matches pizza name + all ingredient names
  ingredientChips?: string[]
  ingredientMatchMode?: 'any' | 'all'
  styleKey?: StyleKey
}

// ─── Label maps — bilingual ───────────────────────────────────

export const BASE_LABELS: Record<BaseType, Locale> = {
  tomato_raw:         { en: 'Tomato (raw)',    fr: 'Tomate crue' },
  tomato_cooked:      { en: 'Tomato (cooked)', fr: 'Tomate cuite' },
  tomato_concentrate: { en: 'Concentrate',     fr: 'Concentré' },
  bianca_cream:       { en: 'Cream',           fr: 'Crème' },
  bianca_oil:         { en: 'Olive oil',       fr: 'Huile d\'olive' },
  bianca_ricotta:     { en: 'Ricotta',         fr: 'Ricotta' },
  pesto:              { en: 'Pesto',           fr: 'Pesto' },
  nduja:              { en: 'Nduja',           fr: 'Nduja' },
  truffle_cream:      { en: 'Truffle',         fr: 'Truffe' },
  bbq:                { en: 'BBQ',             fr: 'BBQ' },
  miso:               { en: 'Miso',            fr: 'Miso' },
  harissa:            { en: 'Harissa',         fr: 'Harissa' },
  zaatar:             { en: "Za'atar",         fr: "Za'atar" },
  vodka_cream:        { en: 'Vodka cream',     fr: 'Crème vodka' },
  other:              { en: 'Other',           fr: 'Autre' },
}

export const OCCASION_LABELS: Record<OccasionTag, Locale> = {
  classic: { en: 'Classic',  fr: 'Classique' },
  spicy:   { en: 'Spicy',    fr: 'Épicé' },
  kids:    { en: 'Kids',     fr: 'Enfants' },
  party:   { en: 'Party',    fr: 'Fête' },
  impress: { en: 'Impress',  fr: 'Impressionner' },
  quick:   { en: 'Quick toppings · ≤10 min', fr: 'Garnitures rapides · ≤10 min' },
}

export const SEASON_LABELS: Record<Season, Locale> = {
  all:    { en: 'All year',  fr: 'Toute l\'année' },
  spring: { en: 'Spring',    fr: 'Printemps' },
  summer: { en: 'Summer',    fr: 'Été' },
  autumn: { en: 'Autumn',    fr: 'Automne' },
  winter: { en: 'Winter',    fr: 'Hiver' },
}

// Wine: selectable category pill (left) + read-only examples (right, informational only)
export const WINE_CATEGORY_LABELS: Record<WineCategory, Locale> = {
  lr: { en: 'Light red',   fr: 'Rouge léger' },
  fr: { en: 'Full red',    fr: 'Rouge puissant' },
  cw: { en: 'Crisp white', fr: 'Blanc frais' },
  rw: { en: 'Rich white',  fr: 'Blanc riche' },
  sp: { en: 'Sparkling',   fr: 'Pétillant' },
  ro: { en: 'Rosé',        fr: 'Rosé' },
}

// Read-only examples shown next to each category pill
// Helps baker recognise which category their bottle belongs to
export const WINE_EXAMPLES: Record<WineCategory, Locale> = {
  lr: { en: 'Pinot Noir · Gamay · Beaujolais · Bardolino',     fr: 'Pinot Noir · Gamay · Beaujolais · Bardolino' },
  fr: { en: 'Barolo · Cabernet · Syrah · Malbec · Primitivo',  fr: 'Barolo · Cabernet · Syrah · Malbec · Primitivo' },
  cw: { en: 'Sauvignon Blanc · Pinot Grigio · Chablis · Gavi', fr: 'Sauvignon Blanc · Pinot Gris · Chablis · Gavi' },
  rw: { en: 'Chardonnay · Viognier · White Burgundy · Soave',  fr: 'Chardonnay · Viognier · Bourgogne blanc · Soave' },
  sp: { en: 'Champagne · Prosecco · Crémant · Franciacorta',   fr: 'Champagne · Prosecco · Crémant · Franciacorta' },
  ro: { en: 'Provence · Tavel · Bandol · Côtes de Provence',   fr: 'Provence · Tavel · Bandol · Côtes de Provence' },
}

export const BUDGET_LABELS: Record<BudgetTier, Locale> = {
  1: { en: '€ Everyday',           fr: '€ Quotidien' },
  2: { en: '€€ Weekend',           fr: '€€ Week-end' },
  3: { en: '€€€ Special occasion', fr: '€€€ Grande occasion' },
}

export const COMPLEXITY_LABELS: Record<ComplexityTier, Locale> = {
  1: { en: 'No cook',    fr: 'Sans cuisson' },
  2: { en: 'Light prep', fr: 'Légère préparation' },
  3: { en: 'Cooked',     fr: 'Cuisiné' },
}

export const INGREDIENT_CATEGORY_LABELS: Record<IngredientCategory, Locale> = {
  sauce:   { en: 'Sauce',   fr: 'Sauce' },
  cheese:  { en: 'Cheese',  fr: 'Fromage' },
  meat:    { en: 'Meat',    fr: 'Viande' },
  seafood: { en: 'Seafood', fr: 'Poisson' },
  veg:     { en: 'Veg',     fr: 'Légume' },
  finish:  { en: 'Finish',  fr: 'Finition' },
  base:    { en: 'Base',    fr: 'Base' },
  spice:   { en: 'Spice',   fr: 'Épice' },
}

export const CATEGORY_LABELS: Record<Category, Locale> = {
  classic_italian: { en: 'Classic Italian',  fr: 'Classique italien' },
  meat:            { en: 'Meat',             fr: 'Viande' },
  seafood:         { en: 'Seafood',          fr: 'Poisson & fruits de mer' },
  veg:             { en: 'Vegetable',        fr: 'Légumes' },
  white:           { en: 'White',            fr: 'Blanche' },
  modern:          { en: 'Modern',           fr: 'Moderne' },
  fusion:          { en: 'Fusion',           fr: 'Fusion' },
  gourmet:         { en: 'Gourmet',          fr: 'Gastronomique' },
  french_regional: { en: 'French Regional',  fr: 'Régionale française' },
  dessert:         { en: 'Dessert',          fr: 'Dessert' },
}

export const REGION_LABELS: Record<RegionTag, Locale> = {
  neapolitan: { en: 'Naples',   fr: 'Naples' },
  roman:      { en: 'Rome',     fr: 'Rome' },
  sicilian:   { en: 'Sicily',   fr: 'Sicile' },
  ligurian:   { en: 'Liguria',  fr: 'Ligurie' },
  venetian:   { en: 'Venice',   fr: 'Venise' },
  calabrian:  { en: 'Calabria', fr: 'Calabre' },
  alsace:     { en: 'Alsace',   fr: 'Alsace' },
  bretagne:   { en: 'Brittany', fr: 'Bretagne' },
  savoie:     { en: 'Savoie',   fr: 'Savoie' },
  provence:   { en: 'Provence', fr: 'Provence' },
  basque:     { en: 'Basque',   fr: 'Pays Basque' },
  lyonnais:   { en: 'Lyon',     fr: 'Lyonnais' },
  nord:       { en: 'Nord',     fr: 'Nord' },
  normandie:  { en: 'Normandy', fr: 'Normandie' },
  american:         { en: 'American',        fr: 'Américaine' },
  asian:            { en: 'Asian',           fr: 'Asiatique' },
  fusion:           { en: 'Fusion',          fr: 'Fusion' },
  spanish:          { en: 'Spanish',         fr: 'Espagnole' },
  middle_eastern:   { en: 'Middle Eastern',  fr: 'Moyen-Orient' },
  north_african:    { en: 'North African',   fr: 'Afrique du Nord' },
  japanese:         { en: 'Japanese',        fr: 'Japonaise' },
  korean:           { en: 'Korean',          fr: 'Coréenne' },
  chinese:          { en: 'Chinese',         fr: 'Chinoise' },
  singaporean:      { en: 'Singaporean',     fr: 'Singapourienne' },
  thai:             { en: 'Thai',            fr: 'Thaïlandaise' },
  vietnamese:       { en: 'Vietnamese',      fr: 'Vietnamienne' },
  indonesian:       { en: 'Indonesian',      fr: 'Indonésienne' },
  italian:          { en: 'Italian',         fr: 'Italienne' },
  french:           { en: 'French',          fr: 'Française' },
  northern_italian: { en: 'Northern Italy',  fr: 'Italie du Nord' },
}

// ─── Helpers ─────────────────────────────────────────────────

export function getCurrentSeason(): Season {
  const m = new Date().getMonth() + 1
  if (m >= 3 && m <= 5)  return 'spring'
  if (m >= 6 && m <= 8)  return 'summer'
  if (m >= 9 && m <= 11) return 'autumn'
  return 'winter'
}

/** A topping's preparation note for a style: the style's own, else (round 59) a contemporary Neapolitan reads the
 *  classic's (the same 430–480 °C bake of 60–90 s). */
export function stylePrepNote(ingredient: Pick<Ingredient, 'prepNoteByStyle'>, styleKey?: string): { en: string; fr: string; timing?: number } | undefined {
  if (!styleKey) return undefined;
  const map = ingredient.prepNoteByStyle as Partial<Record<string, { en: string; fr: string; timing?: number }>> | undefined;
  return map?.[styleKey] ?? (styleKey === 'contemporary' ? map?.neapolitan : undefined);
}

// Quick concerns topping preparation, not dough fermentation or oven heating.
export function pizzaHasQuickToppings(p: Pizza, styleKey?: StyleKey): boolean {
  if (!p.occasion.includes('quick') || !Number.isFinite(p.prepMinutes) || p.prepMinutes > 10) return false;
  const advance = new Set(['marinara_sauce', 'tomato_sauce_cooked', 'grilled_chicken', 'roasted_pepper', 'aubergine', 'halloumi', 'poached_egg', 'ground_beef']);
  return !p.ingredients.some(ingredient => {
    if (advance.has(ingredient.id)) return true;
    const note = stylePrepNote(ingredient, styleKey) || ingredient.prepNote;
    if ((note?.timing ?? 0) > 10) return true;
    return [...(note?.en ?? '').matchAll(/(\d+)\s*(?:–|-|to)?\s*(\d+)?\s*min/gi)]
      .some(match => Math.max(Number(match[1]), Number(match[2] || 0)) > 10);
  });
}

export function filterPizzas(pizzas: Pizza[], f: FilterState): Pizza[] {
  return pizzas.filter(p => {
    if (f.styleKey && p.compatibleStyles && p.compatibleStyles.length > 0 &&
        !p.compatibleStyles.includes(f.styleKey)) return false
    if (f.base && p.base !== f.base) return false
    if (f.region) { if (p.region !== f.region) return false }
    else if (f.regions && f.regions.length > 0) { if (!p.region || !f.regions.includes(p.region)) return false }
    if (f.occasion.length && !f.occasion.some(o => o === 'quick' ? pizzaHasQuickToppings(p, f.styleKey) : p.occasion.includes(o))) return false
    if (f.dietary.length && !f.dietary.every(d => p.dietary.includes(d))) return false
    if (f.season !== 'all' && !p.season.includes('all') && !p.season.includes(f.season)) return false
    if (f.wine.length && !f.wine.some(w => p.wine.includes(w))) return false
    if (f.budget && p.budget !== f.budget) return false
    if (f.complexity && p.complexity !== f.complexity) return false
    if (f.ingredientSearch.trim()) {
      const q = f.ingredientSearch.toLowerCase()
      const match =
        p.name.en.toLowerCase().includes(q) ||
        p.name.fr.toLowerCase().includes(q) ||
        p.ingredients.filter(i => !!i && !!i.name).some(i =>
          i.name.en?.toLowerCase().includes(q) ||
          i.name.fr?.toLowerCase().includes(q)
        )
      if (!match) return false
    }
    const activeChips = f.ingredientChips ?? [];
    if (activeChips.length > 0) {
      const allText = [
        p.name.en, p.name.fr ?? '',
        ...(p.ingredients ?? [])
          .filter(ing => !!ing && !!ing.name && typeof ing.name.en === 'string')
          .flatMap(ing => [ing.name.en, ing.name.fr ?? '']),
      ].join(' ').toLowerCase();
      const matches = (chip: string) => allText.includes(chip.toLowerCase());
      if (!(f.ingredientMatchMode === 'all' ? activeChips.every(matches) : activeChips.some(matches))) return false;
    }
    if (f.flavour.length > 0) {
      const chipMatch = f.flavour.some(chip => {
        switch (chip) {
          case 'light':    return p.flavour.richness <= 2
          case 'rich':     return p.flavour.richness >= 4
          case 'mild':     return p.flavour.boldness <= 2
          case 'bold':     return p.flavour.boldness >= 4
          case 'creative': return (p.flavour as any).creative >= 4 || p.occasion?.includes('creative' as any)
          case 'spicy':    return p.occasion?.includes('spicy')
          default:         return false
        }
      })
      if (!chipMatch) return false
    }
    return true
  })
}

export function getFilterCounts(pizzas: Pizza[]): Record<string, number> {
  const counts: Record<string, number> = {}
  pizzas.forEach(p => {
    counts[`base_${p.base}`] = (counts[`base_${p.base}`] ?? 0) + 1
    p.occasion.forEach(o => { counts[`occ_${o}`] = (counts[`occ_${o}`] ?? 0) + 1 })
    p.wine.forEach(w => { counts[`wine_${w}`] = (counts[`wine_${w}`] ?? 0) + 1 })
  })
  return counts
}

export const DEFAULT_FILTER: FilterState = {
  base: null,
  region: null,
  regions: null,
  occasion: [],
  dietary: [],
  season: 'all',
  wine: [],
  budget: null,
  complexity: null,
  flavour: [],
  ingredientSearch: '',
  ingredientChips: [],
}

/** Apply course before facets; savoury choices remain saved while browsing sweets. */
export function filterPizzasByCourse(pizzas: Pizza[], course: 'savoury' | 'sweet', filters: FilterState, styleKey?: StyleKey): Pizza[] {
  return filterPizzas(pizzas.filter(p => course === 'sweet' ? p.category === 'dessert' : p.category !== 'dessert'), {
    ...(course === 'sweet' ? DEFAULT_FILTER : filters), styleKey,
  });
}

/** Round 69 (05, review "Show the advance prep before selection"; coordinator: the description stays, the lead goes in the
 *  prep badge): the one topping step that decides whether a pizza can still be made, from the ingredients' own
 *  preparation notes for this style (no new data): the longest lead among notes that take 20 minutes or more ahead
 *  (draining, salting, a sauce to simmer) or that cook the topping first (pre-roast, sauté, par-cook…). A cook step with
 *  no lead of its own is "pre-cook". Relative to the bake (the order of the pizzas is not known on the card). `full` is
 *  the badge's tail ("drain 30 min ahead" / « égoutter 30 min avant »), `short` the narrow form ("30 min ahead"); null
 *  when every topping goes on as it is. */
export function pizzaAdvanceLead(p: Pick<Pizza, 'ingredients'>, styleKey: string | undefined, l: 'en' | 'fr'): { full: string; short: string; lead: number } | null {
  let best: { lead: number; kind: 'drain' | 'cook' | 'make' | 'prep' } | null = null;
  const seen = new Set<string>();
  for (const ing of p.ingredients) {
    if (!ing || seen.has(ing.id)) continue;
    seen.add(ing.id);
    const note = stylePrepNote(ing, styleKey) ?? ing.prepNote;
    if (!note) continue;
    const t = note.timing ?? 0;
    const en = note.en.toLowerCase();
    // Cooked at service (an egg or halloumi cooked separately and added to the baked pizza) is not ahead of the bake.
    const raw = /no pre-?cook|can add raw|semi-raw|do not cook|never cook|after baking|baked pizza/.test(en);
    const cooks = !raw && /pre-?roast|pre-?cook|par-?cook|sauté|saute|fry|roast|simmer|grill|blanch|wilt|cook (?:fully|it|the|until)|must be pre/.test(en);
    const drains = /drain|pat dry|salt \d|salt,? (?:drain|20)/.test(en);
    if (t < 20 && !cooks) continue;
    // A sauce or paste is made ahead, not pre-cooked.
    const made = /sauce|paste|reduction/i.test(ing.name.en);
    const kind = cooks ? (made ? 'make' : 'cook') : drains ? 'drain' : 'prep';
    if (!best || t > best.lead) best = { lead: t, kind };
  }
  if (!best) return null;
  const { lead, kind } = best;
  const verb = l === 'fr' ? { drain: 'égoutter', cook: 'précuire', make: 'préparer', prep: 'préparer' }[kind] : { drain: 'drain', cook: 'pre-cook', make: 'make', prep: 'prepare' }[kind];
  // Under 20 minutes the note's time is the cooking itself, not a lead: the verb alone ("pre-cook", "make ahead").
  if (lead < 20) { const v = kind === 'make' ? (l === 'fr' ? 'préparer à l’avance' : 'make ahead') : verb; return { full: v, short: v, lead: 0 }; }
  const ahead = l === 'fr' ? `${lead} min avant` : `${lead} min ahead`;
  return { full: `${verb} ${ahead}`, short: ahead, lead };
}

/** Round 79 (owner): the card's lead-time badge only when the topping changes the next kitchen visit, i.e. its prep must
 *  start before the preheat visit. `preheatLeadMin` is the plan's own preheat lead (bake time minus preheat start): with
 *  a 45 min preheat, draining mozzarella 30 min before the bake fits inside it (no badge); a 1 h roast, or a 30 min
 *  drain beside a 20 min preheat, keeps it. A step with no lead of its own (`lead` 0) keeps its badge (owner, 19 Dec 2026).
 *  Without a known preheat lead the badge is shown as before. Preparation › Fillings is unchanged. */
export function pizzaCardLead(p: Pick<Pizza, 'ingredients'>, styleKey: string | undefined, l: 'en' | 'fr', preheatLeadMin?: number): { full: string; short: string; lead: number } | null {
  const advance = pizzaAdvanceLead(p, styleKey, l);
  if (!advance || preheatLeadMin == null || !Number.isFinite(preheatLeadMin)) return advance;
  // Owner, 19 Dec 2026: a step with no time of its own ("pre-cook", "make ahead": Genovese onions, rendang, potatoes
  // boiled and cooled) cannot be shown to fit inside the preheat, so it keeps its badge.
  return advance.lead === 0 || advance.lead > preheatLeadMin ? advance : null;
}

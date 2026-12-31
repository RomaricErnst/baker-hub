import { trayOilTbsp } from './panPizza';
// What the baker is making, named the way they would say it: "Ma brioche · 2 brioches",
// "Quand enfourner la brioche ?". Styles without an entry keep the generic bread words.
type Name = {en: [string, string]; fr: [string, string]; frArticle: [string, string]; title: {en: string; fr: string}};
const NAMES: Record<string, Name> = {
  brioche: {en: ['brioche', 'brioches'], fr: ['brioche', 'brioches'], frArticle: ['la', 'les'], title: {en: 'My brioche', fr: 'Ma brioche'}},
  baguette: {en: ['baguette', 'baguettes'], fr: ['baguette', 'baguettes'], frArticle: ['la', 'les'], title: {en: 'My baguettes', fr: 'Mes baguettes'}},
  fougasse: {en: ['fougasse', 'fougasses'], fr: ['fougasse', 'fougasses'], frArticle: ['la', 'les'], title: {en: 'My fougasse', fr: 'Ma fougasse'}},
  pain_mie: {en: ['sandwich loaf', 'sandwich loaves'], fr: ['pain de mie', 'pains de mie'], frArticle: ['le', 'les'], title: {en: 'My sandwich loaf', fr: 'Mon pain de mie'}},
  pain_viennois: {en: ['Vienna loaf', 'Vienna loaves'], fr: ['pain viennois', 'pains viennois'], frArticle: ['le', 'les'], title: {en: 'My Vienna bread', fr: 'Mon pain viennois'}},
  // Flatbreads and sandwich breads are counted as what they are, never as "loaves" (14 Nov 2026 audit).
  pita: {en: ['pita', 'pitas'], fr: ['pita', 'pitas'], frArticle: ['la', 'les'], title: {en: 'My pitas', fr: 'Mes pitas'}},
  greek_pita: {en: ['Greek pita', 'Greek pitas'], fr: ['pita grecque', 'pitas grecques'], frArticle: ['la', 'les'], title: {en: 'My Greek pitas', fr: 'Mes pitas grecques'}},
  kebab_bread: {en: ['kebab bread', 'kebab breads'], fr: ['pain kebab', 'pains kebab'], frArticle: ['le', 'les'], title: {en: 'My kebab breads', fr: 'Mes pains kebab'}},
  batbout: {en: ['batbout', 'batbouts'], fr: ['batbout', 'batbouts'], frArticle: ['le', 'les'], title: {en: 'My batbouts', fr: 'Mes batbouts'}},
  laffa: {en: ['laffa', 'laffas'], fr: ['laffa', 'laffas'], frArticle: ['la', 'les'], title: {en: 'My laffas', fr: 'Mes laffas'}},
  piadina: {en: ['piadina', 'piadinas'], fr: ['piadina', 'piadinas'], frArticle: ['la', 'les'], title: {en: 'My piadinas', fr: 'Mes piadinas'}},
  bagel: {en: ['bagel', 'bagels'], fr: ['bagel', 'bagels'], frArticle: ['le', 'les'], title: {en: 'My bagels', fr: 'Mes bagels'}},
  focaccia: {en: ['focaccia', 'focaccias'], fr: ['focaccia', 'focaccias'], frArticle: ['la', 'les'], title: {en: 'My focaccia', fr: 'Ma focaccia'}},
  ciabatta: {en: ['ciabatta', 'ciabattas'], fr: ['ciabatta', 'ciabattas'], frArticle: ['la', 'les'], title: {en: 'My ciabatta', fr: 'Ma ciabatta'}},
  pan_bagnat: {en: ['pan bagnat roll', 'pan bagnat rolls'], fr: ['pain bagnat', 'pains bagnats'], frArticle: ['le', 'les'], title: {en: 'My pan bagnat rolls', fr: 'Mes pains bagnats'}},
  panuozzo: {en: ['panuozzo', 'panuozzi'], fr: ['panuozzo', 'panuozzi'], frArticle: ['le', 'les'], title: {en: 'My panuozzi', fr: 'Mes panuozzi'}},
};

const PAN_COOKED = new Set(['batbout', 'piadina']);

/** "2 brioches", "1 pain", "3 loaves". */
export function breadNoun(styleKey: string | null | undefined, count: number, fr: boolean): string {
  const name = styleKey ? NAMES[styleKey] : undefined;
  const plural = count === 1 ? 0 : 1;
  if (name) return (fr ? name.fr : name.en)[plural];
  return fr ? (count === 1 ? 'pain' : 'pains') : (count === 1 ? 'loaf' : 'loaves');
}

/** The guide's Cool step, as Home names it while the bread is on its rack (round 113). */
export function breadCoolTitle(styleKey: string | null | undefined, fr: boolean): string {
  return styleKey === 'brioche' ? (fr ? 'Laisser refroidir la brioche' : 'Cool the brioche') : styleKey === 'focaccia' ? (fr ? 'Laisser refroidir la focaccia' : 'Cool the focaccia') : fr ? 'Laisser refroidir le pain' : 'Cool the bread';
}
/** Default bake title when the baker has not named the bake. */
export function breadBakeTitle(styleKey: string | null | undefined, fr: boolean): string {
  const name = styleKey ? NAMES[styleKey] : undefined;
  return name ? name.title[fr ? 'fr' : 'en'] : fr ? 'Ma fournée de pain' : 'My bread bake';
}

/** "Quand enfourner la brioche ?" / "When will the brioche go into the oven?" */
export function breadOvenQuestion(styleKey: string | null | undefined, count: number, fr: boolean): string {
  const name = styleKey ? NAMES[styleKey] : undefined;
  const plural = count > 1 ? 1 : 0;
  if (!name) return fr ? 'Quand enfourner le pain ?' : 'When will the bread go into the oven?';
  // Pan-cooked breads are not put in an oven.
  if (styleKey && PAN_COOKED.has(styleKey)) return fr
    ? `Quand cuire ${name.frArticle[plural]} ${name.fr[plural]} ?`
    : `When will you cook the ${name.en[plural]}?`;
  return fr
    ? `Quand enfourner ${name.frArticle[plural]} ${name.fr[plural]} ?`
    : `When will the ${name.en[plural]} go into the oven?`;
}

/** The other bake named as the subject of a sentence, with its number: "Les baguettes" (plural),
 *  "La brioche", "Les pizzas"; a name the baker gave stays as written (singular). Null when the
 *  style has no noun of its own (18 Nov 2026 retention round 4: "Baguette occupe" for 3 baguettes). */
export function bakeSubject(styleKey: string | null | undefined, count: number, fr: boolean, bakeType?: string | null): {text: string; plural: boolean} | null {
  const plural = count > 1 ? 1 : 0;
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  if (bakeType === 'pizza') return {text: fr ? (plural ? 'Les pizzas' : 'La pizza') : (plural ? 'The pizzas' : 'The pizza'), plural: !!plural};
  const name = styleKey ? NAMES[styleKey] : undefined;
  if (!name) return null;
  return {text: fr ? cap(`${name.frArticle[plural]} ${name.fr[plural]}`) : `The ${name.en[plural]}`, plural: !!plural};
}

/** One jar, two bakes (the shared feed line, "90 g for the pizzas, 70 g for the loaf"): the bake as it reads inside a
 *  sentence, lower-case. A bread without a name of its own is "the loaf"/"the loaves" (round 66: Dana read "for
 *  Sourdough loaf", the Recipe's title, in the middle of the line). */
export function jarBakeName(styleKey: string | null | undefined, count: number, fr: boolean, bakeType?: string | null, bakeName?: string): string {
  const subject = bakeSubject(styleKey, count, fr, bakeType);
  if (subject) return subject.text.charAt(0).toLowerCase() + subject.text.slice(1);
  // A name the baker gave the bake ("Campagne") comes before the generic one.
  if (bakeName?.trim()) return bakeName.trim();
  if (bakeType !== 'bread') return '';
  return fr ? (count > 1 ? 'les pains' : 'le pain') : `the ${breadNoun(styleKey, count, false)}`;
}

/** Eggs are weighed without shells; a count helps the shopping and the bowl. */
/** One count, the shopping list's (round 26, H6: the recipe read "about 2–3 eggs" and the list "about 3"): the eggs
 *  to have at hand, 50 g each without shell; the recipe's grams are what is weighed. */
export function eggCountLabel(grams: number, fr: boolean): string {
  // Round 125 (Élise: 112 g read "about 3 eggs", 150 g): the whole eggs, and what is weighed from one more.
  const whole = Math.floor(grams / 50 + 0.1), rest = Math.max(0, Math.round(grams - whole * 50));
  if (!whole) return fr ? 'pesé d’un œuf battu' : 'weighed from one beaten egg';
  const eggs = fr ? `${whole} œuf${whole > 1 ? 's' : ''}` : `${whole} egg${whole > 1 ? 's' : ''}`;
  return rest < 6 ? (fr ? `environ ${eggs}` : `about ${eggs}`) : fr ? `${eggs} et ${rest} g d’un autre, battu` : `${eggs} and ${rest} g of another, beaten`;
}

/** A tray bread is spread, not shaped (round 28, H3): "Spread the dough in the tray" / « Étaler la pâte dans la plaque ». */
export function trayShapeTitle(styleKey: string | null | undefined, count: number, fr: boolean): string | null {
  if (styleKey !== 'focaccia') return null;
  return fr ? (count > 1 ? 'Étaler la pâte dans les plaques' : 'Étaler la pâte dans la plaque') : (count > 1 ? 'Spread the dough in the trays' : 'Spread the dough in the tray');
}

/** Round 48 (11): the tray for one focaccia, by its dough (about 1–1.2 g a square centimetre, a thick focaccia), and the
 *  oil for it (extra: the recipe's oil is the dough's own). */
const FOCACCIA_TRAYS: [number, string, string][] = [[450, '20 × 20 cm', '8 × 8 in'], [700, '20 × 30 cm', '8 × 12 in'], [1000, '23 × 33 cm', '9 × 13 in'], [1400, '25 × 38 cm', '10 × 15 in'], [Infinity, '33 × 46 cm', '13 × 18 in']];
// Within 2 %: the step weighs the dough with its bowl allowance, the list without (round 141: 20 × 30 and 23 × 33 cm for one focaccia).
/** The tray's size alone, for the shopping list (round 136). */
export const focacciaTraySize = (doughG: number, imperial: boolean): string => FOCACCIA_TRAYS.find(t => doughG <= t[0] * 1.02)![imperial ? 2 : 1];
export function focacciaTray(doughG: number, recipeOilG: number, fr: boolean): string {
  const [, cm, inch] = FOCACCIA_TRAYS.find(t => doughG <= t[0] * 1.02)!;
  // One oil figure for the step and the shopping list (round 49, 3).
  const tbsp = trayOilTbsp('focaccia', doughG) ?? 1;
  // The recipe's oil belongs to the dough (breadProfiles: pan oil is separate), so the tray's is extra, never taken from it.
  void recipeOilG;
  const oil = fr ? `${tbsp} c. à soupe d’huile d’olive, en plus de celle de la pâte` : `${tbsp} tbsp olive oil, on top of the dough’s own oil`;
  // Round 50 (11): French reads centimetres only.
  return fr ? `Plaque d’environ ${cm} · huilez-la avec environ ${oil}.` : `Tray about ${cm} (${inch}) · oil it with about ${oil}.`;
}

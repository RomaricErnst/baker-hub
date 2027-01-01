import { breadActiveCookMinutes, getBreadProtocol } from './breadProfiles';
import { leanBreadMinutes } from './leanBreadBake';

export interface ServingTimeInput {
  bakeType: 'bread' | 'pizza';
  styleKey: string;
  numItems: number;
  itemWeight: number;
  ovenType: string;
  hasFillings?: boolean;
  /** The first selected pizza's existing topping heat band; never assume one. */
  pizzaOvenTemp?: 'high' | 'mid' | 'low';
}
export interface ServingTimeEstimate {
  minutes: number;
  labelFr: string;
  labelEn: string;
  noteFr: string;
  noteEn: string;
}

/** Breads eaten warm from the oven (round 31, item 10): no cooling note at the bake time and no cooling step. */
export const SERVED_WARM_BREADS: readonly string[] = ['pita'];

/** Round 112 (A2, owner 24 Dec 2026): when a bread can be cut, from the low end of its cooling, never only the long end.
 *  'warm': good slightly warm from `from`; 'slice': cut from `from`; 'nextDay': rye; 'whenCool': no sourced time, so none
 *  is given (a brioche over 700 g, hard to slice while warm, America's Test Kitchen; pan loaves whose own step says to cool
 *  completely); 'serveWarm': eaten warm, no wait.
 *  `clean` is when a loaf's slices are cleanest; `to` stays the cautious upper end (`breadCoolingUpperMinutes`).
 *  Loaves up to 1 kg: 1 to 2 hours (The Perfect Loaf). Wholemeal: 3 to 4 hours (Busby's Bakery). Rye: 24 hours (King
 *  Arthur, Jeffrey's Sourdough Rye). Light rye keeps the 2 to 3 hours it had: Busby's gives longer from a quarter of rye
 *  flour, so the 1 hour is not claimed for it. The other breads keep the values they had. */
export type SliceKind = 'warm' | 'slice' | 'nextDay' | 'whenCool' | 'serveWarm';
export interface BreadCooling { kind: SliceKind; from: number | null; clean: number | null; to: number | null }
const WHEN_COOL: readonly string[] = ['brioche', 'pain_mie', 'pan_bagnat'];
export function breadCooling(style: string, weight: number): BreadCooling | null {
  const to = PROFILE_COOLING[style] ?? breadCoolingUpperMinutes(style, weight);
  if (to === null) return null;
  const cooling = (kind: SliceKind, from: number | null, clean: number | null = null): BreadCooling => ({ kind, from, clean, to });
  // Round 146 (Helen, Ana: brunch at 11, "slice once cool"): America's Test Kitchen, No-Knead Brioche (two loaves from 503 g of
  // flour): completely cool, "about 2 hours". Bigger loaves have no sourced time.
  if (style === 'brioche' && weight <= 700) return { ...cooling('slice', 120), to: 120 };
  if (WHEN_COOL.includes(style)) return { ...cooling('whenCool', null), to: null };
  if (style === 'panuozzo') return { ...cooling('serveWarm', null), to: null };
  if (style === 'pain_seigle') return cooling('nextDay', 1440);
  if (PROFILE_COOLING[style] !== undefined) return cooling('slice', to);
  if (style === 'fougasse' && weight <= 500) return cooling('warm', 10);
  if (style === 'baguette' && weight <= 400) return cooling('warm', 20);
  if (style === 'pain_viennois' && weight <= 400) return cooling('slice', 30);
  if (style === 'pain_complet' && weight > 400) return cooling('slice', 180);
  if (style === 'pain_au_seigle' && weight > 400 && weight <= 1000) return cooling('slice', 120);
  // Above 1 kg no source gives a shorter wait: the low end of the range it had.
  if (weight > 1000) return cooling('slice', 180);
  return cooling('warm', 60, 120);
}

/** How long a bread cools before slicing: the guide's Cool step and the bake-time note say the same. Null when no time is sourced. */
export function breadCoolingRange(style: string, weight: number, fr = false): string | null {
  const c = breadCooling(style, weight);
  if (!c || c.from === null || c.to === null) return null;
  const gap = fr ? '\u00a0' : ' ';
  const inHours = c.to > 60, unit = inHours ? 'h' : 'min', n = (m: number) => inHours ? m / 60 : m;
  return `${c.from === c.to ? n(c.to) : `${n(c.from)}–${n(c.to)}`}${gap}${unit}`;
}

/** Upper endpoints of breadCooling; keep boundary rules aligned.
 * This is a planning allowance, not a measured cooling model.
 */
export function breadCoolingUpperMinutes(style: string, weight: number): number | null {
  if (!Number.isFinite(weight) || weight <= 0) return null;
  return style === 'pain_seigle' ? 1440 : style === 'fougasse' && weight <= 500 ? 15 : style === 'baguette' && weight <= 400 ? 30 : style === 'pain_viennois' && weight <= 400 ? 60 : weight <= 400 ? 120 : weight <= 1000 && style !== 'pain_complet' ? 180 : 240;
}

// Numeric cooling instructions already present in BREAD_PROTOCOLS.
const PROFILE_COOLING: Readonly<Record<string, number>> = {focaccia:15, bagel:20, ciabatta:30};
// Ovens with a lean-bread bake card. Bake minutes come from leanBreadMinutes,
// the same table the guide prints; round loaves in a wood-fired oven keep the
// 40–50 min of messages bake.woodBread.
const LOAF_OVENS: readonly string[] = ['standard_bread','home_oven_stone_bread','steam_oven','dutch_oven','wood_fired'];
const WOOD_LOAF_COOK = 50;
// Upper endpoints of the oven + topping heat bands in pizzaParty/BakeTab.
// Narrowly applied to thin round styles; no pan/deep-dish timing is inferred.
const PIZZA_COOK: Readonly<Record<string, readonly [number,number,number]>> = {
  pizza_oven:[1.5,2,3], electric_pizza:[3,4,5], home_oven_steel:[7,8,9],
  home_oven_standard:[10,11,12],
};

/** Offset from the existing bakeStart, which already follows preheating and bagel
 * poaching. Does not schedule filling preparation, assembly, oven recovery or
 * unknown batch capacity. Null means retain the explicit start-of-cooking field.
 */
export function getServingTimeEstimate(input: ServingTimeInput): ServingTimeEstimate | null {
  const {bakeType,styleKey,numItems,itemWeight,ovenType,hasFillings=false,pizzaOvenTemp}=input;
  if (!Number.isInteger(numItems) || numItems < 1 || numItems > 99 || !Number.isFinite(itemWeight) || itemWeight <= 0) return null;
  if (bakeType === 'pizza') {
    if (!['neapolitan','contemporary','newyork','pizza_romana','sourdough'].includes(styleKey) || !pizzaOvenTemp) return null;
    const minutes=PIZZA_COOK[ovenType]?.[{high:0,mid:1,low:2}[pizzaOvenTemp]];
    if (!minutes) return null;
    return {minutes,labelFr:'Première pizza prête (estimation)',labelEn:'First pizza ready (estimate)',
      noteFr:'Haut de la plage du guide pour la première pizza, four déjà préchauffé. Vérifiez la cuisson ; les suivantes arrivent ensuite. Préparation des garnitures et service non inclus.',
      noteEn:'Upper end of the guide range for the first pizza, with the oven already preheated. Check doneness; later pizzas follow. Topping preparation and serving are not included.'};
  }
  if (bakeType !== 'bread') return null;
  const profile=getBreadProtocol(styleKey);
  let minutes: number;
  let batchFr='Une seule pièce au four ; vérifiez la cuisson et le refroidissement avant de couper.';
  let batchEn='One item in the oven; check doneness and cooling before cutting.';
  if (profile) {
    if (!profile.equipment.includes(ovenType) || itemWeight !== profile.portions.weight) return null;
    if (profile.cooking === 'griddle') {
      // These protocols explicitly serve/fill warm, without a separate timed wait.
      // Batbout asks for cooling before opening and has no numeric cooling time.
      if (!['greek_pita','piadina'].includes(styleKey)) return null;
      minutes=breadActiveCookMinutes(styleKey,numItems);
      batchFr='Une pièce à la fois à la poêle, haut de la plage du guide. Gardez les pains sous un torchon ; garnissez seulement lorsqu’ils sont manipulables.';
      batchEn='One bread at a time on the griddle, using the upper end of the guide range. Keep covered with a towel; fill only when safe to handle.';
    } else {
      const cooling=PROFILE_COOLING[styleKey];
      if (numItems !== 1 || cooling === undefined) return null;
      minutes=profile.cookMinutes[1]+cooling;
    }
  } else {
    // Lean breads only: the guide's bake card gives each a time range for its
    // piece weight. Multiple loads require oven-capacity information.
    const range=leanBreadMinutes(styleKey,itemWeight);
    if (numItems !== 1 || !range || !LOAF_OVENS.includes(ovenType)) return null;
    const cook=ovenType==='wood_fired'&&['pain_campagne','pain_levain','pain_complet','pain_au_seigle'].includes(styleKey)?WOOD_LOAF_COOK:range[1];
    const cooling=breadCoolingUpperMinutes(styleKey,itemWeight);
    if (cooling === null) return null;
    minutes=cook+cooling;
    batchFr='Une seule pièce au four ; haut des plages indicatives de cuisson et refroidissement du guide. La durée de cuisson et le refroidissement suivent le poids de la pièce : vérifiez le pain avant de couper.';
    batchEn='One item in the oven; upper ends of the guide’s indicative bake and cooling ranges. Bake time and cooling both follow the weight of the piece: check the bread before cutting.';
  }
  return {minutes,labelFr:hasFillings?'Pain prêt à garnir (estimation)':profile?.cooking==='griddle'?'Pains cuits, à servir tièdes (estimation)':'Pain prêt à trancher (estimation)',labelEn:hasFillings?'Bread ready to fill (estimate)':profile?.cooking==='griddle'?'Breads cooked, serve warm (estimate)':'Bread ready to slice (estimate)',
    noteFr:`${batchFr}${hasFillings?' Préparation des garnitures et assemblage non inclus ; ce n’est pas l’heure du repas.':''}`,
    noteEn:`${batchEn}${hasFillings?' Filling preparation and assembly are not included; this is not the meal time.':''}`};
}

// ── Round 63 (item 8): the bake time is when the bread goes INTO the oven; when it can be sliced ─────────────────────
/** Round 112 (A1): what a bread's bake time means: in the oven, out (the upper end of the guide's bake time for the
 *  piece), and when it can be cut (`breadCooling`). Each is on the 5-minute grid, as the pizzas' out time, rounded UP: never an "out" before the bake ends, nor slices before their time. Null for breads with nothing to wait for
 *  (griddle breads, breads served warm, focaccia and fougasse) or no bake time on record. */
export interface BreadTimes { kind: SliceKind; out: Date; slice: Date | null }
const NO_SLICE_LINE: readonly string[] = [...SERVED_WARM_BREADS, 'focaccia', 'fougasse'];
export function breadCookMinutes(styleKey: string, itemWeight: number): number | null {
  const profile = getBreadProtocol(styleKey);
  if (profile?.cooking === 'griddle') return null;
  return (profile ? profile.cookMinutes[1] : leanBreadMinutes(styleKey, itemWeight)?.[1]) ?? null;
}
/** The five minutes at or after a time. */
export const fiveUp = (ms: number): Date => new Date(Math.ceil(ms / 300000) * 300000);
export function breadTimes(styleKey: string, itemWeight: number, bakeAt: Date): BreadTimes | null {
  const cook = NO_SLICE_LINE.includes(styleKey) ? null : breadCookMinutes(styleKey, itemWeight);
  const cooling = breadCooling(styleKey, itemWeight);
  if (!cook || !cooling) return null;
  // Round 121 (p8: "out 12:00pm" for a loaf whose bake step says 50 min from 11:00): on the 5-minute grid, as the pizzas' out.
  const at = (minutes: number) => fiveUp(+bakeAt + minutes * 60000);
  return { kind: cooling.kind, out: at(cook), slice: cooling.from === null ? null : at(cook + cooling.from) };
}
/** When a bread leaves the oven, the breads with no slicing line included (round 136, Aisha: "Now: Bake the focaccia" all evening). */
export function breadOutAt(styleKey: string, itemWeight: number, bakeAt: Date): Date | null {
  if (SERVED_WARM_BREADS.includes(styleKey)) return null;
  const cook = breadCookMinutes(styleKey, itemWeight);
  return cook ? fiveUp(+bakeAt + cook * 60000) : null;
}
/** Minutes from the oven to the knife, from the low end of the cooling. Null when no time is given. */
export function breadSliceMinutes(styleKey: string, itemWeight: number): number | null {
  const cook = SERVED_WARM_BREADS.includes(styleKey) ? null : breadCookMinutes(styleKey, itemWeight);
  const from = breadCooling(styleKey, itemWeight)?.from ?? null;
  return !cook || from === null ? null : cook + from;
}
/** The words for when a bread can be cut; `at` is the slice time already formatted (with its day when it is another day). */
export function sliceWords(kind: SliceKind, at: string | null, fr: boolean): string {
  if (kind === 'nextDay') return fr ? 'à trancher le lendemain' : 'slice the next day';
  if (kind === 'serveWarm') return fr ? 'à servir chaud' : 'serve warm';
  if (kind === 'whenCool' || !at) return fr ? 'à trancher à froid' : 'slice once cool';
  if (kind === 'warm') return fr ? `tranches tièdes dès ${at}` : `warm slices from ${at}`;
  return fr ? `à trancher dès ${at}` : `slice from ${at}`;
}
/** "In the oven 7:00pm · out 7:50pm · warm slices from 8:50pm" / « Au four à 19h00 · sortie à 19h50 · tranches tièdes dès
 *  20h50 », then shorter wordings for a narrow screen. Each is a list of phrases: a line may break between them only. */
export function breadLine(oven: string, out: string, kind: SliceKind, at: string | null, fr: boolean): string[][] {
  const words = sliceWords(kind, at, fr);
  const timed = !!at && (kind === 'warm' || kind === 'slice');
  const short = !timed ? words : fr ? (kind === 'warm' ? `tranches tièdes ${at}` : `tranches ${at}`) : (kind === 'warm' ? `warm slices ${at}` : `slice ${at}`);
  const last = !timed ? words : fr ? `tranches ${at}` : `slice ${at}`;
  return fr
    ? [[`Au four à ${oven}`, `sortie à ${out}`, words], [`Four ${oven}`, `sortie ${out}`, short], [`Four ${oven}`, `sortie ${out}`, last]]
    : [[`In the oven ${oven}`, `out ${out}`, words], [`Oven ${oven}`, `out ${out}`, short], [`Oven ${oven}`, `out ${out}`, last]];
}

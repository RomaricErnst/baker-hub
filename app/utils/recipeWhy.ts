// Round 73 (1): "Why this recipe?" under the Recipe title. The three or four decisions that set this bake's numbers, each
// from the calculation the recipe itself ran: the hydration sum (`recommendedHydration`, the words of "Why this value?"),
// the yeast model's inputs (kitchen, the hours from mixing to baking and the plan's fridge hours), the preferment's own
// window and the dough temperature the water is set for. No figure here is typed in: each comes from the caller's recipe
// and plan, so the panel cannot say something the recipe did not do.
import { formatPercent } from './units';
import { hydrationWhySentence } from './hydrationWhy';
/** Hours on the plan's quarter-hour grid, as the plan's own bar writes them ("23 h 30", "18 h 30", "45 min"), so a
 *  figure here reads like the plan beside it (baker hours round to whole hours from 10 h). */
export function planHours(hours: number): string {
  const total = Math.max(15, Math.round(hours * 4) * 15);
  const h = Math.floor(total / 60), m = total % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`;
}

export type WhyRow = { key: 'hydration' | 'yeast' | 'preferment' | 'kitchen'; lead: string; text: string };

/** The Naples reference beside a Classic Neapolitan baked in a home oven: the AVPN range "about 55–62.5 %, depending on
 *  the flour" (owner, round 73), and the wood-fired oven above 450 °C (PIZZA_STYLES.neapolitan.ovenNote, "burn at
 *  450°C+"). Shared with the style's "Traditional reference & adaptations". */
export const NAPLES_HYDRATION: [number, number] = [55, 62.5];
export const NAPLES_OVEN_C = 450;
export const NAPLES_BAKE_S: [number, number] = [60, 90];
/** The disciplinare's 8–24 h at room temperature (utils.ts `ROOM_PLAN_MAX_H` cites it). */
export const NAPLES_ROOM_H: [number, number] = [8, 24];

export function homeOven(ovenType: string | null | undefined): boolean {
  return ovenType === 'home_oven_standard' || ovenType === 'home_oven_steel';
}

export type WhyInput = {
  locale: string;
  styleKey: string;
  ovenType: string | null;
  /** The recipe's water, % of flour; null for a published formula that keeps its own (enriched breads). */
  hydration: number | null;
  /** Typed in Fine-tune (Custom), with the sum it replaced. */
  manualHydration: boolean;
  recommended: number;
  sum: { style: number; oven: number; kitchen: number; flour: number; cap?: number };
  flourMeasured: boolean;
  /** Direct commercial dough: the grams the recipe shows. With a preferment: the final dough's timing only. */
  yeast: { kind: 'commercial'; amount: string | null } | { kind: 'levain'; pct: number; source: 'kitchen' | 'raised' | 'lowered' | 'baker' } | null;
  /** A rich dough: its yeast is a set share of the flour, not worked out from the plan. */
  fixedYeast?: boolean;
  /** Hours from Start Dough to the bake, and the plan's hours in the fridge. */
  planH: number | null;
  fridgeH: number;
  kitchenC: number;
  /** The dough temperature after mixing the water is set for. */
  doughC: number | null;
  preferment: { type: 'poolish' | 'biga'; pct: number; hours: number; place: 'fridge' | 'room' | 'cool' } | null;
  temp: (c: number) => string;
};

export function recipeWhyRows(i: WhyInput): WhyRow[] {
  const fr = i.locale.startsWith('fr');
  const pc = (v: number) => formatPercent(v, i.locale);
  const rows: WhyRow[] = [];
  if (typeof i.hydration === 'number' && Number.isFinite(i.hydration)) {
    const naples = i.styleKey === 'neapolitan' && homeOven(i.ovenType) && i.hydration > NAPLES_HYDRATION[1];
    const range = fr ? `${String(NAPLES_HYDRATION[0])}–${String(NAPLES_HYDRATION[1]).replace('.', ',')}\u202f%` : `${NAPLES_HYDRATION[0]}–${NAPLES_HYDRATION[1]}%`;
    const text = i.manualHydration && Math.abs(i.hydration - i.recommended) > 0.05
      ? (fr ? `Votre choix\u00a0; conseillé ${pc(i.recommended)}.` : `Your choice; recommended ${pc(i.recommended)}.`)
      : `${naples ? (fr ? `Naples\u00a0: environ ${range} dans un four au-dessus de ${i.temp(NAPLES_OVEN_C)}. ` : `Naples: about ${range} in an oven above ${i.temp(NAPLES_OVEN_C)}. `) : ''}${hydrationWhySentence(i.sum, i.hydration, i.locale, i.flourMeasured)}`;
    rows.push({ key: 'hydration', lead: fr ? `${pc(i.hydration)} d’eau` : `${pc(i.hydration)} water`, text });
  }
  const timing = i.planH !== null && i.planH > 0
    ? (fr ? `${i.temp(i.kitchenC)} et ${planHours(i.planH)} du pétrissage à la cuisson${i.fridgeH >= 0.25 ? `, dont ${planHours(i.fridgeH)} au réfrigérateur` : ''}`
      : `${i.temp(i.kitchenC)} and ${planHours(i.planH)} from mixing to baking${i.fridgeH >= 0.25 ? `, ${planHours(i.fridgeH)} of it in the fridge` : ''}`)
    : null;
  if (i.yeast?.kind === 'commercial' && timing) {
    const lead = i.yeast.amount ? (fr ? `Levure ${i.yeast.amount}` : `Yeast ${i.yeast.amount}`) : (i.preferment?.type === 'biga' ? (fr ? 'Levure, biga comprise' : 'Yeast, biga included') : fr ? 'Levure, poolish compris' : 'Yeast, poolish included');
    rows.push({ key: 'yeast', lead, text: i.fixedYeast ? (fr ? 'Une dose fixe pour une pâte riche, quel que soit l’horaire\u00a0: fiez-vous à la pousse.' : 'A set amount for a rich dough, whatever the schedule: go by the rise.') : fr ? `Pour ${timing}.` : `For ${timing}.` });
  } else if (i.yeast?.kind === 'levain' && timing) {
    const why = i.yeast.source === 'baker' ? (fr ? 'Votre choix' : 'Your choice')
      : i.yeast.source === 'raised' ? (fr ? 'Augmenté pour tenir vos horaires' : 'Raised to fit your times')
      : i.yeast.source === 'lowered' ? (fr ? 'Réduit pour pousser toute la nuit' : 'Lowered to rise overnight')
      : (fr ? 'Réglé sur votre cuisine' : 'Set for your kitchen');
    rows.push({ key: 'yeast', lead: fr ? `Levain ${pc(i.yeast.pct)}` : `${pc(i.yeast.pct)} levain`, text: fr ? `${why}\u00a0: ${timing}.` : `${why}: ${timing}.` });
  }
  if (i.preferment) {
    const p = i.preferment, h = planHours(p.hours);
    const name = p.type === 'biga' ? 'biga' : 'poolish';
    const where = p.place === 'fridge' ? (fr ? `${h} au réfrigérateur` : `${h} in the fridge`)
      : p.place === 'cool' ? (fr ? `${h} au frais (16–18\u00a0°C)` : `${h} in a cool spot (16–18°C)`)
      : (fr ? `${h} à température ambiante` : `${h} at room temperature`);
    rows.push({ key: 'preferment', lead: fr ? `${name.charAt(0).toUpperCase() + name.slice(1)} ${pc(p.pct)}` : `${pc(p.pct)} ${name}`,
      text: fr ? `${pc(p.pct)} de la farine fermente ${where} avant le pétrissage.` : `${pc(p.pct)} of the flour ferments ${where} before Start Dough.` });
  }
  if (typeof i.doughC === 'number' && Number.isFinite(i.doughC)) rows.push({ key: 'kitchen', lead: fr ? `Cuisine ${i.temp(i.kitchenC)}` : `${i.temp(i.kitchenC)} kitchen`,
    text: fr ? `L’eau est réglée pour une pâte à ${i.temp(i.doughC)} après le pétrissage.` : `The water is set for a dough at ${i.temp(i.doughC)} after mixing.` });
  return rows;
}

/** Round 73 (6): Classic Neapolitan's "Traditional reference & adaptations": only the rows where this bake differs
 *  from the Naples reference, each side from a figure the app already holds (the reference constants above; this
 *  bake's oven, recommended hydration, the bake step's minutes and the plan's hours). No claim of compliance. */
export type AdaptationRow = { key: 'oven' | 'hydration' | 'bake' | 'fermentation'; label: string; naples: string; here: string };
export function neapolitanAdaptations(i: {
  locale: string; ovenType: string | null; ovenName: string; hydration: number | null; bakeMinutes: string | null;
  planH: number | null; fridgeH: number; temp: (c: number) => string;
}): AdaptationRow[] {
  const fr = i.locale.startsWith('fr');
  const rows: AdaptationRow[] = [];
  const pizzaOven = i.ovenType === 'pizza_oven' || i.ovenType === 'electric_pizza';
  if (!pizzaOven) rows.push({ key: 'oven', label: fr ? 'Four' : 'Oven', naples: fr ? `Four à bois, au-dessus de ${i.temp(NAPLES_OVEN_C)}` : `Wood-fired, above ${i.temp(NAPLES_OVEN_C)}`, here: i.ovenName });
  if (typeof i.hydration === 'number' && Number.isFinite(i.hydration) && (i.hydration > NAPLES_HYDRATION[1] + 0.05 || i.hydration < NAPLES_HYDRATION[0] - 0.05)) {
    const range = fr ? `${NAPLES_HYDRATION[0]}–${String(NAPLES_HYDRATION[1]).replace('.', ',')}\u202f%` : `${NAPLES_HYDRATION[0]}–${NAPLES_HYDRATION[1]}%`;
    rows.push({ key: 'hydration', label: fr ? 'Hydratation' : 'Hydration', naples: fr ? `Environ ${range} selon la farine` : `About ${range}, depending on the flour`, here: formatPercent(i.hydration, i.locale) });
  }
  if (i.bakeMinutes) rows.push({ key: 'bake', label: fr ? 'Cuisson' : 'Bake', naples: `${NAPLES_BAKE_S[0]}–${NAPLES_BAKE_S[1]}\u00a0s`, here: `${i.bakeMinutes}\u00a0min` });
  if (i.planH !== null && i.planH > 0 && (i.fridgeH >= 0.25 || i.planH > NAPLES_ROOM_H[1] || i.planH < NAPLES_ROOM_H[0])) {
    rows.push({ key: 'fermentation', label: fr ? 'Fermentation' : 'Fermentation',
      naples: fr ? `${NAPLES_ROOM_H[0]}–${NAPLES_ROOM_H[1]}\u00a0h à température ambiante` : `${NAPLES_ROOM_H[0]}–${NAPLES_ROOM_H[1]} h at room temperature`,
      here: i.fridgeH >= 0.25 ? (fr ? `${planHours(i.planH)}, dont ${planHours(i.fridgeH)} au réfrigérateur` : `${planHours(i.planH)}, ${planHours(i.fridgeH)} of it in the fridge`)
        : (fr ? `${planHours(i.planH)} à température ambiante` : `${planHours(i.planH)} at room temperature`) });
  }
  return rows;
}

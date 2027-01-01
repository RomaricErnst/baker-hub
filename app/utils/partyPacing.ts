// Bake order and pacing for a pizza party (round 27, owner: "for party quantities, a bake order and pacing").
// Planning guidance, not measurements: the per-pizza minutes are the oven allowances of ovenWindow.ts.
import type { Pizza } from '../lib/toppingTypes';

/** Party quantities start here: below it the order is obvious and pacing needs no plan. */
export const PARTY_PACING_FROM = 6;

/** Minutes per pizza, the oven's surface reheating included (ovenBusyMinutes: a pizza oven about 2, a home oven
 *  with a steel 7 + 3, another home oven 12 + 3). */
export function minutesPerPizza(ovenType: string | null | undefined): number {
  if (ovenType === 'pizza_oven') return 2;
  if (ovenType === 'electric_pizza') return 6; // round 127 (Linh): 2–3 min of baking, then 3–4 for the stone to heat back up
  return ovenType === 'home_oven_steel' ? 10 : 15; // the pace on steel, reheating included; a stone takes about 12 (`pacingLine`)
}

/** Round 124 (p5, p7: "last pizza 10:45pm", at the steel's pace, on a stone): "stone or steel" is one oven here, so when the
 *  last pizza comes out is read at the stone's pace, the slower one the pace line gives. Round 133 (Marco: six pizzas out in
 *  12 min): in a pizza oven each one also takes about 2 min to stretch, launch and take out. */
export function finishMinutesPerPizza(ovenType: string | null | undefined): number {
  return minutesPerPizza(ovenType) + (ovenType === 'home_oven_steel' || ovenType === 'pizza_oven' ? 2 : 0);
}

/** Round 144 (Luca: "Pizzas out ~1:10–1:25pm" beside "bake 12–15 min; one pan at a time"): a tray or pan pizza's own minutes, as
 *  its bake step gives them (`panPizza.ts`); null for a round pizza, or when the pans may bake side by side. */
export function trayBakeMinutes(styleKey: string | null | undefined, ovenType: string | null | undefined): number | null {
  if (styleKey !== 'roman' && styleKey !== 'pan') return null;
  return ovenType === 'pizza_oven' ? 12 : 15;
}

export interface PartyPacing {
  /** Pizzas per wave, served together. */
  wave: number;
  /** Minutes one wave takes. */
  waveMin: number;
  waves: number;
  totalMin: number;
  /** Minutes a pizza for the last one's time (`finishMinutesPerPizza`). */
  finishMin: number;
  /** The order to bake them in: hottest bakes first while the oven is at its hottest, the sweet ones last. */
  order: Array<{ pizza: Pizza; qty: number }>;
}

const HEAT: Record<string, number> = { high: 0, mid: 1, low: 2 };

export function partyPacing(entries: Array<{ pizza: Pizza; qty: number }>, ovenType: string | null | undefined, dessertIds: ReadonlySet<string> = new Set(), doughBalls?: number): PartyPacing | null {
  const picked = entries.reduce((sum, entry) => sum + Math.max(0, entry.qty), 0);
  // Only as many pizzas as there are dough balls are baked (round 28, H2).
  // Round 37 (D.md): with no pizza picked yet the dough balls are the service (10 pizzas read no pacing line).
  const total = doughBalls != null && doughBalls > 0 ? (picked > 0 ? Math.min(picked, doughBalls) : doughBalls) : picked;
  if (total < PARTY_PACING_FROM) return null;
  const each = minutesPerPizza(ovenType);
  // Round 60 (f, FB C11): every oven here takes one pizza at a time; "waves of 6, about 12 min" for a one-pizza oven was
  // wrong, and its sum did not add up (2 waves × 12 min read beside "about 20 min"). One at a time, about 2 min each.
  const wave = 1;
  const order = [...entries].filter(entry => entry.qty > 0).sort((a, b) =>
    Number(dessertIds.has(a.pizza.id)) - Number(dessertIds.has(b.pizza.id))
    || (HEAT[a.pizza.ovenTemp] ?? 1) - (HEAT[b.pizza.ovenTemp] ?? 1)
    || a.pizza.ingredients.length - b.pizza.ingredients.length);
  return { wave, waveMin: wave * each, waves: Math.ceil(total / wave), totalMin: total * each, finishMin: wave * finishMinutesPerPizza(ovenType), order };
}

/** A pizza's minutes in a home oven, as the bake step says them (round 73: the Neapolitan style's adaptations read it). */
export function homeOvenBakeMinutes(ovenType: string | null | undefined): string | null {
  return ovenType === 'home_oven_steel' ? '5–10' : ovenType === 'home_oven' || ovenType === 'home_oven_standard' ? '8–10' : null;
}

/** "Bake in waves of 6, about 12 min each" / « Cuisez par vagues de 6, environ 12 min chacune »; one at a time:
 *  "One at a time, about 15 min each". */
export function pacingLine(p: PartyPacing, fr: boolean, ovenType?: string | null): string {
  if (p.wave > 1) return fr ? `Cuisez par vagues de ${p.wave}, environ ${p.waveMin} min chacune` : `Bake in waves of ${p.wave}, about ${p.waveMin} min each`;
  // Round 50 (11): the minutes each pizza takes say what they hold, so they agree with the bake step's oven time
  // ("about 10 min each" read against the oven time): the bake, then the stone or tray heating back up.
  const inOven = homeOvenBakeMinutes(ovenType);
  // Round 122: stone and steel keep their own pace (round 121: 5–7 min on steel, 8–10 on a stone), the reheating included.
  if (ovenType === 'home_oven_steel') return fr ? `Une à la fois, environ ${p.waveMin} min chacune sur acier, ${p.waveMin + 2} sur pierre, le temps qu’il reprenne sa chaleur compris`
    : `One at a time, about ${p.waveMin} min each on steel, ${p.waveMin + 2} on a stone, reheating included`;
  // Round 146 (Claire: "about 2 min each", six pizzas, the last one out 24 minutes later): the floor's recovery is said too.
  if (ovenType === 'pizza_oven') return fr ? `Une à la fois, environ ${p.finishMin} min chacune, le temps que la sole reprenne sa chaleur compris` : `One at a time, about ${p.finishMin} min each, the floor’s reheating included`;
  if (inOven) return fr ? `Une à la fois, environ ${p.waveMin} min chacune : ${inOven} min au four, puis quelques minutes pour qu’il reprenne sa chaleur`
    : `One at a time, about ${p.waveMin} min each: ${inOven} min in the oven, then a few minutes for it to heat back up`;
  return fr ? `Une à la fois, environ ${p.waveMin} min chacune` : `One at a time, about ${p.waveMin} min each`;
}

/** The whole service, in hours as a baker reads it: 5-minute steps under an hour, quarters above. */
export function pacingHours(totalMin: number): number {
  return totalMin < 60 ? Math.round(totalMin / 5) * 5 / 60 : Math.round(totalMin / 15) / 4;
}

/** A long service baked one at a time (round 28, H2: 12 pizzas, one home oven, 3 h with no tip): serve in rounds at
 *  the table, about 45 minutes each, and share each pizza as it comes out. Null when the service is short or the oven
 *  already bakes in waves. */
export function longServiceTip(p: PartyPacing, fr: boolean): string | null {
  if (p.wave > 1 || p.totalMin < 90) return null;
  // Round 65 (P7, Wei: "Serve in waves of 3 … share each pizza as it comes out" said two things): the pace, then the tip.
  const perHour = Math.max(1, Math.round(60 / p.waveMin));
  return fr ? `Environ ${perHour} pizza${perHour > 1 ? 's' : ''} par heure : partagez chacune à la sortie du four.`
    : `About ${perHour} pizza${perHour > 1 ? 's' : ''} an hour: share each one as it comes out.`;
}

/** Round 63 (item 6): when the last pizza comes out, on the 5-minute grid: the pizzas still to bake, one after another,
 *  from the bake time, or from now once the baking has begun. */
export function lastPizzaOut(p: PartyPacing, bakeAt: Date | number, now: number, done = 0): Date {
  const left = Math.max(1, p.waves - Math.max(0, done));
  const from = Math.max(+bakeAt, now);
  return new Date(Math.round((from + left * p.finishMin * 60000) / 300000) * 300000);
}
/** "8 pizzas, last one out about 9:10pm" / « 8 pizzas, la dernière sort vers 21h10 » (`clock` already formatted). */
export function lastOutLine(p: PartyPacing, clock: string, fr: boolean): string {
  const n = `${p.waves} ${p.wave > 1 ? (fr ? 'vagues' : 'waves') : 'pizzas'}`;
  return fr ? `${n}, la dernière sort vers ${clock}` : `${n}, last one out about ${clock}`;
}

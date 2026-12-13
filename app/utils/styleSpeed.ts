// How long each bake takes at the earliest (round 31, design pass C2): the shortest window, in hours on the quarter grid,
// for which the automatic plan (automaticCommercialPlan) finds a plan the picker accepts (assessScheduleDraft within the
// style's readiness window), with no busy times, by kitchen temperature (16–32 °C in steps of 2). Generated from the
// engine; tests/round31.test.cjs recomputes rows of it and fails when the engine and the table disagree.
import { LEVAIN_STYLES } from '../data';

export const SPEED_TEMPS = [16, 18, 20, 22, 24, 26, 28, 30, 32] as const;
export const STYLE_SHORTEST_H: Record<string, readonly number[]> = {
  neapolitan: [8.25, 8.25, 8.25, 8.25, 8.25, 8.25, 8.25, 8.25, 8.25],
  contemporary: [12.25, 12.25, 12.25, 12.25, 12.25, 12.25, 12.25, 12.25, 12.25],
  newyork: [8.25, 8.25, 8.25, 8.25, 8.25, 8.25, 8.25, 8.25, 8.25],
  pizza_romana: [6.25, 6.25, 6.25, 6.25, 6.25, 6.25, 6.25, 6.25, 6.25],
  roman: [4.25, 4.25, 4.25, 4.25, 4.25, 4.25, 4.25, 4.25, 4.25],
  pan: [3.25, 3.25, 3.25, 3.25, 3.25, 3.25, 3.25, 3.25, 3.25],
  pain_campagne: [10.25, 10.25, 10.25, 10.25, 10.25, 10.25, 10.25, 10.25, 10.25],
  baguette: [8.25, 8.25, 8.25, 8.25, 8.25, 8.25, 8.25, 8.25, 8.25],
  pain_complet: [8.25, 8.25, 8.25, 8.25, 8.25, 8.25, 8.25, 8.25, 8.25],
  pain_au_seigle: [8.25, 8.25, 8.25, 8.25, 8.25, 8.25, 8.25, 8.25, 8.25],
  fougasse: [6.25, 6.25, 6.25, 6.25, 6.25, 6.25, 6.25, 6.25, 6.25],
  brioche: [9.75, 9.75, 9.75, 9.75, 9.75, 9.25, 7.75, 7.5, 7.5],
  pain_mie: [9.75, 9.75, 9.75, 9.75, 9.75, 9, 7.5, 7.25, 7.25],
  pain_viennois: [9.75, 9.75, 9.75, 9.25, 9, 8, 6.5, 6.25, 6.25],
  focaccia: [4.25, 4.25, 4.25, 4.25, 4.25, 4.25, 4.25, 4.25, 4.25],
  bagel: [3.25, 3.25, 3.25, 3.25, 3.25, 3.25, 2.5, 2.5, 2.5],
  pita: [3.25, 3.25, 3.25, 3.25, 3.25, 3.25, 2.25, 2.25, 2.25],
  greek_pita: [3.25, 3.25, 3.25, 3.25, 3.25, 3.25, 2.25, 2.25, 2.25],
  kebab_bread: [3.25, 3.25, 3.25, 3.25, 3.25, 3.25, 2.25, 2.25, 2.25],
  batbout: [3.25, 3.25, 3.25, 3.25, 3.25, 3.25, 2.25, 2.25, 2.25],
  laffa: [3.25, 3.25, 3.25, 3.25, 3.25, 3.25, 2.25, 2.25, 2.25],
  pan_bagnat: [3.25, 3.25, 3.25, 3.25, 3.25, 3.25, 2.25, 2.25, 2.25],
  ciabatta: [6.25, 6.25, 6.25, 6.25, 6.25, 6.25, 6.25, 6.25, 6.25],
  panuozzo: [8.25, 8.25, 8.25, 8.25, 8.25, 8.25, 8.25, 8.25, 8.25],
};

/** Each style's sweet spot, cold + room hours (SchedulePicker STYLE_FERM_DEFAULTS; the test checks them). */
export const STYLE_SWEET_H: Record<string, number> = {
  neapolitan: 26,
  contemporary: 27,
  newyork: 26,
  pizza_romana: 26,
  roman: 6,
  pan: 5,
  pain_campagne: 21,
  baguette: 14,
  pain_complet: 15,
  pain_au_seigle: 15,
  fougasse: 10,
  brioche: 10,
  pain_mie: 10,
  pain_viennois: 8,
  focaccia: 15,
  bagel: 4,
  pita: 3,
  greek_pita: 3,
  kebab_bread: 4,
  batbout: 3,
  laffa: 3,
  piadina: 0.5,
  pan_bagnat: 4,
  ciabatta: 15,
  panuozzo: 26,
};

/** Unleavened bakes, in minutes from the start to cooking (the piadina picker's own `preparationMinutes`, one batch). */
export const UNLEAVENED_MINUTES: Record<string, number> = { piadina: 45 };

/** The style's sweet spot (cold + room hours) from which "best overnight" is said: 12 h. */
export const OVERNIGHT_SWEET_H = 12;

/** The shortest plan at the nearest tabulated kitchen temperature (22 °C when none is known). */
export function shortestHours(styleKey: string, kitchenTemp?: number | null): number | null {
  const row = STYLE_SHORTEST_H[styleKey];
  if (!row) return null;
  const t = Number.isFinite(kitchenTemp) ? (kitchenTemp as number) : 22;
  let best = 0;
  SPEED_TEMPS.forEach((temp, i) => { if (Math.abs(temp - t) < Math.abs(SPEED_TEMPS[best] - t)) best = i; });
  return row[best] ?? null;
}

/** The card's tag: "From 3 h", "From 8 h · best overnight", "Needs a starter"; its accessible name says it
 *  in words. `sweetH` is the style's cold + room hours (STYLE_FERM_DEFAULTS). */
export function styleSpeedTag(styleKey: string, o: { kitchenTemp?: number | null; sweetH?: number; fr: boolean }): { text: string; label: string } | null {
  const { fr } = o;
  // Round 55 (Bangkok: "Overnight" made a same-day loaf in a warm kitchen look impossible): the starter alone.
  if (LEVAIN_STYLES.has(styleKey as never)) return fr ? { text: 'Avec levain', label: 'Avec un levain' } : { text: 'Needs a starter', label: 'Needs a sourdough starter' };
  // Round 32 (9): an unleavened bake the planner does not time (piadina: mix, 30 min covered rest, roll; the picker's
  // 45 min before cooking) says its minutes.
  const quick = UNLEAVENED_MINUTES[styleKey];
  if (quick) return fr ? { text: `Dès ${quick} min · sans levure`, label: `Prêt au plus tôt ${quick} minutes après le début, sans levure` }
    : { text: `From ${quick} min · no yeast`, label: `Ready at the earliest ${quick} minutes after you start, no yeast` };
  const h = shortestHours(styleKey, o.kitchenTemp);
  if (h === null) return null;
  const n = Math.max(1, Math.round(h));
  const overnight = (o.sweetH ?? STYLE_SWEET_H[styleKey] ?? 0) >= OVERNIGHT_SWEET_H;
  const text = fr ? `Dès ${n} h${overnight ? ' · idéal sur une nuit' : ''}` : `From ${n} h${overnight ? ' · best overnight' : ''}`;
  const label = fr ? `Prêt au plus tôt ${n} heures après le début${overnight ? ', idéal sur une nuit' : ''}` : `Ready at the earliest ${n} hours after you start${overnight ? ', best overnight' : ''}`;
  return { text, label };
}

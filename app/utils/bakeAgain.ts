// Round 63 (item 3): Bake again that learns. Where a Bake again starts, the last bake's rating and note are shown, and
// when the note says the dough was under-proofed, over-proofed or too sticky, ONE change is offered beside "Repeat
// exactly". Never a silent change: nothing moves until the baker picks it, and the change is an input the baker can
// already set (the kitchen temperature the plan is made for, the dough's water).
//
// Sources (research pass of 14 Dec 2026):
// - Under- / over-proofed: fermentation follows the dough's temperature. The Perfect Loaf, "The importance of dough
//   temperature in baking": bulk about 4–4.5 h at 24 °C, 3.5–4 h at 25 °C, 3–3.5 h at 26 °C; a few degrees cooler
//   lengthens bulk and proof markedly. King Arthur, "Ask the Bread Coach: my dough isn't rising": a cool dough needs
//   25–50 % more bulk time. The Perfect Loaf, "The ultimate guide to proofing bread dough": under-proofed → more
//   fermentation time next time; over-proofed → less total fermentation.
//   The app plans fermentation from the kitchen temperature, so the offer is to plan for a kitchen 2 °C cooler
//   (under-proofed: about a fifth more fermentation in the yeast model) or 2 °C warmer (over-proofed).
// - Too sticky: King Arthur, "Bread hydration": wetter doughs are slack and sticky and take more skill; professional
//   bakers hold some water back depending on the flour; a lasting change is 3–5 points of baker's percentage.
//   Hamelman, Bread: hold back part of the water and adjust to the flour. The offer is 3 points less water, never
//   below the style's own range.
export type BakeOutcome = 'under' | 'over' | 'sticky';

/** How far the kitchen temperature moves for a proofing outcome, in °C. */
export const PROOF_TEMP_STEP_C = 2;
/** Baker's points of water taken off a dough that was too sticky. */
export const STICKY_HYDRATION_STEP = 3;

const WORDS: [BakeOutcome, RegExp][] = [
  ['under', /under[\s-]?(?:proof|ferment|risen)|not (?:enough )?(?:risen|proofed)|didn[’']?t rise|did not rise|\bdense\b|\btight crumb|pas assez (?:lev|pouss|ferment)|sous[\s-]?(?:ferment|pouss|lev)|manque de (?:pousse|fermentation)|\bdens[e]?s?\b|mie serrée/i],
  ['over', /over[\s-]?(?:proof|ferment)|collapsed|deflated|\bflat\b|spread out|too sour|trop (?:lev|pouss|ferment)|sur[\s-]?(?:ferment|pouss|lev)|retomb|s[’']est affaiss|trop acide|\bplate?s?\b/i],
  ['sticky', /stick|too wet|too slack|hard to (?:shape|handle)|coll(?:e|ait|ant|ante|antes|ants)\b|trop (?:humide|molle|liquide|hydrat)|difficile à (?:façonner|manipuler)/i],
];

/** Round 158: "not sticky", "pas trop collante" name what did not happen. */
const DENIED = /(?:\b(?:not|no|never|less|isn[’']?t|wasn[’']?t|without|pas|plus|moins|jamais|sans)\s+)(?:(?:at all|too|very|so|really|trop|très|du tout|vraiment)\s+)?$/i;

/** The outcome a note names, if any: the one mentioned first and not denied. */
export function bakeOutcome(note: string | null | undefined): BakeOutcome | null {
  const text = (note ?? '').trim();
  if (!text) return null;
  let best: { outcome: BakeOutcome; at: number } | null = null;
  for (const [outcome, re] of WORDS) {
    const m = [...text.matchAll(new RegExp(re.source, 'gi'))].find(x => !DENIED.test(text.slice(0, x.index)));
    if (m && (!best || m.index < best.at)) best = { outcome, at: m.index };
  }
  return best?.outcome ?? null;
}

/** "Last time: 3/5 · too sticky after the fridge" / « La dernière fois : 3/5 · … »; the lead is bold where it shows. */
export function lastTimeParts(rating: number | null | undefined, note: string | null | undefined, fr: boolean): { lead: string; text: string } | null {
  const said = (note ?? '').trim();
  const stars = typeof rating === 'number' && rating >= 1 && rating <= 5 ? `${rating}/5` : '';
  if (!said && !stars) return null;
  return { lead: fr ? 'La dernière fois : ' : 'Last time: ', text: [stars, said].filter(Boolean).join(' · ') };
}

export interface BakeAgainOffer {
  outcome: BakeOutcome;
  /** "Apply: plan for a cooler kitchen (20°C)" — the whole choice, as its button reads. */
  apply: string;
  /** What the change sets. */
  kitchenTemp?: number;
  hydration?: number;
}

/** The one change offered for an outcome, or null when it has no room (a kitchen already at the model's edge, a dough
 *  already at the bottom of its style's water). `temp` writes a °C value in the reader's unit; `pct` a percentage. */
export function bakeAgainOffer(outcome: BakeOutcome | null, o: {
  fr: boolean; kitchenTemp: number; hydration: number | null; hydrationMin: number;
  temp: (c: number) => string; pct: (value: number) => string;
  /** Round 129 (Élise: "let it rise more" on a pain de mie changed nothing): a rich dough's yeast is a fixed share, which a
   *  cooler kitchen does not move, so no change is offered for its rise. */
  fixedYeast?: boolean;
}): BakeAgainOffer | null {
  if (!outcome) return null;
  if (outcome === 'sticky') {
    if (o.hydration === null) return null;
    const next = Math.max(o.hydrationMin, Math.round(o.hydration) - STICKY_HYDRATION_STEP);
    if (next >= Math.round(o.hydration)) return null;
    return { outcome, hydration: next, apply: o.fr ? `Appliquer : moins d’eau, ${o.pct(next)} au lieu de ${o.pct(Math.round(o.hydration))}` : `Apply: less water, ${o.pct(next)} instead of ${o.pct(Math.round(o.hydration))}` };
  }
  if (o.fixedYeast) return null;
  const next = Math.round(o.kitchenTemp) + (outcome === 'under' ? -PROOF_TEMP_STEP_C : PROOF_TEMP_STEP_C);
  if (next < 14 || next > 36) return null;
  return { outcome, kitchenTemp: next, apply: outcome === 'under'
    ? (o.fr ? `Appliquer : laisser lever davantage (plan pour ${o.temp(next)})` : `Apply: let it rise more (plan for ${o.temp(next)})`)
    : (o.fr ? `Appliquer : laisser lever moins (plan pour ${o.temp(next)})` : `Apply: let it rise less (plan for ${o.temp(next)})`) };
}

/** The advice for a rich dough whose rise was short or long: its own sign, since the plan's yeast does not move. */
export function fixedYeastAdvice(outcome: BakeOutcome | null, fr: boolean): string | null {
  if (outcome === 'under') return fr ? 'Cette fois, attendez que la pâte façonnée ait presque doublé avant d’enfourner, même après l’heure prévue.' : 'This time, wait until the shaped dough has nearly doubled before baking, even past the planned time.';
  if (outcome === 'over') return fr ? 'Cette fois, enfournez dès que la pâte façonnée a presque doublé, même avant l’heure prévue.' : 'This time, bake as soon as the shaped dough has nearly doubled, even before the planned time.';
  return null;
}

/** "Repeat exactly" / « Refaire à l’identique ». */
export const repeatExactly = (fr: boolean) => fr ? 'Refaire à l’identique' : 'Repeat exactly';
/** One quiet reason under the two choices, said only with an offer. */
export function offerWhy(outcome: BakeOutcome, fr: boolean): string {
  if (outcome === 'sticky') return fr ? 'Un peu moins d’eau rend la pâte plus facile à travailler.' : 'A little less water makes the dough easier to handle.';
  return outcome === 'under'
    ? (fr ? 'Le plan donne alors plus de fermentation.' : 'The plan then gives the dough more fermentation.')
    : (fr ? 'Le plan donne alors moins de fermentation.' : 'The plan then gives the dough less fermentation.');
}

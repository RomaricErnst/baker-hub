// Round 106 (batch D): two readiness signs that stand where a plan leans on the optimistic side of the sources.
// Display only: neither changes a plan.

/** Below this kitchen temperature a levain dough shaped after its fridge spell gets the rise check (owner, 24 Dec 2026).
 *  The sources that end a warm bulk early do so at 23–26 °C (The Perfect Loaf, bulk fermentation: about half the warm
 *  time before a fridge-finished bulk, once the dough is visibly puffy; The Sourdough Journey, two-stage bulk: 2.5–3 h
 *  at about 26 °C); the only measured cool-kitchen data (The Sourdough Journey's timetables, 19 and 21 °C dough) run
 *  far longer than the plan's bulk, so the baker's eye decides. */
export const COOL_BULK_CHECK_C = 21;

/** Whether the shaping step after a fridge spell carries "Not risen by about half? …": a levain dough whose warm bulk
 *  was cut short before the fridge (the bedtime retard) or whose kitchen is below COOL_BULK_CHECK_C. `fullBulkH`
 *  undefined (a viewer without the levain factor): the temperature alone decides. */
export function bulkRiseCheck(o: { isSourdough: boolean; shapedAfterCold: boolean; kitchenTemp: number; bulkH: number; fullBulkH?: number }): boolean {
  if (!o.isSourdough || !o.shapedAfterCold) return false;
  const cut = o.fullBulkH !== undefined && o.bulkH + 0.25 <= o.fullBulkH + 1e-9;
  return cut || o.kitchenTemp < COOL_BULK_CHECK_C;
}
/** Round 113 (owner, 26 Dec 2026): when an under-risen dough may be shaped later without moving the bake: up to two hours
 *  after the take-out (The Sourdough Journey, two-stage bulk: about two hours on the counter before shaping), the shaped
 *  dough keeping what follows it in the plan: `endBy`, the shaping's latest end (the shortest final proof, 1 h, before
 *  the bake; or the shortest shaped cold, 2 h, before the last take-out). Clear of busy times, on the quarter hour.
 *  Null where the plan holds less than an hour of that (a dough out of the fridge after work): no line, since "leave it
 *  out" there would move the bake. */
export function laterShapingAt(o: { takeOut: number; endBy: number; divisionMin: number; busy: (from: number, to: number) => boolean }): number | null {
  const Q = 900000, H = 3600000;
  const last = Math.min(o.takeOut + 2 * H, o.endBy - o.divisionMin * 60000);
  for (let at = Math.floor(last / Q) * Q; at >= o.takeOut + H; at -= Q) if (!o.busy(at, at + o.divisionMin * 60000)) return at;
  return null;
}
export function bulkRiseCheckLine(fr: boolean, clock: string): string {
  return fr ? `La pâte n’a pas gonflé de moitié\u00a0? Laissez-la dehors et façonnez à ${clock}.`
    : `Not risen by about half? Leave it out and shape at ${clock}.`;
}

/** Round 117 (S2): how long a levain dough that shows no rise may stay out before the fridge or its shaping: up to two
 *  hours, on the quarter hour, over (`doneMin` of work included) by the next busy time and by 11:00pm. Null under half
 *  an hour (the fridge step is at bedtime). */
export function slowRiseUntil(o: { at: number; doneMin: number; endBy?: number; busy: (at: number) => boolean }): number | null {
  const Q = 900000, night = new Date(o.at); night.setHours(23, 0, 0, 0);
  const end = Math.min(o.at + 2 * 3600000, +night - o.doneMin * 60000, o.endBy ?? Infinity);
  let last: number | null = null;
  for (let at = o.at + Q; at <= end && !o.busy(at); at += Q) if (at >= o.at + 2 * Q) last = at;
  return last;
}
/** Round 117 (S2): one sentence where the rise ends, for a levain dough that shows none. With time, more warm rise: it is
 *  what a slow dough lacks (The Sourdough Journey, "What is Two-Stage Bulk Fermentation?": a dough short of its target
 *  before the fridge wants more time in the warm stage, not in the cold one). At bedtime, the same page's counter time
 *  after the fridge, about two hours before shaping; the plan has no such time, so the bake is later and the line says so.
 *  A dough shaped before the fridge gets the first form only: that page is about unshaped dough. */
export function slowRiseLine(fr: boolean, step: 'fridge' | 'shape', clock: string | null): string {
  if (clock && step === 'fridge') return fr ? `Rien n’a gonflé\u00a0? Laissez-la dehors jusqu’à ${clock}, puis au frigo.` : `No visible rise yet? Leave it out until ${clock}, then chill it.`;
  if (clock) return fr ? `Rien n’a gonflé\u00a0? Laissez-la dehors et façonnez à ${clock}.` : `No visible rise yet? Leave it out and shape at ${clock}.`;
  if (step === 'shape') return '';
  return fr ? 'Rien n’a gonflé\u00a0? Au frigo quand même, puis laissez-la 2\u00a0h dehors avant de façonner et enfournez plus tard.'
    : 'No visible rise yet? Chill it anyway, then leave it out for 2 hours before shaping and bake later.';
}

/** Round 115 (owner, 26 Dec 2026): a sourdough plan in a kitchen below COOL_BULK_FROM_C that kept today's bulk, for want of
 *  time (coolBulkPreferenceG), says so once on the Recipe. */
export function coolKitchenLine(pizza: boolean, fr: boolean): string {
  return fr ? `Cuisine fraîche\u00a0: une pousse plus longue donne ${pizza ? 'une pâte plus légère' : 'un pain plus léger'}.`
    : `Your kitchen is cool: a longer rise gives ${pizza ? 'a lighter dough' : 'a lighter loaf'}.`;
}

/** Round 120: the plan whose levain % was lowered so the loaf rises through the night says why, once, on the Recipe. */
export function overnightRiseLine(fr: boolean): string {
  return fr ? 'Pousse toute la nuit hors du frigo, avec moins de levain.' : 'Rises overnight on the counter, with less starter.';
}

const FEEDS = ['refresh', 'intermediate_refresh', 'pre_mix'];
/** The one feed of a fridge-kept starter's plan that is also the levain build (the weekly baker's single feed, which
 *  rises with the rest stretch): its step states the readiness sign, and the sign, not a second scheduled feed,
 *  decides (owner, 24 Dec 2026; King Arthur: a fridge starter is ready when it doubles; one or two feedings after a
 *  missed week). Null when the plan has another feed, the starter is on the counter or the feed is a shared jar's. */
export function singleFridgeFeed<E extends { kind: string; time: Date; jar?: boolean }>(events: readonly E[] | undefined, starterLocation: string | undefined): E | null {
  if (starterLocation !== 'fridge' || !events) return null;
  const lastFed = events.filter(e => e.kind === 'last_fed').map(e => +e.time).sort((a, b) => b - a)[0] ?? -Infinity;
  const feeds = events.filter(e => FEEDS.includes(e.kind) && +e.time > lastFed);
  return feeds.length === 1 && feeds[0].kind === 'pre_mix' && !feeds[0].jar ? feeds[0] : null;
}
export function singleFeedSign(fr: boolean): string {
  return fr ? 'Prêt quand il a doublé et forme un dôme. Encore plat à l’heure du pétrissage\u00a0? Rafraîchissez-le une fois de plus et attendez le dôme.'
    : 'Ready when it has doubled and domes. Still flat at mixing time? Feed it once more and wait for the dome.';
}

/** Round 106 (D): balls that wait. A style whose balls have a time out of the fridge (ballTimeOut) also has a longest
 *  one (`maxH`: twice the fermentation of the time out, never more than the Neapolitan specification's six hours; Tom
 *  Lehmann, PMQ: tempered balls are "good for use over the next three hours"). The take-out step says until when the
 *  balls stay good to stretch; when the last pizza bakes after that (a party, a hot kitchen), it says to take half out
 *  now and the rest half the bake's length later, so no ball waits longer than the first half does. Null: no line. */
/** `plannedExit` (round 123, Kenji): balls shaped late rose more and come out later; they never keep longer than planned. */
export function waitingBalls(o: { exit: number; plannedExit?: number; bake: number; bakeEnd: number | null; maxH: number | undefined }): { useBy: number; staggerMin: number | null } | null {
  if (!o.maxH || !Number.isFinite(o.exit) || !Number.isFinite(o.bake) || !(o.bake > o.exit)) return null;
  const useBy = Math.min(o.exit, o.plannedExit ?? o.exit) + o.maxH * 3600000;
  const late = o.bakeEnd != null && o.bakeEnd > useBy + 5 * 60000;
  return { useBy, staggerMin: late ? Math.max(15, Math.round((o.bakeEnd! - o.bake) / 2 / 900000) * 15) : null };
}
export function waitingBallsLine(w: { useBy: number; staggerMin: number | null }, bakeEnd: number | null, clock: (d: Date) => string, duration: (hours: number) => string, fr: boolean, exit?: number): string {
  // Round 110 (3.4): the rest by its clock time ("the rest at 6:15pm"; "45 min later" after a "now" that meant the
  // take-out's time), the time Home then names.
  if (w.staggerMin != null && bakeEnd != null && exit != null) { const at = clock(new Date(ballsRestAt(exit, w.staggerMin)));
    return fr ? `Dernière pizza vers ${clock(new Date(bakeEnd))}\u00a0: sortez la moitié des pâtons, le reste à ${at}.`
      : `Your last pizza bakes around ${clock(new Date(bakeEnd))}: take half the balls out, the rest at ${at}.`; }
  if (w.staggerMin != null && bakeEnd != null) return fr
    ? `Dernière pizza vers ${clock(new Date(bakeEnd))}\u00a0: sortez la moitié des pâtons maintenant, le reste ${duration(w.staggerMin / 60)} plus tard.`
    : `Your last pizza bakes around ${clock(new Date(bakeEnd))}: take half the balls out now, the rest ${duration(w.staggerMin / 60)} later.`;
  return fr ? `Les pâtons restent bons à étaler jusqu’à ${clock(new Date(w.useBy))}.` : `The balls stay good to stretch until ${clock(new Date(w.useBy))}.`;
}

/** Round 110 (3.4): when the second half of the balls comes out. */
export function ballsRestAt(exit: number, staggerMin: number): number { return exit + staggerMin * 60000; }
export const BALLS_REST_ID = 'balls-rest';
/** Round 113: kept with the guide's tick times: the minutes the rest of the balls waited when the take-out at `exit` was
 *  ticked, 0 when every ball came out. */
export function ballsRestKey(exit: number): string { return `rest:${exit}`; }
export function ballsRestTitle(fr: boolean): string { return fr ? 'Sortir le reste des pâtons' : 'Take the rest of the balls out'; }

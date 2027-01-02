// Round 118 (1): balls shaped, or put in the fridge, more than 15 minutes off the plan (round 116, Kenji: shaped 1 h 45 late
// at 29 °C, the plan kept its take-out and its fridge length; about 25 % more fermentation than planned). The steps show the
// recorded times, and where the dough's fermentation leaves the readiness band (±10 %, the band every recorded amount
// uses) the take-out moves, on the quarter hour, to the nearest time that brings it back: later is less warm-up, earlier more.
// Pure and derived from the recorded ticks alone: no tick off the plan, the very same plan object comes back.
import type { ScheduleResult } from '../utils';
import { RECORDED_ON_PLAN_MS, RECORDED_YEAST_BAND } from './bakeExecution';
import { formatPlanClock } from './units';

const Q = 900000, H = 3600000;
export interface ShapingFacts { shaped?: number; chilled?: number; /** Round 155: the dough was left out of the fridge to rise ("Leave it out until 8:15am"), not shaped as it came out. */ leftOut?: boolean }
/** Kept with the guide's ticks: the shaping's planned time, and when it is to be shaped instead. */
export const riseWaitKey = (shape: number): string => `rise:${shape}`;
export interface ShapingNote { cause: 'shaped' | 'chilled'; late: boolean; from: number; to: number; inBand: boolean; planned: number[] }

/** The guide's ticks (by planned time) that say the shaping or the fridge was off the plan. A tick after the planned
 *  take-out says nothing about when it was done (everything ticked at once later on). */
export function shapingFacts(plan: ScheduleResult | null, ticks: Record<string, number> | null | undefined): ShapingFacts | null {
  if (!plan?.coldRetard2Start || !plan.coldRetard2End || !ticks) return null;
  // "Shaping done" is tapped when it is done: it is late only past the planned END (the fridge's time), 15 minutes more
  // (Thomas: 10:30pm, 30 min of baguettes, done at 11:00pm read "Shaped late").
  const read = (planned: Date, end = planned) => { const at = ticks[String(+planned)];
    return Number.isFinite(at) && (at < +planned ? +planned - at : at - +end) > RECORDED_ON_PLAN_MS && at < +plan.coldRetard2End! && at > +plan.bulkFermStart ? at : undefined; };
  const shaped = read(plan.divideBallTime, new Date(Math.max(+plan.divideBallTime, +plan.coldRetard2Start))), chilled = read(plan.coldRetard2Start);
  if (shaped === undefined && chilled === undefined) return null;
  if (shaped !== undefined && chilled !== undefined && chilled < shaped) return null;
  return { ...(shaped !== undefined ? { shaped } : {}), ...(chilled !== undefined ? { chilled } : {}), ...(shaped !== undefined && riseWaitKey(+plan.divideBallTime) in ticks ? { leftOut: true } : {}) };
}

export function withRecordedShaping(plan: ScheduleResult, facts: ShapingFacts | null, o: {
  /** The dough's equivalent hours on a plan (doughThermalPath, which reads `recorded`). */
  heq: (plan: ScheduleResult) => number;
  /** Shortest and longest time out of the fridge before the bake, in hours. */
  minOutH: number; maxOutH: number;
  busy: (at: number) => boolean;
  /** Round 144 (Dev, twice: a levain loaf shaped 1 h 20 late at 29 °C, and no page said so): a loaf that comes out with the
   *  preheat has no take-out to move, so only the times shown and the line change. */
  keepOut?: boolean;
}): { plan: ScheduleResult; note: ShapingNote | null } {
  if (!facts || !plan.coldRetard2Start || !plan.coldRetard2End) return { plan, note: null };
  const planShape = +plan.divideBallTime, planIn = +plan.coldRetard2Start, planOut = +plan.coldRetard2End, bake = +plan.bakeStart;
  const shaped = facts.shaped ?? Math.min(planShape, facts.chilled ?? planShape);
  // Round 125 (Marc: shaped at 11:25pm, "midnight into the fridge · out at 9:45am", then 9:00am again once the fridge was
  // ticked): "Shaping done" is tapped when it is done, so a late one goes into the fridge then.
  const chilled = facts.chilled ?? (facts.shaped !== undefined && facts.shaped > planIn ? Math.ceil(facts.shaped / Q) * Q /* round 146 (Claire: "9:05pm shape", then "9:00pm into the fridge"): on the grid after it */ : Math.max(shaped, shaped + planIn - planShape));
  // Round 152 (Tomás, twice: shaped at 9:23pm, "out at 4:45pm instead of 4:30pm", and the fridge ticked a minute later put 4:30pm
  // back): the dough is judged from the tap itself, the quarter hour after it is only what the steps show.
  const judged = facts.chilled ?? (facts.shaped !== undefined && facts.shaped > planIn ? facts.shaped : chilled);
  const at = (out: number, chilledAt = chilled): ScheduleResult => { const d = out - planOut, cold = (out - chilledAt - (planOut - planIn)) / H;
    const proof = Math.min(bake, +plan.finalProofStart + d);
    // Round 121 (p7: shaped at 8:10 for 7:00, « Ambiante · 1 h 15 »): a chilled bulk comes out to be shaped, so its take-out
    // moves with the shaping (the fermentation already reads it so).
    const outToShape = (time: number) => planShape - time >= 0 && planShape - time <= 300000;
    const act = (id: string, time: number) => { const base = id.replace(/-batch-\d+$/, '');
      return base === 'cold-out' && !facts.leftOut && outToShape(time) ? shaped - (planShape - time) : base === 'divide' ? shaped : base === 'cold-in-2' ? chilledAt : base === 'cold-out-2' ? out : time; };
    return { ...plan, recorded: { shapedAt: new Date(shaped), chilledAt: new Date(chilledAt), plannedOut: new Date(planOut), ...(facts.leftOut && plan.coldRetard1End ? { bulkOut: plan.coldRetard1End } : {}) },
      coldRetard2End: new Date(out), ...(plan.coldRetardEnd && +plan.coldRetardEnd === planOut ? { coldRetardEnd: new Date(out) } : {}),
      ...(plan.rtWarmupStart ? { rtWarmupStart: new Date(+plan.rtWarmupStart + d) } : {}), ...(plan.rtWarmupEnd ? { rtWarmupEnd: new Date(Math.min(bake, +plan.rtWarmupEnd + d)) } : {}),
      finalProofStart: new Date(proof), finalProofHours: (bake - proof) / H, totalColdHours: plan.totalColdHours + cold, totalRTHours: plan.totalRTHours - cold,
      availabilityActions: plan.availabilityActions?.map(a => { const time = act(a.id, +a.at); return time === +a.at ? a : { ...a, at: new Date(time), ...(a.end ? { end: new Date(+a.end + time - +a.at) } : {}) }; }) }; };
  const need = o.heq(plan), share = (out: number) => o.heq(at(out, judged)) / need, inBand = (r: number) => r >= RECORDED_YEAST_BAND.min - 1e-9 && r <= RECORDED_YEAST_BAND.max + 1e-9;
  let out = planOut, r = share(planOut);
  const more = r > 1, ok = inBand(r);
  if (!ok && !o.keepOut) {
    const step = more ? Q : -Q, last = more ? bake - Math.min(o.minOutH * H, bake - planOut) : Math.max(chilled + H, bake - Math.max(o.maxOutH * H, bake - planOut));
    for (let t = planOut + step; more ? t <= last : t >= last; t += step) {
      if (o.busy(t)) continue;
      const next = share(t);
      if (Math.abs(next - 1) >= Math.abs(r - 1)) continue;
      out = t; r = next;
      if (inBand(r)) break;
    }
  }
  const cause = facts.shaped !== undefined ? 'shaped' as const : 'chilled' as const;
  return { plan: at(out), note: ok || facts.leftOut ? null : { cause, late: cause === 'shaped' ? shaped > planShape : chilled > planIn, from: planOut, to: out, inBand: inBand(r), planned: [planShape, planIn] } };
}

/** Round 152: the fridge as the baker ticked it, more than 15 minutes off the plan, for the lines that draw the plan: one reader
 *  for the guide's list and the strip (Oliver, twice: in the fridge at 8:14pm, the strip still « Fridge 12¼ h »). Rounds 121 and
 *  150 had it in the guide only. Display only: the plan's own record (`recorded`) comes first. */
export function ownFridgeTimes(plan: ScheduleResult, ticks: Record<string, number> | null | undefined): { out: number | null; chilled: Map<number, number> } {
  // Round 155 (Élodie: a brioche shaped as it came out of the fridge, 53 minutes late, and the strip still « Hors frigo 2 h 15 »): a
  // dough with one fridge spell leaves it at its shaping.
  const t = ticks ?? {}, exit = plan.coldRetard2Start && plan.coldRetard2End ? +plan.coldRetard2End : !plan.coldRetard2Start && plan.coldRetard1End && Math.abs(+plan.divideBallTime - +plan.coldRetard1End) <= 300000 ? +plan.divideBallTime : 0, at = exit ? t[String(exit)] : undefined, chilled = new Map<number, number>();
  for (const [from, to] of [[plan.coldRetard1Start, plan.coldRetard1End], ...(plan.recorded ? [] : [[plan.coldRetard2Start, plan.coldRetard2End]])]) {
    if (!from || !to) continue; const was = t[String(+from)];
    if (was !== undefined && Math.abs(was - +from) > RECORDED_ON_PLAN_MS && was < +to && was > +plan.bulkFermStart) chilled.set(+from, was);
  }
  return { out: at !== undefined && at - exit > RECORDED_ON_PLAN_MS && at < +plan.bakeStart ? at : null, chilled };
}
export function actionsAsTicked(plan: ScheduleResult, own: ReturnType<typeof ownFridgeTimes>): NonNullable<ScheduleResult['availabilityActions']> | null {
  if (!own.out && !own.chilled.size) return null;
  return (plan.availabilityActions ?? []).map(a => own.out && (a.id.startsWith('cold-out') || !plan.coldRetard2End && /^divide/.test(a.id)) && Math.abs(+a.at - +(plan.coldRetard2End ?? plan.coldRetard1End)!) <= 300000 ? { ...a, at: new Date(own.out), ...(a.end ? { end: new Date(own.out + +a.end - +a.at) } : {}) }
    : a.id.startsWith('cold-in') && own.chilled.has(+a.at) ? { ...a, at: new Date(own.chilled.get(+a.at)!) } : a);
}

/** Round 118 (2): the fermentation of a dough that never went into the fridge at `spell`, up to `now`, as a share of the
 *  whole plan's (1 is the plan at its bake). */
export function leftOutShare(plan: ScheduleResult, spell: 1 | 2, now: number, heq: (plan: ScheduleResult) => number): number {
  const at = new Date(now);
  return heq({ ...plan, recorded: undefined, ...(spell === 1 ? { coldRetard1Start: null, coldRetard1End: null } : {}), coldRetard2Start: null, coldRetard2End: null,
    divideBallTime: new Date(Math.min(+plan.divideBallTime, now)), bakeStart: at }) / heq(plan);
}

/** What to do with it, one line. Inside the band: chill it now. Past it, a yeast dough is pressed out, shaped (again) and
 *  proofed again (Modernist Cuisine, "Dough CPR": the same batch up to ten times; America's Test Kitchen, "Saving
 *  Overproofed Dough": reshape and let it rise for the recommended time). No source gives an upper limit in hours, so none
 *  is said. A sourdough: only within a few hours (Modernist, same page). `restH`: the plan's own time from here to the oven. */
export function leftOutLine(o: { /** Round 146: not even divided and shaped yet: that comes first. */ unshaped?: boolean; share: number; spell: 1 | 2; sourdough: boolean; bread: boolean; untilChill: number | null; restH: number }, clock: (ms: number) => string, hours: (h: number) => string, fr: boolean): string {
  if (o.unshaped && !(o.sourdough && o.share > RECORDED_YEAST_BAND.max)) { const air = o.share > RECORDED_YEAST_BAND.max;
    const first = fr ? (air ? 'Elle a trop levé\u00a0: chassez l’air, divisez et façonnez maintenant' : 'Divisez et façonnez maintenant') : air ? 'It has risen too far: press the air out, divide and shape now' : 'Divide and shape it now';
    if (o.untilChill !== null) return fr ? `${first}, puis au frigo jusqu’à ${clock(o.untilChill)}.` : `${first}, then chill until ${clock(o.untilChill)}.`;
    return fr ? `${first}, puis laissez lever ${hours(o.restH)} avant d’enfourner.` : `${first}, then let rise ${hours(o.restH)} before baking.`; }
  // Round 150 (Oliver: a brioche four hours on the counter at 25 °C, "Chill it now"): the air of a first rise goes out first.
  if (o.share <= RECORDED_YEAST_BAND.max && o.spell === 1 && !o.sourdough) return fr ? 'Chassez l’air et mettez-la au frigo maintenant\u00a0: le planning tient toujours.' : 'Press the air out and chill it now: the plan still holds.';
  if (o.share <= RECORDED_YEAST_BAND.max) return fr ? 'Au frigo maintenant\u00a0: le planning tient toujours.' : 'Chill it now: the plan still holds.';
  if (o.sourdough) return fr ? 'Restée dehors, elle a trop fermenté\u00a0: une pâte au levain ne se rattrape qu’en quelques heures. Mieux vaut en refaire une.' : 'Left out, it has fermented too far: a sourdough recovers only within a few hours. Better to start a new one.';
  if (o.spell === 1) return fr ? 'Elle a trop levé\u00a0: chassez bien l’air avant de façonner, puis suivez le planning.' : 'It has risen too far: press all the air out before you shape, then follow the plan.';
  const it = fr ? (o.bread ? 'Elle a trop levé\u00a0: chassez l’air et façonnez-la à nouveau' : 'Ils ont trop levé\u00a0: chassez l’air et reformez les pâtons') : o.bread ? 'It has risen too far: press the air out and shape it again' : 'They have risen too far: press the air out and shape the balls again';
  if (o.untilChill !== null) return fr ? `${it}, puis au frigo jusqu’à ${clock(o.untilChill)}.` : `${it}, then chill until ${clock(o.untilChill)}.`;
  return fr ? `${it}, puis laissez lever ${hours(o.restH)} avant d’enfourner.` : `${it}, then let rise ${hours(o.restH)} before baking.`;
}

/** One line: what was off the plan, the take-out's new time, and what to expect when no take-out makes up for it. */
export function shapingNoteLine(n: ShapingNote, bread: boolean, fr: boolean): string {
  const clock = (ms: number) => formatPlanClock(new Date(ms), fr ? 'fr' : 'en');
  const lead = fr ? `${n.cause === 'shaped' ? 'Façonnage' : 'Mise au frigo'} ${n.late ? 'tardif' : 'en avance'}`.replace('frigo tardif', 'frigo tardive') : `${n.cause === 'shaped' ? 'Shaped' : 'Into the fridge'} ${n.late ? 'late' : 'early'}`;
  const it = fr ? (bread ? 'la pâte' : 'les pâtons') : bread ? 'the dough' : 'the balls';
  const risen = fr ? `${bread ? 'aura' : 'auront'} ${n.late ? 'plus' : 'moins'} levé que prévu` : `will have risen ${n.late ? 'more' : 'less'} than planned`;
  if (n.to === n.from) return fr ? `${lead}\u00a0: ${it} ${risen}.` : `${lead}: ${it} ${risen}.`;
  const move = fr ? `${lead}\u00a0: sortez ${it} à ${clock(n.to)} au lieu de ${clock(n.from)}` : `${lead}: take ${it} out at ${clock(n.to)} instead of ${clock(n.from)}`;
  return n.inBand ? `${move}.` : fr ? `${move}\u00a0; ${bread ? 'elle' : 'ils'} ${risen}.` : `${move}; ${bread ? 'it' : 'they'} ${risen}.`;
}

export function firstIncompleteStep(completed: ReadonlySet<number>): number {
  let step = 1;
  while (completed.has(step)) step++;
  return step;
}
/** Completion and browsing are independent; undo changes only this step. */
export function toggleStepCompletion(step: number, completed: ReadonlySet<number>): Set<number> {
  const next = new Set(completed);
  if (next.has(step)) next.delete(step);
  else next.add(step);
  return next;
}

/** What identifies a guide step across plan changes: its phase and title, with the
 *  occurrence for repeated titles (two starter feeds). Indexed by step number. */
export function guideStepSignatures(steps: ReadonlyArray<{ phase?: string; title?: string } | null | undefined>): string[] {
  const seen = new Map<string, number>();
  return steps.map(step => {
    if (!step) return '';
    const base = `${step.phase ?? ''}|${step.title ?? ''}`;
    const k = (seen.get(base) ?? 0) + 1;
    seen.set(base, k);
    return `${base}#${k}`;
  });
}

/** Ticks follow their step when a plan change inserts or removes steps (a late feed adds a
 *  refresh; a new plan drops one). A step that no longer exists loses its tick; with the same
 *  number of steps and no title match (a language switch) numbers are kept, unless the step now at that number is
 *  another step of the old list (the list shifted: the tick is dropped, never moved). */
export function remapCompletedSteps(completed: Iterable<number>, before: readonly string[], after: readonly string[]): number[] {
  if (!before.length || !after.length) return [...completed];
  const out = new Set<number>();
  for (const step of completed) {
    const sig = before[step];
    const index = sig ? after.indexOf(sig) : -1;
    if (index > 0) out.add(index);
    // Round 101 (3): only where the step at that number is not another known step moved up or down. "Take starter out of
    // the fridge" leaves the list at its feed's time; its tick must not land on the feed that took its number.
    else if (before.length === after.length && after[step] && !before.includes(after[step])) out.add(step);
  }
  return [...out].sort((a, b) => a - b);
}

/** One guide step as the clock sees it. */
export interface ClockStep {
  step: number;
  at: number;
  phase?: string;
  /** Something the baker does (mix, preferment, feed, into or out of the fridge, divide/shape);
   *  a wait (rise, rest, chill) is not one. */
  action?: boolean;
  done: boolean;
  /** Round 77 (B): a step the rest of the plan depends on (Make Poolish / Make Biga, the starter's pre-mix feed), by
   *  what it asks. Absent on every other step (and in snapshots saved before). */
  asks?: 'poolish' | 'biga' | 'feed';
  /** Round 77 (B): Start Dough, the step that depends on them. */
  mix?: boolean;
  /** Round 118 (4): how late the mix may be before it is asked about: its own length plus 15 minutes (`onTimeMs`, R6).
   *  Absent in snapshots saved before: 15 minutes. */
  askAfterMs?: number;
  /** Round 112 (C4): done by answering the late question ("Did you mix the dough?", more than 15 minutes after its time),
   *  not by ticking along: it never makes the baker a ticking one (no "Done?" holds). */
  answer?: boolean;
  /** Round 113: the baker said they are starting it: under way, neither done nor missed. It stays the one to do until
   *  `holdUntil` (the next fold or action), whether anything is ticked or not; then the clock moves on, and only the
   *  baker's tick makes it done (rule A). */
  started?: boolean;
  holdUntil?: number;
}
export interface ClockMark { step: number; kind: 'now' | 'next'; held: boolean }

/**
 * The step the bar names (18 Nov 2026 retention round 3, owner's rule): the clock drives it.
 * A baker who ticks nothing simply follows the clock: the latest step whose time has come.
 * Once the baker has ticked something in this bake, an earlier unticked action step stays Now
 * after its time until the next action step's time (a grace period, never a gate); waits never
 * hold. A tick marks only its own step (20 Nov 2026 round 6, owner's decision D2): steps planned
 * before the last tick stay unticked and plain, behind the baker, never held or named. The bake is
 * never blocked: nothing here hides or disables anything, it only names a step.
 */
/** Round 77 (B, owner-approved exception to "never block on ticks"): a step the plan depends on (`asks`) whose time
 *  has passed by more than `lateMs` (RECORDED_ON_PLAN_MS, when its own question appears), with nothing recorded or ticked
 *  for it and no later step recorded (Start Dough recorded ends it). It is named first: the bar, Preparation's button and
 *  home ask about it. Never a gate: nothing is hidden or disabled. Once Start Dough's own time has come the clock leads
 *  again (the mix's own question, then the folds and rests as before): a baker who ticks nothing is not asked about the
 *  poolish at fold time or in the night. */
export function missedKeyStep(steps: readonly ClockStep[], now: number, lateMs = 15 * 60000): ClockStep | null {
  const sorted = [...steps].sort((a, b) => a.at - b.at || a.step - b.step);
  if (sorted.some(s => s.phase === 'cooking' && s.at <= now)) return null;
  for (const s of sorted) {
    if (!s.asks || s.done || s.started || now - s.at <= lateMs) continue;
    if (sorted.some(o => o.done && o.at > s.at)) continue;
    const mix = sorted.find(o => o.mix && o.at > s.at);
    if (mix && now >= mix.at) continue;
    return s;
  }
  return null;
}

/** Round 143: until when a started step is the one to do: a mix for its own length (`askAfterMs` is that length plus 15
 *  minutes), a poolish or biga for half an hour. The next fold, when sooner, still takes its place. */
export function startedUntil(at: number, askAfterMs?: number): number {
  return at + (askAfterMs !== undefined ? Math.max(15 * 60000, askAfterMs - 15 * 60000) : 30 * 60000);
}
/** Round 148 (Ana: shaped 25 minutes early, the fridge moved up with it, and Home went straight to tomorrow's take-out): whether an
 *  unticked step still lies ahead of the last one ticked. A hands-on step that follows it does, even at an earlier time. */
export function afterLastTick(s: ClockStep, all: readonly ClockStep[]): boolean {
  const last = all.filter(o => o.done).reduce<ClockStep | null>((a, o) => !a || o.at > a.at || o.at === a.at && o.step > a.step ? o : a, null);
  return !last || s.at >= last.at || !!s.action && s.step > last.step;
}
export function clockMark(all: readonly ClockStep[], now: number): ClockMark | null {
  const mark = clockMarkAt(all, now), s = mark?.kind === 'now' ? all.find(o => o.step === mark.step) : undefined;
  // Round 160 (Hannah: the dough out and the oven on both at 7:30pm, Home named only the dough until "Now: Bake the pizzas", the
  // oven cold): ten minutes after the two come due together, the oven is the one to do.
  if (!s?.action || s.phase === 'cooking' || s.mix || s.asks || s.started) return mark;
  const oven = all.find(o => o.phase === 'cooking' && !o.done && Math.abs(o.at - s.at) <= 5 * 60000 && all.some(b => b.phase === 'cooking' && b.at > o.at && b.at > now));
  return oven && now - Math.max(oven.at, s.at) >= 10 * 60000 ? { step: oven.step, kind: 'now', held: false } : mark;
}
function clockMarkAt(all: readonly ClockStep[], now: number): ClockMark | null {
  const steps = all.filter(s => !(s.started && !s.done && s.holdUntil !== undefined && now >= s.holdUntil && all.some(o => o.at > s.at && !o.done)));
  const missed = missedKeyStep(steps, now);
  if (missed) return { step: missed.step, kind: 'now', held: true };
  const sorted = [...steps].sort((a, b) => a.at - b.at || a.step - b.step);
  // Round 112 (C4): an answer to the late question is a fact, not "at least one tick in the bake".
  const ticked = sorted.some(s => s.done && !s.answer);
  const pending = sorted.filter(s => !s.done && afterLastTick(s, sorted));
  if (!pending.length) return null;
  const due = pending.filter(s => s.at <= now);
  if (ticked || due.some(s => s.started)) {
    for (const s of due) {
      if (!s.action || s.phase === 'cooking' || !ticked && !s.started) continue;
      const nextAt = Math.min(sorted.find(o => o.at > s.at && o.action && !(o.done && o.step < s.step))?.at ?? Infinity, s.started ? s.holdUntil ?? Infinity : Infinity);
      // Round 124 (p7): shape and into the fridge a quarter hour later are one job: the unticked shaping stays the one to do
      // (its page opened while the header and Home already named the fridge), for the two hours the fridge step would.
      const pair = sorted.find(o => o.action && !o.done && o.phase !== 'cooking' && o.at > s.at && o.at - s.at <= PAIR_MS);
      if (pair && !s.started && pair.at <= now && now < pair.at + REST_GRACE_MS && now < (sorted.find(o => o.at > pair.at && o.action)?.at ?? Infinity)) return { step: s.step, kind: 'now', held: true };
      if (now < nextAt) return restOrNow(sorted, s, now) ?? { step: s.step, kind: 'now', held: !s.started && due.some(o => o !== s && o.at >= s.at) };
    }
  }
  // Steps planned at the same minute (a sourdough mix and its bulk, a take-out at the preheat): the first of
  // them is the one to do, so an unticked mix is never skipped to the rise (18 Nov 2026 retention round 4).
  const latest = due.length ? due[due.length - 1].at : undefined;
  // Round 160 (Marco: trays baked straight from the fridge at 9:00pm, their empty rise at the same minute, Home asked how it turned
  // out): a wait never stands before something to do at its own minute.
  const s = due.length ? due.find(d => d.at === latest && (d.action || d.phase === 'cooking')) ?? due.find(d => d.at === latest)! : pending[0];
  // Round 148 (Wei, 12 min into a 15-minute mix: Home and the guide went on to the fridge, the recipe gone): the rise after a
  // short mix does not take its place before the mix's own question does (15 minutes, `missedMixStep`).
  if (s.at <= now && !s.action && s.phase !== 'cooking') {
    const mix = due.find(d => d.mix);
    if (mix && now - mix.at <= 15 * 60000 && !due.some(d => d.action && d.at > mix.at)) return { step: mix.step, kind: 'now', held: false };
  }
  // Round 130 (Grace's 7 pitas: the oven due at 7:30pm, a rest begun at 7:31 took its place, "Next: Roll out"): a wait never
  // hides the oven just come due.
  if (s.at <= now && !s.action && s.phase !== 'cooking') {
    const oven = due.find(d => d.phase === 'cooking');
    if (oven && s.at - oven.at < 30 * 60000 && pending.some(d => d.phase === 'cooking' && d.at > oven.at)) return { step: oven.step, kind: 'now', held: false };
  }
  // Round 125 (Aisha: "Spread the dough in the tray" gone at 2:59pm for 2:30pm, the dough still in its bowl): the rise that
  // follows a hands-on step a quarter hour later takes its place 20 minutes after it begins, not at once.
  if (s.at <= now && !s.action && s.phase !== 'cooking') {
    const late = [...due].reverse().find(d => d.action && d.phase !== 'cooking' && !d.mix && !d.asks);
    if (late && now - s.at < handStepKeep(s.at, sorted.find(d => d.at > s.at && (d.action || d.phase === 'cooking'))?.at) && sorted.some(d => d.action && d.at < late.at) /* the mix has its own question; round 129 (Aisha): answered late, it still counts */ && !due.some(d => d.action && d.at > late.at)) return { step: late.step, kind: 'now', held: false };
  }
  if (s.at <= now && s.action && s.phase !== 'cooking') { const rest = restOrNow(sorted, s, now); if (rest) return rest; }
  return { step: s.step, kind: s.at <= now ? 'now' : 'next', held: false };
}

/** During a long rest the next thing to do is what the bar names (20 Nov 2026 retention round 5, Maya: at
 *  10:00 a 20-hour fridge rest opened as "Now" with an empty "Step done" and read as a missed step). An action
 *  that starts a wait (into the fridge, a poolish made) stays Now for REST_GRACE_MS
 *  after its time; then the step after the rest is "Next". The earlier step is neither ticked nor marked missed. */
export const REST_GRACE_MS = 2 * 3600000;
const PAIR_MS = 15 * 60000;
const HAND_STEP_KEEP_MS = 20 * 60000;
/** Round 155 (Hannah, 36 minutes late to shape for a rise of 3 h: "Next: Preheat the oven", the dough still one lump): a long rise
 *  leaves the step before it in place a little longer, a quarter of the rise and 45 minutes at most. */
const handStepKeep = (from: number, next: number | undefined): number => (next ?? from) - from < 2 * 3600000 ? HAND_STEP_KEEP_MS : Math.min(45 * 60000, (next! - from) / 4);
function restOrNow(sorted: readonly ClockStep[], s: ClockStep, now: number): ClockMark | null {
  if (now - s.at < REST_GRACE_MS) return null;
  // The step after the rest, whatever its kind (the take-out can be the final rise's own step). Nothing is
  // planned between them, so the rest is one wait, not a sequence of steps the baker may be on.
  const next = sorted.find(o => o.at > s.at && !o.done);
  // Round 152 (Amélie: dinner an hour earlier made her fridge 3 h, and the bar went from "In the fridge" back to "Now: Dough into
  // the fridge", two hours and a half after it): two hours after it, the same for any wait.
  if (!next || next.at <= now) return null;
  return { step: next.step, kind: 'next', held: false };
}

/**
 * The step a home row names for a bake (18 Nov 2026 retention round 4): the next thing to DO, by the guide's own
 * step. Among the unticked action steps not behind the last tick (nor behind a later step that has begun), the
 * one whose time is nearest now (a poolish made five hours ago gives way to a mix due in twenty minutes; a wait
 * such as the final rise gives way to the take-out or the oven). Without an action left, the step the clock marks.
 */
export function rowStep(steps: readonly ClockStep[], now: number): { step: number; current: boolean; asks?: ClockStep['asks'] } | null {
  const missed = missedKeyStep(steps, now);
  if (missed) return { step: missed.step, current: true, asks: missed.asks };
  // A past action counts only while the clock is still on it (no later step has begun): a shaping behind a
  // final rise that has started is behind the baker.
  const actions = [...steps].filter(s => !s.done && s.action && afterLastTick(s, steps)
    && (s.at > now || !steps.some(o => o.at > s.at && o.at <= now && !(o.done && o.step < s.step)))).sort((a, b) => a.at - b.at || a.step - b.step);
  let best: ClockStep | undefined;
  for (const s of actions) if (!best || Math.abs(s.at - now) < Math.abs(best.at - now)) best = s;
  if (best) return { step: best.step, current: best.at <= now };
  const mark = clockMark(steps, now);
  return mark ? { step: mark.step, current: mark.kind === 'now' } : null;
}

/** Round 130 (Marc, Mei: the balls still in the fridge, the brioche unshaped, and Home and the oven said only "Preheat the
 *  oven"): once the oven's time has come, the last hands-on step before it that a ticking baker never ticked, more than 15
 *  minutes after its time. Asked in one small line beside the oven, never a gate; a later tick, or the bake's, ends it. */
/** Round 133 (Yuki, an hour late to shape: Home and the guide went on to "Next: Preheat the oven"): the shaping before the
 *  last rise (`shaping`, by its title) is asked about through that rise too, ticks or not, once the clock has left it. */
export const isShapingTitle = (title: string | undefined): boolean => /shap|divid|spread|press|fa[cç]onn|divis|étal/i.test(title ?? '') && !/^(?:take|sort)/i.test(title ?? '');
export function openHandStep(steps: readonly ClockStep[], now: number, lateMs = 15 * 60000, shaping?: (s: ClockStep) => boolean): ClockStep | null {
  const oven = steps.filter(s => s.phase === 'cooking').sort((a, b) => a.at - b.at), last = oven[oven.length - 1];
  if (!oven.length || last.done) return null;
  if (now < oven[0].at - lateMs) {
    const before = shaping && steps.filter(s => s.action && s.phase !== 'cooking' && s.at < oven[0].at).sort((a, b) => a.at - b.at || a.step - b.step).pop();
    return before && !before.done && !before.mix && !before.asks && now - before.at >= HAND_STEP_KEEP_MS && shaping(before) ? before : null;
  }
  // Round 148 (Wei, home an hour late, nothing ticked: "Preheat the oven", the dough still cold in its box): with the oven late
  // too, the baker who ticks nothing is asked as well.
  if (!steps.some(s => s.done) && (oven[0].done || now - oven[0].at <= 10 * 60000 || now >= last.at)) return null;
  // Round 131: the bake's time come and the oven never ticked: a cold oven matters before anything else left open.
  if (oven.length > 1 && !oven[0].done && now >= last.at) return oven[0];
  const hand = steps.filter(s => s.action && s.phase !== 'cooking' && s.at <= oven[0].at).sort((a, b) => a.at - b.at || a.step - b.step).pop();
  return hand && !hand.done && !hand.mix && !hand.asks && now - hand.at > lateMs ? hand : null;
}
export const openHandLine = (title: string, fr: boolean): string => fr ? `${title}\u00a0: fait\u00a0?` : `${title}: done?`;

/** Round 77 (B): home's question for a missed step the plan depends on; `short` where the full one does not fit one line
 *  ("Poolish made?" / « Poolish préparé ? »). */
export function missedStepQuestion(ask: 'poolish' | 'biga' | 'feed' | 'mix', fr: boolean, short = false): string {
  // Round 94: home asks about a late, unrecorded mix as Preparation does ("Have you mixed the dough?").
  if (ask === 'mix') return short ? (fr ? 'Pâte pétrie\u00a0?' : 'Dough mixed?') : (fr ? 'Avez-vous pétri la pâte\u00a0?' : 'Did you mix the dough?');
  if (short) return ask === 'feed' ? (fr ? 'Levain rafraîchi\u00a0?' : 'Starter fed?') : ask === 'biga' ? (fr ? 'Biga préparée\u00a0?' : 'Biga made?') : (fr ? 'Poolish préparé\u00a0?' : 'Poolish made?');
  if (ask === 'feed') return fr ? 'Avez-vous rafraîchi le levain\u00a0?' : 'Did you feed the starter?';
  return fr ? `Avez-vous préparé ${ask === 'biga' ? 'la biga' : 'le poolish'}\u00a0?` : `Did you make the ${ask}?`;
}

/** Round 94 (home, owner design "A clear way back into the bake"): Start Dough is late and unrecorded when its time has
 *  passed by more than `lateMs` (RECORDED_ON_PLAN_MS, when Preparation's own "Have you mixed the dough?" appears), it is
 *  not ticked, nothing after it is ticked, and the guide's clock is still on it: no later step's time has come, a wait
 *  included (round 26 B1.3: Preparation's question goes once the clock is on a later step; the folds inside the rise are
 *  not steps of their own). The caller adds what the session recorded (a mix record). Never a gate. */
/** Round 104 (owner decision): the question stays until the baker answers or the next ACTION is due (a fold included,
 *  `foldTimes`): a wait's time (the rise) no longer ends it, so a baker who has not mixed is not shown "Rising". */
export function missedMixStep(steps: readonly ClockStep[], now: number, lateMs = 15 * 60000, foldTimes: readonly number[] = [], closesAt: number | null = null): ClockStep | null {
  // Round 110 (owner, 24 Dec 2026, replacing round 104's "until answered or the next action is due"): the question stays
  // until the baker ANSWERS: the mix ticked or recorded, "Not yet" (the rescue card), or any later step ticked or
  // recorded (the caller adds what the session recorded and a ticked fold). A fold's time, or the dough going into the
  // fridge, does not end it: a dough that was never mixed is not "Rising", and its first fold is not "Now". Never a gate.
  // Round 112 (C1): it closes on its own at a step that cannot happen without a mix and belongs to a later phase
  // (`mixClosesAt`: out of the fridge, the preheat, the bake; without it, the oven's first step). From then the plan is
  // followed by the clock; nothing is recorded as done.
  // `foldTimes` is kept for callers; it does not end the question.
  void foldTimes;
  const sorted = [...steps].sort((a, b) => a.at - b.at || a.step - b.step);
  const mix = sorted.find(s => s.mix);
  if (!mix || mix.done || mix.started || now - mix.at <= lateMs) return null;
  if (sorted.some(o => o.done && o.at >= mix.at && o.step !== mix.step)) return null;
  if (now >= Math.min(closesAt ?? Infinity, ...sorted.filter(s => s.phase === 'cooking' && s.at > mix.at).map(s => s.at))) return null;
  return mix;
}

/** Round 136 (Claire: "Still rising", an hour later "Now: Add starter and salt" with nothing mixed): the baker's word that the
 *  starter is not ready, kept with the ticks (`wait:<the mix's time>`), for six hours after the mix's planned time. */
export function starterWaiting(ticks: Record<string, number> | null | undefined, mixAt: number, now: number): boolean {
  return Object.keys(ticks ?? {}).some(k => k.startsWith('wait:') && Math.abs(+k.slice(5) - mixAt) <= 2 * 3600000 && now < +k.slice(5) + 6 * 3600000);
}

/** Round 112 (C1): the plan's first step that cannot happen without a mix and belongs to a later phase: the dough out of
 *  the fridge (dividing after a cold spell is at or after it), the preheat, or the bake (poaching and rolling just before
 *  it included). Folds and the fridge-in are not (owner's decision of 24 Dec 2026). From the plan's hands-on actions. */
export function mixClosesAt(actions: readonly { id: string; at: Date | number }[] | null | undefined): number | null {
  const at = (actions ?? []).filter(a => /^(?:cold-out(?:-2)?|preheat|poach|roll|bake)$/.test(a.id)).map(a => +a.at).filter(Number.isFinite);
  return at.length ? Math.min(...at) : null;
}

/** Round 112 (C2, C3): the one open question about a dough never recorded, for Home's card, the bar and the Recipe's
 *  status card. A poolish or biga never recorded is asked about first (the earlier fact); once it is answered, the mix. */
export function openMixQuestion(steps: readonly ClockStep[], now: number, o: { closesAt?: number | null; prefRecorded?: boolean; /** The folds' times. */ foldTimes?: readonly number[]; /** Round 136: the baker said the starter is not ready: the mix stays Now, unasked. */ waiting?: boolean }): { step: ClockStep; ask: 'mix' | 'poolish' | 'biga'; due: boolean; aside?: true } | null {
  const mix = missedMixStep(steps, now, undefined, [], o.closesAt ?? null);
  if (!mix) return null;
  // Round 118 (4): held on the mix from 15 minutes in (no later step is Now for a dough not mixed, round 110); ASKED only
  // once the mix's own time and 15 minutes have passed (Home asked "Did you mix the dough?" during the 30-minute rest).
  if (o.waiting || now - mix.at <= (mix.askAfterMs ?? 0)) return { step: mix, ask: 'mix', due: false };
  const pref = o.prefRecorded ? undefined : steps.find(s => (s.asks === 'poolish' || s.asks === 'biga') && !s.done && s.at < mix.at);
  // Round 126 (owner, 28 Dec 2026, replacing 24 Dec: four of eight fresh bakers forgot one answer and Home hid the folds and
  // the shaping for hours): once a later fold or hands-on step has come, that step is named and the question goes beside it.
  const later = (at: number) => at > mix.at + 60000 && at <= now;
  const aside = steps.some(s => s.action && !s.mix && later(s.at)) || (o.foldTimes ?? []).some(later);
  return { ...(pref ? { step: pref, ask: pref.asks as 'poolish' | 'biga' } : { step: mix, ask: 'mix' as const }), due: true, ...(aside ? { aside: true as const } : {}) };
}

/** Round 142 (Dev, Greg: "I'm starting now" at 7:50am read "Started 8:25am"): a start with flour and water is recorded as the
 *  moment the starter goes in, the rest later. The start sits on the quarter hour already begun, as the plan shows its times
 *  (round 113), so the rest reads as long as it is: 7:45, starter and salt 8:15. No rest: the tap itself. */
export const startWithRest = (at: number, restMs: number): number => restMs > 0 ? Math.floor(at / 900000) * 900000 + restMs : at;

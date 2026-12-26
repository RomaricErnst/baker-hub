// Round 102 (owner, 23 Dec 2026: "always arrive at the right step"): one explicit arrival for every way into the guide.
//
// Which step the guide opens used to be inferred by about six order-dependent effects from indirect hints (the card
// last read, the pinned open step, a home row's timestamped request, an entry counter, a 30-minute "seen" stamp). An
// arrival says it outright: the section and the step (the one the control named, or the due step when the control
// only says "resume"). It is consumed once, by the guide of that section; an arrival always wins over the card last
// read. With no arrival the step on screen never changes under the baker (round 26, B1.1).
//
// Ways in, and who issues them:
//   the page:  'home' (the brown card, a row, My bakes, after the logo), 'resume' (a tab reopened long after its last
//              save), 'section' (the Recipe's button, the bar's sheet, Back to Preparation, Baking & serving →),
//              'step' (a step the baker picked: a row of "All steps" in the other section, "Start now");
//   the guide: 'reload' (the page loaded inside the bake) and 'return' (the app came back to the foreground).
// The first four are explicit: the step named, else the due step, whatever card was open. The last two are returns:
// the card on screen is kept only when it is not ticked and not behind a step that is due; else the due step opens.

export type ArrivalSection = 'preparation' | 'cooking';
export type ArrivalWay = 'home' | 'resume' | 'section' | 'step' | 'reload' | 'return';

export interface GuideArrival {
  /** Its own number: an arrival is consumed once. */
  n: number;
  way: ArrivalWay;
  /** The section it opens. A guide showing another section ignores it (a return belongs to the section on screen). */
  section: ArrivalSection;
  /** The step the control named, by its planned time (a home card or row: `homeTarget`'s `at`). */
  at?: number;
  /** The title the control showed, to tell apart two steps planned at the same minute. */
  label?: string;
  /** The step the control named, by its number (a row of the guide's own "All steps"). */
  step?: number;
  /** The control named Start Dough ("Start now"). */
  mix?: boolean;
  /** Round 110: the control named the preferment's own step ("Start now" on a late poolish or biga). */
  pref?: boolean;
  /** Round 113: the control named the bread's Cool step (Home while it cools): a step with no time of its own. */
  cool?: boolean;
  /** A reload or a return: how long the baker was away from this bake. */
  awayMs?: number;
}

/** A look away shorter than this keeps the step on screen (round 48: another app for a timer). */
export const SHORT_AWAY_MS = 30 * 60000;

/** The guide's state when an arrival is consumed. Pages are the direct guide's page keys; 0 is "none". */
export interface ArrivalState {
  /** The section on screen. */
  section: ArrivalSection;
  /** The page open in this section. */
  open: number;
  /** That page is ticked (every action on it done). */
  openDone: boolean;
  /** That page comes before the due page in the day's order. */
  openBehind: boolean;
  /** The due page when it is a page of this section. */
  due: number;
  /** The due step is a step of the other section (its number), and it is due now. */
  dueElsewhere: number;
  /** The due page's time has come (not a step still ahead during a wait). */
  dueNow: boolean;
  /** The page of this section the arrival names (its `at`, `step` or `mix`, resolved by the guide). */
  named: number;
  /** The step the arrival names when it lives in the other section. */
  namedElsewhere: number;
  /** The page last read in this section, and the section's first page. */
  remembered: number;
  first: number;
}

export type ArrivalOutcome =
  /** Not for this section: dropped, nothing moves. */
  | { kind: 'ignore' }
  /** The page on screen stays as it is (no scroll). */
  | { kind: 'keep'; page: number }
  /** This page opens. `named`: the control named it; `due`: it is the due page. */
  | { kind: 'open'; page: number; why: 'named' | 'due' | 'fallback' }
  /** The step lives in the other section: that section opens on it. */
  | { kind: 'section'; step: number };

const isReturn = (way: ArrivalWay) => way === 'reload' || way === 'return';

/**
 * The one decision: entry × state → step.
 *  1. An arrival for another section is ignored (a return has no section of its own).
 *  2. A named step opens: its page here, or its section.
 *  3. A reload or a return within SHORT_AWAY_MS keeps the page on screen unless it is ticked or behind a step due now.
 *  4. Otherwise the due page opens; when the step due now lives in the other section, a return goes there only from a
 *     page that is ticked or behind it (a page read ahead in Baking & serving stays).
 *  5. With nothing due in this section: the page on screen, else the page last read, else the first.
 */
export function resolveArrival(a: GuideArrival, s: ArrivalState): ArrivalOutcome {
  const back = isReturn(a.way);
  if (!back && a.section !== s.section) return { kind: 'ignore' };
  if (!back) {
    if (s.named) return { kind: 'open', page: s.named, why: 'named' };
    if (s.namedElsewhere) return { kind: 'section', step: s.namedElsewhere };
  }
  const stale = s.openDone || (s.openBehind && s.dueNow);
  const short = (a.awayMs ?? Infinity) < SHORT_AWAY_MS;
  if (back && s.open && short && !stale) return { kind: 'keep', page: s.open };
  if (s.due) return s.due === s.open ? { kind: 'keep', page: s.open } : { kind: 'open', page: s.due, why: 'due' };
  if (back && s.dueElsewhere && stale) return { kind: 'section', step: s.dueElsewhere };
  if (s.open) return { kind: 'keep', page: s.open };
  const fallback = s.remembered || s.first;
  return fallback ? { kind: 'open', page: fallback, why: 'fallback' } : { kind: 'keep', page: 0 };
}

/** The step a control named: the one whose title (its own or its page's) is the control's label, the nearest in time when
 *  several carry it (two feeds); without a label, or when no step carries it (a plan re-timed since), the step planned
 *  nearest `at`, the first of two at the same minute. */
export function nearestStep(steps: readonly { step: number; at: number; title?: string; page?: string }[], at: number, label?: string): number {
  const titled = label ? steps.filter(s => s.title === label || s.page === label) : [];
  let best = 0, bestD = Infinity;
  for (const s of titled.length ? titled : steps) {
    const d = Math.abs(s.at - at);
    if (!best || d < bestD) { best = s.step; bestD = d; }
  }
  return best;
}

// Round 78 (owner, 19 Dec 2026): Preparation as a direct guide. One step fills the page; Previous and Next move one step
// in the displayed order and never record anything; "All steps" opens the overview as a sheet. Pure rules, shared by the
// guide (BakeGuide) and its tests.

export type DirectStatus = 'preview' | 'now' | 'ahead' | 'done' | null;

/** One step of Preparation as the guide shows it: its time, whether it is something to do (a wait is not), done-ness. */
export interface DirectStep { step: number; at: number; title: string; action: boolean; done: boolean }
/** A timed line inside a step (a fold of the rise, the starter or yeast and salt after an autolyse). */
export interface DirectLine { at: number; title: string; done: boolean; exact?: boolean; fold?: boolean }
export interface DirectTimed { at: number; title: string; exact: boolean }

/** The step before and after `read` in the displayed order (0 when there is none). Never the clock's step. */
export function directNeighbours(order: readonly number[], read: number): { prev: number; next: number } {
  const i = order.indexOf(read);
  if (i < 0) return { prev: 0, next: 0 };
  return { prev: i > 0 ? order[i - 1] : 0, next: order[i + 1] ?? 0 };
}

/** The status word of the step being read: "Preview" before the bake has started, "Done" when ticked, "Now" when it is
 *  the due step and due, "Ahead" when it comes after the due step, else no word. */
export function directStatus(o: { step: number; order: readonly number[]; done: boolean; preview: boolean; due: number; dueNow: boolean }): DirectStatus {
  if (o.done) return 'done';
  if (o.preview) return 'preview';
  if (!o.due) return null;
  if (o.step === o.due) return o.dueNow ? 'now' : null;
  return o.order.indexOf(o.step) > o.order.indexOf(o.due) ? 'ahead' : null;
}

/** The wait step that lists a fold: the last non-action step planned at or before it (the rise). */
export function foldHost(steps: readonly { step: number; at: number; action?: boolean }[], at: number): number {
  const sorted = [...steps].sort((a, b) => a.at - b.at || a.step - b.step);
  return [...sorted].reverse().find(st => st.at <= at && !st.action)?.step ?? 0;
}

/** The green line: the next OUTSTANDING timed action counted from the step being read. First a timed line of that step
 *  not done and not past (`still`), which may be on this same step; once everything in it is done or past, the next
 *  steps' first timed action not done (an action step, or a wait's first fold not done), in the displayed order.
 *  `after` (owner, review-2 p. 3; a bake under way): a line whose time has come is the action at hand, not what is next,
 *  so only lines after it count ("Ensuite · 22h30 · Diviser et façonner" while the 21:45 fold is due). */
export function nextOutstanding(o: {
  read: number; order: readonly number[]; steps: ReadonlyMap<number, DirectStep>;
  lines: (step: number) => readonly DirectLine[]; still: (line: DirectLine) => boolean; after?: number;
}): DirectTimed | null {
  const own = o.lines(o.read).filter(line => !line.done && o.still(line) && (o.after === undefined || line.at > o.after)).sort((a, b) => a.at - b.at)[0];
  if (own) return { at: own.at, title: own.title, exact: !!own.exact };
  for (const n of o.order.slice(o.order.indexOf(o.read) + 1)) {
    const st = o.steps.get(n);
    if (!st) continue;
    if (st.action) { if (!st.done && st.at) return { at: st.at, title: st.title, exact: false }; continue; }
    const fold = o.lines(n).filter(line => !line.done).sort((a, b) => a.at - b.at)[0];
    if (fold) return { at: fold.at, title: fold.title, exact: !!fold.exact };
  }
  return null;
}

/** A fold is still to do until the next fold or hands-on step after it, or `lateMs` after its time (the bar's rule). */
export function foldStillDue(at: number, now: number, laterFolds: readonly number[], laterActions: readonly number[], lateMs: number): boolean {
  const next = Math.min(Infinity, ...laterFolds.filter(t => t > at), ...laterActions.filter(t => t > at));
  return now < Math.min(next, at + lateMs);
}

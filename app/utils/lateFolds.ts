import type { ScheduleResult } from '../utils';

const QUARTER = 900000;
/** Round 124 (p2, two runs): fold 1 ticked at 8:56pm, "fold 2 at 9:00pm, in 5 min". The folds after a late one keep the
 *  plan's spacing from it, on the quarter hour, so the dough has its rest between them. The rise ends when planned: a fold
 *  with no quarter hour left before the next step is not asked for. Recorded folds, one-mix doughs only; nothing earlier
 *  than planned, and the plan itself is unchanged. */
export function withLateFolds(schedule: ScheduleResult, done: ReadonlySet<string>, ticks: Readonly<Record<string, number>>, lateMs: number): ScheduleResult {
  const actions = schedule.availabilityActions ?? [];
  const folds = actions.filter(a => a.id.startsWith('fold-')).sort((a, b) => +a.at - +b.at);
  if (folds.length < 2 || !done.size || folds.some(f => !/^fold-\d+$/.test(f.id))) return schedule;
  const end = Math.min(Infinity, ...actions.filter(a => !a.id.startsWith('fold-') && +a.at > +folds[folds.length - 1].at).map(a => +a.at));
  const moved = new Map<string, number | null>();
  // The time the next fold is spaced from, once one was late: until then the plan's own times stand, to the minute.
  let before: number | null = null;
  for (let i = 0; i < folds.length; i++) {
    const fold = folds[i], planned = +fold.at, gap = i ? planned - +folds[i - 1].at : 0;
    if (done.has(fold.id)) {
      const tick = ticks[`fold:${fold.id}`];
      before = tick !== undefined && tick - planned > lateMs ? tick : before !== null && before > planned ? before : null;
      continue;
    }
    // A fold skipped behind a later tick stays where it was.
    if (before === null || folds.slice(i + 1).some(f => done.has(f.id))) continue;
    const at = Math.max(planned, Math.round((before + gap) / QUARTER) * QUARTER);
    if (at === planned) { before = null; continue; }
    moved.set(fold.id, at <= end - QUARTER ? at : null);
    before = at;
  }
  if (!moved.size) return schedule;
  return { ...schedule, availabilityActions: actions.filter(a => moved.get(a.id) !== null).map(a => moved.has(a.id) ? { ...a, at: new Date(moved.get(a.id)!) } : a) };
}

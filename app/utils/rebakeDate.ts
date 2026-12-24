// Round 110 (3.2, Priya: "Bake again next week (Sun 17 Jan)" was today, two hours away; a week later the sheet offered
// "Sat 16 Jan", two days past): one date for the button's label and for the bake it opens. The same weekday and hour,
// a week on, and a further week while last time's plan could no longer start (its first step would already be behind).

const WEEK = 7 * 86400000;

/** How long before the bake last time's plan began: the preferment's start, else the mix. 0 when the session has no times. */
export function rebakeLeadMs(session: { startTime?: unknown; eatTime?: unknown; prefOffsetH?: unknown; prefermentType?: unknown } | null | undefined): number {
  const num = (v: unknown) => { const n = v == null ? NaN : +new Date(v as number); return Number.isFinite(n) ? n : null; };
  const start = num(session?.startTime), eat = num(session?.eatTime);
  if (start == null || eat == null || eat <= start) return 0;
  const pref = session?.prefermentType === 'poolish' || session?.prefermentType === 'biga' ? Number(session?.prefOffsetH) : 0;
  return eat - start + (Number.isFinite(pref) && pref > 0 ? pref * 3600000 : 0);
}

/** The bake time "Bake again" proposes. By calendar days, so the hour holds across a clock change. */
export function nextRebakeAt(eatTime: number, now: number, leadMs = 0): Date {
  const next = new Date(eatTime);
  next.setDate(next.getDate() + 7);
  // At most two years of weeks: a bake from long ago lands on the next such weekday the plan can still start for.
  for (let i = 0; i < 104 && next.getTime() - Math.max(0, Math.min(leadMs, WEEK)) <= now; i++) next.setDate(next.getDate() + 7);
  return next;
}

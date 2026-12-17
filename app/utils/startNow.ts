/** Round 72 (1): "Find a bake time starting now". The step starts now (a preferment now, its mix anywhere in its own
 *  window; a direct dough mixed now). The answer is the earliest day on which the requested bake hour plans (same clock
 *  time, the night rule kept: no more undeclared hands-on steps 22:00–07:00 than the plan on screen, and no more wake-ups,
 *  steps 23:00–06:00, the heavier ones in `nightScore`); only when no day
 *  within the horizon plans at that hour, the earliest bake on the quarter hour that plans (07:00–23:00) within two days. */
export type StartNowPlanCheck = (mix: Date, bake: Date) => { valid: boolean; actions: { id: string; at: Date }[] } | null;

export function findBakeStartingNow({ at, requestedBake, doughMs, prefWindow, check, nights, allowedNights, horizonDays = 4, budgetMs = 2000 }: {
  at: number; requestedBake: number; doughMs: number; prefWindow: { min: number; max: number } | null;
  check: StartNowPlanCheck; nights: (actions: { id: string; at: Date }[]) => { steps: number; wakeUps: number }; allowedNights: { steps: number; wakeUps: number };
  horizonDays?: number; budgetMs?: number;
}): { mix: number; bake: number; sameHour: boolean } | null {
  const q = (ms: number) => Math.ceil(ms / 900000) * 900000, H = 3600000;
  const until = (typeof performance !== 'undefined' ? performance.now() : Date.now()) + budgetMs;
  const late = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) > until;
  const mixesFor = (bake: number) => {
    if (!prefWindow) return [at];
    const out: number[] = []; for (let h = prefWindow.min; h <= prefWindow.max + 1e-9; h += 0.25) out.push(q(at + h * H));
    return out.filter(m => m < bake).sort((a, b) => Math.abs(bake - a - doughMs) - Math.abs(bake - b - doughMs));
  };
  const plans = (bake: number) => {
    const hour = new Date(bake).getHours(); if (hour >= 23 || hour < 7) return null;
    for (const mix of mixesFor(bake)) {
      if (late()) return null;
      const r = check(new Date(mix), new Date(bake));
      const n = r?.valid ? nights([...r.actions, ...(prefWindow ? [{ id: 'preferment', at: new Date(at) }] : [])]) : null;
      if (n && n.steps <= allowedNights.steps && n.wakeUps <= allowedNights.wakeUps) return mix;
    }
    return null;
  };
  const clock = new Date(requestedBake);
  for (let day = 0; day <= horizonDays && !late(); day++) {
    const d = new Date(at); d.setDate(d.getDate() + day); d.setHours(clock.getHours(), clock.getMinutes(), 0, 0);
    if (+d <= at) continue;
    const mix = plans(+d); if (mix !== null) return { mix, bake: +d, sameHour: true };
  }
  const first = q((prefWindow ? q(at + prefWindow.min * H) : at) + Math.min(doughMs, 6 * H));
  for (let bake = first; bake <= first + 48 * H && !late(); bake += 900000) { const mix = plans(bake); if (mix !== null) return { mix, bake, sameHour: false }; }
  return null;
}

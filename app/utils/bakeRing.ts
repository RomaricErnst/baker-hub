import type { SessionData } from '../lib/session';

/** One stretch of the dough's time on the ring, from the mix (0) to the bake (1). */
export interface RingPhase { cold: boolean; from: number; to: number }

/** The ring's stretches from the plan's own moments (the mix, into and out of the fridge, the bake); [] when the bake was
 *  saved without them: the ring is then not drawn rather than guessed. */
export function ringPhases(session: Pick<SessionData, 'computedRecipe'> | null | undefined): RingPhase[] {
  const acts = (session?.computedRecipe as { handsOn?: { id?: unknown; at?: unknown }[] } | null | undefined)?.handsOn;
  if (!Array.isArray(acts)) return [];
  const rows = acts.filter((a): a is { id: string; at: number } => typeof a?.id === 'string' && typeof a.at === 'number' && Number.isFinite(a.at)).sort((a, b) => a.at - b.at);
  const mix = rows.find(a => a.id === 'mix')?.at, bake = rows.find(a => a.id === 'bake')?.at;
  if (mix === undefined || bake === undefined || !(bake > mix)) return [];
  const out: RingPhase[] = [];
  let at = mix, cold = false;
  const push = (to: number) => { if (to > at) out.push({ cold, from: (at - mix) / (bake - mix), to: (to - mix) / (bake - mix) }); at = to; };
  for (const a of rows) {
    if (a.at < mix || a.at > bake) continue;
    if (/^cold-in/.test(a.id)) { push(a.at); cold = true; } else if (/^cold-out/.test(a.id)) { push(a.at); cold = false; }
  }
  push(bake);
  return out;
}
export const ringHours = (session: Pick<SessionData, 'computedRecipe'> | null | undefined): number | null => {
  const acts = (session?.computedRecipe as { handsOn?: { id?: unknown; at?: number }[] } | null | undefined)?.handsOn;
  const at = (id: string) => acts?.find(a => a.id === id)?.at;
  const mix = at('mix'), bake = at('bake');
  return mix !== undefined && bake !== undefined && bake > mix ? (bake - mix) / 3600000 : null;
};

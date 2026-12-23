// Round 99 (owner, 23 Dec 2026: "Apply never does nothing"). An editor's Apply is enabled exactly when its handler would
// apply, and both ask one question: the same check. A tap that finds the draft no longer fits (the clock moved past it,
// the plan was re-derived) never returns in silence: the handler is told why, so the editor keeps the draft open and
// says the reason where it already says what is wrong with a draft.

/** What an editor's check answers for the draft on screen. `reason` is the sentence the editor already shows for it. */
export type ApplyCheck<T = unknown> = {valid: boolean; reason?: string | null; value?: T};

/** Apply is enabled: there is a draft, its check passes, and no tap has been refused for this very draft. */
export function applyEnabled(dirty: boolean, check: ApplyCheck | null | undefined, refused = false): boolean {
  return dirty && !!check?.valid && !refused;
}

/** A refusal that would have been a silent return before round 99: said in development so tests catch it. */
export function warnRefusedApply(editor: string, reason: string | null | undefined): void {
  if (process.env.NODE_ENV !== 'production') console.warn(`[apply] ${editor}: not applied${reason ? ` (${reason})` : ''}`);
}

/**
 * Apply's handler: re-asks the same check at the tap (state may have moved since the render) and either applies or
 * refuses with the reason. Returns whether it applied, so the editor closes only then.
 */
export function runApply<T>(editor: string, dirty: boolean, check: () => ApplyCheck<T>, apply: (checked: ApplyCheck<T>) => void,
  refuse: (reason: string | null) => void): boolean {
  if (!dirty) { warnRefusedApply(editor, 'no change'); refuse(null); return false; }
  const checked = check();
  if (!checked.valid) { warnRefusedApply(editor, checked.reason); refuse(checked.reason ?? null); return false; }
  apply(checked);
  return true;
}

/** Preparation's bake-time editor after a recorded mix (round 26, B1.4): its one check, used by its button, its
 *  handler and the page's `moveBakeAfterMix`. Sentences are the editors' existing ones. */
export function remainingBakeCheck(value: string | number | Date | null | undefined, mixAt: number, now: number, fr: boolean): ApplyCheck<Date> {
  const bake = value instanceof Date ? value : typeof value === 'number' ? new Date(value) : value ? new Date(value) : null;
  if (!bake || !Number.isFinite(+bake)) return {valid: false, reason: fr ? 'Indiquez une date et une heure complètes.' : 'Enter a complete date and time.'};
  if (+bake <= mixAt) return {valid: false, reason: fr ? 'L’heure de départ doit être avant la cuisson.' : 'Start time must be before bake time.'};
  if (+bake <= now) return {valid: false, reason: fr ? 'Cet horaire est déjà passé' : 'That bake time has already passed'};
  return {valid: true, value: bake};
}

/** Round 99: the one sentence for a draft that fitted when it was shown and no longer fits at the tap, where the
 *  editor has no more precise sentence for it. */
export const STALE_DRAFT_REASON = {en: 'That time no longer fits. Choose another.', fr: 'Cet horaire ne convient plus. Choisissez-en un autre.'} as const;

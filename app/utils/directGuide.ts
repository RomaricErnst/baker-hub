import { barStepTitle } from './barStepTitle';

// Round 78 (owner, 19 Dec 2026): Preparation as a direct guide. One step fills the page; Previous and Next move one step
// in the displayed order and never record anything; "All steps" opens the overview as a sheet. Pure rules, shared by the
// guide (BakeGuide) and its tests.

export type DirectStatus = 'preview' | 'now' | 'ahead' | 'done' | null;

/** One step of Preparation as the guide shows it: its time, whether it is something to do (a wait is not), done-ness. */
export interface DirectStep { step: number; at: number; title: string; action: boolean; done: boolean; exact?: boolean }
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
    if (st.action) {
      if (!st.done && st.at) return { at: st.at, title: st.title, exact: !!st.exact };
      // Round 82: a page of several actions whose first is done names its next action not done (the fridge after shaping).
      const later = o.lines(n).filter(line => !line.done).sort((a, b) => a.at - b.at)[0];
      if (later) return { at: later.at, title: later.title, exact: !!later.exact };
      continue;
    }
    const fold = o.lines(n).filter(line => !line.done).sort((a, b) => a.at - b.at)[0];
    if (fold) return { at: fold.at, title: fold.title, exact: !!fold.exact };
  }
  return null;
}

/** A fold is still to do until the next fold or hands-on step after it, or `lateMs` after its time (the bar's rule). Round
 *  113: not in the last quarter hour before that step (folding right before dividing tightens the dough: Home asked for
 *  "Fold 2" one minute before the shaping), its own first quarter hour aside. */
const FOLD_CLOSES_MS = 15 * 60000;
export function foldStillDue(at: number, now: number, laterFolds: readonly number[], laterActions: readonly number[], lateMs: number): boolean {
  const action = Math.min(Infinity, ...laterActions.filter(t => t > at));
  const closes = Math.min(action, Math.max(at + FOLD_CLOSES_MS, action - FOLD_CLOSES_MS));
  return now < Math.min(closes, ...laterFolds.filter(t => t > at), at + lateMs);
}

// ── Round 82 (owner, 19 Dec 2026): one page per kitchen visit ─────────────────────────────────────────────────────────
// "Group instructions when convenient, but preserve every independently timed action and reminder." A page is one
// kitchen visit: hands-on actions done in one go. Two consecutive actions share a page only when the second starts when
// the first ends (gap 0 on the plan's quarter grid; the batches' exact minutes); never across a wait or a fold. A pure
// wait (a rise with no action) is no page: its content shows on the page of the action that ends it (or, when that
// action is in the other section, the page of the action that starts it); a rise with folds gives each fold its own page
// (the first fold page carries the rise's instructions) and its readiness sign moves to the page of the action that
// ends the rise. A page is a presentation of existing steps: step ids, ticks and reminders are unchanged.

/** One step of a section, as the page model reads it. `end`: when its hands-on part ends (a fridge move or a take-out
 *  ends where it starts). `folds`: the timed folds a rise lists. */
export interface PageItem { step: number; at: number; end: number; phase: string; wait: boolean; folds?: { id: string; at: number }[];
  /** The step is shown at the plan's own minute (a mixer batch): compared exactly with another such step. */
  exact?: boolean }
export interface GuidePage {
  /** The page's own number: its first action's step, a fold page's `FOLD_PAGE_BASE + index`, a kept wait's step. */
  key: number; phase: string;
  /** The actions on the page, in order (each keeps its own time, tick and reminder). */
  actions: number[];
  /** Waits whose content shows on this page (the rise before a fridge move, the proof after the shaping). */
  waits: number[];
  /** Waits whose readiness sign moved here (a rise whose instructions went to its fold pages). */
  ready: number[];
  /** A fold page: the fold, its rise, and whether the rise's instructions show here (the first fold). */
  fold?: { id: string; host: number; first: boolean };
}
export const FOLD_PAGE_BASE = 1000;
const quarter = (ms: number) => Math.round(ms / 900000) * 900000;

/** The pages of the day, in order, for the items of both sections (preparation first, then the oven's). Times compare
 *  on the grid the plan shows: the quarter hour, or the plan's own minutes between two steps shown so (`exact`, a mixer
 *  batch's mix), or everywhere when `exact` is passed. */
export function buildPages(items: readonly PageItem[], exact = false): GuidePage[] {
  const pages: GuidePage[] = [];
  let foldIndex = 0;
  for (const phase of [...new Set(items.map(i => i.phase))]) {
    const list = items.filter(i => i.phase === phase);
    const own: GuidePage[] = [];
    /** The page the last action opened, while the next item may still join it (no wait or fold since). */
    let open: GuidePage | null = null; let openEnd = 0; let openExact = false;
    /** Waits seen since the last action page, to show on the next one. */
    let pending: number[] = [];
    let pendingReady: number[] = [];
    for (const item of list) {
      if (item.wait) {
        open = null;
        if (item.folds?.length) {
          item.folds.forEach((f, i) => { own.push({ key: FOLD_PAGE_BASE + foldIndex++, phase, actions: [], waits: [], ready: [], fold: { id: f.id, host: item.step, first: i === 0 } }); });
          pendingReady.push(item.step);
        } else pending.push(item.step);
        continue;
      }
      const minutes = exact || (openExact && !!item.exact);
      if (open && item.at > 0 && openEnd > 0 && (minutes ? item.at === openEnd : quarter(item.at) === quarter(openEnd))) { open.actions.push(item.step); openEnd = Math.max(openEnd, item.end); openExact = !!item.exact; continue; }
      open = { key: item.step, phase, actions: [item.step], waits: pending, ready: pendingReady };
      pending = []; pendingReady = [];
      openEnd = item.at > 0 ? item.end : 0; openExact = !!item.exact;
      own.push(open);
    }
    // Waits with no action after them in this section: on the last action page before them, else their own page.
    if (pending.length || pendingReady.length) {
      const last = [...own].reverse().find(p => p.actions.length > 0);
      if (last) { last.waits.push(...pending); }
      else for (const w of pending) own.push({ key: w, phase, actions: [], waits: [w], ready: [] });
      // A rise with folds and nothing after it keeps its readiness sign on its first fold page.
    }
    pages.push(...own);
  }
  return pages;
}

/** Every step and fold page number → the page that shows it. */
export function pageIndex(pages: readonly GuidePage[]): Map<number, number> {
  const index = new Map<number, number>();
  for (const p of pages) {
    index.set(p.key, p.key);
    for (const n of [...p.actions, ...p.waits]) index.set(n, p.key);
  }
  // A rise with fold pages is shown on its first fold page.
  for (const p of pages) if (p.fold?.first && !index.has(p.fold.host)) index.set(p.fold.host, p.key);
  return index;
}

/** The steps a page shows, in the guide's order (its cards are on screen together). */
export function pageSteps(p: GuidePage): number[] {
  return p.fold ? [p.fold.host] : [...p.actions, ...p.waits].sort((a, b) => a - b);
}

/** A page of several actions is named by them: "Shape the balls and refrigerate" / « Façonner et mettre au frigo » when
 *  it ends in the fridge, else "Start Dough, then shape" / « Pétrir, puis façonner ». One action: its own title. */
export function pageTitle(titles: readonly string[], fr: boolean, short: (t: string) => string): string {
  if (titles.length <= 1) return titles[0] ?? '';
  const last = titles[titles.length - 1];
  const lower = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
  // The same object said once: "Poach the bagels" + "Bake the bagels" → "Poach, then bake the bagels".
  const words = (t: string) => short(t).split(' ');
  const lastWords = words(last);
  const common = (t: string) => { const w = words(t); let k = 0; while (k < w.length - 1 && k < lastWords.length - 1 && w[w.length - 1 - k] === lastWords[lastWords.length - 1 - k]) k++; return k >= 2 ? w.slice(0, w.length - k).join(' ') : short(t); };
  const head = titles.slice(0, -1).map(common).join(', ');
  if (isFridgeIn(last)) return fr ? `${head} et mettre au frigo` : `${head} and refrigerate`;
  return fr ? `${head}, puis ${lower(short(last))}` : `${head}, then ${lower(short(last))}`;
}

/** A step that puts the dough (or the starter) into the fridge. */
export function isFridgeIn(title: string): boolean {
  return /into the fridge$|^Refrigerate|^Put .* in fridge|au réfrigérateur$|^Apprêt froid$|^Réfrigérer|^Mettre .* au frigo$|^Chill the poolish$/.test(title);
}
const isShaping = (title: string) => /^(?:Divide|Shape|Take the dough out and shape|Spread|Roll)|^(?:Diviser|Division|Façonner|Sortir la pâte et façonner|Étaler|Abaisser)/.test(title);
const isMix = (title: string) => /^Start Dough$|^Autolyse|^Mix flour|^Pétrir|^Autolyse puis|^Mélangez farine/.test(title);
const isFeed = (title: string) => /^Feed|feed$|^Rafraîchir|^Last feed|^Final feed|^Dernier rafraîchi/.test(title);
const isStarterOut = (title: string) => /^Take (?:the )?starter out|^Remove starter|^Sortir le levain/.test(title);

/** Round 82: the named completion control of an action on a page of several ("Balls in the fridge" / « Pâtons au
 *  frigo »), and what it reads once done ("In the fridge at 10:45pm · Undo" / « Au frigo à 22h45 · Annuler »). */
export function actionDoneLabel(title: string, fr: boolean, clock: string): { todo: string; done: string } {
  const undo = fr ? 'Annuler' : 'Undo';
  if (isFridgeIn(title)) {
    const balls = /Shaped dough into the fridge|pâtons au réfrigérateur/i.test(title);
    const loaf = /^Refrigerate the shaped|^Apprêt froid/.test(title);
    const starter = /starter|levain/i.test(title);
    const todo = starter ? (fr ? 'Levain au frigo' : 'Starter in the fridge') : balls ? (fr ? 'Pâtons au frigo' : 'Balls in the fridge')
      : loaf ? (fr ? 'Pâton au frigo' : 'Loaf in the fridge') : (fr ? 'Pâte au frigo' : 'Dough in the fridge');
    return { todo, done: fr ? `Au frigo à ${clock} · ${undo}` : `In fridge at ${clock} · ${undo}` };
  }
  if (isShaping(title)) return { todo: fr ? 'Façonnage fait' : 'Shaping done', done: fr ? `Façonnage fait à ${clock} · ${undo}` : `Shaped at ${clock} · ${undo}` };
  if (isMix(title)) return { todo: fr ? 'Pâte pétrie' : 'Dough mixed', done: fr ? `Pétrie à ${clock} · ${undo}` : `Mixed at ${clock} · ${undo}` };
  if (isStarterOut(title)) return { todo: fr ? 'Levain sorti' : 'Starter out', done: fr ? `Sorti à ${clock} · ${undo}` : `Out at ${clock} · ${undo}` };
  if (isFeed(title)) return { todo: fr ? 'Levain rafraîchi' : 'Starter fed', done: fr ? `Rafraîchi à ${clock} · ${undo}` : `Fed at ${clock} · ${undo}` };
  const what = barStepTitle(title);
  return { todo: fr ? `Fait\u00a0: ${what}` : `Done: ${what}`, done: fr ? `${what} · fait à ${clock} · ${undo}` : `${what} · done at ${clock} · ${undo}` };
}

/** Round 82: a fold page's own control ("Fold done" / « Rabat fait »), and once done "Folded at 9:15pm · Undo". */
export function foldDoneLabel(fr: boolean, clock: string): { todo: string; done: string } {
  return { todo: fr ? 'Rabat fait' : 'Fold done', done: fr ? `Rabat fait à ${clock} · Annuler` : `Folded at ${clock} · Undo` };
}

/** Round 82: the readiness sign moved to the page of the action that ends the rise: "Before shaping:" / « Avant de
 *  façonner : », "Before the fridge:" / « Avant le frigo : », else "Before the next step:". */
export function readyBeforeLead(actionTitle: string, fr: boolean): string {
  const c = fr ? '\u00a0: ' : ': ';
  if (isFridgeIn(actionTitle)) return (fr ? 'Avant le frigo' : 'Before the fridge') + c;
  if (isShaping(actionTitle)) return (fr ? 'Avant de façonner' : 'Before shaping') + c;
  return (fr ? 'Avant l’étape suivante' : 'Before the next step') + c;
}

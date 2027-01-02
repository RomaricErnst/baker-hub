// Bake journal kept in this browser only — no account needed.
//
// One entry per bake: the id is created on the first recipe generation and
// reused for every regeneration of that bake, so editing and regenerating
// updates the entry instead of adding a new one. Starting a new bake forgets
// the current id; earlier entries stay.
//
// Entries (summary, session snapshot, rating, note, photo ids) live in
// localStorage. Photo bytes live in IndexedDB (journalPhotos.ts) — localStorage
// is far too small for images. Every storage call is wrapped: a private window
// or a full quota must never block planning a bake.
import { mergeNotes } from '../utils/bakeNotes';
import { sharedStarterFeedFor, savedStarterUse, withStarterTakeOut, type StarterUse } from '../utils/sharedStarter';
import { formatPlanClock, roundToQuarter } from '../utils/units';
import type { SessionData } from './session';
import { afterLastTick, rowStep, clockMark, missedKeyStep, mixClosesAt, openMixQuestion, starterWaiting, startedUntil, openHandStep, openHandLine, isShapingTitle, type ClockStep } from '../utils/guideProgress';
import { finishMinutesPerPizza } from '../utils/partyPacing';
import { onTimeMs } from '../utils/remainingPlan';
import { translateGuideTitle } from '../utils/guideTitles';
import { getStarterFridgeWarmupH } from '../utils/starterPeak';
import { foldActionLabel } from '../utils/scheduleAvailability';
import { starterActionLabel } from '../utils/starterBuild';
import { foldStillDue } from '../utils/directGuide';
import { breadCooling, breadOutAt, breadTimes, type SliceKind } from '../utils/servingTime';
import { breadOvenLoads, leanBreadMinutes, nextLoadMinutes } from '../utils/leanBreadBake';
import { breadCoolTitle } from '../utils/breadNames';
import { startedOnly } from '../utils/bakeExecution';

export const JOURNAL_KEY = 'bh_journal_v1';
export const JOURNAL_CURRENT_KEY = 'bh_journal_current_v1';
export const JOURNAL_LIMIT = 50;
export const JOURNAL_PHOTO_LIMIT = 3;
export const JOURNAL_NOTE_LIMIT = 2000;

export interface JournalEntry {
  v: 1;
  id: string;
  createdAt: number;
  updatedAt: number;
  bakeType: string | null;
  styleKey: string | null;
  bakeName: string;
  numItems: number;
  itemWeight: number;
  kitchenTemp: number | null;
  eatTime: number | null;
  /** Session snapshot (bh_session_v1 shape) used to resume or bake again. */
  session: SessionData;
  rating: 1 | 2 | 3 | 4 | 5 | null;
  /** Round 137 (owner): the baker chose not to rate this bake: never asked again; the bake stays in My bakes, still ratable. */
  ratingSkipped?: true;
  note: string;
  photoIds: string[];
  /** bake_events id once the baker saved this entry to their account. */
  accountEventId: string | null;
}

function storage(): Storage | null {
  try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; }
}

function newId(): string {
  try { if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID(); } catch {}
  return `j-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

const finite = (value: unknown): number | null => typeof value === 'number' && Number.isFinite(value) ? value : null;

function normalizeRating(value: unknown): JournalEntry['rating'] {
  const n = typeof value === 'string' ? Number(value) : value;
  return typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 5 ? n as JournalEntry['rating'] : null;
}

/** Rated, or the baker said not to ask. */
export const ratingClosed = (entry: Pick<JournalEntry, 'rating' | 'ratingSkipped'>) => entry.rating != null || !!entry.ratingSkipped;

/** Accepts the current shape and older ones ({id, session} rows, string ratings, missing fields). */
export function normalizeJournalEntry(raw: unknown): JournalEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const row = raw as Record<string, unknown>;
  const session = row.session as SessionData | undefined;
  if (typeof row.id !== 'string' || !row.id || !session || typeof session !== 'object' || session.version !== 1) return null;
  const savedAt = finite(session.savedAt) ?? 0;
  const createdAt = finite(row.createdAt) ?? savedAt;
  return {
    v: 1,
    id: row.id,
    createdAt,
    updatedAt: finite(row.updatedAt) ?? Math.max(createdAt, savedAt),
    bakeType: typeof row.bakeType === 'string' ? row.bakeType : session.bakeType ?? null,
    styleKey: typeof row.styleKey === 'string' ? row.styleKey : session.styleKey ?? null,
    bakeName: typeof row.bakeName === 'string' ? row.bakeName : session.bakeName ?? '',
    numItems: finite(row.numItems) ?? finite(session.numItems) ?? 0,
    itemWeight: finite(row.itemWeight) ?? finite(session.itemWeight) ?? 0,
    kitchenTemp: finite(row.kitchenTemp) ?? finite(session.kitchenTemp),
    eatTime: finite(row.eatTime) ?? finite(session.eatTime),
    session,
    rating: normalizeRating(row.rating),
    ...(row.ratingSkipped === true ? { ratingSkipped: true as const } : {}),
    // Round 101 (8): one note per bake; a bake saved with both older texts shows both (mergeNotes).
    note: mergeNotes(typeof session.resultNotes === 'string' ? session.resultNotes : '', typeof row.note === 'string' ? row.note : '', JOURNAL_NOTE_LIMIT),
    photoIds: Array.isArray(row.photoIds) ? row.photoIds.filter((id): id is string => typeof id === 'string' && !!id).slice(0, JOURNAL_PHOTO_LIMIT) : [],
    accountEventId: typeof row.accountEventId === 'string' && row.accountEventId ? row.accountEventId : null,
  };
}

/** Newest first. Never throws; an unreadable store reads as empty. */
export function listJournal(): JournalEntry[] {
  try {
    const raw = storage()?.getItem(JOURNAL_KEY);
    if (!raw) return [];
    const value = JSON.parse(raw);
    const rows = Array.isArray(value) ? value : Array.isArray(value?.entries) ? value.entries : [];
    const seen = new Set<string>();
    return rows.map(normalizeJournalEntry).filter((entry: JournalEntry | null): entry is JournalEntry => {
      if (!entry || seen.has(entry.id)) return false;
      seen.add(entry.id); return true;
    }).sort((a: JournalEntry, b: JournalEntry) => b.updatedAt - a.updatedAt);
  } catch { return []; }
}

export function getJournalEntry(id: string): JournalEntry | null {
  return listJournal().find(entry => entry.id === id) ?? null;
}

/** Writes the list, keeping the newest JOURNAL_LIMIT by creation. Returns the photo ids of dropped entries. */
function writeJournal(entries: JournalEntry[]): { ok: boolean; dropped: JournalEntry[] } {
  const byAge = [...entries].sort((a, b) => b.createdAt - a.createdAt);
  const kept = byAge.slice(0, JOURNAL_LIMIT);
  const dropped = byAge.slice(JOURNAL_LIMIT);
  try {
    const store = storage();
    if (!store) return { ok: false, dropped: [] };
    store.setItem(JOURNAL_KEY, JSON.stringify(kept.sort((a, b) => b.updatedAt - a.updatedAt)));
    return { ok: true, dropped };
  } catch { return { ok: false, dropped: [] }; }
}

export function currentJournalId(): string | null {
  try { return storage()?.getItem(JOURNAL_CURRENT_KEY) || null; } catch { return null; }
}
export function setCurrentJournalId(id: string | null): void {
  try {
    const store = storage();
    if (!store) return;
    if (id) store.setItem(JOURNAL_CURRENT_KEY, id); else store.removeItem(JOURNAL_CURRENT_KEY);
  } catch {}
}
/** A new bake starts: later generations create a new entry. Returns the id that was current. */
export function forgetCurrentJournalBake(): string | null {
  const id = currentJournalId();
  setCurrentJournalId(null);
  return id;
}

function summary(session: SessionData) {
  return {
    bakeType: session.bakeType ?? null,
    styleKey: session.styleKey ?? null,
    bakeName: session.bakeName ?? '',
    numItems: finite(session.numItems) ?? 0,
    itemWeight: finite(session.itemWeight) ?? 0,
    kitchenTemp: finite(session.kitchenTemp),
    eatTime: finite(session.eatTime),
  };
}

export interface RecordResult { entry: JournalEntry | null; dropped: JournalEntry[] }

/**
 * Adds or updates the entry for the current bake after a recipe was generated.
 * Notes, rating and photos already on the entry are kept.
 */
export function recordGeneratedBake(data: Omit<SessionData, 'version' | 'savedAt'> | SessionData, now = Date.now()): RecordResult {
  try {
    if (!data.bakeType) return { entry: null, dropped: [] };
    const session: SessionData = { ...data, version: 1, savedAt: now } as SessionData;
    const entries = listJournal();
    let id = currentJournalId();
    const existing = id ? entries.find(entry => entry.id === id) : undefined;
    if (!id || !existing) id = id ?? newId();
    const entry: JournalEntry = existing
      ? { ...existing, ...summary(session), session, updatedAt: now }
      : { v: 1, id, createdAt: now, updatedAt: now, ...summary(session), session, rating: null, note: '', photoIds: [], accountEventId: null };
    const result = writeJournal([entry, ...entries.filter(row => row.id !== id)]);
    if (!result.ok) return { entry: null, dropped: [] };
    setCurrentJournalId(id);
    return { entry, dropped: result.dropped };
  } catch { return { entry: null, dropped: [] }; }
}

/** Refreshes the snapshot of the current bake's existing entry (progress, ticks). Never creates one. */
export function refreshCurrentJournalSnapshot(data: Omit<SessionData, 'version' | 'savedAt'>, now = Date.now()): boolean {
  try {
    const id = currentJournalId();
    if (!id || !data.bakeType || !data.recipeGenerated) return false;
    const entries = listJournal();
    const existing = entries.find(entry => entry.id === id);
    if (!existing) return false;
    const session = { ...data, version: 1, savedAt: existing.session.savedAt } as SessionData;
    if (JSON.stringify(session) === JSON.stringify(existing.session)) return true;
    const next: JournalEntry = { ...existing, ...summary(session), session: { ...session, savedAt: now }, updatedAt: now };
    return writeJournal(entries.map(entry => entry.id === id ? next : entry)).ok;
  } catch { return false; }
}

export type JournalPatch = Partial<Pick<JournalEntry, 'rating' | 'ratingSkipped' | 'note' | 'photoIds' | 'accountEventId'>>;

/** Rating, note, photos — changes made after the bake. Does not change the list order. */
export function updateJournalEntry(id: string, patch: JournalPatch): JournalEntry | null {
  try {
    const entries = listJournal();
    const existing = entries.find(entry => entry.id === id);
    if (!existing) return null;
    // Round 101 (8): the note is the bake's one note, so the bake's own copy follows it.
    const next = normalizeJournalEntry({ ...existing, ...patch, ...(typeof patch.note === 'string' ? { session: { ...existing.session, resultNotes: patch.note } } : {}) });
    if (!next) return null;
    if (!writeJournal(entries.map(entry => entry.id === id ? next : entry)).ok) return null;
    // Round 113: Home follows at once (a rated bake kept "Rate your last bake" until a reload).
    try { if (typeof window !== 'undefined') window.dispatchEvent(new Event('bh-journal-changed')); } catch {}
    return next;
  } catch { return null; }
}

/** Removes the entry. Returns it (for photo cleanup) or null if nothing changed. */
export function deleteJournalEntry(id: string): JournalEntry | null {
  try {
    const entries = listJournal();
    const existing = entries.find(entry => entry.id === id);
    if (!existing) return null;
    if (!writeJournal(entries.filter(entry => entry.id !== id)).ok) return null;
    if (currentJournalId() === id) setCurrentJournalId(null);
    return existing;
  } catch { return null; }
}

/** Puts back an entry deleteJournalEntry returned (Undo, round 18 H3). */
export function restoreJournalEntry(entry: JournalEntry): boolean {
  try { return writeJournal([entry, ...listJournal().filter(row => row.id !== entry.id)]).ok; } catch { return false; }
}

/** When an unrated bake is over without a word from the baker: two hours past its time, or, for pizzas baked one after the
 *  other, half an hour after the last; an hour more while the count is not finished (round 156, Sam: 4 of 10 baked at 8:05pm,
 *  the last one out at 8:15pm, and the app opened on "How did it turn out?"). */
export function bakeOverAt(entry: Pick<JournalEntry, 'eatTime' | 'bakeType' | 'numItems' | 'session'>): number {
  const eat = entry.eatTime ?? 0, party = entry.bakeType === 'pizza' ? entry.session?.pizzaParty : null;
  if (entry.bakeType !== 'pizza') return eat + 2 * 3600000;
  const sum = (q?: Record<string, number> | null) => Object.values(q ?? {}).reduce((n, v) => n + Math.max(0, Number(v) || 0), 0);
  const baked = sum(party?.bakedQtys), all = Math.max(sum(party?.qtys), Number(entry.numItems) || 0);
  const service = all * finishMinutesPerPizza((entry.session as { ovenType?: string | null } | undefined)?.ovenType) * 60000 + 1800000;
  return eat + Math.max(2 * 3600000, service) + (baked > 0 && baked < all ? 3600000 : 0);
}

/** Resume is offered while the bake time is ahead, or within the day after it. */
export function journalBakeInProgress(entry: Pick<JournalEntry, 'eatTime'>, now = Date.now()): boolean {
  return entry.eatTime == null || entry.eatTime + 12 * 3600000 > now;
}

/** With several bakes under way, the one whose next key moment (preferment, mix, bake) is nearest
 *  now; a moment up to two hours past still counts as due (17 Nov 2026 retention review). */
export function dueJournalEntry(now = Date.now()): JournalEntry | null {
  let best: { entry: JournalEntry; wait: number } | null = null;
  for (const entry of listJournal()) {
    if (entry.eatTime == null || !journalBakeInProgress(entry, now) || journalBakeFinished(entry)) continue;
    const s = entry.session as { startTime?: unknown; prefOffsetH?: unknown; prefermentType?: unknown };
    const start = finite(s.startTime);
    const pref = start != null && s.prefermentType !== 'none' && s.prefermentType !== 'levain' && finite(s.prefOffsetH) ? start - (s.prefOffsetH as number) * 3600000 : null;
    const waits = [pref, start, entry.eatTime].filter((t): t is number => t != null && t >= now - 2 * 3600000).map(t => Math.max(0, t - now));
    if (!waits.length) continue;
    const wait = Math.min(...waits);
    if (!best || wait < best.wait) best = { entry, wait };
  }
  return best?.entry ?? null;
}

/** Plan steps spent waiting in the fridge: the row names what comes after them. */
const WAITING_STEPS = new Set(['cold_1', 'cold_2', 'cold', 'rest', 'autolyse', 'poolish_ferment', 'biga_ferment']);

export interface LiveJournalBake {
  entry: JournalEntry;
  /** The moment the row is ordered by: the step under way, or the next one. */
  at: number;
  /** The plan step's own label, as saved with the recipe; null for snapshots without steps. */
  label: string | null;
  /** True when the step is under way now (no time is shown). */
  current: boolean;
  /** A batch's fold: shown at its own minute, as in the guide (round 156). */
  exact?: boolean;
  /** Baked and not rated yet: the row offers the rating (20 Nov 2026 round 6). */
  rate?: boolean;
  /** Round 110 (3.1): the dough exists (something recorded or ticked, or a step's time has come): it keeps a row on Home. */
  started?: boolean;
  /** Other bakes whose starter step this row is too: one jar, two bakes (round 8, S6; mergeSharedJarRows). */
  jarWith?: JournalEntry[];
  /** Round 77 (B): the row asks about a missed step the plan depends on ("Did you make the poolish? ›"); round 94: a
   *  late, unrecorded Start Dough too ("Did you mix the dough?"). */
  ask?: 'poolish' | 'biga' | 'feed' | 'mix';
  /** Round 126 (owner): the same question, small, beside the step that is due (`openMixQuestion`, `aside`). */
  aside?: 'poolish' | 'biga' | 'mix';
  /** Round 130: one small line: a hands-on step never ticked before the oven (`openHandStep`), or the balls to keep cold. */
  open?: string;
  /** Round 104: the row comes from a bake saved without its hands-on steps (only its preferment, mix and bake are known
   *  here), so the step it shows may not be the guide's due step: its tap resumes (the guide opens the due step, which
   *  the bar names) instead of naming a step. A question (`ask`) still names its step. */
  resume?: boolean;
  /** Round 113 (3): the bread is out of the oven (or its bake is ticked) and not yet at its slice time: the row says when
   *  it can be cut and opens the guide's Cool step. `at` is the slice time. */
  cooling?: { kind: SliceKind; slice: number | null };
}

/** A baked bake stays on home as "Rate" for this long after its bake time, until rated (20 Nov 2026 round 6,
 *  Thomas: rating the baguettes dropped the campagne, baked that morning and never rated). */
export const RATE_ROW_MS = 72 * 3600000;

/** Every bake under way on this device, one row each, the most pressing first: the step under way
 *  (unless it is a wait in the fridge), else the next step with its time. Same bakes as dueJournalEntry
 *  considers (in progress, not finished); a bake two hours past its time is over (17 Nov 2026 retention round 2). */
/** The guide's own steps for a bake (titles in the language it was last shown in, times, ticks), saved by
 *  the guide under the bake's journal id. */
/** Round 94: a fold page of the guide, as saved with its plan (`folds`): its id, time and title. */
/** `until` (round 110): a hands-on moment that ends at a time of its own (`MIX_ADD_ID`), never a fold to tick. */
export interface SnapshotFold { id: string; at: number; title: string; until?: number }
/** Round 110 (1.8): the starter (or yeast) and salt going into a dough whose mix card was ticked during its autolyse. */
export const MIX_ADD_ID = 'mix-add';
/** The guide's plan as saved with the bake; `mixClosesAt` (round 112): when the mix's question closes on its own. */
interface GuidePlan { locale: string; steps: (ClockStep & { title: string; page?: string; /** Round 114: the photo of the page that shows it. */ photo?: string })[]; folds?: SnapshotFold[]; mixClosesAt?: number }
export function guidePlanSnapshot(id: string, locale?: string): GuidePlan | null {
  const read = (suffix: string): GuidePlan | null => {
    try {
      const raw = storage()?.getItem('bh_guide_done_v2:' + JSON.stringify({ bake: id }) + ':plan' + suffix);
      const value = raw ? JSON.parse(raw) : null;
      if (!value || typeof value.locale !== 'string' || !Array.isArray(value.steps)) return null;
      const steps = value.steps.filter((s: unknown): s is ClockStep & { title: string } => !!s && typeof s === 'object'
        && Number.isFinite((s as ClockStep).at) && Number.isInteger((s as ClockStep).step) && typeof (s as { title?: unknown }).title === 'string' && !!(s as { title: string }).title);
      const folds = Array.isArray(value.folds) ? (value.folds as unknown[]).filter((f): f is SnapshotFold => !!f && typeof f === 'object'
        && typeof (f as SnapshotFold).id === 'string' && Number.isFinite((f as SnapshotFold).at) && typeof (f as SnapshotFold).title === 'string') : undefined;
      return steps.length ? { locale: value.locale as string, steps: steps as GuidePlan['steps'], ...(folds ? { folds } : {}), ...(Number.isFinite(value.mixClosesAt) ? { mixClosesAt: value.mixClosesAt as number } : {}) } : null;
    } catch { return null; }
  };
  const plan = read('');
  if (!plan || !locale) return plan;
  // Round 65 (R08): a generated title is always shown in the page's language (the table leaves unknown titles alone).
  if (plan.locale === locale) return { ...plan, locale, steps: plan.steps.map(step => ({ ...step, title: translateGuideTitle(step.title, locale), ...(step.page ? { page: translateGuideTitle(step.page, locale) } : {}) })) };
  // Shown last in the other language: its titles in this one, from the guide's own copy when it was shown here
  // (same step at the same time), else from the table of the guide's titles (18 Nov 2026 retention round 4).
  const own = read(':' + locale);
  const fr = locale.startsWith('fr') ? 'fr' : 'en';
  return { locale, steps: plan.steps.map(step => {
    const same = own?.steps.find(o => o.step === step.step && o.at === step.at);
    const page = same?.page ?? (step.page ? translateGuideTitle(step.page, locale) : undefined);
    return { ...step, title: same?.title ?? translateGuideTitle(step.title, locale), ...(page ? { page } : {}) };
  }), ...(plan.mixClosesAt !== undefined ? { mixClosesAt: plan.mixClosesAt } : {}), ...(plan.folds ? { folds: plan.folds.map(f => ({ ...f, title: own?.folds?.find(o => o.id === f.id)?.title ?? foldActionLabel(f.id, fr) ?? f.title })) } : {}) };
}

/** When each step was ticked in the guide, by its planned time (round 118: the shaping's and the fridge's, lateShaping.ts). */
export function guideTickTimes(id: string): Record<string, number> | null {
  try { const map = JSON.parse(storage()?.getItem('bh_guide_done_v2:' + JSON.stringify({ bake: id }) + ':at') ?? 'null'); return map && typeof map === 'object' && !Array.isArray(map) ? map : null; } catch { return null; }
}

/** The planned times of everything ticked in the guide, the folds included (round 113: what a moved bake never moves). */
export function guideDoneTimes(id: string): number[] {
  const plan = guidePlanSnapshot(id);
  if (!plan) return [];
  let folds: unknown = [];
  try { folds = JSON.parse(storage()?.getItem('bh_guide_done_v2:' + JSON.stringify({ bake: id }) + ':folds') ?? '[]'); } catch {}
  return [...plan.steps.filter(step => step.done).map(step => step.at), ...(plan.folds ?? []).filter(fold => Array.isArray(folds) && folds.includes(fold.id)).map(fold => fold.at)];
}

/** A bake that is finished for home (round 61, item 4: Julien rated his pizzas at 22:30 and home still read "Now: Bake
 *  the pizzas · since 20:00"): marked baked, rated, or every guide step ticked. The time rules stay where they are. */
export function journalBakeFinished(entry: JournalEntry): boolean {
  if (entry.session?.bakedDone || ratingClosed(entry)) return true;
  const plan = guidePlanSnapshot(entry.id);
  return !!plan && plan.steps.length > 0 && plan.steps.every(step => step.done);
}

/** Round 113 (3): a bread between the oven and the knife. From its bake ticked (or its planned "out" time) to the time it
 *  can be cut (`breadTimes`, the low end of its cooling, as the bake-time screen says); a bread with no slice time (whole
 *  "once cool") for two hours after the bake time, as a bake was over before. Null once rated, for pizzas and for breads
 *  served straight from the oven. */
/** Round 144 (Greg: two loaves, one Dutch oven; Home said "Cool the bread" while loaf 2 waited in the fridge): when each load
 *  goes in, in ms after the bake time; one load, [0]. */
function laterLoads(entry: JournalEntry): number[] {
  const oven = entry.session?.ovenType, n = entry.numItems ?? 1, next = entry.styleKey ? nextLoadMinutes(entry.styleKey, entry.itemWeight, oven, n) : null;
  return next ? Array.from({ length: breadOvenLoads(entry.styleKey, oven, n) }, (_, i) => i * next * 60000) : [0];
}
/** Round 146 (Erik: loaf 2 due out of the fridge at 5:30pm, Home "Bake the bread"): a later load's own take-out, for 20 minutes
 *  from its time, when the loaves leave the fridge some time before their turn. */
export function loafOutNow(entry: JournalEntry, now = Date.now()): { n: number; at: number } | null {
  if (entry.bakeType !== 'bread' || entry.eatTime == null || !entry.session?.recipeGenerated || entry.rating != null) return null;
  const out = savedHandsOn(entry.session)?.find(a => a.id === 'cold-out-2')?.at, lead = out === undefined ? 0 : entry.eatTime - out;
  if (!(lead > 0)) return null;
  const i = laterLoads(entry).findIndex((at, n) => n > 0 && entry.eatTime! + at - lead >= entry.eatTime! && now >= entry.eatTime! + at - lead && now < entry.eatTime! + at - lead + 20 * 60000);
  return i < 1 ? null : { n: i + 1, at: entry.eatTime + laterLoads(entry)[i] - lead };
}
/** The next loaf to bake once the first is out: its number and time, until the last one comes out. */
export function nextLoafNow(entry: JournalEntry, now = Date.now()): { n: number; at: number } | null {
  if (entry.bakeType !== 'bread' || !entry.styleKey || entry.eatTime == null || !entry.session?.recipeGenerated || entry.rating != null) return null;
  const loads = laterLoads(entry), cook = leanBreadMinutes(entry.styleKey, entry.itemWeight)?.[1];
  if (loads.length < 2 || !cook || now < entry.eatTime + cook * 60000) return null;
  const i = loads.findIndex(at => now < entry.eatTime! + at + cook * 60000);
  return i < 1 ? null : { n: i + 1, at: entry.eatTime + loads[i] };
}
/** Round 144 (Inès: Home "slice once cool" for a focaccia whose page says 15 minutes): a bread with no line under its bake
 *  time still reads its own cooling here. */
function warmFrom(entry: JournalEntry, out: Date): { kind: SliceKind; slice: Date | null } {
  const c = breadCooling(entry.styleKey!, entry.itemWeight);
  return c && c.from !== null && (c.kind === 'slice' || c.kind === 'warm') ? { kind: entry.styleKey === 'brioche' ? 'slice' : 'warm', slice: new Date(+out + c.from * 60000) } : { kind: 'whenCool', slice: null };
}
export function breadCoolingNow(entry: JournalEntry, now = Date.now()): { kind: SliceKind; slice: number | null; until: number } | null {
  if (entry.bakeType !== 'bread' || !entry.styleKey || entry.eatTime == null || !entry.session?.recipeGenerated || entry.rating != null || now < entry.eatTime) return null;
  // Round 144: loaves baked one after the other cool from the last one.
  const bakedAt = entry.eatTime + laterLoads(entry).at(-1)!, out = breadOutAt(entry.styleKey, entry.itemWeight, new Date(bakedAt));
  const times = breadTimes(entry.styleKey, entry.itemWeight, new Date(bakedAt)) ?? (out ? { ...warmFrom(entry, out), out } : null);
  if (!times || times.kind === 'serveWarm') return null;
  const until = times.slice ? +times.slice : entry.eatTime + 2 * 3600000;
  if (now >= until) return null;
  const steps = guidePlanSnapshot(entry.id)?.steps ?? [];
  // The guide's Cool step has no time of its own, so the bake is the last oven step saved.
  const bake = steps.filter(s => s.phase === 'cooking').at(-1);
  if (now < +times.out && (laterLoads(entry).length > 1 || !entry.session.bakedDone && !bake?.done)) return null;
  return { kind: times.kind, slice: times.slice ? +times.slice : null, until };
}

export function liveJournalBakes(now = Date.now(), locale?: string): LiveJournalBake[] {
  return liveBakeRows(listJournal(), now, locale);
}

/** The folds ticked in the guide (`:folds`), the stretch-and-folds only (the key holds no other page's tick). */
function tickedFolds(id: string): Set<string> {
  let done: unknown = [];
  try { done = JSON.parse(storage()?.getItem('bh_guide_done_v2:' + JSON.stringify({ bake: id }) + ':folds') ?? '[]'); } catch {}
  return new Set(Array.isArray(done) ? done.filter((f): f is string => typeof f === 'string') : []);
}

/** Round 94: the folds of a bake still to do: the guide's fold pages as saved with its plan (`folds`: their time and
 *  title, what a tap opens), else, for a plan saved before them, the plan's hands-on folds (`computedRecipe.handsOn`);
 *  not ticked (`:folds`) and after the last ticked step. */
function homeFolds(entry: JournalEntry, plan: { steps: readonly ClockStep[]; folds?: SnapshotFold[] }, locale: string): SnapshotFold[] {
  const handsOn = (entry.session?.computedRecipe as { handsOn?: { id?: unknown; at?: unknown }[] } | null | undefined)?.handsOn;
  const fr = locale.startsWith('fr') ? 'fr' : 'en';
  const folds: SnapshotFold[] = plan.folds ?? (Array.isArray(handsOn) ? handsOn
    .filter((a): a is { id: string; at: number } => typeof a?.id === 'string' && /^fold-\d+$/.test(a.id) && typeof a.at === 'number' && Number.isFinite(a.at))
    .map(a => ({ id: a.id, at: a.at, title: foldActionLabel(a.id, fr) ?? (fr === 'fr' ? 'Rabat' : 'Fold') })) : []);
  const ticked = tickedFolds(entry.id);
  // Round 110 (1.1): a ticked fold counts as a tick: folds planned before it are behind the baker, as in the guide.
  const lastTick = Math.max(0, ...plan.steps.filter(step => step.done).map(step => step.at), ...folds.filter(f => ticked.has(f.id)).map(f => f.at));
  return folds.filter(f => !ticked.has(f.id) && f.at > lastTick).sort((a, b) => a.at - b.at);
}

/** Round 129 (Aisha, three times: "11:15am Now: Mix flour and water, rest 30 min" on Home at 12:05 while the bar said "Add
 *  starter and salt"): inside a mix that starts with an autolyse, once the starter (or yeast) and salt go in, Home names that
 *  moment as the bar does (`mixSub` in BakeGuide), until the mixing ends. */
function mixSecondHalf(entry: JournalEntry, mixAt: number, now: number, locale: string): { at: number; label: string } | null {
  const handsOn = (entry.session?.computedRecipe as { handsOn?: { id?: unknown; at?: unknown; end?: unknown }[] } | null | undefined)?.handsOn;
  const time = (id: string, key: 'at' | 'end' = 'at') => { const a = Array.isArray(handsOn) ? handsOn.find(x => x?.id === id)?.[key] : undefined; return typeof a === 'number' && Number.isFinite(a) ? a : null; };
  const autolyse = time('autolyse'), mix = time('mix'), finish = time('mix-finish', 'end') ?? time('mix-finish') ?? (mix ?? 0) + 3600000;
  if (autolyse === null || mix === null || mix <= autolyse || Math.abs(autolyse - mixAt) > 15 * 60000 || now < mix || now >= finish) return null;
  const fr = locale.startsWith('fr'), sourdough = entry.session?.yeastType === 'sourdough';
  // Rounds 151, 153: a large biga or poolish can hold all the yeast of its dough (the poolish went in with the water).
  const allIn = (entry.session?.computedRecipe as { preferment?: { finalYeastGrams?: number } } | null | undefined)?.preferment?.finalYeastGrams === 0;
  return { at: mix, label: allIn ? (entry.session?.prefermentType === 'biga' ? (fr ? 'Biga et sel' : 'Add biga and salt') : (fr ? 'Ajouter le sel' : 'Add salt')) : sourdough ? (fr ? 'Levain et sel' : 'Add starter and salt') : fr ? 'Levure et sel' : 'Add yeast and salt' };
}

/** Round 94 (owner, review of #234: "the brown card opens the named step"): what a bake's home card NAMES and what its
 *  tap OPENS, one answer so they cannot disagree. `at` is the time the guide is opened at (`rowOpensStep`: it opens the
 *  fold page within 5 minutes of it, else the step planned at it) and `label` is the title of that page (the guide's own
 *  `page`, saved with its plan). In order: a late key step (asked about, round 77 B; a late mix, `missedMixStep`); an
 *  action due now and not ticked (the guide's Now or held Now on an action, or a due fold: "Now · Fold 2"); else the next
 *  action, a fold included ("11:15am · Preheat"), even while a wait or rise is under way: a wait is never a destination. */
export function homeTarget(entry: JournalEntry, plan: { steps: readonly (ClockStep & { title: string; page?: string })[]; folds?: SnapshotFold[]; mixClosesAt?: number }, now: number, locale: string):
  { at: number; label: string; current: boolean; exact?: boolean; ask?: LiveJournalBake['ask']; aside?: LiveJournalBake['aside']; open?: string } | null {
  // Round 152 (Tomás: Fold 1 ticked, and at Fold 2's time Home said "Now: Start Dough"): a ticked fold says the dough was mixed.
  const folded = tickedFolds(entry.id).size > 0;
  const steps = folded ? plan.steps.map(s => s.mix && !s.done ? { ...s, done: true, answer: true } : s) : plan.steps;
  // Round 122 (p1, p6): with one half of a page done ("Shape and refrigerate", shaped), the card names what is left.
  const name = (s: { step: number; title: string; page?: string }) =>
    s.page && !steps.some(o => o.step !== s.step && o.page === s.page && o.done) ? s.page : s.title;
  const row = rowStep(steps, now);
  const asked = row?.asks ? steps.find(s => s.step === row.step) : undefined;
  if (asked) return { at: asked.at, label: name(asked), current: true, ask: row!.asks };
  // Round 104: asked until answered or the next action is due, a fold included; a ticked fold is an answer.
  const pendingFolds = homeFolds(entry, plan, locale).filter(f => f.until === undefined || now < f.until), plannedFolds = plan.folds?.length ?? pendingFolds.length;
  // Round 112: the one question (`openMixQuestion`), the guide's own: closed at the take-out or the oven's time (C1), and a
  // poolish or biga never recorded asked about before the mix, on its own page (C3).
  const mixStep = steps.find(s => s.mix), waiting = entry.session?.yeastType === 'sourdough' && !!mixStep && starterWaiting(guideTickTimes(entry.id), mixStep.at, now);
  const open = mixRecorded(entry.session) || pendingFolds.length < plannedFolds ? null
    : openMixQuestion(steps, now, { closesAt: plan.mixClosesAt ?? mixClosesAt(savedHandsOn(entry.session)), prefRecorded: !!entry.session?.execution && entry.session.execution.method !== 'none', foldTimes: pendingFolds.filter(f => f.until === undefined).map(f => f.at), waiting });
  const hand = open && !open.aside ? null : openHandStep(steps, now, undefined, s => isShapingTitle((s as { title?: string }).title)), handStep = hand ? steps.find(s => s.step === hand.step && !steps.some(o => o.step !== s.step && o.phase === 'cooking' && !!s.page && o.page === s.page)) : undefined, handTitle = handStep?.page ?? handStep?.title;
  // Round 130 (Linh twice, Somchai: dinner moved, the balls to put back, Home said only "Next: Take the dough out").
  const out = [...steps].filter(s => s.phase !== 'cooking' && /^(?:Take the dough out|Sortir)/.test(s.title)).pop();
  const ballsBack = (entry.session?.remaining as { backLead?: unknown } | null | undefined)?.backLead !== undefined && !!out && !out.done && out.at > now;
  // Round 155 (Pierre: dinner moved, "fridge now, out at 12:30pm" in the editor, and nothing on Home): the same for a shaped loaf or tray.
  const shapeNow = (entry.session?.remaining as { shape?: { chill?: { from?: unknown; to?: unknown } } } | null | undefined)?.shape, chill = shapeNow && typeof shapeNow === 'object' ? shapeNow.chill : undefined;
  const chilled = typeof chill?.from === 'number' && typeof chill.to === 'number' && now < chill.to ? (now < chill.from + 3600000 ? (locale.startsWith('fr') ? 'La pâte au frigo maintenant.' : 'Put the dough in the fridge now.') : locale.startsWith('fr') ? 'En attendant, la pâte au frigo.' : 'Until then, the dough stays in the fridge.') : null;
  // Round 150 (Oliver, three times: the dough four hours on the bench and Home said only "Next: Shape"): the fridge step a
  // ticking baker never ticked, two hours after it, is asked about here too; its question waits on the page the card opens.
  const leftOut = open || handTitle || !steps.some(s => s.done || s.started) ? undefined : steps.find(s => !s.done && s.phase !== 'cooking' && /(?:into the fridge|in the fridge|au réfrigérateur|au frigo)/i.test(s.title) && !/^(?:Take|Sortir)/.test(s.title) && !/starter|levain/i.test(s.title)
    && now - s.at >= 2 * 3600000 && !steps.some(o => o.done && o.at > s.at) && !steps.some(o => o.at > s.at + 60000 && o.at <= now && (o.action || o.phase === 'cooking')) && !(`nofridge:${s.at}` in (guideTickTimes(entry.id) ?? {})));
  const beside = chilled ? { open: chilled } : leftOut ? { open: locale.startsWith('fr') ? `Au frigo à ${formatPlanClock(new Date(leftOut.at), 'fr')}\u00a0?` : `In the fridge at ${formatPlanClock(new Date(leftOut.at), 'en')}?` } : handTitle /* round 155 (Hannah, nothing ticked, 45 min late to shape: "Next: Preheat the oven · Did you mix the dough?"): the later step is the one to ask about */ ? { open: openHandLine(handTitle, locale.startsWith('fr')) } : open?.aside ? { aside: open.ask } : ballsBack ? { open: locale.startsWith('fr') ? 'En attendant, les pâtons au frigo.' : 'Until then, the balls stay in the fridge.' } : {};
  const openStep = open && !open.aside ? steps.find(s => s.step === open.step.step) : undefined;
  if (open && openStep) return { ...(open.ask === 'mix' && !waiting && mixSecondHalf(entry, openStep.at, now, locale) || { at: openStep.at, label: name(openStep) }), current: true, ...(open.due ? { ask: open.ask } : {}) };
  // Round 148 (Maya): after "In the fridge at 10:45pm? No", Home still sent her to tomorrow's take-out. The dough left out comes
  // first: its shaping when that was not done either, else the fridge.
  const ticks = guideTickTimes(entry.id) ?? {}, nextAfter = (at: number) => Math.min(...steps.filter(s => s.at > at + 60000 && (s.action || s.phase === 'cooking')).map(s => s.at));
  // Round 150 (Oliver: dough chilled as told at 8:05pm, and at 6am Home said "Now: Dough into the fridge"): the answer is believed
  // once the next step's time has come.
  const refused = Object.keys(ticks).filter(k => k.startsWith('nofridge:')).map(k => +k.slice(9)).filter(at => !(ticks[`nofridge:${at}`] < nextAfter(at) && now >= nextAfter(at))).map(at => steps.find(s => s.at === at && !s.done && !steps.some(o => o.done && o.at > at))).find(s => s && now < (entry.eatTime ?? 0));
  if (refused) {
    const shape = steps.find(s => !s.done && s.at <= refused.at && refused.at - s.at <= 60 * 60000 && isShapingTitle(s.title)) ?? refused;
    return { at: shape.at, label: name(shape), current: true };
  }
  const isAction = (s: ClockStep) => !!s.action || s.phase === 'cooking';
  const folds = pendingFolds;
  const mark = clockMark(steps, now);
  const marked = mark ? steps.find(s => s.step === mark.step) : undefined;
  // Round 124 (p8: "5:15pm · Take the dough out and shape" for the 5:00pm step): a page's name goes with the page's first action (never its rise: round 125).
  if (mark?.kind === 'now' && marked && isAction(marked) && !marked.done && marked.at <= now && !(open?.aside && marked.mix)) { const label = name(marked), half = marked.mix && !waiting ? mixSecondHalf(entry, marked.at, now, locale) : null;
    if (half) return { ...half, current: true, ...beside };
    return { at: label === marked.page ? Math.min(...steps.filter(s => s === marked || isAction(s) && s.page === marked.page && s.phase === marked.phase && s.at <= marked.at && marked.at - s.at <= 30 * 60000).map(s => s.at)) : marked.at, label, current: true, ...(marked.step === hand?.step || label === handTitle ? {} : beside) }; }
  const actionTimes = steps.filter(s => s.action).map(s => s.at);
  // Round 146 (Erik, Wei, Julien: "Next: Fold 1 4:00pm" at 4:02, the guide "Now"): due on the quarter hour it shows, as the guide.
  const onGrid = (at: number) => at <= now || Math.round(at / 900000) * 900000 <= now;
  const dueFold = folds.find(f => (/batch/.test(String(f.id)) ? f.at <= now + 60000 : onGrid(f.at)) && (f.until !== undefined || foldStillDue(f.at, now, folds.map(x => x.at), actionTimes, 60 * 60000)));
  if (dueFold) return { at: dueFold.at, label: dueFold.title, current: true, ...beside };
  const next = steps.filter(s => isAction(s) && !s.done && s.at > now && afterLastTick(s, steps)).sort((a, b) => a.at - b.at || a.step - b.step)[0];
  const fold = folds.find(f => f.at > now);
  if (fold && (!next || fold.at < next.at)) return { at: fold.at, label: fold.title, current: false, ...(/batch/.test(String(fold.id)) ? { exact: true } : {}), ...beside };
  return next ? { at: next.at, label: name(next), current: onGrid(next.at), ...beside } : null;
}

/** Round 94: a bake saved without the guide's steps, read as the guide would list it: the plan's hands-on moments
 *  (`computedRecipe.handsOn`, or its preferment, mix and bake), the starter's planned steps, with what the session
 *  recorded (preferment, mix, feeds) as done and the key steps marked as the guide marks them (`asks`, `mix`). Every step
 *  is an action at the time the guide's own step takes, titled as the guide titles it, so `homeTarget` reads it as it
 *  reads a saved plan. Folds come from `handsOn` there (`homeFolds`). */
const HANDS_ON_TITLES: Record<string, [string, string]> = {
  autolyse: ['Start Dough', 'Pétrir la pâte'], mix: ['Start Dough', 'Pétrir la pâte'],
  divide: ['Divide and shape', 'Diviser et façonner'], 'cold-in': ['Dough into the fridge', 'Mettre la pâte au réfrigérateur'],
  'cold-in-2': ['Shaped dough into the fridge', 'Pâtons au réfrigérateur'], 'cold-out': ['Take the dough out of the fridge', 'Sortir la pâte du réfrigérateur'],
  'cold-out-2': ['Take the dough out of the fridge', 'Sortir la pâte du réfrigérateur'], preheat: ['Preheat the oven', 'Préchauffer le four'],
  poach: ['Poach', 'Pocher'], roll: ['Roll', 'Rouler'], bake: ['Bake', 'Cuire'],
};
export function sessionClockPlan(entry: JournalEntry, locale: string, now = Date.now()): { steps: (ClockStep & { title: string; page: string })[]; coarse?: boolean } | null {
  const s = entry.session as SessionData & { prefOffsetH?: unknown; prefermentType?: unknown; starterEvents?: { kind: string; time: unknown; historicalStorage?: boolean }[] };
  const fr = locale.startsWith('fr');
  const start = finite(s.startTime == null ? null : +new Date(s.startTime as unknown as number));
  const pref = s.prefermentType === 'poolish' || s.prefermentType === 'biga' ? s.prefermentType : null;
  const prefAt = pref && start != null && finite(s.prefOffsetH) ? start - (s.prefOffsetH as number) * 3600000 : null;
  const handsOn = (s.computedRecipe as { handsOn?: { id?: unknown; at?: unknown }[] } | null | undefined)?.handsOn;
  type Raw = { askAfterMs?: number; at: number; title: string; cooking?: boolean; asks?: ClockStep['asks']; mix?: boolean; done?: boolean; answer?: boolean; started?: boolean };
  // Round 113: a mix, poolish or biga under way is not done (`startedOnly`).
  const mixUnderWay = startedOnly(s.mixExecution ?? (s.execution?.method === 'none' ? s.execution : undefined)), prefUnderWay = !s.mixExecution && s.execution?.method !== 'none' && startedOnly(s.execution);
  // Round 112 (C4): an answer to the late question is not a tick.
  const mixAnswer = !!(s.mixExecution?.answer ?? (s.execution?.method === 'none' && s.execution.answer));
  const raw: Raw[] = [];
  const prefDone = !!s.execution && s.execution.method !== 'none';
  if (prefAt != null) raw.push({ at: prefAt, title: pref === 'biga' ? (fr ? 'Préparer la biga' : 'Make Biga') : (fr ? 'Préparer le poolish' : 'Make Poolish'), asks: pref!, done: prefDone && !prefUnderWay, started: prefUnderWay, answer: prefDone && !!s.execution?.answer });
  // Round 118 (4): the mix's length, from its start to the rise's (the timeline's), as the guide's own step has it.
  const riseAt = s.computedRecipe?.timelineSteps?.find(t => t.id === 'bulk_ferm')?.time;
  const asksAfter = (at: number) => typeof riseAt === 'number' && riseAt > at ? { askAfterMs: onTimeMs(Math.ceil((riseAt - at) / 900000 - 1e-6) / 4) } : {};
  const acts = Array.isArray(handsOn) ? handsOn.filter((a): a is { id: string; at: number } => typeof a?.id === 'string' && typeof a.at === 'number' && Number.isFinite(a.at)) : [];
  for (const a of acts) {
    const id = a.id.replace(/-batch-\d+$/, '');
    const t = HANDS_ON_TITLES[id];
    if (!t || (id === 'autolyse' && acts.some(o => o.id.startsWith('mix') && o.id !== 'mix-finish'))) continue;
    raw.push({ at: a.at, title: t[fr ? 1 : 0], cooking: id === 'preheat' || id === 'bake', ...(id === 'mix' ? { mix: true, ...asksAfter(a.at), done: mixRecorded(s) && !mixUnderWay, started: mixUnderWay, answer: mixAnswer } : {}) });
  }
  if (!acts.length && start != null) raw.push({ at: start, title: fr ? 'Pétrir la pâte' : 'Start Dough', mix: true, ...asksAfter(start), done: mixRecorded(s) && !mixUnderWay, started: mixUnderWay, answer: mixAnswer });
  if (!acts.length && entry.eatTime != null) raw.push({ at: entry.eatTime, title: fr ? 'Cuire' : 'Bake', cooking: true });
  // Without hands-on moments, the plan's timeline gives the steps between (as the guide has them: a later step's time
  // ends the mix's question); its waits are steps but never targets.
  const timeline = !acts.length ? (s.computedRecipe?.timelineSteps ?? []).filter(t => Number.isFinite(t.time) && typeof t.label === 'string' && t.label && t.id !== 'mixing' && t.id !== 'eat' && (start == null || t.time > start)) : [];
  const waits: number[] = [];
  for (const t of timeline) {
    if (WAITING_STEPS.has(t.id) || t.id === 'bulk_ferm' || t.id === 'final_proof') { waits.push(t.time); continue; }
    raw.push({ at: t.time, title: translateGuideTitle(t.label, locale), cooking: t.id === 'preheat' });
  }
  const planned = (s.starterEvents ?? []).filter(e => typeof e?.time === 'number' && Number.isFinite(e.time) && !e.historicalStorage) as { kind: string; time: number }[];
  // Round 102: a starter kept in the fridge is taken out before its first feed, a step the guide lists without the plan
  // holding it (`withStarterTakeOut`, display only). Home reads it too, so its card names the step its tap opens.
  const events = s.yeastType === 'sourdough' && s.starterLocation === 'fridge' && finite(s.kitchenTemp) != null
    ? withStarterTakeOut(planned.map(e => ({ kind: e.kind, time: new Date(e.time), own: true })), true, getStarterFridgeWarmupH(s.kitchenTemp as number), now, fr)
      .map(e => ({ kind: e.kind, time: e.own ? +e.time : +roundToQuarter(e.time) }))
    : planned;
  const lastFed = Math.max(-Infinity, ...events.filter(e => e.kind === 'last_fed').map(e => e.time));
  const fed = (s.starterFeedRecords ?? []).flatMap(r => [r.plannedAt, r.actualAt]);
  for (const e of events) {
    if (e.time <= lastFed) continue;
    const title = starterActionLabel(e.kind, fr);
    if (!title) continue;
    raw.push({ at: e.time, title, ...(e.kind === 'pre_mix' ? { asks: 'feed' as const } : {}), done: fed.some(t => Math.abs(t - e.time) <= 60000) });
  }
  if (!raw.length) return null;
  const foldsAt = acts.filter(a => a.id.startsWith('fold-')).map(a => a.at);
  const all: (Raw & { action: boolean })[] = [...raw.map(r => ({ ...r, action: true })), ...waits.map(at => ({ at, title: '', action: false }))].sort((a, b) => a.at - b.at);
  // `coarse`: no hands-on moments were saved with the recipe, so the steps between the mix and the bake are not known here.
  return { steps: all.map((r, i) => ({ step: i + 1, at: r.at, phase: r.cooking ? 'cooking' : 'preparation', action: r.action, done: !!r.done, ...(r.askAfterMs !== undefined ? { askAfterMs: r.askAfterMs } : {}), ...(r.started ? { started: true, holdUntil: Math.min(startedUntil(r.at, r.askAfterMs), ...foldsAt.filter(t => t > r.at)) } : {}), ...(r.answer ? { answer: true } : {}), title: r.title, page: r.title,
    ...(r.asks ? { asks: r.asks } : {}), ...(r.mix ? { mix: true } : {}) })), ...(!acts.length ? { coarse: true } : {}) };
}

/** Round 104: a step named from a coarse plan (`sessionClockPlan` without hands-on moments) after the mix: the steps
 *  between the mix and the bake are not known here, so it may not be the guide's due step. The preferment, the starter's
 *  steps and the mix itself are the session's own times and stay named. */
function coarseAfterMix(entry: JournalEntry, plan: { coarse?: boolean }, at: number): boolean {
  const start = finite(entry.session?.startTime == null ? null : +new Date(entry.session.startTime as unknown as number));
  return !!plan.coarse && start != null && at > start;
}

/** The plan's hands-on moments saved with the recipe (`computedRecipe.handsOn`). */
function savedHandsOn(session: JournalEntry['session']): { id: string; at: number }[] {
  const list = (session?.computedRecipe as { handsOn?: { id?: unknown; at?: unknown }[] } | null | undefined)?.handsOn;
  return Array.isArray(list) ? list.filter((a): a is { id: string; at: number } => typeof a?.id === 'string' && typeof a.at === 'number' && Number.isFinite(a.at)) : [];
}

/** Round 112 (C2): what Home asks about this bake right now, for the Recipe's status card (one rule, one question). */
export function homeQuestion(entry: JournalEntry, now: number, locale: string): LiveJournalBake['ask'] | null {
  return liveBakeRows([entry], now, locale)[0]?.ask ?? null;
}

/** A mix the session recorded (Start Dough's own record, or a direct dough's record). */
function mixRecorded(session: JournalEntry['session']): boolean {
  return !!session?.mixExecution || session?.execution?.method === 'none';
}

/** The rows of `liveJournalBakes` for the given entries (round 94: home also builds one for a draft whose recipe has
 *  no journal entry, `sessionJournalEntry`). */
export function liveBakeRows(entries: JournalEntry[], now = Date.now(), locale?: string): LiveJournalBake[] {
  const rows: LiveJournalBake[] = [];
  for (const entry of entries) {
    if (entry.eatTime == null || !entry.session?.recipeGenerated) continue;
    const plan = locale ? guidePlanSnapshot(entry.id, locale) : null;
    const target = plan && locale ? homeTarget(entry, plan, now, locale) : null;
    // Over: marked baked, every guide step ticked, or two hours past the bake time. Unrated, it stays as "Rate"
    // (never a stale step such as "Cuisson et dégustation" at 9h15 at 10:00).
    // Round 113 (3): a cooling bread is neither over nor on an oven step; at its slice time it is over (then to rate).
    const fridge = loafOutNow(entry, now);
    if (fridge) {
      rows.push({ entry, at: fridge.at, label: locale?.startsWith('fr') ? `Sortir le pain ${fridge.n} du frigo` : `Take loaf ${fridge.n} out of the fridge`, current: true, started: true });
      continue;
    }
    const loaf = nextLoafNow(entry, now);
    if (loaf) {
      rows.push({ entry, at: loaf.at, label: locale?.startsWith('fr') ? `Cuire le pain ${loaf.n}` : `Bake loaf ${loaf.n}`, current: loaf.at <= now, started: true });
      continue;
    }
    const cooling = breadCoolingNow(entry, now);
    if (cooling) {
      rows.push({ entry, at: cooling.until, label: breadCoolTitle(entry.styleKey, !!locale?.startsWith('fr')), current: true, started: true, cooling: { kind: cooling.kind, slice: cooling.slice } });
      continue;
    }
    const over = breadSliceable(entry, now) || journalBakeFinished(entry) || bakeOverAt(entry) <= now || (!!plan && !target && entry.eatTime <= now);
    // Round 155 (Élodie: the bake ticked 25 minutes before its time, and Home was empty as on a first visit): baked early, it is
    // still a bake of today: a bread cools, a pizza is rated.
    const early = journalBakeFinished(entry) && !ratingClosed(entry) && entry.eatTime > now && entry.eatTime - now < 2 * 3600000;
    if (early) {
      if (entry.bakeType === 'bread' && entry.styleKey && locale && breadOutAt(entry.styleKey, entry.itemWeight, new Date(entry.eatTime))) rows.push({ entry, at: now, label: breadCoolTitle(entry.styleKey, locale.startsWith('fr')), current: true, started: true, cooling: { kind: 'whenCool', slice: null } });
      else rows.push({ entry, at: entry.eatTime, label: null, current: false, rate: true });
      continue;
    }
    if (over) {
      if (!ratingClosed(entry) && entry.eatTime <= now && now - entry.eatTime < RATE_ROW_MS) rows.push({ entry, at: entry.eatTime, label: null, current: false, rate: true });
      continue;
    }
    if (!journalBakeInProgress(entry, now)) continue;
    // Round 122 (p2, two runs: "I've just fed it again", the new plan never chosen, Home said "Wed 7:15am, Next: Mix"): a
    // starter plan waiting for its update is no plan to announce; the card says what to do, and opens it.
    if (locale && entry.session.starterRecoveryPending && entry.session.protocolStale && !entry.session.mixExecution) {
      rows.push({ entry, at: now, label: locale.startsWith('fr') ? 'Mettre à jour votre planning' : 'Update your plan', current: true, started: true });
      continue;
    }
    // Round 94: the card's step and its tap are one answer (`homeTarget`).
    if (target) { rows.push({ entry, at: target.at, label: target.label, current: target.current, ...(target.exact ? { exact: true } : {}), ...(target.ask ? { ask: target.ask } : {}), ...(target.aside ? { aside: target.aside } : {}), ...(target.open ? { open: target.open } : {}), ...(journalBakeStarted(entry, now) ? { started: true } : {}) }); continue; }
    if (plan) continue;
    // A bake saved without the guide's steps: its plan read as the guide lists it (`sessionClockPlan`), the same answer.
    const derived = locale ? sessionClockPlan(entry, locale, now) : null;
    const fromPlan = derived ? homeTarget(entry, derived, now, locale!) : null;
    if (fromPlan) { rows.push({ entry, at: fromPlan.at, label: fromPlan.label, current: fromPlan.current, ...(fromPlan.aside ? { aside: fromPlan.aside } : {}), ...(fromPlan.ask ? { ask: fromPlan.ask } : coarseAfterMix(entry, derived!, fromPlan.at) ? { resume: true } : {}) }); continue; }
    if (derived) continue;
    const steps = (entry.session.computedRecipe?.timelineSteps ?? [])
      .filter(step => Number.isFinite(step.time) && typeof step.label === 'string' && step.label)
      .sort((a, b) => a.time - b.time);
    if (steps.length) {
      const started = steps.filter(step => step.time <= now);
      // The rest inside the mix belongs to the mix.
      const under = started.at(-1)?.id === 'autolyse' && started.length > 1 ? started.at(-2) : started.at(-1);
      const next = steps.find(step => step.time > now);
      // Round 67 (13): the timeline's names are saved in the language of the day; a row reads them in the page's.
      if (under && !WAITING_STEPS.has(under.id)) rows.push({ entry, at: under.time, label: (locale ? translateGuideTitle(under.label, locale) : under.label), current: true });
      else if (next) rows.push({ entry, at: next.time, label: (locale ? translateGuideTitle(next.label, locale) : next.label), current: false });
      else if (under) rows.push({ entry, at: under.time, label: (locale ? translateGuideTitle(under.label, locale) : under.label), current: true });
      continue;
    }
    const s = entry.session as { startTime?: unknown; prefOffsetH?: unknown; prefermentType?: unknown };
    const start = finite(s.startTime);
    const pref = start != null && s.prefermentType !== 'none' && s.prefermentType !== 'levain' && finite(s.prefOffsetH) ? start - (s.prefOffsetH as number) * 3600000 : null;
    const at = [pref, start, entry.eatTime].filter((t): t is number => t != null && t > now)[0] ?? entry.eatTime;
    rows.push({ entry, at, label: null, current: false });
  }
  // Ordered by time, as the steps come (18 Nov 2026 retention round 3).
  // Bakes to rate come after the bakes under way.
  return rows.sort((a, b) => Number(!!a.rate) - Number(!!b.rate) || a.at - b.at || (a.entry.eatTime ?? 0) - (b.entry.eatTime ?? 0));
}

/** What a bake under way is on, for the single home card (20 Nov 2026 round 6, owner's decision D1): the step the
 *  guide's bar names (its `:plan` snapshot read by `clockMark`, so card and bar never disagree), "now" or "next"
 *  with its time. Null before the bake's first step, after the bake (three hours past, as the guide), or when every
 *  step is ticked: the card then keeps its dated line. */
export function journalDueStep(id: string, locale: string, bakeAt: number | null, now = Date.now()): { kind: 'now' | 'next'; title: string; at: number; ask?: 'poolish' | 'biga' | 'feed' } | null {
  const plan = guidePlanSnapshot(id, locale);
  if (!plan || (bakeAt != null && now > bakeAt + 3 * 3600000)) return null;
  if (!plan.steps.some(step => step.at <= now || step.done)) {
    // Round 52 (P2, Edinburgh): within two hours of the first step, the card names it ("Next: Start Dough · 6:00pm").
    const first = plan.steps.slice().sort((x, y) => x.at - y.at)[0];
    return first && first.at - now <= 2 * 3600000 ? { kind: 'next', title: first.title, at: first.at } : null;
  }
  const mark = clockMark(plan.steps, now);
  const step = mark ? plan.steps.find(s => s.step === mark.step) : undefined;
  // Round 77 (B): a missed step the plan depends on is asked about (clockMark names it first).
  const missed = missedKeyStep(plan.steps, now);
  return mark && step ? { kind: mark.kind, title: step.title, at: step.at, ...(missed && missed.step === step.step && missed.asks ? { ask: missed.asks } : {}) } : null;
}

/** One jar, two bakes on home (21 Nov 2026 round 8, S6, Priya: two identical "Take starter out of the fridge 6:00pm"
 *  rows). When two live sourdough bakes share a feed (sharedStarterFeedFor) and both rows are on a step of the jar up
 *  to that feed (their own starter steps, the shared feed, or the leading bake's), the jar's step is one row: the
 *  leading bake's, naming both bakes (`jarWith`). The bake that follows keeps a row of its own, for its next step
 *  after the shared feed (its guide's step, else its mix), so both bakes stay one tap away. Nothing with fewer than
 *  two sourdough bakes (owner's rule B: the rows are returned as they are). */
export function mergeSharedJarRows(rowsIn: LiveJournalBake[], now = Date.now(), locale?: string): LiveJournalBake[] {
  let rows = rowsIn;
  const uses = new Map<string, StarterUse>();
  for (const row of rows) {
    if (row.rate) continue;
    const use = savedStarterUse(row.entry as Parameters<typeof savedStarterUse>[0], row.entry.id);
    if (use) uses.set(row.entry.id, use);
  }
  if (uses.size < 2) return rows;
  const all = [...uses.values()];
  const STARTER = ['refresh', 'intermediate_refresh', 'pre_mix', 'fridge_in', 'fridge_out'];
  const nearAny = (at: number, times: number[]) => times.some(t => Math.abs(t - at) <= 8 * 60000);
  const jarTimes = (use: StarterUse, until: number) => (use.events ?? []).filter(e => STARTER.includes(e.kind) && +e.time <= until + 60000).map(e => +e.time);
  const joined = new Map<string, JournalEntry[]>();
  const moved = new Map<string, LiveJournalBake>();
  // A jar step done in either bake is done in both (round 9, N: after the feed was ticked in one bake, the other's row
  // still read "Pre-mix feed 6:30pm" until that bake was opened, since its guide had not yet re-saved its steps). A row
  // on a jar step (at or before the shared feed) that either bake recorded (a feed record, or a ticked guide step at
  // that time) moves to that bake's next step not done in either, else its mix.
  const doneJarTimes = (use: StarterUse, until: number) => [
    ...(use.records ?? []).flatMap(record => [record.plannedAt, record.actualAt]),
    ...((locale ? guidePlanSnapshot(use.id, locale)?.steps : undefined) ?? []).filter(step => step.done).map(step => step.at),
  ].filter(t => Number.isFinite(t) && t <= until + 60000);
  const doneMoves = new Map<string, LiveJournalBake>();
  for (const use of all) {
    const shared = sharedStarterFeedFor(use, all, now);
    const other = shared ? uses.get(shared.otherId) : undefined;
    const row = rows.find(r => r.entry.id === use.id);
    if (!shared || !other || !row || row.rate || !row.label || row.at > shared.at + 60000) continue;
    const done = [...doneJarTimes(use, shared.at), ...doneJarTimes(other, shared.at)];
    if (!nearAny(row.at, done)) continue;
    const next = (locale ? guidePlanSnapshot(use.id, locale)?.steps : undefined)
      ?.filter(step => step.at > row.at + 60000 && !step.done && !(step.at <= shared.at + 60000 && nearAny(step.at, done)))
      .sort((x, y) => x.at - y.at)[0];
    doneMoves.set(use.id, next ? { entry: row.entry, at: next.at, label: next.page || next.title, current: false } : { entry: row.entry, at: use.mixAt, label: null, current: false });
  }
  if (doneMoves.size) rows = rows.map(r => doneMoves.get(r.entry.id) ?? r);
  for (const follower of all) {
    const shared = sharedStarterFeedFor(follower, all, now);
    if (!shared || shared.leads || moved.has(shared.otherId)) continue;
    const leader = uses.get(shared.otherId);
    const fRow = rows.find(r => r.entry.id === follower.id), lRow = rows.find(r => r.entry.id === shared.otherId);
    if (!leader || !fRow || !lRow || fRow.rate || lRow.rate || !fRow.label || !lRow.label) continue;
    const times = [shared.at, ...jarTimes(follower, Math.max(shared.at, follower.feedAt)), ...jarTimes(leader, shared.at)];
    if (!nearAny(fRow.at, times) || !nearAny(lRow.at, [shared.at, ...jarTimes(leader, shared.at)])) continue;
    // The follower's next step after the shared feed: its guide's, else its mix.
    const after = Math.max(shared.at, follower.feedAt) + 60000;
    const next = (locale ? guidePlanSnapshot(follower.id, locale)?.steps : undefined)?.filter(step => step.at > after && !step.done).sort((a, b) => a.at - b.at)[0];
    moved.set(follower.id, next ? { entry: fRow.entry, at: next.at, label: next.page || next.title, current: false } : { entry: fRow.entry, at: follower.mixAt, label: null, current: false });
    joined.set(leader.id, [...(joined.get(leader.id) ?? []), fRow.entry]);
  }
  if (!moved.size) return doneMoves.size ? sortRows(rows) : rows;
  return sortRows(rows.map(r => moved.get(r.entry.id) ?? (joined.has(r.entry.id) ? { ...r, jarWith: joined.get(r.entry.id) } : r)));
}
const sortRows = (rows: LiveJournalBake[]) => rows.slice()
  .sort((a, b) => Number(!!a.rate) - Number(!!b.rate) || a.at - b.at || (a.entry.eatTime ?? 0) - (b.entry.eatTime ?? 0));

/** Under way: a step's time has come (the plan's first step, a starter take-out or feed included), or anything is
 *  ticked or recorded (round 18, H1). */
export function journalBakeStarted(entry: JournalEntry, now = Date.now()): boolean {
  const s = entry.session as SessionData & { starterLocation?: unknown; kitchenTemp?: unknown };
  if (s.execution || s.mixExecution || (s.starterFeedRecords?.length ?? 0) > 0) return true;
  const plan = guidePlanSnapshot(entry.id);
  if (plan?.steps.some(step => step.done || step.at <= now)) return true;
  const times: number[] = (s.computedRecipe?.timelineSteps ?? []).map(step => step.time).filter(t => Number.isFinite(t));
  const start = finite(s.startTime);
  if (start != null) times.push(start - (s.prefermentType !== 'none' && s.prefermentType !== 'levain' && finite(s.prefOffsetH) ? (s.prefOffsetH as number) * 3600000 : 0));
  // The starter's planned steps, after its last feed (never its history); a fridge starter comes out before its first feed.
  const events = (s.starterEvents ?? []).filter(e => Number.isFinite(e.time) && !e.historicalStorage);
  const lastFed = Math.max(-Infinity, ...events.filter(e => e.kind === 'last_fed').map(e => e.time));
  const planned = events.filter(e => e.kind !== 'last_fed' && e.time > lastFed).map(e => e.time);
  if (planned.length && s.starterLocation === 'fridge') planned.push(Math.min(...planned) - getStarterFridgeWarmupH(typeof s.kitchenTemp === 'number' ? s.kitchenTemp : 22) * 3600000);
  return [...times, ...planned].some(t => t <= now);
}

/** Home's rows (round 18, H1): every bake under way (and every bake to rate), plus the soonest bake not started
 *  yet (round 20; it was the most recently generated); a bake sharing a jar feed with a shown row stays with it. The other planned bakes are a
 *  count behind "N more planned · My bakes" (each restart left the last plan live until its bake). */
export function homeJournalRows(rows: LiveJournalBake[], now = Date.now()): { rows: LiveJournalBake[]; hidden: number } {
  const current = currentJournalId();
  const shown = new Set(rows.filter(row => row.rate || journalBakeStarted(row.entry, now)).map(row => row.entry.id));
  // The SOONEST plan not started (round 20, item 7): at 10:00 a lunch bake starting at 12:15pm hid behind
  // "3 more planned" because a later dinner was generated last. Ties: the bake on screen, then the newest.
  const soonest = rows.filter(row => !shown.has(row.entry.id))
    .sort((a, b) => a.at - b.at || (a.entry.eatTime ?? Infinity) - (b.entry.eatTime ?? Infinity) || Number(b.entry.id === current) - Number(a.entry.id === current) || b.entry.updatedAt - a.entry.updatedAt)[0];
  if (soonest) shown.add(soonest.entry.id);
  const uses = rows.map(row => savedStarterUse(row.entry as Parameters<typeof savedStarterUse>[0], row.entry.id, false, now)).filter((use): use is StarterUse => !!use);
  for (let changed = true; changed;) {
    changed = false;
    for (const use of uses) {
      if (shown.has(use.id)) continue;
      const shared = sharedStarterFeedFor(use, uses, now);
      if (shared && shown.has(shared.otherId)) { shown.add(use.id); changed = true; }
      else if (uses.some(other => shown.has(other.id) && sharedStarterFeedFor(other, uses, now)?.otherId === use.id)) { shown.add(use.id); changed = true; }
    }
  }
  const kept = rows.filter(row => shown.has(row.entry.id));
  return { rows: kept, hidden: rows.length - kept.length };
}

/** Round 94: a draft's generated recipe with no journal entry (an older bake, or storage that refused the entry) reads
 *  as one, so home names its step the same way. */
export function sessionJournalEntry(session: SessionData, id: string): JournalEntry {
  const eat = session.eatTime == null ? null : +new Date(session.eatTime);
  return { v: 1, id, createdAt: session.savedAt ?? 0, updatedAt: session.savedAt ?? 0, bakeType: session.bakeType ?? null, styleKey: session.styleKey ?? null,
    bakeName: session.bakeName ?? '', numItems: session.numItems ?? 0, itemWeight: session.itemWeight ?? 0, kitchenTemp: typeof session.kitchenTemp === 'number' ? session.kitchenTemp : null,
    eatTime: Number.isFinite(eat) ? eat : null, session, rating: null, note: '', photoIds: [], accountEventId: null };
}

/** Past the time a bread can be cut (round 113, 3): over, whether its steps were ticked or not. */
function breadSliceable(entry: JournalEntry, now: number): boolean {
  if (entry.bakeType !== 'bread' || !entry.styleKey || entry.eatTime == null) return false;
  // Round 148 (Wei: "Cool the focaccia", then "Now: Bake the focaccia" again): a bread with no line under its bake time, by its own cooling.
  const baked = new Date(entry.eatTime + laterLoads(entry).at(-1)!), out = breadOutAt(entry.styleKey, entry.itemWeight, baked);
  const slice = (breadTimes(entry.styleKey, entry.itemWeight, baked) ?? (out ? warmFrom(entry, out) : null))?.slice;
  return !!slice && +slice <= now;
}

/** A bake that is over for home (round 94): finished (`journalBakeFinished`) or two hours past its bake time, as
 *  `liveJournalBakes` reads it. */
export function journalBakeOver(entry: JournalEntry, now = Date.now()): boolean {
  return entry.eatTime != null && !!entry.session?.recipeGenerated && entry.eatTime <= now && !nextLoafNow(entry, now) && !breadCoolingNow(entry, now) && (breadSliceable(entry, now) || journalBakeFinished(entry) || entry.eatTime + 2 * 3600000 <= now);
}

/** A second bake whose next step comes by the end of tomorrow has its own row under the card (round 114; 12 h before). */
export function homeSoonUntil(now: number): number { const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + 2); return +d - 1; }

export interface HomeLayout {
  /** The brown card: the most urgent hands-on step (a question about a late key step first). */
  primary: LiveJournalBake | null;
  /** Other bakes with a step due now, a late key step, or a step by the end of tomorrow (`homeSoonUntil`): one row each. */
  soon: LiveJournalBake[];
  /** Later plans, behind "My bakes · N more scheduled". */
  more: number;
  /** After the bake (no upcoming work): the last bake, offered again. */
  again: JournalEntry | null;
  /** After the bake: the last bake is still to rate ("My bakes · Rate your last bake"). */
  rateLast: boolean;
  /** Round 110 (3.1): the bake that row rates: the most recent finished, unrated bake (RATE_ROW_MS), also while another
   *  bake is under way (then there is no `again`). */
  rate: JournalEntry | null;
  /** After the bake: a plain "My bakes" row adds something (an older bake to find). */
  myBakes: boolean;
  /** The draft (setup not finished) is shown: "Continue planning". */
  draft: boolean;
}

/** Home, top to bottom (round 94, owner design "A clear way back into the bake"; supersedes round 6 A7's rate rows and
 *  round 18 H1's "N more planned" link): the brown card is the most urgent hands-on step (late key steps first, then by
 *  time); other bakes due now or starting by tomorrow get a row each; the rest is one "My bakes · N more scheduled" row; with no
 *  upcoming work, one "Bake again" and, while the last bake is unrated (RATE_ROW_MS), "Rate your last bake"; then the
 *  draft. `rows` are the live rows (rate rows are ignored); `over` the bakes that are over, any order. */
export function homeLayout(input: { rows: LiveJournalBake[]; over: JournalEntry[]; draft: boolean; journalSize?: number; now?: number }): HomeLayout {
  const now = input.now ?? Date.now();
  const active = input.rows.filter(row => !row.rate).slice()
    .sort((a, b) => Number(!!b.ask) - Number(!!a.ask) || a.at - b.at || (a.entry.eatTime ?? 0) - (b.entry.eatTime ?? 0));
  const primary = active[0] ?? null;
  // Round 110 (3.1): a bake whose dough exists keeps its row whatever the hour of its next step (a shaped loaf in the
  // fridge overnight was "1 more scheduled").
  const soon = active.slice(1).filter(row => !!row.ask || row.current || row.at <= homeSoonUntil(now) || !!row.started || !!row.cooling);
  const more = active.length - (primary ? 1 : 0) - soon.length;
  const last = primary ? null : input.over.slice().sort((a, b) => (b.eatTime ?? 0) - (a.eatTime ?? 0))[0] ?? null;
  // Round 110 (3.1): the rating is offered for the most recent finished bake still unrated, with or without a bake under
  // way (with one, a finished bake had no way to its rating on Home).
  const rate = input.over.filter(e => !ratingClosed(e) && e.eatTime != null && now - e.eatTime < RATE_ROW_MS).sort((a, b) => (b.eatTime ?? 0) - (a.eatTime ?? 0))[0] ?? null;
  const rateLast = !!rate && (!!primary || rate === last);
  const myBakes = !!last && !rateLast && (input.journalSize ?? input.over.length) > 1;
  return { primary, soon, more, again: last, rateLast, rate: rateLast ? rate : null, myBakes, draft: input.draft };
}

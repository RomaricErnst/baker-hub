import {normalizeMixExecution, type MixExecution, normalizeBakeExecution, normalizeStarterFeedRecords, type StarterFeedRecord, type BakeExecution} from '../utils/bakeExecution';
import { createDraftStorage } from './draftStorage';
import type { BakeNavigationMemory } from './bakeNavigation';
import { normalizeSandwichSnapshot, type SandwichSnapshot } from './sandwich';
import type { StarterEvent } from '../components/SchedulePicker';
import type { RecipeEnrichment } from '../utils/enrichedFormulas';
import { normalizeTimingOverrides, type TimingOverrides } from '../utils/timingOverrides';
import type { ExitLead } from '../utils/exitLead';
import type { RemainingPlan } from '../utils/remainingPlan';
const SESSION_KEY = 'bh_session_v1';

const draftStores = new WeakMap<Storage, ReturnType<typeof createDraftStorage>>();
function sessionStore() {
  let store = draftStores.get(localStorage);
  if (!store) {
    store = createDraftStorage(localStorage, SESSION_KEY, () => {
      if (typeof window !== 'undefined') window.dispatchEvent(new Event('bh-session-conflict'));
    });
    draftStores.set(localStorage, store);
  }
  return store;
}
/** Call only after the baker explicitly resumes or agrees to replace the local draft. */
export function acceptCurrentSessionStorage(): void {
  try { sessionStore().acceptCurrent(); } catch {}
}


export interface SessionData {
  confirmedSettings?: string[];
  version: 1;
  savedAt: number;
  tab: string;
  bakeType: string | null;
  bakeName?: string;
  /** Round 47 (3): the bake hour the automatic name was first shown with ("Pizza lunch" stays when the bake moves). */
  nameHour?: number;
  /** Round 47 (5): the flour step's page the baker was on. */
  flourView?: 'list' | 'catalogue' | 'blend' | null;
  styleKey: string | null;
  numItems: number;
  itemWeight: number;
  totalFlourTarget?: number;
  pizzaDiameter: number;
  /** Round 63 (item 5): a tray or pan pizza's inside tray size (cm) the dough was sized from; absent = the style's reference or the baker's own weight. */
  trayCm?: [number, number] | null;
  ovenType: string | null;
  ovenConstruction?: 'tabletop' | 'masonry' | 'home' | 'micro';
  mixerType: string | null;
  yeastType: string | null;
  kitchenTemp: number;
  humidity: string;
  fridgeTemp: number;
  waterSource?: 'room' | 'fridge' | 'tap' | 'measured';
  measuredWaterTemp?: number;
  waterMethod?: 'premelt' | 'direct';
  spiralIceConfirmed?: boolean;
  /** Undefined retains the automatic equipment recommendation. */
  mixingBatches?: number;
  mixerCapacityG?: number;
  resultNotes?: string;
  /** Round 101 (6): Simple's oven was picked with "Change" for this bake (Bake again keeps it). */
  simpleOvenChanged?: boolean;
  /** Bake again: the note from the bake this one repeats ("Last time: …"), kept until a new bake starts. */
  previousNote?: string;
  /** Round 63 (item 3): the rating of the bake this one repeats, shown with the note where Bake again starts. */
  previousRating?: number | null;
  /** Round 63 (item 3): the change the baker applied from last time's outcome, with the value it replaced ("Repeat exactly" restores it). */
  rebakeApplied?: { kitchenTemp?: number; hydration?: number | null } | null;
  containerCapacityLitres?: number;
  flourBlend: unknown;
  prefermentType: string;
  prefermentFlourPct: number | undefined;
  prefOffsetH: number;
  manualHydration: number | undefined;
  manualOil: number | undefined;
  manualSugar: number | undefined;
  manualSalt: number | undefined;
  targetDoughTemp: number | undefined;
  flourInFridge: boolean;
  measuredFlourTemp?: number;
  measuredPrefermentTemp?: number;
  addSeeds?: boolean;
  wastePct: number | undefined;
  priorityOverride: string | null | undefined;
  startTime?: number | null;
  timingOverrides?: TimingOverrides;
  execution?: BakeExecution;
  mixExecution?:MixExecution;
  /** Dough start of the plan in the last generated recipe (ms). Absent in sessions saved before Nov 2026. */
  acceptedStartTime?: number;
  /** First preparation (preferment, or the dough itself) of that accepted plan (ms). */
  acceptedPreparationAt?: number;
  /** Bake time of that accepted plan (ms). */
  acceptedEatTime?: number;
  /** Minutes of preheat added on the plan after a "more preheat" note (18 Nov 2026 retention round 3).
   *  Only the preheat moves; the dough's times do not (round 4). */
  preheatExtraMin?: number;
  /** The fridge-exit lead this bake keeps from the bake it was made again from (Bake again). */
  exitLead?: ExitLead;
  /** This plan's own fridge-exit lead, carried to the next Bake again. */
  planExitLead?: ExitLead;
  /** When this bake keeps the oven busy (preheat to last piece out, ms): two bakes on one device are
   *  compared with it (18 Nov 2026 retention round 3). */
  ovenFrom?: number;
  ovenTo?: number;
  /** Sourdough: the levain this dough takes (recipe.sourdough.starterGramsMid / Max), so another live bake
   *  sharing the jar can size one feed for both (sharedStarter.ts, 20 Nov 2026 round 7). */
  levainNeed?: { mid: number; max: number };
  starterFeedRecords?:StarterFeedRecord[];
  /** An overdue feed was answered; a validated replacement plan is still needed. */
  starterRecoveryPending?:boolean;
  eatTime: number | null;
  blocks: unknown[];
  recipeGenerated: boolean;
  /** Edited inputs must be validated before using generated instructions. */
  protocolStale?: boolean;
  /** A recorded mix or preferment left the rest of the plan without workable times; said in Preparation. */
  executionClash?: boolean;
  // Which defaulted steps were actually settled — by the baker or by their
  // profile — rather than walked past. Optional: sessions written before this
  // existed restore as settled, because their values WERE decisions at the
  // time and re-asking would be the same lie in the other direction.
  qtyChosen?: boolean;
  flourChosen?: boolean;
  customKitchenConfirmed?: boolean;
  prefermentChosen?: boolean;
  /** Round 45 (4): the preferment the baker tapped for this bake; only it becomes last time's preferment. */
  prefermentTapped?: string;
  // How far the baker advanced, per flow. Optional: snapshots written before
  // this field existed restore fine, they just fall back.
  activeStep?: number;
  advancedStep?: number;
  setupOverview?: boolean;
  highestStep?: number;
  advancedHighestStep?: number;
  activeTab: string;
  navigation?: BakeNavigationMemory;
  pizzaPartyTab?: string;
  sandwichParty?: SandwichSnapshot | null;
  modeChosen: boolean;
  awaitingRecipeChoice?: boolean;
  /** Custom was reached from the bake-time question: its bake-time step asks only that question, and a clash is asked once, when the recipe is created. */
  customBakeQuestion?: boolean;
  pizzaParty?: { qtys: Record<string, number>; bakedQtys?: Record<string, number>; shopTicks?: Record<string, boolean>; shopTickAmounts?: Record<string, number>; prepTicks?: string[] } | null;
  bakedDone?: boolean;
  /** Round 94: a draft (no recipe yet) the baker hid from home in My bakes; "Show on Home" clears it. */
  hiddenFromHome?: boolean;
  prefGoesInFridge?: boolean;
  /** Custom poolish storage chosen by the baker; absent means the planner chooses. */
  poolishStorage?: 'auto' | 'fridge' | 'room';
  /** Custom biga storage (21 Nov 2026, D1): 'cool' = a cool spot at about 18 °C; absent means 'auto' (fridge, cool spot only when no fridge plan fits). */
  bigaStorage?: 'auto' | 'fridge' | 'cool';
  /** Custom: baker's IDY % of flour for the (final) dough; the plan is timed to it (a poolish or biga's final dough too, round 7). */
  yeastPctOverride?: number;
  /** Custom fridge time (round 27, H2): the cold-retard target, 24/48/72 h; absent is Auto. Exclusive with yeastPctOverride. */
  fridgeTimeH?: number;
  /** Round 41 (2): a Simple bake whose dough was fine-tuned through the Recipe's "Adjust %". */
  fineTunedSimple?: boolean;
  /** Round 113: Customize was opened from a Simple recipe, whose plan rules (one trip to the fridge) stay. */
  simplePlanKept?: boolean;
  /** Round 9 (owner, 22 Nov 2026): the entered amounts whose night steps the baker chose to keep ("keep night steps for this
   * amount", never a plan). */
  entryNightKept?: { yeast?: number; pref?: { type: 'poolish' | 'biga'; pct: number } };
  /** Round 103: the knead and plan shape an entered yeast amount's plan was accepted with (app/utils/acceptedEntry.ts). */
  acceptedEntry?: { key: string; mix: number; shape?: number | { rtScale: number; room?: boolean; proof?: boolean; oneTrip?: boolean } };
  /** Round 113: the plan after a recorded step, what undo and a moved bake start from (app/utils/remainingPlan.ts). */
  remaining?: RemainingPlan;
  /** Custom poolish/biga: baker's preferment yeast, IDY % of the preferment flour; its window is timed to it (round 7). */
  prefYeastOverride?: { type: 'poolish' | 'biga'; pct: number };
  /** Custom levain: baker's starter % of flour; the bulk is timed to it. */
  starterPctOverride?: number;
  /** Levain without a baker %: the % the planner raised it to for this plan's bulk. */
  autoStarterPct?: number;
  /** Round 115: the plan has the longer warm bulk of a cool kitchen (coolBulkStretch). */
  longBulk?: boolean;
  starterEvents?: Array<Omit<StarterEvent, 'time'|'bellPeakTime'|'bellStartTime'> & {time:number;bellPeakTime?:number;bellStartTime?:number}>;
  starterState?: string;
  starterLocation?: string;
  planningMode?: string;
  lastFedTime?: number | null;
  knownPeakTime?: number | null;
  hasNotFedYet?: boolean;
  lastFedAge?: string | null;
  /** Simple sourdough: "Where is your starter now?" — part of this bake only. */
  simpleStarterAnswer?: 'counter' | 'fridge' | 'ready' | 'unknown' | null;
  feedRatio?: number;
  lastFeedRatio?: number;
  nextFeedRatio?: number;
  nextFeedRatioOverride?: number | null;
  ratioMode?: 'recommend' | 'keep';
  /** False preserves a known blocked/uncertain starter plan across resume. */
  starterTimingValid?: boolean;
  starterMature?: boolean;
  starterHasRye?: boolean;
  tang?: string;
  fridgeOutTime?: number | null;
  usingPeak2?: boolean;
  feed2Time?: number | null;
  starterFridgeInTime?: number | null;
  computedRecipe?: {
    enrichment?: RecipeEnrichment;
    flour: number;
    flourParts?: Array<{key:string;name:string;nameFr:string;grams:number;pct:number}>;
    /** Round 52 (A): the grams of each flour that went into the poolish or biga. */
    prefFlourParts?: number[];
    water: number;
    salt: number;
    oil: number;
    sugar: number;
    hydration: number;
    yeastGrams: number | null;
    coldH: number;
    rtH: number;
    hasPreferment?: boolean;
    totalIngredients?: { yeast?: number };
    timelineSteps?: Array<{ id: string; time: number; label: string }>;
    /** Round 66: the dough's hands-on steps as the plan times them (availabilityActions: id, start, end when it lasts),
     *  so another sourdough bake reads this bake's busy minutes, not the timeline's allowances (otherBakeHandsOnBlocks). */
    handsOn?: Array<{ id: string; at: number; end?: number }>;
    /** Round 61 (item 1): the dough's phases with their stage names, for Maestro on the finished bake (`maestroPhases`). */
    phases?: string;
  } | null;
}

export function normalizeMixingBatches(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 100 ? value : undefined;
}

export function normalizeFlourTarget(value: unknown): number | undefined {
  return typeof value==='number'&&Number.isFinite(value)&&value>=50&&value<=25000 ? Math.round(value) : undefined;
}

export function normalizeMixerCapacity(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value >= 100 && value <= 1000000 ? Math.round(value) : undefined;
}
export function normalizeResultNotes(value: unknown): string {
  return typeof value === 'string' ? value.slice(0, 2000) : '';
}

export function saveSession(data: Omit<SessionData, 'version' | 'savedAt'>): boolean {
  try {
    const payload: SessionData = { ...data, execution: normalizeBakeExecution(data.execution), mixExecution:normalizeMixExecution(data.mixExecution), starterFeedRecords:normalizeStarterFeedRecords(data.starterFeedRecords), starterRecoveryPending:data.starterRecoveryPending===true, timingOverrides: normalizeTimingOverrides(data.timingOverrides), sandwichParty: data.sandwichParty ? normalizeSandwichSnapshot(data.sandwichParty) : null, mixingBatches: normalizeMixingBatches(data.mixingBatches), mixerCapacityG: normalizeMixerCapacity(data.mixerCapacityG), resultNotes: normalizeResultNotes(data.resultNotes), previousNote: normalizeResultNotes(data.previousNote), version: 1, savedAt: Date.now() };
    return sessionStore().write(JSON.stringify(payload));
  } catch { return false; }
}

/** Round 94: hides the stored draft from home (or shows it again) without touching anything else, its save time included. */
export function setDraftHiddenFromHome(hidden: boolean): SessionData | null {
  try {
    const raw = sessionStore().read();
    if (!raw) return null;
    const data = JSON.parse(raw) as SessionData;
    if (data.version !== 1 || data.recipeGenerated) return null;
    if (hidden) data.hiddenFromHome = true; else delete data.hiddenFromHome;
    return sessionStore().write(JSON.stringify(data)) ? loadSession() : null;
  } catch { return null; }
}

export function loadSession(): SessionData | null {
  try {
    const raw = sessionStore().read();
    if (!raw) return null;
    const data = JSON.parse(raw) as SessionData;
    if (data.version !== 1) return null;
    return { ...data, execution: normalizeBakeExecution(data.execution), mixExecution:normalizeMixExecution(data.mixExecution), starterFeedRecords:normalizeStarterFeedRecords(data.starterFeedRecords), starterRecoveryPending:data.starterRecoveryPending===true, timingOverrides: normalizeTimingOverrides(data.timingOverrides), sandwichParty: data.sandwichParty ? normalizeSandwichSnapshot(data.sandwichParty) : null, mixingBatches: normalizeMixingBatches(data.mixingBatches), mixerCapacityG: normalizeMixerCapacity(data.mixerCapacityG), resultNotes: normalizeResultNotes(data.resultNotes), previousNote: normalizeResultNotes(data.previousNote) };
  } catch { return null; }
}

export function clearSession(): boolean {
  try { return sessionStore().clear(); } catch { return false; }
}


// ── Intention d'authentification ──────────────────────────────
// sessionStorage, pas un ref : signInWithOAuth quitte réellement la page
// (Google, puis /auth/callback, puis retour). Un ref meurt avec React, donc
// le baker revenait connecté et rien ne reprenait ce qu'il avait demandé.
// sessionStorage se vide à la fermeture de l'onglet — aucun résidu.
const AUTH_INTENT_KEY = 'bh_auth_intent';
export type AuthIntent = 'save' | 'share';

export function stashAuthIntent(intent: AuthIntent) {
  try { window.sessionStorage.setItem(AUTH_INTENT_KEY, intent); } catch { /* mode privé */ }
}
export function readAuthIntent(): AuthIntent | null {
  try {
    const v = window.sessionStorage.getItem(AUTH_INTENT_KEY);
    return v === 'save' || v === 'share' ? v : null;
  } catch { return null; }
}
export function clearAuthIntent() {
  try { window.sessionStorage.removeItem(AUTH_INTENT_KEY); } catch { /* mode privé */ }
}

export function serializeStarterEvents(events: StarterEvent[]): NonNullable<SessionData['starterEvents']> {
  return events.map(event => ({...event, time:event.time.getTime(), bellPeakTime:event.bellPeakTime?.getTime(), bellStartTime:event.bellStartTime?.getTime()}));
}
export function restoreStarterEvents(events: SessionData['starterEvents'], offsetMs = 0): StarterEvent[] {
  return (events ?? []).filter(event => Number.isFinite(event.time)).map(event => ({...event, time:new Date(event.time + offsetMs), bellPeakTime:event.bellPeakTime == null ? undefined : new Date(event.bellPeakTime + offsetMs), bellStartTime:event.bellStartTime == null ? undefined : new Date(event.bellStartTime + offsetMs)}));
}

// One recoverable previous bake, persisted across reloads on this device.
const PREVIOUS_BAKE_KEY = 'bh_previous_bake_v1';
const PROGRESS_KEYS = ['bh_shop_ticks_v1', 'bh_shop_tick_amounts_v1', 'bh_prep_ticks_v1', 'bh_guide_done_v1'];
export function hasPreviousBake(): boolean {
  try { return !!localStorage.getItem(PREVIOUS_BAKE_KEY); } catch { return false; }
}
export function preservePreviousBake(): boolean {
  try {
    const store = sessionStore();
    if (!store.isCurrent()) return false;
    const session = store.read();
    if (!session) return true; // A second click must not erase the recovery copy.
    const snapshot=JSON.parse(session) as SessionData;
    snapshot.pizzaParty={...snapshot.pizzaParty,qtys:snapshot.pizzaParty?.qtys ?? {},shopTicks:JSON.parse(localStorage.getItem('bh_shop_ticks_v1') ?? '{}'),shopTickAmounts:JSON.parse(localStorage.getItem('bh_shop_tick_amounts_v1') ?? '{}'),prepTicks:JSON.parse(localStorage.getItem('bh_prep_ticks_v1') ?? '[]')};
    if (!archiveLocalBake(snapshot)) return false;
    const progress = Object.fromEntries(PROGRESS_KEYS.map(key => [key, localStorage.getItem(key)]));
    localStorage.setItem(PREVIOUS_BAKE_KEY, JSON.stringify({session, progress}));
    return true;
  } catch { return false; }
}
export function restorePreviousBake(): SessionData | null {
  try {
    const raw = localStorage.getItem(PREVIOUS_BAKE_KEY);
    if (!raw) return null;
    const backup = JSON.parse(raw);
    const data = JSON.parse(backup.session) as SessionData;
    if (data.version !== 1 || !data.bakeType) return null;
    if (!sessionStore().write(backup.session)) return null;
    for (const key of PROGRESS_KEYS) {
      const value = backup.progress?.[key];
      if (typeof value === 'string') localStorage.setItem(key, value);
      else localStorage.removeItem(key);
    }
    localStorage.removeItem(PREVIOUS_BAKE_KEY);
    return data;
  } catch { return null; }
}

// Independent snapshots: switching bakes never evicts earlier recovery copies.
/** `home` (round 113): an unfinished plan set aside when another bake was opened: Home keeps offering it ('shown') until it
 *  is continued, or hidden from My bakes ('hidden'). */
export interface LocalBake { id: string; session: SessionData; home?: 'shown' | 'hidden' }
const LOCAL_BAKES_KEY = 'bh_local_bakes_v1';
export function localBakes(): LocalBake[] {
  try { const value = JSON.parse(localStorage.getItem(LOCAL_BAKES_KEY) ?? '[]'); const rows: LocalBake[] = Array.isArray(value) ? value.filter(row=>row?.id && row.session?.version===1) : [];
    const backup=localStorage.getItem(PREVIOUS_BAKE_KEY);
    if(backup) { const session=JSON.parse(JSON.parse(backup).session); if(session?.version===1 && !rows.some(row=>JSON.stringify({...row.session,savedAt:0})===JSON.stringify({...session,savedAt:0}))) rows.push({id:'previous-bake',session}); }
    return rows; } catch { return []; }
}
/** One bake as My bakes names it: the same bake saved twice while switching (the screen's copy and the stored draft,
 *  round 29 polish: "EARLIER PLANS: New York pizza 4×320 g" listed twice) is one row. */
export function localBakeIdentity(s: Pick<SessionData,'bakeType'|'styleKey'|'numItems'|'itemWeight'|'eatTime'|'bakeName'>): string {
  return JSON.stringify([s.bakeType ?? null, s.styleKey ?? null, s.numItems ?? null, s.itemWeight ?? null, s.eatTime ?? null, s.bakeName?.trim() || null]);
}
/** The device's earlier plans, one row per bake (the newest copy). */
export function listedLocalBakes(): LocalBake[] {
  const rows = localBakes(), newest = new Map<string, LocalBake>();
  for (const row of rows) {
    const key = localBakeIdentity(row.session), seen = newest.get(key);
    if (!seen || (row.session.savedAt ?? 0) > (seen.session.savedAt ?? 0)) newest.set(key, row);
  }
  return rows.filter(row => newest.get(localBakeIdentity(row.session)) === row);
}
/** The unfinished plan Home offers beside the bakes when the stored draft is another bake (round 113, p8 F3: opening a bake
 *  moved the draft to "Earlier plans"): the one set aside last. */
export function keptDraft(): LocalBake | null {
  return localBakes().filter(row => row.home && !row.session.recipeGenerated && !!row.session.bakeType)
    .sort((a, b) => (b.session.savedAt ?? 0) - (a.session.savedAt ?? 0))[0] ?? null;
}
/** Shows or hides a kept draft on Home. */
export function markKeptDraft(id: string, home: 'shown' | 'hidden'): void {
  try {
    const rows = localBakes(), row = rows.find(item => item.id === id);
    if (!row) return;
    row.home = home;
    localStorage.setItem(LOCAL_BAKES_KEY, JSON.stringify(rows));
  } catch {}
}
/** The plan was continued and is the draft again: its kept copy goes. */
export function dropKeptDraft(session: SessionData): void {
  try {
    const rows = localBakes(), key = localBakeIdentity(session), left = rows.filter(row => !(row.home && localBakeIdentity(row.session) === key));
    if (left.length !== rows.length) localStorage.setItem(LOCAL_BAKES_KEY, JSON.stringify(left));
  } catch {}
}
export function archiveLocalBake(data: SessionData, keepOnHome = false): boolean {
  if (!data.bakeType || (!data.styleKey && !Object.keys(data.pizzaParty?.qtys ?? {}).length && !data.sandwichParty?.familyId)) return true;
  try {
    const rows=localBakes();
    const content=JSON.stringify({...data,savedAt:0});
    const keep=keepOnHome&&!data.recipeGenerated&&!!data.styleKey&&!data.hiddenFromHome;
    const same=rows.find(row=>JSON.stringify({...row.session,savedAt:0})===content);
    if(same&&(!keep||same.home==='shown')) return true;
    // One kept copy per plan: the screen's and the stored draft's are the same plan.
    if(keep) for(const row of rows) if(row.home&&localBakeIdentity(row.session)===localBakeIdentity(data)) delete row.home;
    if(same) same.home='shown'; else rows.unshift({id:crypto.randomUUID(),session:data,...(keep?{home:'shown' as const}:{})});
    localStorage.setItem(LOCAL_BAKES_KEY,JSON.stringify(rows));
    return true;
  } catch { return false; }
}

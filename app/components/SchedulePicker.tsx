'use client';
import PageCover from './PageCover';
import OpensHere, { Tick } from './Chevron';
import { SOFT_RISE_STYLES, softRiseCut, softRiseWords } from '../utils/softRise';
import { StepSign } from './StepSign';
import { prefermentLimitLine } from '../utils/prefermentLimit';
import {starterFeedLabelFor} from '../utils/starterBuild';
import { ASLEEP, WEEKDAY_DAYTIMES, busyShadeLabel, busyWhen, busyKind, hoursRange } from '../utils/busyWords';
import { shortestHours } from '../utils/styleSpeed';
import { BREAD_FERMENTATION_DEFAULTS, getBreadProtocol, breadActiveCookMinutes } from '../utils/breadProfiles';
import { breadOvenQuestion, trayShapeTitle } from '../utils/breadNames';
import { ovenClash, ovenBusyClause, ovenUseEnd, type OvenUse } from '../utils/ovenWindow';
import { loadProfile, updateProfile, DEFAULT_BLOCKERS, loadCustomBusy, saveCustomBusy, type StandardBlocker, type CustomBusyTime } from '../lib/profile';
import { formatClock, formatBakeDateTime, enDateTag } from '../utils/units';
import { useState, useMemo, useEffect, useRef, useId, useCallback } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { computePreMixStretchFactor, computeStarterPeakMs, mixNearPeak, planIntermediateFeeds, preMixRiseH, restStretchFactor, type FirstFeedTakeOut } from '../utils/starterPeak';
import { peakAround, peakNote } from '../utils/peakTime';
import { starterStepShownTime, inventedStarterHistory, withStarterTakeOut, mixSharesJarFeed, type JarFeed } from '../utils/sharedStarter';
import { setBriocheFridge, divisionMinutesFor, withFirstRiseFloor, withScheduleMemo, briocheRiseShare, EVENING_BRIOCHE, commercialFirstRiseH, withUsualShaping, coolBulkStretch, referenceStarterPct, COOL_BULK_FROM_C, OVERNIGHT_SHAPED_COLD_MAX_H, overnightStarterPcts, OVERNIGHT_RISE_MAX_C, type AvailabilityBlock, type EnteredYeastTiming, type PlanLadder, type PlanShape, type ScheduleResult, enteredYeastTiming, starterBulkFactor as starterBulkFactorFor, raisedStarterPcts, fridgeTimeTiming, fridgeTimeOffered, hoursLabel, requiredPrefWarmupH, requiredPrefCooldownH, findScheduleRepair, buildSchedule, REQUIRED_COLD_MIN_HOURS, fermentationBudget, sourdoughBulkH, sameDayLevainWindowH, bakeFromFridgeOption, shortWarmupOption, BAKE_FROM_FRIDGE_STYLES, fridgeSpellCount } from '../utils';
import { formatCountdown, formatDuration } from '../utils/duration';
import { earliestQuarterStart, quarterStartNoEarlier, dayClock } from '../utils/startNotice';
import { getPrefOptH, getPrefPeakH_RT, getStarterTroughH, getStarterFridgeWarmupH } from './FermentChart';
import FermentationReadiness from './FermentationReadiness';
import ScheduleTimeline from './ScheduleTimeline';
import ScheduleTimeSlider from './ScheduleTimeSlider';
import ScheduleClockInput from './ScheduleClockInput';
import ScheduleKeyTimings, {type KeyTimingAnchor} from './ScheduleKeyTimings';
import {assessScheduleDraft, type DraftBuildCache} from '../utils/scheduleDraft';
import { buildBakeLine, sharedScale, busyStepsLine, type BakeLineModel } from '../utils/bakeLine';
import { BakeLineMini } from './BakeLine';
import { keyPlanEvents } from '../utils/planCalendar';
import {recommendRipePoolish, ripenFixedPoolish, ripenPoolish, type PoolishPeakCheck} from '../utils/poolishRipeness';
import { uncovered, bakerHours, type EntryPlan } from '../utils/yeastEntry';
import {prefermentConditioningAction,withNightRule,proposeScheduleEdit, validateScheduleCandidate, findFixedBakeSchedule, recommendPreferment, laterBakeAlternative, scheduleEditSlots, type EditInput, type EditTimes} from '../utils/scheduleEdit';
import { busyHit, stepCovered, suggestedBakeInNight, laterBakePreferred, isDeepNight, isQuickAction, withMainEdges, isOvernightPreparation, newNightHandsOn, planActions, blockClock, chronologicalBlocks, personBlocksForBake, customBlocksForBake, repeatingBusyLabels, recurringBlockEntries, selectedAvailabilityCount, foldActionLabel, isTimeBlocked, starterBusyBlocks, isOtherBakeBlock, findAvailabilityConflicts, getFinalFridgeRemoval, isFridgeRemovalCovered, type AvailabilityAction } from '../utils/scheduleAvailability';
import { kneadMinFor, bigaWindow, bigaCoolOffered, type BigaStorage, type MixerType } from '../data';
import { prefermentYeastTiming, prefermentYeastStorages, prefermentMassG, type FlourPreferment } from '../utils/prefermentYeast';
import type {BakeExecution} from '../utils/bakeExecution';
import { normalizeTimingOverrides, type TimingOverrides } from '../utils/timingOverrides';
import { BLOCKER_SHAPED, bedtimeBlock, BULK_RETARD_COOL_C, BULK_RETARD_COOL_SHARE, BULK_RETARD_MIN_SHARE, bulkRetardMinShare, OVERNIGHT_FROM_H, eveningBeforeReachH, shapeAllowed } from '../utils/planShapes';
import { applyEnabled, runApply, warnRefusedApply, STALE_DRAFT_REASON } from '../utils/applyGate';

export function BatchRepairNotice({isFr, numItems, itemWeight, mixerCapacityG, wastePct = 0, onEditQuantity}: {isFr:boolean;numItems:number;itemWeight?:number;mixerCapacityG?:number;wastePct?:number;onEditQuantity?:()=>void}) {
  const oneLoad = itemWeight && mixerCapacityG ? Math.min(numItems, Math.floor(mixerCapacityG / (itemWeight * (1 + Math.max(0,wastePct) / 100)))) : 0;
  return <div>
    <p>{isFr ? 'Ce planning ne gère pas les pétrissées qui se chevauchent avec les gestes des premières. Augmenter artificiellement la capacité du pétrin ne résout pas cette limite.' : 'This planner does not support mixer loads overlapping the handling of earlier batches. Increasing the stated mixer capacity does not resolve this limit.'}</p>
    {oneLoad > 0 && oneLoad < numItems && <p>{isFr ? `Essayez une fournée de ${oneLoad} pièces de ${itemWeight} g : une seule pétrissée, marge de perte comprise, tient dans votre capacité de ${mixerCapacityG} g. Le planning sera recalculé avec vos horaires.` : `Try a bake of ${oneLoad} pieces at ${itemWeight} g: one load, including any mixing-loss allowance, fits your ${mixerCapacityG} g capacity. The planner will recheck your timings.`}</p>}
    {onEditQuantity && <button type="button" className="bh-back-action" onClick={onEditQuantity}>{isFr ? 'Réduire ma quantité' : 'Reduce my quantity'}</button>}
  </div>;
}

export type StarterEventKind =
  | 'last_fed'
  | 'refresh'
  | 'intermediate_refresh'
  | 'pre_mix'
  | 'fridge_in'
  | 'fridge_out'
  | 'known_peak'
  ;

export interface StarterEvent {
  kind: StarterEventKind;
  /** Ratio prescribed for this particular planned feed, retained on resume. */
  feedingRatio?: 1 | 2 | 4 | 5 | 10;
  time: Date;
  isPast: boolean;
  isActive: boolean;
  isDraggable: boolean;
  label: string;
  cardTimeFormat: 'relative' | 'absolute';
  cardNote?: string;
  bellStyle: 'none' | 'solid' | 'dotted' | 'historical_dotted';
  bellPeakTime?: Date;
  bellStartTime?: Date;
  /** Round 148: a feed given again, a third larger than the plan's: the grams the step asked for. */
  made?: { seed: number; flour: number };
  bellSigmaScale: number;
  hasFridgePhase?: boolean;
  /** Time was derived from a vague chip ("2–3 days ago") — card shows ≈ */
  timeIsEstimate?: boolean;
  /** Simple "Your starter" answer: the last feed is our assumption, never shown as a fact. */
  assumed?: boolean;
  historicalStorage?: boolean;
}

/** Raw commercial start-window bounds, before the solver clips to now.
 * Shared by solving and display so restored plans retain identical guidance.
 */
/** Longest plan for an enriched dough with its required cold rest (hours). */
export const ENRICHED_OVERNIGHT_MAX_H = 16;

/** Weekday dinners (round 26, B2): with busy times, a lean cold-retarded dough may be mixed the evening before and
 *  kept in the fridge through the working day (mix about 6pm, bake about 7:30–8pm the next evening: 26–27 h). The
 *  readiness window then reaches back to `OVERNIGHT_FROM_H`, never more than twice the style's cold plus its room
 *  time (fougasse 18 h). Only with busy times, so a plan with none is planned exactly as before; the search still
 *  tries every start of the style's own window first (nearest the target), so this only adds plans where none fit.
 *  Not for enriched doughs (their own overnight limit, `ENRICHED_OVERNIGHT_MAX_H`), room-temperature-only styles
 *  (Roman tray, pan pizza, rye: no cold phase in any of the three engines) or rye breads (rye shortens the useful
 *  fermentation). Direct doughs only: a poolish or biga keeps its own windows (round 26 CI: a baguette poolish moved
 *  from 7:00 to the night before). Sources: King Arthur's focaccia, refrigerated 12–72 h; Bouabsa's baguette, about 21 h in the fridge
 *  between a short bulk and the shaping. */
export { OVERNIGHT_FROM_H };
/** Round 27 (T1): a room-temperature style with an optional overnight cold reaches back as a cold-retarded one does.
 *  Round 54: the plan-shape table's 'eveningBefore' row (app/utils/planShapes.ts). */
export const overnightReachH = eveningBeforeReachH;
export function commercialReadinessWindow({ coldH, preferredColdH, rtH, minTotalFermH, coldHRequired, optionalColdH,
  flourStrength, kitchenTemp, preheatMin, totalWindowH, styleKey, busy = false, evening = false,
}: { coldH: number; preferredColdH?: number; rtH: number; minTotalFermH?: number; coldHRequired?: boolean; optionalColdH?: number;
  flourStrength: number; kitchenTemp: number; preheatMin: number; totalWindowH: number;
  /** With `busy` (the baker has busy times), the weekday-dinner reach (round 26, `overnightReachH`). */
  styleKey?: string; busy?: boolean;
  /** The plan judged is a brioche shaped the evening before; the search itself keeps its own reach (a wider search
   *  gave warm kitchens a loaf shaped at night that over-rose). */
  evening?: boolean;
}): { from: number; to: number } {
  const ftm = Math.max(0.5, Math.min(2.0, flourStrength));
  const scaledColdH = Math.round(coldH * ftm);
  const preferred = Math.round((preferredColdH ?? coldH) * ftm);
  const minimumRT = (kitchenTemp >= 28 ? 0.5 : 1.5) + 1 + preheatMin / 60;
  const expectedColdH = scaledColdH === 0 ? 0
    : totalWindowH >= preferred + minimumRT ? preferred
      : totalWindowH >= scaledColdH + minimumRT ? scaledColdH
        : totalWindowH > minimumRT ? totalWindowH - minimumRT : 0;
  const hasCold = expectedColdH > 0;
  const plateau = hasCold ? Math.round(coldH * .35 * flourStrength) : Math.round(rtH * .75);
  return {
    // Enriched doughs retard overnight: mixed in the evening, shaped before bed and
    // baked in the morning is the usual home schedule, so their plans may run to
    // ENRICHED_OVERNIGHT_MAX_H instead of stopping at the short sweet spot.
    // Round 27 (T1): with busy times, a room-temperature style with an optional overnight cold reaches back to the
    // evening before (its plan beyond the room window takes the cold, buildSchedule's overnightColdH).
    from: hasCold ? Math.min(72, Math.max(coldH + rtH + plateau, coldHRequired ? (evening ? EVENING_BRIOCHE.reachH : ENRICHED_OVERNIGHT_MAX_H) : 0, busy ? overnightReachH(styleKey, { coldH, rtH, coldHRequired }) ?? 0 : 0))
      : busy && optionalColdH ? Math.max(rtH + plateau, overnightReachH(styleKey, { coldH, rtH, coldHRequired, optionalColdH }) ?? 0) : rtH + plateau,
    to: minTotalFermH ?? minimumRT + 1,
  };
}

interface SourdoughSolverResult {
  usingPeak2:           boolean;
  hasFutureFeedPath:    boolean;
  starterPillState:     'green' | 'yellow' | 'red';
  driftNote:            string | null;
  starterRefeedTime:    Date | null;
  starterStateNote:     string | null;
  fridgeSuggestion:     string | null;
  suggestedFridgeOutTime: Date | null;
  suggestedFridgePeakTime: Date | null;
  showFridgeComparison: boolean;
  adjPeakHValue:        number | null;
  sourdoughSweetFrom:   number | null;
  sourdoughSweetTo:     number | null;
  starterIsDepletedAt:  Date | null;
  windowTooShort:       boolean;
  planConstrained:      boolean;
  suggestedBakeTime:    Date | null;
  feed2Time:            Date | null;
  feedTime:             Date | null;
  fridgeOutTime:        Date | null;
  fridgeFeedTime:       Date | null;
  // Computed FermentChart props
  starterFeedTime:      Date | null;
  starterFeed2Time:     Date | null;
  starterKnownPeakTime: Date | null;
  starterRedPill:       boolean;
  starterFeed2OutOfZone: boolean;
  comparisonFridgeOutTime: Date | null;
  comparisonFridgePeakTime: Date | null;
  starterFridgeInTime:  Date | null;
  peakTime:             Date | null;
  starterIntermediateFeeds: Date[];
  isFridgeHoldPath:        boolean;
  fridgeHoldRefreshTime:   Date | null;
  fridgeHoldInTime:        Date | null;
  fridgeHoldOutTime:       Date | null;
  preMixStretchFactor:     number;
  refreshStretchFactor:    number;
  planExplanation:         string | null;
  starterEvents:           StarterEvent[];
  recommendedNextFeedRatio: 1 | 2 | 4 | 5 | 10 | null;
}

/**
 * Return a mix time that is strictly in the future and strictly before bake.
 * A stale saved mix may be before `now`, while a very short or already-past
 * bake window may have no executable slot at all. Returning null for the
 * latter lets the caller show a blocker instead of emitting a past schedule.
 */
export function futureMixBeforeBake(
  proposed: Date,
  bakeTime: Date,
  now: Date = new Date(),
): Date | null {
  const proposedMs = proposed.getTime();
  const bakeMs = bakeTime.getTime();
  const nowMs = now.getTime();
  if (![proposedMs, bakeMs, nowMs].every(Number.isFinite)) return null;
  if (bakeMs <= nowMs) return null;

  const firstFutureSlotMs = Math.ceil((nowMs + 15 * 60000) / (15 * 60000)) * (15 * 60000);
  const candidateMs = proposedMs > nowMs ? proposedMs : firstFutureSlotMs;
  if (candidateMs >= bakeMs) return null;
  return new Date(candidateMs);
}

/** Keep an unworkable selected preferment visible, but do not call it a usable plan. */
export function solverNotificationAlreadySynced(last: {s: number; e: number} | null, next: {s: number; e: number}, parent: {s: number; e: number | undefined}): boolean {
  return !!last && last.s === next.s && last.e === next.e && parent.s === next.s && parent.e === next.e;
}

export function commercialPrefermentPlanValid({type, inFridge, mixTime, bakeTime, offsetHours, blocks, now = new Date(), alreadyStarted = false, mixCompleted = false}: {
  type: string; inFridge: boolean; mixTime: Date; bakeTime: Date; offsetHours: number;
  blocks: AvailabilityBlock[]; now?: Date; alreadyStarted?: boolean; mixCompleted?:boolean;
}): boolean {
  if (type !== 'poolish' && type !== 'biga') return true;
  const mix = +mixTime, bake = +bakeTime, prep = mix - offsetHours * 3600000;
  const minimum = type === 'biga' ? 12 : inFridge ? 3 : 1;
  if (![mix, bake, prep, offsetHours].every(Number.isFinite) || offsetHours < minimum || prep >= mix || mix >= bake) return false;
  if (!alreadyStarted && prep < +now - 60000) return false;
  if(mixCompleted)return true;
  return !blocks.some(block=>{
    // Round 61e (item 3): a cover follows its step within the busy time (stepCovered).
    const busy=(id:string,at:number)=>at>=+block.from&&at<+block.to&&
      !block.coveredActions?.some(action=>action.id===id&&action.at===at)&&!stepCovered([block],{id,at:new Date(at)});
    return busy('mix',mix)||(!alreadyStarted&&busy('preferment',prep));
  });
}

/** Reuse the solver's peak-use band; an observed peak cannot move with the bake date.
 * The starter's readiness is the starter's: the dough's flour never widens it (21 Nov 2026). */
export function knownPeakMixUsable(mixTime: Date, peakTime: Date, peakRiseH: number): boolean {
  const gapH = (+mixTime - +peakTime) / 3600000;
  if (![gapH, peakRiseH].every(Number.isFinite) || peakRiseH <= 0) return false;
  const tolerance = Math.max(1, Math.min(3, peakRiseH * 0.15));
  return gapH >= -tolerance - 0.5 && gapH <= tolerance;
}

interface DerivedStarterState {
  peakTime: Date | null;
  feedTime: Date | null;
  fridgeOut: Date | null;
  suggestedFridgeOut: Date | null;
  suggestedFridgePeak: Date | null;
  showFridgeComparison: boolean;
  fridgeSuggestion: string | null;
  starterIsDepletedAt: Date | null;
  starterRefeedTime: Date | null;
  starterStateNote: string | null;
  adjPeakH: number;
  /** Round 62: a counter starter days before the bake, its depletion judged at its first planned feed (no feed now). */
  depletionDeferred?: boolean;
}

interface WarmupInputs {targetDoughTemp?:number; prefermentFlourPct?:number; doughMassG?:number; hydrationPct?:number; flourTempC?:number}
interface SchedulePickerProps extends WarmupInputs {
  inputsOnly?: boolean;
  /** Round 56: a sourdough plan search is running in slices (true) or has applied its plan (false). */
  onPlanSearchingChange?: (searching: boolean) => void;
  startTime: Date;
  eatTime: Date | null;
  blocks: AvailabilityBlock[];
  preheatMin: number;
  /** The previous plan's fridge-exit lead (Bake again), or a baker-entered yeast's fit (buildSchedule exitLeadMin, PlanShape). */
  exitLeadMin?: PlanShape;
  /** One-trip ladder scope for every plan this picker builds (buildSchedule planLadder): 'all' for a
   *  Simple bake, 'hot' in Custom. */
  planLadder?: PlanLadder;
  /** Minutes of preheat the baker added on the plan (only the Preheat step moves). */
  preheatExtraMin?: number;
  /** Other bakes under way in the same oven (only with two live bakes): the "Before your recipe"
   *  sheet names their oven time with the clash, and its suggestions avoid it (round 4). */
  /** A bake time the page offers in one tap (round 131): taken as if the baker had picked it. */
  askBake?: number | null;
  /** Round 157: the later bedtime offered beside a brioche's short rise was accepted on the page. */
  askBed?: boolean;
  onBakeAsked?: () => void;
  ovenShare?: {others: OvenUse[]; leadMin: number; busyMin: number; ovenType: string | null};
  /** The baker kept a bake time that shares the oven: the page asks nothing more about it. */
  onOvenKept?: (bakeMs: number) => void;
  /** Round 72 (9): when a bake at this time is eaten ("Slice ~2:00pm", a party's "last ~8:10pm"), for the sheet's options. */
  servedAt?: (bakeMs: number) => string | null;
  mixerType?: MixerType;
  numItems?: number;
  mixingBatches?: number;
  mixerCapacityG?: number;
  itemWeight?: number;
  wastePct?: number;
  onEditQuantity?: () => void;
  confirmedPlan?: boolean;
  timingOverrides?: TimingOverrides;
  styleKey: string;
  kitchenTemp: number;
  schedule?: ScheduleResult | null;
  onChange: (startTime: Date, eatTime: Date, blocks: AvailabilityBlock[], options?: { preservePlan: boolean; timingOverrides?: TimingOverrides; prefOffsetHours?: number; prefInFridge?: boolean; starterRecoveryResolved?:boolean; starterPlan?: {events:StarterEvent[];fridgeOutTime:Date|null;usingPeak2:boolean;feed2Time:Date|null;starterFridgeInTime:Date|null} }) => void;
  bakeType?: 'pizza' | 'bread';
  isSourdough?: boolean;
  onFeedTimeChange?: (t: Date | null) => void;
  onStarterEventsChange?: (events: StarterEvent[]) => void;
  savedStarterEvents?: StarterEvent[];
  prefermentType?: string;
  onPrefermentValidityChange?: (valid: boolean) => void;
  onScheduleValidityChange?: (valid: boolean) => void;
  /** Simple only: true while the one decision card awaits the baker's choice. */
  /** Round 70 (6): with the number of steps that clash, for the bake-time preview line. */
  onSimpleDecisionChange?: (pending: boolean, clashes?: number, earliest?: number, what?: string) => void;
  /** Bake-time question: a clash is answered once, in a sheet opened by Create my recipe (or the edit's return). */
  decisionSheet?: boolean;
  /** On the Recipe's plan: only the editor for this step, "Update recipe" to apply; onClose when it closes. */
  /** Round 145: the photo the bake-time question sits on (the oven's). */
  cover?: string;
  planInline?: { focus: 'mix' | 'pref'; applyLabel: string; onClose: () => void };
  /** Whether the baker has answered the starter's place and activity; unanswered shows no choice. */
  starterLocationAnswered?: boolean;
  starterMatureAnswered?: boolean;
  onDecisionSheetClose?: () => void;
  /** "Back to the bake time": opens it when the sheet sits over another screen (round 9 S5); else closes. */
  onDecisionSheetBack?: () => void;
  onPrefOffsetChange?: (h: number) => void;
  onPrefGoesInFridgeChange?: (inFridge: boolean) => void;
  /** Custom only: the baker's poolish storage. 'auto' lets the planner compare both. */
  poolishStorage?: 'auto' | 'fridge' | 'room';
  /** Custom only: the baker's biga storage (D1). 'auto' keeps the fridge and uses a cool spot (18 °C) only when no fridge plan fits, in a kitchen ≤ 20 °C. */
  bigaStorage?: BigaStorage;
  /** Recipe test: does this poolish, with the yeast the recipe gives it, still peak near the mix? (absent: no ripeness levers) */
  poolishPeakAtMix?: PoolishPeakCheck;
  /** Custom: the baker's IDY % of flour for the (final) dough. The plan's mix-to-bake is timed to it (with a poolish or biga too, round 7). */
  yeastPctOverride?: number;
  /** Custom, poolish/biga: the baker's preferment yeast, IDY % of the preferment flour. The preferment window is timed to it (round 7). */
  prefYeastPctOverride?: number;
  /** Round 15 (O2): the page's Use/Keep line for an entered amount's night steps, shown in the editor too. */
  entryNightNode?: React.ReactNode;
  /** Round 11: the plan an entered amount gets (yeastEntry `entryPlan`, the builder the page's night line reads), for
   * these busy times and this bake; the picker applies it as found so the line, Recipe and Preparation name one plan. */
  planEntry?: (blocks: AvailabilityBlock[], bake: Date) => EntryPlan | null;
  /** Round 11: the entered dough yeast's timing as the page reads it (yeastEntry `entryTiming`), so the picker's window
   * is the one the plan was found in. Absent: the picker's own read. */
  entryTimingFor?: (blocks: AvailabilityBlock[], bake: Date) => EnteredYeastTiming | null;
  /** True after an explicit method/amount change; the picker replans, then calls onReplanHandled. */
  replanPending?: boolean;
  /** Custom, direct dough: drop the baker's yeast amount and plan with the calculated one. */
  onUseCalculatedYeast?: () => void;
  /** Round 37 (13): a faster style of the same family whose shortest plan fits before the requested bake. */
  /** `note`: what the count becomes when a tray replaces round pizzas (round 142). */
  fasterStyle?: { key: string; name: string; note?: string } | null;
  /** Round 122 (p3): a made preferment fixes the quantity: one line says so where the baker looked for it. */
  madeForLine?: string;
  onFasterStyle?: (key: string) => void;
  /** The baker's entered yeast amount in their own yeast (% of flour), for copy; absent without one. */
  enteredYeastShownPct?: number;
  /** Rendered right under the bake date and time (the kitchen question). */
  afterBakeInput?: React.ReactNode;
  /** 'starter' renders only the starter questions; 'plan' everything else; 'all' both. */
  schedulerSection?: 'all' | 'starter' | 'plan';
  /** Levain: bulk multiplier for a baker-chosen starter % (starterBulkFactor); 1 by default. */
  starterBulkFactor?: number;
  /** Round 115: the plan has the longer warm bulk of a cool kitchen (coolBulkStretch); `starterBulkFactor` includes it. */
  longBulk?: boolean;
  onLongBulkChange?: (long: boolean) => void;
  /** Levain: the % the planner raised the inoculation to for this plan (null: the default). */
  autoStarterPct?: number | null;
  /** The planner raised (a %) or restored (null) the levain inoculation with the plan it commits. */
  onAutoStarterPctChange?: (pct: number | null) => void;
  /** Feeds were recorded on this plan (18 Nov 2026 retention): the displayed starter plan is kept as
   *  recorded and judged as shown (validateKeptStarterPlan) instead of re-derived from the starter answers. */
  keptStarterPlan?: boolean;
  /** The levain was built for the planner's raised %: every re-plan keeps it (never back to the default). */
  holdStarterPct?: boolean;
  /** Present only when the planner may raise the levain % (no baker-entered %): whether
   *  every planned feed, with these ratios, can build that amount (raisedLevainFits). */
  canRaiseStarterPct?: (pct: number, feedRatios: number[]) => boolean;
  /** Custom's fridge time (round 27, H2): the cold-retard target in hours; null/undefined is Auto (unchanged). */
  fridgeTimeH?: number | null;
  /** Other live bakes' hands-on times, busy for a new bake (round 27, H4); empty with one bake (rule B). */
  otherBakeBusy?: AvailabilityBlock[];
  /** Round 66 (T2, one jar): other live sourdough bakes' pre-mix feeds still ahead on this device. The starter search
   *  prefers a plan whose levain comes from one of them (sharedJarPlanG). Empty with no other sourdough bake (rule B). */
  jarFeeds?: readonly JarFeed[];
  /** Simple sourdough: the answer from the "Your starter" screen. The page turns it
   *  into starter state (location, last feed, ready now); the picker only hides the
   *  inferred last feed, which the baker never told us. */
  simpleStarterAnswer?: 'counter' | 'fridge' | 'ready' | 'unknown' | null;
  onReplanHandled?: () => void;
  onFridgeOutTimeChange?: (t: Date | null) => void;
  onUsingPeak2Change?: (v: boolean) => void;
  onFeed2TimeChange?: (t: Date | null) => void;
  onStarterFridgeInTimeChange?: (t: Date | null) => void;
  onStarterStateChange?: (s: StarterState) => void;
  starterLocation?: 'rt' | 'fridge';
  planningMode?: 'last_fed' | 'know_peak';
  lastFedTime?: Date | null;
  knownPeakTime?: Date | null;
  /** Round 149 (owner, 1 Jan 2027; Erik: shown ready 4–7pm, used at 3pm): the peak the page shows for the last feed when it
   *  was given a second time (`secondFeedPeak`): every reading of that feed's rise uses it. Absent: the model's own, as before. */
  secondFeedPeakAt?: number;
  /** Round 157: whether the jar, after a recorded feed that only fed the next one, holds what this plan takes from it. */
  jarHolds?: (events: StarterEvent[], mix: Date) => boolean;
  onStarterLocationChange?: (loc: 'rt' | 'fridge') => void;
  onPlanningModeChange?: (mode: 'last_fed' | 'know_peak') => void;
  onLastFedTimeChange?: (t: Date | null) => void;
  onKnownPeakTimeChange?: (t: Date | null) => void;
  hasNotFedYet?: boolean | null;
  onHasNotFedYetChange?: (v: boolean | null) => void;
  lastFedAge?: 'today' | 'yesterday' | 'days23' | 'days45' | 'week' | null;
  /** Starter maturity and rye, lifted to the page so they survive the scheduler remounting between steps. */
  starterMature?: boolean;
  starterHasRye?: boolean;
  onStarterMatureChange?: (mature: boolean) => void;
  onStarterHasRyeChange?: (hasRye: boolean) => void;
  onLastFedAgeChange?: (age: 'today' | 'yesterday' | 'days23' | 'days45' | 'week' | null) => void;
  lastFeedRatio?: 1 | 2 | 4 | 5 | 10;
  onLastFeedRatioChange?: (r: 1 | 2 | 4 | 5 | 10) => void;
  nextFeedRatio?: 1 | 2 | 4 | 5 | 10;
  onNextFeedRatioChange?: (r: 1 | 2 | 4 | 5 | 10) => void;
  nextFeedRatioOverride?: 1 | 2 | 4 | 5 | 10 | null;
  onNextFeedRatioOverrideChange?: (r: 1 | 2 | 4 | 5 | 10 | null) => void;
  ratioMode?: 'recommend' | 'keep';
  onRatioModeChange?: (m: 'recommend' | 'keep') => void;
  onStarterPeakTimeChange?: (t: Date | null) => void;
  starterTimingValid?: boolean;
  onStarterTimingValidityChange?: (valid: boolean) => void;
  /** Optional serving estimate after the canonical oven/cooking target; never changes target input semantics. */
  readyTimeOffsetMinutes?: number;
  readyTimeLabel?: string;
  readyTimeNote?: string;
  mode?: 'simple' | 'custom';   // default 'custom'
  onReady?: () => void;
  onEditingChange?: (editing: boolean) => void;
  sessionRestored?: boolean;
  savedPrefOffsetHours?: number;
  savedPrefGoesInFridge?: boolean;
  recipeGenerated?: boolean;
  fridgeTemp?: number;
  flourStrength?: number;
  startTimeInPast?: boolean;
  execution?: BakeExecution;
  completedMixAt?:number;
  /** Round 113 (R1): the rest of the plan after a recorded poolish or biga, for this bake: the plan its record gave. */
  remainingRule?:(bake:Date)=>{mix:number;bake:number}|null;
  validateMadeFormula?: EditInput['formulaValid'];
  replanRequested?: boolean;
  onCancelReplan?: ()=>void;
  onAcceptReplan?: (method:'none'|'poolish'|'biga', start:Date, bake:Date, prefHours:number, inFridge:boolean, blocks:AvailabilityBlock[])=>void;
  tang?: 'mild' | 'balanced' | 'tangy';
  onTangChange?: (t: 'mild' | 'balanced' | 'tangy') => void;
}

type PickerPhase = 'bake_time' | 'start_confirm';
type Scenario = 'plenty' | 'tight' | 'too_short';
type StarterState = 'rt_fed' | 'fridge_unfed' | 'fridge_fed';

// ── Card date+time formatter ─────────────────
// "Fri 28 Mar · 9pm" / "ven. 28 mars · 21h"
function starterHandsOnActions(events:StarterEvent[],now:number,takeOut?:{inFridge:boolean;warmupH:number}):AvailabilityAction[] {
  // Round 29 (H3): a starter in the fridge is taken out before its first planned feed (withStarterTakeOut, the step the
  // plan shows); that take-out is one of its hands-on steps, judged like any other (a take-out floored to now is not).
  if(takeOut?.inFridge){
    const shown=withStarterTakeOut(events,true,takeOut.warmupH,now,false);
    if(shown.filter(e=>!events.includes(e)).every(e=>+e.time>now))events=shown;
  }
  return events.filter(event=>event.kind!=='last_fed'&&event.kind!=='known_peak'&&!event.historicalStorage&&+event.time>=now)
    .map(event=>({id:event.kind.startsWith('fridge')?'starter-cold':'starter-feed',at:event.time}));
}

/** Another bake's busy times, dated, one day after the other: "Sat 9:00–9:10am, 1:00–2:30pm" / « sam. 9h00–9h10, 13h00–14h30 » (round 28, B1). */
export function otherBakeSpansText(spans: ReadonlyArray<{ from: Date; to: Date }>, isFr: boolean): string {
  const days: string[] = [];
  let lastDay = '';
  for (const span of spans) {
    const day = span.from.toLocaleDateString(isFr ? 'fr-FR' : enDateTag(), { weekday: 'short' });
    const a = fmtCardHM(span.from, isFr), b = fmtCardHM(span.to, isFr);
    const range = !isFr && a.slice(-2) === b.slice(-2) ? `${a.slice(0, -2)}–${b}` : `${a}–${b}`;
    if (day === lastDay) days[days.length - 1] += `, ${range}`; else { days.push(`${day} ${range}`); lastDay = day; }
  }
  return days.join(' · ');
}
export function fmtCardHM(d: Date, isFr = false): string {
  return formatClock(d,isFr?'fr':'en');
}
/** Round 31, item 4 (blind review: "Start Dough at Wed 11:30am leaves too little time for a 7:00pm bake" read as "I can
 *  start at 11:30"): the earliest start, how much too late it is, and the bake that fits as a question.
 *  "The earliest you can start is 11:30am. That's 30 minutes too late for 7:00pm. Bake at 7:30pm?" /
 *  « Vous pouvez commencer au plus tôt à 11h30, soit 30 min trop tard pour 19h00. Cuire à 19h30 ? » */
export function tooLateSentence(o: { start: Date; eat: Date; laterBake?: Date; step?: 'mix' | 'poolish' | 'biga' | 'starter'; isFr: boolean; now?: number }): string {
  const { start, eat, laterBake, isFr } = o;
  const step = o.step ?? 'mix';
  const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  const when = (d: Date, ref: Date) => sameDay(d, ref) ? fmtCardHM(d, isFr) : `${d.toLocaleDateString(isFr ? 'fr-FR' : enDateTag(), { weekday: 'short' })} ${fmtCardHM(d, isFr)}`;
  const now = new Date(o.now ?? Date.now());
  const startAt = when(start, now), eatAt = when(eat, start);
  const late = laterBake && +laterBake > +eat ? Math.round((+laterBake - +eat) / 900000) * 15 : 0;
  const lateWords = (m: number) => {
    const h = Math.floor(m / 60), r = m % 60;
    if (isFr) return h ? (r ? `${h} h ${String(r).padStart(2, '0')}` : `${h} h`) : `${r} min`;
    if (!h) return `${r} minutes`;
    return r ? `${h} h ${String(r).padStart(2, '0')}` : `${h} ${h > 1 ? 'hours' : 'hour'}`;
  };
  // Round 136 (Sofia: "The earliest you can start is 9:15am … too late" beside a plan that starts at 4:00pm): what a levain bake
  // lacks is its starter's rise, never the dough's start.
  if (step === 'starter') { const q = laterBake && +laterBake > +eat ? when(laterBake, eat) : null, d = q && sameDay(laterBake!, eat);
    return isFr ? `Votre levain doit d’abord être rafraîchi et monter : trop tard pour ${eatAt}.${q ? ` Cuire ${d ? 'à ' : ''}${q} ?` : ''}` : `Your starter needs a feed and its rise first: too late for ${eatAt}.${q ? ` Bake ${d ? 'at ' : ''}${q}?` : ''}`; }
  const frStart = step === 'biga' ? 'Vous pouvez préparer la biga au plus tôt' : step === 'poolish' ? 'Vous pouvez préparer le poolish au plus tôt' : 'Vous pouvez commencer au plus tôt';
  const enStart = step === 'biga' ? 'The earliest you can make the biga is' : step === 'poolish' ? 'The earliest you can make the poolish is' : 'The earliest you can start is';
  if (!late) return isFr ? `${frStart} à ${startAt}, trop tard pour ${eatAt}.` : `${enStart} ${startAt}: too late for ${eatAt}.`;
  const bakeAt = when(laterBake!, eat);
  // Another day: the gap in hours would not help; the question names the bake.
  if (!sameDay(laterBake!, eat)) return isFr ? `${frStart} à ${startAt}, trop tard pour ${eatAt}. Cuire ${bakeAt} ?` : `${enStart} ${startAt}: too late for ${eatAt}. Bake ${bakeAt}?`;
  return isFr ? `${frStart} à ${startAt}, soit ${lateWords(late)} trop tard pour ${eatAt}. Cuire à ${bakeAt} ?`
    : `${enStart} ${startAt}. That's ${lateWords(late)} too late for ${eatAt}. Bake at ${bakeAt}?`;
}
export function fmtCardDT(d: Date, isFr = false): string {
  return formatBakeDateTime(d,isFr?'fr':'en');
}

// Unified starter-peak model (computePreMixStretchFactor, computeStarterPeakMs): app/utils/starterPeak.ts,
// shared with a recorded feed's shift so the moved card and bell keep the scored peak.

// Every hands-on starter action sits on a 15-minute mark, like every dough step.
const STARTER_QUARTER_MS = 15 * 60000;
const ceilQuarterMs = (ms: number) => Math.ceil(ms / STARTER_QUARTER_MS) * STARTER_QUARTER_MS;
const floorQuarterMs = (ms: number) => Math.floor(ms / STARTER_QUARTER_MS) * STARTER_QUARTER_MS;
// Round 61e (item 2): a starter time derived from a peak (Path B's mix at the pre-mix peak, a fridge-in at a refresh peak)
// sits on the quarter hour, the time the plan shows (starterStepShownTime, peakAround), and is judged there: Dana's mix read
// "7:14am" and her fridge-in at 6:59 was shown 7:00 and marked "(asleep)". The peak itself (bell, card, scoring) is
// unchanged, so card ≡ strip ≡ scoring holds. See quarterStarterStepMs / quarterMixNearPeakMs in the solver.

/** Latest 15-minute feed whose peak (shared peak model) is not after mixMs. */
export function latestFeedPeakingByMs(mixMs: number, refPeakMs: number | null, adjPeakHEff: number): number {
  let feedMs = floorQuarterMs(mixMs - adjPeakHEff * 3600000);
  // The stretch only lengthens the rise, so stepping earlier converges.
  for (let guard = 0; guard < 96 && computeStarterPeakMs(feedMs, refPeakMs, adjPeakHEff) > mixMs; guard++) feedMs -= STARTER_QUARTER_MS;
  return feedMs;
}

// planIntermediateFeeds (intermediate feed placement): app/utils/starterPeak.ts.

// ── Time formatter ────────────────────────────
// "4pm" / "4:30pm" — minutes omitted when zero
export function formatTimeShort(d: Date, isFr = false): string {
  return fmtCardHM(d,isFr);
}

// ── Day+time formatter ────────────────────────
// "Sat 25 Mar at 4pm" / "tonight at 9pm" / "tomorrow at 9am"
function formatDayShort(d: Date, isFr = false): string {
  const now = new Date();
  const todayStart    = new Date(now); todayStart.setHours(0, 0, 0, 0);
  const tomorrowStart = new Date(todayStart); tomorrowStart.setDate(todayStart.getDate() + 1);
  const dStart = new Date(d); dStart.setHours(0, 0, 0, 0);

  const timeStr = formatTimeShort(d, isFr);
  if (dStart.getTime() === todayStart.getTime())    return `tonight at ${timeStr}`;
  if (dStart.getTime() === tomorrowStart.getTime()) return `tomorrow at ${timeStr}`;
  const loc = isFr ? 'fr-FR' : 'en-US';
  const weekday = d.toLocaleDateString(loc, { weekday: 'short' });
  const month   = d.toLocaleDateString(loc, { month: 'short' });
  return `${weekday} ${d.getDate()} ${month} at ${timeStr}`;
}

// ── Slider display formatter ──────────────────
// "Thu 26 Mar · 6pm"
function formatSliderDisplay(d: Date, isFr = false): string {
  const loc = isFr ? 'fr-FR' : 'en-US';
  const wd = d.toLocaleDateString(loc, { weekday: 'short' });
  const mo = d.toLocaleDateString(loc, { month: 'short' });
  return `${wd} ${d.getDate()} ${mo} · ${formatTimeShort(d, isFr)}`;
}

// ── Hour-rounded formatters ───────────────────
function roundToNearestHour(d: Date): Date {
  const r = new Date(d);
  if (r.getMinutes() >= 30) r.setHours(r.getHours() + 1);
  r.setMinutes(0, 0, 0);
  return pushToReasonableHour(r);
}

// Rounds to nearest hour then formats — used for suggestion messages
function formatDayHour(d: Date): string {
  return formatDayShort(roundToNearestHour(d));
}

// ── Hour select label ─────────────────────────
// "12am", "1am", ..., "11am", "12pm", "1pm", ..., "11pm" (EN) / "0h", "1h", ..., "23h" (FR)
function hourLabel(h: number, isFr = false): string {
  const date=new Date(2000,0,1,h,0);
  return fmtCardHM(date,isFr);
}

// ── Per-style optimal fermentation defaults ───
// coldH values aligned with utils.ts buildSchedule (source of truth)
// preferredColdH = longer cold option when window allows
// minColdH = minimum cold retard that's actually beneficial for this style
// rtH = minimum RT hours needed at the end
export const STYLE_FERM_DEFAULTS: Record<string, {
  coldH: number; rtH: number;
  preferredColdH?: number; minColdH?: number;
  minTotalFermH: number; coldHRequired?: boolean;
  /** Round 27 (T1): optional overnight cold (h) for a room-temperature style, only with busy times. */
  optionalColdH?: number;
}> = {
  ...BREAD_FERMENTATION_DEFAULTS,
  // Pizza — sweet spot = coldH + rtH. RT durations are minimums; climate adjusts yeast not timing.
  // preferredColdH = max useful cold before diminishing returns
  // minColdH = minimum cold retard for acceptable results
  // minTotalFermH = absolute minimum total fermentation
  neapolitan:    { coldH: 24, rtH: 2, preferredColdH: 48, minColdH: 12, minTotalFermH: 8  },
  // Round 59: contemporary Neapolitan (utils.ts STYLE_FERM_DEFAULTS, FermentChart, in step): cold balls 12–36 h (5 Stagioni,
  // Pascarella 12–14 h), up to 48 h (Capuano 36–46 h; GMI "fino a 2 giorni"); no contemporary schedule found under 15 h.
  contemporary:  { coldH: 24, rtH: 3, preferredColdH: 48, minColdH: 12, minTotalFermH: 12 },
  newyork:       { coldH: 24, rtH: 2, preferredColdH: 48, minColdH: 12, minTotalFermH: 8  },
  pizza_romana:  { coldH: 24, rtH: 2, preferredColdH: 48, minColdH: 12, minTotalFermH: 6  },
  // Round 27 (T1): optional overnight cold, only with busy times (utils.ts STYLE_FERM_DEFAULTS, FermentChart, in step).
  roman:         { coldH: 0,  rtH: 6, minColdH: 0,        minTotalFermH: 4, optionalColdH: 24 },
  pan:           { coldH: 0,  rtH: 5, minColdH: 0,        minTotalFermH: 3, optionalColdH: 24 },
  sourdough:     { coldH: 24, rtH: 4, preferredColdH: 48, minColdH: 12, minTotalFermH: 12 },
  // Bread
  pain_campagne: { coldH: 18, rtH: 3, preferredColdH: 24, minColdH: 8,  minTotalFermH: 10 },
  pain_levain:   { coldH: 16, rtH: 4, preferredColdH: 24, minColdH: 8,  minTotalFermH: 12 },
  baguette:      { coldH: 12, rtH: 2, preferredColdH: 16, minColdH: 6,  minTotalFermH: 8  },
  pain_complet:  { coldH: 12, rtH: 3, preferredColdH: 18, minColdH: 6,  minTotalFermH: 8  },
  pain_seigle:   { coldH: 0,  rtH: 5, minColdH: 0,        minTotalFermH: 4  },
  fougasse:      { coldH: 8,  rtH: 2, preferredColdH: 12, minColdH: 4,  minTotalFermH: 6  },
  brioche:       { coldH: 8,  rtH: 2, preferredColdH: 12, minColdH: REQUIRED_COLD_MIN_HOURS.brioche,  minTotalFermH: 4,  coldHRequired: true },
  pain_mie:      { coldH: 8,  rtH: 2, preferredColdH: 12, minColdH: REQUIRED_COLD_MIN_HOURS.pain_mie,  minTotalFermH: 4,  coldHRequired: true },
  pain_viennois: { coldH: 6,  rtH: 2, preferredColdH: 8,  minColdH: REQUIRED_COLD_MIN_HOURS.pain_viennois,  minTotalFermH: 4,  coldHRequired: true },
};
const FERM_FALLBACK: { coldH: number; rtH: number; minColdH?: number; minTotalFermH: number } = { coldH: 0, rtH: 4, minColdH: 0, minTotalFermH: 4 };

// ── Reasonable hours constraint ───────────────
// Never suggest a start between 00:00 and 07:00 — push to 07:00 that morning.
function pushToReasonableHour(d: Date): Date {
  const h = d.getHours();
  if (h >= 0 && h < 7) {
    const pushed = new Date(d);
    pushed.setHours(7, 0, 0, 0);
    return pushed;
  }
  if (h >= 23) {
    // Push to 7am next day
    const pushed = new Date(d);
    pushed.setDate(pushed.getDate() + 1);
    pushed.setHours(7, 0, 0, 0);
    return pushed;
  }
  return d;
}

// ── Blocker overlap resolver ──────────────────
// If start falls inside any active block, push it forward to the end of that block.
// Repeats until no more overlaps (handles chained blocks).
// Returns the resolved start and an optional inline note for the UI.
function applyBlockerOverlap(
  start: Date,
  activeBlocks: AvailabilityBlock[],
): { resolvedStart: Date; moved: boolean; resolvedDate: Date } {
  let resolved = new Date(start);
  let moved = false;
  let safety = 0;
  let changed = true;
  while (changed && safety++ < 20) {
    changed = false;
    for (const b of activeBlocks) {
      if (resolved >= b.from && resolved < b.to) {
        resolved = new Date(b.to);
        moved = true;
        changed = true;
        break;
      }
    }
  }
  return {
    resolvedStart: moved ? resolved : start,
    moved,
    resolvedDate: resolved,
  };
}

// ── Start suggestion engine ───────────────────
// Default suggestion = NOW (rounded to nearest hour).
// Climate-aware warm-fermentation reduction for sourdough. In hot kitchens
// sourdough over-ferments at room temp (Perfect Loaf summer guide; Sourdough
// Journey "two-stage bulk"; Culinary Exploration), so experts SHORTEN the warm
// phase and SHIFT the balance toward cold. The freed warm time is absorbed by
// the existing cold maximization (capped at preferredColdH downstream); coldH /
// minColdH / minTotalFermH are unchanged. Commercial yeast returns baseRtH —
// climate adjusts yeast dose there, not timing. Floors prevent unreasonably
// short warm phases at the extremes.
export function climateRtH(baseRtH: number, kitchenTemp: number, isSourdough: boolean): number {
  if (!isSourdough) return baseRtH;
  if (kitchenTemp >= 33) return Math.max(1.5, baseRtH * 0.45);
  if (kitchenTemp >= 30) return Math.max(2,   baseRtH * 0.60);
  if (kitchenTemp >= 28) return Math.max(2.5, baseRtH * 0.75);
  return baseRtH;
}

// Only suggest a later start when baker has more time than the preferred
// fermentation window — in that case, push start to eatTime − (targetFermH + preheatH)
// so the full fermentation window is used.
// Returns a ±2h range around the suggestion; never suggests midnight–7am.
function computeSuggestion(
  eatTime: Date,
  preheatMin: number,
  styleKey: string,
  kitchenTemp: number,
  isSourdough: boolean,
) {
  const now = new Date();
  const preheatH = preheatMin / 60;
  const totalAvailableH = (eatTime.getTime() - now.getTime()) / 3600000;
  const minFeasibleH = 2 + preheatH;

  const defaults = STYLE_FERM_DEFAULTS[styleKey] ?? FERM_FALLBACK;

  // Sourdough gets the stronger climateRtH reduction (0.45–0.75x at 28–33°C+);
  // commercial yeast unchanged. Replaces the prior /tropicalFactor (~1.15) which
  // was too weak AND inconsistently applied (only here; the actual sweet-zone
  // sites used raw defaults.rtH).
  const rtH_adjusted   = climateRtH(defaults.rtH, kitchenTemp, isSourdough);
  const standardFermH  = defaults.coldH + rtH_adjusted;
  const preferredColdH = defaults.preferredColdH ?? null;
  const preferredFermH = preferredColdH !== null ? preferredColdH + rtH_adjusted : null;

  // Scenario: too_short → can't make it; tight → just enough for standard; plenty → extra time
  let scenario: Scenario;
  if (totalAvailableH < minFeasibleH) {
    scenario = 'too_short';
  } else if (totalAvailableH < standardFermH + preheatH + 1) {
    scenario = 'tight';
  } else {
    scenario = 'plenty';
  }

  // Suggested start:
  //   too_short / tight → NOW (start ASAP)
  //   plenty → push to eatTime − (targetFermH + preheatH) so window is fully used,
  //            but never earlier than NOW
  let suggestedStart: Date;
  let isPreferredMode = false;

  if (scenario !== 'plenty') {
    suggestedStart = pushToReasonableHour(roundToNearestHour(now));
  } else {
    const canUsePreferred = preferredFermH !== null
      && totalAvailableH >= preferredFermH + preheatH;
    const targetFermH = canUsePreferred ? preferredFermH! : standardFermH;
    isPreferredMode = canUsePreferred;

    const rawStart = new Date(eatTime.getTime() - (targetFermH + preheatH) * 3600000);
    suggestedStart = rawStart > now
      ? pushToReasonableHour(roundToNearestHour(rawStart))
      : pushToReasonableHour(roundToNearestHour(now));
  }

  // ±4h range — early end respects reasonable-hour rule; late end is unconstrained
  const rangeEarly  = pushToReasonableHour(new Date(suggestedStart.getTime() - 4 * 3600000));
  const rangeLatest = new Date(suggestedStart.getTime() + 4 * 3600000);

  return {
    scenario,
    suggestedStart,
    rangeEarly,
    rangeLatest,
    isPreferredMode,
    preferredColdH: preferredColdH ?? 0,
    standardColdH: defaults.coldH,
  };
}

const NO_BLOCKS: AvailabilityBlock[] = [];
const NO_JAR_FEEDS: readonly JarFeed[] = [];
/** A busy time by the baker's own name (round 27, H7): "during “Sleep”" / « pendant « Sommeil » »; another live
 *  bake's hands-on time: "during your other bake, Pizza night". */
export function namedBusy(label: string, fr: boolean): string {
  const other = /^(.*) · (?:other bake|autre fournée)$/.exec(label);
  if (other) return fr ? `pendant votre autre fournée, ${other[1]}` : `during your other bake, ${other[1]}`;
  return fr ? `pendant « ${label} »` : `during “${label}”`;
}

// ── Workday helper ────────────────────────────
function presetHours(key:'sleep'|'work'):StandardBlocker {
  return loadProfile()?.blockers?.[key] ?? DEFAULT_BLOCKERS[key];
}
function rememberPreset(key:'sleep'|'work',enabled:boolean) {
  const previous=loadProfile()?.blockers ?? DEFAULT_BLOCKERS;
  updateProfile({blockers:{...previous,[key]:{...previous[key],enabled}}});
}
function getWorkdaysInWindow(start:Date,end:Date){
  return recurringBlockEntries('work',presetHours('work'),start,end);
}
function getNightsInWindow(start:Date,end:Date){
  return recurringBlockEntries('sleep',presetHours('sleep'),start,end);
}

// ── Shared styles ─────────────────────────────
const INPUT_STYLE: React.CSSProperties = {
  width: '100%',
  padding: '12px 12px',
  border: '1px solid var(--border)',
  borderRadius: '9px',
  background: 'white',
  color: 'var(--char)',
  fontSize: '14px',
  fontFamily: 'var(--font-ui)',
  outline: 'none',
  cursor: 'pointer',
};

const LABEL_STYLE: React.CSSProperties = {
  display: 'block',
  fontSize: '12px',
  color: 'var(--smoke)',
  textTransform: 'uppercase',
  letterSpacing: '.06em',
  marginBottom: '4px',
  fontFamily: 'var(--font-ui)',
};

// ── Sourdough card helper styles ──────────────
// Questions in sentence case, like every other step (14 Nov 2026 audit).
const STARTER_LABEL_STYLE: React.CSSProperties = {
  fontSize: '15px',
  fontWeight: 600,
  fontFamily: 'var(--font-ui)',
  color: 'var(--char)',
  marginBottom: '8px',
};
const STARTER_SELECT_STYLE: React.CSSProperties = {
  fontFamily: 'var(--font-ui)',
  fontSize: '14px',
  padding: '8px 8px',
  borderRadius: '16px',
  border: '1.5px solid var(--border)',
  background: 'var(--cream)',
  color: 'var(--char)',
  flex: 1,
};
function starterPillButton(active: boolean): React.CSSProperties {
  return {
    padding: '4px 12px',
    borderRadius: '20px',
    border: `1.5px solid ${active ? 'var(--terra)' : 'var(--border)'}`,
    background: active ? 'var(--cream)' : 'transparent',
    color: active ? 'var(--terra)' : 'var(--char)',
    fontFamily: 'var(--font-ui)',
    fontSize: '13px',
    cursor: 'pointer',
  };
}

// ── Snap to the edge of the blocker nearest to sweet spot center ──
function snapToBlockerEdgeIfBlocked(
  hbf: number,
  activeBlocks: AvailabilityBlock[],
  et: Date,
  sweetCenter: number,
): number {
  const ms = et.getTime();
  for (const b of activeBlocks) {
    const bFrom = (ms - b.to.getTime())   / 3600000; // HBF closer to bake
    const bTo   = (ms - b.from.getTime()) / 3600000; // HBF further from bake
    if (hbf > bFrom && hbf < bTo) {
      const distFrom = Math.abs(bFrom - sweetCenter);
      const distTo   = Math.abs(bTo   - sweetCenter);
      return distFrom <= distTo ? bFrom : bTo;
    }
  }
  return hbf;
}

// ── Joint mix+pref optimiser ──────────────────
// ── Preferment zone constants — SINGLE SOURCE for solver scoring
// (findOptimalPosition) and the poolish/biga card colour zones, which were
// duplicated copies at risk of drifting apart. Behaviour-preserving hoist:
// the two originals differed only in the unreachable RT-biga case (biga
// always forces prefGoesInFridge via localPrefGoesInFridge), where the
// solver form (biga → 10) is kept.
function prefZoneConstants(prefermentType: string, prefGoesInFridge: boolean, kitchenTemp: number): {
  plateauH: number; plateauLowH: number; rtTol: number; rtTolUpper: number;
} {
  // Plateau half-widths: poolish fridge +3h upper / 5h lower (asymmetric),
  // biga +10h upper / 24h lower (green 24–58h — Modernist Pizza 24–48h
  // standard, 72h max), RT ±0 (tolerances below apply instead).
  // Cool-spot biga (D1): 16 h aim, 12–20 h (data.ts BIGA_WINDOWS), ±4 h.
  const plateauH = prefermentType === 'biga' ? (prefGoesInFridge ? 10 : 4) : prefGoesInFridge ? 3 : 0;
  const plateauLowH = prefermentType === 'biga' ? (prefGoesInFridge ? 24 : 4)
    : prefGoesInFridge && prefermentType === 'poolish' ? 5
    : plateauH;
  // Climate-aware RT tolerances — RT poolish curve is steeper at high temp →
  // narrower safe window. Lower bound symmetric-ish, upper slightly wider.
  const rtTol      = kitchenTemp >= 30 ? 0.5  : kitchenTemp >= 28 ? 0.75 : kitchenTemp >= 24 ? 1.0 : 1.5;
  const rtTolUpper = kitchenTemp >= 30 ? 0.75 : kitchenTemp >= 28 ? 1.0  : kitchenTemp >= 24 ? 1.5 : 2.0;
  return { plateauH, plateauLowH, rtTol, rtTolUpper };
}

export function commercialPrefermentWindow(type:string,inFridge:boolean,kitchenTemp:number,styleKey:string,fridgeTemp:number) {
  if(type!=='poolish'&&type!=='biga')return undefined;
  // One biga window per storage (data.ts BIGA_WINDOWS): fridge 24–58 h (≡ max(12, 48−24)…min(72, 48+10)), cool spot 12–20 h.
  if(type==='biga'){const w=bigaWindow(inFridge);return {min:w.min,max:w.max};}
  const opt=getPrefOptH(type,kitchenTemp,inFridge,styleKey,fridgeTemp),zone=prefZoneConstants(type,inFridge,kitchenTemp);
  return {min:Math.max(inFridge?6:1,opt-(inFridge?zone.plateauLowH:zone.rtTol)),
    max:inFridge&&fridgeTemp<=6?24:Math.min(inFridge?24:16,opt+(inFridge?zone.plateauH:zone.rtTolUpper))};
}

/** Check only the remaining plan against an explicitly recorded first action. */
export function validateConfirmedBake({prefermentFlourPct,doughMassG,hydrationPct,flourTempC,targetDoughTemp,completedMixAt,execution,start,bake,blocks,kitchenTemp,fridgeTemp,styleKey,flourStrength,preheatMin,exitLeadMin,planLadder,mixerType,numItems,mixingBatches,formulaValid,fridgeTimeH,prefUsed=false}:WarmupInputs & {
  /** Round 110 (1.3): the mix is recorded, the preferment is in the dough: its age no longer judges the rest of the plan. */
  prefUsed?:boolean;fridgeTimeH?:number;exitLeadMin?:PlanShape;planLadder?:PlanLadder;completedMixAt?:number;formulaValid?:EditInput['formulaValid'];execution:BakeExecution;start:Date;bake:Date;blocks:AvailabilityBlock[];kitchenTemp:number;fridgeTemp:number;styleKey:string;flourStrength:number;preheatMin:number;mixerType:MixerType;numItems:number;mixingBatches:number}) {
  const prefHours=execution.method==='none'?0:(+start-execution.actualAt)/3600000;
  const thermal={prefermentFlourPct,doughMassG,hydrationPct,flourTempC,targetDoughTemp,mixerType,prefermentType:execution.method,prefInFridge:execution.inFridge,styleKey,kitchenTemp,fridgeTemp};
  const input:EditInput={formulaValid,id:'mix',at:start,start,bake,blocks,kitchenTemp,preheatMin,exitLeadMin,planLadder,mixerType,styleKey,numItems,mixingBatches,
    now:Date.now(),hasPreferment:execution.method!=='none',prefHours,preferDaytime:true,supported:!!STYLE_FERM_DEFAULTS[styleKey],
    completedPrefermentAt:execution.method!=='none'?execution.actualAt:undefined,completedMixAt:completedMixAt??(execution.method==='none'?execution.actualAt:undefined),
    prefWindow:prefUsed?undefined:execution.prefWindow,prefWarmupHours:requiredPrefWarmupH(thermal),prefCooldownHours:requiredPrefCooldownH(thermal),
    // A chosen fridge time (round 27, H2) keeps its own longer window after the mix is recorded.
    window:target=>{const bounds=commercialReadinessWindow({...STYLE_FERM_DEFAULTS[styleKey],styleKey,busy:execution.method==='none'&&blocks.length>0,flourStrength,kitchenTemp,preheatMin,totalWindowH:(+target-(completedMixAt??(execution.method==='none'?execution.actualAt:Date.now())))/3600000});const from=fridgeTimeH&&execution.method==='none'?Math.max(bounds.from,fridgeTimeH+18):bounds.from;return {from:new Date(+target-from*3600000),to:new Date(+target-bounds.to*3600000)};},
    methodValid:times=>commercialPrefermentPlanValid({type:execution.method,inFridge:execution.inFridge,mixTime:times.start,bakeTime:times.bake,offsetHours:times.prefHours,blocks,alreadyStarted:true,mixCompleted:completedMixAt!==undefined||execution.method==='none'})};
  return validateScheduleCandidate(input);
}

/** A cool-spot biga the planner chooses on its own ('auto', D1) never adds a hands-on step between 22:00
 * and 07:00 that the baker did not declare free (round 7 owner rule D4): candidates with one are rejected,
 * so the search tries other mix and biga times within 12–20 h; with none, there is no cool-spot plan for
 * that bake (a later bake is then the suggestion). */
export function withoutNightSteps(input:EditInput):EditInput{
  const previous=input.formulaValid;
  return {...input,formulaValid:(schedule,times)=>(!previous||previous(schedule,times))
    &&!newNightHandsOn([...(schedule.availabilityActions??[]),{id:'preferment',at:new Date(+times.start-times.prefHours*3600000)}],input.blocks).length};
}

/** The earliest bake, from `from` on, for which the planner finds a complete plan with this preferment
 * (bug 4, round 8): the same candidate the picker searches (commercialCandidateInput: the style's readiness
 * window from now, the storage's preferment window, its warm-up, busy times, the method check), storages in
 * order. 15-minute steps for 12 h, then hourly, up to `maxDays`, never 11pm–7am; null when none (or the time budget runs
 * out) — then no later bake is offered. A promise like "Keep the biga and bake Fri 10:30pm" must lead to a plan. */
export function earliestPrefermentBake({type,storages,from,now=Date.now(),blocks:currentBlocks,blocksFor,allowNight=false,kitchenTemp,fridgeTemp,styleKey,flourStrength,preheatMin,exitLeadMin,mixerType,numItems,mixingBatches,maxDays=4,budgetMs=1500,prefer,...thermalInputs}:WarmupInputs & {
  /** Round 33: the requested bake; later days are searched from its clock time on (laterBakePreferred). */
  prefer?:Date;
  type:'poolish'|'biga'; storages:boolean[]; from:Date; now?:number; blocks:AvailabilityBlock[]; kitchenTemp:number; fridgeTemp:number; styleKey:string; flourStrength:number;
  /** The baker's busy times for a later bake (their recurring nights and work carried to it); `blocks` without. */
  blocksFor?:(bake:Date)=>AvailabilityBlock[];
  /** Round 9 (owner, 22 Nov 2026): the baker's own choice may keep night steps; the result then names them. */
  allowNight?:boolean;
  preheatMin:number; exitLeadMin?:PlanShape; mixerType:MixerType; numItems:number; mixingBatches:number; maxDays?:number; budgetMs?:number;
}):{bake:Date;inFridge:boolean;prefHours:number;start:Date;nightSteps:AvailabilityAction[]}|null {
  const defaults=STYLE_FERM_DEFAULTS[styleKey];
  const protocol=getBreadProtocol(styleKey);
  if(!defaults||(protocol&&!protocol.supportedPreferments.includes(type)))return null;
  const startedAt=Date.now(),step=900000,first=Math.ceil(+from/step)*step,last=+from+maxDays*24*3600000;
  for(let bake=first;bake<=last;bake+=bake-first<12*3600000||prefer?step:4*step){
    if(prefer&&!laterBakePreferred(bake,prefer))continue;
    if(Date.now()-startedAt>budgetMs)return null;
    // Never offer a bake in the night (the Nights preset's 11pm–7am).
    const hour=new Date(bake).getHours();if(hour>=23||hour<7)continue;
    // The busy times as they will be for that bake: a later bake carries the baker's recurring nights and work (bug G).
    const blocks=blocksFor?blocksFor(new Date(bake)):currentBlocks;
    // Round 32 (2): an offered later bake is never in the baker's own sleep, nor, without one, in 22:00–07:00 (the
    // requested bake itself, maxDays 0, is judged as before).
    if(maxDays>0){const own=blocks.filter(b=>b.label?.endsWith(' night'));if(suggestedBakeInNight(bake,preheatMin,own.length?own:null))continue;}
    // The preheat is a hands-on step at a fixed time: a bake whose preheat falls in the night is skipped before any search.
    if(!allowNight&&newNightHandsOn([{id:'preheat',at:new Date(bake-preheatMin*60000)}],blocks).length)continue;
    for(const inFridge of storages){
      const thermal={...thermalInputs,mixerType,prefermentType:type,prefInFridge:inFridge,styleKey,kitchenTemp,fridgeTemp};
      const bakeAt=new Date(bake),centre=commercialReadinessWindow({...defaults,flourStrength,kitchenTemp,preheatMin,totalWindowH:(bake-now)/3600000});
      const start=new Date(Math.round((bake-(centre.from+centre.to)/2*3600000)/step)*step);
      const input:EditInput={id:'mix',at:start,start,bake:bakeAt,now,blocks,kitchenTemp,preheatMin,exitLeadMin,mixerType,styleKey,numItems,mixingBatches,
        hasPreferment:true,prefHours:getPrefOptH(type,kitchenTemp,inFridge,styleKey,fridgeTemp),preferDaytime:true,supported:true,
        prefWindow:commercialPrefermentWindow(type,inFridge,kitchenTemp,styleKey,fridgeTemp),
        prefWarmupHours:requiredPrefWarmupH(thermal),prefCooldownHours:requiredPrefCooldownH(thermal),
        window:target=>{const b=commercialReadinessWindow({...defaults,flourStrength,kitchenTemp,preheatMin,totalWindowH:(+target-now)/3600000});return {from:new Date(+target-b.from*3600000),to:new Date(+target-b.to*3600000)};},
        methodValid:times=>commercialPrefermentPlanValid({type,inFridge,mixTime:times.start,bakeTime:times.bake,offsetHours:times.prefHours,blocks,now:new Date(now)})};
      // A promised bake adds no hands-on step between 22:00 and 07:00 the baker did not declare free (round 9, bug G:
      // "Keep the biga and bake Sat 7:00am" put the take-out at 4:30 and the preheat at 6:15); the cool spot as before (D1, rule D4).
      // A cheap check first: some mix in the readiness window whose dough steps keep out of the night (the dough's
      // steps do not depend on the preferment), else the full search could only reject every candidate.
      const bounds=input.window(bakeAt);
      let doughDay=allowNight;
      if(!allowNight&&bounds.from&&bounds.to)for(let at=Math.max(Math.ceil(+bounds.from/step)*step,earliestQuarterStart(now));at<=+bounds.to&&!doughDay;at+=step){
        // …and a preferment start in its window that is after now and out of the night.
        const win=input.prefWindow;
        let prefDay=!win;
        if(win)for(let h=win.min;h<=win.max&&!prefDay;h+=0.25){const p=at-h*3600000;prefDay=p>=earliestQuarterStart(now)&&!newNightHandsOn([{id:'preferment',at:new Date(p)}],blocks).length;}
        if(!prefDay)continue;
        try{doughDay=!newNightHandsOn(buildSchedule(new Date(at),bakeAt,blocks,kitchenTemp,preheatMin,mixerType,styleKey,numItems,mixingBatches,false,1,exitLeadMin).availabilityActions??[],blocks).length;}catch{/* no plan at this mix */}
      }
      if(!doughDay)continue;
      const result=findFixedBakeSchedule(allowNight?input:withNightRule(input,[]),{});
      if(result.found){
        const t=result.candidate.times;
        const nightSteps=newNightHandsOn([...(result.candidate.schedule?.availabilityActions??[]),{id:'preferment',at:new Date(+t.start-t.prefHours*3600000)}],blocks).filter(a=>+a.at>now);
        return {bake:bakeAt,inFridge,prefHours:t.prefHours,start:t.start,nightSteps};
      }
    }
  }
  return null;
}

/** Round 15 (owner O2): ONE source for a commercial dough's automatic plan. Everything the picker's
 * computeAndApplyRecommendation reads, as plain values (its props and state); the picker applies the result and the
 * page anchors an entered amount on the same result, so the anchor is the plan the picker shows for these inputs. */
export interface CommercialPlanContext extends WarmupInputs {
  /** TRIAL: the baker's own night is the only night (no 23:00–07:00 of the planner's beside it). */
  ownNightOnly?: boolean;
  /** TRIAL: the least cold (hours) the dough keeps after its biga: the biga takes the longest time that leaves it. */
  doughColdFloorH?: number;
  /** TRIAL: the shortest biga tried in this pass (hours, within its window). */
  bigaLeastH?: number;
  now: number;
  styleKey: string; kitchenTemp: number; fridgeTemp: number; flourStrength: number; tang: string;
  preheatMin: number; preheatExtraMin: number; exitLeadMin?: PlanShape; planLadder?: PlanLadder;
  mixerType: MixerType; numItems?: number; mixingBatches: number;
  prefermentType: string; poolishStorage: 'auto' | 'fridge' | 'room'; bigaStorage: BigaStorage;
  /** The preferment hours and storage the plan input starts from (the picker's prefOffsetH / prefGoesInFridge). */
  prefOffsetH: number; prefInFridge: boolean;
  poolishPeakAtMix?: PoolishPeakCheck;
  execution?: BakeExecution; completedMixAt?: number; formulaValid?: EditInput['formulaValid'];
  /** An entered amount's readiness window (the picker's yeastTimingFor); absent for the calculated plan. */
  yeastTiming?: (bake: Date, blocks: AvailabilityBlock[], method: string) => EnteredYeastTiming | null;
  /** An entered preferment amount's window (the picker's prefYeastTimingFor), the storages it can use and whether one
   * is entered; absent for the calculated plan. */
  prefTiming?: (method: string, inFridge: boolean) => { min: number; max: number; hours: number } | null;
  prefEnteredModes?: boolean[] | null; prefYeastEntered?: boolean;
}
export function planThermal(c: WarmupInputs & { styleKey: string; kitchenTemp: number; fridgeTemp: number; mixerType: MixerType }, method: string, inFridge: boolean) {
  return {prefermentType:method, prefInFridge:inFridge,
    styleKey:c.styleKey, kitchenTemp:c.kitchenTemp, fridgeTemp:c.fridgeTemp, mixerType:c.mixerType, targetDoughTemp:c.targetDoughTemp,
    prefermentFlourPct:c.prefermentFlourPct, doughMassG:c.doughMassG, hydrationPct:c.hydrationPct, flourTempC:c.flourTempC};
}
/** A biga's storages in order (D1): the fridge plan as before; the cool spot only when no fridge plan fits. */
export function bigaPlanModes(bigaStorage: BigaStorage, kitchenTemp: number): boolean[] {
  return bigaStorage==='cool'?[false]:bigaStorage==='fridge'||!bigaCoolOffered(bigaStorage,kitchenTemp)?[true]:[true,false];
}
/** The preferment's target window: the entered yeast's when there is one, else the planner's optimum. */
export function planPrefTargetH(c: CommercialPlanContext, method: string, inFridge: boolean) {
  return c.prefTiming?.(method,inFridge)?.hours??getPrefOptH(method,c.kitchenTemp,inFridge,c.styleKey,c.fridgeTemp);
}
/** The plan input of a commercial dough for these busy times, storage, start, bake and method. */
export function commercialPlanInput(c: CommercialPlanContext, candidateBlocks: AvailabilityBlock[], inFridge: boolean, start: Date, bake: Date, method: string, overnight = true): EditInput {
  const {execution,completedMixAt,styleKey,kitchenTemp,fridgeTemp,flourStrength,preheatMin}=c;
  const hasPrefActive=method==='poolish'||method==='biga';
  const entered=c.prefTiming?.(method,inFridge)??null;
  const ownWindow=entered?{min:entered.min,max:entered.max}:commercialPrefermentWindow(method,inFridge,kitchenTemp,styleKey,fridgeTemp),prefWindow=ownWindow&&{...ownWindow};
  const floorH=c.doughColdFloorH;
  if(c.bigaLeastH&&prefWindow)prefWindow.min=Math.max(prefWindow.min,c.bigaLeastH);
  const input:EditInput={isSourdough:false,formulaValid:execution?c.formulaValid:floorH?schedule=>schedule.totalColdHours>=floorH:undefined,completedMixAt:completedMixAt??(execution?.method==='none'?execution.actualAt:undefined),completedPrefermentAt:execution&&execution.method!=='none'?execution.actualAt:undefined,id:'mix',at:start,start,bake,now:c.now,
    blocks:candidateBlocks,kitchenTemp,preheatMin,exitLeadMin:c.exitLeadMin,planLadder:c.planLadder,preheatExtraMin:c.preheatExtraMin,mixerType:c.mixerType,styleKey,numItems:c.numItems,mixingBatches:c.mixingBatches,
    prefHours:hasPrefActive?c.prefOffsetH:0,hasPreferment:hasPrefActive,prefWindow:execution?.prefWindow??prefWindow,pins:execution&&execution.method!=='none'?{preferment:new Date(execution.actualAt)}:undefined,prefWarmupHours:requiredPrefWarmupH(planThermal(c,method,inFridge)),prefCooldownHours:requiredPrefCooldownH(planThermal(c,method,inFridge)),
    preferDaytime:!c.ownNightOnly,supported:!!STYLE_FERM_DEFAULTS[styleKey]&&(!getBreadProtocol(styleKey)||getBreadProtocol(styleKey)!.supportedPreferments.includes(method as 'none')),
    window:bake=>{const bounds=c.yeastTiming?.(bake,candidateBlocks,method)??commercialReadinessWindow({...(STYLE_FERM_DEFAULTS[styleKey]??FERM_FALLBACK),styleKey,busy:overnight&&method==='none'&&candidateBlocks.length>0,flourStrength,kitchenTemp,preheatMin,totalWindowH:(+bake-(completedMixAt??(execution?.method==='none'?execution.actualAt:c.now)))/3600000});return {from:bounds.from!==null?new Date(+bake-bounds.from*3600000):null,to:bounds.to!==null?new Date(+bake-bounds.to*3600000):null};},
    methodValid:times=>commercialPrefermentPlanValid({type:method,inFridge,mixTime:times.start,bakeTime:times.bake,offsetHours:times.prefHours,blocks:candidateBlocks,alreadyStarted:!!execution,mixCompleted:completedMixAt!==undefined}),
  };
  return input;
}
/** A biga's storages in order (D1): the fridge plan as before; the cool spot only when no fridge plan fits. */
export function recommendBiga(options:{inFridge:boolean;input:EditInput}[],pins:Parameters<typeof recommendPreferment>[1],preferences:Parameters<typeof recommendPreferment>[2]){
  const fridge=options.filter(o=>o.inFridge),cool=options.filter(o=>!o.inFridge);
  if(!fridge.length||!cool.length)return recommendPreferment(options,pins,preferences);
  const kept=recommendPreferment(fridge,pins,preferences);
  if(kept.result.found)return kept;
  // The planner's own fallback: no new night step (a chosen cool spot is planned like the fridge).
  const spot=recommendPreferment(cool.map(o=>({...o,input:withoutNightSteps(o.input)})),pins,preferences);
  // Only a complete cool-spot plan replaces the fridge one (a plan with no fit stays as it was).
  return spot.result.found?spot:kept;
}
export function poolishLadderFor(c: CommercialPlanContext, overrides: TimingOverrides){
  if(c.prefermentType!=='poolish'||c.execution||c.completedMixAt!==undefined||!c.poolishPeakAtMix||c.prefYeastEntered)return undefined;
  return {peakAtMix:c.poolishPeakAtMix,storage:c.poolishStorage,timeSet:overrides.pref!==undefined||!!overrides.prefLocked};
}
/** A poolish or biga's recommended plan: the storages the baker left open compared (preferments only). */
export function commercialPlanRecommendation(c: CommercialPlanContext, candidateBlocks: AvailabilityBlock[], overrides: TimingOverrides, bake: Date, start: Date) {
  const {execution,prefermentType,poolishStorage,kitchenTemp}=c;
  // Preserve storage for explicitly chosen preparation; automatic poolish can
  // compare both methods. Biga retains its existing refrigerated protocol.
  const enteredModes=execution?null:c.prefEnteredModes??null;
  const modes=execution?[execution.inFridge]:enteredModes?.length?enteredModes:prefermentType==='poolish'?(poolishStorage==='fridge'?[true]:poolishStorage==='room'?[false]:[true,false]):prefermentType==='biga'?bigaPlanModes(c.bigaStorage,kitchenTemp):[c.prefInFridge];
  const options=modes.map(inFridge=>({inFridge,input:{
    ...commercialPlanInput(c,candidateBlocks,inFridge,start,bake,prefermentType),
    prefHours:planPrefTargetH(c,prefermentType,inFridge),
  }}));
  const pins={mix:overrides.mix===undefined?undefined:new Date(overrides.mix),preferment:execution&&execution.method!=='none'?new Date(execution.actualAt):overrides.pref===undefined?undefined:new Date(overrides.pref)};
  const preferences={preferCold:prefermentType==='poolish'&&kitchenTemp>=26,startThisEvening:prefermentType==='poolish'&&kitchenTemp>=26};
  // A poolish past its peak at the mix: fridge (auto storage), then a later start (time not set); else the recipe splits the yeast.
  const ladder=poolishLadderFor(c,overrides);
  // A biga: the fridge as before; a cool spot only when no fridge plan fits (D1), so every fridge plan stays as it was.
  if(prefermentType==='biga'&&!execution)return recommendBiga(options,pins,preferences);
  return ladder?recommendRipePoolish(options,pins,preferences,ladder):recommendPreferment(options,pins,preferences);
}

/** The automatic plan of a commercial dough (no entered amount timing it): what computeAndApplyRecommendation shows.
 * `times` is its knead (and preferment); when no plan fits, the knead the search itself falls back to (null only when
 * the bake is past or the window holds no fermentation). */
type PlanBase = { minTotalRT: number; preferredColdH: number };
export type AutomaticCommercialPlan =
  | PlanBase & { kind: 'past'; times: null }
  | PlanBase & { kind: 'short'; times: null }
  | PlanBase & { kind: 'preferment'; times: { start: Date; prefHours: number; inFridge?: boolean }; expectedColdH: number; skipPoolish: boolean;
      optimalPrefOffset: number; inFridge: boolean; chosen: ReturnType<typeof commercialPlanRecommendation> }
  | PlanBase & { kind: 'direct'; times: { start: Date; prefHours: number; inFridge?: boolean }; expectedColdH: number; guardShort: boolean;
      sweetCenter: number; sweetFrom: number; popup: boolean; result: ReturnType<typeof findOptimalPosition> };
/** The automatic plan of a commercial dough. Round 21 (rule E1, coordinator): when the plan found has hands-on steps
 * 22:00–07:00 the baker did not declare free (newNightHandsOn), main's plan (edges as before, `withMainEdges`) is taken
 * instead unless the E1 plan has no more of them and no more wake-ups (23:00–06:00): E1 never adds a night step. A plan
 * without busy times is never touched. */
export function automaticCommercialPlan(c: CommercialPlanContext, currentBlocks: AvailabilityBlock[], et: Date, overrides: TimingOverrides): AutomaticCommercialPlan {
  setBriocheFridge(c.fridgeTemp);
  return withScheduleMemo(() => wholeShaping(automaticCommercialPlanSearch(c, currentBlocks, et, overrides), c, currentBlocks, et, overrides));
}
/** TRIAL (30 Dec 2026, owner): a brioche whose morning is too short for its rise starts early enough the day before to be chilled
 *  and shaped before bed (utils.ts eveningBrioche); the latest such start. Else the plan found stands. */
function briocheStart(found: AutomaticCommercialPlan, c: CommercialPlanContext, blocks: AvailabilityBlock[], et: Date, overrides: TimingOverrides): AutomaticCommercialPlan {
  if (!found.times || !blocks.length || c.execution || c.completedMixAt || c.exitLeadMin !== undefined || overrides.mix) return found;
  const at = (start: Date, b = blocks) => buildSchedule(start, et, b, c.kitchenTemp, c.preheatMin, c.mixerType, c.styleKey, c.numItems, c.mixingBatches, false, 1, undefined, c.planLadder);
  const now = at(found.times.start);
  if (now.eveningShaped || (!now.availabilityConflicts?.length && !now.preparationInvalid && briocheRiseShare(now, at(found.times.start, []), c.kitchenTemp) >= EVENING_BRIOCHE.below)) return found;
  // The last night before the bake, and the latest start that leaves the first rise and the chill before it.
  const H = 3600000, Q = 900000, beds = blocks.filter(b => +b.to <= +et - EVENING_BRIOCHE.morningH * H && +b.to - +b.from >= EVENING_BRIOCHE.nightH * H).sort((x, y) => +y.from - +x.from);
  if (!beds.length) return found;
  const first = Math.max(Math.ceil(c.now / Q) * Q, +et - EVENING_BRIOCHE.reachH * H), nights = newNightHandsOn(now.availabilityActions ?? [], blocks).length;
  const last = Math.floor((+beds[0].from - (commercialFirstRiseH(c.kitchenTemp) + EVENING_BRIOCHE.chillH) * H) / Q) * Q, full = at(found.times.start, []);
  // The latest start whose rise is near whole; up to an hour and a half earlier for one that is (a cool kitchen).
  let latest: number | null = null, start: number | null = null;
  for (let t = last; t >= first && (latest === null || t >= latest - 1.5 * H); t -= Q) {
    const next = at(new Date(t));
    if (!next.eveningShaped || newNightHandsOn(next.availabilityActions ?? [], blocks).length > nights) continue;
    latest ??= t; start ??= t;
    if (briocheRiseShare(next, full, c.kitchenTemp) >= .95) { start = t; break; }
  }
  if (start !== null) return { ...found, times: { ...found.times, start: new Date(start) } };
  return found;
}
function automaticCommercialPlanSearch(c: CommercialPlanContext, currentBlocks: AvailabilityBlock[], et: Date, overrides: TimingOverrides): AutomaticCommercialPlan {
  // Round 113: a baguette's longer shaping never moves its knead (withUsualShaping).
  const plan = (own = false, floorH?: number, leastH?: number) => withUsualShaping(() => automaticCommercialPlanGuarded(own || floorH ? { ...c, ownNightOnly: own, doughColdFloorH: floorH, bigaLeastH: leastH, ...(leastH && c.bigaStorage === 'auto' ? { bigaStorage: 'fridge' as const } : {}) } : c, currentBlocks, et, overrides));
  // TRIAL (owner's order, 29 Dec 2026): (1) clear of the busy times; (2) the cold time the style asks for; (3) fewest
  // fridge trips (selectBlockerShape). A plan with the whole first rise stands while its cold reaches the style's own
  // least useful cold (minColdH); below it, a plan with a shorter rise that chills longer takes over.
  if (c.styleKey === 'brioche') return briocheStart(plan(), c, currentBlocks, et, overrides);
  if (!BLOCKER_SHAPED.has(c.styleKey)) return plan();
  const full = withFirstRiseFloor(Infinity, () => plan());
  const read = (p: AutomaticCommercialPlan) => { if (!p.times) return null;
    const s = buildSchedule(p.times.start, et, currentBlocks, c.kitchenTemp, c.preheatMin, c.mixerType, c.styleKey, c.numItems, c.mixingBatches, false, 1, c.exitLeadMin, c.planLadder);
    // A preferment that would have started already is no plan.
    const ahead = !!c.execution || !p.times.prefHours || +p.times.start - p.times.prefHours * 3600000 >= c.now;
    return { clear: ahead && !s.availabilityConflicts?.length && !s.preparationInvalid, cold: s.totalColdHours, prefH: p.times.prefHours ?? 0,
      night: newNightHandsOn([...(s.availabilityActions ?? []), ...(p.times.prefHours > 0 ? [{ id: 'preferment', at: new Date(+p.times.start - p.times.prefHours * 3600000) }] : [])], currentBlocks).length }; };
  const calm = read(full), leastColdH = STYLE_FERM_DEFAULTS[c.styleKey]?.minColdH ?? 0;
  if (calm?.clear && calm.cold >= leastColdH) return full;
  // Biga and dough share the time to the bake: the biga gives up only the hours the dough lacks (within its own window).
  if (c.prefermentType === 'biga' && !c.execution) {
    const own = currentBlocks.some(bedtimeBlock);
    // The longest biga first, two hours at a time down to the fridge's own least. Speed only: a biga that cannot fit
    // between now and the dough's own hours is not searched, nor is any length when the shortest has no clear plan.
    const roomH = (+et - c.now) / 3600000 - leastColdH - commercialFirstRiseH(c.kitchenTemp), { aim, min } = bigaWindow(true);
    for (const night of own ? [false, true] : [false]) {
      const at = (h: number) => { const p = withFirstRiseFloor(Infinity, () => plan(night, leastColdH, h)); return { p, got: read(p) }; };
      const least = min <= roomH ? at(min) : null;
      if (!least?.got?.clear) continue;
      for (let h = aim - 2; h >= min; h -= 2) {
        if (h > roomH) continue;
        const { p, got } = h === min ? least : at(h);
        if (got?.clear && got.cold >= leastColdH && got.night <= (calm?.night ?? 0)) return p;
      }
    }
  }
  if (!currentBlocks.length) return full;
  // The least shortened first rise that gives a clear plan with more cold.
  const own = currentBlocks.some(bedtimeBlock);
  // Speed only: when the shortest rise gives none, no longer one does.
  const rise = (floor: number) => { const p = withFirstRiseFloor(floor, () => plan(own)), then = read(p);
    return then?.clear && (!calm?.clear || (then.cold > calm.cold && (c.prefermentType !== 'biga' || then.prefH >= Math.min(calm.prefH, bigaWindow(true).min)))) ? p : null; };
  // A shorter rise stands only for more cold, and none is tried once the dough has the style's own least cold.
  let best: AutomaticCommercialPlan | null = null, bestCold = -1;
  if (rise(.5)) for (let floor = commercialFirstRiseH(c.kitchenTemp); floor >= .5 - 1e-9; floor -= .25) {
    const p = rise(floor), cold = p ? read(p)!.cold : -1;
    if (p && cold > bestCold) { best = p; bestCold = cold; }
    if (bestCold >= leastColdH) break;
  }
  return best ?? full;
}
function automaticCommercialPlanGuarded(c: CommercialPlanContext, currentBlocks: AvailabilityBlock[], et: Date, overrides: TimingOverrides): AutomaticCommercialPlan {
  const plan = batchesClearOfNight(c, currentBlocks, et, automaticCommercialPlanE1(c, currentBlocks, et, overrides));
  if (!plan.times || !currentBlocks.length) return plan;
  const judge = (p: AutomaticCommercialPlan) => {
    if (!p.times) return null;
    const s = buildSchedule(p.times.start, et, currentBlocks, c.kitchenTemp, c.preheatMin, c.mixerType, c.styleKey, c.numItems, c.mixingBatches, false, 1, c.exitLeadMin, c.planLadder);
    const acts = [...(s.availabilityActions ?? []), ...(p.times.prefHours > 0 ? [{ id: 'preferment', at: new Date(+p.times.start - p.times.prefHours * 3600000) }] : [])].filter(a => +a.at >= c.now);
    const night = newNightHandsOn(acts, currentBlocks);
    return { night: night.length, deep: night.filter(a => isDeepNight(a)).length };
  };
  const now = judge(plan);
  if (!now || !now.night) return plan;
  const before = withMainEdges(() => automaticCommercialPlanE1(c, currentBlocks, et, overrides));
  const old = judge(before);
  // Main's plan unless the E1 plan has no more undeclared night steps and no more wake-ups (23:00–06:00) than it.
  return old && (old.night < now.night || old.deep < now.deep) ? before : plan;
}
/** Round 70 (2, coordinator: the night rule binds automatic plans, with or without busy times). Several mixer batches take
 *  their real time (kneading and a changeover each), which can push a hands-on step past 22:00 (`newNightHandsOn`). The
 *  plan then starts earlier, by the quarter hour up to 4 h, at the nearest start whose complete plan is valid and has
 *  fewer such steps (no more 23:00–06:00); with none, the plan stands. One batch: untouched. */
const BATCH_NIGHT_EARLIER_MAX_Q = 16;
function batchesClearOfNight(c: CommercialPlanContext, currentBlocks: AvailabilityBlock[], et: Date, plan: AutomaticCommercialPlan): AutomaticCommercialPlan {
  if (!plan.times || !(c.mixingBatches > 1) || c.execution || c.completedMixAt !== undefined) return plan;
  const prefHours = plan.times.prefHours ?? 0;
  const night = (start: Date) => {
    const sch = buildSchedule(start, et, currentBlocks, c.kitchenTemp, c.preheatMin, c.mixerType, c.styleKey, c.numItems, c.mixingBatches, false, 1, c.exitLeadMin, c.planLadder);
    const acts = [...(sch.availabilityActions ?? []), ...(prefHours > 0 ? [{ id: 'preferment', at: new Date(+start - prefHours * 3600000) }] : [])].filter(x => +x.at >= c.now);
    const n = newNightHandsOn(acts, currentBlocks);
    return { night: n.length, deep: n.filter(x => isDeepNight(x)).length };
  };
  const was = night(plan.times.start);
  if (!was.night) return plan;
  const method = plan.kind === 'preferment' ? c.prefermentType : 'none';
  const inFridge = plan.times.inFridge ?? (plan.kind === 'preferment' ? plan.inFridge : c.prefInFridge);
  for (let q = 1; q <= BATCH_NIGHT_EARLIER_MAX_Q; q++) {
    const start = new Date(+plan.times.start - q * 900000);
    if (+start - prefHours * 3600000 < earliestQuarterStart(c.now)) break;
    const v = validateScheduleCandidate(commercialPlanInput(c, currentBlocks, inFridge, start, et, method), { start, bake: et, prefHours });
    if (!v.valid) continue;
    const now = night(start);
    if (now.night >= was.night || now.deep > was.deep) continue;
    return startedAt(plan, start, et);
  }
  return plan;
}
/** The same plan, kneaded at another time. */
function startedAt(plan: AutomaticCommercialPlan, start: Date, et: Date): AutomaticCommercialPlan {
  const times = { ...plan.times, start };
  if (plan.kind === 'preferment') {
    const r = plan.chosen.result;
    const chosen = r.found ? { ...plan.chosen, result: { ...r, candidate: { ...r.candidate, times: { ...r.candidate.times, start } } } } : plan.chosen;
    return { ...plan, times, chosen } as AutomaticCommercialPlan;
  }
  return plan.kind === 'direct' ? { ...plan, times, result: { ...plan.result, mixHBF: (+et - +start) / 3600000 } } as AutomaticCommercialPlan : plan;
}
/** Round 157 (owner, 2 Jan 2027): baguettes are divided, pre-shaped, rested and shaped in 30 minutes (STYLE_DIVISION_MIN). Where
 *  the knead found leaves only 15, it starts a quarter of an hour earlier when that gives the 30 and costs nothing else:
 *  clear of the busy times, no more night steps, the same fridge trips, the dough out at the same time. Else it stands. */
function wholeShaping(found: AutomaticCommercialPlan, c: CommercialPlanContext, blocks: AvailabilityBlock[], et: Date, overrides: TimingOverrides): AutomaticCommercialPlan {
  if (c.styleKey !== 'baguette' || !found.times || c.execution || c.completedMixAt !== undefined || c.exitLeadMin !== undefined || overrides.mix !== undefined) return found;
  const read = (start: Date) => buildSchedule(start, et, blocks, c.kitchenTemp, c.preheatMin, c.mixerType, c.styleKey, c.numItems, c.mixingBatches, false, 1, undefined, c.planLadder);
  const now = read(found.times.start), own = divisionMinutesFor(c.numItems, c.styleKey);
  if ((now.divisionMinutes ?? own) >= own || now.availabilityConflicts?.length || now.preparationInvalid) return found;
  const prefHours = found.times.prefHours ?? 0, start = new Date(+found.times.start - 900000);
  if (+start - prefHours * 3600000 < earliestQuarterStart(c.now)) return found;
  const next = read(start), out = (s: ScheduleResult) => +(s.coldRetard2End ?? s.coldRetardEnd ?? 0);
  const night = (s: ScheduleResult, at: Date) => newNightHandsOn([...(s.availabilityActions ?? []), ...(prefHours > 0 ? [{ id: 'preferment', at: new Date(+at - prefHours * 3600000) }] : [])], blocks);
  const was = night(now, found.times.start), then = night(next, start);
  if ((next.divisionMinutes ?? own) < own || next.availabilityConflicts?.length || next.preparationInvalid || then.length > was.length
    || then.filter(x => isDeepNight(x)).length > was.filter(x => isDeepNight(x)).length
    || fridgeSpellCount(next) !== fridgeSpellCount(now) || Math.abs(out(next) - out(now)) > 900000) return found;
  const inFridge = found.times.inFridge ?? (found.kind === 'preferment' ? found.inFridge : c.prefInFridge);
  return validateScheduleCandidate(commercialPlanInput(c, blocks, inFridge, start, et, found.kind === 'preferment' ? c.prefermentType : 'none'), { start, bake: et, prefHours }).valid
    ? startedAt(found, start, et) : found;
}
/** Round 157 (owner, 2 Jan 2027; Pierre, Sam: a brioche with no good plan for half an hour of bedtime): the nearest later
 *  bedtime on the last night before the bake, up to an hour, that gives a brioche a plan clear of the busy times with its
 *  whole rise. The baker's own hours stay the limit: this is an offer, for that night only. Null: nothing to offer. */
export function laterBedtime(c: CommercialPlanContext, blocks: AvailabilityBlock[], et: Date): { start: Date; bed: Date; blocks: AvailabilityBlock[] } | null {
  if (c.styleKey !== 'brioche' || c.execution || c.completedMixAt !== undefined || c.exitLeadMin !== undefined) return null;
  const night = blocks.filter(b => bedtimeBlock(b) && +b.from > c.now && +b.to <= +et).sort((x, y) => +y.from - +x.from)[0];
  if (!night) return null;
  for (let q = 1; q <= 4; q++) {
    const bed = new Date(+night.from + q * 900000), at = blocks.map(b => b === night ? { ...b, from: bed } : b);
    if (blocks.some(b => b !== night && +b.from < +bed && +b.to > +night.from)) return null;
    const start = automaticCommercialPlan(c, at, et, {}).times?.start;
    if (!start) continue;
    const s = buildSchedule(start, et, at, c.kitchenTemp, c.preheatMin, c.mixerType, c.styleKey, c.numItems, c.mixingBatches, false, 1, undefined, c.planLadder);
    if (s.availabilityConflicts?.length || s.preparationInvalid || (!s.eveningShaped && softRiseCut({ exit: s.coldRetard2End ?? s.coldRetardEnd, start, bake: et, styleKey: c.styleKey, kitchenTemp: c.kitchenTemp, preheatMin: c.preheatMin, mixerType: c.mixerType, numItems: c.numItems, mixingBatches: c.mixingBatches, planLadder: c.planLadder ?? 'hot' }))) continue;
    if (validateScheduleCandidate(commercialPlanInput(c, at, false, start, et, 'none'), { start, bake: et, prefHours: 0 }).valid) return { start, bed, blocks: at };
  }
  return null;
}
function automaticCommercialPlanE1(c: CommercialPlanContext, currentBlocks: AvailabilityBlock[], et: Date, overrides: TimingOverrides): AutomaticCommercialPlan {
  const {styleKey,kitchenTemp,fridgeTemp,preheatMin,flourStrength,prefermentType,poolishStorage,execution,completedMixAt}=c;
  const hasPrefActive=prefermentType!=='none'&&prefermentType!=='';
  const defaults = STYLE_FERM_DEFAULTS[styleKey] ?? FERM_FALLBACK;
  // Scale fermentation windows by flour strength (W value / fermToleranceMultiplier).
  // Stronger flour tolerates longer fermentation and benefits from more cold retard.
  // rtH and minTotalFermH are NOT scaled — those are fixed by physiology and style.
  const ftm = Math.max(0.5, Math.min(2.0, flourStrength));
  const scaledDefaults = {
    ...defaults,
    coldH:          Math.round(defaults.coldH * ftm),
    preferredColdH: Math.round((defaults.preferredColdH ?? defaults.coldH) * ftm),
  };
  const isTrop = kitchenTemp >= 28;
  const minBulkRTLocal = isTrop ? 0.5 : 1.5;
  const minTotalRTLocal = minBulkRTLocal + 1.0 + (preheatMin / 60);
  const nowMs = c.now;
  const totalWindowH = (et.getTime() - nowMs) / 3600000;
  const nowHBF = totalWindowH;
  // CT maximization — exact same model as buildSchedule
  const preferredColdH = scaledDefaults.preferredColdH ?? scaledDefaults.coldH;
  const base = { minTotalRT: minTotalRTLocal, preferredColdH };
  // Guard: bake time in the past
  if (totalWindowH <= 0) return { ...base, kind: 'past', times: null };
  // Guard: window too short for any fermentation
  if (totalWindowH < minTotalRTLocal) return { ...base, kind: 'short', times: null };

  let expectedColdH: number;
  if (scaledDefaults.coldH === 0) {
    expectedColdH = 0;
  } else if (totalWindowH >= preferredColdH + minTotalRTLocal) {
    expectedColdH = preferredColdH;
  } else if (totalWindowH >= scaledDefaults.coldH + minTotalRTLocal) {
    expectedColdH = scaledDefaults.coldH;
  } else if (totalWindowH > minTotalRTLocal) {
    expectedColdH = totalWindowH - minTotalRTLocal;
  } else {
    expectedColdH = 0;
  }
  const hasColdLocal = expectedColdH > 0;

  // Compute fridge decision locally — same logic as render-time prefGoesInFridge
  // but using fresh values to avoid stale closure
  // Never use mixOffsetH (stale UI state) to compute the recommendation.
  // Fridge is viable if total window allows: poolish min 12h + RT fermentation.
  // Exclude preheat from fridge viability — preheat is post-load, irrelevant to poolish window.
  const minTotalRT_noPreheat = (kitchenTemp >= 28 ? 0.5 : 1.5) + 1.0;
  const localEnoughTimeForFridge = nowHBF >= (14 + minTotalRT_noPreheat);
  const localPrefGoesInFridge = hasPrefActive && (
    prefermentType === 'biga'
    || (prefermentType === 'poolish' && (poolishStorage === 'fridge' || (poolishStorage !== 'room' && (kitchenTemp >= 26 || localEnoughTimeForFridge))))
  );
  // Scale fridge poolish optimal time by flour strength — stronger flour benefits from longer poolish.
  // RT poolish is temp-driven (not gluten-driven), so only fridge poolish gets scaled.
  const basePrefOptH = hasPrefActive
    ? getPrefOptH(prefermentType, kitchenTemp, localPrefGoesInFridge, styleKey ?? 'neapolitan', fridgeTemp)
    : c.prefOffsetH;
  const rawPrefOffset = localPrefGoesInFridge
    ? Math.min(24, Math.round(basePrefOptH * ftm * 2) / 2)
    : basePrefOptH;
  // fridge-aware minimum: 12h for fridge poolish/biga, 3h for RT poolish
  const poolishMinH = localPrefGoesInFridge ? 12 : 3;

  // sweetCenter = coldH + rtH = the style sweet spot where dough peaks at bake
  // (commercial yeast: climateRtH returns baseRtH; climate adjusts the yeast dose, not timing).
  // sweetFrom = leftmost boundary (preferredColdH + rtH) — widest useful cold
  // sweetTo = rightmost boundary (minimum viable total fermentation)
  const tangMult = c.tang === 'tangy' ? 1.15 : c.tang === 'mild' ? 0.85 : 1.0;
  const biasCold = (coldH: number, minColdH: number, prefColdH: number) =>
    coldH <= 0 ? 0 : tangMult === 1.0 ? coldH : Math.max(minColdH, Math.min(prefColdH, coldH * tangMult));
  const _biasedColdSolver = biasCold(
    scaledDefaults.coldH,
    scaledDefaults.minColdH ?? 0,
    scaledDefaults.preferredColdH ?? scaledDefaults.coldH
  );
  const _rtH_solver = climateRtH(defaults.rtH, kitchenTemp, false);
  const sweetCenterRaw = hasColdLocal
    ? _biasedColdSolver + _rtH_solver         // dough peaks at bake at this position
    : _rtH_solver;                             // RT only: peak at rtH before bake
  // sweetFrom = right edge of dough quality plateau (not preferredColdH which is the target).
  // Scaled by flourStrength: stronger flour has wider plateau tolerance.
  const rawWindow = commercialReadinessWindow({ ...defaults, rtH: _rtH_solver, flourStrength,
    kitchenTemp, preheatMin, totalWindowH });
  const sweetFromRaw = rawWindow.from;
  // minTotalFermH as the right boundary — matches the card's green zone (style-sensitive).
  const sweetToRaw = rawWindow.to;

  // Clip all to nowHBF — cannot start in the past
  // An ideal start already past is clipped to the first quarter hour at
  // least 15 minutes away, never "now + 30 min". findFixedBakeSchedule then
  // prefers a start two hours out when that still fits the bake.
  const sweetCenter = Math.min(sweetCenterRaw, (et.getTime() - earliestQuarterStart(nowMs)) / 3600000);
  const sweetFrom   = Math.min(sweetFromRaw,   nowHBF - 0.25);
  const sweetTo     = Math.min(sweetToRaw,     sweetFrom - 0.5);

  if (hasPrefActive) {
    // Skip poolish if window too short for even a yellow result (poolishMinH + room time, preheat excluded).
    const skipPoolish = totalWindowH < poolishMinH + minTotalRT_noPreheat;
    // Use the same full-plan comparison as subsequent availability edits.
    const chosen=commercialPlanRecommendation(c,currentBlocks,overrides,et,new Date(+et-sweetCenterRaw*3600000));
    const t=chosen.result.candidate.times;
    return { ...base, kind: 'preferment', expectedColdH, skipPoolish, optimalPrefOffset: rawPrefOffset, inFridge: localPrefGoesInFridge, chosen,
      times: { start: t.start, prefHours: t.prefHours, inFridge: chosen.inFridge } };
  }

  let result = findOptimalPosition(
    sweetCenter, sweetFrom, sweetTo,
    currentBlocks, et,
    false, c.prefOffsetH,
    kitchenTemp,
    nowHBF,
    prefermentType,
    poolishMinH,
    minTotalRTLocal,
    requiredPrefWarmupH(planThermal(c, prefermentType, false)),
    false,
    fridgeTemp,
    styleKey ?? 'neapolitan',
  );
  // Cold-required methods must fit the actual preparation chronology, not
  // just nominal cold + room-temperature hours. Keep the target and search
  // the existing window; an unrepairable plan stays visibly invalid.
  if (defaults.coldHRequired) {
    const verified = findRequiredColdStart({
      start: new Date(+et - result.mixHBF * 3600000), bake: et,
      from: new Date(+et - sweetFromRaw * 3600000), to: new Date(+et - sweetToRaw * 3600000),
      now: nowMs, blocks: currentBlocks, kitchenTemp, preheatMin, exitLeadMin: c.exitLeadMin, planLadder: c.planLadder,
      mixerType: c.mixerType, styleKey, numItems: c.numItems, mixingBatches: c.mixingBatches,
    });
    if (verified.found) {
      const mixHBF = (+et - +verified.candidate.times.start) / 3600000;
      result = { ...result, mixHBF, prefHBF: mixHBF, mixInZone: true,
        mixInBlocker: false, fallback: false, score: 2 };
    }
  }
  if (!execution && completedMixAt===undefined) {
    const preferredStart=new Date(+et-result.mixHBF*3600000);
    let candidate=findFixedBakeSchedule(commercialPlanInput(c,currentBlocks,false,preferredStart,et,'none'));
    // The weekday-dinner reach (round 26, `overnightReachH`) never adds a hands-on step in the night the baker did not
    // declare free: a plan that starts before the style's own window and has one is set aside for the search within it.
    const picked=candidate.found?candidate.candidate:candidate.leastConflict?.candidate;
    if(picked&&currentBlocks.length&&(+et-+picked.times.start)/3600000>sweetFromRaw+1e-6){
      const acts=(picked.schedule?.availabilityActions??[]).filter(a=>+a.at>=nowMs);
      if(newNightHandsOn(acts,currentBlocks).length)candidate=findFixedBakeSchedule(commercialPlanInput(c,currentBlocks,false,preferredStart,et,'none',false));
    }
    if(candidate.found){
      const mixHBF=(+et-+candidate.candidate.times.start)/3600000;
      result={...result,mixHBF,prefHBF:mixHBF,fallback:false,mixInBlocker:false};
    }else if(candidate.leastConflict){
      // No plan avoids every busy time: start from the one that needs the
      // baker least (e.g. mix tonight, only the fridge exit falls at work),
      // never from a default that lands every step in the workday.
      const mixHBF=(+et-+candidate.leastConflict.candidate.times.start)/3600000;
      result={...result,mixHBF,prefHBF:mixHBF};
    }
  }
  // Genuine conflict (score 0, every valid position blocked): the picker asks; the knead it falls back to is the
  // position outside the zone. Else a proposed start speaks in quarter hours, at least 15 minutes from now.
  const popup = result.score === 0 && result.fallback && result.mixInBlocker;
  const start = popup ? new Date(+et - result.mixHBF * 3600000) : new Date(quarterStartNoEarlier(et.getTime() - result.mixHBF * 3600000, nowMs));
  return { ...base, kind: 'direct', expectedColdH, guardShort: !hasColdLocal && totalWindowH < sweetToRaw, sweetCenter, sweetFrom, popup, result,
    times: { start, prefHours: 0 } };
}

export function findOptimalPosition(
  sweetCenter: number,
  sweetFrom: number,
  sweetTo: number,
  activeBlocks: AvailabilityBlock[],
  et: Date,
  hasPref: boolean,
  prefOffsetH: number,
  kitchenTemp: number,
  nowHBF: number = 999,
  prefermentType: string = 'poolish',
  prefMinH: number = 3,
  minTotalRT: number = 3,
  prefRTWarmupH: number = 0,
  prefGoesInFridge: boolean = false,
  fridgeTemp: number = 6,
  styleKey: string = 'neapolitan',
): {
  mixHBF: number;
  prefHBF: number;
  mixInZone: boolean;
  prefInZone: boolean;
  fallback: boolean;
  mixInBlocker: boolean;
  prefInBlocker: boolean;
  score: number;
} {
  const ms = et.getTime();
  function isInBlocker(hbf: number): boolean {
    return activeBlocks.some(b => {
      const s = (ms - b.from.getTime()) / 3600000;
      const e = (ms - b.to.getTime())   / 3600000;
      return hbf > Math.min(s, e) && hbf <= Math.max(s, e);
    });
  }
  function inSweet(hbf: number): boolean {
    return hbf >= sweetTo && hbf <= sweetFrom;
  }
  const STEP = 0.25;
  // Search range must reach from sweetCenter down to minTotalRT
  // so valid positions just below sweetTo are not missed when blocker
  // fills the entire sweet zone
  const SEARCH_RANGE = Math.max(
    (sweetFrom - sweetTo) / 2 + 2,
    sweetCenter - minTotalRT + 1
  );
  const typicalBulkH = kitchenTemp >= 30 ? 0.5 : kitchenTemp >= 28 ? 0.75 : 1.5;
  let bestScore = -1;
  let bestCombinedScore = -1;
  let bestResult: ReturnType<typeof findOptimalPosition> | null = null;
  for (let delta = 0; delta <= SEARCH_RANGE; delta += STEP) {
    for (const sign of [0, 1, -1]) {
      const candidate = sweetCenter + (sign * delta);
      if (candidate < minTotalRT || candidate > sweetFrom + 2) continue;
      const mixClear = !isInBlocker(candidate);
      if (!mixClear) continue;
      const bulkEndHBF = candidate - typicalBulkH;
      // Allow bulk to start up to 30min before a blocker begins —
      // baker can start bulk then refrigerate when they leave.
      const bulkBlockedDeep = isInBlocker(bulkEndHBF) && activeBlocks.every(b => {
        const s = (et.getTime() - b.from.getTime()) / 3600000;
        const e2 = (et.getTime() - b.to.getTime()) / 3600000;
        const lo = Math.min(s, e2); const hi = Math.max(s, e2);
        return !(bulkEndHBF > lo && bulkEndHBF < hi) || (bulkEndHBF - lo < 0.5);
      });
      const bulkClear = bulkEndHBF > 0 && (!isInBlocker(bulkEndHBF) || !bulkBlockedDeep);
      if (!bulkClear) continue;
      // Poolish fridge warm-up: prefRTWarmupH is now the warm-up the dough
      // TEMPERATURE actually requires (utils.requiredPrefWarmupH) — it is 0
      // whenever water temperature alone can reach the target FDT, which is the
      // normal case at the 20–30% flour a fridge poolish uses. When it is 0
      // there is no constraint here at all.
      //
      // When it is non-zero, clearing the slot is a PREFERENCE, not a gate:
      // taking a container out of the fridge is a five-second action, so a busy
      // window is a mild inconvenience, never a reason to reject an otherwise
      // good plan. Scored below so the solver quietly picks a mix time that
      // clears it — instead of asking the baker to move Start Dough itself.
      const warmupClear =
        (hasPref && prefermentType === 'poolish' && prefGoesInFridge && prefRTWarmupH > 0
          && isInBlocker(candidate + prefRTWarmupH))
          ? 0 : 1;
      if (!hasPref) {
        // No preferment — score mix position only
        const score = inSweet(candidate) ? 3 : 0;
        if (score === 3) {
          return {
            mixHBF: candidate, prefHBF: candidate,
            mixInZone: true, prefInZone: true,
            fallback: false, mixInBlocker: false, prefInBlocker: false,
            score: 3,
          };
        }
        // Keep as best if better than anything seen
        if (score > bestScore) {
          bestScore = score;
          bestResult = {
            mixHBF: candidate, prefHBF: candidate,
            mixInZone: inSweet(candidate), prefInZone: true,
            fallback: !inSweet(candidate), mixInBlocker: false, prefInBlocker: false,
            score,
          };
        }
        continue;
      }

      // ── Preferment placement for this mix candidate ──────────────────
      // RT poolish ceiling is BIOLOGY (RT poolish window is 6–14h; 16 gives
      // scan headroom), never prefOffsetH — that is UI drag state, and using
      // it made the search zone depend on the previous answer (same feedback
      // class as the sourdough pendingStart bug: drag → Reset landed on a
      // different plan than the original).
      const prefZoneMax = prefermentType === 'biga' ? (prefGoesInFridge ? 72 : 20) : prefGoesInFridge ? 24 : 16;
      const prefZoneMin = prefermentType === 'biga' ? 12 : prefGoesInFridge ? 3 : 1;
      // Use scientific optimum, not current drag position.
      // prefOffsetH is UI state — using it as search target causes
      // different results on first load vs after drag+reset.
      const prefOptH = getPrefOptH(
        prefermentType, kitchenTemp, prefGoesInFridge, styleKey, fridgeTemp
      );
      // Fridge poolish/biga needs 0.25h buffer for warmup slot.
      // RT poolish needs no buffer — used directly at mix time.
      const fridgeBuffer = prefGoesInFridge ? 0.25 : 0;
      const hardMax = Math.min(prefZoneMax, nowHBF - candidate - fridgeBuffer);
      let bestPrefOffset = 0;

      // Scan outward from optH in both directions, prefer closer positions
      for (let delta = 0; delta <= prefZoneMax; delta += STEP) {
        for (const dir of [0, 1, -1]) {
          const p = prefOptH + dir * delta;
          if (p < prefZoneMin || p > hardMax) continue;
          if (!isInBlocker(candidate + p)) {
            bestPrefOffset = p;
            break;
          }
        }
        if (bestPrefOffset >= prefZoneMin) break;
      }

      if (bestPrefOffset < prefZoneMin) continue; // no valid pref position for this mix candidate

      // If we landed further back than optimal, try to find the most recent valid position
      if (bestPrefOffset > prefOptH) {
        for (let p = prefOptH; p <= bestPrefOffset; p += STEP) {
          if (p >= prefZoneMin && p <= hardMax && !isInBlocker(candidate + p)) {
            bestPrefOffset = p;
            break;
          }
        }
      }

      // Score plateau constants — declared here so they're in scope for both
      // the comfort window guard and the scoring block below.
      // SINGLE SOURCE with the card zones — see prefZoneConstants.
      const { plateauH: fridgePlateauH, plateauLowH: scorePlateauH_LOW,
              rtTol: scoreRTPeakTol, rtTolUpper: scoreRTPeakTolUpper } =
        prefZoneConstants(prefermentType, prefGoesInFridge, kitchenTemp);
      const scorePlateauH   = fridgePlateauH; // upper bound (over-fermented side)

      const prefInZone = prefGoesInFridge || prefermentType === 'biga'
        ? bestPrefOffset >= prefOptH - scorePlateauH_LOW && bestPrefOffset <= prefOptH + scorePlateauH
        : bestPrefOffset >= prefOptH - scoreRTPeakTol && bestPrefOffset <= prefOptH + scoreRTPeakTolUpper;
      // Pref yellow = developing but viable (below green floor, above minimum)
      const prefYellow = !prefInZone && (
        prefGoesInFridge || prefermentType === 'biga'
          ? bestPrefOffset >= prefZoneMin && bestPrefOffset < prefOptH - scorePlateauH_LOW
          : bestPrefOffset >= 1 && bestPrefOffset < prefOptH - scoreRTPeakTol
      );
      const mixInZone = inSweet(candidate);
      const score = (mixInZone ? 2 : 0) + (prefInZone ? 2 : prefYellow ? 1 : 0);
      // score 4 = both green, score 3 = mix green + pref yellow,
      // score 2 = mix green only, score 1 = pref yellow only, score 0 = neither

      const mixHour = new Date(ms - candidate * 3600000).getHours();
      const prefHour = new Date(ms - (candidate + bestPrefOffset) * 3600000).getHours();
      const doughReasonable = 0; // Explicit availability owns preferred hours.
      const poolishComfort = 0;
      // Prefer longer cold retard — scientifically better flavour development.
      // Uses params already in scope: sweetFrom (max useful window), minTotalRT (RT floor).
      // Candidate further from bake = more cold retard time = better result.
      const hasColdRetardLocal = sweetCenter > minTotalRT + 2;
      const retardBonus = hasColdRetardLocal
        ? Math.min(8, Math.round(
            Math.min(candidate - minTotalRT, sweetFrom - minTotalRT) /
            Math.max(1, sweetFrom - minTotalRT) * 8
          ))
        : 0;
      // Priority: score → fridge poolish → cold retard → reasonable hour → poolish convenience
      const fridgeBonus = (prefGoesInFridge && hasPref) ? 8 : 0;
      // Reduce retard weight when preferment is still developing (not at peak).
      // Scientifically: preferment at peak > marginal extra cold retard hours
      // in the diminishing-returns zone (13h+). Applies to poolish RT, poolish
      // fridge, and biga equally.
      const prefScoreComponent = prefInZone ? 2 : prefYellow ? 1 : 0;
      const retardWeight = prefScoreComponent >= 2 ? 8 : 3;
      // Warm-up clearance sits with the other practicality terms (doughReasonable 5,
      // poolishComfort 0–8): enough to win a near-tie and shift the mix by an hour,
      // never enough to outrank a quality tier (100) or the cold-retard bonus.
      const combinedScore = score * 100 + fridgeBonus * 10 + retardBonus * retardWeight
        + doughReasonable * 5 + poolishComfort + warmupClear * 6;

      if (combinedScore > bestCombinedScore) {
        bestScore = score;
        bestCombinedScore = combinedScore;
        bestResult = {
          mixHBF: candidate, prefHBF: candidate + bestPrefOffset,
          mixInZone,
          prefInZone: prefInZone || prefYellow,
          fallback: !mixInZone, mixInBlocker: false, prefInBlocker: false,
          score,
        };
      }
    }
  }

  // Return best partial result found (if any)
  if (bestResult) return bestResult;
  // Scientific optimum, not prefOffsetH (UI drag state) — same feedback
  // class as P1 above, fallback flavour.
  const fallbackPrefOffset = Math.min(
    getPrefOptH(prefermentType, kitchenTemp, prefGoesInFridge, styleKey, fridgeTemp),
    nowHBF - sweetCenter - 0.25);
  const fallbackOffset = hasPref ? Math.max(prefermentType === 'biga' ? 12 : prefGoesInFridge ? 3 : 1, fallbackPrefOffset) : 0;
  return {
    mixHBF:        sweetCenter,
    prefHBF:       sweetCenter + fallbackOffset,
    mixInZone:     false,
    prefInZone:    false,
    fallback:      true,
    mixInBlocker:  isInBlocker(sweetCenter),
    prefInBlocker: hasPref && isInBlocker(sweetCenter + fallbackOffset),
    score:         0,
  };
}

// ── Simple colour bar (Simple mode only) ──────
const BAR_PAD = 14;
const BAR_SVG_H = 80;
const BAR_Y = 36;
const BAR_H = 18;
const BAR_AXIS_Y = 60;
const BAR_DS = 13; // diamond half-size

function barHToX(hbf: number, W: number, barWin: number): number {
  return BAR_PAD + (1 - Math.max(0, Math.min(barWin, hbf)) / barWin) * (W - BAR_PAD * 2);
}
function barXToHBF(x: number, W: number, barWin: number): number {
  return Math.max(0.5, Math.min(barWin - 0.5, (1 - (x - BAR_PAD) / (W - BAR_PAD * 2)) * barWin));
}

function SimpleColourBar({
  eatTime, pendingStart, blocks, onStartChange, hasColdRetard, kitchenTemp, sweetFrom, sweetTo, yellowTo, nowHBF,
}: {
  eatTime: Date;
  pendingStart: Date;
  blocks: AvailabilityBlock[];
  onStartChange: (d: Date) => void;
  hasColdRetard?: boolean;
  kitchenTemp: number;
  sweetFrom?: number;
  sweetTo?: number;
  yellowTo?: number;
  nowHBF?: number;
}) {
  const tRoot = useTranslations();
  const locale = useLocale();
  const isFr = locale === 'fr';
  const barId = useId().replace(/:/g, '');
  const _barWindowH = nowHBF ?? 0;
  // Scale window to the sweet zone: show ~2× sweetFrom so baker sees
  // equal context either side of the green zone.
  // sweetFrom is the left (early/furthest) edge of the green zone in HBF.
  const sweetLeft = sweetFrom ?? (_barWindowH > 0 ? _barWindowH : (hasColdRetard ? 48 : 12));
  const rawBarWin = Math.min(72, Math.max(Math.round(sweetLeft * 2), 12));
  // Clip left edge: never show more than 1h of past
  const _earlyMixOffH = (eatTime.getTime() - pendingStart.getTime()) / 3600000;
  const barWin = _barWindowH > 0
    ? Math.min(rawBarWin, Math.max(_earlyMixOffH + 4, _barWindowH + 1))
    : rawBarWin;
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef       = useRef<SVGSVGElement>(null);
  const lastHBFRef   = useRef<number>(0);
  const [W, setW]    = useState(320);
  const [dragging, setDragging] = useState(false);
  // Local drag HBF for free visual movement — no applyBlockerOverlap during drag
  const [localHBF, setLocalHBF] = useState<number | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let frame = 0;
    const ro = new ResizeObserver(entries => {
      const width = entries[0].contentRect.width;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setW(width));
    });
    ro.observe(el);
    return () => { cancelAnimationFrame(frame); ro.disconnect(); };
  }, []);

  const bakeMs     = eatTime.getTime();
  const mixOffsetH = (bakeMs - pendingStart.getTime()) / 3600000;
  // During drag: show diamond at raw drag position (no blocker snap/push)
  const effectiveMixHBF = localHBF !== null ? localHBF : mixOffsetH;
  const diamondX   = barHToX(Math.max(0.5, Math.min(barWin - 0.5, effectiveMixHBF)), W, barWin);
  const barCY      = BAR_Y + BAR_H / 2; // diamond center y

  // Zone boundaries — driven by style+timing aware sweet zone props
  const _nowHBFBar = nowHBF ?? barWin;
  // Green zone left = min(now, max useful start from prop)
  // Green zone right = minTotalFerm boundary from prop
  const sweetL_HBF = sweetFrom ?? _nowHBFBar;
  const sweetR_HBF = sweetTo   ?? 8;
  // Yellow: left = nowHBF (nothing left of now), right = sweetR - 2h
  const goldL_HBF  = _nowHBFBar;
  const goldR2_HBF = yellowTo ?? Math.max(0.5, sweetR_HBF - 2);

  // Early tolerance: cold retard styles are more forgiving on the early side
  // because extra time = more cold retard (slow). RT-only styles are tighter
  // because extra time = active room-temp fermentation (fast).
  const greenWidth = sweetL_HBF - sweetR_HBF;
  const earlyToleranceH = hasColdRetard
    ? Math.max(4, greenWidth * 0.4)
    : Math.max(1, greenWidth * 0.3);
  const tooEarlyHBF = Math.min(goldL_HBF, sweetL_HBF + earlyToleranceH);

  // Colour zones: 6 symmetrical zones
  // LEFT: past(grey) · too early(terra) · early ok(gold) | GREEN | late ok(gold) · too late(terra) :RIGHT
  const zones = [
    { from: barWin,      to: goldL_HBF,   fill: 'rgba(120,115,110,0.45)', label: '' },
    { from: goldL_HBF,   to: tooEarlyHBF, fill: 'rgba(107, 68, 35,0.25)',   label: tRoot('schedulePicker.zoneLabels.tooEarly') },
    { from: tooEarlyHBF, to: sweetL_HBF,  fill: 'rgba(156, 130, 72,0.35)', label: tRoot('schedulePicker.zoneLabels.stillOk')  },
    { from: sweetL_HBF,  to: sweetR_HBF,  fill: 'rgba(107,122,90,0.5)',  label: '' },
    { from: sweetR_HBF,  to: goldR2_HBF,  fill: 'rgba(156, 130, 72,0.35)', label: tRoot('schedulePicker.zoneLabels.stillOk')  },
    { from: goldR2_HBF,  to: 0,           fill: 'rgba(107, 68, 35,0.25)',  label: tRoot('schedulePicker.zoneLabels.tooLate')  },
  ];

  // Adaptive ticks: 3h for short windows, 12h for medium, 24h for long
  const tickIntervalH = barWin <= 18 ? 3 : barWin <= 72 ? 12 : 24;
  const ticks: { x: number; label: string }[] = [];
  for (let h = tickIntervalH; h < barWin; h += tickIntervalH) {
    const tick = new Date(bakeMs - h * 3600000);
    if (tick.getMinutes() !== 0) continue;
    const hr = tick.getHours();
    const wd = tick.toLocaleDateString(isFr ? 'fr-FR' : 'en-US', { weekday: 'short' });
    const timeLabel = hr === 0  ? tRoot('schedulePicker.tickLabels.midnight')
      : hr === 6  ? tRoot('schedulePicker.tickLabels.6am')
      : hr === 12 ? tRoot('schedulePicker.tickLabels.noon')
      : hr === 18 ? tRoot('schedulePicker.tickLabels.6pm')
      : isFr
      ? `${hr}h`
      : `${hr > 12 ? hr - 12 : hr}${hr < 12 ? 'am' : 'pm'}`;
    ticks.push({ x: barHToX(h, W, barWin), label: `${wd} ${timeLabel}` });
  }

  // Status – derived from 6-zone boundaries
  const inZone   = mixOffsetH >= sweetR_HBF && mixOffsetH <= sweetL_HBF;
  const earlyOk  = !inZone && mixOffsetH > sweetL_HBF && mixOffsetH <= tooEarlyHBF;
  const tooEarly = !inZone && mixOffsetH > tooEarlyHBF; // drag clamp prevents past
  const nearLate = !inZone && mixOffsetH < sweetR_HBF && mixOffsetH >= goldR2_HBF;
  const tooLate  = mixOffsetH < goldR2_HBF;
  const status   = inZone   ? tRoot('schedulePicker.simpleStatus.ready')
    : earlyOk    ? tRoot('schedulePicker.simpleStatus.earlyOk')
    : tooEarly   ? tRoot('schedulePicker.simpleStatus.tooEarly')
    : nearLate   ? tRoot('schedulePicker.simpleStatus.lateOk')
    : tRoot('schedulePicker.simpleStatus.tooLate');

  // Pointer handling
  function getSvgX(e: React.PointerEvent): number {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return 0;
    return e.clientX - rect.left;
  }
  function onPointerDown(e: React.PointerEvent) {
    e.preventDefault(); e.stopPropagation();
    setDragging(true);
    (e.target as Element).setPointerCapture(e.pointerId);
  }
  function onPointerMove(e: React.PointerEvent) {
    if (!dragging) return;
    e.preventDefault();
    const rawHbf = Math.round(barXToHBF(getSvgX(e), W, barWin) * 4) / 4;
    const maxHBF = nowHBF ? Math.min(barWin - 0.5, nowHBF - 0.25) : barWin - 0.5;
    const hbf = Math.max(0.5, Math.min(maxHBF, rawHbf));
    lastHBFRef.current = hbf;
    // Update local visual only — no applyBlockerOverlap during drag (free movement)
    setLocalHBF(hbf);
  }
  function onPointerUp() {
    if (dragging) {
      onStartChange(new Date(bakeMs - lastHBFRef.current * 3600000));
    }
    setLocalHBF(null);
    setDragging(false);
  }

  // Formatters (locale-aware)
  function fmtHM(d: Date): string {
    const h = d.getHours(), m = d.getMinutes();
    if (isFr) return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, '0')}`;
    const ap = h < 12 ? 'am' : 'pm';
    const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
    return m === 0 ? `${h12}${ap}` : `${h12}:${String(m).padStart(2, '0')}${ap}`;
  }
  function fmtDT(d: Date): string {
    const wd = d.toLocaleDateString(isFr ? 'fr-FR' : 'en-US', { weekday: 'short' });
    return `${wd} ${d.getDate()} · ${fmtHM(d)}`;
  }

  // Use visual (drag) position for blocker colouring during drag
  const inBlocker = blocks.some(b => {
    const bFromHBF = (bakeMs - b.to.getTime())   / 3600000;
    const bToHBF   = (bakeMs - b.from.getTime()) / 3600000;
    return effectiveMixHBF > bFromHBF && effectiveMixHBF < bToHBF;
  });
  const typicalBulkH = kitchenTemp >= 30 ? 0.5 : kitchenTemp >= 28 ? 0.75 : 1.5;
  const bulkEndHBF = effectiveMixHBF - typicalBulkH;
  const bulkEndInBlocker = !inBlocker && bulkEndHBF > 0 && blocks.some(b => {
    const bFromHBF = (bakeMs - b.to.getTime())   / 3600000;
    const bToHBF   = (bakeMs - b.from.getTime()) / 3600000;
    return bulkEndHBF > bFromHBF && bulkEndHBF < bToHBF;
  });
  const dFill   = inBlocker ? '#aaaaaa' : bulkEndInBlocker ? '#C4A030' : '#2B2420';
  const dStroke = inBlocker ? '#999999' : bulkEndInBlocker ? '#7A6010' : 'white';

  return (
    <div
      ref={containerRef}
      style={{ width: '100%', userSelect: 'none', WebkitUserSelect: 'none' as React.CSSProperties['WebkitUserSelect'] }}
    >
      {/* Hint */}
      <div style={{ fontSize: '13px', color: 'var(--smoke)', textAlign: 'center', marginBottom: '8px' }}>
        {locale === 'fr'
          ? <><span style={{ color: '#6B7A5A', fontWeight: 600 }}>Meilleur créneau choisi</span> — glissez le losange pour le changer</>
          : <><span style={{ color: '#6B7A5A', fontWeight: 600 }}>Best start time set</span> — drag the diamond to change it</>}
      </div>
      <svg
        ref={svgRef}
        width={W} height={BAR_SVG_H}
        style={{ display: 'block', touchAction: 'none' }}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
      >
        <defs>
          {/* Clip to bar track shape */}
          <clipPath id="simple-bar-clip">
            <rect x={BAR_PAD} y={BAR_Y} width={W - BAR_PAD * 2} height={BAR_H} rx={9} />
          </clipPath>
          {/* Clip paths for blocker hatches */}
          {blocks.map((b, i) => {
            const hbfFrom = (bakeMs - b.from.getTime()) / 3600000;
            const hbfTo   = (bakeMs - b.to.getTime())   / 3600000;
            const bx1 = barHToX(hbfFrom, W, barWin);
            const bx2 = barHToX(hbfTo, W, barWin);
            return (
              <clipPath key={i} id={`sbc-${barId}-${i}`}>
                <rect x={bx1} y={0} width={Math.max(0, bx2 - bx1)} height={BAR_SVG_H} />
              </clipPath>
            );
          })}
        </defs>

        {/* Background track */}
        <rect x={BAR_PAD} y={BAR_Y} width={W - BAR_PAD * 2} height={BAR_H} fill="#E8E0D5" rx={9} />

        {/* Colour zones (clipped to track) */}
        <g clipPath="url(#simple-bar-clip)">
          {zones.map((z, i) => {
            const zx1 = barHToX(z.from, W, barWin);
            const zx2 = barHToX(z.to, W, barWin);
            return <rect key={i} x={zx1} y={BAR_Y} width={zx2 - zx1} height={BAR_H} fill={z.fill} />;
          })}
        </g>

        {/* Zone labels above bar */}
        {(() => {
          const items = zones.map((z, i) => {
            const zx1 = barHToX(z.from, W, barWin);
            const zx2 = barHToX(z.to, W, barWin);
            return { i, cx: (zx1 + zx2) / 2, width: zx2 - zx1, label: z.label };
          }).filter(item => item.width >= 40);
          const visible: typeof items = [];
          for (const item of items) {
            const prev = visible[visible.length - 1];
            if (!prev || item.cx - prev.cx > 40) visible.push(item);
          }
          return visible.map(item => (
            <text key={item.i} x={item.cx} y={BAR_Y - 6}
              fontSize={9.5} fill="#2B2420" fillOpacity={0.45}
              textAnchor="middle" fontFamily="DM Mono, monospace">
              {item.label}
            </text>
          ));
        })()}

        {/* Bake reference line */}
        <line x1={barHToX(0, W, barWin)} y1={0} x2={barHToX(0, W, barWin)} y2={BAR_AXIS_Y}
          stroke="#6B4423" strokeWidth={1} strokeDasharray="3 3" strokeOpacity={0.25} />

        {/* Blocker columns */}
        {blocks.map((b, i) => {
          const hbfFrom = (bakeMs - b.from.getTime()) / 3600000;
          const hbfTo   = (bakeMs - b.to.getTime())   / 3600000;
          if (hbfFrom <= 0 && hbfTo >= barWin) return null;
          const bx1 = barHToX(hbfFrom, W, barWin);
          const bx2 = barHToX(hbfTo, W, barWin);
          if (bx2 <= bx1) return null;
          const n = Math.ceil((bx2 - bx1 + BAR_SVG_H) / 7) + 2;
          return (
            <g key={i}>
              <rect x={bx1} y={0} width={bx2 - bx1} height={BAR_AXIS_Y} fill="rgba(107, 68, 35,0.09)" />
              <g clipPath={`url(#sbc-${barId}-${i})`}>
                {Array.from({ length: n }, (_, j) => {
                  const ox = bx1 + j * 7 - BAR_AXIS_Y;
                  return (
                    <line key={j} x1={ox} y1={0} x2={ox + BAR_AXIS_Y} y2={BAR_AXIS_Y}
                      stroke="rgba(107, 68, 35,0.16)" strokeWidth={1} />
                  );
                })}
              </g>
              <line x1={bx1} y1={0} x2={bx2} y2={0}
                stroke="rgba(107, 68, 35,0.5)" strokeWidth={2.5} />
            </g>
          );
        })}

        {/* Baseline */}
        <line x1={BAR_PAD} y1={BAR_Y + BAR_H + 1} x2={W - BAR_PAD} y2={BAR_Y + BAR_H + 1}
          stroke="rgba(0,0,0,0.08)" strokeWidth={0.8} />

        {/* Axis line */}
        <line x1={BAR_PAD} y1={BAR_AXIS_Y} x2={W - BAR_PAD} y2={BAR_AXIS_Y}
          stroke="#E8E0D5" strokeWidth={1} />

        {/* Ticks */}
        {(() => {
          const visible: typeof ticks = [];
          for (const t of ticks) {
            const prev = visible[visible.length - 1];
            if (visible.length >= 5) break;
            if (!prev || Math.abs(t.x - prev.x) >= 32) visible.push(t);
          }
          return visible.map((tk, i) => (
            <g key={i}>
              <line x1={tk.x} y1={BAR_AXIS_Y} x2={tk.x} y2={BAR_AXIS_Y + 3}
                stroke="#E8E0D5" strokeWidth={1} />
              <text x={tk.x} y={BAR_AXIS_Y + 12} fontSize={9.5} fill="var(--smoke)"
                fontFamily="DM Mono, monospace" textAnchor="middle">
                {tk.label}
              </text>
            </g>
          ));
        })()}

        {/* Bake marker */}
        {(() => {
          const bx = barHToX(0, W, barWin);
          return (
            <>
              <polygon points={`${bx - 8},${BAR_AXIS_Y} ${bx},${BAR_AXIS_Y - 14} ${bx + 8},${BAR_AXIS_Y}`}
                fill="#6B4423" />
              <text x={bx} y={BAR_AXIS_Y + 12} fontSize={9} fill="#6B4423"
                fontFamily="DM Mono, monospace" textAnchor="middle">
                {tRoot('schedulePicker.bakeLabel')}
              </text>
            </>
          );
        })()}

        {/* Diamond (draggable) */}
        <g style={{ cursor: dragging ? 'grabbing' : 'grab' }} onPointerDown={onPointerDown}>
          <text
            x={Math.min(Math.max(diamondX, 42), W - 42)} y={BAR_Y - 6}
            fontSize={11} fontWeight={700} fill="#3D5A30"
            fontFamily="DM Mono, monospace" textAnchor="middle"
          >
            {tRoot('schedulePicker.zoneLabels.startDough')}
          </text>
          <polygon
            points={`${diamondX},${barCY - BAR_DS} ${diamondX + BAR_DS},${barCY} ${diamondX},${barCY + BAR_DS} ${diamondX - BAR_DS},${barCY}`}
            fill={dFill} stroke={dStroke} strokeWidth={1.5}
          />
          {inBlocker && (
            <>
              <circle cx={diamondX + BAR_DS + 3} cy={barCY - BAR_DS} r={5} fill="rgba(107, 68, 35,0.9)" />
              <text x={diamondX + BAR_DS + 3} y={barCY - BAR_DS + 4}
                fontSize={7} fill="white" textAnchor="middle" fontFamily="DM Mono, monospace">!</text>
            </>
          )}
        </g>
      </svg>

      {/* Colour legend — zone labels vanish when zones are narrow, leaving
          first-time bakers guessing what green/gold/terra mean */}
      <div style={{
        display: 'flex', justifyContent: 'center', gap: '16px', flexWrap: 'wrap',
        marginTop: '4px', fontSize: '11px', color: 'var(--smoke)',
        fontFamily: 'var(--font-ui)',
      }}>
        {([
          ['rgba(107,122,90,0.7)', locale === 'fr' ? 'idéal' : 'sweet spot'],
          ['rgba(156, 130, 72,0.7)', locale === 'fr' ? 'correct' : 'still ok'],
          ['rgba(107, 68, 35,0.45)', locale === 'fr' ? 'risqué' : 'pushing it'],
        ] as const).map(([c, lbl]) => (
          <span key={lbl} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: 10, height: 6, borderRadius: 3, background: c, display: 'inline-block' }} />
            {lbl}
          </span>
        ))}
      </div>

      {/* Info cards */}
      <div style={{ display: 'flex', gap: '8px', marginTop: '8px', justifyContent: 'center' }}>
        <div style={{
          background: 'var(--cream)',
          border: '1.5px solid var(--border)', borderRadius: '16px', padding: '8px 12px',
          textAlign: 'center',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: '.2rem' }}>
            <div style={{ width: 8, height: 8, background: '#2B2420', transform: 'rotate(45deg)', flexShrink: 0 }} />
            <div style={{ fontSize: '12px', color: 'var(--smoke)', fontFamily: 'var(--font-ui)', textTransform: 'uppercase', letterSpacing: '.04em' }}>
              {tRoot('schedulePicker.startDough')}
            </div>
          </div>
          <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--char)', fontFamily: 'var(--font-ui)' }}>
            {fmtDT(pendingStart)}
          </div>
          <div style={{ fontSize: '11px', marginTop: '.1rem', color: inZone ? '#4A7A3A' : (earlyOk || nearLate) ? '#C49A28' : '#6B4423' }}>
            {status}
          </div>
        </div>
        {/* Bake time shown on bar axis — no separate card needed */}
      </div>


    </div>
  );
}

// ── Component ─────────────────────────────────
// v1779291581473456000

// Simple mode (Flo): no chart — just the computed start time, editable.
// The heavy lifting (blocker notes, sourdough re-solve pinning) stays in the
// caller's onStartChange, unchanged from the colour-bar days.
// ── Simple mode: the plan as dated actions ────
// Simple mode has no chart by design, which left the blockers invisible: the
// solver was avoiding them all along, but the only visible consequence was a
// single start time quietly landing on a different hour. A baker who toggles
// "Nights" and sees nothing move concludes the control is broken.
function SimplePlan({ schedule, isFr, movedNote, pendingStart, onEditStart }: {
  schedule: ScheduleResult;
  isFr: boolean;
  movedNote: string | null;
  pendingStart: Date;
  onEditStart: () => void;
}) {
  const when = (d: Date) => fmtCardDT(d,isFr);
  // Same marker vocabulary as the custom-mode plan list: shape carries kind,
  // colour carries curve. Simple mode has no chart and nothing here is
  // editable, so no soft time fields — but the reading is identical.
  // Setup exists to turn a bake time into a start time, and the recipe falls
  // out of that. Mix, into the fridge, out of the fridge, final proof and
  // preheat are all things the baker DOES on the day — they belong to
  // Protocol, and printing them here made the configuration screen a
  // read-only rehearsal of a page that already exists.
  //
  // What is left is the pair that actually gets set: when the dough starts
  // and when it bakes. Same two rows Custom shows, same vocabulary.
  // pendingStart, not schedule.bulkFermStart. bulkFermStart is startTime plus
  // kneadMin — the moment bulk fermentation begins, fifteen minutes after the
  // baker actually starts. Labelling it "Start dough" put a time on screen
  // that was quietly a quarter hour late, and disagreed with the card above
  // it by exactly that much.
  type Row = { t: string; s?: string; d: Date; c: string; m: PlanRow['marker']; edit?: boolean };
  const rows: Row[] = [
    {
      t: isFr ? 'Début de la pâte' : 'Start dough',
      d: pendingStart, c: '#3D5A30', m: 'step', edit: true,
    },
    {
      t: isFr ? 'Cuisson' : 'Bake',
      d: schedule.bakeStart, c: '#7A4A22', m: 'bake',
    },
  ];
  return (
    <div style={{ marginTop: '16px' }}>
      <div style={{ borderTop: '1px solid var(--border)' }}>
        {rows.map((r, i) => (
          <div key={i} style={{ borderBottom: '1px solid var(--border)' }}>
            {/* The editable row is a button in a soft field, the way custom
                mode draws its editable times. The bake row stays plain text:
                that contrast is what teaches which one you can move, with no
                caption spent saying so. */}
            <div
              onClick={r.edit ? onEditStart : undefined}
              style={{
                display: 'flex', alignItems: 'center', gap: '9px', padding: '10px 4px',
                cursor: r.edit ? 'pointer' : 'default',
              }}
            >
              <PlanMarker marker={r.m} color={r.c} />
              <span style={{
                flex: 1, minWidth: 0, fontFamily: 'var(--font-ui)', fontSize: '12.5px',
                color: 'var(--smoke)',
                textTransform: r.m === 'cold' ? 'none' : 'uppercase',
                letterSpacing: r.m === 'cold' ? 0 : '.04em',
                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
              }}>{r.t}</span>
              {r.edit ? (
                <span style={{
                  display: 'inline-flex', alignItems: 'center', gap: '7px',
                  background: 'var(--warm)', border: '1px solid var(--border)',
                  borderRadius: '10px', padding: '7px 11px', minHeight: '38px',
                  fontFamily: 'var(--font-mono, DM Mono, monospace)', fontSize: '15px',
                  fontWeight: 600, color: 'var(--char)',
                  whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums',
                }}>
                  {when(r.d)}
                  <svg width="9" height="6" viewBox="0 0 11 7" fill="none" aria-hidden="true">
                    <path d="M1 1.5L5.5 5.5L10 1.5" stroke="var(--smoke)" strokeWidth="1.6"
                      strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              ) : (
                <span style={{
                  fontFamily: 'var(--font-mono, DM Mono, monospace)', fontSize: '14px',
                  fontWeight: r.m === 'cold' ? 400 : 500,
                  color: r.m === 'cold' ? 'var(--smoke)' : 'var(--char)',
                  whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums',
                }}>{when(r.d)}</span>
              )}
            </div>
            {r.s && (
              <div style={{
                padding: '0 4px 10px 25px', fontSize: '11.5px',
                lineHeight: 1.5, color: 'var(--smoke)', fontFamily: 'var(--font-ui)',
              }}>{r.s}</div>
            )}
          </div>
        ))}
      </div>
      {movedNote && (
        <div style={{
          marginTop: '12px', padding: '0 4px', fontSize: '11.5px',
          lineHeight: 1.5, color: 'var(--smoke)', fontFamily: 'var(--font-ui)',
        }}>{movedNote}</div>
      )}
    </div>
  );
}

// The editor, with no card around it. It used to render a dated panel whose
// only content was the start time — the same start time the plan row beneath
// already showed. Now the row is the display and this is what the row opens.
function SimpleStartTime({ pendingStart, isFr, onStartChange, editing }: {
  pendingStart: Date;
  isFr: boolean;
  onStartChange: (d: Date) => void;
  editing: boolean;
}) {
  const toLocal = (d: Date) => {
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
  };
  if (!editing) return null;
  return (
    <div style={{ marginTop: '10px' }}>
      <div style={{ fontSize: '12px', color: 'var(--smoke)', fontFamily: 'var(--font-ui)', marginBottom: '6px' }}>
        {isFr ? 'Choisissez votre départ' : 'Choose your start'}
      </div>
      <input
        type="datetime-local"
        step={900}
        value={toLocal(pendingStart)}
        onChange={e => { const d = new Date(e.target.value); if (!isNaN(d.getTime())) onStartChange(d); }}
        style={{
          width: '100%', minWidth: 0, maxWidth: '100%', boxSizing: 'border-box',
          padding: '10px 10px',
          border: '1.5px solid var(--gold)', borderRadius: '8px',
          background: 'var(--warm)', color: 'var(--char)',
          fontSize: '14px', fontFamily: 'var(--font-ui)', outline: 'none',
        }}
      />
    </div>
  );
}

// ── Plan list ────────────────────────────────────────────────
// One stacked list, one row per event, in chronological order. Rows are
// separated by hairlines — no boxes, no card fill. Shape carries kind,
// colour carries curve.
export interface PlanRow {
  id: string;
  /** Epoch ms — the list is sorted by this, so a dragged step re-sorts
   *  itself into chronological place. */
  at: number;
  name: string;
  timeText: string;
  endAt?: number;
  waitLabel?: string;
  originalAt?: number;
  marker: 'step' | 'history' | 'cold' | 'bake';
  color: string;
  /** Steps you DO get a soft time field. Things that follow from them —
   *  Out of fridge, Last fed — get plain text. That contrast teaches the
   *  rule with no caption. */
  editable: boolean;
  isHistory?: boolean;
  note?: React.ReactNode;
}

function PlanMarker({ marker, color }: { marker: PlanRow['marker']; color: string }) {
  const box: React.CSSProperties = {
    width: 12, flexShrink: 0, display: 'flex',
    justifyContent: 'center', alignItems: 'center',
  };
  if (marker === 'bake') {
    return (
      <span style={box}>
        <span style={{
          width: 0, height: 0,
          borderLeft: '5px solid transparent', borderRight: '5px solid transparent',
          borderTop: `9px solid ${color}`,
        }} />
      </span>
    );
  }
  if (marker === 'cold') {
    return (
      <span style={box}>
        <span style={{ width: 11, height: 4, borderRadius: 2, background: color, opacity: 0.5 }} />
      </span>
    );
  }
  return (
    <span style={box}>
      <span style={{
        width: 9, height: 9, transform: 'rotate(45deg)',
        background: marker === 'history' ? 'transparent' : color,
        border: marker === 'history' ? `1.5px solid ${color}` : 'none',
        opacity: marker === 'history' ? 0.55 : 1,
      }} />
    </span>
  );
}

function Chevron() {
  return (
    <svg width="9" height="6" viewBox="0 0 9 6" style={{ opacity: 0.45 }}>
      <path d="M1 1 L4.5 5 L8 1" fill="none" stroke="#1A1612" strokeWidth="1.4"
        strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function PlanList({
  rows, focusId, onFocus, onEditTime, editingId, editor, collapseLabel,
}: {
  rows: PlanRow[];
  focusId: string | null;
  onFocus: (id: string) => void;
  onEditTime: (id: string) => void;
  editingId: string | null;
  editor: React.ReactNode;
  collapseLabel: (n: number) => string;
}) {
  const [historyOpen, setHistoryOpen] = useState(false);
  const history = rows.filter(r => r.isHistory);
  // Collapse completed steps only at two or more. A fresh sourdough plan has
  // just "Last fed" behind it, so it stays inline; collapsing a single row is
  // worse than showing it.
  const collapse = history.length >= 2 && !historyOpen;
  const shown = collapse ? rows.filter(r => !r.isHistory) : rows;

  // Every time field gets the width of the widest one. They were sized to
  // their own content, so "Sat 29 Aug · 11:15pm" and "Sun 30 Aug · 6pm"
  // drew two different boxes stacked on each other and the column
  // zig-zagged down the list. Character count is a fair proxy here:
  // the strings share a structure and the figures are tabular.
  const timeColCh = shown.reduce((m, r) => Math.max(m, (r.timeText ?? '').length), 0);

  const rowBtn: React.CSSProperties = {
    display: 'flex', alignItems: 'center', gap: '9px',
    padding: '10px 4px', background: 'none', border: 'none',
    fontFamily: 'var(--font-ui)', textAlign: 'left', cursor: 'pointer',
    borderRadius: '9px', flex: 1, minWidth: 0,
  };

  return (
    <div style={{ marginTop: '14px' }}>
      {collapse && (
        <div style={{ borderTop: '1px solid var(--border)' }}>
          <button
            onClick={() => setHistoryOpen(true)}
            style={{ ...rowBtn, width: '100%', color: 'var(--smoke)', opacity: 0.75, fontSize: '12px' }}
          >
            <PlanMarker marker="history" color="#4A7FA5" />
            <span style={{ flex: 1 }}>{collapseLabel(history.length)}</span>
            <span style={{ transform: 'rotate(-90deg)' }}><Chevron /></span>
          </button>
        </div>
      )}
      {shown.map((r, i) => {
        const focused = focusId === r.id;
        const last = i === shown.length - 1;
        return (
          <div key={r.id} style={{
            borderTop: '1px solid var(--border)',
            borderBottom: last ? '1px solid var(--border)' : undefined,
          }}>
            {/* Two targets, two jobs — SIBLING buttons filling the row. A
                button inside a button is invalid HTML and breaks keyboard
                and screen-reader navigation. */}
            <div style={{
              display: 'flex', alignItems: 'center', width: '100%',
              background: focused ? 'rgba(232,224,213,.55)' : 'none',
              borderRadius: '9px',
            }}>
              <button
                onClick={() => { if (r.marker !== 'cold') onFocus(r.id); }}
                style={{ ...rowBtn, cursor: r.marker === 'cold' ? 'default' : 'pointer' }}
              >
                <PlanMarker marker={r.marker} color={r.color} />
                <span style={{
                  flex: 1, minWidth: 0,
                  fontSize: r.isHistory ? '12px' : '12.5px',
                  color: 'var(--smoke)',
                  textTransform: r.marker === 'cold' || r.isHistory ? 'none' : 'uppercase',
                  letterSpacing: r.marker === 'cold' || r.isHistory ? 0 : '.04em',
                  whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                }}>{r.name}</span>
              </button>
              {editingId === r.id ? (
                <div style={{ padding: '4px 0', minWidth: '150px' }}>{editor}</div>
              ) : r.editable ? (
                <button
                  onClick={() => onEditTime(r.id)}
                  style={{
                    fontFamily: 'var(--font-mono, DM Mono, monospace)', fontSize: '14px',
                    fontWeight: 500, color: 'var(--char)', whiteSpace: 'nowrap',
                    border: 'none', cursor: 'pointer',
                    display: 'inline-flex', alignItems: 'center', gap: '6px',
                    padding: '5px 9px', borderRadius: '9px',
                    background: 'rgba(26,22,18,.045)',
                    boxShadow: 'inset 0 0 0 1px rgba(26,22,18,.05)',
                    fontVariantNumeric: 'tabular-nums',
                    minWidth: `calc(${timeColCh}ch + 34px)`,
                    justifyContent: 'space-between',
                  }}
                >
                  {r.timeText}<Chevron />
                </button>
              ) : (
                <span style={{
                  fontFamily: 'var(--font-mono, DM Mono, monospace)', fontSize: '14px',
                  color: 'var(--smoke)', fontWeight: 400, whiteSpace: 'nowrap',
                  padding: '2px 0', fontVariantNumeric: 'tabular-nums',
                  minWidth: `calc(${timeColCh}ch + 34px)`,
                  textAlign: 'right',
                }}>{r.timeText}</span>
              )}
            </div>
            {/* One note per row, at most — indented, no left rule, no divider
                between a row and its own note. */}
            {r.note && (
              <div style={{
                padding: '0 4px 10px 25px', fontSize: '11.5px',
                lineHeight: 1.5, color: 'var(--smoke)',
              }}>{r.note}</div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function StarterHydrationNotice({ isFr }: { isFr: boolean }) {
  // An assumption, not a question: stated once, quietly, inside the starter card.
  return <p data-starter-hydration style={{ fontSize: 14, lineHeight: 1.5, color: 'var(--smoke)', margin: '16px 0 0' }}>
    {isFr ? 'Le plan suppose un levain liquide à 100 % d’hydratation : autant de farine que d’eau, quel que soit le ratio (1:1:1, 1:2:2…).' : 'Plans assume a liquid starter at 100% hydration: equal weights of flour and water, whatever the ratio (1:1:1, 1:2:2…).'}
  </p>;
}

function findRequiredColdStart(input: {
  start: Date; bake: Date; from: Date; to: Date; now: number;
  blocks: AvailabilityBlock[]; kitchenTemp: number; preheatMin: number; exitLeadMin?: PlanShape; planLadder?: PlanLadder;
  mixerType: MixerType; styleKey: string; numItems?: number; mixingBatches: number;
}) {
  return findFixedBakeSchedule({ ...input, id: 'mix', at: input.start,
    prefHours: 0, hasPreferment: false, prefWarmupHours: 0, supported: true, preferDaytime:true,
    window: () => ({ from: input.from, to: input.to }), methodValid: () => true,
  });
}

function coldTimingMessage(conflict: { requiredHours: number; actualHours: number }, isFr: boolean): string {
  const duration = (hours: number) => `${Math.round(hours * 60)} min`;
  return isFr
    ? `Repos au froid trop court : ${duration(conflict.actualHours)} prévus, au moins ${duration(conflict.requiredHours)} nécessaires pour cette recette. Avancez le pétrissage ou repoussez la cuisson.`
    : `Fridge rest is too short: ${duration(conflict.actualHours)} planned, at least ${duration(conflict.requiredHours)} needed for this recipe. Start mixing earlier or bake later.`;
}

export function ScheduleViewTabs({ value, onChange, id, isFr }: {
  value: 'actions' | 'graph'; onChange: (value: 'actions' | 'graph') => void; id: string; isFr: boolean;
}) {
  const options = ['actions', 'graph'] as const;
  return <div role="tablist" aria-label={isFr ? 'Affichage du planning' : 'Schedule view'} style={{display:'flex',gap:8,marginBottom:16}}>
    {options.map(option => <button key={option} type="button" role="tab" id={`${id}-${option}-tab`}
      aria-controls={`${id}-${option}-panel`} aria-selected={value === option} tabIndex={value === option ? 0 : -1}
      onClick={() => onChange(option)}
      onKeyDown={event => {
        if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
        event.preventDefault();
        const next = event.key === 'Home' ? 'actions' : event.key === 'End' ? 'graph' : option === 'actions' ? 'graph' : 'actions';
        onChange(next);
        document.getElementById(`${id}-${next}-tab`)?.focus();
      }}
      style={{flex:1,minHeight:44,padding:'10px 12px',border:'1px solid var(--border)',borderRadius:12,background:value === option ? 'var(--char)' : 'var(--cream)',color:value === option ? 'var(--cream)' : 'var(--char)',fontFamily:'var(--font-ui)',fontSize:13,fontWeight:600,cursor:'pointer'}}>
      {option === 'actions' ? (isFr ? 'Actions' : 'Action items') : (isFr ? 'Planning visuel' : 'Visual schedule')}
    </button>)}
  </div>;
}

/** Unleavened flatbread has a short preparation plan, not a fermentation solver. */
function UnleavenedSchedulePicker(props: SchedulePickerProps) {
  const isFr = useLocale() === 'fr';
  const localValue = (date: Date) => {
    const copy = new Date(+date - date.getTimezoneOffset() * 60000);
    return copy.toISOString().slice(0, 16);
  };
  const [value, setValue] = useState(() => props.eatTime ? localValue(props.eatTime) : '');
  const [awayFrom, setAwayFrom] = useState('');
  const [awayUntil, setAwayUntil] = useState('');
  const [confirmed, setConfirmed] = useState(!!props.confirmedPlan);
  useEffect(() => { props.onEditingChange?.(!confirmed); return () => props.onEditingChange?.(false); }, [confirmed, props.onEditingChange]);
  const cook = new Date(value);
  const validDate = Number.isFinite(+cook);
  const batches = Math.max(1, Math.min(100, Math.floor(props.mixingBatches ?? 1)));
  const preparationMinutes = 45 + (batches - 1) * kneadMinFor(props.mixerType ?? 'hand', props.styleKey);
  const start = new Date(+cook - preparationMinutes * 60000);
  const cookMinutes = breadActiveCookMinutes(props.styleKey, props.numItems);
  const cookEnd = new Date(+cook + cookMinutes * 60000);
  const candidate = validDate ? buildSchedule(start,cook,props.blocks,props.kitchenTemp,props.preheatMin,props.mixerType ?? 'hand',props.styleKey,props.numItems,batches) : null;
  const busy = !!candidate?.availabilityConflicts?.length;
  const future = validDate && +start >= Date.now();
  const ready = future && !busy && !candidate?.preparationInvalid;
  const rangeFrom = new Date(awayFrom), rangeUntil = new Date(awayUntil);
  const canAddRange = Number.isFinite(+rangeFrom) && +rangeUntil > +rangeFrom;
  function applyAvailability(next: AvailabilityBlock[]) {
    props.onChange(start, cook, next, {preservePlan: true});
    setConfirmed(!!props.inputsOnly);
  }
  function chooseTarget(next: string) {
    if (!next) return;
    const target = new Date(next);
    if (!Number.isFinite(+target)) return;
    setValue(next);
    setConfirmed(!!props.inputsOnly);
    if (props.inputsOnly) props.onChange(new Date(+target-preparationMinutes*60000), target, props.blocks);
  }
  useEffect(() => { props.onPrefermentValidityChange?.(true); }, [props.onPrefermentValidityChange]);
  useEffect(() => { props.onScheduleValidityChange?.(props.startTimeInPast || ready); }, [props.startTimeInPast, ready, props.onScheduleValidityChange]);
  return <section aria-label={isFr ? 'Repos et cuisson' : 'Rest and cook'} style={{ padding: '8px 0' }}>
    <h3 style={{ fontSize: 22, margin: '0 0 12px' }}>{isFr ? 'Repos et cuisson' : 'Rest and cook'}</h3>
    {!props.inputsOnly && <p style={{ lineHeight: 1.5 }}>{isFr ? `Préparez la pâte ${preparationMinutes} min avant cuisson : mélange, 30 min de repos couvert, puis abaisse.` : `Start ${preparationMinutes} minutes before cooking: mix, rest covered for 30 minutes, then roll.`}</p>}
    <label style={{ display: 'block', margin: '20px 0 8px', fontWeight: 500 }} htmlFor="piadina-cook-time">{isFr ? 'Quand commencer la cuisson des piadinas ?' : 'When will you start cooking the piadinas?'}</label>
    <input id="piadina-cook-time" type="datetime-local" value={value} onChange={event => chooseTarget(event.target.value)}
      style={{ width: '100%', boxSizing: 'border-box', minHeight: 48, fontSize: 16, padding: 12, border: '1px solid var(--border)', borderRadius: 12, color: 'var(--char)', background: 'var(--cream)' }} />
    {validDate && <details style={{margin:'12px 0'}}>
      <summary style={{minHeight:44,cursor:'pointer'}}>{isFr?'Mes indisponibilités':'My unavailable times'}{props.blocks.length ? ` · ${selectedAvailabilityCount(props.blocks)}` : (isFr?' (facultatif)':' (optional)')}</summary>
      {props.blocks.map((block,index)=><div key={`${+block.from}-${+block.to}-${index}`}>
        {fmtCardDT(block.from,isFr)} – {fmtCardDT(block.to,isFr)}
        <button type="button" onClick={()=>applyAvailability(props.blocks.filter((_,i)=>i!==index))}>{isFr?'Retirer':'Remove'}</button>
      </div>)}
      <label>{isFr?'Indisponible du':'Unavailable from'}<input type="datetime-local" value={awayFrom} onChange={e=>setAwayFrom(e.target.value)} style={INPUT_STYLE}/></label>
      <label>{isFr?'Jusqu’au':'Until'}<input type="datetime-local" value={awayUntil} onChange={e=>setAwayUntil(e.target.value)} style={INPUT_STYLE}/></label>
      <button type="button" disabled={!canAddRange} onClick={()=>{
        if (!canAddRange) return;
        applyAvailability([...props.blocks,{from:rangeFrom,to:rangeUntil,label:isFr?'Indisponible':'Unavailable'}]);
        setAwayFrom('');setAwayUntil('');
      }}>{isFr?'Ajouter cette indisponibilité':'Add unavailable period'}</button>
    </details>}
    {!props.inputsOnly && <>
    {validDate && <p>{isFr ? 'Commencer à ' : 'Start at '}{fmtCardDT(start, isFr)}</p>}
    {validDate && <p>{isFr ? 'Cuisson terminée vers ' : 'Cooking finished around '}{fmtCardDT(cookEnd, isFr)}{isFr ? ' · une galette à la fois' : ' · one flatbread at a time'}</p>}
    {validDate && !future && <p role="status">{isFr ? `Choisissez une cuisson laissant au moins ${preparationMinutes} min pour préparer la pâte.` : `Choose a cooking time at least ${preparationMinutes} minutes ahead to prepare the dough.`}</p>}
    {busy && <p role="status">{isFr ? 'Une étape tombe pendant une indisponibilité. Décalez la cuisson pour garder ce repos.' : 'A hands-on step overlaps your unavailable time. Move cooking to keep this rest.'}</p>}
    <button type="button" disabled={!ready} onClick={() => {
      props.onChange(start, cook, props.blocks, { preservePlan: true });
      props.onReady?.(); setConfirmed(true);
    }} style={{ width: '100%', minHeight: 48, marginTop: 12, padding: 12, border: 'none', borderRadius: 12,
      background: ready ? 'var(--terra)' : 'var(--border)', color: ready ? 'white' : 'var(--smoke)', fontSize: 16, fontWeight: 600 }}>
      {confirmed ? (isFr ? 'Planning confirmé' : 'Plan confirmed') : (isFr ? 'Valider le planning' : 'Confirm plan')}
    </button></>}
  </section>;
}

/** Round 37 (11): a plan that starts within this many minutes starts "now" (the planner never starts before the next
 *  quarter hour plus 15 minutes to get ready). */
const START_NOW_MIN = 30;

/** Round 37 (A.md): a French list of steps reads in nouns, never an infinitive beside a noun (« Sortir les pâtons à
 *  17h00 et préchauffage à 18h45 tombent… » → « La sortie des pâtons du réfrigérateur à 17h00 et le préchauffage… »). */
const FR_STEP_NOUNS: Record<string, string> = {
  'Sortir les pâtons du réfrigérateur': 'la sortie des pâtons du réfrigérateur',
  'Sortir les pâtons': 'la sortie des pâtons du réfrigérateur',
  'Sortir le pâton du réfrigérateur': 'la sortie du pâton du réfrigérateur',
  'Sortir la pâte du réfrigérateur': 'la sortie de la pâte du réfrigérateur',
  'Pétrir la pâte': 'le pétrissage',
  'Réfrigérer le poolish': 'la mise au frigo du poolish',
};
export function frStepNoun(name: string): string {
  if (FR_STEP_NOUNS[name]) return FR_STEP_NOUNS[name];
  if (/^préchauffage/i.test(name)) return 'le ' + name.charAt(0).toLowerCase() + name.slice(1);
  return name;
}

/** Round 52 (P2): a repeating busy time's days in words: "Mon–Thu", "Mon, Wed, Fri" / « lun.–jeu. ». */
function daysWords(days: number[], fr: boolean): string {
  const order = [1, 2, 3, 4, 5, 6, 0].filter(d => days.includes(d));
  const name = (d: number) => new Date(2026, 10, 29 + d).toLocaleDateString(fr ? 'fr-FR' : enDateTag(), { weekday: 'short' });
  const run = order.length > 2 && order.every((d, i) => i === 0 || [1, 2, 3, 4, 5, 6, 0].indexOf(d) === [1, 2, 3, 4, 5, 6, 0].indexOf(order[i - 1]) + 1);
  return run ? `${name(order[0])}–${name(order[order.length - 1])}` : order.map(name).join(', ');
}
export default function SchedulePicker(props: SchedulePickerProps) {
  return getBreadProtocol(props.styleKey)?.method === 'unleavened'
    ? <UnleavenedSchedulePicker {...props} /> : <FermentedSchedulePicker {...props} />;
}

/** Most work the later-bake search may do before it shows what it found (round 28, B1). */
const TARGET_SEARCH_BUDGET_MS = 8000;
/** Round 149: the work spent, after the later bakes are found, on the nearest earlier one. */
const EARLIER_SEARCH_MS = 2500;
const REPLAN_SEARCH_BUDGET_MS = 4000;
/** Round 56 (owner: the search never freezes the page): a search that yields between its probes (one starter plan or
 * one dough draft each), so it can run in slices (`startReplanJob`, the later-bake search) or at once (`runSync`). */
type SearchWork<T> = Generator<void, T, void>;
function runSync<T>(work: SearchWork<T>): T { let step = work.next(); while (!step.done) step = work.next(); return step.value; }
/** Most work one slice of a search does before the page has the thread back. */
const SEARCH_SLICE_MS = 40;
/** The next task, after the browser has had its turn (input, paint): a message, else a timeout. */
function nextTask(fn: () => void) {
  if (typeof MessageChannel === 'undefined') { setTimeout(fn, 0); return; }
  const channel = new MessageChannel();
  channel.port1.onmessage = () => { channel.port1.close(); fn(); };
  channel.port2.postMessage(null);
}
/** Round 123: the feed ratio of a plan just applied, until its own planner passes it on; else for the planner after it. */
let leavingRatio: { ratio: 1 | 2 | 4 | 5 | 10; start: number; bake: number } | null = null;
/** The sourdough replan in progress (one at a time across pickers: a newer one supersedes it). */
let activeReplanJob: { async: boolean; cancel: () => void; drain: () => void } | null = null;
function FermentedSchedulePicker({ cover, secondFeedPeakAt, jarHolds, askBake = null, askBed = false, onBakeAsked, madeForLine, longBulk = false, onLongBulkChange, onPlanSearchingChange, starterLocationAnswered = true, starterMatureAnswered = true, afterBakeInput, onUseCalculatedYeast,fasterStyle,onFasterStyle, enteredYeastShownPct, schedulerSection = 'all', simpleStarterAnswer = null, starterBulkFactor = 1, autoStarterPct = null, onAutoStarterPctChange, keptStarterPlan = false, holdStarterPct = false, canRaiseStarterPct, otherBakeBusy = NO_BLOCKS, jarFeeds = NO_JAR_FEEDS, fridgeTimeH = null, replanPending = false, onReplanHandled, yeastPctOverride, prefYeastPctOverride, entryNightNode, planEntry, entryTimingFor, poolishStorage = 'auto', bigaStorage = 'auto', poolishPeakAtMix, onSimpleDecisionChange, prefermentFlourPct,doughMassG,hydrationPct,flourTempC,targetDoughTemp, inputsOnly=false, planInline, decisionSheet=false, onDecisionSheetClose, onDecisionSheetBack, completedMixAt, execution, remainingRule, validateMadeFormula, replanRequested=false, onAcceptReplan, onCancelReplan, startTime, eatTime, blocks, preheatMin, exitLeadMin, preheatExtraMin = 0, ovenShare, onOvenKept, servedAt, mixerType = 'hand', numItems, mixingBatches = 1, mixerCapacityG, itemWeight, wastePct = 0, onEditQuantity, confirmedPlan = false, timingOverrides = {}, styleKey, kitchenTemp, schedule, onChange, bakeType = 'pizza', isSourdough = false, onFeedTimeChange, onStarterEventsChange, savedStarterEvents = [], prefermentType = 'none', onPrefermentValidityChange, onScheduleValidityChange, onPrefOffsetChange, onPrefGoesInFridgeChange, onFridgeOutTimeChange, onUsingPeak2Change, onFeed2TimeChange, onStarterFridgeInTimeChange, onStarterStateChange, starterLocation: starterLocationProp, planningMode: planningModeProp, lastFedTime: lastFedTimeProp, knownPeakTime: knownPeakTimeProp, onStarterLocationChange, onPlanningModeChange, onLastFedTimeChange, onKnownPeakTimeChange, hasNotFedYet: hasNotFedYetProp = null, onHasNotFedYetChange, lastFedAge: lastFedAgeProp, starterMature: starterMatureProp, starterHasRye: starterHasRyeProp, onStarterMatureChange, onStarterHasRyeChange, onLastFedAgeChange, lastFeedRatio: lastFeedRatioProp, onLastFeedRatioChange, nextFeedRatio: nextFeedRatioProp, onNextFeedRatioChange, nextFeedRatioOverride: nextFeedRatioOverrideProp, onNextFeedRatioOverrideChange, ratioMode: ratioModeProp, onRatioModeChange, onStarterPeakTimeChange, starterTimingValid: starterTimingValidProp = true, onStarterTimingValidityChange, mode = 'custom', readyTimeOffsetMinutes, readyTimeLabel, readyTimeNote, onReady, onEditingChange, fridgeTemp = 6, sessionRestored = false, savedPrefOffsetHours, savedPrefGoesInFridge, recipeGenerated = false, flourStrength = 1.0, startTimeInPast = false, tang = 'balanced', onTangChange ,planLadder}: SchedulePickerProps) {
  // A baker-chosen starter % lengthens or shortens the levain room-temperature
  // bulk (starterBulkFactor). The solver windows add the same hours the
  // schedule builder does, so scoring, card and chart stay on one bulk.
  const starterBulkDeltaH = isSourdough && styleKey ? sourdoughBulkH(styleKey, kitchenTemp) * (starterBulkFactor - 1) : 0;
  // A bounded search may probe the plan at another levain % (a raised
  // inoculation) or another last-feed ratio. Every solver and draft check of
  // that probe reads these, so the probe is built on one bulk and one ratio.
  const probeBulkFactorRef = useRef<number | null>(null);
  const appliedLeverRef=useRef<{bake:number;pct:number}|null>(null);
  const probeRatioRef = useRef<1 | 2 | 4 | 5 | 10 | null>(null);
  // Round 55: dough drafts built by the starter search, by their full inputs (see DraftBuildCache).
  const draftCacheRef = useRef<DraftBuildCache>(new Map());
  const searchDeadlineRef = useRef<number | null>(null);
  // A fixed-mix probe whose plan fails with the bake-relative revival start retries with
  // the revival started from that mix (deriveStarterPeakTime, evaluateStarterCandidate),
  // only inside the requested bake's fallback passes (revivalRetryRef, searchStarterCandidate).
  const probeRevivalFromMixRef = useRef(false);
  const revivalRetryRef = useRef(false);
  // Round 29 (B1): the after-work fridge hold for a counter starter, only once every earlier pass found nothing.
  const holdLaterRef = useRef(false);
  // Round 61e/62: the dough weights of a mix's quarters, kept across this picker's solves (the searches solve the same bake
  // many times); one per picker (round 62: a module-wide map made a bake's plan depend on the bakes planned before it).
  const quarterMixWeightsRef = useRef(new Map<string, number>());
  // Round 62: the counter starter's deferred depletion, forced on or off by a search (night rule) or a remount's re-derivation.
  // A probe setting of the search (searchProbeRefs): a sliced or cancelled replan never leaves it set for anything else.
  /** Round 134 (owner, 30 Dec 2026; Tom: noon refused without a search, 4pm planned with ONE feed): the time floor counted the
   *  revival's two feeds. A last pass for a fridge starter searches again with the floor of one feed. */
  const oneFeedRef = useRef(false);
  const deferModeRef = useRef<'auto' | 'on' | 'off'>('auto');
  // Round 62: with the depletion deferred, candidates with more undeclared night steps than this are not valid (night rule).
  const nightCapRef = useRef<number | null>(null);
  // Round 52 (5, Singapore): the S1 search saw a plan for this bake with no feed in the busy times (it had more steps in
  // them in all): "every feeding plan has a feed during your busy times" would then be untrue, so it is not said.
  const feedFreeSeenRef = useRef(false);
  // A fixed revival start (ms) for one probe: the revival feed timed from the pre-mix feed so the
  // starter needs no fridge spell between them (eveningRevival, round 6 B3).
  const probeRevivalAtRef = useRef<number | null>(null);
  const solverBulkFactor = () => probeBulkFactorRef.current ?? starterBulkFactor;
  // Round 115: the longer warm bulk of a cool kitchen (coolBulkStretch) multiplies the levain % factor. Every search
  // starts from today's bulk (`baseBulkFactor`), so what it finds is main's plan; coolBulkPreferenceG then tries the
  // longer bulk at the same bake. Once a step is recorded the plan's own bulk is the base.
  const bulkStretch = isSourdough ? coolBulkStretch(kitchenTemp) : 1;
  const plainBulkFactor = longBulk ? Math.round(starterBulkFactor / bulkStretch * 1000) / 1000 : starterBulkFactor;
  const longBulkKept = () => longBulk && (!!execution || completedMixAt !== undefined || !!keptStarterPlan);
  const baseBulkFactor = () => longBulkKept() ? starterBulkFactor
    : autoStarterPct != null && !holdStarterPct ? 1 : longBulk ? plainBulkFactor : starterBulkFactor;
  /** The least share of the warm bulk a probed plan runs before the bedtime fridge (a preference pass only; null: the engine's half). */
  const bulkShareFloorRef = useRef<number | null>(null);
  // Round 120: the search takes only a rise that spans the night (overnightRise), for the plan with less levain.
  const overnightRiseRef = useRef(false);
  /** The bake and feed ratio of the overnight plan just found where nothing else fits: its search runs again at that ratio. */
  const overnightAtRef = useRef('');
  const overnightRiseOn = () => overnightRiseRef.current || probeBulkFactorRef.current === null && longBulk && autoStarterPct != null && autoStarterPct < referenceStarterPct(kitchenTemp);
  // Round 53: the same-day room plan of a levain dough in a hot kitchen (sameDayLevainWindowH), searched only in the
  // requested bake's last pass and the suggestions' last lever (sameDayRef). A plan already at a mix that close to the
  // bake (a pinned or displayed mix within the same-day window) is judged on that window: cold plans start ≥ 10 h ahead.
  const sameDayRef = useRef(false);
  // Round 56: the probe settings a search sets for its own probes. A search in slices keeps its own values between its
  // slices; everything else (renders, the other search) sees them at rest.
  const searchProbeRefs = [probeBulkFactorRef, bulkShareFloorRef, overnightRiseRef, probeRatioRef, probeRevivalFromMixRef, revivalRetryRef, holdLaterRef, oneFeedRef, probeRevivalAtRef, sameDayRef, searchDeadlineRef, feedFreeSeenRef, deferModeRef, nightCapRef] as Array<{ current: unknown }>;
  const [planSearching, setPlanSearching] = useState(false);
  /** One slice of a search: its probe settings in, work up to SEARCH_SLICE_MS, its settings out (kept when it ends). */
  function searchSlicer<T>(work: SearchWork<T>, budgetShift: boolean) {
    let state = searchProbeRefs.map(ref => ref.current);
    let pausedAt: number | null = null;
    return (sliceMs = SEARCH_SLICE_MS): { done: true; value: T } | { done: false } => {
      const outside = searchProbeRefs.map(ref => ref.current);
      searchProbeRefs.forEach((ref, i) => { ref.current = state[i]; });
      const started = performance.now();
      // The replan's budget counts its work, not the time the page had between slices.
      if (budgetShift && pausedAt != null && searchDeadlineRef.current != null) searchDeadlineRef.current += started - pausedAt;
      let step: IteratorResult<void, T>;
      try { do step = work.next(); while (!step.done && performance.now() - started < sliceMs); }
      catch (error) { searchProbeRefs.forEach((ref, i) => { ref.current = outside[i]; }); throw error; }
      if (step.done) return { done: true, value: step.value };
      state = searchProbeRefs.map(ref => ref.current);
      searchProbeRefs.forEach((ref, i) => { ref.current = outside[i]; });
      pausedAt = performance.now();
      return { done: false };
    };
  }
  /** A sourdough replan: its first slice now (most finish in it, as before), the rest between frames, "Finding a
   * time…" meanwhile; a newer replan cancels it. Its plan is applied by its last slice; `onDone` runs after. */
  function startReplanJob(work: SearchWork<void>, onDone?: () => void) {
    // A replan asked for in the same task as the one before it (the effects of one commit) runs after that one's plan is
    // applied, as when every replan ran at once: the one before is finished first (`drain`). A replan already running
    // between frames is stale once a newer one is asked for: it is cancelled.
    if (activeReplanJob) { if (activeReplanJob.async) activeReplanJob.cancel(); else activeReplanJob.drain(); }
    let cancelled = false;
    const slice = searchSlicer(work, true);
    const job = { async: false, cancel: () => { cancelled = true; }, drain: () => {} };
    activeReplanJob = job;
    const settled = () => { if (activeReplanJob === job) activeReplanJob = null; setPlanSearching(false); onPlanSearchingChange?.(false); };
    const finish = () => { settled(); onDone?.(); };
    // Unit harnesses that read the plan at once may ask for the whole search in one slice (globalThis.__bhSearchSync).
    const sync = !!(globalThis as unknown as { __bhSearchSync?: boolean }).__bhSearchSync;
    let first: boolean;
    try { first = slice(sync ? Infinity : SEARCH_SLICE_MS).done; } catch (error) { settled(); throw error; }
    if (first) { finish(); return; }
    job.drain = () => {
      cancelled = true;
      let done = false;
      try { while (!done) done = slice(Infinity).done; } catch (error) { settled(); throw error; }
      finish();
    };
    setPlanSearching(true); onPlanSearchingChange?.(true);
    // A picker that unmounts lets its replan finish: the page still gets the plan (a newer replan cancels it).
    const resume = () => {
      if (cancelled) return;
      job.async = true;
      let done: boolean;
      try { done = slice().done; } catch (error) { settled(); throw error; }
      if (done) finish(); else nextTask(resume);
    };
    nextTask(resume);
  }
  const sameDayWindow = (factor = solverBulkFactor()) => isSourdough && styleKey ? sameDayLevainWindowH(styleKey, kitchenTemp, factor, preheatMin, mixerType, numItems, mixingBatches) : null;
  const sameDayAt = (mixMs: number | null | undefined, bakeMs: number) => {
    const w = sameDayWindow();
    if (!w) return null;
    return sameDayRef.current || (mixMs != null && Number.isFinite(mixMs) && bakeMs - mixMs <= (w.max + 0.25) * 3600000 && bakeMs > mixMs) ? w : null;
  };
  const solverBulkDeltaH = () => isSourdough && styleKey ? sourdoughBulkH(styleKey, kitchenTemp) * (solverBulkFactor() - 1) : 0;
  function thermalInputs(method:string,inFridge:boolean){
    return planThermal({styleKey, kitchenTemp, fridgeTemp, mixerType, targetDoughTemp, prefermentFlourPct, doughMassG, hydrationPct, flourTempC},method,inFridge);
  }
  function warmupFor(method:string,inFridge:boolean){return requiredPrefWarmupH(thermalInputs(method,inFridge));}
  function cooldownFor(method:string,inFridge:boolean){return requiredPrefCooldownH(thermalInputs(method,inFridge));}
  // A baker-entered preferment yeast times the preferment window (round 7, prefermentYeast.ts): the yeast
  // model read backwards with the preferment's medium and the same path the recipe doses it on.
  function prefYeastTimingFor(method:string,inFridge:boolean){
    if(prefYeastPctOverride===undefined||isSourdough||method!==prefermentType||(method!=='poolish'&&method!=='biga'))return null;
    return prefermentYeastTiming(method as FlourPreferment,prefYeastPctOverride,inFridge,{kitchenTemp,fridgeTemp,planMinH:commercialPrefermentWindow(method,inFridge,kitchenTemp,styleKey,fridgeTemp)?.min,
      massG:prefermentMassG(method as FlourPreferment,doughMassG,hydrationPct,prefermentFlourPct),warmupH:warmupFor(method,inFridge),cooldownH:cooldownFor(method,inFridge)});
  }
  /** The preferment's target window: the entered yeast's when there is one, else the planner's optimum. */
  function prefTargetH(method:string,inFridge:boolean){
    return planPrefTargetH(planCtx(),method,inFridge);
  }
  // Biga storage (D1): the cool spot is open to the planner when chosen, or in 'auto' in a kitchen ≤ 20 °C.
  const bigaCoolAllowed=bigaCoolOffered(bigaStorage,kitchenTemp);
  const bigaYeastStorage:'auto'|'fridge'|'room'=bigaStorage==='cool'?'room':bigaStorage;
  /** The storages a biga plan may use, in order: the fridge first; the cool spot only when no fridge plan fits ('auto'), or alone when chosen. */
  function bigaModes():boolean[]{return bigaPlanModes(bigaStorage,kitchenTemp);}
  /** The storages an entered preferment yeast can use, best first (null without one). */
  function prefYeastModes(preferFridge:boolean):boolean[]|null{
    if(prefYeastPctOverride===undefined||isSourdough||(prefermentType!=='poolish'&&prefermentType!=='biga'))return null;
    return prefermentYeastStorages(prefermentType,prefermentType==='biga'?bigaYeastStorage:poolishStorage,preferFridge,bigaCoolAllowed).filter(inFridge=>!!prefYeastTimingFor(prefermentType,inFridge));
  }

  const readyOffset = Number.isFinite(readyTimeOffsetMinutes) && readyTimeOffsetMinutes! > 0 ? readyTimeOffsetMinutes! : 0;
  const [editBoundaryMessage,setEditBoundaryMessage]=useState<string|null>(null);
  // Round 99: an Apply tap the draft's check refused (keyed to that draft) and a suggested bake that no longer fitted
  // at the tap (keyed to the bake it was offered for); both are said, never a silent return.
  const [applyRefusal,setApplyRefusal]=useState<{key:string;reason:string|null}|null>(null);
  const [staleChoice,setStaleChoice]=useState<number|null>(null);
  const pickerOpenedRef=useRef(false);
  const t = useTranslations('scheduler');
  const tRoot = useTranslations();
  const tCommon = useTranslations('common');
  const locale = useLocale();
  const isFr = locale === 'fr';
  // Persist the canonical cooking anchor even when a restored target has passed.
  const alreadySet = eatTime !== null && Number.isFinite(+eatTime);
  const panCook = getBreadProtocol(styleKey)?.cooking === 'griddle';
  const targetLabel = panCook
    ? (isFr ? 'Quand commencer la cuisson des pains ?' : 'When will you start cooking the breads?')
    : bakeType === 'pizza'
      ? (isFr ? 'Quand enfourner la première pizza ?' : 'When will the first pizza go into the oven?')
      : breadOvenQuestion(styleKey, numItems ?? 1, isFr);
  // Skip phase 1 when a saved cooking target exists (return-to-edit case)
  const [phase, setPhase] = useState<PickerPhase>(() => alreadySet ? 'start_confirm' : 'bake_time');
  const [pendingEatTime, setPendingEatTime] = useState<Date>(eatTime ?? new Date());
  const [pendingStart, setPendingStart] = useState(startTime);
  // A recorded mix is the plan's mix (round 20, critical 3): the picker's start follows it, so the editor,
  // Preparation and the Recipe plan the remaining steps from the same fixed time. A picker mounted before the
  // record kept the planned start and every edit then failed the recorded-mix check ("No slot found").
  const recordedMixMs=completedMixAt??(execution?.method==='none'?execution.actualAt:undefined);
  if(recordedMixMs!==undefined&&+pendingStart!==recordedMixMs)setPendingStart(new Date(recordedMixMs));
  // eatTimeSet: false on first visit until baker picks a date
  const [eatTimeSet, setEatTimeSet] = useState(alreadySet);
  // startComputed: false until engine runs at least once; true on return-to-edit
  const [startComputed, setStartComputed] = useState(alreadySet);

  const [showCustom, setShowCustom] = useState(false);
  const [sleepHoursOpen, setSleepHoursOpen] = useState(false);
  const [presetTick, setPresetTick] = useState(0);
  const [weekdayAnswered, setWeekdayAnswered] = useState(false);
  // The work hours are edited right after turning the chip on; a chip already on shows its hours once, on the chip
  // (18 Nov 2026 retention round 3: chip and editable row said the same fact twice).
  const [workHoursOpen, setWorkHoursOpen] = useState(false);
  const [customLabel, setCustomLabel] = useState('');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  // Round 93: the "1 other bake scheduled" row opens in place (display only).
  const [otherBakesOpen, setOtherBakesOpen] = useState(false);
  const otherBakesListId = useId();
  // Round 27 (H7): a busy time can repeat every day or on weekdays, under its own name.
  const [customRepeat, setCustomRepeat] = useState<CustomBusyTime['repeat']>('once');
  // Round 52 (P2, Singapore): the days a repeating time falls on, as chips (Mon–Fri for weekdays, every day for daily).
  const [customDays, setCustomDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [isNarrow, setIsNarrow] = useState(false);
  const [blockerNote, setBlockerNote] = useState<string | null>(null);
  // Simple mode has no chart, so the start row IS the control. Its open state
  // lives here rather than inside the editor, because the row that opens it
  // and the field it opens are siblings now, not parent and child.
  const [simpleEditingStart, setSimpleEditingStart] = useState(false);
  // Set when a blocker toggle actually shifts the plan, so the baker is told
  // what moved and why instead of watching a time change for no stated reason.
  const [movedNote, setMovedNote] = useState<string | null>(null);
  const blockerMoveRef = useRef<{ prevStart: number; labels: string[] } | null>(null);
  const [guardNote, setGuardNote] = useState<string | null>(null);
  const [windowTooShort, setWindowTooShort] = useState(false);
  const [suggestedBakeTimeBread, setSuggestedBakeTimeBread] = useState<Date | null>(null);
  const minTotalRTRef = useRef(2.5);
  const [recommendedColdH, setRecommendedColdH] = useState<number>(() => {
    const d = STYLE_FERM_DEFAULTS[styleKey] ?? FERM_FALLBACK;
    return d.coldH ?? 0;
  });
  const dateInputRef = useRef<HTMLInputElement>(null);
  // Deferred apply for the native date picker on touch devices.
  // iOS fires a `change` event (valued today) the moment the wheel opens;
  // applying eatTime immediately runs the solver + re-renders and the native
  // sheet dismisses before the baker can pick a date. On coarse pointers we
  // apply on blur (sheet closed), with a debounced fallback that waits until
  // the input is no longer focused.
  const applyDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(()=>()=>{if(applyDebounceRef.current)clearTimeout(applyDebounceRef.current);},[]);
  // Solver-initiated parent notifications: guard against update loops.
  // Fallback/far-horizon solver paths call onChange mid-solve; if the parent
  // re-renders with fresh array/Date identities the sourdough effect re-runs
  // the solver, which notifies again → React #185 (observed with a week+
  // revival starter + next-morning bake). Skip identical values and damp
  // runaway repeats within a tick window.
  const lastSolverNotifyRef = useRef<{ s: number; e: number } | null>(null);
  const solverNotifyBudgetRef = useRef<{ t: number; n: number }>({ t: 0, n: 0 });
  function notifyFromSolver(start: Date, et: Date, blks: AvailabilityBlock[]) {
    const s = start.getTime(), e = et.getTime();
    if (solverNotificationAlreadySynced(lastSolverNotifyRef.current, {s, e}, {s: startTime.getTime(), e: eatTime?.getTime()})) return;
    const now = Date.now();
    if (now - solverNotifyBudgetRef.current.t > 500) solverNotifyBudgetRef.current = { t: now, n: 0 };
    if (++solverNotifyBudgetRef.current.n > 4) return;
    lastSolverNotifyRef.current = { s, e };
    onChange(start, et, blks);
  }
  const [pickerDateTime, setPickerDateTime] = useState<string>(() => {
    if (alreadySet && eatTime) {
      const d = new Date(+eatTime);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const hh = String(d.getHours()).padStart(2, '0');
      const mi = String(d.getMinutes()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}T${hh}:${mi}`;
    }
    return '';
  });
  // Split state for custom time picker UI
  const [pickerDate, setPickerDate] = useState<string>(() => {
    if (alreadySet && eatTime) {
      const d = new Date(+eatTime);
      return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    }
    return '';
  });
  const [pickerHour, setPickerHour] = useState<number>(() => alreadySet && eatTime ? new Date(+eatTime).getHours() : 18);
  const [pickerMinute, setPickerMinute] = useState<number>(() => {
    if (alreadySet && eatTime) {
      const m = new Date(+eatTime).getMinutes();
      return m;
    }
    return 0;
  });
  const [dismissedConflict, setDismissedConflict] = useState(false);

  // Sourdough state — new UX vars
  const [starterLocation, setStarterLocation]   = useState<'rt' | 'fridge'>(starterLocationProp ?? 'rt');
  const [planningMode, setPlanningMode]         = useState<'last_fed' | 'know_peak'>(planningModeProp ?? 'last_fed');
  const savedFedClock=useRef<{hour:number;minute:number}|null>(lastFedTimeProp?{hour:lastFedTimeProp.getHours(),minute:lastFedTimeProp.getMinutes()}:null);
  const [lastFedTime, setLastFedTime]           = useState<Date | null>(lastFedTimeProp ?? null);
  const [knownPeakTime, setKnownPeakTime]       = useState<Date | null>(knownPeakTimeProp ?? null);
  // Derived for BakeGuide backward compat
  const [simpleStarterUncertain, setSimpleStarterUncertain] = useState(!starterTimingValidProp);
  useEffect(() => { if (!starterTimingValidProp) setSimpleStarterUncertain(true); }, [starterTimingValidProp]);
  // Planning around the baker's day is the point of the app: the busy-times question starts open.
  // Later bakes (the weekday question answered once) open on the folded one-line summary (round 31, A2).
  // "Yes, ready now" with a far-off bake: the plan refreshes the starter once more.
  const [simpleReadyRefresh,setSimpleReadyRefresh] = useState(false);
  // Simple asks one question ("Where is your starter now?"); the last feed behind
  // the plan is our assumption, so it is never printed as something the baker said.
  const lastFedAssumed = mode === 'simple' && isSourdough && (simpleReadyRefresh || simpleStarterAnswer !== null);
  const [starterMature, setStarterMature]       = useState(starterMatureProp ?? true);
  const [starterHasRye, setStarterHasRye]       = useState(starterHasRyeProp ?? false);
  const [fridgeOutTime, setFridgeOutTime]       = useState<Date | null>(null);
  const [solverResult, setSolverResult]         = useState<SourdoughSolverResult | null>(null);
  const [lastFeedRatio, setLastFeedRatio]         = useState<1 | 2 | 4 | 5 | 10>(lastFeedRatioProp ?? 1);
  // Round 55 (Bangkok: "Move the refresh or adjust its ratio" offered nothing to tap): plain words; the times that fit
  // are listed under it.
  // Round 150 (Camille: her starter at its peak, an evening out added, and "Your starter won't be at its best"): with a
  // starter just fed, it is the busy times that leave no plan.
  const starterPeakGuidance=keptStarterPlan&&blocks.length>0?(isFr?`Aucun planning ne tient à ${fmtCardHM(pendingEatTime,true)} avec votre levain et vos horaires.`:`No plan fits ${fmtCardHM(pendingEatTime,false)} with your starter and your busy times.`)
    :isFr
    ?`Votre levain ne sera pas à point pour ${fmtCardHM(pendingEatTime,true)}.`
    :`Your starter won’t be at its best by ${fmtCardHM(pendingEatTime,false)}.`;
  const simpleKnownPeakConflict = mode === 'simple' && isSourdough && planningMode === 'know_peak'
    && !!knownPeakTime && !knownPeakMixUsable(pendingStart, knownPeakTime,
      getPrefPeakH_RT('sourdough', kitchenTemp, styleKey) * (starterHasRye ? 0.8 : 1) * (starterMature ? 1 : 1.2) * (1 + 0.5 * Math.log(lastFeedRatio)));
  const starterTimingValid = !simpleKnownPeakConflict && (mode !== 'simple' || !simpleStarterUncertain
    || !!solverResult?.starterEvents.length);

  const savedEventLabels: Record<StarterEventKind, [string,string]> = {
    last_fed:['Last fed','Dernier rafraîchi'], refresh:['Feed the starter','Rafraîchir le levain'], intermediate_refresh:['Feed the starter','Rafraîchir le levain'], pre_mix:['Final feed','Rafraîchi final'], fridge_in:['Refrigerate starter','Réfrigérer le levain'], fridge_out:['Take the starter out','Sortir le levain'], known_peak:['Starter peak','Levain à son pic'],
  };
  const suggestedBakeTime=solverResult?.suggestedBakeTime;
  const labelEvent = (event:StarterEvent, _index:number, all:readonly StarterEvent[]) => ({...event, label:starterFeedLabelFor(event, all, isFr) ?? event.label});
  const displayStarterEvents = simpleKnownPeakConflict ? [] : (solverResult?.starterEvents ?? savedStarterEvents.map(event => ({...event, label:savedEventLabels[event.kind][locale === 'fr' ? 1 : 0], isDraggable:false}))).map(labelEvent);

  const eventsCallback=useRef(onStarterEventsChange);
  eventsCallback.current=onStarterEventsChange;
  const eventSignature = JSON.stringify(isSourdough ? solverResult?.starterEvents ?? [] : []);
  useEffect(() => {
    // A newly mounted planner has no result yet; preserve the saved events
    // until the solver publishes the replacement schedule.
    if (simpleKnownPeakConflict) eventsCallback.current?.([]);
    else if (!isSourdough || solverResult) eventsCallback.current?.(isSourdough ? solverResult!.starterEvents : []);
  }, [eventSignature, isSourdough, simpleKnownPeakConflict]); // eslint-disable-line react-hooks/exhaustive-deps

  // Set by the sourdough solver when the bake has no executable future slot.
  // Effects that invoke the solver must not immediately re-open the plan panel
  // after that explicit blocker has cleared a stale result.
  const sourdoughPlanBlockedRef = useRef(false);
  const [refeedSuggestion, setRefeedSuggestion] = useState<Date | null>(null);
  const [mixOverride, setMixOverride]           = useState(false);
  const [hasNotFedYet, setHasNotFedYet]         = useState<boolean | null>(hasNotFedYetProp ?? null);
  const [lastFedAge, setLastFedAge]             = useState<'today'|'yesterday'|'days23'|'days45'|'week'|null>(lastFedAgeProp ?? null);
  const [handedRatio] = useState(() => leavingRatio && isSourdough && (ratioModeProp ?? 'recommend') === 'recommend' && (nextFeedRatioOverrideProp ?? null) === null
    && leavingRatio.start === +startTime && leavingRatio.bake === (eatTime ? +eatTime : NaN) ? leavingRatio.ratio : null);
  const handedRef = useRef(handedRatio !== null);
  useEffect(() => { leavingRatio = null; if (handedRatio !== null) onNextFeedRatioChange?.(handedRatio); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [nextFeedRatio, setNextFeedRatio]         = useState<1 | 2 | 4 | 5 | 10>(handedRatio ?? nextFeedRatioProp ?? lastFeedRatioProp ?? 1);
  const nextFeedRatioState = nextFeedRatio;
  const [nextFeedRatioOverride, setNextFeedRatioOverride] = useState<1 | 2 | 4 | 5 | 10 | null>(nextFeedRatioOverrideProp ?? null);
  const [ratioMode, setRatioMode] = useState<'recommend' | 'keep'>(ratioModeProp ?? 'recommend');
  const [lastFeedRatioEditing, setLastFeedRatioEditing] = useState(false);
  const [showTasteInfo, setShowTasteInfo]       = useState(false);
  // The "Signs your starter is ready" / "Reading your dough" disclosures lived
  // on the two boxed cards and were removed with them, deliberately: readiness
  // cues are protocol, not planning. They belong to BakeGuide's readyWhen
  // sections and LearnModal (preferment_ready, poke_test, bulk), which already
  // cover them in more depth. The plan step is for scheduling; the baker is
  // planning here, not baking.

  // Sync sourdough state from props when they change (session restore case).
  // Without this, props restored asynchronously after mount don't reach the
  // solver because state is stuck at initial null/default values.
  useEffect(() => {
    if (lastFedTimeProp !== undefined && lastFedTimeProp !== lastFedTime) {
      setLastFedTime(lastFedTimeProp ?? null);
    }
  }, [lastFedTimeProp]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (knownPeakTimeProp !== undefined && knownPeakTimeProp !== knownPeakTime) {
      setKnownPeakTime(knownPeakTimeProp ?? null);
    }
  }, [knownPeakTimeProp]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (starterLocationProp !== undefined && starterLocationProp !== starterLocation) {
      setStarterLocation(starterLocationProp);
    }
  }, [starterLocationProp]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (planningModeProp !== undefined && planningModeProp !== planningMode) {
      setPlanningMode(planningModeProp);
    }
  }, [planningModeProp]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (starterMatureProp !== undefined && starterMatureProp !== starterMature) setStarterMature(starterMatureProp); }, [starterMatureProp]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (starterHasRyeProp !== undefined && starterHasRyeProp !== starterHasRye) setStarterHasRye(starterHasRyeProp); }, [starterHasRyeProp]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (lastFedAgeProp !== undefined && lastFedAgeProp !== lastFedAge) {
      setLastFedAge(lastFedAgeProp ?? null);
    }
  }, [lastFedAgeProp]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (lastFeedRatioProp !== undefined && lastFeedRatioProp !== lastFeedRatio) {
      setLastFeedRatio(lastFeedRatioProp);
    }
  }, [lastFeedRatioProp]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (handedRef.current) { handedRef.current = false; return; } // the page hears of the handed ratio in this same update
    if (nextFeedRatioProp !== undefined && nextFeedRatioProp !== nextFeedRatio) {
      setNextFeedRatio(nextFeedRatioProp);
    }
  }, [nextFeedRatioProp]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep ratioMode state synced from prop (session restore).
  useEffect(() => {
    if (ratioModeProp !== undefined && ratioModeProp !== ratioMode) {
      setRatioMode(ratioModeProp);
    }
  }, [ratioModeProp]); // eslint-disable-line react-hooks/exhaustive-deps

  // When override is null AND ratioMode === 'keep', nextFeedRatio follows lastFeedRatio.
  // Under 'recommend', the engine's recommendation flows in via the Stage-2 effect below.
  useEffect(() => {
    if (ratioMode === 'keep' && nextFeedRatioOverride === null && nextFeedRatio !== lastFeedRatio) {
      setNextFeedRatio(lastFeedRatio);
      onNextFeedRatioChange?.(lastFeedRatio);
    }
  }, [lastFeedRatio, nextFeedRatioOverride, ratioMode]); // eslint-disable-line react-hooks/exhaustive-deps

  // Stage 2: auto-apply engine's ratio recommendation.
  // Triggers only when:
  //   - ratioMode === 'recommend' (engine is allowed to suggest)
  //   - Baker hasn't overridden (override is null — chips removed but kept for safety)
  //   - Solver found a recommendation different from current nextFeedRatio
  // Convergence: once applied, solver re-runs and finds same recommendation
  // (stable plan). No further changes.
  const ratioApplyHistoryRef = useRef<number[]>([]);
  // Baker-pinned refresh time (dragged refresh diamond), ms epoch. A ref, not
  // state: the solver must read the just-committed value synchronously.
  // Cleared on any input change / blocker change / bake-time change.
  const manualRefreshRef = useRef<number | null>(timingOverrides.refresh??null);
  // Baker-pinned pre-mix/future-feed time (dragged Pre-mix diamond in a
  // non-Peak-2 plan). Same lifecycle as manualRefreshRef.
  const manualFeed2Ref = useRef<number | null>(timingOverrides.feed??null);
  // Baker-pinned MIX time (dragged Start Dough diamond). Unlike refresh /
  // pre-mix pins, the dragged mix previously lived only in pendingStart, so
  // any effect-triggered re-solve (e.g. a solver-applied ratio change)
  // recomputed the ideal mix and the dragged diamond snapped back. Same
  // lifecycle as manualRefreshRef: cleared on any input / bake-time /
  // blocker change and on Reset.
  const manualMixRef = useRef<number | null>(timingOverrides.mix??(confirmedPlan ? +startTime : null));
  // Blocks the solver actually validated against (effectiveBlocks at the
  // last solve). The blocked-hours disclosure must read THIS, not the parent
  // blocks prop — the prop can lag pill toggles (observed live: a feed at
  // 11am flagged as blocked by a Work block the baker had just switched off).
  const lastSolvedBlocksRef = useRef<AvailabilityBlock[] | null>(null);
  // Round 56: while a replan runs in slices its plan is not applied yet; the ratio it recommends is read once it is (as
  // when the replan ran at once), never the recommendation of the plan it replaces.
  const ratioDeferredRef = useRef(false);
  // Round 123: a search that ends may start another (the feed ratio it recommends): the "Before your recipe" question waits
  // for the last one. A tap between the two was lost: its plan was replaced.
  const [planSettled, setPlanSettled] = useState(!isSourdough);
  useEffect(() => {
    if (!isSourdough) { setPlanSettled(true); return; }
    setPlanSettled(false);
    if (planSearching) return;
    const timer = setTimeout(() => setPlanSettled(true), 200);
    return () => clearTimeout(timer);
  }, [isSourdough, planSearching, nextFeedRatio, solverResult]);
  useEffect(() => {
    if (planSearching) { ratioDeferredRef.current = true; return; }
    applyRecommendedRatio();
  }, [solverResult?.recommendedNextFeedRatio, nextFeedRatioOverride, ratioMode]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (planSearching || !ratioDeferredRef.current) return;
    ratioDeferredRef.current = false;
    applyRecommendedRatio();
  }, [planSearching]); // eslint-disable-line react-hooks/exhaustive-deps
  function applyRecommendedRatio() {
    leavingRatio = null; // still on the page: its own effect does it
    if (ratioMode === 'keep') return;
    if (nextFeedRatioOverride !== null) return;
    const rec = solverResult?.recommendedNextFeedRatio;
    if (rec == null) return;
    if (rec === nextFeedRatio) { ratioApplyHistoryRef.current.length = 0; return; }
    // Oscillation guard — in tight windows (e.g. week+ revival + next-morning
    // bake) ratio A makes the plan too short → engine recommends B → with B
    // the plan fits → engine recommends A again → infinite apply loop
    // (React #185). If we're about to re-apply a ratio we already cycled
    // through, keep the current one and stop.
    const hist = ratioApplyHistoryRef.current;
    if (hist.includes(rec)) { hist.length = 0; return; }
    hist.push(nextFeedRatio);
    if (hist.length > 4) hist.shift();
    setNextFeedRatio(rec);
    onNextFeedRatioChange?.(rec);
  }

  // StarterState kept for BakeGuide compat — derived from new vars
  const starterState: StarterState = starterLocation === 'fridge'
    ? (fridgeOutTime ? 'fridge_fed' : 'fridge_unfed')
    : 'rt_fed';

  // Preferment offset state (non-sourdough)
  const [prefOffsetH, setPrefOffsetH] = useState<number>(() =>
    (sessionRestored || confirmedPlan) && Number.isFinite(savedPrefOffsetHours) ? savedPrefOffsetHours! : getPrefOptH(prefermentType, kitchenTemp, prefermentType === 'biga' && savedPrefGoesInFridge !== false)
  );
  const restoredCommercialPlan = useRef(sessionRestored ? {
    type: prefermentType, mix: startTime.getTime(), bake: eatTime?.getTime(),
    offset: savedPrefOffsetHours, fridge: savedPrefGoesInFridge, blocks: JSON.stringify(blocks),
  } : null);

  // Recommendation ghost diamond + fallback popup
  const [recommendedHBF, setRecommendedHBF] = useState<number | null>(null);
  const [showFallbackPopup, setShowFallbackPopup] = useState(false);
  const [fallbackOptions, setFallbackOptions] = useState<{
    outsideZone: { mixHBF: number; qualityPct: number } | null;
    inBlocker:   { mixHBF: number; overlapMin: number } | null;
  } | null>(null);
  const hasManuallyDragged = useRef(confirmedPlan);
  const [hasDragged, setHasDragged] = useState(false);
  // Tracks whether the recommendation algo chose fridge or RT poolish.
  // This is the single source of truth — render-time display reads this,
  // not an independent re-computation from mixOffsetH.
  const [algoChoseFridge, setAlgoChoseFridge] = useState<boolean>(() => (sessionRestored || confirmedPlan) ? (savedPrefGoesInFridge ?? true) : true);
  // A biga in a cool spot (D1): only when the baker chose it, or when the planner's 'auto' search took it
  // because no fridge plan fitted (bigaChoseCool). Kept apart from the poolish's algoChoseFridge so a
  // biga never inherits a poolish's room storage.
  const [bigaChoseCool, setBigaChoseCool] = useState<boolean>(() => (sessionRestored || confirmedPlan) && prefermentType === 'biga' && savedPrefGoesInFridge === false);
  function noteChosenStorage(inFridge:boolean){setAlgoChoseFridge(inFridge);if(prefermentType==='biga')setBigaChoseCool(!inFridge);}
  const [constraintsOpen, setConstraintsOpen] = useState(false);
  const [adjustOpen, setAdjustOpen] = useState(false);
  // Plan-list focus: the row whose NAME button was tapped. That step is
  // highlighted on the chart and everything else drops back.
  const [focusRow, setFocusRow] = useState<string | null>(null);
  // One edit at a time. A drag supersedes an applied suggestion rather than
  // stacking on it — a row showing both "7:30pm" and "Moved to 5:00pm" was
  // the failure this replaces.
  const [appliedSuggestion, setAppliedSuggestion] = useState<{ id: string; from: number } | null>(null);
  const [skipPoolishNote, setSkipPoolishNote] = useState(false);
  // True when algo found a poolish slot but scored red (under-fermentation risk).
  // Distinct from skipPoolishNote (window too short); neither hides the selected method.
  const [prefAlgoRed, setPrefAlgoRed] = useState(false);
  // Which plan-list row has its time field open.
  const [starterPins,setStarterPins]=useState<{mix:number|null;feed:number|null;refresh:number|null}|null>(null);
  const keyBaselineRef=useRef<string|null>(null);
  const [keyAdjusted,setKeyAdjusted]=useState(false);
  const [keyDragging,setKeyDragging]=useState(false);
  const [manualTimes,setManualTimes]=useState<TimingOverrides>(timingOverrides);
  const [searchFailed,setSearchFailed]=useState(false);
  // A pinned mix the busy times no longer allow, kept on screen with the nearest mix that works (round 7, Task 2).
  const [unkeptPin,setUnkeptPin]=useState<{mix:number;nearest:number|null}|null>(null);
  const manualTimesRef=useRef<TimingOverrides>(timingOverrides);
  const draftOverridesRef=useRef<TimingOverrides>({});
  const hasTimingOverrides=Object.keys(manualTimes).length>0;
  function rememberOverrides(value:TimingOverrides){manualTimesRef.current=value;setManualTimes(value);}

  const [editingRow, setEditingRow] = useState<string | null>(null);
  // Stable: ScheduleKeyTimings reports open/closed from an effect keyed on this callback.
  const planInlineRef = useRef(planInline); planInlineRef.current = planInline;
  const handleKeyEditorOpen = useCallback((open: boolean) => { setKeyEditorOpen(open); }, []);
  const handleInlineClose = useCallback(() => { planInlineRef.current?.onClose(); }, []);
  const [keyEditorOpen,setKeyEditorOpen]=useState(false);
  useEffect(() => { onEditingChange?.(keyEditorOpen||editingRow !== null); return () => onEditingChange?.(false); }, [keyEditorOpen,editingRow, onEditingChange]);
  const [editingEnabled, setEditingEnabled] = useState(false);
  const [draftRowTime, setDraftRowTime] = useState('');
  const [editBaseTimes,setEditBaseTimes]=useState<EditTimes|null>(null);
  const [lastEditedRow, setLastEditedRow] = useState<string | null>(null);
  const [undoTimes,setUndoTimes]=useState<{start:Date;bake:Date;offset:number;blocks:AvailabilityBlock[]}|null>(null);
  const [alternativeBake,setAlternativeBake]=useState<Date|null>(null);
  const [noLaterBake,setNoLaterBake]=useState(false);
  const acceptedBakeRef=useRef<number|null>(null);
  // A bake time the baker moved to in this editor (round 13, item 1): its plan is new, so the "historical preparation"
  // guard of replanCurrentSchedule does not hold it at the seed (now), which read "too long" / "in the past".
  const movedBakeRef=useRef<number|null>(null);
  function beginRowEdit(id:string,at:number) {
    setEditBaseTimes(null);
    const d=new Date(at);
    setDraftRowTime(new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16));
    setEditingEnabled(true);setEditingRow(id);setLastEditedRow(null);setAlternativeBake(null);setNoLaterBake(false);
  }
  const readinessEditorRef = useRef<HTMLInputElement>(null);
  const availabilityControlsRef = useRef<HTMLDetailsElement>(null);
  // Simple: the bake the baker moved away from, so the move can be undone.
  const [simpleMoved,setSimpleMoved]=useState<{from:Date;to:number}|null>(null);
  const pickerDateTimeRef = useRef<string>(pickerDateTime);
  const [localBlocks, setLocalBlocks] = useState<AvailabilityBlock[]>(blocks);
  const lastFridgeArrangementRef=useRef(blocks.find(block=>block.fridgeRemoval)?.fridgeRemoval);
  const [fridgeArrangementChanged,setFridgeArrangementChanged]=useState(false);
  // The blocks the solver must see, always current.
  //
  // Five call sites used to pass the `blocks` PROP straight into
  // findOptimalPositionSourdough, with a comment claiming the prop was the
  // single source of truth. It is not: for sourdough the live source is
  // localBlocks, and the prop lags by a render (see the note at the
  // localBlocks sync effect below). At mount that lag is not cosmetic — the
  // default-nights effect writes night blocks into localBlocks and solves
  // correctly, then the [pendingEatTime] effect's setTimeout(0) lands and
  // RE-SOLVES with the still-empty prop, throwing that plan away.
  //
  // The result was a first render whose Nights chip read ON while the plan on
  // screen was the nights-OFF plan. Every toggle afterwards was correct and
  // deterministic, so the sweep's A -> B -> A read it as a round-trip
  // divergence when in fact only A was wrong. Measured: state A was
  // byte-identical to the nights-OFF state B, and pre-seeding the prop with
  // night blocks made A equal C.
  //
  // Written synchronously in applyAndUpdate and refreshed after every commit,
  // so a deferred solve can never read a stale set.
  // A generated plan that is being resumed is already decided, and re-solving
  // it is what moved Start Dough, the poolish and the mix while the bake time
  // sat still: the solver works backward from the bake time, so it holds
  // eatTime and re-derives everything else — and because it will not place a
  // start in the past, it clamps to now and slides the whole protocol forward.
  // Correct when planning, wrong when the dough is already made.
  //
  // Guarded at the two solver entry points rather than on the effects that
  // call them. There are several such effects — the mount solve, the bake-time
  // effect, the sourdough constraint effect that "owns the solver for that
  // path" — and guarding them one by one is how the first attempt at this
  // missed the sourdough case entirely. One gate, both doors.
  //
  // Released a tick after mount, so this only ever suppresses the mount pass.
  // Everything the baker does afterwards, including editing the bake time,
  // re-plans normally — that is the escape hatch for someone who had not
  // actually started.
  const resumeFrozenRef = useRef(sessionRestored || confirmedPlan);
  // Starter answers given while the mount freeze holds are not a resumed plan: they are new input,
  // and the constraint effect below skipped them. When the freeze ends, re-run it if they changed
  // (16 Nov 2026: answers landing inside the 150 ms on the Custom Starter step were never planned,
  // so the bake-time step had no feeds; CI's levain-starter-step flake, reproduced 4/4).
  const starterInputSig = JSON.stringify([lastFedTimeProp?.getTime?.() ?? null, knownPeakTimeProp?.getTime?.() ?? null, starterLocationProp, planningModeProp, starterMatureProp, starterHasRyeProp, lastFeedRatioProp, lastFedAgeProp, tang]);
  const mountStarterSigRef = useRef(starterInputSig);
  const latestStarterSigRef = useRef(starterInputSig);
  latestStarterSigRef.current = starterInputSig;
  const [starterSolveKick, setStarterSolveKick] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => {
      const wasFrozen = resumeFrozenRef.current;
      resumeFrozenRef.current = false;
      if (wasFrozen && latestStarterSigRef.current !== mountStarterSigRef.current) setStarterSolveKick(k => k + 1);
    }, 150);
    return () => clearTimeout(t);
  }, []);

  const solverBlocksRef = useRef<AvailabilityBlock[]>(blocks);
  // Keep localBlocks in sync with the parent's blocks prop. Without this, any
  // sourdough re-solve NOT triggered by a chip toggle (e.g. age/location/
  // taste/ratio change → useEffect re-solve) could read a STALE localBlocks
  // and pass a blocker-violating plan as green. The chip-toggle path
  // (applyAndUpdate) sets localBlocks synchronously; this useEffect catches
  // every other prop update.
  useEffect(() => {
    solverBlocksRef.current = blocks;
    setLocalBlocks(blocks);
  }, [blocks]);

  const prefLabel = prefermentType === 'poolish' ? tRoot('preferment.makePoolish')
    : prefermentType === 'biga' ? tRoot('preferment.makeBiga')
    : (prefermentType === 'levain' || isSourdough) ? tRoot('preferment.feedStarter')
    : tRoot('preferment.makePreferment');

  function applyTimePick(date: string, hour: number, minute: number) {
    const hh = String(hour).padStart(2, '0');
    const mi = String(minute).padStart(2, '0');
    const dt = `${date}T${hh}:${mi}`;
    pickerDateTimeRef.current = dt;
    setPickerDateTime(dt);
    // The field shows these: a programmatic pick (Undo after a suggested bake)
    // must move it too, not only the plan.
    setPickerDate(date);setPickerHour(hour);setPickerMinute(minute);
    updateEatTime(dt);
    if (date) { confirmBakeTime(); }
  }
  useEffect(() => {
    if (askBake === null) return;
    const d = new Date(askBake), two = (n: number) => String(n).padStart(2, '0');
    onBakeAsked?.();
    applyTimePick(`${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`, d.getHours(), d.getMinutes());
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [askBake]);

  function updateEatTime(dt: string) {
    if (!dt || dt.length < 16) return;
    const [datePart, timePart] = dt.split('T');
    const [yyyy, mm, dd] = datePart.split('-').map(Number);
    const [hh, mi] = timePart.split(':').map(Number);
    const d = new Date(yyyy, mm - 1, dd, hh, mi, 0, 0);
    let seedStart=pendingStart;
    if (+d!==+pendingEatTime && !execution && !completedMixAt) {
      const defaults=STYLE_FERM_DEFAULTS[styleKey] ?? FERM_FALLBACK;
      const preferredHours=(defaults.preferredColdH ?? defaults.coldH ?? 0)+(climateRtH(defaults.rtH,kitchenTemp,isSourdough)+starterBulkDeltaH);
      seedStart=new Date(Math.max(Date.now(),+d-preferredHours*3600000));
      movedBakeRef.current=+d;
      if(isSourdough && ratioMode==='recommend' && nextFeedRatioOverride===null) {
        setNextFeedRatio(lastFeedRatio);
        onNextFeedRatioChange?.(lastFeedRatio);
      }
      setPendingStart(seedStart);
      setStartComputed(false);
      rememberOverrides({});
      draftOverridesRef.current={};
      ratioApplyHistoryRef.current.length=0;
      setAppliedSuggestion(null);
      setSuggestedBakeTimeBread(null);
      setStarterPins(null);
      setSolverResult(null);
      manualMixRef.current=null;manualFeed2Ref.current=null;manualRefreshRef.current=null;
      lastSolverNotifyRef.current=null;
      acceptedBakeRef.current=null;
      resumeFrozenRef.current=false;
    }
    setPendingEatTime(d);
    setEatTimeSet(true);
    const firstBakeBlocks = !eatTimeSet && !sessionRestored && blocks.length===0
      ? personBlocksForBake(new Date(),d,loadProfile()?.blockers ?? DEFAULT_BLOCKERS,loadCustomBusy(),otherBakeBusy)
      : blocks;
    solverBlocksRef.current = firstBakeBlocks;
    setLocalBlocks(firstBakeBlocks);
    onChange(seedStart, d, firstBakeBlocks);
  }

  function computeAndApplyRecommendation(
    currentBlocks: AvailabilityBlock[],
    et: Date,
  ) {
    if (resumeFrozenRef.current) return;
    // Reset prefAlgoRed at start — prevents stale state from previous run
    setPrefAlgoRed(false);
    setWindowTooShort(false);
    setSuggestedBakeTimeBread(null);

    // Sourdough uses its own engine — non-sourdough schedule computation must not run.
    // Pass currentBlocks as blocksOverride so the solver sees the same blockers
    // the caller intended (matches applyAndUpdate's explicit-blocks contract).
    if (isSourdough) {
      findOptimalPositionSourdough(et, undefined, currentBlocks);
      return;
    }
    // A chosen yeast amount fixes the fermentation length; search availability
    // around that length instead of the style's default.
    if ((yeastPctOverride !== undefined || !!fridgeTimeH) && !hasPrefActive && yeastTimingFor(et, currentBlocks)) {
      replanCurrentSchedule(currentBlocks, manualTimesRef.current, true);
      return;
    }
    // With a poolish or biga, an entered final-dough yeast (mix-to-bake) or preferment yeast (the
    // preferment window) takes the same path: the fixed-bake search with those windows (round 7).
    if (hasPrefActive && (yeastPctOverride !== undefined && yeastTimingFor(et, currentBlocks) || !!prefYeastModes(prefGoesInFridge)?.length)) {
      replanCurrentSchedule(currentBlocks, manualTimesRef.current, true);
      return;
    }

    // Round 15 (O2): the automatic plan is one pure function (automaticCommercialPlan); the picker applies it.
    const plan = automaticCommercialPlan(planCtx(), currentBlocks, et, manualTimesRef.current);
    minTotalRTRef.current = plan.minTotalRT;
    // Guard: bake time in the past
    if (plan.kind === 'past') {
      setGuardNote(tRoot('schedulePicker.guardPast'));
      return;
    }
    // Guard: window too short for any fermentation
    if (plan.kind === 'short') {
      setWindowTooShort(true);
      setGuardNote(null);
      setStartComputed(false);
      if (bakeType === 'bread') {
        const minNeededH = plan.preferredColdH + plan.minTotalRT + 1;
        const suggested  = new Date(Date.now() + minNeededH * 3600000);
        suggested.setMinutes(0, 0, 0);
        suggested.setHours(suggested.getHours() + 1);
        const sh = suggested.getHours();
        if (sh < 7) {
          suggested.setHours(7, 0, 0, 0);
          if (suggested <= new Date()) suggested.setDate(suggested.getDate() + 1);
        } else if (sh > 22) {
          suggested.setDate(suggested.getDate() + 1);
          suggested.setHours(7, 0, 0, 0);
        }
        setSuggestedBakeTimeBread(suggested);
      }
      return;
    }
    setRecommendedColdH(plan.expectedColdH);
    if (plan.kind === 'direct' && plan.guardShort) {
      setGuardNote(isFr
        ? 'Créneau court : surveillez la levée avant de cuire.'
        : 'Short window: check the rise before baking.');
    } else {
      setGuardNote(null);
    }

    if (plan.kind === 'preferment') {
      // findOptimalPosition computes per-candidate clamp: maxPrefOffset = min(rawPrefOffset, nowHBF - candidate - 0.25).
      setPrefOffsetH(plan.optimalPrefOffset);
      onPrefOffsetChange?.(plan.optimalPrefOffset);
      // Retain a short-window diagnostic; never erase the selected preferment.
      setSkipPoolishNote(plan.skipPoolish);
      if (plan.skipPoolish) setPrefAlgoRed(false);
      const chosen=plan.chosen;
      if(chosen.result.found||chosen.result.preparationRepaired){
        const times=chosen.result.candidate.times;
        noteChosenStorage(chosen.inFridge);setPendingStart(times.start);setPrefOffsetH(times.prefHours);
        setStartComputed(true);setSearchFailed(!chosen.result.found);setPrefAlgoRed(!chosen.result.found);setWindowTooShort(false);
        setShowFallbackPopup(false);setGuardNote(null);setBlockerNote(null);
        onChange(times.start,et,currentBlocks,{preservePlan:true,prefOffsetHours:times.prefHours,prefInFridge:chosen.inFridge,timingOverrides:manualTimesRef.current});
      }else{
        setSearchFailed(true);setPrefAlgoRed(true);setStartComputed(false);
        // No plan: the preferment shown never starts in the past, nor longer than its storage takes (round 11, item 2).
        const held=shownPrefHours(plan.optimalPrefOffset,pendingStart,plan.inFridge);
        if(held!==plan.optimalPrefOffset){setPrefOffsetH(held);onPrefOffsetChange?.(held);}
      }
      return;
    }
    setSkipPoolishNote(false);
    const { result, sweetCenter, sweetFrom } = plan;
    // Unified decision tree — single source of truth for all scheduler states.
    // score 2: mix green, no poolish (RT-only styles)  → silent success
    // score 0, slot found outside zone  → success with tight-window note in mix card
    // score 0, no slot, sweetCenter free  → guard note (window too tight)
    // score 0, no slot, sweetCenter blocked  → popup (genuine full conflict)
    if (plan.popup) {
      // Genuine conflict — every valid position is blocked
      const outsideHBF = result.mixHBF;
      const maxDist = Math.max(1, sweetFrom - sweetCenter);
      const dist = Math.abs(outsideHBF - sweetCenter);
      const qualityPct = Math.max(50, Math.round(100 - (dist / maxDist) * 40));
      const overlapMin = (() => {
        const bakeMs2 = et.getTime();
        for (const b of currentBlocks) {
          const s = (bakeMs2 - b.from.getTime()) / 3600000;
          const e = (bakeMs2 - b.to.getTime())   / 3600000;
          const lo = Math.max(Math.min(s, e), sweetCenter - 1);
          const hi = Math.min(Math.max(s, e), sweetCenter + 1);
          if (hi > lo) return Math.round((hi - lo) * 60);
        }
        return 30;
      })();
      setFallbackOptions({
        outsideZone: { mixHBF: outsideHBF, qualityPct },
        inBlocker:   { mixHBF: sweetCenter, overlapMin },
      });
      setRecommendedHBF(null);
      setShowFallbackPopup(true);
    } else {
      // Valid slot found (score 1–4) or score 0 with sweetCenter free
      // A proposed start speaks in quarter hours, at least 15 minutes from now.
      const newStart = plan.times.start;
      setRecommendedHBF(result.mixHBF);
      setShowFallbackPopup(false);
      setPendingStart(newStart);
      notifyFromSolver(newStart, et, currentBlocks);
      setDismissedConflict(true);
      // Score 0 with sweetCenter free: tight window note via existing guardShort path
      if (result.score === 0 && !result.mixInBlocker) {
        setGuardNote(isFr
        ? 'Créneau court : surveillez la levée avant de cuire.'
        : 'Short window: check the rise before baking.');
      } else {
        setBlockerNote(null);
      }
    }
  }

  useEffect(() => {
    const check = () => setIsNarrow(window.innerWidth < 600);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // On mount: if bake time already set (refresh / return-to-edit),
  // always run the recommendation engine before showing the graph
  useEffect(() => {
    if (!alreadySet) return;
    if (hasManuallyDragged.current) return;
    // If a session was restored, trust the saved times — do not recompute.
    // Baker already planned this; engine would overwrite their schedule.
    if (sessionRestored || confirmedPlan) {
      setStartComputed(true);
      onReady?.();
      return;
    }
    // The starter constraint effect owns this calculation. A delayed raw
    // starter solve here could overwrite a validated default-Nights agenda.
    if(isSourdough)return;
    setTimeout(() => {
      computeAndApplyRecommendation(solverBlocksRef.current, pendingEatTime);
      setStartComputed(!isSourdough || !sourdoughPlanBlockedRef.current);
      onReady?.();
    }, 0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!eatTimeSet || resumeFrozenRef.current) return;
    if (acceptedBakeRef.current === +pendingEatTime) {
      acceptedBakeRef.current = null;
      setStartComputed(true);
      return;
    }
    if (Object.keys(manualTimesRef.current).length) {
      // The starter constraint effect owns this bake change; commercial plans
      // replan here. Neither path may turn an explicit pin into a suggestion.
      if (!isSourdough) replanCurrentSchedule(solverBlocksRef.current,manualTimesRef.current);
      return;
    }
    if (confirmedPlan) {
      setPendingStart(startTime);
      setHasDragged(true);
      hasManuallyDragged.current = true;
      manualMixRef.current = +startTime;
      if (isSourdough) findOptimalPositionSourdough(pendingEatTime, startTime, solverBlocksRef.current);
      setStartComputed(true);
      onReady?.();
      return;
    }
    setStartComputed(false);
    setShowFallbackPopup(false);
    setDismissedConflict(false);
    setGuardNote(null);
    setHasDragged(false);
    hasManuallyDragged.current = false;
    manualRefreshRef.current = null;
    manualFeed2Ref.current = null;
    manualMixRef.current = null;
    ratioApplyHistoryRef.current.length = 0;
    if (isSourdough) {
      const sfDef = STYLE_FERM_DEFAULTS[styleKey ?? ''] ?? FERM_FALLBACK;
      const sweetCenter = ((sfDef.preferredColdH ?? sfDef.coldH ?? 0)
        + (climateRtH(sfDef.rtH, kitchenTemp, isSourdough) + starterBulkDeltaH) + Math.max(1, (sfDef.minTotalFermH ?? 12) + starterBulkDeltaH)) / 2;
      setPendingStart(new Date(pendingEatTime.getTime() - sweetCenter * 3600000));
      // Sourdough re-arms itself in the constraint effect below, which owns
      // the solver for that path.
      return;
    }

    // This effect blanks the plan panel on every bake-time change, and until
    // now the only thing that brought it back was confirmBakeTime's timeout.
    // That left the invariant living in the callers — four of them plus two
    // deferred touch paths — so any change that reached setPendingEatTime by
    // another road reset the panel and never restored it. Coming back from
    // the recipe and editing the bake time is one of those roads.
    //
    // The effect that clears it now also restores it. A valid future bake
    // time can no longer leave the panel hidden, whichever control moved it.
    if (isNaN(pendingEatTime.getTime())) return;
    const t = setTimeout(() => {
      computeAndApplyRecommendation(solverBlocksRef.current, pendingEatTime);
      setStartComputed(!isSourdough || !sourdoughPlanBlockedRef.current);
      onReady?.();
    }, 0);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingEatTime]);

  // The page flags explicit method/amount changes (yeast amount, poolish
  // storage). They are usually made on another step while this picker is
  // unmounted, so the flag — not a change-only effect — carries them here, and
  // they replan even a resumed session.
  useEffect(() => {
    if (!replanPending || !eatTimeSet || isNaN(pendingEatTime.getTime())) return;
    resumeFrozenRef.current = false;
    // Sourdough replans through the full starter search (it owns its pins).
    const t = setTimeout(() => {
      const starterIncomplete = planningMode==='last_fed'&&(!lastFedTime||lastFedAge===null) || planningMode==='know_peak'&&!knownPeakTime;
      // Round 56: a sourdough replan may finish in later slices; the page hears it is handled once its plan is applied.
      if (isSourdough) { if (!startTimeInPast && !starterIncomplete) { replanCurrentSchedule(solverBlocksRef.current, manualTimesRef.current, true, false, () => onReplanHandled?.()); return; } }
      else computeAndApplyRecommendation(solverBlocksRef.current, pendingEatTime);
      onReplanHandled?.();
    }, 0);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [replanPending, eatTimeSet]);

  // Auto-regenerate preset blocks when bake date changes
  // Round 101 (5): the nights and weekdays the window just left held, so a preset with nothing to cover there (a bake
  // two hours away, as Bake again pre-fills) is applied to the first window that holds one. Asleep read ticked in the
  // short window, then unticked once the bake moved to a day with nights before it, and the plan was made with no night.
  const presetWindowRef = useRef<{nights:number;workdays:number}|null>(null);
  useEffect(() => {
    const freshWorkdays = getWorkdaysInWindow(blockerWindowStart, pendingEatTime);
    const freshNights   = getNightsInWindow(blockerWindowStart, pendingEatTime);
    const had = presetWindowRef.current;
    if (eatTimeSet) presetWindowRef.current = { nights: freshNights.length, workdays: freshWorkdays.length };
    if (!eatTimeSet || confirmedPlan || resumeFrozenRef.current) return;
    // A window that held nights or workdays keeps the baker's answer for this bake (blocks removed there stay removed).
    const saved = had ? loadProfile()?.blockers ?? DEFAULT_BLOCKERS : null;
    const lateWork = !!saved?.work.enabled && had!.workdays === 0 && freshWorkdays.length > 0;
    const lateNights = !!saved?.sleep.enabled && had!.nights === 0 && freshNights.length > 0;
    const wasWorkActive = lateWork || blocks.some(b => b.label.startsWith('Work · '));
    // Night preset labels are `<Weekday> night` (suffix), not `Night · ` —
    // the old prefix check never matched, so nights were both (a) never
    // regenerated on date change and (b) kept as stale "custom" blocks below.
    const wasNightActive = lateNights || blocks.some(b => b.label.endsWith(' night'));
    // The baker's repeating busy times are re-made for the new window, like the presets (round 27, H7).
    const repeating = loadCustomBusy().filter(c => c.repeat !== 'once' && blocks.some(b => b.label === c.label));
    if (!wasWorkActive && !wasNightActive && !repeating.length) return;

    // Keep any custom blocks (non-preset), then re-add active presets
    const repeatingLabels = repeatingBusyLabels(repeating);
    const customBlocks = blocks.filter(
      b => !b.label.startsWith('Work · ') && !b.label.endsWith(' night') && !repeatingLabels.has(b.label)
    );
    const newBlocks = [
      ...customBlocks,
      ...customBlocksForBake(blockerWindowStart, pendingEatTime, repeating),
      ...(wasWorkActive  ? freshWorkdays.map(d => ({ from: d.blockStart, to: d.blockEnd, label: d.label })) : []),
      ...(wasNightActive ? freshNights.map(n => ({ from: n.blockStart, to: n.blockEnd, label: n.label })) : []),
    ];
    applyAndUpdate(newBlocks, true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingEatTime]);

  // Sourdough constraint re-evaluation when key inputs change
  useEffect(() => {
    if (!isSourdough || !eatTimeSet || resumeFrozenRef.current || startTimeInPast) return;
    if (planningMode==='last_fed'&&(!lastFedTime||lastFedAge===null) || planningMode==='know_peak'&&!knownPeakTime) return;
    solverNotifyBudgetRef.current={t:Date.now(),n:0};
    if (Object.keys(manualTimesRef.current).length) {
      replanCurrentSchedule(solverBlocksRef.current,manualTimesRef.current);
      return;
    }
    // Reset drag state so solver picks ideal mix time, not a stale dragged position
    setHasDragged(false);
    hasManuallyDragged.current = false;
    manualRefreshRef.current = null;
    manualFeed2Ref.current = null;
    manualMixRef.current = null;
    // A real input change also restarts the ratio-oscillation history: the
    // guard otherwise vetoes recommendations based on ratios cycled under
    // OLD settings (live: toggle churn left the plan stuck at 1:1:1 with a
    // narrow bell and no refresh recommendation).
    ratioApplyHistoryRef.current.length = 0;
    // findOptimalPositionSourdough now calls deriveStarterPeakTime internally
    // and commits a single atomic setSolverResult at every exit point.
    // solverBlocksRef, not the prop: for sourdough the live source is
    // localBlocks and the prop lags a render. The old comment here asserted
    // the opposite, and that is what let the mount-time solve run without the
    // default night blockers.
    // Restore startComputed so the plan panel is visible after session restore
    // or bake-time change — the solver ran, so we have a result to show (round 56: once its plan is applied).
    replanCurrentSchedule(solverBlocksRef.current,manualTimesRef.current,true,false,()=>{
      if (lastFedAge !== null || (planningMode === 'know_peak' && knownPeakTime)) {
        setStartComputed(!sourdoughPlanBlockedRef.current);
      }
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastFedTime, knownPeakTime, starterLocation, planningMode,
      starterMature, starterHasRye, lastFeedRatio, tang, eatTimeSet, pendingEatTime,
      styleKey, kitchenTemp, fridgeTemp, ratioMode, nextFeedRatioOverride, lastFedAge, starterSolveKick]);

  // Solver-applied ratio change → re-solve WITHOUT clearing baker state.
  // nextFeedRatio is written by the ratio-apply effect (solver output), so
  // treating it as a baker input wiped pins + hasDragged right after any
  // drag or toggle whose re-solve recommended a new ratio — the ↺ Reset
  // link vanished and dragged diamonds silently snapped back. Baker-driven
  // ratio inputs (lastFeedRatio, ratioMode, override) still flow through
  // the destructive effect above; this one only rebuilds the plan.
  useEffect(() => {
    if (!isSourdough || !eatTimeSet || resumeFrozenRef.current || startTimeInPast) return;
    if (planningMode==='last_fed'&&(!lastFedTime||lastFedAge===null) || planningMode==='know_peak'&&!knownPeakTime) return;
    // A ratio is another solver input: use the same complete-plan search as
    // the availability change. A raw solve here could overwrite its result
    // after a fast OFF/ON cycle with a different, unvalidated recommendation.
    replanCurrentSchedule(solverBlocksRef.current,manualTimesRef.current);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nextFeedRatio]);


  const suggestion = useMemo(
    () => computeSuggestion(pendingEatTime, preheatMin, styleKey, kitchenTemp, isSourdough),
    [pendingEatTime, preheatMin, styleKey, kitchenTemp, isSourdough],
  );

  // FIX 2: climate-aware pref fridge flag
  const hasPrefActive = prefermentType !== 'none' && prefermentType !== '' && !isSourdough;

  // Cold-aware fermentation curve
  const mixOffsetH = Math.max(1, (pendingEatTime.getTime() - pendingStart.getTime()) / 3600000);
  const hasColdRetard = (schedule?.coldRetardHours ?? 0) > 0;
  const _sfDef = STYLE_FERM_DEFAULTS[styleKey] ?? FERM_FALLBACK;
  // Tang → cold-retard bias. Longer cold = more acetic = tangier.
  // ±15% on the COLD portion only, clamped to the style's [minColdH, preferredColdH].
  // Balanced = 1.0 = byte-identical to pre-feature output.
  const _tangMult = tang === 'tangy' ? 1.15 : tang === 'mild' ? 0.85 : 1.0;
  function biasCold(coldH: number, minColdH: number, prefColdH: number): number {
    if (coldH <= 0) return 0;
    if (_tangMult === 1.0) return coldH;
    const biased = coldH * _tangMult;
    return Math.max(minColdH, Math.min(prefColdH, biased));
  }
  const _minTotalRT = (kitchenTemp >= 28 ? 0.5 : 1.5) + 1.0 + (preheatMin / 60);
  const _nowHBF = (pendingEatTime.getTime() - Date.now()) / 3600000;
  // Bake time in blocker detection
  const bakeTimeInBlocker = useMemo(() => {
    const bakeMs = pendingEatTime.getTime();
    return isTimeBlocked(bakeMs, blocks);
  }, [pendingEatTime, blocks]);
  const _tropFactor = kitchenTemp >= 33 ? 1.25 : kitchenTemp >= 30 ? 1.15 : 1.0;
  const _prefColdH = _sfDef.preferredColdH ?? _sfDef.coldH;
  // SOURDOUGH: climateRtH shrinks the warm phase at hot kitchen temps so the
  // rendered sweet zone shifts cold-ward in sync with the solver (lines ~1519
  // above) — chart green zone == card sweet zone at 30°C / 35°C. Commercial
  // yeast unchanged (climateRtH returns baseRtH there).
  const _rtH_render = (climateRtH(_sfDef.rtH, kitchenTemp, isSourdough) + starterBulkDeltaH);
  // Green zone: always shows full style window — NOT clipped to nowHBF.
  // Zone guides the baker on what's ideal. Diamond clamped to nowHBF separately.
  const yeastTiming=useMemo(()=>yeastTimingFor(pendingEatTime,localBlocks),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [yeastPctOverride,fridgeTimeH,flourStrength,isSourdough,prefermentType,styleKey,+pendingEatTime,localBlocks,kitchenTemp,preheatMin,exitLeadMin,planLadder,preheatExtraMin,mixerType,numItems,itemWeight,mixingBatches,fridgeTemp,hydrationPct,targetDoughTemp]);
  // Round 53: a plan whose mix sits within the same-day room window is judged on that window (sameDayAt).
  const _sameDayRender = isSourdough && !yeastTiming ? sameDayAt(completedMixAt ?? +pendingStart, +pendingEatTime) : null;
  const renderSweetFrom = yeastTiming?.from ?? (_sameDayRender ? _sameDayRender.max : _prefColdH + _rtH_render);
  const renderSweetTo   = yeastTiming?.to ?? (_sameDayRender ? _sameDayRender.min : Math.max(1, (_sfDef.minTotalFermH ?? 4) + starterBulkDeltaH));
  // Yellow zone extends 2h past green right edge
  const renderYellowTo  = Math.max(0.5, renderSweetTo - 2);
  // A baker-chosen yeast amount sets the fermentation length: invert the dose
  // model through the schedule builder so timing and amount agree. The window
  // spans the same ±10% budget band the recipe uses for its budget note.
  function yeastTimingFor(bake:Date,candidateBlocks:AvailabilityBlock[],method:string=prefermentType){
    // Round 27 (H2): a chosen fridge time sets the window (an entered amount clears it, so the two never meet); the
    // yeast follows the plan. Its band lets the bake time and the busy times come first.
    if(fridgeTimeH&&yeastPctOverride===undefined&&!isSourdough&&method==='none'&&styleKey&&fridgeTimeOffered(styleKey)&&!isNaN(+bake))
      return fridgeTimeTiming(fridgeTimeH,{bake,blocks:uncovered(candidateBlocks),kitchenTemp,preheatMin,exitLeadMin,planLadder,mixerType,styleKey,numItems:numItems??1,itemWeight:itemWeight??250,mixingBatches,fridgeTemp,hydration:hydrationPct??65,doughTempC:targetDoughTemp,maxH:Math.max(0,(+bake-Date.now())/3600000)});
    if(yeastPctOverride===undefined||isSourdough||(method!=='none'&&method!==''&&method!=='poolish'&&method!=='biga')||!styleKey||isNaN(+bake))return null;
    // The recipe shows the entered amount as typed; the flour does not rescale it (21 Nov 2026).
    const model=yeastPctOverride;
    const o={bake,blocks:uncovered(candidateBlocks),kitchenTemp,preheatMin,exitLeadMin,planLadder,mixerType,styleKey,numItems:numItems??1,itemWeight:itemWeight??250,mixingBatches,fridgeTemp,hydration:hydrationPct??65,doughTempC:targetDoughTemp};
    // One scan of the yeast model's budget gives the centre and the readiness band; the budget is not
    // monotone across the room-temperature / cold-retard switch, so each bound is the crossing nearest the
    // centre. A window that fits in the time left wins; else the one the amount needs (yeastTooSlow says so).
    // Round 11: the page's timing (near the calculated plan's knead, with the page's fit), the same timing Fine-tune
    // checks the amount with (checkYeastEntry); without it, the picker's own read.
    if(entryTimingFor)return entryTimingFor(candidateBlocks,bake);
    return enteredYeastTiming(model,{...o,maxH:Math.max(0,(+bake-Date.now())/3600000)})??enteredYeastTiming(model,o);
  }
  // _optimalMix = style sweet spot where dough peaks at bake = coldH + rtH
  const _biasedColdRender = biasCold(
    _sfDef.coldH,
    _sfDef.minColdH ?? 0,
    _sfDef.preferredColdH ?? _sfDef.coldH
  );
  const _optimalMix = yeastTiming?.center ?? (_sfDef.coldH > 0
    ? _biasedColdRender + _rtH_render
    : _rtH_render);
  // Dough peaks at bake when mix is in sweet zone — cold retard duration
  // flexes to match mix position. Outside sweet zone, bell shifts to show
  // under/over fermentation honestly. RT-only styles use fixed _optimalMix.
  const _hasColdRetardStyle = (_sfDef.coldH ?? 0) > 0;
  // Tang control is relevant when there's meaningful cold fermentation to bias,
  // or when the starter needs revival (extra refresh alters lactic/acetic balance).
  const _tangRelevant = isSourdough && (
    _hasColdRetardStyle ||
    lastFedAge === 'days45' || lastFedAge === 'week'
  );
  // Two-temperature protocol:
  // Biga: always fridge.
  // Poolish: fridge when there is enough time (>= 14h between now and Start Dough),
  //          or when kitchen >= 26°C regardless of time (RT window too narrow/fragile).
  //          Falls back to RT only when window is short AND kitchen is cool (< 26°C).
  // prefGoesInFridge is set by the algo after trying both fridge and RT modes.
  // Never recompute independently — algo result is the single source of truth.
  const prefGoesInFridge = hasPrefActive && (
    (prefermentType === 'biga' && (bigaStorage === 'fridge' || (bigaStorage !== 'cool' && !bigaChoseCool))) || (prefermentType === 'poolish' && algoChoseFridge)
  );
  useEffect(() => {
    onPrefGoesInFridgeChange?.(prefGoesInFridge);
  }, [prefGoesInFridge, onPrefGoesInFridgeChange]);
  // "Remove poolish from fridge" time: the warm-up the dough TEMPERATURE needs,
  // not a fixed ladder. 0 for biga (goes into the mix cold by protocol) and 0
  // for any fridge poolish whose target dough temp is reachable on water alone.
  const prefRTWarmupH = warmupFor(prefermentType, prefGoesInFridge);
  const prefCooldownHours=cooldownFor(prefermentType,prefGoesInFridge);
  const prefRemoveFromFridgeHBF = prefGoesInFridge ? mixOffsetH + prefRTWarmupH : null;
  const prefRemoveFromFridgeTime = prefRemoveFromFridgeHBF !== null
    ? new Date(pendingEatTime.getTime() - prefRemoveFromFridgeHBF * 3600000)
    : null;

  const savedCommercial = restoredCommercialPlan.current;
  const unchangedRestoredCommercialPlan = !!savedCommercial && savedCommercial.type === prefermentType
    && savedCommercial.mix === pendingStart.getTime() && savedCommercial.bake === pendingEatTime.getTime()
    && savedCommercial.offset === prefOffsetH && (savedCommercial.fridge ?? true) === prefGoesInFridge && savedCommercial.blocks === JSON.stringify(localBlocks);
  const restoredPrepOverdue = !execution && hasPrefActive && unchangedRestoredCommercialPlan
    && pendingStart.getTime() - prefOffsetH * 3600000 < Date.now();
  const commercialPrefValid = !hasPrefActive || (startComputed && commercialPrefermentPlanValid({
    type: prefermentType, inFridge: prefGoesInFridge, mixTime: pendingStart, bakeTime: pendingEatTime,
    offsetHours: prefOffsetH, blocks: localBlocks, alreadyStarted: !!execution, mixCompleted:completedMixAt!==undefined,
  }));


  // Window the night/workday PRESETS are generated over. It must be a pure
  // function of the bake time and the calendar, and of nothing else.
  //
  // It used to extend backwards on the sourdough path using
  // solverResult.starterFeedTime / starterFeed2Time. Its only consumers are the
  // two preset helpers below, so that made the blocker set an output of the
  // previous solve and an input to the next one: blocks -> solver -> plan ->
  // window -> blocks. A -> B -> A could not return, which is findings #4 and #6
  // in SWEEP-RUN-1-RESULTS.md, and it was sourdough-only because that branch
  // was sourdough-only.
  //
  // The old comment claimed the extension existed "to show hist feed bell". It
  // never reached the chart — FermentChart derives its own axis from bakeMs.
  //
  // Freeze the planning instant per selected bake date. Ended windows do not
  // return when navigating or toggling, and currently active nights survive.
  const blockerWindowStart = useMemo(() => new Date(), [pendingEatTime]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const nights   = useMemo(() => getNightsInWindow(blockerWindowStart, pendingEatTime), [blockerWindowStart, pendingEatTime, presetTick]);
  const workdays = useMemo(() => getWorkdaysInWindow(blockerWindowStart, pendingEatTime), [blockerWindowStart, pendingEatTime]);
  const _effectiveBlocks = localBlocks;
  const isWorkActive = _effectiveBlocks.some(b => b.label.startsWith('Work · '));
  // Round 42 (3): the weekday question is the Weekday daytimes chip (unanswered: off; one tap answers yes and saves).

  // The picker can also mount with a suggested date already selected. Apply
  // both profile rules together before solving so a weekday block is never
  // replaced by a second, nights-only initial recommendation.
  const defaultAvailabilityApplied = useRef(false);
  useEffect(() => {
    if (!eatTimeSet || sessionRestored || confirmedPlan || defaultAvailabilityApplied.current) return;
    defaultAvailabilityApplied.current = true;
    if (solverBlocksRef.current.length || blocks.length) return;
    const presets = personBlocksForBake(blockerWindowStart, pendingEatTime, loadProfile()?.blockers ?? DEFAULT_BLOCKERS, loadCustomBusy(), otherBakeBusy);
    if (presets.length) applyAndUpdate(presets);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eatTimeSet, sessionRestored, confirmedPlan, pendingEatTime]);

  // ── Phase transitions ────────────────────────
  function confirmBakeTime() {
    const dt = pickerDateTimeRef.current;
    if (!dt || dt.length < 16) return;
    const [datePart, timePart] = dt.split('T');
    const [yyyy, mm, dd] = datePart.split('-').map(Number);
    const [hh, mi] = timePart.split(':').map(Number);
    const et = new Date(yyyy, mm - 1, dd, hh, mi, 0, 0);
    setPendingEatTime(et);
    setEatTimeSet(true);
    hasManuallyDragged.current = false;
    setHasDragged(false);
    manualRefreshRef.current = null;
    manualFeed2Ref.current = null;
    manualMixRef.current = null;
    setDismissedConflict(false);
    setShowFallbackPopup(false);
    setPhase('start_confirm');
    // The compute used to live here. It belongs to the pendingEatTime effect
    // now — the same place that blanks the panel — so it cannot be skipped by
    // a path that reaches setPendingEatTime without coming through this
    // function. Running it here too would just solve the same schedule twice.
  }

  /** Round 149: the last feed's shown rise over the model's (1 without a second feed). */
  function lastRiseFactor(): number {
    if (secondFeedPeakAt === undefined || !lastFedTime || planningMode !== 'last_fed' || starterLocation !== 'rt') return 1;
    const plain = getPrefPeakH_RT('sourdough', kitchenTemp, styleKey ?? 'neapolitan') * (starterHasRye ? 0.8 : 1) * (starterMature ? 1 : 1.2) * (1 + 0.5 * Math.log(lastFeedRatio));
    const shown = (secondFeedPeakAt - +lastFedTime) / 3600000;
    return shown > 0 && plain > 0 ? shown / plain : 1;
  }

  /** A mix on the second feed falls in the ready hours the page shows (its own rise's band, not the next ratio's wider one). */
  const secondFeedReady = (mixMs: number): boolean => secondFeedPeakAt === undefined || !lastFedTime || lastRiseFactor() === 1
    || mixNearPeak(mixMs, secondFeedPeakAt, (secondFeedPeakAt - +lastFedTime) / 3600000);

  // Compute RT hours after fridge removal until starter peak, accounting for cold dwell.
  // rtToPeakH = max(warmupH, (fpH − dwellH) / coldFactor)
  // When dwell is long enough, the starter is nearly at peak on removal → bounded by warmupH.
  // When dwell is short, starter needs more RT time to finish rising.
  function fridgePeakAfterRemoval(fridgeOut: Date, lastFed: Date, adjPeakH_in: number): Date {
    const cf = Math.pow(2, (kitchenTemp - (fridgeTemp ?? 6)) / 10);
    const wu = getStarterFridgeWarmupH(kitchenTemp);
    const fpH = adjPeakH_in * cf;
    const dwellH = (fridgeOut.getTime() - lastFed.getTime()) / 3600000;
    const rtToPeakH = Math.max(wu, (fpH - dwellH) / cf);
    return new Date(fridgeOut.getTime() + rtToPeakH * 3600000);
  }

  // Revival cycles (refresh feeds) a fridge starter needs before mixing.
  // Single source of truth — monotonic in age, maturity-aware, tang-aware.
  // Cross-checked vs real Singapore recipe: 1 refresh at 3-5 days is correct.
  //   age        mature  young
  //   today        0       0
  //   yesterday    0       1
  //   days23       1       1
  //   days45       1       2
  //   week         2       2
  function revivalCycles(
    age: typeof lastFedAge, mature: boolean, t: 'mild' | 'balanced' | 'tangy'
  ): number {
    let n: number;
    switch (age) {
      case 'today':     n = 0; break;
      case 'yesterday': n = mature ? 0 : 1; break;
      case 'days23':    n = 1; break;
      case 'days45':    n = mature ? 1 : 2; break;
      case 'week':      n = 2; break;
      default:          n = 0;
    }
    if (t === 'mild' && n < 2 && (age === 'days23' || age === 'days45' || age === 'week')) {
      n = Math.min(2, n + 1);
    }
    return n;
  }

  // The age a fridge-kept starter will have at a given moment: its clock keeps running while it waits
  // in the fridge, so a revival started on Thursday treats a starter fed "4–5 days ago" on Monday as a
  // week old. Never younger than the baker's answer (16 Nov 2026: distant bakes start the revival in
  // the run-up, and need the cycles that age calls for).
  const STARTER_AGE_ORDER = ['today','yesterday','days23','days45','week'] as const;
  function starterAgeAt(ms: number): typeof lastFedAge {
    if (!lastFedTime || !lastFedAge || starterLocation !== 'fridge') return lastFedAge;
    const h = (ms - lastFedTime.getTime()) / 3600000;
    const byClock = h < 24 ? 'today' : h < 48 ? 'yesterday' : h < 84 ? 'days23' : h < 132 ? 'days45' : 'week';
    return STARTER_AGE_ORDER.indexOf(byClock) > STARTER_AGE_ORDER.indexOf(lastFedAge) ? byClock : lastFedAge;
  }

  // Round 62 (owner decision of 15 Dec: refresh by rest, not by distance). A counter starter that will have rested
  // longer than its trough (the depletion point of the shared peak model, the quantity restStretchFactor reads) by its
  // levain build is not judged at the moment of planning: no feed is planned "now", the build gets one or two
  // refreshes placed back from it in the baker's free time (planFeedChainBack), and the first of them rises with the
  // rest stretch. The build is read where the style's mixing window puts it (its middle, less one rise), so one bake
  // has one reading. Never in a hot kitchen (28 °C and above, the one-trip ladder's threshold): a starter is not left
  // unfed on the counter for days there, and the established plan stands (feed now, the fridge hold). A pinned refresh
  // (a remounted picker re-deriving a plan that has one) keeps the established reading; a search or a re-derivation
  // may force the reading (deferModeRef).
  function starterDepletionDeferred(bakeTime: Date): boolean {
    if (planningMode !== 'last_fed' || !lastFedTime || starterLocation !== 'rt' || kitchenTemp >= 28 || deferModeRef.current === 'off') return false;
    if (deferModeRef.current === 'on') return true;
    if (manualRefreshRef.current != null) return false;
    const dough = STYLE_FERM_DEFAULTS[styleKey ?? ''] ?? FERM_FALLBACK;
    const mixCentreH = ((dough.preferredColdH ?? dough.coldH ?? 0) + climateRtH(dough.rtH, kitchenTemp, isSourdough)
      + Math.max(1, dough.minTotalFermH ?? 12)) / 2;
    const ryeF = starterHasRye ? 0.8 : 1.0, ratioMult = (1 + 0.5 * Math.log(lastFeedRatio)) * lastRiseFactor();
    const riseH = getPrefPeakH_RT('sourdough', kitchenTemp, styleKey ?? 'neapolitan') * ryeF * (starterMature ? 1.0 : 1.2) * ratioMult;
    const troughH = getStarterTroughH(kitchenTemp, starterMature, styleKey ?? 'neapolitan') * ryeF * ratioMult;
    const buildMs = bakeTime.getTime() - (mixCentreH + riseH) * 3600000;
    return buildMs > Date.now() && (buildMs - lastFedTime.getTime()) / 3600000 > troughH;
  }

  // ── Sourdough: derive peak time from inputs (returns values, no setState) ──
  function deriveStarterPeakTime(bakeTime: Date, targetMixTime?: Date | null, revivalBlocksIn?: AvailabilityBlock[]): DerivedStarterState {
    const revivalBlocks = revivalBlocksIn && starterBusyBlocks(revivalBlocksIn);
    const starterBulkDeltaH = solverBulkDeltaH();
    const NULL_RESULT: DerivedStarterState = {
      peakTime: null, feedTime: null, fridgeOut: null,
      suggestedFridgeOut: null, suggestedFridgePeak: null,
      showFridgeComparison: false, fridgeSuggestion: null,
      starterIsDepletedAt: null, starterRefeedTime: null,
      starterStateNote: null, adjPeakH: 0,
    };
    const peakH = getPrefPeakH_RT('sourdough', kitchenTemp, styleKey ?? 'neapolitan');
    const ryeF  = starterHasRye ? 0.8 : 1.0;
    const matF  = starterMature ? 1.0 : 1.2;
    const ratioMultiplier = (1 + 0.5 * Math.log(lastFeedRatio)) * lastRiseFactor();
    const adjPeakH = peakH * ryeF * matF * ratioMultiplier;
    const troughH  = getStarterTroughH(kitchenTemp, starterMature, styleKey ?? 'neapolitan') * ryeF * ratioMultiplier;
    const warmupH  = getStarterFridgeWarmupH(kitchenTemp);

    if (planningMode === 'know_peak' && knownPeakTime) {
      return { ...NULL_RESULT, peakTime: knownPeakTime, adjPeakH, feedTime: lastFedTime ?? null };
    }

    if (planningMode === 'last_fed' && lastFedTime) {
      const now = new Date();
      const hoursSinceFeed = (now.getTime() - lastFedTime.getTime()) / 3600000;

      if (starterLocation === 'fridge') {
        // Detect fridge starter revival need based on dwell time + lastFedAge.
        // Cold storage extends starter viability ~3-4× vs RT, but after ~5-7 days
        // in fridge, starter activity drops significantly and needs revival cycles.
        // Revival threshold: lastFedAge in {'days45', 'week'} OR fridge dwell > 5 days.
        // Any starter needing >=1 refresh cycle is in revival territory.
        const _cycles = revivalCycles(lastFedAge, starterMature, tang);
        const needsRevival = _cycles >= 1;

        if (needsRevival) {
          // Signal solver: this starter needs revival cycles. starterRefeedTime=now
          // makes Path B candidate (and intermediate refresh loop) eligible.
          // A fridge-located starter physically can't take a warm feed before
          // it warms up — the planned revival feed starts at now + warmup, so
          // "remove from fridge" lands at NOW instead of warmup-minutes in the
          // past (live bug: feed "Now · 8:45am" with removal 7:30am at 8:32).
          const earliestRefeed = (Math.floor(Date.now()/900000)+1)*900000 + warmupH * 3600000;
          // A starter kept in the fridge stays there until the run-up to this bake:
          // the revival starts in time for its cycles, the dough and a margin, not
          // days ahead (ux-25: no "feed now" ten days before a bake). Its removal
          // and first feed avoid the baker's busy times.
          const refeedNow = (() => {
            if (probeRevivalAtRef.current != null) return new Date(probeRevivalAtRef.current);
            const dough = STYLE_FERM_DEFAULTS[styleKey ?? ''] ?? FERM_FALLBACK;
            const cycleH = adjPeakH * 1.5;
            const leadFor = (cycles: number) => (dough.rtH ?? 0) + (dough.coldH ?? 0) + (cycles + 1) * cycleH + warmupH + 12;
            // The cycles are those of the starter's age when the revival starts (it ages in the fridge).
            let cycles = _cycles;
            let ideal = Math.floor((bakeTime.getTime() - leadFor(cycles) * 3600000) / 900000) * 900000;
            const older = revivalCycles(starterAgeAt(ideal), starterMature, tang);
            if (older > cycles) { cycles = older; ideal = Math.floor((bakeTime.getTime() - leadFor(cycles) * 3600000) / 900000) * 900000; }
            // A known mix (each fixed-mix probe of the bounded search) with busy times: start the
            // revival from that mix, so the chain the solver builds from this start — removal, the
            // first feed, its intermediate feeds (planIntermediateFeeds, the solver's own placement)
            // and any fridge spell before the levain build — stays in free time, and the last feed
            // (pre-mix) can sit before work for an evening mix (17 Nov 2026 cool-kitchen review:
            // the bake-relative start fed a 9-to-5 baker's starter at work and in the night).
            const bakeRelative = (): Date => {
              // A bake more than a day beyond the revival's own lead keeps the starter in the fridge until
              // the run-up: one revival, close to the bake, instead of a feed now and a fridge hold
              // (16 Nov 2026 review: feed Monday, fridge Tuesday, out Friday for a Sunday loaf; was 96 h).
              if (ideal < earliestRefeed + 24 * 3600000) return new Date(earliestRefeed);
              // The removal, the first feed and each revival feed after it stay out of busy times.
              // Rule E1: the removal is quick (free on a busy time's edge); the feeds are not.
              const clear = (at: number) => !revivalBlocks?.length || !isTimeBlocked(at - warmupH * 3600000, revivalBlocks, true)
                && [at, ...Array.from({length: cycles}, (_, k) => at + (k + 1) * cycleH * 3600000)].every(ms => !isTimeBlocked(ms, revivalBlocks));
              // Round 51 (5, the owner's night rule of round 50): with no night of their own declared, the starter is
              // never taken out of the fridge in the clock night (after 22:00, before 07:00): it comes out at 07:00 and
              // the refresh follows its warm-up, when that start is clear of the busy times; else the nearest earlier
              // start whose take-out is out of the night, before the established search. A declared night is the
              // baker's own (D4) and read as a busy time above, as before.
              const ownNight = !!revivalBlocks?.some(b => (b.label ?? '').endsWith(' night'));
              const takeOutInNight = (at: number) => { const d = new Date(at - warmupH * 3600000), m = d.getHours() * 60 + d.getMinutes(); return m > 22 * 60 || m < 7 * 60; }; // edges exclusive (nightHandsOn)
              if (!ownNight && takeOutInNight(ideal)) {
                const out = new Date(ideal - warmupH * 3600000);
                if (out.getHours() >= 22) out.setDate(out.getDate() + 1);
                out.setHours(7, 0, 0, 0);
                const morning = Math.ceil((+out + warmupH * 3600000) / 900000) * 900000;
                if (morning <= ideal + 12 * 3600000 && clear(morning)) return new Date(morning);
                for (let at = ideal - 900000, i = 0; i < 48 && at > earliestRefeed + 24 * 3600000; i++, at -= 900000) if (!takeOutInNight(at) && clear(at)) return new Date(at);
              }
              for (let at = ideal, i = 0; i < 192 && at > earliestRefeed + 24 * 3600000; i++, at -= 900000) if (clear(at)) return new Date(at);
              // Busy all of that day: start later instead, inside the 12 h margin, before falling back to now.
              for (let at = ideal + 900000; at <= ideal + 12 * 3600000; at += 900000) if (clear(at)) return new Date(at);
              return new Date(earliestRefeed);
            };
            const usual = bakeRelative();
            return ((): Date => {
              if (!probeRevivalFromMixRef.current || !targetMixTime || !revivalBlocks?.length) return usual;
              const ratioNext = probeRatioRef.current ?? nextFeedRatioState;
              const adjNext = peakH * ryeF * matF * (1 + 0.5 * Math.log(ratioNext));
              const spacingH = adjNext * 1.25;
              const mixMs = +targetMixTime;
              const preMixMs = latestFeedPeakingByMs(mixMs, null, adjNext);
              const hSinceFed = (Date.now() - lastFedTime.getTime()) / 3600000;
              const troughNext = getStarterTroughH(kitchenTemp, starterMature, styleKey ?? 'neapolitan') * ryeF * (1 + 0.5 * Math.log(ratioNext));
              // The solver's refresh stretch (computeNonPathBFridgeTimes reads it for the fridge spell).
              const stretch = restStretchFactor(hSinceFed, adjNext, troughNext);
              const busy = (ms: number) => isTimeBlocked(ms, revivalBlocks);
              // Rule E1: the starter into or out of the fridge is quick.
              const busyQuick = (ms: number) => isTimeBlocked(ms, revivalBlocks, true);
              const chainClear = (at: number) => {
                const c = revivalCycles(starterAgeAt(at), starterMature, tang);
                if (busyQuick(at - warmupH * 3600000) || busy(at)) return false;
                const ints = planIntermediateFeeds(at, preMixMs, spacingH, Math.max(0, c - 1), adjNext, Date.now());
                if (ints.length < c - 1 || ints.some(busy)) return false;
                const fridgeIn = Math.max(at + adjNext * stretch * 3600000, ...ints.map(ms => ms + adjNext * 3600000));
                const fridgeOut = Math.min(preMixMs, mixMs) - warmupH * 3600000;
                if (fridgeOut - fridgeIn >= 3 * 3600000 && (busyQuick(fridgeIn) || busyQuick(fridgeOut))) return false;
                return true;
              };
              // The bake-relative start stays whenever its chain is already free for this mix.
              if (chainClear(+usual)) return usual;
              const c0 = revivalCycles(starterAgeAt(mixMs), starterMature, tang);
              const anchor = Math.floor((preMixMs - c0 * spacingH * 3600000) / 900000) * 900000;
              const earliest = earliestRefeed;
              for (let at = anchor; at >= Math.max(earliest, anchor - 36 * 3600000); at -= 900000) if (chainClear(at)) return new Date(at);
              for (let at = anchor + 900000; at <= anchor + 12 * 3600000 && at < preMixMs; at += 900000) if (at >= earliest && chainClear(at)) return new Date(at);
              return usual;
            })();
          })();
          // A refresh from a long-dormant starter peaks LATER than a healthy
          // one — the same refresh stretch the chart bell applies. Scoring
          // must use it too, or it thinks the starter peaks ~adjPeakH after
          // feeding (near mix → false green) while the bell peaks 1.5×
          // adjPeakH later. Mirror _refreshStretchFactor's late-decline value.
          const _revivalStretch = restStretchFactor((refeedNow.getTime() - lastFedTime.getTime()) / 3600000, adjPeakH, troughH);
          const decliningPeak = new Date(refeedNow.getTime() + adjPeakH * _revivalStretch * 3600000);
          return {
            peakTime: decliningPeak,
            feedTime: lastFedTime,
            fridgeOut: fridgeOutTime,
            suggestedFridgeOut: null,
            suggestedFridgePeak: null,
            showFridgeComparison: false,
            fridgeSuggestion: null,
            starterIsDepletedAt: null,
            starterRefeedTime: refeedNow,
            starterStateNote: locale === 'fr'
              ? 'Levain au frigo depuis longtemps — rafraîchissements multiples recommandés avant le pétrissage.'
              : 'Starter in fridge for a while — multiple refresh cycles recommended before mixing.',
            adjPeakH,
          };
        }

        // Not in revival territory. Do NOT seed a peak1 candidate from
        // `fridgeOutTime` here: that value is engine-computed and fed back via
        // setFridgeOutTime after each solve, so seeding from it made the solver
        // non-idempotent — solve 1 (fridgeOutTime null) let the fridge-scan win
        // a self-consistent plan, then the fed-back fridgeOutTime disabled the
        // scan on solve 2 and a different, inconsistent candidate took over
        // (scoring peak ≠ cold bell → false green). The fridge-scan below owns
        // the "use straight from removal" path and searches the removal time
        // itself, keeping scoring ≡ bell ≡ card by construction.
        return { ...NULL_RESULT, peakTime: null, feedTime: lastFedTime, adjPeakH };
      }

      // Round 62 (owner): days before the mix (starterDepletionDeferred), whatever the counter starter is now (rising,
      // declining, depleted), it will have rested by the time the plan needs it, so no feed is planned "now": the solver
      // places the feed chain back from the mix, in the baker's free time (planFeedChainBack), and the first of those
      // feeds rises with the rest stretch. So a starter fed this morning and one fed yesterday get the same plan for a
      // bake days away.
      if (starterDepletionDeferred(bakeTime)) {
        return { ...NULL_RESULT, peakTime: new Date(lastFedTime.getTime() + adjPeakH * 3600000), feedTime: lastFedTime, adjPeakH, depletionDeferred: true };
      }

      // RT starter — still rising or just past peak (1h tolerance for fridge suggestion)
      // 0.5h hysteresis prevents oscillation; extended to 1h so a starter up to 1h
      // past peak still gets evaluated for fridge hold suggestion.
      const PEAK_HYSTERESIS = 1.0;
      if (hoursSinceFeed < adjPeakH + PEAK_HYSTERESIS) {
        const rtPeakTime = new Date(lastFedTime.getTime() + adjPeakH * 3600000);
        // Use targetMixTime if available (passed from solver with post-blocker position),
        // otherwise fall back to ideal mix from sweet center. Never use raw pendingStart (may be stale).
        const sfDef = STYLE_FERM_DEFAULTS[styleKey ?? ''] ?? FERM_FALLBACK;
        const sweetCenterH = ((sfDef.preferredColdH ?? sfDef.coldH ?? 0)
          + (climateRtH(sfDef.rtH, kitchenTemp, isSourdough) + starterBulkDeltaH)
          + Math.max(1, (sfDef.minTotalFermH ?? 12) + starterBulkDeltaH)) / 2;
        const referenceMixTime = targetMixTime
          ?? new Date(bakeTime.getTime() - sweetCenterH * 3600000);
        const hoursAfterPeak =
          (referenceMixTime.getTime() - rtPeakTime.getTime()) / 3600000;

        let _suggestedFridgeOut: Date | null = null;
        let _suggestedFridgePeak: Date | null = null;
        let _showFridgeComparison = false;
        let _fridgeSuggestion: string | null = null;

        if (starterLocation === 'rt') {
          const warmupH2 = getStarterFridgeWarmupH(kitchenTemp);
          const coldFactor = Math.pow(2, (kitchenTemp - (fridgeTemp ?? 6)) / 10);
          const fridgePeakH = adjPeakH * coldFactor;
          const nowMs2 = Date.now();
          // referenceMixTime, NOT pendingStart: pendingStart is the PREVIOUS
          // solve's mix fed back through state, which made derive depend on
          // the last answer — toggles then round-tripped to different plans
          // (sweep run 1: maturity/rye/location/ratioMode/Nights DIVERGED).
          const fridgeOutTime2 = new Date(referenceMixTime.getTime() - warmupH2 * 3600000);
          const timeInFridgeH = (fridgeOutTime2.getTime() - nowMs2) / 3600000;
          // fridgeViable: there is enough window to feed now, put in fridge,
          // and have it still rising (or near peak) at removal.
          // 0 < timeInFridge < fridgePeakH means: removal is before fridge peak
          // (starter still rising at removal — best case)
          // Also check: RT path doesn't already give green-green at a reasonable hour
          // If rtPeakTime is already in the sweet zone, no need for fridge.
          const _rtH_local = (climateRtH(sfDef.rtH ?? 2, kitchenTemp, isSourdough) + starterBulkDeltaH);
          const localSweetFrom = (sfDef.preferredColdH ?? sfDef.coldH ?? 0) + _rtH_local
            + Math.round(((sfDef.coldH ?? 0) + _rtH_local) * 0.35);
          const localSweetTo = sfDef.minTotalFermH !== undefined ? Math.max(1, sfDef.minTotalFermH + starterBulkDeltaH) : _rtH_local;
          const rtPeakInZone = rtPeakTime !== null && (() => {
            const rtPeakHBF = (bakeTime.getTime() - rtPeakTime.getTime()) / 3600000;
            return rtPeakHBF >= localSweetTo && rtPeakHBF <= localSweetFrom;
          })();
          const fridgeViable = !rtPeakInZone
            && timeInFridgeH > 0
            && timeInFridgeH < fridgePeakH * 0.95;
          if (fridgeViable) {
            const computedFridgeOut = new Date(
              referenceMixTime.getTime() - warmupH2 * 3600000
            );
            const computedFridgePeak = new Date(
              computedFridgeOut.getTime() + warmupH2 * 3600000
            );
            const minFridgeInTime = new Date(Date.now() + 15 * 60000);
            if (computedFridgeOut > minFridgeInTime) {
              _suggestedFridgeOut = computedFridgeOut;
              _suggestedFridgePeak = computedFridgePeak;
              _showFridgeComparison = true;
              const feedNowFridgeH = (fridgeOutTime2.getTime() - Date.now()) / 3600000;
              const feedNowBetter = hoursAfterPeak >= adjPeakH && feedNowFridgeH > 0
                && feedNowFridgeH < fridgePeakH * 0.8;
              _fridgeSuggestion = locale === 'fr'
                ? (feedNowBetter
                    ? `Rafraîchissez le levain maintenant, réfrigérez — sortir à ${
                        fmtCardHM(computedFridgeOut,true)
                      } pour un pic au pétrissage`
                    : `Mettez au frigo maintenant — sortez à ${
                        fmtCardHM(computedFridgeOut,true)
                      } pour pétrir au pic`)
                : (feedNowBetter
                    ? `Feed now, refrigerate — remove at ${
                        fmtCardHM(computedFridgeOut,false)
                      } to mix at peak`
                    : `Refrigerate now — remove at ${
                        fmtCardHM(computedFridgeOut,false)
                      } to mix at peak`);
            }
          }
        }

        return {
          peakTime: rtPeakTime,
          feedTime: lastFedTime,
          fridgeOut: null,
          suggestedFridgeOut: _suggestedFridgeOut,
          suggestedFridgePeak: _suggestedFridgePeak,
          showFridgeComparison: _showFridgeComparison,
          fridgeSuggestion: _fridgeSuggestion,
          starterIsDepletedAt: null,
          starterRefeedTime: null,
          starterStateNote: null,
          adjPeakH,
        };
      }

      // RT starter — declining (past peak, before trough)
      // Return the ACTUAL current cycle peak (already passed) so the solver
      // scores it as suboptimal. starterRefeedTime signals a refeed-now
      // candidate which findOptimalPositionSourdough picks up as Peak 2B.
      if (hoursSinceFeed < troughH) {
        const decliningPeak = new Date(lastFedTime.getTime() + adjPeakH * 3600000);
        return {
          peakTime: decliningPeak,
          feedTime: lastFedTime,
          fridgeOut: null,
          suggestedFridgeOut: null,
          suggestedFridgePeak: null,
          showFridgeComparison: false,
          fridgeSuggestion: null,
          starterIsDepletedAt: null,
          starterRefeedTime: new Date(),
          starterStateNote: locale === 'fr'
            ? 'En descente — encore utilisable. Rafraîchir maintenant donne un pic plus fort.'
            : 'Declining — still usable. Feeding now gives a stronger result.',
          adjPeakH,
        };
      }

      // RT starter — depleted (past trough)
      const troughTime = new Date(lastFedTime.getTime() + troughH * 3600000);
      const refeedNow = new Date((Math.floor(Date.now()/900000)+1)*900000);
      // Honest peak: a refresh from a depleted starter peaks LATER than a
      // healthy one — the same stretch the chart bell applies. Scoring must
      // use it too, or it thinks the starter peaks ~adjPeakH after feeding
      // (near mix -> false green) while the bell peaks up to 1.5x later.
      const _depletedStretch = restStretchFactor((refeedNow.getTime() - lastFedTime.getTime()) / 3600000, adjPeakH, troughH);
      const depletedPeak = new Date(refeedNow.getTime() + adjPeakH * _depletedStretch * 3600000);
      return {
        peakTime: depletedPeak,
        feedTime: lastFedTime,
        fridgeOut: null,
        suggestedFridgeOut: null,
        suggestedFridgePeak: null,
        showFridgeComparison: false,
        fridgeSuggestion: null,
        starterIsDepletedAt: troughTime,
        starterRefeedTime: refeedNow,
        starterStateNote: locale === 'fr'
          ? 'Épuisé — à rafraîchir. Le plan ci-dessous suppose un rafraîchi maintenant.'
          : 'Depleted — needs feeding. Schedule below assumes you feed it now.',
        adjPeakH,
      };
    }

    return NULL_RESULT;
  }

  // ── Sourdough: joint mix+starter solver (scoring loop) ──────
  // Read-only probes run the existing starter solver with isolated refs and
  // captured effects. Only an explicitly accepted, validated candidate replays
  // those effects; rendering a slider must never write the baker's saved plan.
  type StarterProbe = {result:SourdoughSolverResult|null;start:Date;effects:Array<()=>void>;mix:number|null;feed:number|null;refresh:number|null};
  const starterEffects = {notifyFromSolver,onFeed2TimeChange,onFeedTimeChange,onFridgeOutTimeChange,onStarterEventsChange,onStarterFridgeInTimeChange,setFridgeOutTime,setGuardNote,setHasDragged,setPendingStart,setRefeedSuggestion,setSolverResult,setStartComputed,setWindowTooShort,hasManuallyDragged,lastSolvedBlocksRef,manualFeed2Ref,manualMixRef,manualRefreshRef,resumeFrozenRef,sourdoughPlanBlockedRef};
  function findOptimalPositionSourdough(et: Date, manualMixOverride?: Date, blocksOverride?: AvailabilityBlock[], probe?:StarterProbe) {
    // The probe's bulk and last-feed ratio (see probeBulkFactorRef) for this whole solve.
    const starterBulkDeltaH = solverBulkDeltaH();
    const nextFeedRatio = probeRatioRef.current ?? nextFeedRatioState;
    const notifyFromSolver = (...args:Parameters<typeof starterEffects.notifyFromSolver>) => {if(probe){probe.start=args[0];probe.effects.push(()=>starterEffects.notifyFromSolver(...args));}else starterEffects.notifyFromSolver(...args);};
    const onFeed2TimeChange = (...args:Parameters<NonNullable<typeof starterEffects.onFeed2TimeChange>>) => {if(probe){probe.effects.push(()=>starterEffects.onFeed2TimeChange?.(...args));}else starterEffects.onFeed2TimeChange?.(...args);};
    const onFeedTimeChange = (...args:Parameters<NonNullable<typeof starterEffects.onFeedTimeChange>>) => {if(probe){probe.effects.push(()=>starterEffects.onFeedTimeChange?.(...args));}else starterEffects.onFeedTimeChange?.(...args);};
    const onFridgeOutTimeChange = (...args:Parameters<NonNullable<typeof starterEffects.onFridgeOutTimeChange>>) => {if(probe){probe.effects.push(()=>starterEffects.onFridgeOutTimeChange?.(...args));}else starterEffects.onFridgeOutTimeChange?.(...args);};
    const onStarterEventsChange = (...args:Parameters<NonNullable<typeof starterEffects.onStarterEventsChange>>) => {if(probe){probe.effects.push(()=>starterEffects.onStarterEventsChange?.(...args));}else starterEffects.onStarterEventsChange?.(...args);};
    const onStarterFridgeInTimeChange = (...args:Parameters<NonNullable<typeof starterEffects.onStarterFridgeInTimeChange>>) => {if(probe){probe.effects.push(()=>starterEffects.onStarterFridgeInTimeChange?.(...args));}else starterEffects.onStarterFridgeInTimeChange?.(...args);};
    const setFridgeOutTime = (...args:Parameters<typeof starterEffects.setFridgeOutTime>) => {if(probe){probe.effects.push(()=>starterEffects.setFridgeOutTime(...args));}else starterEffects.setFridgeOutTime(...args);};
    const setGuardNote = (...args:Parameters<typeof starterEffects.setGuardNote>) => {if(probe){probe.effects.push(()=>starterEffects.setGuardNote(...args));}else starterEffects.setGuardNote(...args);};
    const setHasDragged = (...args:Parameters<typeof starterEffects.setHasDragged>) => {if(probe){probe.effects.push(()=>starterEffects.setHasDragged(...args));}else starterEffects.setHasDragged(...args);};
    const setPendingStart = (...args:Parameters<typeof starterEffects.setPendingStart>) => {if(probe){if(typeof args[0]!=='function')probe.start=args[0];probe.effects.push(()=>starterEffects.setPendingStart(...args));}else starterEffects.setPendingStart(...args);};
    const setRefeedSuggestion = (...args:Parameters<typeof starterEffects.setRefeedSuggestion>) => {if(probe){probe.effects.push(()=>starterEffects.setRefeedSuggestion(...args));}else starterEffects.setRefeedSuggestion(...args);};
    const setSolverResult = (...args:Parameters<typeof starterEffects.setSolverResult>) => {if(probe){if(typeof args[0]!=='function')probe.result=args[0];probe.effects.push(()=>starterEffects.setSolverResult(...args));}else starterEffects.setSolverResult(...args);};
    const setStartComputed = (...args:Parameters<typeof starterEffects.setStartComputed>) => {if(probe){probe.effects.push(()=>starterEffects.setStartComputed(...args));}else starterEffects.setStartComputed(...args);};
    const setWindowTooShort = (...args:Parameters<typeof starterEffects.setWindowTooShort>) => {if(probe){probe.effects.push(()=>starterEffects.setWindowTooShort(...args));}else starterEffects.setWindowTooShort(...args);};
    const hasManuallyDragged=probe?{current:starterEffects.hasManuallyDragged.current}:starterEffects.hasManuallyDragged;
    const lastSolvedBlocksRef=probe?{current:starterEffects.lastSolvedBlocksRef.current}:starterEffects.lastSolvedBlocksRef;
    const manualFeed2Ref=probe?{current:probe.feed}:starterEffects.manualFeed2Ref;
    const manualMixRef=probe?{current:probe.mix}:starterEffects.manualMixRef;
    const manualRefreshRef=probe?{current:probe.refresh}:starterEffects.manualRefreshRef;
    const resumeFrozenRef=probe?{current:false}:starterEffects.resumeFrozenRef;
    const sourdoughPlanBlockedRef=probe?{current:starterEffects.sourdoughPlanBlockedRef.current}:starterEffects.sourdoughPlanBlockedRef;

    if (resumeFrozenRef.current) return;
    // A past bake cannot produce a meaningful starter plan. Clear the stale
    // result and leave an explicit blocker instead of allowing a saved mix
    // time to be clamped to the bake itself.
    if (et.getTime() <= Date.now()) {
      sourdoughPlanBlockedRef.current = true;
      setWindowTooShort(false);
      setGuardNote(tRoot('schedulePicker.guardPast'));
      setStartComputed(false);
      setRefeedSuggestion(null);
      setSolverResult(null);
      return;
    }
    // Guard: bail early if required inputs aren't ready yet
    if (planningMode === 'last_fed' && (!lastFedTime || lastFedAge === null)) return;
    if (planningMode === 'know_peak' && !knownPeakTime) return;
    sourdoughPlanBlockedRef.current = false;

    // Scoring peak of the winning candidate, traced so sweeps can check scoring ≡ bell ≡ card.
    let _scoredPeakMs: number | null = null;
    // HOISTED — must be initialized before ANY buildAndSetResult() call.
    // inBlocker/inBlockerMs close over this const; the windowTooShort /
    // revival early-exit invokes buildAndSetResult (whose intermediate-feed
    // block calls inBlockerMs) BEFORE the old declaration point further down
    // → TDZ crash ("Cannot access before initialization") for week+ starters
    // with short windows. Keep this at the very top of the solver.
    const effectiveBlocks = blocksOverride ?? (isSourdough ? localBlocks : blocks);
    lastSolvedBlocksRef.current = effectiveBlocks;

    // Fold the baker's pinned mix into the override so effect-triggered
    // re-solves (ratio apply, refresh drags) honor a dragged Start Dough
    // exactly like the drag-time call did. Explicit override wins.
    if (manualMixOverride == null && manualMixRef.current != null) {
      manualMixOverride = new Date(manualMixRef.current);
    }
    // Reset drag state — any solver run means inputs changed, drag position is stale.
    // When triggered by a drag, preserve hasDragged so the label stays "Your plan".
    hasManuallyDragged.current = false;
    // Keep hasDragged when a baker pin is active — the pin IS a drag, and
    // clearing the flag here hid the “↺ Reset to recommendation” button
    // after every refresh/pre-mix diamond drag (live repro).
    if (!manualMixOverride && manualRefreshRef.current == null && manualFeed2Ref.current == null) {
      setHasDragged(false);
    }

    // If baker manually dragged, use their chosen mix time for feed timing
    const targetMixTime: Date | null = manualMixOverride ?? null;

    // Local vars for atomic solver output — all written here, committed in one setSolverResult call
    let _usingPeak2 = false;
    let _feed2Time: Date | null = null;
    let _starterPillState: 'green' | 'yellow' | 'red' = 'yellow';
    let _driftNote: string | null = null;
    let _hasFutureFeedPath = false;
    let _refreshStretchFactor = 1.0;
    let _isFridgeHoldPath = false;
    let _fridgeHoldRefreshTime: Date | null = null;
    let _fridgeHoldInTime: Date | null = null;
    let _fridgeHoldOutTime: Date | null = null;
    // A fridge-hold refresh planned after a busy time rises with its own rest stretch (round 29 B1).
    let _fridgeHoldRefreshStretch: number | null = null;
    let _sourdoughSweetFrom: number | null = null;
    let _sourdoughSweetTo: number | null = null;
    let _windowTooShort = false;
    let _planConstrained = false;
    let _suggestedBakeTime: Date | null = null;
    let _farHorizonPlan = false;
    let _newPendingStart: Date = new Date((Math.floor(Date.now()/900000)+1)*900000);
    let _newFridgeOut: Date | null = null;
    // Canonical fridge_in / fridge_out times for a non-Path-B fridge winner,
    // mirrored from best.renderFridgeInMs / best.renderFridgeOutMs once the
    // winner is selected. Read by the event builder's Block 2 to render
    // fridge_in / fridge_out at the EXACT timestamps candidateValid checked
    // (the values pushCand stored via computeNonPathBFridgeTimes). Null when
    // the winner is RT-only or Path B (Path B uses its own _fridgeHold*
    // mirrors). Render == validation by construction.
    let _renderFridgeInMs:  number | null = null;
    // The winner's scored intermediate refreshes (see renderIntermediatesMs).
    let _renderIntermediatesMs: number[] | null = null;
    let _renderFridgeOutMs: number | null = null;
    let _adjPeakH: number | null = null;
    let _adjPeakH_last: number | null = null;
    let _fridgeFeedTime: Date | null = null;
    // Bridge-candidate refresh chain (additional to primary @now refresh) —
    // set when a bridging candidate wins; consumed by buildAndSetResult to
    // render exactly the refreshes the candidate was scored on.
    let _bridgeRefreshMs: number[] | null = null;
    let _recommendedNextFeedRatio: 1 | 2 | 4 | 5 | 10 | null = null;

    // Get derived starter state (no setState calls inside)
    let derived = deriveStarterPeakTime(et, targetMixTime, blocksOverride ?? (isSourdough ? localBlocks : blocks));
    // Round 62: a probe with a pinned refresh (a plan made with the deferral off, re-derived) keeps the established reading.
    if (derived.depletionDeferred && manualRefreshRef.current != null && deferModeRef.current !== 'on') {
      const previousMode = deferModeRef.current;
      deferModeRef.current = 'off';
      try { derived = deriveStarterPeakTime(et, targetMixTime, blocksOverride ?? (isSourdough ? localBlocks : blocks)); }
      finally { deferModeRef.current = previousMode; }
    }
    // Publish only the winning plan peak below, not the historical starter peak.
    const _feedTime = derived.feedTime;
    let _starterRefeedTime = derived.starterRefeedTime;
    // Baker-pinned refresh (dragged diamond): honored across all families —
    // Peak 2B, refresh+pre-mix, chains and the ratio evaluator all read this.
    if (manualRefreshRef.current != null && _starterRefeedTime) {
      _starterRefeedTime = new Date(manualRefreshRef.current);
    }
    const _starterIsDepletedAt = derived.starterIsDepletedAt;
    // Round 62: the counter starter's depletion is judged at its first planned feed (deriveStarterPeakTime).
    const _deferred = !!derived.depletionDeferred;
    // The deferred chain of each levain build of this solve (computeIntermediatesForCandidate), declared here: the
    // candidates are generated long before that function's own lines run.
    const deferredChains = new Map<string, number[]>();
    // Round 62 (night rule): main's recommended ratio when the night guard replaced this solve's winner.
    let _guardRatio: 1 | 2 | 4 | 5 | 10 | null = null;
    const _starterStateNote = derived.starterStateNote;
    const _suggestedFridgeOut = derived.suggestedFridgeOut;
    const _suggestedFridgePeak = derived.suggestedFridgePeak;
    const _showFridgeComparison = derived.showFridgeComparison;
    const _fridgeSuggestion = derived.fridgeSuggestion;
    const adjPeakH_derived = derived.adjPeakH;
    const peakTime = derived.peakTime;

    // Helper: build and commit solverResult atomically at any exit point
    function buildAndSetResult() {
      // Safety guard: _newPendingStart defaults to the stale `pendingStart`
      // state and some early exits do not recompute it. Never emit a past
      // start, or silently choose the bake time when no future slot remains.
      const safeStart = futureMixBeforeBake(_newPendingStart, et);
      if (!safeStart) {
        sourdoughPlanBlockedRef.current = true;
        setWindowTooShort(false);
        setGuardNote(et.getTime() <= Date.now()
          ? tRoot('schedulePicker.guardPast')
          : tRoot('schedulePicker.guardNoFutureSlot'));
        setStartComputed(false);
        setRefeedSuggestion(null);
        setSolverResult(null);
        return;
      }
      if (mode === 'simple' && planningMode === 'know_peak' && knownPeakTime
        && !knownPeakMixUsable(safeStart, knownPeakTime, adjPeakH_derived)) {
        // A starter that is ready now cannot wait for a mix hours away. Plan from
        // the feed that produced this peak instead, so the solver adds a refresh.
        const fedAt = new Date(+knownPeakTime - adjPeakH_derived * 3600000);
        const fedAge = fedAt.toDateString() === new Date().toDateString() ? 'today' : 'yesterday';
        setPlanningMode('last_fed'); onPlanningModeChange?.('last_fed');
        setKnownPeakTime(null); onKnownPeakTimeChange?.(null);
        setLastFedTime(fedAt); onLastFedTimeChange?.(fedAt);
        setLastFedAge(fedAge); onLastFedAgeChange?.(fedAge);
        setSimpleReadyRefresh(true);
        return;
      }
      sourdoughPlanBlockedRef.current = false;
      _newPendingStart = safeStart;

      const _starterFeedTime = (() => {
        if (planningMode === 'know_peak') return null;
        if (starterLocation === 'fridge' && _fridgeFeedTime) return _fridgeFeedTime;
        if (_hasFutureFeedPath && _feed2Time) return _feed2Time;
        if (_usingPeak2 && _feed2Time) return _feed2Time;
        return lastFedTime ?? _feedTime;
      })();

      const _starterFeed2Time = (() => {
        if (!(_hasFutureFeedPath || _usingPeak2)) return null;
        if ((['days23','days45','week'] as const).includes(lastFedAge as 'days23'|'days45'|'week')) return null;
        return lastFedTime ?? null;
      })();

      // Refresh Feeds for chart: long-horizon intermediates ONLY.
      // The PRIMARY refresh (_starterRefeedTime) is rendered separately via
      // the starterRefeedTime prop — it gets the refeed diamond (line ~1261
      // in FermentChart) and the refresh bell in the depleted block. Pushing
      // it here too would duplicate both. Block (b) below handles long-horizon
      // intermediates (3+ day plans where starter needs feeding between major
      // events).
      const _intermediateRefreshFeeds: Date[] = [];

      if (_bridgeRefreshMs && _bridgeRefreshMs.length > 0) {
        // Bridge-candidate winner — render exactly the refresh chain it was
        // scored on. Avoids any divergence between the scored plan and the
        // chart/card display (and prevents duplicate post-hoc intermediates).
        for (const ms of _bridgeRefreshMs) {
          _intermediateRefreshFeeds.push(new Date(ms));
        }
      } else if (_isFridgeHoldPath) {
        // Path B owns its own refresh visualisation — skip the multi-refresh array
      } else if (_renderIntermediatesMs) {
        // Render exactly the refreshes the winner was scored on. A separate
        // recomputation here (current ratio state, its own guards) dropped
        // feeds the candidate counted, leaving a fridge_in at the peak of a
        // refresh the baker was never shown (starter already in the fridge
        // told to go "Into the fridge").
        for (const ms of _renderIntermediatesMs) _intermediateRefreshFeeds.push(new Date(ms));
      } else {
        // Long-horizon intermediates: if the gap from refresh (or last feed)
        // to the next major feed exceeds one full trough cycle, add additional
        // refresh feeds to keep starter alive. Temperature/style/maturity/rye/
        // ratio sensitive via getStarterTroughH + ryeF/matF/ratioMult.
        if (planningMode === 'last_fed' && lastFedTime) {
          const adjPeakH_eff = _adjPeakH ?? adjPeakH_derived;
          if (adjPeakH_eff) {
            const ryeF = starterHasRye ? 0.8 : 1.0;
            const matF = starterMature ? 1.0 : 1.2;
            const ratioMult = 1 + 0.5 * Math.log(nextFeedRatio);
            // Refresh spacing: use peak-shoulder timing (~peakH × 1.25) instead of trough.
            // Baker best practice — refresh at/just past peak when starter is still strong,
            // not at trough (fully depleted). Peak-shoulder = peakH × 1.25 ≈ 17h at 22°C
            // for bread (peakH=14h). Biologically much better than waiting until trough (~25h),
            // because each refresh is from a stronger base.
            const peakH_int = getPrefPeakH_RT('sourdough', kitchenTemp, styleKey ?? 'neapolitan') * ryeF * matF * ratioMult;
            const refreshSpacingH = peakH_int * 1.25;

            // Determine the "next major feed" the chart walks toward.
            // For fridge starter non-Path-B: respect _fridgeFeedTime as the boundary
            // (intermediates must precede the active fridge feed, not run past it).
            // For RT with future pre-mix: use _feed2Time.
            // For RT no future feed: use _newPendingStart - adjPeakH (implicit feed).
            const nextMajorFeedMs =
              starterLocation === 'fridge' && _fridgeFeedTime
                ? _fridgeFeedTime.getTime()
                : (_hasFutureFeedPath || _usingPeak2) && _feed2Time
                  ? _feed2Time.getTime()
                  : _newPendingStart.getTime() - adjPeakH_eff * 3600000;

            // Starting point: primary refresh if exists, then intermediate
            // refreshes (if any), else lastFedTime.
            const startMs = _intermediateRefreshFeeds.length > 0
              ? _intermediateRefreshFeeds[_intermediateRefreshFeeds.length - 1].getTime()
              : (_starterRefeedTime ? _starterRefeedTime.getTime() : lastFedTime.getTime());

            const gapH = (nextMajorFeedMs - startMs) / 3600000;
            // Cap intermediate refreshes at 2 (so total feeds including active ≤ 3).
            // This matches baker best practice — severely depleted starter recovers
            // with 2-3 feeds; more than that is wasted effort and not how bakers work.
            const MAX_INTERMEDIATES = 2;
            // Minimum revival refreshes by depletion level:
            //   - week+: at least 2 revival refreshes before active feed (deep revival)
            //   - days45: at least 1 revival refresh
            //   - else: no minimum (gap drives count)
            // cycles=1 → 0 intermediates (just the pre-mix); cycles=2 → 1 intermediate + pre-mix.
            const MIN_INTERMEDIATES = Math.max(0, revivalCycles(starterAgeAt(_starterRefeedTime ? _starterRefeedTime.getTime() : Date.now()), starterMature, tang) - 1);
            const gapBasedCount = Math.floor(gapH / refreshSpacingH);
            const numIntermediate = Math.min(MAX_INTERMEDIATES + 1,
              Math.max(MIN_INTERMEDIATES + 1, gapBasedCount));

            // Same minimum spacing rule as computeIntermediatesForCandidate
            // and the bridge generator — max(6, adjPeakH × 0.75), enforced
            // between EVERY pair of consecutive feeds in the chain.
            const minFeedGapH_build = Math.max(6, adjPeakH_eff * 0.75);
            let prevAcceptedMs_build = startMs;
            for (let i = 1; i < numIntermediate; i++) {
              const ft = new Date(ceilQuarterMs(startMs + i * refreshSpacingH * 3600000));
              // Snap to 7am-10pm sleeping hours
              const h = ft.getHours();
              if (h < 7) { ft.setHours(7, 0, 0, 0); }
              else if (h > 22) { ft.setHours(7, 0, 0, 0); ft.setDate(ft.getDate() + 1); }
              // Guards: future, ≥ minFeedGapH before nextMajorFeedMs, ≥ minFeedGapH
              // after the previously accepted feed, AND clear of blockers.
              if (
                ft.getTime() > Date.now() &&
                ft.getTime() < nextMajorFeedMs - minFeedGapH_build * 3600000 &&
                ft.getTime() + adjPeakH_eff * 3600000 <= nextMajorFeedMs + STARTER_QUARTER_MS &&
                ft.getTime() - prevAcceptedMs_build >= minFeedGapH_build * 3600000 &&
                !inBlockerMs(ft.getTime())
              ) {
                _intermediateRefreshFeeds.push(ft);
                prevAcceptedMs_build = ft.getTime();
              }
            }
          }
        }
      }

      // Compute pre-mix stretch factor for the winning path.
      // Only relevant when refresh peak exists AND pre-mix feed exists.
      // Path B handles its own timing — gets 1.0 by construction.
      const _preMixStretchFactor = (() => {
        if (_isFridgeHoldPath) return 1.0;
        if (!_feed2Time) return 1.0;
        const adjPeakH_eff = _adjPeakH ?? adjPeakH_derived;
        if (!adjPeakH_eff) return 1.0;
        // Reference peak: explicit refresh peak if any, else implicit last-fed peak.
        // Same biology either way — pre-mix fed before its reference peak has
        // stretched timing because yeast hasn't fully matured.
        const referencePeakMs = _starterRefeedTime
          ? _starterRefeedTime.getTime() + adjPeakH_eff * 3600000
          : (lastFedTime ? lastFedTime.getTime() + adjPeakH_eff * 3600000 : null);
        const preMix = computePreMixStretchFactor(_feed2Time.getTime(), referencePeakMs);
        // The first feed after the rest (no refresh drawn, no intermediate before it) rises with the
        // rest stretch, as the candidate was scored (withFirstFeedRest).
        const refreshDrawn = !!_starterRefeedTime && !_usingPeak2;
        if (refreshDrawn || (_bridgeRefreshMs && _bridgeRefreshMs.length) || planningMode !== 'last_fed' || !lastFedTime) return preMix;
        // The rest since the feed before it: the last intermediate drawn, else the last recorded feed.
        const prevMs = _intermediateRefreshFeeds.length ? Math.max(..._intermediateRefreshFeeds.map(d => d.getTime())) : lastFedTime.getTime();
        if (_feed2Time.getTime() <= prevMs) return preMix;
        const troughEff = getStarterTroughH(kitchenTemp, starterMature, styleKey ?? 'neapolitan') * (starterHasRye ? 0.8 : 1.0) * (1 + 0.5 * Math.log(nextFeedRatio));
        return Math.max(preMix, restStretchFactor((_feed2Time.getTime() - prevMs) / 3600000, adjPeakH_eff, troughEff));
      })();

      const _planExplanation = (() => {
        if (_windowTooShort) {
          return isFr
            ? 'Pas assez de temps avant la cuisson. Essayez une cuisson plus tardive.'
            : 'Not enough time before bake. Try a later bake time.';
        }
        if (_planConstrained) {
          return isFr
            ? 'Créneau serré autour de vos disponibilités — le plan s’écarte un peu des fenêtres idéales.'
            : 'A tight fit around your hours — the plan bends the ideal windows a little.';
        }
        if (_farHorizonPlan) {
          return isFr
            ? 'Cuisson lointaine — gardez votre levain sur son rythme habituel, puis faites ce rafraîchi de montée pour qu\'il pique au pétrissage.'
            : 'Bake is far out — keep your starter on its usual feeding schedule, then do this build feed so it should peak at mix.';
        }
        if (_isFridgeHoldPath) {
          return isFr
            ? "Rafraîchi, pic, puis frigo jusqu’au rafraîchi final — idéal pour les cuissons à 2+ jours."
            : 'Refresh, peak, then fridge holds your starter until pre-mix — best for 2+ day plans.';
        }
        if (_usingPeak2 && !_hasFutureFeedPath) {
          // Only claim "peaks right at mix" when it actually does — otherwise
          // name the real peak time and let the baker mix when it's ready.
          // NOTE: compute the reference peak locally (same formula as
          // _refPeakForPreMix) — that const lives AFTER buildAndSetResult's
          // earliest invocation, so referencing it here would be a TDZ crash.
          const _p2AdjEff = _adjPeakH ?? adjPeakH_derived;
          const _p2RefPeak = _starterRefeedTime
            ? _starterRefeedTime.getTime() + (_p2AdjEff ?? 0) * 3600000
            : (lastFedTime ? lastFedTime.getTime() + (_p2AdjEff ?? 0) * 3600000 : null);
          const _p2Peak = _feed2Time && _p2AdjEff
            ? new Date(computeStarterPeakMs(_feed2Time.getTime(), _p2RefPeak, _p2AdjEff))
            : null;
          const _p2GapH = _p2Peak ? Math.abs(_newPendingStart.getTime() - _p2Peak.getTime()) / 3600000 : 0;
          // Adaptive "right at mix" threshold — matches the pill's green
          // past-peak ceiling (40% of a peak cycle, 1.0–1.5h) so the copy
          // can't claim "peaks right when you'll mix" while the pill is
          // yellow for a tropical past-peak gap.
          const _p2RightAtMixH = Math.max(1.0, Math.min(1.5, (_p2AdjEff ?? 14) * 0.4));
          if (_p2Peak && _p2GapH > _p2RightAtMixH) {
            return isFr
              ? `Un seul rafraîchi suffit — pic ${peakAround(_p2Peak, true)}. Vérifiez sa montée avant de pétrir.`
              : `One refresh is enough — it peaks ${peakAround(_p2Peak, false)}. Check its rise before mixing.`;
          }
          return isFr
            ? 'Un seul rafraîchi suffit — votre levain devrait piquer vers le pétrissage.'
            : "One refresh is enough — your starter should peak around when you mix.";
        }
        if (_hasFutureFeedPath && _feed2Time && _starterRefeedTime) {
          const adjPeakH_eff = _adjPeakH ?? adjPeakH_derived;
          if (!adjPeakH_eff) {
            return isFr
              ? 'Rafraîchi pour réveiller votre levain, puis rafraîchi final synchronisé au pétrissage.'
              : 'Refresh wakes your starter; pre-mix is timed so it should peak at mix.';
          }
          const refreshPeakMsLocal = _starterRefeedTime.getTime() + adjPeakH_eff * _refreshStretchFactor * 3600000;
          const gapH = (_feed2Time.getTime() - refreshPeakMsLocal) / 3600000;
          if (gapH >= -1 && gapH <= 3) {
            return isFr
              ? 'Rafraîchi pour réveiller votre levain, puis rafraîchi final au pic — levain optimal.'
              : 'Refresh wakes your starter; pre-mix at peak gives the strongest leaven.';
          }
          if (gapH < -1) {
            return isFr
              ? "Rafraîchi final un peu avant le pic pour s’adapter à votre planning — résultat solide."
              : 'Pre-mix lands a bit before peak to fit your schedule — still gives a solid result.';
          }
          return isFr
            ? "Rafraîchi final plus tard qu’idéal à cause de votre planning — ça reste bon."
            : 'Pre-mix is later than ideal because of your schedule — still works.';
        }
        if (planningMode === 'know_peak') {
          return isFr
            ? 'Votre levain pique naturellement vers le pétrissage — aucune action nécessaire.'
            : 'Your starter peaks naturally around mix time — no action needed.';
        }
        return null;
      })();

      // ── Canonical starter event list (sourdough only) ──
      //
      // INVARIANT: every action time (fridge_in / fridge_out / pre-mix / refresh /
      // intermediate_refresh) RENDERED below must be byte-identical to the
      // corresponding value in the winning candidate's actionTimesMs (the list
      // candidateValid scans). No render-time recomputation of any action
      // timestamp — the candidate's stored ms (best.fridgeHoldInMs,
      // best.fridgeHoldOutMs, best.feed2Ms, best.fridgeHoldRefreshMs,
      // best.fridgeOutMs, best.bridgeRefreshMs) is the SINGLE SOURCE OF TRUTH,
      // surfaced via the _* mirrors set when the winner is committed (see
      // lines ~3640/3672 where _newFridgeOut and the _fridgeHold* mirrors are
      // assigned). If the chart needs a derived time (e.g. a bell peak),
      // derive it FROM the stored action time — never recompute the action
      // time itself with its own formula. Validator and render reading
      // different values of the SAME logical timestamp is the root cause of
      // false-green pills, where a fridge action sits in a blocker but the
      // plan validates against a different timestamp that doesn't.
      //
      // MUTUAL EXCLUSION (fridge_in / fridge_out emission):
      //   - _isFridgeHoldPath winner → ONLY the Path B block (just below)
      //     emits fridge_in/out, both from candidate-stored ms.
      //   - non-Path-B fridge starter → ONLY the Block 2 block (further
      //     below, gated on !_isFridgeHoldPath) emits fridge_in/out, both
      //     derived from candidate-stored ms via _newFridgeOut and the
      //     rendered refresh peaks.
      //   - RT starter (non-Path-B) → no fridge_in/out emitted.
      // The two blocks must NEVER both fire for one winning plan; if they
      // did and disagreed, the validator would check one timestamp while the
      // chart and card rendered another.
      const _starterEvents: StarterEvent[] = (() => {
        const events: StarterEvent[] = [];
        const nowMs = Date.now();
        const adjPeakH_eff = _adjPeakH ?? adjPeakH_derived ?? 0;
        const refreshStretch = _refreshStretchFactor;
        const preMixStretch  = _preMixStretchFactor;
        // Stage 1: split ratio adjustment between historical and forward cycles.
        // In Stage 1, lastFeedRatio === nextFeedRatio (override always null), so
        // adjPeakH_last_eff === adjPeakH_next_eff and behavior is unchanged.
        const peakH_base_evt = getPrefPeakH_RT('sourdough', kitchenTemp, styleKey ?? 'neapolitan');
        const ryeF_evt = starterHasRye ? 0.8 : 1.0;
        const matF_evt = starterMature ? 1.0 : 1.2;
        const ratioMult_last_evt = (1 + 0.5 * Math.log(lastFeedRatio)) * lastRiseFactor();
        const ratioMult_next_evt = 1 + 0.5 * Math.log(nextFeedRatio);
        const adjPeakH_last_eff = peakH_base_evt * ryeF_evt * matF_evt * ratioMult_last_evt;
        const adjPeakH_next_eff = peakH_base_evt * ryeF_evt * matF_evt * ratioMult_next_evt;

        if (planningMode === 'know_peak' && knownPeakTime) {
          const knownPeakBellH = adjPeakH_next_eff > 0 ? adjPeakH_next_eff : 14;
          const bellStartTime = new Date(knownPeakTime.getTime() - knownPeakBellH * 3600000);
          events.push({
            kind: 'known_peak',
            time: knownPeakTime,
            isPast: knownPeakTime.getTime() < nowMs,
            isActive: true,
            isDraggable: false,
            label: isFr ? 'Pic du levain' : 'Starter Peak',
            cardTimeFormat: 'absolute',
            bellStyle: 'solid',
            bellPeakTime: knownPeakTime,
            bellStartTime: bellStartTime,
            bellSigmaScale: 1.0,
          });
          return events.map(event=>['refresh','intermediate_refresh','pre_mix'].includes(event.kind)?{...event,feedingRatio:nextFeedRatio}:event);
        }

        if (lastFedTime) {
          // _planHasRefresh: does the live plan schedule any refresh feed
          // (primary, intermediate, or Path B)? Read from
          // _intermediateRefreshFeeds (populated above, before this push, at
          // lines ~2326–2331 and 2390–2406 — the SAME array the
          // intermediate_refresh events below iterate). The events array
          // can't be scanned here because primary/intermediate refresh
          // pushes happen AFTER this last_fed push; intermediates is the
          // live source. Primary refresh is implicitly covered by
          // !_starterRefeedTime, Path B by !_isFridgeHoldPath; this catches
          // the missing case (fridge starter with scheduled intermediate
          // feeds but no primary refresh).
          const _planHasRefresh = _intermediateRefreshFeeds.length > 0;
          // Detect: fridge is holding the last feed as the active cycle.
          // (No refresh planned, no path B, no future feed — engine is using
          // the existing feed and removing from fridge at the right time.)
          // Without !_planHasRefresh, an intermediate-refresh plan kept the
          // last_fed bell active with a 46h-distant COLD peak (lastFed +
          // adjPeakH × coldFactor, line ~2564); the chart fell back to
          // plain makeBellPath at that distant peak — the "flat for ~2 days
          // then spike" shape. With the guard, last_fed switches to the
          // historical_dotted RT cycle (peak ~adjPeakH after feed, line
          // ~2565) and the refresh bells carry the story.
          const isLastFedActiveInFridge =
            starterLocation === 'fridge'
            && !_isFridgeHoldPath
            && !_starterRefeedTime
            && !_usingPeak2
            && !_hasFutureFeedPath
            && !_planHasRefresh;

          // De-dupe: when the first scheduled refresh (primary, first
          // intermediate, or Path B) lands within ~1h of lastFedTime, the
          // "refresh" IS that same feed — surfacing both a historical
          // last_fed event AND a coincident refresh would stack two diamonds
          // and two labels at the same x. Suppress the separate last_fed
          // event in that case; the refresh push downstream already carries
          // the diamond + 'Refresh Feed' label. The historical last_fed
          // still renders when it is meaningfully earlier than the first
          // refresh (a genuinely distinct past feed — e.g. fed 2–3 days
          // ago, refresh planned now).
          const SAME_MOMENT_MS = 60 * 60 * 1000;
          const _firstRefreshMs: number | null =
            _starterRefeedTime?.getTime()
            ?? _fridgeHoldRefreshTime?.getTime()
            ?? (_intermediateRefreshFeeds.length > 0
                  ? _intermediateRefreshFeeds[0].getTime()
                  : null);
          const _firstRefreshCoincidesWithLastFed =
            _firstRefreshMs !== null
            && Math.abs(_firstRefreshMs - lastFedTime.getTime()) <= SAME_MOMENT_MS;

          // Bell peak time:
          //  - When active in fridge AND engine has set _newFridgeOut:
          //      peak = fridgeOut + warmupH (engine's actual plan)
          //  - When active in fridge but no fridgeOut yet (early state):
          //      peak = lastFed + adjPeakH × coldFactor (theoretical fridge peak)
          //  - Otherwise (historical, RT cycle):
          //      peak = lastFed + adjPeakH (RT cycle)
          const _coldFactor_evt = Math.pow(2, (kitchenTemp - (fridgeTemp ?? 6)) / 10);
          const _warmupH_evt = getStarterFridgeWarmupH(kitchenTemp);
          // A starter that sat in the FRIDGE since its last feed rises at
          // cold speed regardless of whether that cycle is still active —
          // the historical bell previously used the RT peak (~6h after
          // feed, tall narrow spike) while the card correctly described the
          // fridge peak, so chart and card told different stories.
          const _lastFedInFridge = starterLocation === 'fridge';
          const lastFedBellPeakTime = isLastFedActiveInFridge
            ? (_newFridgeOut
                ? fridgePeakAfterRemoval(_newFridgeOut, lastFedTime, adjPeakH_last_eff)
                : new Date(lastFedTime.getTime() + adjPeakH_last_eff * _coldFactor_evt * 3600000))
            : new Date(lastFedTime.getTime() + adjPeakH_last_eff * (_lastFedInFridge ? _coldFactor_evt : 1) * 3600000);

          if (!_firstRefreshCoincidesWithLastFed) {
            events.push({
              kind: 'last_fed',
              time: lastFedTime,
              isPast: lastFedTime.getTime() < nowMs,
              isActive: isLastFedActiveInFridge,
              isDraggable: false,
              label: isFr ? 'Dernier rafraîchi' : 'Last fed',
              cardTimeFormat: 'absolute',
              // Age chips ("2–3 days ago") derive a precise-looking time —
              // flag it so the card shows ≈ instead of implying we know
              // it was exactly 8:15am.
              timeIsEstimate: lastFedAssumed || lastFedAge === 'days23' || lastFedAge === 'days45' || lastFedAge === 'week',
              assumed: lastFedAssumed || undefined,
              cardNote: isLastFedActiveInFridge
                ? (isFr
                    ? `Au frigo — pic ${peakAround(lastFedBellPeakTime, isFr)}`
                    : `Held in fridge — peak ${peakAround(lastFedBellPeakTime, isFr)}`)
                : undefined,
              bellStyle: isLastFedActiveInFridge ? 'solid' : 'historical_dotted',
              bellPeakTime: lastFedBellPeakTime,
              // Cold rise is ~coldFactor slower — widen the bell to match,
              // otherwise the spike contradicts the fridge narrative.
              bellSigmaScale: _lastFedInFridge ? Math.max(1, _coldFactor_evt) : 1.0,
              // Historical FACT, not plan state: the starter sat in the fridge
              // since this feed (starterLocation), so the chart must draw the
              // fridge-phase shape (cold rise → plateau → sagging decline)
              // REGARDLESS of whether the winning plan emits fridge_in/out
              // events. Previously this was isLastFedActiveInFridge, so the
              // PAST bell changed shape when a blocker toggled the winner
              // between plans with and without a fridge_out — the past must be
              // blocker- and future-choice-independent.
              hasFridgePhase: _lastFedInFridge,
            });
          }
        }

        // Block 1 — Path B (fridge-hold) winner. Gated on _isFridgeHoldPath
        // ALONE so a Path B winner can NEVER silently fall through to
        // Block 2's _newFridgeOut math. _isFridgeHoldPath is set only at
        // line ~3673 when best.isFridgeHoldPath is true, and Path B candidate
        // creation (line ~3518) populates fridgeHoldRefreshMs /
        // fridgeHoldInMs / fridgeHoldOutMs / feed2Ms together — so all four
        // _* mirrors will be non-null in practice. Each individual events.push
        // below is now guarded by the corresponding mirror so we always
        // return early for a Path B winner, even in the degenerate case
        // where one mirror is null (better to drop one event than to let
        // Block 2 re-emit fridge_out at a different timestamp).
        if (_isFridgeHoldPath) {
          // Coherence safety net (defense in depth): the Path B generator
          // (line ~3506) already enforces refresh < fridge_in < fridge_out <
          // pre-mix on the CANDIDATE before pushing it into the pool, so any
          // _isFridgeHoldPath winner is coherent by construction. This check
          // re-verifies the ordering on the exact ms that are about to be
          // rendered, so a future regression that broke the generator guard
          // (or a stale-mirror leak) can't silently emit out-before-in
          // events. If the four mirrors disagree on ordering, drop the fridge
          // pair from the render (refresh + pre-mix still emit) rather than
          // draw an impossible cold band. This is render-time triage; the
          // root fix is always in the candidate generator.
          const _coherent = (
            _fridgeHoldRefreshTime
            && _fridgeHoldInTime
            && _fridgeHoldOutTime
            && _feed2Time
            && _fridgeHoldRefreshTime.getTime() <= _fridgeHoldInTime.getTime()
            && _fridgeHoldInTime.getTime() < _fridgeHoldOutTime.getTime()
            && _fridgeHoldOutTime.getTime() <= _feed2Time.getTime()
          );
          // A cold hold shorter than 2h is engine noise, not a real fridge
          // step — don't send the baker to the fridge for minutes, and don't
          // render a zero-width cold band.
          const _holdH = _fridgeHoldInTime && _fridgeHoldOutTime
            ? (_fridgeHoldOutTime.getTime() - _fridgeHoldInTime.getTime()) / 3600000
            : 0;
          const _meaningfulHold = _holdH >= 2;
          if (_fridgeHoldRefreshTime) {
            const holdStretch = _fridgeHoldRefreshStretch ?? refreshStretch;
            const refreshPeakAt = new Date(_fridgeHoldRefreshTime.getTime() + adjPeakH_next_eff * holdStretch * 3600000);
            // This refresh is the baker's NEXT ACTION when it's now/upcoming —
            // it rendered as a faint dotted sliver ("the Now curve is not
            // shown") while only the final pre-mix feed got the solid bell.
            const _refreshUpcoming = _fridgeHoldRefreshTime.getTime() >= nowMs - 60 * 60 * 1000;
            events.push({
              kind: 'refresh',
              time: _fridgeHoldRefreshTime,
              isPast: _fridgeHoldRefreshTime.getTime() < nowMs - 60 * 60 * 1000,
              isActive: _refreshUpcoming,
              isDraggable: false,
              label: isFr ? 'Rafraîchir le levain' : 'Feed the starter',
              cardTimeFormat: Math.abs(_fridgeHoldRefreshTime.getTime() - nowMs) < 30 * 60000 ? 'relative' : 'absolute',
              cardNote: _meaningfulHold
                ? (isFr
                    ? `Pic ${peakAround(refreshPeakAt, isFr)} — puis au frigo`
                    : `Peak ${peakAround(refreshPeakAt, isFr)} — then refrigerate`)
                : (isFr
                    ? `Pic ${peakAround(refreshPeakAt, isFr)}`
                    : `Peak ${peakAround(refreshPeakAt, isFr)}`),
              bellStyle: _refreshUpcoming ? 'solid' : 'dotted',
              bellPeakTime: refreshPeakAt,
              bellSigmaScale: holdStretch,
              // hasFridgePhase is NOT set here. Path B's biology is "refresh at
              // RT → rise to peak → put in fridge at peak → flat cold plateau"
              // — the opposite of makeFridgePhaseBellPath's "fed-then-fridge"
              // shape. The chart renders a separate cold plateau between the
              // fridge_in and fridge_out events (see FermentChart fridge-hold
              // block) so the curve shows: rise to peak → flat cold band →
              // resume.
            });
          }
          if (_fridgeHoldInTime && _coherent && _meaningfulHold) {
            events.push({
              kind: 'fridge_in',
              time: _fridgeHoldInTime,
              isPast: _fridgeHoldInTime.getTime() < nowMs,
              isActive: false,
              isDraggable: false,
              label: isFr ? 'Levain au frigo' : 'Starter into the fridge',
              cardTimeFormat: 'absolute',
              cardNote: isFr ? 'Au pic — ralentit la fermentation' : 'At peak — slows fermentation',
              bellStyle: 'none',
              bellSigmaScale: 1.0,
            });
          }
          if (_fridgeHoldOutTime && _coherent && _meaningfulHold) {
            const warmupMin = Math.round(getStarterFridgeWarmupH(kitchenTemp) * 60);
            events.push({
              kind: 'fridge_out',
              time: _fridgeHoldOutTime,
              isPast: _fridgeHoldOutTime.getTime() < nowMs,
              isActive: false,
              isDraggable: false,
              label: isFr ? 'Sortir le levain' : 'Take the starter out',
              cardTimeFormat: 'absolute',
              cardNote: isFr
                ? `Tempérer ~${warmupMin} min avant le rafraîchi final`
                : `Warm up ~${warmupMin} min before pre-mix feed`,
              bellStyle: 'none',
              bellSigmaScale: 1.0,
            });
          }
          if (_feed2Time) {
            const preMixPeakAt = new Date(_feed2Time.getTime() + adjPeakH_next_eff * preMixStretch * 3600000);
            events.push({
              kind: 'pre_mix',
              time: _feed2Time,
              isPast: _feed2Time.getTime() < nowMs,
              isActive: true,
              isDraggable: true,
              label: isFr ? 'Rafraîchi final' : 'Final feed',
              cardTimeFormat: 'absolute',
              cardNote: isFr ? `Pic ${peakAround(preMixPeakAt, isFr)}` : `Peak ${peakAround(preMixPeakAt, isFr)}`,
              bellStyle: 'solid',
              bellPeakTime: preMixPeakAt,
              bellSigmaScale: preMixStretch,
            });
          }
          // Always return early for a Path B winner — even if some _* mirror
          // was null and we emitted fewer events. Falling through would let
          // Block 2 recompute fridge_out at newMix − warmupH and emit a
          // SECOND fridge_out at a different timestamp than the validator
          // checked (best.fridgeHoldOutMs) — the false-green hiding spot.
          events.sort((a, b) => a.time.getTime() - b.time.getTime());
          return events.map(event=>['refresh','intermediate_refresh','pre_mix'].includes(event.kind)?{...event,feedingRatio:nextFeedRatio}:event);
        }

        if (_starterRefeedTime && !_usingPeak2) {
          const isPrimary = !_hasFutureFeedPath;
          const refreshPeakAt = new Date(_starterRefeedTime.getTime() + adjPeakH_next_eff * refreshStretch * 3600000);
          events.push({
            kind: 'refresh',
            time: _starterRefeedTime,
            isPast: _starterRefeedTime.getTime() < nowMs - 60 * 60 * 1000,
            isActive: isPrimary,
            // The refresh is draggable (pin + re-solve) whether or not a
            // pre-mix follows — the multi-feed refresh-now is exactly the
            // diamond bakers want to move. Bridge-chain refreshes stay fixed
            // (one link of a chain can't move alone); intermediates recompute
            // from the pinned refresh at the next solve.
            isDraggable: !_bridgeRefreshMs,
            label: isFr ? 'Rafraîchir le levain' : 'Feed the starter',
            // "Now · ..." only when it truly is now — a clamped/delayed
            // refresh (fridge warmup) shows its absolute time.
            cardTimeFormat: Math.abs(_starterRefeedTime.getTime() - nowMs) < 30 * 60000 ? 'relative' : 'absolute',
            cardNote: isFr ? `Pic ${peakAround(refreshPeakAt, isFr)}` : `Peak ${peakAround(refreshPeakAt, isFr)}`,
            bellStyle: isPrimary ? 'solid' : 'dotted',
            bellPeakTime: refreshPeakAt,
            bellSigmaScale: refreshStretch,
          });
        }

        // The first feed after the last recorded one, when no refresh is drawn before it, rises with
        // the rest stretch (firstIntermediateStretch: the same factor its placement and fridge-in used).
        const refreshDrawn = !!_starterRefeedTime && !_usingPeak2;
        for (let i = 0; i < _intermediateRefreshFeeds.length; i++) {
          const ft = _intermediateRefreshFeeds[i];
          if (_starterRefeedTime && Math.abs(ft.getTime() - _starterRefeedTime.getTime()) < 30 * 60 * 1000) continue;
          // Round 62: a chain placed back from the mix (deferred depletion) measures that rest at the feed itself.
          const intStretch = i === 0 && !refreshDrawn && !_bridgeRefreshMs && planningMode === 'last_fed'
            ? (_deferred && lastFedTime ? restStretchFactor((ft.getTime() - lastFedTime.getTime()) / 3600000, adjPeakH_next_eff,
                getStarterTroughH(kitchenTemp, starterMature, styleKey ?? 'neapolitan') * (starterHasRye ? 0.8 : 1.0) * (1 + 0.5 * Math.log(nextFeedRatio)))
              : refreshStretch)
            : 1;
          const intPeakAt = new Date(ft.getTime() + adjPeakH_next_eff * intStretch * 3600000);
          const refreshCount = events.filter(e => e.kind === 'refresh' || e.kind === 'intermediate_refresh').length + 1;
          events.push({
            kind: 'intermediate_refresh',
            time: ft,
            isPast: ft.getTime() < nowMs,
            isActive: false,
            isDraggable: false,
            label: isFr ? `Rafraîchi ${refreshCount}` : `Refresh Feed ${refreshCount}`,
            cardTimeFormat: 'absolute',
            bellStyle: 'dotted',
            bellPeakTime: intPeakAt,
            bellSigmaScale: intStretch,
          });
        }

        if ((_hasFutureFeedPath || _usingPeak2) && _feed2Time) {
          const preMixPeakAt = new Date(_feed2Time.getTime() + adjPeakH_next_eff * preMixStretch * 3600000);
          const isNow = Math.abs(_feed2Time.getTime() - nowMs) < 30 * 60 * 1000;
          events.push({
            kind: 'pre_mix',
            time: _feed2Time,
            isPast: _feed2Time.getTime() < nowMs,
            isActive: true,
            isDraggable: true,
            label: _usingPeak2
              ? (isFr ? 'Prochain rafraîchi' : 'Next Feed')
              : (isFr ? 'Rafraîchi final' : 'Final feed'),
            cardTimeFormat: isNow ? 'relative' : 'absolute',
            cardNote: isFr ? `Pic ${peakAround(preMixPeakAt, isFr)}` : `Peak ${peakAround(preMixPeakAt, isFr)}`,
            bellStyle: 'solid',
            bellPeakTime: preMixPeakAt,
            bellSigmaScale: preMixStretch,
            hasFridgePhase: starterLocation === 'fridge',
          });
        }

        // Block 2 — non-Path-B fridge starter fridge_in / fridge_out emission.
        // Gated mutually-exclusive with Block 1: !_isFridgeHoldPath AND no
        // Path B mirror set. Both event times are now read from the winning
        // candidate's stored fields (mirrored as _renderFridgeInMs /
        // _renderFridgeOutMs from best.renderFridgeInMs / best.renderFridgeOutMs,
        // populated at gen time by pushCand → computeNonPathBFridgeTimes —
        // the SAME function and adjPeakH the validator used).
        //
        // INVARIANT: every fridge timestamp the event builder renders is
        // byte-identical to a stored candidate field, which is byte-identical
        // to the value candidateActionTimes / candidateValid scanned. The old
        // render-time recompute (latestRefreshPeakMs from rendered events,
        // _newFridgeOut from newMix − warmupH) is gone — it diverged from the
        // validator when an intermediate refresh peak ran later than the
        // primary, and let plans with fridge actions in blockers pass as
        // green (the false-green root cause). Render-only card-note math
        // (warmup minutes) stays here but never touches the event time.
        if (!_isFridgeHoldPath
            && _fridgeHoldOutTime == null
            && _fridgeHoldInTime == null
            && _fridgeHoldRefreshTime == null
            && starterLocation === 'fridge'
            && _renderFridgeOutMs != null) {
          // Display floor: an already-elapsed removal reads as "now" (the
          // biology math below still uses the raw computed value).
          const _foDisplayMs = Math.max(_renderFridgeOutMs, nowMs);
          const fridgeOutDate = new Date(_foDisplayMs);
          if (_renderFridgeInMs != null && _renderFridgeInMs < _renderFridgeOutMs) {
            // "At peak" is only true when the starter was chilled at its peak.
            // Fed-straight-into-fridge (fridge_in ≈ last feed) needs honest copy.
            const _straightIn = lastFedTime
              && Math.abs(_renderFridgeInMs - lastFedTime.getTime()) < 60 * 60 * 1000;
            events.push({
              kind: 'fridge_in',
              time: new Date(_renderFridgeInMs),
              isPast: _renderFridgeInMs < nowMs,
              isActive: false,
              isDraggable: false,
              label: isFr ? 'Levain au frigo' : 'Starter into the fridge',
              cardTimeFormat: 'absolute',
              // Age-chip times are estimates — never fabricate minute
              // precision for "2–3 days ago".
              historicalStorage: !!_straightIn && _renderFridgeInMs < nowMs,
              timeIsEstimate: !!_straightIn && (lastFedAge === 'days23' || lastFedAge === 'days45' || lastFedAge === 'week'),
              cardNote: _straightIn
                ? (isFr ? 'Directement au frigo — montée lente au froid' : 'Straight to the fridge — slow cold rise')
                : (isFr ? 'Au pic — ralentit la fermentation' : 'At peak — slows fermentation'),
              bellStyle: 'none',
              bellSigmaScale: 1.0,
            });
          }
          const _warmupH_fo = getStarterFridgeWarmupH(kitchenTemp);
          const _cf_fo = Math.pow(2, (kitchenTemp - (fridgeTemp ?? 6)) / 10);
          const _fpH_fo = adjPeakH_last_eff * _cf_fo;
          const _dwellH_fo = lastFedTime
            ? (_renderFridgeOutMs - lastFedTime.getTime()) / 3600000
            : _fpH_fo;
          const _rtToPeak_fo = Math.max(_warmupH_fo, (_fpH_fo - _dwellH_fo) / _cf_fo);
          const _foNoteMin = Math.round(_rtToPeak_fo * 60);
          const _showExtendedNote = _rtToPeak_fo > _warmupH_fo + 0.25;
          events.push({
            kind: 'fridge_out',
            time: fridgeOutDate,
            isPast: _foDisplayMs < nowMs,
            isActive: false,
            isDraggable: false,
            label: isFr ? 'Sortir le levain' : 'Starter out of the fridge',
            cardTimeFormat: 'absolute',
            cardNote: _showExtendedNote
              ? (isFr
                  ? `~${_foNoteMin} min à temp. ambiante jusqu'au pic`
                  : `~${_foNoteMin} min at room temp to reach peak`)
              : (isFr
                  ? `~${_foNoteMin} min pour atteindre la temp. ambiante`
                  : `~${_foNoteMin} min to reach room temp`),
            bellStyle: 'none',
            bellSigmaScale: 1.0,
          });
        }

        if (events.length === 1 && events[0].kind === 'last_fed' && !_starterRefeedTime) {
          events[0].isActive = true;
          events[0].bellStyle = 'solid';
        }

        events.sort((a, b) => a.time.getTime() - b.time.getTime());
        return events.map(event=>['refresh','intermediate_refresh','pre_mix'].includes(event.kind)?{...event,feedingRatio:nextFeedRatio}:event);
      })();

      // The only actionable fridge-out time is the one in this agenda. A
      // previous probe or discarded storage path cannot populate the parent.
      _newFridgeOut = _starterEvents.filter(event=>event.kind==='fridge_out').at(-1)?.time ?? null;

      // Suppress fridge suggestion banner when the winning candidate doesn't
      // use the fridge path. deriveStarterPeakTime may suggest fridge based on
      // standalone state but if the solver chose a refresh+future-feed or
      // single future feed path, the suggestion is stale and misleading.
      const _winnerUsesFridge = _isFridgeHoldPath
        || starterLocation === 'fridge'
        || (_suggestedFridgeOut !== null && _suggestedFridgeOut !== undefined);
      const _fridgeSuggestionFinal = _winnerUsesFridge ? _fridgeSuggestion : null;

      // B2 telemetry tap — classifies the winning candidate family per solve.
      // Inert unless a sweep harness sets window.__bhTrace = [] first
      // (established __audit pattern). Zero cost in normal use.
      // Committed peak — single computation shared by setSolverResult and the
      // telemetry trace so the trace always reports the value the card renders.
      //
      // Preferred source: the ACTIVE starter event's bellPeakTime. The card's
      // "Peak around HH" note is rendered from that SAME bellPeakTime, so
      // reading it here makes PEAK-row ≡ card-note ≡ chart-bell by construction
      // (they can't diverge by a rounding minute the way two parallel
      // adjPeakH×stretch formulas could — the 24°C "7am vs 7:15am" straddle).
      // Pick the active event nearest bake (the pre-mix / final refresh), whose
      // peak is the one the plan mixes at. Falls back to the explicit formula
      // below only when no active event carries a bellPeakTime.
      const _activeBellPeak: Date | null = (() => {
        // Only forward peaks: a spent last-fed cycle can be marked active with a
        // bellPeak in the past — that's not the peak the plan mixes at, so let
        // the explicit formula below (fridge-removal / refresh) own those.
        const act = _starterEvents.filter(
          e => e.isActive && e.bellPeakTime && e.bellPeakTime.getTime() > Date.now(),
        );
        if (!act.length) return null;
        return act.reduce((a, b) => (b.time.getTime() > a.time.getTime() ? b : a)).bellPeakTime ?? null;
      })();
      const _committedPeakTime: Date | null = planningMode === 'know_peak' ? knownPeakTime : _activeBellPeak ??
        ((_isFridgeHoldPath && _feed2Time && _adjPeakH)
          ? new Date(_feed2Time.getTime() + _adjPeakH * _preMixStretchFactor * 3600000)
          // Feed2-driven peak SECOND: future-feed / peak2 winners peak off the
          // pre-mix feed — the SAME value the pre_mix event's bellPeakTime
          // uses. Without this branch a fridge-located future-feed winner fell
          // into the fridge branches below and the PEAK row showed
          // removal+warmup ≈ mix (the 31°C "PEAK 10:45pm vs note 1:45am"
          // card contradiction).
          : ((_hasFutureFeedPath || _usingPeak2) && _feed2Time && _adjPeakH)
          ? new Date(_feed2Time.getTime() + _adjPeakH * _preMixStretchFactor * 3600000)
          : (_starterRefeedTime && !_hasFutureFeedPath && !_usingPeak2 && _adjPeakH
              ? new Date(_starterRefeedTime.getTime() + _adjPeakH * _refreshStretchFactor * 3600000)
          : (starterLocation === 'fridge' && _newFridgeOut && _renderFridgeOutMs != null && lastFedTime)
          ? fridgePeakAfterRemoval(_newFridgeOut, lastFedTime, _adjPeakH_last ?? _adjPeakH ?? adjPeakH_derived ?? 14)
          : (starterLocation === 'fridge' && _newFridgeOut && _renderFridgeOutMs != null)
          ? new Date(_newFridgeOut.getTime() + getStarterFridgeWarmupH(kitchenTemp) * 3600000)
          : _starterFeedTime && _adjPeakH
              ? new Date(_starterFeedTime.getTime() + _adjPeakH * _preMixStretchFactor * 3600000)
              : null));

      // Diagnostic trace of the committed plan. A probe-run winner is traced
      // when its effects are applied, so sweeps see the plan the baker sees.
      if (typeof window !== 'undefined' && Array.isArray((window as unknown as { __bhTrace?: unknown[] }).__bhTrace)) {
        const family = _isFridgeHoldPath ? 'pathB_fridge_hold'
          : _bridgeRefreshMs ? 'bridge_refresh'
          : _usingPeak2 ? (_hasFutureFeedPath ? 'peak2b_refeed_now' : 'peak2a_trough')
          : _hasFutureFeedPath ? 'future_feed'
          : 'peak1';
        const _traceEntry = ({
          family,
          windowTooShort: _windowTooShort,
          planConstrained: _planConstrained,
          farHorizon: _farHorizonPlan,
          starterLocation, planningMode, lastFedAge, tang,
          lastFeedRatio, kitchenTemp,
          eatTime: et.getTime(),
          adjPeakH: _adjPeakH,
          // Committed-plan surface values (mix / peak / feeds / fridge / pill)
          // so sweeps can gate card ≡ note ≡ pill ≡ bell without fiber reads.
          mixMs: _newPendingStart.getTime(),
          peakMs: _committedPeakTime?.getTime() ?? null,
          scoredPeakMs: _scoredPeakMs,
          refeedMs: _starterRefeedTime?.getTime() ?? null,
          feed2Ms: _feed2Time?.getTime() ?? null,
          fridgeOutMs: _newFridgeOut?.getTime() ?? null,
          pill: _starterPillState,
          usingPeak2: _usingPeak2,
          hasFutureFeedPath: _hasFutureFeedPath,
          refreshStretch: _refreshStretchFactor,
          preMixStretch: _preMixStretchFactor,
          events: _starterEvents.map(e => ({
            kind: e.kind, t: e.time.getTime(), active: e.isActive,
            bellPeak: e.bellPeakTime?.getTime() ?? null, note: e.cardNote ?? null,
          })),
        });
        const _pushTrace = () => (window as unknown as { __bhTrace: unknown[] }).__bhTrace.push(_traceEntry);
        if (probe) probe.effects.push(_pushTrace); else _pushTrace();
      }

      if(probe)probe.effects.push(()=>onStarterPeakTimeChange?.(_committedPeakTime));
      else onStarterPeakTimeChange?.(_committedPeakTime);

      setSolverResult({
        usingPeak2:             _usingPeak2,
        hasFutureFeedPath:      _hasFutureFeedPath,
        starterPillState:       _starterPillState,
        driftNote:              _driftNote,
        starterRefeedTime:      _starterRefeedTime,
        // Derive-time notes for RT declining/depleted starters say "feed it
        // now" — but the winning plan may delay the primary feed (now inside
        // a blocker → Option C / delayed families). Say what the plan
        // actually does. Fridge-revival notes don't claim "now" and pass
        // through untouched (starterLocation gate).
        starterStateNote:       (() => {
          if (_starterStateNote && starterLocation === 'rt' && _starterRefeedTime) {
            const _pf = (_usingPeak2 && _feed2Time) ? _feed2Time.getTime() : _starterRefeedTime.getTime();
            if (Math.abs(_pf - Date.now()) > 30 * 60000) {
              return locale === 'fr'
                ? 'Votre levain a besoin d’un rafraîchi — le plan le place quand vous êtes disponible.'
                : 'Your starter needs a refresh — the plan schedules it when you’re free.';
            }
          }
          return _starterStateNote;
        })(),
        fridgeSuggestion:       _fridgeSuggestionFinal,
        suggestedFridgeOutTime: _suggestedFridgeOut,
        suggestedFridgePeakTime: _suggestedFridgePeak,
        showFridgeComparison:   _showFridgeComparison,
        adjPeakHValue:          _adjPeakH ?? (adjPeakH_derived || null),
        sourdoughSweetFrom:     _sourdoughSweetFrom,
        sourdoughSweetTo:       _sourdoughSweetTo,
        starterIsDepletedAt:    _starterIsDepletedAt,
        windowTooShort:         _windowTooShort,
        planConstrained:        _planConstrained,
        suggestedBakeTime:      _suggestedBakeTime,
        feed2Time:              _feed2Time,
        feedTime:               _feedTime,
        fridgeOutTime:          _newFridgeOut,
        fridgeFeedTime:         _fridgeFeedTime,
        starterFeedTime:        _starterFeedTime,
        starterFeed2Time:       _starterFeed2Time,
        starterKnownPeakTime:   planningMode === 'know_peak' ? knownPeakTime : null,
        starterRedPill:         _hasFutureFeedPath,
        starterFeed2OutOfZone:  _usingPeak2 && _hasFutureFeedPath,
        comparisonFridgeOutTime:  _showFridgeComparison ? _suggestedFridgeOut : null,
        comparisonFridgePeakTime: _showFridgeComparison ? _suggestedFridgePeak : null,
        // Capture fridge-in time once — don't overwrite on repeated solver runs
        // to prevent the curve from drifting when baker toggles settings.
        // fridgeInTime = when starter goes into fridge = the feed time itself
        // (baker feeds then immediately refrigerates)
        // When hasFutureFeedPath: use feed2Time (the future recommended feed)
        // When currently declining: use now (refrigerate immediately)
        starterFridgeInTime: _showFridgeComparison
          ? (_hasFutureFeedPath && _feed2Time
              ? _feed2Time
              : new Date())
          : null,
        // Path B (fridge-hold) takes precedence regardless of starterLocation:
        // the active peak is the POST-FRIDGE pre-mix peak (= _feed2Time +
        // adjPeakH × preMixStretch), the SAME value the pre_mix event's
        // bellPeakTime uses (event builder lines ~2719/2781). Previously
        // peakTime branched on starterLocation === 'fridge'; an RT-initiated
        // Path B plan fell through to the _starterFeedTime branch and
        // returned the stale REFRESH peak — the card PEAK row, the chart
        // active peak, and the pre_mix bell ended up disagreeing.
        // adjPeakH_next_eff in the event builder is computed from the same
        // (peakH × ryeF × matF × ratioMultiplier) inputs as the outer
        // _adjPeakH (line ~2985), so the two formulas are byte-identical.
        peakTime: _committedPeakTime,
        starterIntermediateFeeds: _intermediateRefreshFeeds,
        isFridgeHoldPath:      _isFridgeHoldPath,
        fridgeHoldRefreshTime: _fridgeHoldRefreshTime,
        fridgeHoldInTime:      _fridgeHoldInTime,
        fridgeHoldOutTime:     _fridgeHoldOutTime,
        preMixStretchFactor:   _preMixStretchFactor,
        refreshStretchFactor:  _refreshStretchFactor,
        planExplanation:       _planExplanation,
        starterEvents:         _starterEvents,
        recommendedNextFeedRatio: _recommendedNextFeedRatio,
      });
      onStarterFridgeInTimeChange?.(_showFridgeComparison
        ? (_hasFutureFeedPath && _feed2Time
            ? _feed2Time
            : new Date())
        : null);

      // Also sync pendingStart and fridgeOutTime (individual states) if changed
      if (probe || _newPendingStart.getTime() !== pendingStart.getTime()) {
        setPendingStart(_newPendingStart);
      }
      if (_newFridgeOut?.getTime() !== fridgeOutTime?.getTime()) setFridgeOutTime(_newFridgeOut);
      onFridgeOutTimeChange?.(_newFridgeOut);
      // Publish nullable scalar fields on every exit, including short windows.
      // Otherwise a prior successful plan leaks its feed into the next result.
      onFeedTimeChange?.(_windowTooShort?null:_starterFeedTime);
      onFeed2TimeChange?.(_windowTooShort?null:_starterFeed2Time);
    }

    if (!peakTime && starterLocation !== 'fridge') {
      buildAndSetResult();
      return;
    }

    // Local sfDef — avoids stale render-time closure
    const localSfDef = STYLE_FERM_DEFAULTS[styleKey ?? ''] ?? FERM_FALLBACK;
    const _localPrefColdH = localSfDef.preferredColdH ?? localSfDef.coldH;
    // localSweetFrom = full quality plateau edge (preferredCold + rtH) — unbiased.
    // Tang effect comes from directional retardBonus (not band edge shift).
    // Round 53: the same-day room plan's window when this solve searches it (sameDayAt); else the style's.
    const _sameDayW = sameDayAt(manualMixOverride ? +manualMixOverride : null, et.getTime());
    const localSweetFrom  = _sameDayW ? _sameDayW.max : _localPrefColdH + localSfDef.rtH + starterBulkDeltaH;
    const localSweetTo    = _sameDayW ? _sameDayW.min : Math.max(1, (localSfDef.minTotalFermH ?? 4) + starterBulkDeltaH);
    _sourdoughSweetFrom = localSweetFrom;
    _sourdoughSweetTo   = localSweetTo;

    // Window too short check — same concept as poolish windowTooShort
    const bakeMs    = et.getTime();
    const nowMs0    = Date.now();
    const windowHBF = (bakeMs - nowMs0) / 3600000;
    // Round 120: the rise overnight is judged on its own steps (overnightRise); its extra hours are inside the usual total.
    const minFermH  = (_sameDayW ? localSweetTo : Math.max(1, (localSfDef.minTotalFermH ?? 4) + (overnightRiseOn() ? 0 : starterBulkDeltaH))) + 1.0;

    // Compute starter peak params early — needed for suggestion if window too short
    const peakH   = getPrefPeakH_RT('sourdough', kitchenTemp, styleKey ?? 'neapolitan');
    const ryeF    = starterHasRye ? 0.8 : 1.0;
    const matF    = starterMature ? 1.0 : 1.2;
    const ratioMultiplier = 1 + 0.5 * Math.log(nextFeedRatio);
    const adjPeakH = peakH * ryeF * matF * ratioMultiplier;
    _adjPeakH = adjPeakH;
    // Peak hours from the LAST feed's ratio. A fridge starter used straight from
    // removal has NO future feed, so its rise is governed by lastFeedRatio, not
    // the recommended nextFeedRatio. The cold last_fed bell already uses this
    // (adjPeakH_last_eff in the event builder); the fridge-scan scoring and the
    // card fridge peak anchor to it too so card ≡ graph ≡ pill and the ratio
    // search can't shift a feed-less plan's peak.
    const adjPeakH_last = peakH * ryeF * matF * (1 + 0.5 * Math.log(lastFeedRatio)) * lastRiseFactor();
    _adjPeakH_last = adjPeakH_last;

    // For severely depleted starters (week+ or fridge revival territory),
    // baker needs 1-2 full peak cycles to revive before normal dough cycle.
    // Minimum revival overhead: 1 cycle ~ adjPeakH; deep revival ~ 2 cycles.
    const _revivalOverheadH = (() => {
      // ~1.25 peak-cycles overhead per revival cycle (feed + rise time).
      // Feasibility must use the BALANCED cycle count: taste is a scheduling
      // preference, never a gate. Milder's +1 revival cycle inflated this hard
      // floor by ~adjPeakH*1.25 (+10h at 22°C) and flipped a comfortably
      // feasible 24h bake into "window too tight" (live repro 22 Jul). Mild
      // still gets its extra refresh via MIN_INTERMEDIATES when the window
      // actually fits it.
      const cycles = revivalCycles(lastFedAge, starterMature, 'balanced');
      // Round 53: the same-day plan's floor counts each revival rise once (its feeds are the plan's own, scored on their peaks).
      // Round 134 (oneFeedRef): one feed with its slowest rise after a rest (restStretchFactor's 1.5), the plan that pass looks for.
      return oneFeedRef.current && cycles > 0 ? adjPeakH * Math.min(1.5, 1.25 * cycles) : adjPeakH * (_sameDayW ? 1 : 1.25) * cycles;
    })();
    // Starter-peak lead: if the last feed is already PAST its peak, the starter
    // must be refreshed and brought back to peak before it can leaven the dough,
    // so the viable window must fit ~one more peak cycle on top of the dough
    // ferment. Without this, a cold/slow kitchen (adjPeakH large) produced a
    // green "ready at mix" plan whose starter peak actually landed hours AFTER
    // mix — the plan should instead honestly report "not enough time." Only the
    // past-peak case adds lead (a still-rising starter is usable as-is); take
    // the max with revival overhead so the two don't double-count.
    const _starterLeadH = (planningMode === 'last_fed' && lastFedTime
      && (Date.now() - lastFedTime.getTime()) / 3600000 > adjPeakH)
      ? adjPeakH : 0;
    const effectiveMinFermH = minFermH + Math.max(_revivalOverheadH, _starterLeadH);

    if (windowHBF < effectiveMinFermH) {
      _windowTooShort = true;
      // A short window has no validated starter/mix candidate. Keep the
      // status honest so the visible blocker and later-bake suggestion are
      // not paired with a reassuring green pill.
      _starterPillState = 'yellow';
      setWindowTooShort(true);
      setRefeedSuggestion(null);
      _feed2Time = null;

      // Earliest viable bake suggestion — bread only (not pizza)
      if (bakeType === 'bread') {
        const sweetCenterH = (localSweetFrom + localSweetTo) / 2;
        const minNeededH   = adjPeakH + sweetCenterH + 1 + _revivalOverheadH;
        const suggested    = new Date(Date.now() + minNeededH * 3600000);
        suggested.setMinutes(0, 0, 0);
        suggested.setHours(suggested.getHours() + 1);
        const sh = suggested.getHours();
        if (sh < 7) {
          suggested.setHours(7, 0, 0, 0);
          if (suggested <= new Date()) suggested.setDate(suggested.getDate() + 1);
        } else if (sh > 22) {
          suggested.setDate(suggested.getDate() + 1);
          suggested.setHours(7, 0, 0, 0);
        }
        _suggestedBakeTime = suggested;
      }
      buildAndSetResult();
      return;
    }
    _windowTooShort = false;
    _suggestedBakeTime = null;

    const troughH  = getStarterTroughH(kitchenTemp, starterMature, styleKey ?? 'neapolitan') * ryeF * ratioMultiplier;
    // Refresh stretch factor: a refresh feed from a past-peak starter takes
    // longer to peak because yeast population starts lower. More depletion =
    // longer stretch. Multiplier on adjPeakH (already temperature-sensitive).
    _refreshStretchFactor = planningMode !== 'last_fed' || !lastFedTime ? 1.0
      : restStretchFactor((Date.now() - lastFedTime.getTime()) / 3600000, adjPeakH, troughH);
    const _adjPeakH_refresh = adjPeakH * _refreshStretchFactor;
    // Canonical reference peak for pre-mix/future feeds — the SAME reference the
    // bell's `_preMixStretchFactor` uses (bare adjPeakH). Every candidate family
    // that renders a pre_mix bell scores its peak via computeStarterPeakMs()
    // against THIS reference, so scoring peak ≡ bell peak by construction.
    const _refPeakForPreMix: number | null = _starterRefeedTime
      ? _starterRefeedTime.getTime() + adjPeakH * 3600000
      : (lastFedTime ? lastFedTime.getTime() + adjPeakH * 3600000 : null);
    const warmupH  = getStarterFridgeWarmupH(kitchenTemp);
    // Peak hold window scales with peak time — faster biology = narrower window.
    // RT: adjPeakH × 0.15, clamped 1.0–3.0h. Fridge: always 2.0h (cold = stable).
    // The starter's own band: the dough's flour does not widen or narrow it (21 Nov 2026;
    // no source ties a starter's readiness to the dough's flour), so green ≡ the strip's band.
    const rtTOL   = Math.max(1.0, Math.min(3.0, adjPeakH * 0.15));
    const TOL     = starterLocation === 'fridge' ? 2.0 : rtTOL;

    const sweetFromHBF = localSweetFrom;
    const sweetToHBF   = localSweetTo;
    const minTotalRT   = (kitchenTemp >= 28 ? 0.5 : 1.5) + 1.0 + (preheatMin / 60);

    // ── Scoring helpers ──────────────────────────────

    function starterScore(mixHBF: number, peakHBF: number): 0 | 1 | 2 {
      // HBF: larger = earlier. mixHBF > peakHBF means mix BEFORE peak (starter
      // still rising — safer; allow slightly more tolerance on this side).
      const beforePeak = mixHBF > peakHBF;
      const gap = Math.abs(mixHBF - peakHBF);
      const tol2 = beforePeak ? TOL + 0.5 : TOL;
      if (gap <= tol2)       return 2;
      if (gap <= tol2 + 1.5) return 1;
      return 0;
    }

    // Rise-completion guard: a candidate that mixes long before its own feed's
    // rise has completed is biologically nonsense — the freshly-fed starter has
    // barely begun rising and the pre-feed culture is spent (the 31°C live bug:
    // "REFRESH FEED Now · 10:30pm → START DOUGH 10:45pm"). starterScore's gap
    // tolerance is absolute hours, so at tropical temps (short rises) it lets
    // "just fed" read as "nearly at peak". Only guards the rising side; the
    // declining side is already handled by the gap tolerance. Requires ≥60% of
    // the feed→peak rise to be complete at mix.
    function riseCompleteEnough(mixHBF: number, peakHBF: number, feedAnchorMs: number | null): boolean {
      if (feedAnchorMs == null) return true;
      const mixMs2  = bakeMs - mixHBF  * 3600000;
      const peakMs2 = bakeMs - peakHBF * 3600000;
      if (mixMs2 >= peakMs2) return true;         // at/after peak — not this guard's job
      if (peakMs2 <= feedAnchorMs) return true;   // no rise modelled for this anchor
      return (mixMs2 - feedAnchorMs) / (peakMs2 - feedAnchorMs) >= 0.6;
    }

    function doughScore(mixHBF: number): 0 | 1 | 2 {
      if (mixHBF >= sweetToHBF && mixHBF <= sweetFromHBF) return 2;
      if (mixHBF >= sweetToHBF - 2 && mixHBF <= sweetFromHBF + 2) return 1;
      return 0;
    }

    function retardBonus(mixHBF: number): number {
      const hasColdRetardLocal = (sweetFromHBF - sweetToHBF) / 2 > minTotalRT;
      if (!hasColdRetardLocal) return 0;
      // Base reward: longer cold retard (mix further from bake) = more flavour.
      const longCold = Math.min(8, Math.round(
        Math.min(mixHBF - minTotalRT, sweetFromHBF - minTotalRT) /
        Math.max(1, sweetFromHBF - minTotalRT) * 8
      ));
      // Tang direction: tangy favours longer cold (toward sweetFrom),
      // mild favours shorter cold (toward sweetTo). Balanced = neutral (unchanged).
      if (tang === 'tangy') return longCold;      // reward long cold
      if (tang === 'mild')  return 8 - longCold;  // reward short cold
      return longCold;                             // balanced: byte-identical to pre-2b
    }

    function reasonableHour(mixHBF: number): number {
      // Sourdough styles use cold retard — mix at any hour is fine (just go to fridge).
      // Suppress hour-of-day penalty for sourdough to avoid biasing against
      // biologically-optimal but late/early mix times.
      if (isSourdough) return 1;
      const h = new Date(bakeMs - mixHBF * 3600000).getHours();
      return (h >= 7 && h <= 22) ? 1 : 0;
    }

    function feedComfort(feedMs: number): number {
      const h = new Date(feedMs).getHours();
      if (h >= 7  && h <= 9)  return 8;
      if (h >= 19 && h <= 21) return 6;
      if (h >= 6  && h <= 10) return 3;
      if (h >= 18 && h <= 22) return 2;
      if (h >= 11 && h <= 17) return 1;
      if (h >= 23 || h <= 1)  return -4;
      return -8;  // 2am-5am
    }

    // Sourdough's live blocker source is localBlocks (the blocks prop lags by
    // a render because the parent updates async). Non-sourdough uses blocks.
    // blocksOverride (passed by applyAndUpdate) always wins when present.
    // NOTE: effectiveBlocks is declared at the TOP of the solver (TDZ fix).
    function inBlocker(mixHBF: number): boolean {
      return isTimeBlocked(bakeMs - mixHBF * 3600000, effectiveBlocks);
    }
    // Starter steps (feeds, fridge moves) are judged without another bake's hands-on time (round 28, B1).
    const starterBlocks = starterBusyBlocks(effectiveBlocks);
    // Round 62: the dough-weight caches are keyed by the busy times' content (a blocks array can be the same object with
    // other times, which left a weight from another bake: path-independence harness), and the clock.
    const blocksKey = effectiveBlocks.map(b => `${+b.from}-${+b.to}-${b.label ?? ''}-${(b.coveredActions ?? []).map(c => c.id + c.at).join('+')}-${b.fridgeRemoval ? b.fridgeRemoval.at : ''}`).join(';');
    function inBlockerMs(timeMs: number): boolean {
      return isTimeBlocked(timeMs, starterBlocks);
    }
    // Rule E1 (round 21): the starter into or out of the fridge is a quick step, free on a busy time's edges.
    function inBlockerQuickMs(timeMs: number): boolean {
      return isTimeBlocked(timeMs, starterBlocks, true);
    }
    // Round 61e (item 2): a starter time derived from a peak goes on the quarter hour, the time shown and judged. The
    // nearest quarter, unless it lands in a busy time or in the night (22:00–07:00 not declared free) and the other
    // quarter beside the peak does not: rounding never adds a step there (the 31 °C fridge-in at 21:56 kept off 22:00).
    function quarterStarterStepMs(ms: number): number {
      const lo = floorQuarterMs(ms), hi = ceilQuarterMs(ms);
      if (lo === hi) return lo;
      const near = ms - lo <= hi - ms ? lo : hi, other = near === lo ? hi : lo;
      const bad = (t: number) => inBlockerQuickMs(t) || newNightHandsOn([{ id: 'starter-cold', at: new Date(t) }], effectiveBlocks).length > 0;
      return bad(near) && !bad(other) ? other : near;
    }
    // The mix at a pre-mix peak (Path B) likewise: a quarter beside the peak inside the dough's window (the nearest when
    // both are), and of two in the window the one whose dough has fewer steps in busy times or in the night (Start Dough
    // 7:42 → 7:30 put the autolyse at 6:55; 6:48 → 7:00 passed the latest start by 15 minutes).
    const quarterMixCache = new Map<number, number>();
    function quarterMixNearPeakMs(peakMs: number): number {
      const lo = floorQuarterMs(peakMs), hi = ceilQuarterMs(peakMs);
      if (lo === hi) return lo;
      const cached = quarterMixCache.get(peakMs);
      if (cached != null) return cached;
      const near = peakMs - lo <= hi - peakMs ? lo : hi, other = near === lo ? hi : lo;
      const inWindow = (mix: number) => { const h = (bakeMs - mix) / 3600000; return h >= sweetToHBF - 1e-9 && h <= sweetFromHBF + 1e-9; };
      const chosen = !inWindow(near) && inWindow(other) ? other
        : !inWindow(near) || !inWindow(other) ? near
        : quarterMixWeight(other) < quarterMixWeight(near) ? other : near;
      quarterMixCache.set(peakMs, chosen);
      return chosen;
    }
    function doughNightSteps(mix: number): number {
      if (mix >= bakeMs) return Infinity;
      const key = ['n', mix, bakeMs, blocksKey, Math.floor(Date.now() / 60000), kitchenTemp, preheatMin, mixerType, styleKey, numItems ?? 4, mixingBatches, solverBulkFactor(), planLadder].join('|');
      const hit = quarterMixWeightsRef.current.get(key);
      if (hit != null) return hit;
      let n = Infinity;
      try {
        const acts = withUsualShaping(() => buildSchedule(new Date(mix), new Date(bakeMs), effectiveBlocks, kitchenTemp, preheatMin, mixerType, styleKey, numItems ?? 4,
          mixingBatches, true, solverBulkFactor(), undefined, planLadder)).availabilityActions ?? [];
        n = newNightHandsOn(acts.filter(a => +a.at >= Date.now()), effectiveBlocks).length;
      } catch { /* no plan at this mix */ }
      if (quarterMixWeightsRef.current.size > 4000) quarterMixWeightsRef.current.clear();
      quarterMixWeightsRef.current.set(key, n);
      return n;
    }
    function quarterMixWeight(mix: number): number {
      if (mix >= bakeMs) return Infinity;
      const key = [mix, bakeMs, blocksKey, kitchenTemp, preheatMin, mixerType, styleKey, numItems ?? 4, mixingBatches, solverBulkFactor(), planLadder].join('|');
      const hit = quarterMixWeightsRef.current.get(key);
      if (hit != null) return hit;
      let weight = Infinity;
      try {
        const acts = withUsualShaping(() => buildSchedule(new Date(mix), new Date(bakeMs), effectiveBlocks, kitchenTemp, preheatMin, mixerType, styleKey, numItems ?? 4,
          mixingBatches, true, solverBulkFactor(), undefined, planLadder)).availabilityActions ?? [];
        weight = newNightHandsOn(acts, effectiveBlocks).length + findAvailabilityConflicts(acts, effectiveBlocks).length;
      } catch { /* no plan at this mix */ }
      if (quarterMixWeightsRef.current.size > 4000) quarterMixWeightsRef.current.clear();
      quarterMixWeightsRef.current.set(key, weight);
      return weight;
    }
    // POLICY (Jul 2026): blockers bind the present too. Planning from inside
    // a blocked window (e.g. lunch break at the office) does not mean the
    // baker can act right now, so a refresh pinned to "now" during a blocker
    // is NOT executable — Option C (delayed refresh) and post-blocker
    // families take over instead. Only firmly PAST times are exempt (last
    // fed, completed feeds): history can't be validated against blockers.
    // The 1h cutoff mirrors the refresh event's isPast convention
    // (nowMs − 60min).
    const HISTORY_CUTOFF_MS = 60 * 60000;
    function isBlockedActionMs(timeMs: number, quick = false): boolean {
      if (timeMs < Date.now() - HISTORY_CUTOFF_MS) return false; // history — exempt
      return quick ? inBlockerQuickMs(timeMs) : inBlockerMs(timeMs);
    }
    // candidateValid READS the candidate's stored action-time list and rejects
    // any candidate whose actions touch a blocker. The list was populated by
    // pushCand → computeActionTimes at gen time using the SAME outer state the
    // event builder will read at render — so render == validation by
    // construction, no scored-vs-rendered divergence.
    function candidateActionTimes(cand: Candidate): number[] {
      return cand.actionTimesMs ?? [];
    }
    function candidateValid(cand: Candidate): boolean {
      if (planningMode==='know_peak' && knownPeakTime &&
          !knownPeakMixUsable(new Date(bakeMs-cand.mixHBF*3600000),knownPeakTime,adjPeakH_derived)) return false;
      // The starter's fridge moves are quick (rule E1); every other action time is a feed or the mix. A time that is
      // both (a feed at the fridge exit) is judged as the feed.
      const times = candidateActionTimes(cand), quick = candidateQuickTimes(cand);
      const count = (list: number[], ms: number) => list.filter(other => other === ms).length;
      for (const ms of times) {
        // isBlockedActionMs (not inBlockerMs): firmly-past times are history
        // and exempt; present and future actions must clear blockers.
        if (ms != null && isBlockedActionMs(ms, count(quick, ms) >= count(times, ms))) return false;
      }
      // The candidate's own times (its mix at the peak among them) read as before; the mix shown is judged below.
      const mixMs=bakeMs-cand.mixHBF*3600000, shownMs=bakeMs-shownMixHBF(cand)*3600000;
      if (candidateActionTimes(cand).some(ms=>!Number.isFinite(ms)||ms>mixMs)) return false;
      if (cand.feed2Ms!=null && cand.feed2Ms>=Math.min(mixMs,shownMs)) return false;
      if (inBlocker(shownMixHBF(cand))) return false;
      // Round 62 (night rule): a capped search (replan) takes no candidate with more undeclared night steps than main's plan.
      if (_deferred && nightCapRef.current != null && candidateNightSteps(cand) > nightCapRef.current) return false;
      return true;
    }
    function candidateNightSteps(cand: Candidate): number {
      const nowN = Date.now(), quick = candidateQuickTimes(cand);
      const starter = candidateActionTimes(cand).filter(ms => Number.isFinite(ms) && ms >= nowN)
        .map(ms => ({ id: quick.includes(ms) ? 'starter-cold' : 'starter-feed', at: new Date(ms) }));
      return newNightHandsOn(starter, effectiveBlocks).length + doughNightSteps(bakeMs - shownMixHBF(cand) * 3600000);
    }
    // Round 61e (item 2): a fridge-hold plan's mix is its pre-mix peak, off the quarter grid ("Start Dough 7:14am"): the
    // plan shows, and is judged at, a quarter beside it (quarterMixNearPeakMs). The candidates are generated, filtered
    // and scored at the peak as before, so the search picks the plans it picked; only the winner's time moves (≤ 15 min).
    // A pinned mix is on the grid already.
    // Round 62 (b): every other family likewise (peak 1 and the trough feeds scan the mix from a window edge that is not
    // on the grid, a future feed's mix is its peak: "Start Dough 6:02am", about one plan in ten). The starter's pill is
    // kept and no busy time is entered: a candidate moves only to a quarter beside its mix that is clear of the busy
    // times and where it scores as it was scored (a green one stays inside its ready band, the room-temperature band
    // where that applies: roomBand); with no such quarter it stays where it was scored. The nearest quarter is the one
    // judged (candidateValid: a cheap test, run on every candidate); the winner takes the other when both qualify and
    // its dough has fewer steps in busy times or in the night (winnerMixHBF, the 61e measure, two dough builds per
    // solve). The peak (bell, card, scoring) is unchanged.
    function mixQuarters(cand: Candidate): number[] {
      // Owner decision 2 (15 Dec): a counter starter in a hot kitchen keeps main's plan exactly, its mix included.
      if (starterLocation === 'rt' && kitchenTemp >= 28) return [];
      const mixMs = bakeMs - cand.mixHBF * 3600000;
      const lo = floorQuarterMs(mixMs), hi = ceilQuarterMs(mixMs);
      if (lo === hi) return [];
      const near = mixMs - lo <= hi - mixMs ? lo : hi, other = near === lo ? hi : lo;
      const now = Date.now();
      return [near, other].filter(q => {
        const hbf = (bakeMs - q) / 3600000;
        if (q <= now || q >= bakeMs || (cand.feed2Ms != null && cand.feed2Ms >= q) || (cand.fridgeOutMs != null && cand.fridgeOutMs >= q)) return false;
        if (inBlocker(hbf) || starterScore(hbf, cand.peakHBF) < cand.sscore) return false;
        return roomBand({ ...cand, mixHBF: hbf }, adjPeakH).sscore >= cand.sscore;
      });
    }
    function shownMixHBF(cand: Candidate): number {
      if (targetMixTime) return cand.mixHBF;
      if (cand.isFridgeHoldPath) return (bakeMs - quarterMixNearPeakMs(bakeMs - cand.mixHBF * 3600000)) / 3600000;
      const quarters = mixQuarters(cand);
      return quarters.length ? (bakeMs - quarters[0]) / 3600000 : cand.mixHBF;
    }
    function winnerMixHBF(cand: Candidate): number {
      if (targetMixTime || cand.isFridgeHoldPath) return shownMixHBF(cand);
      const quarters = mixQuarters(cand);
      if (!quarters.length) return cand.mixHBF;
      const q = quarters.length === 2 && quarterMixWeight(quarters[1]) < quarterMixWeight(quarters[0]) ? quarters[1] : quarters[0];
      return (bakeMs - q) / 3600000;
    }

    function combinedScore(mixHBF: number, peakHBF: number, feedMs: number, usesMixForComfort = false): number {
      const ss = starterScore(mixHBF, peakHBF);
      const ds = doughScore(mixHBF);
      const retardW = ss >= 2 ? 8 : 3;
      // For Peak 2: score the mix hour (controllable) not the trough/refeed time (fixed biology)
      const comfortMs = usesMixForComfort ? (bakeMs - mixHBF * 3600000) : feedMs;
      // feedComfort x3: feed hour matters when biology is otherwise equal.
      // Without weighting, retardBonus (up to 64 points) buries feedComfort
      // (up to 8 points), forcing midnight feeds when humane alternatives exist.
      // Tang nudge: extra retardBonus weight when baker picked mild/tangy.
      // Capped so a full starter-score tier (100 pts) always dominates —
      // tang only breaks ties between candidates the starter is equally happy with.
      const tangW = tang === 'balanced' ? 0 : 12;
      // Mix-hour comfort ×2: the baker must be PRESENT to mix, so the mix hour
      // matters on every path — including Peak 1, where the old reasonableHour
      // constant (always 1 for sourdough) let a 3am Start Dough cost nothing.
      // Weight 2 (max ±16) breaks ties between biologically-equal candidates
      // without ever overriding a starter/dough score tier (100 pts each).
      const mixComfort = feedComfort(bakeMs - mixHBF * 3600000);
      // Declining-gap shaping: starterScore's TOL band is flat, so within the
      // same ss tier a mix 1.5h past peak scored identically to a mix AT peak
      // — comfort points then picked the past-peak plan (30°C live bug: the
      // refresh-now family beat the backward-timed refresh whose peak lands
      // exactly at mix). Penalise the declining side proportionally to the
      // FRACTION of a peak cycle elapsed past peak: ~13 pts at 1.3h past peak
      // in a 3h-cycle tropical kitchen, ~3 pts at 2h past peak in a 22h-cycle
      // cold kitchen — never enough to jump a 100-pt scoring tier, so it only
      // breaks ties between biologically-unequal but same-tier candidates.
      const pastPeakH = peakHBF - mixHBF; // HBF: >0 → mix after peak
      const decliningPenalty = pastPeakH > 0
        ? Math.min(30, (pastPeakH / Math.max(1, adjPeakH)) * 30)
        : 0;
      return (ss + ds) * 100
        + retardBonus(mixHBF) * (retardW + tangW)
        + mixComfort * 2
        + feedComfort(comfortMs) * 3
        - decliningPenalty;
    }

    // ── Candidate generation ──────────────────────────

    const STEP     = 0.25;
    const scanFrom = sweetFromHBF + 2;
    const scanTo   = Math.max(sweetToHBF - 2, minTotalRT + 0.5);

    interface Candidate {
      mixHBF:          number;
      peakHBF:         number;
      feedMs:          number;
      usingPeak2:      boolean;
      feed2Ms:         number | null;
      score:           number;
      sscore:          0 | 1 | 2;
      isFridgePath?:   boolean;
      isFutureFeedPath?: boolean;
      isFridgeHoldPath?: boolean;
      // Path B specific fields
      fridgeHoldRefreshMs?: number;
      fridgeHoldInMs?:      number;
      fridgeHoldOutMs?:     number;
      /** A refresh planned after a busy time (round 29 B1): its rest stretch, from the last feed to it. */
      fridgeHoldRefreshStretch?: number;
      // Fridge scan: honest removal time (mix = fridgeOut + rtToPeakH, not mix − warmupH)
      fridgeOutMs?:         number;
      // Bridging refreshes ADDITIONAL to the primary @now refresh, used to
      // close the 6–24h dead zone between a single refresh peak and pre-mix.
      // Order: earliest first. The last entry is the "final" refresh whose
      // peak the pre-mix is timed against. nBridge=0 → undefined.
      bridgeRefreshMs?: number[];
      // The pre-mix feed is the first feed after the rest (withFirstFeedRest, round 6 B3).
      restedFirst?: boolean;
      // SINGLE SOURCE OF TRUTH for blocker validation. Populated at gen time
      // (by computeActionTimes below) using the same outer-scope values the
      // event builder will use to render. candidateActionTimes(cand) reads
      // this field verbatim — no recomputation, so the validator and the
      // renderer can never diverge. Required-by-convention: every push site
      // sets it via the pushCand helper.
      actionTimesMs?: number[];
      // Canonical fridge_in / fridge_out for NON-Path-B fridge plans (set at
      // gen time by pushCand → computeNonPathBFridgeTimes using the SAME
      // formulas the event builder's Block 2 used to recompute at render).
      // computeActionTimes pushes these into actionTimesMs so candidateValid
      // checks them; the event builder reads the winning candidate's values
      // (mirrored into _renderFridgeInMs / _renderFridgeOutMs) and renders
      // fridge_in / fridge_out at exactly those timestamps. Render ==
      // validation by construction for non-Path-B too, not just Path B.
      // Null when the plan does not involve a fridge transition.
      renderFridgeInMs?:  number;
      renderFridgeOutMs?: number;
      /** Intermediate refreshes this candidate was scored on (and whose peaks set renderFridgeInMs). */
      renderIntermediatesMs?: number[];
      /** The take-out of a fridge starter before its first planned feed (round 29 H3: withStarterTakeOut, as shown). */
      takeOutMs?: number;
    }

    // CANONICAL fridge-hold action-time source. For a Path B (fridge-hold)
    // candidate, returns the four baker-action timestamps EXCLUSIVELY from the
    // candidate's stored fields — never recomputed from latestRefreshPeak,
    // _newFridgeOut, or any other derived value. This is the single source the
    // validator (computeActionTimes), the event builder (Block 1), the result
    // mirrors (fridgeHoldInTime / fridgeHoldOutTime), and any ratio-search
    // sub-evaluator MUST read from when reasoning about a fridge-hold plan, so
    // every consumer agrees byte-for-byte on what time each action lands at.
    // Returns null for non-Path-B candidates (those use the non-fridge-hold
    // paths in computeActionTimes below).
    // The fridge in/out times among a candidate's action times (computeActionTimes), quick steps under rule E1.
    function candidateQuickTimes(c: Pick<Candidate, 'isFridgeHoldPath' | 'fridgeHoldRefreshMs' | 'fridgeHoldInMs' | 'fridgeHoldOutMs' | 'feed2Ms' | 'renderFridgeInMs' | 'renderFridgeOutMs' | 'takeOutMs'>): number[] {
      const fh = fridgeHoldActionTimes(c);
      const takeOut = c.takeOutMs != null ? [c.takeOutMs] : [];
      if (fh) return [fh.fridgeInMs, fh.fridgeOutMs, ...takeOut];
      return [c.fridgeHoldInMs, c.fridgeHoldOutMs, c.renderFridgeInMs, c.renderFridgeOutMs, ...takeOut].filter((ms): ms is number => ms != null);
    }
    function fridgeHoldActionTimes(
      c: Pick<Candidate, 'isFridgeHoldPath' | 'fridgeHoldRefreshMs' | 'fridgeHoldInMs' | 'fridgeHoldOutMs' | 'feed2Ms'>,
    ): { refreshMs: number; fridgeInMs: number; fridgeOutMs: number; preMixMs: number } | null {
      if (!c.isFridgeHoldPath) return null;
      if (c.fridgeHoldRefreshMs == null || c.fridgeHoldInMs == null
          || c.fridgeHoldOutMs == null || c.feed2Ms == null) return null;
      return {
        refreshMs:   c.fridgeHoldRefreshMs,
        fridgeInMs:  c.fridgeHoldInMs,
        fridgeOutMs: c.fridgeHoldOutMs,
        preMixMs:    c.feed2Ms,
      };
    }

    // Round 62: with the depletion judged at the first planned feed, a levain build that would follow a rest longer
    // than the starter's trough (it would be depleted at that feed) is never the only feed: at least one refresh comes
    // before it (King Arthur: one or two feedings before baking after a missed feeding, several after more; The
    // Perfect Loaf: at least two regular feedings before the levain). A candidate whose chain found no free time for
    // one is not a plan.
    function deferredNeedsRefresh(c: Pick<Candidate, 'feed2Ms' | 'isFridgeHoldPath' | 'bridgeRefreshMs' | 'renderIntermediatesMs'>, troughFor: number): boolean {
      if (!_deferred || !lastFedTime || c.feed2Ms == null || c.isFridgeHoldPath || c.bridgeRefreshMs?.length) return false;
      if (c.renderIntermediatesMs?.length) return false;
      return (c.feed2Ms - lastFedTime.getTime()) / 3600000 > troughFor;
    }

    // Round 62 (night rule, D4): a feed the deferred chain plans is never placed in the night the baker did not declare
    // free (22:00–07:00, newNightHandsOn: their own night busy time, and free time outside it, are theirs). The
    // refreshes never (planFeedChainBack's free test); the levain build only when no plan with a daytime build has the
    // starter ready at the mix (the future-feed scan's second pass).
    function deferredNightFeed(ms: number): boolean {
      return newNightHandsOn([{ id: 'starter-feed', at: new Date(ms) }], effectiveBlocks).length > 0;
    }

    // The rest-stretch rules below apply to every starter planned from its last feed, kept in the fridge
    // (round 6 B3) or on the counter (round 7 B3). From a rest, the intermediate feeds are placed back
    // from the pre-mix feed (planIntermediateFeeds `fromRest`), so a multi-day plan's pre-mix follows a
    // regular feeding and only the first feed after the rest rises with the stretch.
    function restRules(): boolean { return planningMode === 'last_fed'; }

    // The first feed the baker does after the last recorded one rises with the rest stretch,
    // whichever family the plan comes from (round 6 B3, Priya: a 5-day fridge starter's first feed
    // peaked 9.2 h after it in Customize and 13.8 h on Bake again). A plan that shows its refresh
    // carries the stretch on that refresh; one that does not (the trough family: the refresh is
    // not drawn) carries it on its first intermediate feed: bell, fridge-in and placement alike.
    function firstIntermediateStretch(c: Pick<Candidate, 'usingPeak2' | 'isFridgeHoldPath' | 'bridgeRefreshMs'>): number {
      if (!restRules() || c.isFridgeHoldPath || (c.bridgeRefreshMs && c.bridgeRefreshMs.length)) return 1;
      return _starterRefeedTime && !c.usingPeak2 ? 1 : _refreshStretchFactor;
    }

    // A fridge-kept starter's refresh, taken out and fed, rises at room temperature: green is the room
    // temperature band (mixNearPeak) there too, not the 2 h kept for a starter used from the fridge
    // (round 6 B3: with the rest stretch on every first feed, a refresh plan scored green 2.5 h before
    // its peak in peak-consistency's 24 °C days23 case).
    function roomBand<C extends Omit<Candidate, 'actionTimesMs'>>(c: C, adjFor: number): C {
      if (starterLocation !== 'fridge' || c.sscore !== 2 || c.isFridgePath || c.isFridgeHoldPath) return c;
      if (!(c.restedFirst || (c.feed2Ms == null && _starterRefeedTime))) return c;
      return mixNearPeak(bakeMs - c.mixHBF * 3600000, bakeMs - c.peakHBF * 3600000, adjFor) ? c : { ...c, sscore: 1 };
    }

    // The peak of a single feed timed back from the mix (Option C), taken as the first feed after the rest.
    // The rest is measured from the feed before it, as withFirstFeedRest does: the last intermediate the
    // plan would place before this feed (mixHBF given), else the last recorded feed.
    function firstFeedPeakMs(feedMs: number, refPeakMs: number | null, adjFor: number, troughFor: number, mixHBF?: number, ratioMultFor?: number): number {
      if (!restRules() || !lastFedTime) return computeStarterPeakMs(feedMs, refPeakMs, adjFor);
      const ints = mixHBF != null && ratioMultFor != null
        ? computeIntermediatesForCandidate({ mixHBF, peakHBF: mixHBF, feedMs, usingPeak2: true, feed2Ms: feedMs, score: 0, sscore: 0 } as Candidate, adjFor, ratioMultFor) : [];
      const prevMs = ints.length ? Math.max(...ints) : lastFedTime.getTime();
      const rest = feedMs > prevMs ? restStretchFactor((feedMs - prevMs) / 3600000, adjFor, troughFor) : 1;
      return computeStarterPeakMs(feedMs, refPeakMs, adjFor, rest);
    }

    // A future pre-mix feed's peak after its rest since the feed before it (the intermediates the plan
    // places before it, else the last recorded feed), as withFirstFeedRest scores it.
    function futureFeedPeakMs(feedMs: number, refPeakMs: number | null, adjFor: number, troughFor: number, ratioMultFor: number): number {
      if (!restRules() || !lastFedTime) return computeStarterPeakMs(feedMs, refPeakMs, adjFor);
      const ints = computeIntermediatesForCandidate({ mixHBF: 0, peakHBF: 0, feedMs, usingPeak2: false, isFutureFeedPath: true, feed2Ms: feedMs, score: 0, sscore: 0 } as Candidate, adjFor, ratioMultFor);
      const prevMs = ints.length ? Math.max(...ints) : lastFedTime.getTime();
      const rest = feedMs > prevMs ? restStretchFactor((feedMs - prevMs) / 3600000, adjFor, troughFor) : 1;
      return computeStarterPeakMs(feedMs, refPeakMs, adjFor, rest);
    }

    // A pre-mix feed with no planned feed before it (no refresh drawn, no intermediate) is the first
    // feed after the rest and rises with the rest stretch too, as a drawn refresh does (round 6 B3: the
    // trough families scored and drew it unstretched, so the same dormant starter's one feed peaked
    // hours earlier there than in the refresh families). The candidate's peak and scores follow.
    function withFirstFeedRest(c: Omit<Candidate, 'actionTimesMs'>, adjFor: number, troughFor: number, ratioMultFor: number,
      refPeakMs: number | null, scoreFn: (mixHBF: number, peakHBF: number) => 0 | 1 | 2,
      combFn: (mixHBF: number, peakHBF: number, feedMs: number, usesMixForComfort?: boolean) => number): Omit<Candidate, 'actionTimesMs'> | null {
      if (c.feed2Ms == null || !restRules() || !lastFedTime || c.isFridgeHoldPath || (c.bridgeRefreshMs && c.bridgeRefreshMs.length)) return c;
      if (_starterRefeedTime && !c.usingPeak2) return c;
      if (c.feed2Ms <= lastFedTime.getTime()) return c;
      // The rest is the time since the feed before it: the last intermediate when there is one (a single
      // refresh timed back from the mix assumed the last recorded feed, firstFeedPeakMs).
      const ints = computeIntermediatesForCandidate(c as Candidate, adjFor, ratioMultFor);
      const prevMs = ints.length ? Math.max(...ints) : lastFedTime.getTime();
      const rest = c.feed2Ms > prevMs ? restStretchFactor((c.feed2Ms - prevMs) / 3600000, adjFor, troughFor) : 1;
      const peakMs = computeStarterPeakMs(c.feed2Ms, refPeakMs, adjFor, rest);
      const peakHBF = (bakeMs - peakMs) / 3600000;
      if (Math.abs(peakHBF - c.peakHBF) < 1 / 60 && (c.sscore < 2 || mixNearPeak(bakeMs - c.mixHBF * 3600000, peakMs, adjFor))) return rest > 1 ? { ...c, restedFirst: true } : c;
      // This feed rises at room temperature (a fridge starter is taken out first): green is the room
      // temperature band (mixNearPeak), not the fridge's 2 h.
      const scored = scoreFn(c.mixHBF, peakHBF);
      const sscore: 0 | 1 | 2 = scored === 2 && !mixNearPeak(bakeMs - c.mixHBF * 3600000, peakMs, adjFor) ? 1 : scored;
      if (sscore === 0 || !riseCompleteEnough(c.mixHBF, peakHBF, c.feed2Ms)) return null;
      const comfort = !!(c.usingPeak2 || c.isFutureFeedPath);
      return { ...c, peakHBF, sscore, restedFirst: rest > 1, score: c.score - combFn(c.mixHBF, c.peakHBF, c.feedMs, comfort) + combFn(c.mixHBF, peakHBF, c.feedMs, comfort) };
    }

    // Canonical fridge_in / fridge_out source for NON-Path-B fridge plans.
    // Returns the times the event builder's Block 2 would have synthesized at
    // render — but computed ONCE at candidate gen time, stored on the
    // candidate, and read identically by validator and renderer. Mirrors the
    // formulas used in the previous render-time recompute: fridge_out =
    // c.fridgeOutMs (fridge scan) OR newMix − warmupH; fridge_in = the latest
    // refresh peak among the primary refresh, any bridge refreshes, AND
    // intermediate refreshes (the renderer's reduce-max considered all three).
    // Returns null when the plan does not involve a fridge transition.
    function computeNonPathBFridgeTimes(
      c: Pick<Candidate, 'mixHBF' | 'fridgeOutMs' | 'feed2Ms' | 'bridgeRefreshMs' | 'isFridgeHoldPath' | 'usingPeak2'>,
      adjPeakH_for:  number,
      ratioMult_for: number,
    ): { fridgeInMs: number; fridgeOutMs: number } | null {
      if (c.isFridgeHoldPath) return null;
      if (starterLocation !== 'fridge') return null;
      const candMixMs = bakeMs - c.mixHBF * 3600000;
      const refreshPeaks: number[] = [];
      if (_starterRefeedTime && !c.usingPeak2) {
        refreshPeaks.push(_starterRefeedTime.getTime() + adjPeakH_for * _refreshStretchFactor * 3600000);
      }
      if (c.bridgeRefreshMs) {
        for (const b of c.bridgeRefreshMs) refreshPeaks.push(b + adjPeakH_for * 3600000);
      } else {
        // Include intermediate refresh peaks too — the renderer's Block 2
        // reduces over BOTH refresh and intermediate_refresh events, so the
        // validator must consider them or false-green when an intermediate
        // peak lands later than the primary peak and lands in a blocker.
        const intermediates = computeIntermediatesForCandidate(c as Candidate, adjPeakH_for, ratioMult_for);
        const firstStretch = firstIntermediateStretch(c);
        intermediates.forEach((t, i) => refreshPeaks.push(t + adjPeakH_for * (i === 0 ? firstStretch : 1) * 3600000));
      }
      // Round 61e (item 2): into the fridge on a quarter hour beside the refresh peak, the time shown and judged; the
      // plan's own tests (the next warm action, the hold) read the peak, as before.
      const fridgeInPeakMs = refreshPeaks.length > 0
        ? Math.max(...refreshPeaks)
        : (lastFedTime?.getTime() ?? candMixMs);
      const fridgeInMs = refreshPeaks.length > 0 ? quarterStarterStepMs(fridgeInPeakMs) : fridgeInPeakMs;
      // The starter must be OUT (and warmed) before its next warm-side action.
      // With a future pre-mix feed that action is the FEED, not the mix —
      // anchoring removal on mix placed fridge_out AFTER the pre-mix feed on
      // the card (chronologically incoherent: feed at 8am, "remove" at 9:18am).
      const _nextWarmMs = (c.feed2Ms != null && c.feed2Ms > fridgeInPeakMs)
        ? Math.min(c.feed2Ms, candMixMs)
        : candMixMs;
      const fridgeOutMs = c.fridgeOutMs
        ?? (_nextWarmMs - getStarterFridgeWarmupH(kitchenTemp) * 3600000);
      // Degenerate-hold guard: a fridge park is only real if the starter sits
      // cold for a meaningful stretch. When the refresh peak lands close to
      // mix (peak≈mix), fridgeOut−fridgeIn collapses to minutes and the card
      // showed a nonsensical 15-min excursion with a double-peak (peak, cold
      // for 15 min, "peak" again). Below MIN_FRIDGE_HOLD_H the starter simply
      // peaks near mix and is used straight — no fridge transition.
      const MIN_FRIDGE_HOLD_H = 3;
      if (fridgeOutMs - fridgeInPeakMs < MIN_FRIDGE_HOLD_H * 3600000) return null;
      return { fridgeInMs, fridgeOutMs };
    }

    // Compute the full baker-action-time list for a candidate at gen time —
    // the values come from the SAME outer-scope state (_starterRefeedTime,
    // _refreshStretchFactor, starterLocation, kitchenTemp, …) that the event
    // builder will later read, so validation and render are guaranteed to see
    // identical timestamps. No recomputation happens at validation time.
    function computeActionTimes(
      c: Omit<Candidate, 'actionTimesMs'>,
      adjPeakH_for: number,
      ratioMult_for: number,
    ): number[] {
      const candMixMs = bakeMs - c.mixHBF * 3600000;
      const out: number[] = [candMixMs];
      // For a Path B (fridge-hold) candidate, draw EXCLUSIVELY from
      // fridgeHoldActionTimes — the canonical single source. The candidate's
      // feedMs is the pre-mix feed which already maps to preMixMs, so no extra
      // feed* push needed; bridge refreshes are not applicable to Path B.
      const fh = fridgeHoldActionTimes(c);
      if (fh) {
        out.push(fh.refreshMs, fh.fridgeInMs, fh.fridgeOutMs, fh.preMixMs);
        return out;
      }
      if (c.feedMs != null) out.push(c.feedMs);
      if (c.feed2Ms != null && c.feed2Ms !== c.feedMs) out.push(c.feed2Ms);
      // Path B refresh + fridge in/out — already stored on the candidate.
      if (c.fridgeHoldRefreshMs != null) out.push(c.fridgeHoldRefreshMs);
      if (c.fridgeHoldInMs != null)      out.push(c.fridgeHoldInMs);
      if (c.fridgeHoldOutMs != null)     out.push(c.fridgeHoldOutMs);
      // Bridge refreshes — already stored on the candidate.
      if (c.bridgeRefreshMs) out.push(...c.bridgeRefreshMs);
      // Non-Path-B paths emit a primary refresh at _starterRefeedTime (Path B
      // uses its own fridgeHoldRefreshMs which is already the same value).
      if (!c.isFridgeHoldPath && _starterRefeedTime && !c.usingPeak2) {
        out.push(_starterRefeedTime.getTime());
      }
      // Intermediate refreshes — only the post-hoc computation path; bridge
      // candidates already carry their refresh chain in bridgeRefreshMs.
      if (!c.isFridgeHoldPath && !c.bridgeRefreshMs) {
        const intermediates = computeIntermediatesForCandidate(c as Candidate, adjPeakH_for, ratioMult_for);
        for (const t of intermediates) out.push(t);
      }
      // Non-Path-B fridge starter fridge_in / fridge_out: READ from the
      // candidate's stored values — populated at gen time by pushCand via
      // computeNonPathBFridgeTimes, the SAME function that drives the event
      // builder's render. Render == validation by construction; the render-
      // time recompute that previously synthesized these from
      // latestRefreshPeak and newMix − warmupH (and silently diverged from
      // what the validator was checking) is gone.
      if (c.renderFridgeInMs  != null) out.push(c.renderFridgeInMs);
      if (c.renderFridgeOutMs != null) out.push(c.renderFridgeOutMs);
      return out;
    }

    // Round 29 (H3): a starter kept in the fridge is taken out before its first planned feed when the plan has no
    // removal of its own before it; the plan shows that take-out (withStarterTakeOut: the feed less the warm-up), so
    // it is one of the candidate's quick steps and must be clear of the busy times like the others. Fridge P11 / H3:
    // "Take starter out of the fridge Fri 5:30am · during a busy time" before a 7:00 feed, in a plan called valid.
    // A take-out floored to now (the feed within the warm-up) is not added, as the shown step is "now".
    function implicitTakeOutMs(c: Omit<Candidate, 'actionTimesMs'>, times: number[]): number | null {
      if (starterLocation !== 'fridge' || planningMode !== 'last_fed' || !lastFedTime) return null;
      const lf = lastFedTime.getTime();
      const mixMs = bakeMs - c.mixHBF * 3600000;
      const fh = fridgeHoldActionTimes(c);
      const ins = [fh?.fridgeInMs, c.renderFridgeInMs].filter((ms): ms is number => ms != null);
      const outs = [fh?.fridgeOutMs, c.renderFridgeOutMs, c.fridgeOutMs].filter((ms): ms is number => ms != null);
      const feed = times.filter(ms => ms !== mixMs && !ins.includes(ms) && !outs.includes(ms) && ms > lf).sort((a, b) => a - b)[0];
      if (feed == null) return null;
      const since = Math.max(lf, ...ins.filter(ms => ms < feed));
      if (outs.some(ms => ms >= since && ms <= feed)) return null;
      const at = feed - getStarterFridgeWarmupH(kitchenTemp) * 3600000;
      return at > Date.now() ? at : null;
    }

    // Planned FUTURE feeds for a candidate (history excluded, 1h grace like
    // isBlockedActionMs). Used for the universal feed-count cost: at equal
    // quality, fewer feeds win — for every family, not just Path B. 10 pts
    // per extra feed can never jump a 100-pt quality tier, so multi-feed
    // plans still win whenever a single feed genuinely can't reach green.
    function plannedFutureFeedCount(
      c: Omit<Candidate, 'actionTimesMs'>,
      adjPeakH_for: number,
      ratioMult_for: number,
    ): number {
      const nowRef = Date.now() - 60 * 60000;
      const feeds = new Set<number>();
      const fh = fridgeHoldActionTimes(c);
      if (fh) {
        if (fh.refreshMs > nowRef) feeds.add(fh.refreshMs);
        if (fh.preMixMs > nowRef) feeds.add(fh.preMixMs);
        return feeds.size;
      }
      if (c.feedMs != null && c.feedMs > nowRef) feeds.add(c.feedMs);
      if (c.feed2Ms != null && c.feed2Ms > nowRef) feeds.add(c.feed2Ms);
      if (c.bridgeRefreshMs) for (const b of c.bridgeRefreshMs) { if (b > nowRef) feeds.add(b); }
      if (!c.isFridgeHoldPath && _starterRefeedTime && !c.usingPeak2
          && _starterRefeedTime.getTime() > nowRef) feeds.add(_starterRefeedTime.getTime());
      if (!c.isFridgeHoldPath && !c.bridgeRefreshMs) {
        for (const t of computeIntermediatesForCandidate(c as Candidate, adjPeakH_for, ratioMult_for)) {
          if (t > nowRef) feeds.add(t);
        }
      }
      return feeds.size;
    }
    const FEED_COUNT_COST = 10;

    const candidates: Candidate[] = [];
    // pushCand wraps candidate creation so actionTimesMs is ALWAYS populated.
    // Bypassing this would reintroduce the validator-vs-render divergence.
    // For non-Path-B fridge plans, also populates renderFridgeInMs /
    // renderFridgeOutMs so the event builder reads identical stored values
    // (one canonical source for both validation and render). Candidates
    // whose stored fridge_in is not strictly before fridge_out are rejected
    // at gen time — the same coherence guard the Path B generator already
    // enforces, applied to non-Path-B too.
    function pushCand(c: Omit<Candidate, 'actionTimesMs'>): void {
      const rested = withFirstFeedRest(c, adjPeakH, troughH, ratioMultiplier, _refPeakForPreMix, starterScore, combinedScore);
      if (!rested) return;
      c = rested;
      c = roomBand(c, adjPeakH);
      // Preview candidates must be scored and checked at the baker's pinned
      // mix, not at a nearby ideal peak that will later be overwritten.
      if(targetMixTime){
        const mixHBF=(bakeMs-+targetMixTime)/3600000;
        const sscore=starterScore(mixHBF,c.peakHBF);
        if(sscore!==2||!riseCompleteEnough(mixHBF,c.peakHBF,c.feed2Ms??c.feedMs))return;
        const comfort=!!(c.isFutureFeedPath||c.isFridgeHoldPath);
        c={...c,mixHBF,sscore,score:c.score-combinedScore(c.mixHBF,c.peakHBF,c.feedMs,comfort)+combinedScore(mixHBF,c.peakHBF,c.feedMs,comfort)};
        // A feed rising at room temperature is green in that band only (roomBand), at the pinned mix too.
        if(roomBand(c,adjPeakH).sscore!==2)return;
      }

      // Every family that renders a pre_mix event must honor its exact pin,
      // including a delayed single refresh (usingPeak2). Excluding that family
      // prevented a valid committed recommendation from validating itself and
      // manufactured a new "refresh now" action during the validation probe.
      if (manualFeed2Ref.current != null) {
        if (c.feed2Ms == null || c.feed2Ms !== manualFeed2Ref.current) return;
      }
      // A revival timed from the pre-mix feed (eveningRevival) is a refresh then the pre-mix feed:
      // the trough families, which do not draw that refresh, are not this plan.
      if (probeRevivalAtRef.current != null && c.usingPeak2) return;
      const fridgeTimes = computeNonPathBFridgeTimes(c, adjPeakH, ratioMultiplier);
      if (fridgeTimes && !(fridgeTimes.fridgeInMs < fridgeTimes.fridgeOutMs)) return;
      const enriched: Omit<Candidate, 'actionTimesMs'> = {
        ...c,
        renderFridgeInMs:  fridgeTimes?.fridgeInMs,
        renderFridgeOutMs: fridgeTimes?.fridgeOutMs,
        renderIntermediatesMs: c.bridgeRefreshMs || c.isFridgeHoldPath ? undefined : computeIntermediatesForCandidate(c as Candidate, adjPeakH, ratioMultiplier),
      };
      if (deferredNeedsRefresh(enriched, troughH)) return;
      const _extraFeeds = Math.max(0, plannedFutureFeedCount(enriched, adjPeakH, ratioMultiplier) - 1);
      const times = computeActionTimes(enriched, adjPeakH, ratioMultiplier);
      const takeOutMs = implicitTakeOutMs(enriched, times);
      candidates.push({
        ...enriched,
        score: enriched.score - _extraFeeds * FEED_COUNT_COST,
        ...(takeOutMs != null ? { takeOutMs } : {}),
        actionTimesMs: takeOutMs != null ? [...times, takeOutMs] : times,
      });
    }

    const nowMs = Date.now();

    // Peak 1 candidates
    const feed1Ms = peakTime
      ? (lastFedTime ? lastFedTime.getTime() : peakTime.getTime() - adjPeakH * 3600000)
      : (lastFedTime?.getTime() ?? Date.now());

    if (peakTime) {
      const peak1HBF = (bakeMs - peakTime.getTime()) / 3600000;
      for (let mixHBF = scanFrom; mixHBF >= scanTo; mixHBF -= STEP) {
        if (bakeMs - mixHBF * 3600000 <= nowMs) continue;
        if (inBlocker(mixHBF)) continue;
        const ss = starterScore(mixHBF, peak1HBF);
        if (ss === 0) continue;
        // Peak1's rise anchor: the refeed when in revival/declining (the peak
        // is refeed-based there), else the last feed.
        if (!riseCompleteEnough(mixHBF, peak1HBF, _starterRefeedTime?.getTime() ?? feed1Ms) || !secondFeedReady(bakeMs - mixHBF * 3600000)) continue;
        pushCand({
          mixHBF, peakHBF: peak1HBF, feedMs: feed1Ms,
          usingPeak2: false, feed2Ms: null,
          score: combinedScore(mixHBF, peak1HBF, feed1Ms), sscore: ss,
        });
      }
    }

    // Peak 2 candidates (Mode A last_fed only)
    if (planningMode === 'last_fed' && lastFedTime) {
      // Option A: natural trough cycle (Feed 2 at trough)
      // On the plan's quarter-hour grid, like every other planned feed.
      const troughMs  = restRules() ? ceilQuarterMs(lastFedTime.getTime() + troughH * 3600000) : lastFedTime.getTime() + troughH * 3600000;
      // Unified peak: the trough feed renders as a pre_mix bell, so score its
      // peak with the SAME helper + reference the bell uses (scoring ≡ bell).
      // A trough is past the natural peak → stretch resolves to 1.0, so this is
      // behaviour-identical to the old `troughMs + adjPeakH` for healthy troughs.
      const peak2AHBF = (bakeMs - computeStarterPeakMs(troughMs, _refPeakForPreMix, adjPeakH)) / 3600000;

      if (troughMs >= nowMs) {
        for (let mixHBF = scanFrom; mixHBF >= scanTo; mixHBF -= STEP) {
          if (bakeMs - mixHBF * 3600000 <= nowMs) continue;
          if (inBlocker(mixHBF)) continue;
          if (inBlockerMs(troughMs)) continue;
          const ss = starterScore(mixHBF, peak2AHBF);
          if (ss === 0) continue;
          if (!riseCompleteEnough(mixHBF, peak2AHBF, troughMs)) continue;
          pushCand({
            mixHBF, peakHBF: peak2AHBF, feedMs: troughMs,
            usingPeak2: true, feed2Ms: troughMs,
            score: combinedScore(mixHBF, peak2AHBF, troughMs, true), sscore: ss,
          });
        }
      }

      // Option B: refeed now (declining state — _starterRefeedTime set from derived)
      if (_starterRefeedTime && !isBlockedActionMs(_starterRefeedTime.getTime())) {
        const refeedMs  = _starterRefeedTime.getTime();
        // Unified peak: the refeed renders as a pre_mix bell. Score against the
        // SAME helper + reference the bell uses so scoring ≡ bell (was
        // `_adjPeakH_refresh`, i.e. refreshStretch, which the bell never applied
        // here → the dominant false-green source; see FINDINGS.md).
        const peak2BHBF = (bakeMs - computeStarterPeakMs(refeedMs, _refPeakForPreMix, adjPeakH)) / 3600000;

        for (let mixHBF = scanFrom; mixHBF >= scanTo; mixHBF -= STEP) {
          if (bakeMs - mixHBF * 3600000 <= nowMs) continue;
          if (inBlocker(mixHBF)) continue;
          const ss = starterScore(mixHBF, peak2BHBF);
          if (ss === 0) continue;
          if (!riseCompleteEnough(mixHBF, peak2BHBF, refeedMs)) continue;
          pushCand({
            mixHBF, peakHBF: peak2BHBF, feedMs: refeedMs,
            usingPeak2: true, feed2Ms: refeedMs,
            score: combinedScore(mixHBF, peak2BHBF, refeedMs, true) + 6, sscore: ss,
          });
        }
      }

      // Option C: DELAYED single refresh (declining/depleted/revival state).
      // Option B pins the revival refresh to "now", which lets the starter
      // peak hours BEFORE a humane mix slot (30°C live bug: refresh 12:15am →
      // peak ~3:45am → Start Dough 6am = mix 2¼h past peak). The correct plan
      // when nothing blocks it is to time the ONE refresh BACKWARD from the
      // mix so peak ≈ mix. For each mix slot on the scan grid, invert the
      // unified peak model (computeStarterPeakMs — the SAME helper + reference
      // the pre_mix bell and card note use, so scoring ≡ bell ≡ card by
      // construction) to find the refresh time whose peak lands at the mix.
      // Only pushed when that instant is genuinely in the future and
      // unblocked — otherwise Option B (refresh now) remains the fallback.
      // Skipped entirely when the baker pinned the refresh by dragging —
      // the pin IS the refresh time; Option B/Peak-2B honor it.
      if (_starterRefeedTime && manualRefreshRef.current == null) {
        const GRID_MS = 15 * 60000;
        for (let mixHBF = scanFrom; mixHBF >= scanTo; mixHBF -= STEP) {
          const mixMs = bakeMs - mixHBF * 3600000;
          if (mixMs <= nowMs) continue;
          if (inBlocker(mixHBF)) continue;
          // Invert peak(tR) = mixMs. computeStarterPeakMs is piecewise-linear
          // and monotone in tR, so a couple of fixed-point steps converge.
          let tR = mixMs - adjPeakH * 3600000;
          for (let it = 0; it < (restRules() ? 6 : 4); it++) {
            tR += mixMs - firstFeedPeakMs(tR, _refPeakForPreMix, adjPeakH, troughH, mixHBF, ratioMultiplier);
          }
          tR = Math.round(tR / GRID_MS) * GRID_MS;
          // Strictly-future refresh only (refresh-at-now is Option B's job),
          // and it must clear blockers like any other future action.
          const _minTrMs = starterLocation === 'fridge'
            ? nowMs + getStarterFridgeWarmupH(kitchenTemp) * 3600000
            : nowMs + 15 * 60000;
          if (tR <= _minTrMs) continue;
          if (inBlockerMs(tR)) continue;
          const peakCMs  = firstFeedPeakMs(tR, _refPeakForPreMix, adjPeakH, troughH, mixHBF, ratioMultiplier);
          const peakCHBF = (bakeMs - peakCMs) / 3600000;
          const ss = starterScore(mixHBF, peakCHBF);
          if (ss === 0) continue;
          if (!riseCompleteEnough(mixHBF, peakCHBF, tR)) continue;
          pushCand({
            mixHBF, peakHBF: peakCHBF, feedMs: tR,
            usingPeak2: true, feed2Ms: tR,
            score: combinedScore(mixHBF, peakCHBF, tR, true) + 6, sscore: ss,
          });
        }
      }
    }

    // Round 147 (owner): no "starter into the fridge now" family for a counter starter. It set the peak at the take-out plus
    // the warm-up, so at the mix itself whatever the rise, and the plan never showed the fridge step: a false "ready".

    // ── Fridge candidate scan (fridge starter, no fridgeOutTime yet) ──────────
    // Iterate candidate fridge-removal times in 15min steps.
    // Uses honest rtToPeakH = max(warmupH, (fpH − dwellH) / coldFactor) so the
    // scan accounts for short-dwell starters that need extra RT time after removal.
    //
    // Revival guard: this scan models "take out of fridge, warm up, peak
    // shortly after" — valid only for a RECENTLY-fed fridge starter that
    // accumulated most of its rise while cold. A starter fed days ago is
    // dormant: it needs a real refresh cycle (peaks ~adjPeakH after feeding),
    // NOT a quick warm-up. Using the warm-up model there produced an
    // optimistic peak ≈ mix (false green) that disagreed with the refresh
    // bell the card actually renders. Refresh-based candidates handle revival.
    const _needsRevivalScan = revivalCycles(lastFedAge, starterMature, tang) >= 1;
    if (starterLocation === 'fridge' && !_needsRevivalScan) {
      const _warmupH = getStarterFridgeWarmupH(kitchenTemp);
      const _cf = Math.pow(2, (kitchenTemp - (fridgeTemp ?? 6)) / 10);
      // Cold-rise peak from the LAST feed's ratio (no future feed on this path),
      // matching the cold bell (adjPeakH_last_eff) so scoring ≡ bell ≡ card.
      const _fpH = adjPeakH_last * _cf;
      const lastFedMs = lastFedTime?.getTime() ?? Date.now() - 24 * 3600000;
      const nowMsLocal = Date.now();
      const mixHBFMin = Math.max(minTotalRT + 0.5, sweetToHBF - 2);
      const mixHBFMax = sweetFromHBF + 2;
      // Widen lower bound to handle short-dwell cases where rtToPeakH > warmupH
      const fridgeOutMinMs = Math.max(
        nowMsLocal + 15 * 60000,
        bakeMs - (mixHBFMax + adjPeakH) * 3600000
      );
      const fridgeOutMaxMs = bakeMs - (mixHBFMin + _warmupH) * 3600000;
      for (let foMs = ceilQuarterMs(fridgeOutMinMs); foMs <= fridgeOutMaxMs; foMs += 15 * 60000) {
        const dwellH = (foMs - lastFedMs) / 3600000;
        // peakUnflooredH: when biology truly peaks after removal (can be < warmupH
        // when starter already accumulated most of its rise while in fridge).
        // rtToPeakH: earliest safe mix (physically floored by warmup time).
        // When floor binds: mix is PAST peak by (warmupH − peakUnflooredH).
        const peakUnflooredH = (_fpH - dwellH) / _cf;
        const rtToPeakH = Math.max(_warmupH, peakUnflooredH);
        const mixMs = foMs + rtToPeakH * 3600000;
        const mixHBF = (bakeMs - mixMs) / 3600000;
        if (mixHBF < mixHBFMin - 0.5 || mixHBF > mixHBFMax + 0.5) continue;
        if (inBlocker(mixHBF)) continue;
        if (inBlockerQuickMs(foMs)) continue;
        const ds = doughScore(mixHBF);
        if (ds === 0) continue;
        // Scoring peak = the SAME value fridgePeakAfterRemoval renders for the
        // cold bell and the card (removal + max(warmup, unflooredRise)), so
        // scoring ≡ bell ≡ card exactly. (Was floored at 0.25h, which reported
        // the biological peak a little before the warmup-limited mix and left a
        // sub-warmup gap between the pill and the graph.)
        const peakMs = foMs + rtToPeakH * 3600000;
        const peakHBF_honest = (bakeMs - peakMs) / 3600000;
        const ss = starterScore(mixHBF, peakHBF_honest);
        if (ss === 0 && ds < 2) continue;
        pushCand({
          mixHBF, peakHBF: peakHBF_honest, feedMs: lastFedMs,
          usingPeak2: false, feed2Ms: null,
          score: combinedScore(mixHBF, peakHBF_honest, lastFedMs) + (ss === 2 ? 10 : ss === 1 ? 5 : 0),
          sscore: ss,
          isFridgePath: true,
          fridgeOutMs: foMs,
        });
      }
    }

    // ── Future-feed candidates (always generated, compete in main pool) ──────
    // A future feed with ss=2,ds=2 (score≈400) beats Peak1 with ss=2,ds=0 (score≈200).
    {
      const nowMs2       = Date.now();
      // Use baker's dragged mix time if available, otherwise use sweet center
      const idealMixTime2 = targetMixTime ?? new Date(bakeMs - ((sweetFromHBF + sweetToHBF) / 2) * 3600000);
      const idealMixHBF2  = (bakeMs - idealMixTime2.getTime()) / 3600000;
      // The feed whose peak meets the mix: after a rest (no drawn refresh) the rise is stretched, so
      // invert that peak (futureFeedPeakMs), else the bare rise as before.
      const baseFeed2    = (() => {
        let t = idealMixTime2.getTime() - adjPeakH * 3600000;
        if (_starterRefeedTime || !restRules()) return new Date(t);
        for (let i = 0; i < 6; i++) t += idealMixTime2.getTime() - futureFeedPeakMs(t, _refPeakForPreMix, adjPeakH, troughH, ratioMultiplier);
        return new Date(Math.round(t / 900000) * 900000);
      })();
      // Round 62: with the depletion judged at the first planned feed, a pinned mix (each fixed mix of the search)
      // takes any feed whose peak keeps that mix in the starter's ready band (not only the feed peaking on it, which
      // can fall in a busy time: Dana's 8:40am build for a 7:15pm mix, at work; 8:15am peaks 25 min before the mix).
      const _pinBandFeeds = _deferred && !!targetMixTime && manualFeed2Ref.current == null;
      const searchStart2 = manualFeed2Ref.current!=null ? new Date(manualFeed2Ref.current) : targetMixTime
        ? new Date(baseFeed2.getTime() - (_pinBandFeeds ? rtTOL * 3600000 : 15 * 60000))
        : new Date(baseFeed2.getTime() - 36 * 3600000);
      const searchEnd2 = manualFeed2Ref.current!=null ? new Date(manualFeed2Ref.current) : targetMixTime
        ? new Date(baseFeed2.getTime() + (_pinBandFeeds ? (rtTOL + 0.5) * 3600000 : 15 * 60000))
        : new Date(baseFeed2.getTime() + 2 * 3600000);

      // refreshPeakMsForStretch: reference peak used ONLY by the biological
      // eligibility gate below (unchanged, preserves which candidates exist).
      const refreshPeakMsForStretch = _starterRefeedTime
        ? _starterRefeedTime.getTime() + _adjPeakH_refresh * 3600000
        : null;

      // Round 62: with the depletion deferred, builds out of the undeclared night first; night builds (second pass)
      // only when no candidate so far is clear of the busy times with the starter ready at the mix.
      for (const _nightBuilds of (_deferred && manualFeed2Ref.current == null ? [false, true] : [null])) {
      if (_nightBuilds && candidates.some(c => c.sscore === 2 && candidateValid(c))) break;
      for (let t2 = ceilQuarterMs(searchStart2.getTime()); t2 <= searchEnd2.getTime(); t2 += 15 * 60000) {
        if (t2 <= nowMs2) continue;
        if (_nightBuilds != null && deferredNightFeed(t2) !== _nightBuilds) continue;
        // Unified peak: score against the SAME helper + reference the pre_mix
        // bell uses (_refPeakForPreMix, bare adjPeakH) so scoring ≡ bell. Was
        // stretched against refreshPeakMsForStretch (_adjPeakH_refresh) → the
        // reference disagreed with the bell → future_feed drift (FINDINGS.md).
        // Without a drawn refresh this pre-mix rises after its rest (withFirstFeedRest scores it so).
        const peakT2 = new Date(_starterRefeedTime ? computeStarterPeakMs(t2, _refPeakForPreMix, adjPeakH) : futureFeedPeakMs(t2, _refPeakForPreMix, adjPeakH, troughH, ratioMultiplier));
        const mHBF2  = (bakeMs - peakT2.getTime()) / 3600000;
        if (mHBF2 < sweetToHBF - 4 || mHBF2 > sweetFromHBF + 4) continue;
        if (inBlockerMs(t2)) continue;
        // Same biological gap rule for plain future-feed (when refresh exists)
        if (refreshPeakMsForStretch != null) {
          const _gapPreCheck2 = (t2 - refreshPeakMsForStretch) / 3600000;
          const _maxEarly2 = adjPeakH * 0.5;
          if (_gapPreCheck2 < -_maxEarly2 || _gapPreCheck2 > 6) continue;
        }
        // Near-peak mix offsets: mixing exactly at the pre-mix peak is ideal,
        // but when that slot is blocked or already past, a mix slightly
        // off-peak within starterScore tolerance is still a good, EXECUTABLE
        // plan (e.g. feed after the night blocker ends, mix just before work
        // starts). Offsets are explored only when the peak slot is unusable so
        // the pool stays lean; −2/h keeps true at-peak plans preferred.
        const _peakSlotBad2 = inBlocker(mHBF2) || bakeMs - mHBF2 * 3600000 <= nowMs2;
        const _mixOffsets2 = _pinBandFeeds ? [(targetMixTime!.getTime() - peakT2.getTime()) / 3600000]
          : _peakSlotBad2 ? [-1.5, -1, -0.5, 0.5, 1, 1.5, 2, 2.5, 3] : [0];
        const _depletionPenalty = (() => {
          if (!lastFedTime) return 0;
          const gapH = (t2 - lastFedTime.getTime()) / 3600000;
          if (gapH <= adjPeakH) return 0;
          if (gapH <= troughH) return -3;
          if (gapH <= troughH * 1.5) return -8;
          return -15;
        })();
        // Biology penalty: pre-mix sweet spot is at refresh peak (0–3h post-peak window).
        // Both sub-peak and far-post-peak candidates are penalised symmetrically.
        const _subPeakPenalty = (() => {
          // Reference peak: explicit refresh peak if any, else implicit last-fed peak.
          // Same biology either way — pre-mix from a near-peak starter is strongest.
          const referencePeakMs = refreshPeakMsForStretch ?? (
            lastFedTime ? lastFedTime.getTime() + adjPeakH * 3600000 : null
          );
          if (referencePeakMs == null) return 0;
          const gapFromPeakH = (t2 - referencePeakMs) / 3600000;
          if (gapFromPeakH >= 0 && gapFromPeakH <= 3) return 0;
          if (gapFromPeakH > 3 && gapFromPeakH <= 6) return -(gapFromPeakH - 3) * 2;
          if (gapFromPeakH > 6 && gapFromPeakH <= 9) return -10 - (gapFromPeakH - 6) * 2;
          if (gapFromPeakH > 9) return -16 - Math.min(14, (gapFromPeakH - 9) * 3);
          if (gapFromPeakH >= -2) return -5;
          return -10 - Math.min(20, (Math.abs(gapFromPeakH) - 2) * 3);
        })();
        for (const _offH2 of _mixOffsets2) {
          const _mixMsC2  = peakT2.getTime() + _offH2 * 3600000;
          const _mixHBFC2 = (bakeMs - _mixMsC2) / 3600000;
          if (_mixMsC2 <= nowMs2) continue;
          if (inBlocker(_mixHBFC2)) continue;
          const ss2 = starterScore(_mixHBFC2, mHBF2);
          if (ss2 === 0) continue;
          if (!riseCompleteEnough(_mixHBFC2, mHBF2, t2)) continue;
          const sc2 = combinedScore(_mixHBFC2, mHBF2, t2, true);
          pushCand({
            mixHBF: _mixHBFC2, peakHBF: mHBF2, feedMs: t2,
            usingPeak2: false, feed2Ms: t2,
            score: sc2 + _depletionPenalty + _subPeakPenalty - Math.abs(_offH2) * 2, sscore: ss2,
            isFutureFeedPath: true,
          });
        }
      }
      }
    }

    // ── Refresh + Future Feed candidates (declining/depleted starter, two-feed path) ─
    // When starter is past peak (declining or depleted), a single future feed produces
    // a weak levain. The correct biology is: refresh now to rebuild yeast
    // population, then a second (pre-mix) feed timed so peak = mix. This
    // candidate models that two-feed path. Only generated when:
    //   - starter is currently past peak (declining or depleted)
    //   - planningMode === 'last_fed' and lastFedTime exists
    //   - starterLocation === 'rt' (fridge has its own paths)
    //   - there is enough time between now+adjPeakH (refresh peak) and the
    //     pre-mix feed to allow the refresh cycle to complete
    // Include declining starters (past peak, before trough), not just depleted.
    // Biology: any past-peak starter benefits from a refresh before pre-mix.
    // Fridge-revival extension: a fridge starter in revival territory
    // (refeed-now set, ≥1 revival cycle) IS an RT process from the moment it
    // comes out for its refresh — the same two-feed chain (refresh @now →
    // bridge/pre-mix → mix) is its correct biology. Without this, a
    // fridge starter with a tight blocker layout had NO family able to place
    // a second feed tomorrow morning (peak1/2B anchor everything at now;
    // Path B needs a ≥6h fridge hold that rarely fits a <24h horizon), so the
    // engine fell into nonsense or fallback plans (31°C live bug).
    const _fridgeRevivalBridgeEligible =
      starterLocation === 'fridge' && _starterRefeedTime !== null;
    if (
      planningMode === 'last_fed' && lastFedTime &&
      (starterLocation === 'rt' || _fridgeRevivalBridgeEligible) &&
      (Date.now() - lastFedTime.getTime()) / 3600000 > adjPeakH
      && !_deferred // round 62: no refresh "now" days before the bake
    ) {
      const nowMs3 = Date.now();
      // Refresh spacing: peak-shoulder timing (adjPeakH × 1.25) with a 6h
      // ABSOLUTE FLOOR. Without the floor, tropical kitchens (30°C → adjPeakH
      // ≈ 4h) generate bridges 5h apart — biologically too dense (a starter
      // never needs feeding <6h after a feed). The floor honours convenience
      // (no <6h spacing) without breaking biology (a 4h-peak starter is past
      // peak by 6h, which is still a sensible refresh point).
      const refreshSpacingH_bridge = Math.max(6, adjPeakH * 1.25);

      // nBridge = number of EXTRA refreshes inserted between the primary
      // refresh @now and the pre-mix feed. nBridge=0 keeps the original
      // single-refresh behaviour (no regression). nBridge≥1 closes the
      // 6–24h dead zone between a single refresh peak and the pre-mix.
      // Cap at 2 → total feeds incl. pre-mix ≤ 3 (matches MAX_INTERMEDIATES).
      // The chain starts from the primary refresh the plan actually shows
      // (a fridge starter's refresh waits for its warm-up), and the first
      // bridge waits for that refresh's own peak. Anchoring at "now" put a
      // bridge hours before the refresh had peaked, off the 15-minute grid.
      const primaryRefreshMs = ceilQuarterMs(Math.max(nowMs3, _starterRefeedTime?.getTime() ?? nowMs3));
      const firstBridgeGapH = Math.max(refreshSpacingH_bridge, _adjPeakH_refresh);
      for (let nBridge = 0; nBridge <= 2; nBridge++) {
        const refreshMs = primaryRefreshMs;
        if (isBlockedActionMs(refreshMs)) break;  // primary @now blocked → no chain possible

        // Bridge refresh times — additional to the primary refresh. The LAST
        // entry is the "final" refresh whose peak the pre-mix is timed
        // against. Empty when nBridge=0.
        const bridges: number[] = [];
        for (let i = 1; i <= nBridge; i++) {
          bridges.push(ceilQuarterMs(primaryRefreshMs + (firstBridgeGapH + (i - 1) * refreshSpacingH_bridge) * 3600000));
        }
        const finalRefreshMs     = bridges.length ? bridges[bridges.length - 1] : primaryRefreshMs;
        const finalRefreshPeakMs = finalRefreshMs + _adjPeakH_refresh * 3600000;

        // Reject the whole chain early if any bridge falls in a blocker.
        let bridgesOk = true;
        for (const br of bridges) {
          if (inBlockerMs(br)) { bridgesOk = false; break; }
        }
        if (!bridgesOk) continue;

        const earliestPreMixMs = finalRefreshPeakMs - 12 * 3600000;
        const baseFeed3 = targetMixTime
          ? new Date(targetMixTime.getTime() - adjPeakH * 3600000)
          : null;
        const searchStart3 = baseFeed3
          ? new Date(baseFeed3.getTime() - 15 * 60000)
          : new Date(finalRefreshPeakMs - 12 * 3600000);
        const searchEnd3 = baseFeed3
          ? new Date(baseFeed3.getTime() + 15 * 60000)
          : new Date(finalRefreshPeakMs + 12 * 3600000);

        // Minimum gap between consecutive feeds. adjPeakH × 0.75 gives ~13h at
        // 17.8h adjPeak; max(6, …) clamps so tropical kitchens (~4h adjPeak)
        // still respect the convenience floor. A feed should NEVER follow the
        // prior one in less time than this — that would mean feeding before
        // the earlier cycle had a chance to wake the starter.
        const minFeedGapH = Math.max(6, adjPeakH * 0.75);
        for (let t3 = ceilQuarterMs(Math.max(searchStart3.getTime(), earliestPreMixMs)); t3 <= searchEnd3.getTime(); t3 += 15 * 60000) {
          if (t3 <= nowMs3) continue;
          // Pre-mix must follow the FINAL refresh by ≥ minFeedGapH. If this
          // can't be satisfied for current nBridge, the inner loop emits no
          // candidates and the outer loop's smaller nBridge will (the
          // 2-feed plan spaces correctly at ~24h).
          if (t3 - finalRefreshMs < minFeedGapH * 3600000) continue;
          // Unified peak: score the pre-mix against the SAME helper + reference
          // the bell uses (_refPeakForPreMix) so scoring ≡ bell. finalRefreshPeakMs
          // still drives the biological eligibility gate below (unchanged).
          const peakT3 = new Date(computeStarterPeakMs(t3, _refPeakForPreMix, adjPeakH));
          const mHBF3  = (bakeMs - peakT3.getTime()) / 3600000;
          if (mHBF3 < sweetToHBF - 4 || mHBF3 > sweetFromHBF + 4) continue;
          if (inBlockerMs(t3)) continue;
          // Biological gap window — anchored to the FINAL refresh's peak.
          // Pre-mix between adjPeakH × 0.5 before final-peak and 6h after.
          const _gapPreCheck3 = (t3 - finalRefreshPeakMs) / 3600000;
          const _maxEarly = adjPeakH * 0.5;
          if (_gapPreCheck3 < -_maxEarly || _gapPreCheck3 > 6) continue;
          // Near-peak mix offsets — same rationale as the t2 scan above: when
          // the exact pre-mix peak lands in a blocker (or the past), a mix
          // slightly off-peak is still executable and honest. This is the
          // family that expresses "refresh tonight, second feed after the
          // night blocker, mix just before work" for tight tropical windows.
          const _peakSlotBad3 = inBlocker(mHBF3) || bakeMs - mHBF3 * 3600000 <= nowMs3;
          const _mixOffsets3 = _peakSlotBad3 ? [-1.5, -1, -0.5, 0.5, 1, 1.5, 2, 2.5, 3] : [0];
          const gapFromRefreshPeakH = (t3 - finalRefreshPeakMs) / 3600000;
          const biologyPenalty = (() => {
            if (gapFromRefreshPeakH >= 0 && gapFromRefreshPeakH <= 3) return 0;
            if (gapFromRefreshPeakH > 3 && gapFromRefreshPeakH <= 6) return -(gapFromRefreshPeakH - 3) * 2;
            if (gapFromRefreshPeakH > 6 && gapFromRefreshPeakH <= 9) return -10 - (gapFromRefreshPeakH - 6) * 2;
            if (gapFromRefreshPeakH > 9) return -16 - Math.min(14, (gapFromRefreshPeakH - 9) * 3);
            if (gapFromRefreshPeakH < 0 && gapFromRefreshPeakH >= -1) return -2;
            if (gapFromRefreshPeakH < -1 && gapFromRefreshPeakH >= -2) return -5;
            return -10 - Math.min(20, (Math.abs(gapFromRefreshPeakH) - 2) * 3);
          })();
          // Convenience cost: prefer fewer feeds. Raised from ×2 to ×8 so a
          // 3-feed RT chain (nBridge≥1) doesn't edge out a cleaner 2-feed
          // fridge-hold plan on marginal biology — stacking room-temp refreshes
          // is not how bakers work for multi-day builds.
          const bridgeCost = nBridge * 8;
          for (const _offH3 of _mixOffsets3) {
            const _mixMsC3  = peakT3.getTime() + _offH3 * 3600000;
            const _mixHBFC3 = (bakeMs - _mixMsC3) / 3600000;
            if (_mixMsC3 <= nowMs3) continue;
            if (inBlocker(_mixHBFC3)) continue;
            const ss3 = starterScore(_mixHBFC3, mHBF3);
            if (ss3 === 0) continue;
            if (!riseCompleteEnough(_mixHBFC3, mHBF3, t3)) continue;
            const sc3 = combinedScore(_mixHBFC3, mHBF3, t3, true);
            pushCand({
              mixHBF: _mixHBFC3, peakHBF: mHBF3, feedMs: t3,
              usingPeak2: false, feed2Ms: t3,
              score: sc3 + 12 + biologyPenalty - bridgeCost - Math.abs(_offH3) * 2, sscore: ss3,
              isFutureFeedPath: true,
              bridgeRefreshMs: bridges.length > 0 ? [...bridges] : undefined,
            });
          }
        }
      }
    }

    // ── Path B: Refresh → Fridge Hold → Pre-mix Feed (far-future bakes) ─────
    // For declining/depleted starters with bake 2+ days away, the optimal
    // baker practice is: refresh now → let peak → fridge → take out → pre-mix
    // → mix. Two feeds total, fridge handles the long gap.
    // Generated when:
    //   - starter is declining/depleted (past peak, set via _starterRefeedTime)
    //   - planningMode === 'last_fed' && lastFedTime exists
    //   - starterLocation === 'rt'
    //   - Pre-mix feed is far enough out that fridge hold makes sense (>= 24h
    //     from refresh peak to pre-mix feed)
    //   - Fridge hold duration is reasonable (6h <= hold <= 120h / 5 days)
    // Hot-kitchen relaxation: at kitchenTemp >= 28 with a multi-hour bake
    // horizon, allow Path B even when the starter is just-fed (rising at
    // RT) — _starterRefeedTime is null in that state, so the previous gate
    // never generated a fridge-hold candidate and the engine returned an
    // RT pre-mix that biologically over-ferments. Fall back to the
    // existing feed (lastFedTime) as the refresh anchor: refresh-peak
    // becomes lastFedTime + adjPeakH (the starter's natural RT peak), and
    // the chill-at-peak plan unrolls from there. Temperate kitchens
    // (<28°C) keep the original gate and the RT plan.
    const _pathBHotEligible =
      !_starterRefeedTime
      && kitchenTemp >= 28
      && lastFedTime
      && (bakeMs - Date.now()) / 3600000 >= 24
      // Round 62: days before the bake, only while the last feed's peak is still ahead (or just past, as the
      // rising reading allows): a starter past it is not chilled at a peak already gone.
      && !(_deferred && Date.now() > lastFedTime.getTime() + (adjPeakH_derived + 1) * 3600000);
    if (
      (_starterRefeedTime || _pathBHotEligible) &&
      planningMode === 'last_fed' && lastFedTime &&
      (starterLocation === 'rt' || starterLocation === 'fridge')
    ) {
      const warmupH_pathB = getStarterFridgeWarmupH(kitchenTemp);
      const nowMs_pathB = Date.now();
      const refreshMs_pathB = (_starterRefeedTime ?? lastFedTime).getTime();
      // A pinned refresh later than now (a remounted picker re-deriving a plan whose refresh comes after a busy
      // time, round 29 B1) rises with the rest from the last feed to it, as that plan was scored.
      const pinnedLaterStretch = manualRefreshRef.current != null && starterLocation === 'rt' && refreshMs_pathB > nowMs_pathB + 15 * 60000
        ? restStretchFactor((refreshMs_pathB - lastFedTime.getTime()) / 3600000, adjPeakH, troughH) : null;
      const refreshPeakMs = refreshMs_pathB + (pinnedLaterStretch != null ? adjPeakH * pinnedLaterStretch : _adjPeakH_refresh) * 3600000;
      const idealMixTime_pathB = targetMixTime ?? new Date(bakeMs - ((sweetFromHBF + sweetToHBF) / 2) * 3600000);
      const baseFeed_pathB = new Date(idealMixTime_pathB.getTime() - adjPeakH * 3600000);
      const searchStart_pathB = manualFeed2Ref.current!=null ? new Date(manualFeed2Ref.current) : targetMixTime
        ? new Date(baseFeed_pathB.getTime() - 15 * 60000)
        : new Date(baseFeed_pathB.getTime() - 24 * 3600000);
      // Widened upper bound (was +2h) so mid-range pre-mix feeds — which peak
      // at a later, in-zone mix — are reachable via Path B as well.
      const searchEnd_pathB = manualFeed2Ref.current!=null ? new Date(manualFeed2Ref.current) : targetMixTime
        ? new Date(baseFeed_pathB.getTime() + 15 * 60000)
        : new Date(baseFeed_pathB.getTime() + 14 * 3600000);
      const minHoldH = 6;
      const maxHoldH = 120; // 5 days
      // Adaptive gap: 10h at moderate temps (adjPeakH ≈ 14h), shrinks toward
      // the minHoldH floor at tropical temps (adjPeakH ≈ 4h → ~6h gap). A flat
      // 10h floor priced warm-RT starters out of Path B entirely (their
      // refresh peak comes 4h after refresh, leaving no room for a 10h+ hold
      // in a 1-day bake), forcing them into the crammed RT-refresh path which
      // can't reach green. Tying the gap to biology means hot RT starters get
      // a fridge route too.
      const minGapFromRefreshPeakH = Math.max(minHoldH, Math.min(10, adjPeakH * 1.5));

      if (!inBlockerMs(refreshMs_pathB)) {
        for (let t = ceilQuarterMs(searchStart_pathB.getTime()); t <= searchEnd_pathB.getTime(); t += 15 * 60000) {
          if (t <= nowMs_pathB) continue;
          // Pre-mix peak = mix (the winner's mix goes on a quarter hour beside it: shownMixHBF, round 61e item 2).
          const peakT = new Date(t + adjPeakH * 3600000);
          const pHBF  = (bakeMs - peakT.getTime()) / 3600000;
          const mHBF  = pHBF;
          if (mHBF < sweetToHBF - 4 || mHBF > sweetFromHBF + 4) continue;
          if (bakeMs - mHBF * 3600000 <= nowMs_pathB) continue;
          if (inBlocker(mHBF)) continue;
          if (inBlockerMs(t)) continue;

          // Fridge timing: in at refresh peak (its quarter hour), out at pre-mix - warmupH
          const fridgeInMs  = quarterStarterStepMs(refreshPeakMs);
          const fridgeOutMs = t - warmupH_pathB * 3600000;
          if (fridgeOutMs <= fridgeInMs || fridgeOutMs <= refreshPeakMs) continue; // negative hold
          const holdH = (fridgeOutMs - refreshPeakMs) / 3600000; // the hold read at the peak, as before (round 61e)
          if (holdH < minHoldH || holdH > maxHoldH) continue;
          if (fridgeOutMs <= refreshPeakMs) continue;  // pre-mix must come at or after refresh peak
          if ((fridgeOutMs - refreshPeakMs) / 3600000 < minGapFromRefreshPeakH - 1) continue;
          if (inBlockerQuickMs(fridgeInMs)) continue;
          if (inBlockerQuickMs(fridgeOutMs)) continue;

          const sc = combinedScore(pHBF, pHBF, t, true);
          const ss = starterScore(pHBF, pHBF);
          if (ss === 0) continue;

          // Bonus: cleaner than multi-refresh-at-RT for far bakes.
          // Scales with RT refreshes avoided, AND with kitchen temperature.
          // Biology (Sourdough Journey hot-climate guidance; expert
          // consensus): at ≥30°C a just-fed starter peaks in ~4h then sours
          // fast, so holding/refeeding at RT across a 1–2 day bake
          // over-ferments it — the correct move is to chill. hotBias gives
          // Path B a strong scoring edge at medium horizons (+2d), where the
          // RT pre-mix used to out-score it. Temperate kitchens (<28°C) are
          // unaffected (hotBias = 0); short same-day bakes still fall
          // through to RT because no usable hold window fits there.
          const gapFromNowToPreMixH = (t - nowMs_pathB) / 3600000;
          const rtRefreshesAvoided = Math.max(0, Math.floor(gapFromNowToPreMixH / troughH) - 1);
          // hotBias / multiDayBias exist to stop an RT starter over-fermenting
          // while it waits warm. A FRIDGE-located starter is already cold —
          // nothing to protect, and Path B's refresh is one more feed than the
          // baker needs when a single revival feed reaches green (30°C live
          // case: removing the work blocker jumped the plan from "one refresh
          // is enough" to refresh-now + fridge + pre-mix, two feeds for the
          // same mix time). Gate both biases on RT and charge the extra feed
          // so an equal-quality single-feed plan outranks Path B; Path B still
          // wins where single-feed genuinely can't (deep revival, blockers).
          const _pathBFridgeStarter = starterLocation === 'fridge';
          const hotBias =
            _pathBFridgeStarter ? 0
            : kitchenTemp >= 33 ? 14
            : kitchenTemp >= 30 ? 10
            : kitchenTemp >= 28 ? 6
            : 0;
          // Multi-day retard bias: for any 2-day+ bake, a fridge retard is the
          // industry-standard build (refresh → chill → pre-mix), simpler and
          // better than stacking 2-3 room-temp refreshes. Below 28°C hotBias is
          // 0, so without this a temperate 2-day plan picked a 3-feed RT bridge
          // chain over the cleaner 2-feed fridge hold. Applies regardless of
          // temperature; hot kitchens still get the extra hotBias on top.
          const bakeHorizonH_pathB = (bakeMs - nowMs_pathB) / 3600000;
          const multiDayBias = !_pathBFridgeStarter && bakeHorizonH_pathB >= 30 ? 12 : 0;
          // Superseded by the universal feed-count cost in pushCand — Path B's
          // two feeds are charged there like every other family (no double
          // charge here).
          const extraFeedCost = 0;
          const pathBBonus = 8 + rtRefreshesAvoided * 3 + hotBias + multiDayBias - extraFeedCost;

          // Coherence guard at the source: chronological ordering must hold —
          // refresh < fridge_in < fridge_out < pre-mix. Any malformed Path B
          // candidate is rejected here so the pool never carries a "fridge_out
          // before fridge_in" hybrid that renders incoherently downstream.
          if (
            !(refreshMs_pathB < fridgeInMs
              && fridgeInMs < fridgeOutMs
              && fridgeOutMs < t)
          ) continue;
          // Pure fridge-hold candidate — NO isFutureFeedPath flag. The earlier
          // dual-flag hybrid had two render blocks fire independently: the
          // future-feed block drew a plain bell on the curve while the
          // fridge-hold block bolted fridge_in/out onto the card — curve and
          // card disagreed. Pure fridge-hold → one render path, one source of
          // truth; pre-mix / feed reporting handled inside the isFridgeHoldPath
          // branch downstream.
          pushCand({
            mixHBF: mHBF, peakHBF: pHBF, feedMs: t,
            usingPeak2: false, feed2Ms: t,
            score: sc + pathBBonus, sscore: ss,
            isFridgeHoldPath: true,
            fridgeHoldRefreshMs: refreshMs_pathB,
            fridgeHoldInMs: fridgeInMs,
            fridgeHoldOutMs: fridgeOutMs,
            ...(pinnedLaterStretch != null ? { fridgeHoldRefreshStretch: pinnedLaterStretch } : {}),
          });
        }
      }
    }

    // ── Path B with the refresh after work (round 29, B1) ─────────────────
    // A counter starter days ahead whose every plan above has a step in the baker's busy times (Persona 11:
    // fed Sunday, work 8:30–18:30 on weekdays and nights, bake Saturday 7:00pm; "refresh now" fell at work, so
    // no chain and no fridge hold existed). The same fridge hold, with the refresh at a later free moment: fed
    // after work, it rises to its peak (the rest stretch measured from the last feed to this refresh, the shared
    // model), goes into the fridge at that peak when it falls in free time, and comes out for the pre-mix feed
    // as Path B does. The ratio is the solver's (pass C of searchStarterCandidate tries the others), so a feed
    // at 1:2:2 can carry the peak past the night. Only when no candidate above is clear of the busy times, and
    // only its candidates that are clear are kept, and only in a last pass (holdLaterRef: replanCurrentSchedule, after
    // the established search, its ratio passes and the raised levain found nothing, and a remounted picker's re-derivation), so every plan the established
    // search finds is unchanged and a plan that still clashes is ranked as before (S1). No refresh, fridge step (in or
    // out), pre-mix feed or mix in the night the baker did not declare free.
    if (holdLaterRef.current && effectiveBlocks.length && starterLocation === 'rt' && planningMode === 'last_fed' && lastFedTime
        && !candidates.some(candidateValid)) {
      const first = candidates.length;
      const nowD = Date.now();
      const lastFedMs = lastFedTime.getTime();
      const warmD = getStarterFridgeWarmupH(kitchenTemp) * 3600000;
      const idealMixD = targetMixTime ?? new Date(bakeMs - ((sweetFromHBF + sweetToHBF) / 2) * 3600000);
      const baseFeedD = idealMixD.getTime() - adjPeakH * 3600000;
      // A pinned pre-mix feed (a remounted picker) is that feed alone, as Path B honours it.
      const tFrom = manualFeed2Ref.current ?? (targetMixTime ? baseFeedD - 15 * 60000 : baseFeedD - 24 * 3600000);
      const tTo = manualFeed2Ref.current ?? (targetMixTime ? baseFeedD + 15 * 60000 : baseFeedD + 14 * 3600000);
      const minGapD = Math.max(6, Math.min(10, adjPeakH * 1.5));
      const nightFree = (id: string, at: number) => !newNightHandsOn([{ id, at: new Date(at) }], effectiveBlocks).length;
      // A starter still rising is fed again only once past its peak, as a refresh is.
      // A remounted picker re-derives a shown plan with its refresh pinned: that refresh alone.
      const pinnedR = manualRefreshRef.current;
      const rFrom = pinnedR ?? ceilQuarterMs(Math.max(nowD + 15 * 60000, lastFedMs + adjPeakH * 3600000));
      const rTo = pinnedR ?? nowD + 48 * 3600000;
      for (let r = rFrom; r <= rTo; r += 15 * 60000) {
        if (inBlockerMs(r) || !nightFree('starter-feed', r)) continue;
        const stretch = restStretchFactor((r - lastFedMs) / 3600000, adjPeakH, troughH);
        const fridgeInPeakMs = r + adjPeakH * stretch * 3600000;
        const fridgeInMs = quarterStarterStepMs(fridgeInPeakMs);
        if (inBlockerQuickMs(fridgeInMs) || !nightFree('starter-cold', fridgeInMs)) continue;
        for (let t = manualFeed2Ref.current ?? ceilQuarterMs(Math.max(tFrom, fridgeInPeakMs)); t <= tTo; t += 15 * 60000) {
          if (t <= nowD) continue;
          const pHBF = (bakeMs - (t + adjPeakH * 3600000)) / 3600000;
          const mHBF = pHBF;
          if (mHBF < sweetToHBF - 4 || mHBF > sweetFromHBF + 4) continue;
          if (bakeMs - mHBF * 3600000 <= nowD || inBlocker(mHBF) || inBlockerMs(t)) continue;
          if (!nightFree('starter-feed', t) || !nightFree('mix', bakeMs - mHBF * 3600000)) continue;
          const fridgeOutMs = t - warmD;
          const holdH = (fridgeOutMs - fridgeInPeakMs) / 3600000;
          if (holdH < 6 || holdH > 120 || holdH < minGapD - 1) continue;
          if (inBlockerQuickMs(fridgeOutMs) || !nightFree('starter-cold', fridgeOutMs) || !(r < fridgeInMs && fridgeInMs < fridgeOutMs && fridgeOutMs < t)) continue;
          const ss = starterScore(pHBF, pHBF);
          if (ss === 0) continue;
          pushCand({
            mixHBF: mHBF, peakHBF: pHBF, feedMs: t,
            usingPeak2: false, feed2Ms: t,
            score: combinedScore(pHBF, pHBF, t, true) + 8, sscore: ss,
            isFridgeHoldPath: true,
            fridgeHoldRefreshMs: r,
            fridgeHoldInMs: fridgeInMs,
            fridgeHoldOutMs: fridgeOutMs,
            fridgeHoldRefreshStretch: stretch,
          });
        }
      }
      // Keep only the plans clear of the busy times.
      const kept = candidates.slice(first).filter(candidateValid);
      candidates.length = first;
      candidates.push(...kept);
    }

    // ── Pick best candidate ──────────────────────────

    if (candidates.length === 0) {
      // True dead-end: window too short for even a future-feed path.
      const windowH    = (bakeMs - Date.now()) / 3600000;
      const minViableH = sweetToHBF + adjPeakH + 1;
      if (windowH > 0 && windowH < minViableH) {
        _windowTooShort = true;
        _feed2Time = null;
        setRefeedSuggestion(null);
        _driftNote = null;
        buildAndSetResult();
        return;
      }
      // Far-horizon fallback. The window is long enough (not too short) but no
      // candidate survived — this happens for bakes several days out where the
      // "refresh now" anchored candidates all fall outside their biological gap
      // windows and Path B exceeds its fridge-hold ceiling. Rather than a bare
      // yellow card with no plan, emit a simple build-feed plan: the baker keeps
      // the starter on its normal schedule, then does ONE build feed timed so it
      // peaks at an in-zone mix. Feed is snapped to waking hours and out of
      // blockers so it's executable.
      {
        const sweetCenterH = (localSweetFrom + localSweetTo) / 2;
        const idealMix = new Date(bakeMs - sweetCenterH * 3600000);
        let buildFeed = new Date(idealMix.getTime() - adjPeakH * 3600000);
        // Snap feed into 7am–10pm.
        const snapHumane = (d: Date) => {
          const h = d.getHours();
          if (h < 7) d.setHours(7, 0, 0, 0);
          else if (h > 22) { d.setHours(7, 0, 0, 0); d.setDate(d.getDate() + 1); }
          return d;
        };
        // The build feed waits for the shown refresh to peak, sits on a
        // 15-minute mark, and its peak (shared model) sets the mix.
        const _refreshPeakMs_fb = _starterRefeedTime
          ? _starterRefeedTime.getTime() + adjPeakH * _refreshStretchFactor * 3600000 : null;
        buildFeed = new Date(ceilQuarterMs(Math.max(buildFeed.getTime(), _refreshPeakMs_fb ?? 0)));
        buildFeed = snapHumane(buildFeed);
        // Nudge out of blockers (bounded).
        let guard = 0;
        while (inBlockerMs(buildFeed.getTime()) && guard++ < 48) {
          buildFeed = snapHumane(new Date(buildFeed.getTime() + 60 * 60000));
        }
        const buildPeak = new Date(ceilQuarterMs(computeStarterPeakMs(buildFeed.getTime(), _refPeakForPreMix, adjPeakH)));
        const mix = new Date(buildPeak.getTime());
        _newPendingStart = mix.getTime() > Date.now() ? mix : idealMix;
        // Never commit a past, blocked, or biologically-void mix. This fallback
        // can also fire for NEAR bakes (tight blockers + the rise-completion
        // guard can empty the candidate pool), where idealMix may already be in
        // the past — committing it rendered a Start Dough before "now" (31°C
        // live bug). Advance to the first executable 15-min slot that is in the
        // future, outside blockers, and past ~60% of the refresh rise.
        {
          const _revivalReadyMs = _starterRefeedTime
            ? _starterRefeedTime.getTime() + adjPeakH * _refreshStretchFactor * 0.6 * 3600000
            : null;
          let _mfbMs = Math.max(
            _newPendingStart.getTime(),
            Date.now() + 15 * 60000,
            _revivalReadyMs ?? 0,
          );
          _mfbMs = Math.ceil(_mfbMs / (15 * 60000)) * (15 * 60000);
          let _g2 = 0;
          while (inBlockerMs(_mfbMs) && _g2++ < 96) _mfbMs += 15 * 60000;
          if (_mfbMs < bakeMs - 0.5 * 3600000) _newPendingStart = new Date(_mfbMs);
        }
        _feed2Time = buildFeed.getTime() > Date.now() ? buildFeed : null;
        _hasFutureFeedPath = _feed2Time !== null;
        // No scored candidate survived. Even when this build-feed fallback is
        // executable and lands in the sweet window, keep it yellow: it is a
        // constrained fallback, not a fully validated green path.
        _starterPillState = 'yellow';
        // "Bake is far out" is only an honest explanation when the bake IS far
        // out. When this fallback fires for a near bake, keep _farHorizonPlan
        // false so the card falls back to the revival/drift notes and flag the
        // window as constrained instead.
        if ((bakeMs - Date.now()) / 3600000 >= 30) {
          _farHorizonPlan = true;
        } else {
          _farHorizonPlan = false;
          _windowTooShort = true;
        }
        if (_feed2Time) setRefeedSuggestion(_feed2Time);
        notifyFromSolver(_newPendingStart, et, effectiveBlocks);
      }
      buildAndSetResult();
      return;
    }

    candidates.sort((a, b) => b.score - a.score);
    // No feasible candidate (e.g. blockers eliminate every viable feed/mix
    // time for a tight window). Surface as windowTooShort instead of crashing
    // on an undefined best / Invalid Date downstream.
    if (candidates.length === 0) {
      _windowTooShort = true;
      // An empty candidate set has no validated executable plan. Never mark
      // this dead-end green, even if a future refactor reaches this guard.
      _starterPillState = 'yellow';
      setRefeedSuggestion(null);
      _feed2Time = null;
      buildAndSetResult();
      return;
    }
    // Intermediate-refresh times for a candidate — mirrors buildAndSetResult's
    // logic so the candidateValid check can reject candidates whose intermediate
    // refreshes land in blockers (previously only checked mix/feed/feed2/fridge).
    // Reuses the outer adjPeakH/ratioMultiplier (current solver ratio).
    function computeIntermediatesForCandidate(cand: Candidate, adjPeakH_for: number, ratioMult_for: number): number[] {
      // Bridge candidates carry their own refresh chain — use it as-is so the
      // candidateValid check and the post-hoc render share the same source.
      if (cand.bridgeRefreshMs && cand.bridgeRefreshMs.length > 0) {
        return cand.bridgeRefreshMs;
      }
      if (planningMode !== 'last_fed' || !lastFedTime) return [];
      const refreshSpacingH = peakH * ryeF * matF * ratioMult_for * 1.25;
      const candMixMs = bakeMs - cand.mixHBF * 3600000;
      const nextMajorFeedMs =
        starterLocation === 'fridge' && _fridgeFeedTime
          ? _fridgeFeedTime.getTime()
          : (cand.isFutureFeedPath || cand.usingPeak2) && cand.feed2Ms
            ? cand.feed2Ms
            : candMixMs - adjPeakH_for * 3600000;
      const startMs = _starterRefeedTime?.getTime() ?? lastFedTime.getTime();
      const MIN_INT = Math.max(0, revivalCycles(starterAgeAt(startMs), starterMature, tang) - 1);
      // A counter starter from a rest (no refresh planned: the chain starts at the last recorded feed):
      // the feeds are placed back from the next major feed when forward placement would leave it after a
      // long rest (round 7 B3). A fridge-kept starter waits in the fridge after its chain (fridge_in at the
      // last feed's peak), and its run-up is the round-6 one (eveningRevival): unchanged.
      // Round 62: with the depletion judged at the first planned feed, the chain is placed back from that feed in the
      // baker's free time (planFeedChainBack). It depends only on that feed and the ratio, and every candidate asks for
      // it several times (its peak, its rest, its action times): placed once per solve (deferredChains).
      if (_deferred && !cand.isFridgeHoldPath) {
        const key = nextMajorFeedMs + '|' + ratioMult_for;
        let chain = deferredChains.get(key);
        if (!chain) {
          chain = planIntermediateFeeds(startMs, nextMajorFeedMs, refreshSpacingH, MIN_INT, adjPeakH_for, Date.now(), 1, false, undefined,
            { free: (ms: number) => !inBlockerMs(ms) && !deferredNightFeed(ms), troughH: getStarterTroughH(kitchenTemp, starterMature, styleKey ?? 'neapolitan') * ryeF * ratioMult_for });
          deferredChains.set(key, chain);
        }
        return [...chain];
      }
      return planIntermediateFeeds(startMs, nextMajorFeedMs, refreshSpacingH, MIN_INT, adjPeakH_for, Date.now(), firstIntermediateStretch(cand), restRules() && !_starterRefeedTime && starterLocation !== 'fridge',
        firstFeedTakeOut());
    }
    // Round 50 (owner, option A): a fridge-kept starter with no refresh drawn is taken out before the chain's first feed
    // (implicitTakeOutMs); that take-out never falls in the night: the starter comes out when the night ends (the
    // baker's own night busy time, else 07:00), and the feed follows its warm-up. Plans whose take-out is not in the
    // night are unchanged.
    function firstFeedTakeOut(): FirstFeedTakeOut | undefined {
      if (starterLocation !== 'fridge' || planningMode !== 'last_fed' || !lastFedTime || _starterRefeedTime) return undefined;
      return { warmupH: getStarterFridgeWarmupH(kitchenTemp), nightEnd: (ms: number) => {
        const own = effectiveBlocks.find(b => (b.label ?? '').endsWith(' night') && +b.from <= ms && ms < +b.to);
        if (own) return +own.to;
        const d = new Date(ms);
        if (d.getHours() < 7) { d.setHours(7, 0, 0, 0); return +d; }
        return null;
      } };
    }

    // Round 30: feeds with no effect, not shown. A counter starter with no refresh drawn (the chain starts at the
    // last recorded feed) whose intermediate feeds, placed forward from now, still leave the next major feed after
    // a rest the ladder reads as the same factor as the rest from the last recorded feed: those feeds change nothing
    // the model reads (the next feed's rise depends only on the rest before it, restStretchFactor, and no other step
    // follows them). Pain au levain, 20 °C, work + Nights, Tue 1 Dec for Wed 9 Dec 8:30pm: "Feed the starter"
    // Tue 8:45pm and an intermediate feed Wed 2 Dec 7:15am, then nothing until the last feed Tue 8 Dec 7:00am.
    // The plan is chosen and judged as before (the same candidates, scores and validity: every plan, peak and
    // pill is unchanged); only those rows go, so the plan shows the feeds it needs. The model has no upkeep cadence
    // for a counter starter (its age is the baker's answer, the rest stretch tops out at 1.5): whether a week on
    // the counter wants maintenance feeds is the owner's call, not this rule's.
    function feedsWithoutEffect(cand: Pick<Candidate, 'usingPeak2' | 'isFridgeHoldPath' | 'bridgeRefreshMs' | 'mixHBF' | 'feed2Ms' | 'isFutureFeedPath'>, feeds: number[] | undefined, adjPeakH_for: number, ratioMult_for: number): boolean {
      if (!feeds?.length || !restRules() || !lastFedTime || starterLocation === 'fridge' || cand.isFridgeHoldPath || cand.bridgeRefreshMs?.length) return false;
      if (_deferred) return false; // round 62: a chain placed back from the mix is the plan's own feeding
      if (_starterRefeedTime && !cand.usingPeak2) return false;
      const nextMajorFeedMs = (cand.isFutureFeedPath || cand.usingPeak2) && cand.feed2Ms
        ? cand.feed2Ms
        : bakeMs - cand.mixHBF * 3600000 - adjPeakH_for * 3600000;
      if (!(nextMajorFeedMs > lastFedTime.getTime())) return false;
      const troughFor = getStarterTroughH(kitchenTemp, starterMature, styleKey ?? 'neapolitan') * ryeF * ratioMult_for;
      const restAfter = restStretchFactor((nextMajorFeedMs - Math.max(...feeds)) / 3600000, adjPeakH_for, troughFor);
      const restWithout = restStretchFactor((nextMajorFeedMs - lastFedTime.getTime()) / 3600000, adjPeakH_for, troughFor);
      return restAfter === restWithout;
    }

    let best = candidates[0];
    let foundValid = false;
    for (const cand of candidates) {
      if (candidateValid(cand)) {
        best = cand;
        foundValid = true;
        break;
      }
    }
    // Round 62 (night rule, D4): with the depletion deferred the feeds follow the mix, so the mix decides which dough
    // steps fall in the night. Among the clear candidates that score like the winner (the same starter pill, within
    // DEFERRED_NIGHT_SCORE_BAND points, at most 12 other mixes), the one whose dough has the fewest steps in the night
    // the baker did not declare free or in busy times (quarterMixWeight, the 61e measure); equal weights keep the winner.
    if (foundValid && _deferred && !targetMixTime) {
      const DEFERRED_NIGHT_SCORE_BAND = 40;
      const mixOf = (cand: Candidate) => bakeMs - shownMixHBF(cand) * 3600000;
      let weight = quarterMixWeight(mixOf(best));
      const top = best, seen = new Set<number>([mixOf(best)]);
      if (weight > 0) for (const cand of candidates) {
        if (cand.score < top.score - DEFERRED_NIGHT_SCORE_BAND || seen.size > 12) break;
        if (cand.sscore !== top.sscore || seen.has(mixOf(cand)) || !candidateValid(cand)) continue;
        seen.add(mixOf(cand));
        const w = quarterMixWeight(mixOf(cand));
        if (w < weight) { weight = w; best = cand; }
      }
    }
    // Round 27 (S1, owner: "very important"): with no candidate clear of the baker's busy times, the one with the
    // fewest starter steps (and mix) inside them, before every other preference; equal counts keep the score order.
    // Without busy times nothing changes.
    if (!foundValid && effectiveBlocks.length) {
      // Starter steps first (the mix is the dough's), then the mix: a fallback never trades a dough clash for a feed in a busy time.
      const busySteps = (cand: Candidate) => {
        const times = candidateActionTimes(cand), quick = candidateQuickTimes(cand);
        const count = (list: number[], ms: number) => list.filter(other => other === ms).length;
        return times.filter(ms => ms != null && isBlockedActionMs(ms, count(quick, ms) >= count(times, ms))).length * 2 + (inBlocker(shownMixHBF(cand)) ? 1 : 0);
      };
      let fewest = busySteps(best);
      for (const cand of candidates) { const n = busySteps(cand); if (n < fewest) { fewest = n; best = cand; } }
    }
    // A pinned refresh that can't produce ANY executable plan must not
    // commit a fallback: the best-invalid candidate's other events (pre-mix,
    // fridge moves) come from a family that ignored the pin, so the card
    // renders chronological nonsense (live: pre-mix BEFORE the dragged
    // refresh + window-too-tight). Better a workable plan than an impossible
    // one — drop the pin and re-solve once, honestly.
    if (!foundValid && (manualRefreshRef.current != null || manualFeed2Ref.current != null)) {
      if(probe)return; // Keep an impossible request visible; never silently discard its pin.
      manualRefreshRef.current = null;
      manualFeed2Ref.current = null;
      manualMixRef.current = null;
      return findOptimalPositionSourdough(et, undefined, blocksOverride);
    }
    // If no candidate cleared all blockers, the highest-scoring fallback still
    // violates blocker rules. Surface this honestly via windowTooShort so the
    // baker can adjust bake time or blockers instead of seeing a misleading
    // green-pill plan with diamonds in red zones.
    if (!foundValid || best.score < 250) {
      // A full plan IS committed below — it just bends the ideal windows.
      // windowTooShort stays reserved for true dead-ends; flagging it here
      // rendered a complete Path-B plan alongside "Not enough time — try a
      // later bake time" with 2 days of lead (live repro 23 Jul).
      _planConstrained = true;
    }

    // Round 61e (item 2): the fridge-hold winner's mix on its quarter hour (shownMixHBF), the time shown and judged.
    // Round 62 (night rule, binding): an unpinned solve with the depletion deferred (the plan on mount, the ratio's
    // re-solve) takes a winner with undeclared night steps only when main's plan for the same inputs (the deferral off)
    // has as many: else the best candidate within main's count, else main's plan itself. A replan's whole search is
    // guarded the same way (replanCurrentSchedule, searchAll).
    if (_deferred && !targetMixTime && !manualMixOverride && deferModeRef.current === 'auto' && nightCapRef.current == null) {
      const winnerNight = candidateNightSteps({ ...best, mixHBF: winnerMixHBF(best) });
      if (winnerNight > 0) {
        // Main's plan is the one its own ratio recommendation settles on (the ratio-apply effect re-solves at it).
        let mainProbe: StarterProbe = { result: null, start: et, effects: [], mix: null, feed: null, refresh: null };
        const previousRatio = probeRatioRef.current;
        deferModeRef.current = 'off';
        try {
          findOptimalPositionSourdough(et, undefined, blocksOverride, mainProbe);
          const r = mainProbe.result?.recommendedNextFeedRatio;
          if (r != null && r !== nextFeedRatio && previousRatio == null && ratioMode === 'recommend') {
            const atRatio: StarterProbe = { result: null, start: et, effects: [], mix: null, feed: null, refresh: null };
            probeRatioRef.current = r;
            findOptimalPositionSourdough(et, undefined, blocksOverride, atRatio);
            if (atRatio.result) mainProbe = atRatio;
          }
        } finally { deferModeRef.current = 'auto'; probeRatioRef.current = previousRatio; }
        const mainEvents = (mainProbe.result?.starterEvents ?? []).filter(e => e.kind !== 'last_fed' && e.kind !== 'known_peak' && !e.historicalStorage && +e.time >= Date.now());
        const mainNight = mainProbe.result
          ? newNightHandsOn(mainEvents.map(e => ({ id: e.kind.startsWith('fridge') ? 'starter-cold' : 'starter-feed', at: e.time })), effectiveBlocks).length + doughNightSteps(+mainProbe.start)
          : Infinity;
        if (winnerNight > mainNight) {
          // Whatever plan this solve keeps, it recommends main's ratio: a ratio this deferred solve would recommend is
          // applied and re-solved (the ratio-apply effect), where main's own plan may then have the night steps.
          _guardRatio = mainProbe.result?.recommendedNextFeedRatio ?? null;
          const within = candidates.find(c => (!foundValid || candidateValid(c)) && c.sscore >= (foundValid ? best.sscore : 0) && candidateNightSteps(c) <= mainNight);
          if (within) best = within;
          else {
            deferModeRef.current = 'off';
            try { findOptimalPositionSourdough(et, manualMixOverride, blocksOverride, probe); } finally { deferModeRef.current = 'auto'; }
            return;
          }
        }
      }
    }
    // Round 62 (b): every winner likewise (a no-op for a mix already on the grid).
    { const shown = winnerMixHBF(best); if (shown !== best.mixHBF) best = { ...best, mixHBF: shown }; }
    // If baker manually dragged, always use their chosen mix time.
    // Never snap back — it is the baker's decision.
    // Solver still found best starter protocol for this position.
    const newMix = manualMixOverride ?? new Date(bakeMs - best.mixHBF * 3600000);
    _newPendingStart = newMix;
    notifyFromSolver(newMix, et, effectiveBlocks);

    // Use the candidate's HONEST fridge-out time (mix = fridgeOut + rtToPeakH),
    // not mix − warmupH. The old recompute moved fridgeOut later than the
    // candidate's actual removal time, pushing the committed peak past mix.
    // When the baker dragged (manualMixOverride), best.fridgeOutMs doesn't
    // correspond to the dragged position — fall back to mix − warmupH in that case.
    if (starterLocation === 'fridge') {
      const honestFridgeOut = (best.fridgeOutMs && !manualMixOverride)
        ? new Date(best.fridgeOutMs)
        : new Date(newMix.getTime() - warmupH * 3600000);
      _newFridgeOut = honestFridgeOut.getTime() < Date.now()
        ? new Date()
        : honestFridgeOut;
    }

    // If fridge path candidate won, apply the suggested fridge-out time
    if (best.isFridgePath && _suggestedFridgeOut && starterLocation === 'fridge') {
      _newFridgeOut = _suggestedFridgeOut;
    }

    _usingPeak2      = best.usingPeak2;
    _feed2Time       = best.feed2Ms ? new Date(best.feed2Ms) : null;
    _bridgeRefreshMs = best.bridgeRefreshMs ?? null;
    // Green requires BOTH: starter at peak at mix (sscore 2) AND the plan is
    // actually executable within the baker's availability (foundValid = every
    // action — mix, feed/refresh, pre-mix, intermediates, fridge in/out —
    // clears blockers). A starter-perfect plan with a feed in a blocked
    // window is NOT green; the baker can't run it.
    // Green also requires the mix to sit close to the peak on the DECLINING
    // side. starterScore's TOL (2.0h for fridge) is an absolute-hours band, so
    // at tropical temps (short rises, fast post-peak decline) a mix 2h past
    // peak still scored ss=2 and showed "Ready at mix" while the starter was
    // visibly deflating. Ceiling scales with biology: 40% of adjPeakH, floored
    // at 1h, capped by TOL — ~1.4h at 30°C, unchanged (= TOL) in cool/cold
    // kitchens where adjPeakH is long. Mix-before-peak is unaffected.
    const _mixPastPeakH_best = best.peakHBF - best.mixHBF; // HBF: >0 → mix after peak
    _scoredPeakMs = et.getTime() - best.peakHBF * 3600000;
    const _greenPastPeakCeilH = Math.min(TOL, Math.max(1.0, adjPeakH * 0.4));
    _starterPillState = (best.sscore === 2 && foundValid
      && _mixPastPeakH_best <= _greenPastPeakCeilH) ? 'green' : 'yellow';
    setRefeedSuggestion(null);

    // If a future-feed candidate won, override flags accordingly.
    if (best.isFutureFeedPath) {
      _hasFutureFeedPath = true;
      _usingPeak2 = false;
      if (_feed2Time) setRefeedSuggestion(_feed2Time);
    }

    // Mirror the non-Path-B fridge winner's stored fridge_in / fridge_out
    // (set at gen time by pushCand → computeNonPathBFridgeTimes) so the event
    // builder's Block 2 reads the SAME canonical timestamps candidateValid
    // checked. Only meaningful for non-Path-B fridge winners; Path B uses the
    // _fridgeHold* mirrors below.
    if (!best.isFridgeHoldPath) {
      if (best.renderIntermediatesMs) _renderIntermediatesMs = feedsWithoutEffect(best, best.renderIntermediatesMs, adjPeakH, ratioMultiplier) ? [] : best.renderIntermediatesMs;
      if (best.renderFridgeInMs  != null) _renderFridgeInMs  = best.renderFridgeInMs;
      if (best.renderFridgeOutMs != null) _renderFridgeOutMs = best.renderFridgeOutMs;
      // Align _newFridgeOut (chart prop + non-event card paths) to the stored
      // value so the chart and the card never see a different fridge_out than
      // the validator did. Path B is handled by the block below.
      if (best.renderFridgeOutMs != null) {
        _newFridgeOut = new Date(best.renderFridgeOutMs);
      } else if (!best.isFridgePath) {
        // No render fridge transition (degenerate <3h hold suppressed in
        // computeNonPathBFridgeTimes): this plan has NO fridge excursion.
        // Clear the fridge-out that line ~4142 derived as newMix−warmup so the
        // chart marker, the peak computation, and the (now fridge-less) card
        // all agree — the starter just peaks near mix and is used straight.
        _newFridgeOut = null;
      }
    }

    if (best.isFridgeHoldPath) {
      _isFridgeHoldPath = true;
      _fridgeHoldRefreshTime = best.fridgeHoldRefreshMs ? new Date(best.fridgeHoldRefreshMs) : null;
      _fridgeHoldInTime = best.fridgeHoldInMs ? new Date(best.fridgeHoldInMs) : null;
      _fridgeHoldOutTime = best.fridgeHoldOutMs ? new Date(best.fridgeHoldOutMs) : null;
      _fridgeHoldRefreshStretch = best.fridgeHoldRefreshStretch ?? null;
      // Path B's pre-mix is a future feed action — surface it the same way the
      // future-feed block did before. Without this, a pure fridge-hold winner
      // would silently lose the refeed suggestion. (Path B always sets
      // usingPeak2: false at the candidate level, no need to override.)
      if (_feed2Time) setRefeedSuggestion(_feed2Time);
      // Force _newFridgeOut to the Path B winner's stored fridge_out
      // (best.fridgeHoldOutMs) — the EXACT ms candidateValid checked via
      // computeActionTimes. This MUST run unconditionally for a Path B
      // winner, BEFORE any later code can read _newFridgeOut: it overrides
      // any earlier assignment (e.g. line ~3713's `newMix − warmupH`
      // fallback when starterLocation === 'fridge') so the chart's
      // starterFridgeOutTime prop and the card's fridge_out event are both
      // byte-identical to the validator's stored timestamp. Reading
      // best.fridgeHoldOutMs directly (not the _fridgeHoldOutTime mirror)
      // avoids any chance of a null mirror leaking the wrong value through.
      if (best.fridgeHoldOutMs) {
        _newFridgeOut = new Date(best.fridgeHoldOutMs);
      }
    }

    // Drift note for yellow positions
    if (best.sscore < 2 && doughScore(best.mixHBF) < 2) {
      _driftNote = isFr
        ? 'Timing légèrement décalé — la pâte devrait rester bonne.'
        : 'Timing slightly off — your dough should still be good.';
    } else if (best.sscore < 2) {
      // HBF: larger = earlier. mixHBF > peakHBF means mix BEFORE peak (still rising).
      const mixBeforePeak = best.mixHBF > best.peakHBF;
      _driftNote = mixBeforePeak
        ? (isFr
            ? 'Le levain devrait être encore en montée au pétrissage — presque au pic.'
            : 'Starter likely still rising at mix — nearly at peak.')
        : (isFr
            ? 'Le levain devrait être juste passé son pic — encore bon.'
            : 'Starter likely just past peak at mix — still good.');
    } else if (doughScore(best.mixHBF) < 2) {
      _driftNote = isFr
        ? 'Fenêtre un peu courte — la pâte devrait rester bonne.'
        : 'Window a little tight — dough should still be good.';
    } else {
      _driftNote = null;
    }

    // If baker manually dragged, compute advisory next-feed time so starter
    // peaks at their chosen mix time. This updates the feed diamond
    // independently of which candidate won the scoring.
    // Only when the plan's own last feed does NOT already peak at that mix:
    // the repair search pins mixes too, and a green winner (its refresh peaks
    // at the pinned mix) used to gain a second feed an hour after the first.
    // The advisory feed is timed with the shared peak model on a 15-minute
    // mark, and never before the previous feed in the plan has peaked.
    if (targetMixTime && !best.isFutureFeedPath && !best.isFridgeHoldPath && !best.usingPeak2 && best.sscore < 2) {
      const advisoryFeed = new Date(latestFeedPeakingByMs(targetMixTime.getTime(), _refPeakForPreMix, adjPeakH));
      const previousFeedPeakMs = _starterRefeedTime
        ? _starterRefeedTime.getTime() + adjPeakH * _refreshStretchFactor * 3600000
        : planningMode === 'last_fed' && lastFedTime ? lastFedTime.getTime() + adjPeakH * 3600000 : null;
      if (advisoryFeed.getTime() > Date.now() && (previousFeedPeakMs === null || advisoryFeed.getTime() >= previousFeedPeakMs - STARTER_QUARTER_MS)) {
        // Feed is in the future — show as recommended next feed
        _hasFutureFeedPath = true;
        _feed2Time = advisoryFeed;
      } else {
        // Feed is in the past — starter already peaked or declining at mix time.
        // Show feed1 as the relevant feed, pill reflects honest state.
        // _feed2Time stays null, _starterFeedTime will use lastFedTime.
        // _starterPillState already set by scoring — may be yellow/green.
      }
    }

    // Path B's pre-mix is also a future feed action (the candidate just doesn't
    // carry isFutureFeedPath since that flag now means "future-feed render
    // path"). Include isFridgeHoldPath so the active-feed reporting picks up
    // the Path B pre-mix correctly.
    const _winnerHasFutureFeed = best.isFutureFeedPath || best.isFridgeHoldPath || best.usingPeak2;
    const activeFeed = _winnerHasFutureFeed && best.feed2Ms
      ? new Date(best.feed2Ms)
      : lastFedTime ?? new Date(best.feedMs);
    // A known peak is an observation, not evidence of when the last feed happened.
    onFeedTimeChange?.(planningMode === 'know_peak' ? null : activeFeed);
    if (_winnerHasFutureFeed && best.feed2Ms) {
      onFeed2TimeChange?.(new Date(best.feed2Ms));
    }

    // For fridge starters, compute optimal feed time so the graph bell is anchored correctly.
    if (starterLocation === 'fridge' && adjPeakH) {
      const _wh2 = 1.5;
      const _fph2 = Math.pow(2, (kitchenTemp - (fridgeTemp ?? 6)) / 10) * adjPeakH;
      const _optFeed = new Date(_newPendingStart.getTime() - (_wh2 + _fph2) * 3600000);
      if (_optFeed.getTime() > Date.now()) {
        const _hf = _optFeed.getHours();
        const _adj = new Date(_optFeed);
        if (_hf < 7) { _adj.setHours(7, 0, 0, 0); }
        else if (_hf > 22) { _adj.setHours(7, 0, 0, 0); _adj.setDate(_adj.getDate() + 1); }
        _fridgeFeedTime = _adj;
      }
    }

    // ── Stage 2: ratio search ────────────────────────────────────
    // For each candidate ratio, re-run the whole-plan evaluation (mix +
    // feed + pre-mix + intermediate refreshes + fridge in/out) and pick the
    // ratio that best clears blockers + scores highest. The chosen ratio is
    // surfaced as _recommendedNextFeedRatio; the auto-apply useEffect then
    // sets nextFeedRatio and re-solves at that ratio (one extra solve,
    // converges stable on the same recommendation).
    // Skipped when ratio is irrelevant or the baker chose 'keep'.
    // When baking itself falls in a blocked period, moving feeds or mixing
    // cannot make the target executable. Keep the baker’s usual ratio.
    if (ratioMode==='recommend' && isTimeBlocked(et,effectiveBlocks)) {
      _recommendedNextFeedRatio=lastFeedRatio;
    } else if (
      ratioMode === 'recommend'
      && planningMode !== 'know_peak'
      && !_windowTooShort
    ) {
      // Pure per-ratio evaluator — runs candidate gen with ratio-local values
      // (adjPeakH_r, troughH_r, _refreshStretchFactor_r, _adjPeakH_refresh_r,
      // TOL_r) and returns (allClear, bestScore, windowTooShort) without any
      // side effects.
      const evaluatePlanForRatio = (r: 1 | 2 | 4 | 5 | 10): {
        allClear: boolean;
        bestScore: number;
        windowTooShort: boolean;
        green: boolean;
      } => {
        const ratioMult_r = 1 + 0.5 * Math.log(r);
        const adjPeakH_r  = peakH * ryeF * matF * ratioMult_r;
        // Balanced cycle count — mirrors Stage 1's feasibility floor (taste
        // is never a gate; see _revivalOverheadH).
        const _revivalOverheadH_r = adjPeakH_r * 1.25 * revivalCycles(lastFedAge, starterMature, 'balanced');
        const effectiveMinFermH_r = minFermH + _revivalOverheadH_r;
        if ((bakeMs - Date.now()) / 3600000 < effectiveMinFermH_r) {
          return { allClear: false, bestScore: 0, windowTooShort: true, green: false };
        }
        const troughH_r = getStarterTroughH(kitchenTemp, starterMature, styleKey ?? 'neapolitan') * ryeF * ratioMult_r;
        const _refreshStretchFactor_r = planningMode !== 'last_fed' || !lastFedTime ? 1.0
          : restStretchFactor((Date.now() - lastFedTime.getTime()) / 3600000, adjPeakH_r, troughH_r);
        const _adjPeakH_refresh_r = adjPeakH_r * _refreshStretchFactor_r;
        // Same canonical pre-mix reference as Stage 1, at THIS ratio's adjPeakH_r,
        // so the ratio evaluator scores against the same peak the final Stage-1
        // solve (and its bell) will produce at the chosen ratio (guardrail #3).
        const _refPeakForPreMix_r: number | null = _starterRefeedTime
          ? _starterRefeedTime.getTime() + adjPeakH_r * 3600000
          : (lastFedTime ? lastFedTime.getTime() + adjPeakH_r * 3600000 : null);
        const rtTOL_r   = Math.max(1.0, Math.min(3.0, adjPeakH_r * 0.15));
        const TOL_r     = starterLocation === 'fridge' ? 2.0 : rtTOL_r;

        // Local scoring helpers using TOL_r (others are ratio-independent and
        // close over from the outer scope: doughScore/retardBonus/reasonableHour/feedComfort).
        const starterScore_r = (mixHBF: number, peakHBF: number): 0 | 1 | 2 => {
          const beforePeak = mixHBF > peakHBF;
          const gap = Math.abs(mixHBF - peakHBF);
          const tol2 = beforePeak ? TOL_r + 0.5 : TOL_r;
          if (gap <= tol2) return 2;
          if (gap <= tol2 + 1.5) return 1;
          return 0;
        };
        const combinedScore_r = (mixHBF: number, peakHBF: number, feedMs: number, usesMixForComfort = false): number => {
          const ss = starterScore_r(mixHBF, peakHBF);
          const ds = doughScore(mixHBF);
          const retardW = ss >= 2 ? 8 : 3;
          const comfortMs = usesMixForComfort ? (bakeMs - mixHBF * 3600000) : feedMs;
          const tangW = tang === 'balanced' ? 0 : 12;
          // Mirror main combinedScore: mix-hour comfort ×2 on every path
          const mixComfort = feedComfort(bakeMs - mixHBF * 3600000);
          // Mirror main combinedScore: declining-gap shaping (see Stage 1).
          const pastPeakH_r = peakHBF - mixHBF;
          const decliningPenalty_r = pastPeakH_r > 0
            ? Math.min(30, (pastPeakH_r / Math.max(1, adjPeakH_r)) * 30)
            : 0;
          return (ss + ds) * 100
            + retardBonus(mixHBF) * (retardW + tangW)
            + mixComfort * 2
            + feedComfort(comfortMs) * 3
            - decliningPenalty_r;
        };

        // Candidate generation (Peak1, Peak2, Future-feed, Refresh+PreMix —
        // these cover the paths where ratio actually changes blocker layout).
        const STEP_r = 0.25;
        const scanFrom_r = sweetFromHBF + 2;
        const scanTo_r   = Math.max(sweetToHBF - 2, minTotalRT + 0.5);
        const candidates_r: Candidate[] = [];
        const nowMs_r = Date.now();
        // Per-ratio pushCand — like the main solver's pushCand but using the
        // per-ratio adjPeakH_r/ratioMult_r so each candidate's stored action
        // times reflect THIS ratio's plan. Also stores renderFridgeInMs /
        // renderFridgeOutMs with the per-ratio adjPeakH_r so candidateValid
        // (called via foundValidR below) checks the SAME fridge timestamps the
        // event builder would render for this ratio. Without this, the ratio
        // search's allClear silently passed plans whose fridge actions land in
        // blockers — and rec stayed null because every ratio looked clear.
        function pushCand_r(c: Omit<Candidate, 'actionTimesMs'>): void {
          const rested = withFirstFeedRest(c, adjPeakH_r, troughH_r, ratioMult_r, _refPeakForPreMix_r, starterScore_r, combinedScore_r);
          if (!rested) return;
          c = rested;
          c = roomBand(c, adjPeakH_r);
          // Mirror pushCand's pre-mix pin (evaluator ≡ solver).
          if (manualFeed2Ref.current != null) {
            if (c.feed2Ms == null || c.feed2Ms !== manualFeed2Ref.current) return;
          }
          const fridgeTimes = computeNonPathBFridgeTimes(c, adjPeakH_r, ratioMult_r);
          if (fridgeTimes && !(fridgeTimes.fridgeInMs < fridgeTimes.fridgeOutMs)) return;
          const enriched: Omit<Candidate, 'actionTimesMs'> = {
            ...c,
            renderFridgeInMs:  fridgeTimes?.fridgeInMs,
            renderFridgeOutMs: fridgeTimes?.fridgeOutMs,
            renderIntermediatesMs: c.bridgeRefreshMs || c.isFridgeHoldPath ? undefined : computeIntermediatesForCandidate(c as Candidate, adjPeakH_r, ratioMult_r),
          };
          if (deferredNeedsRefresh(enriched, troughH_r)) return;
          const _extraFeeds_r = Math.max(0, plannedFutureFeedCount(enriched, adjPeakH_r, ratioMult_r) - 1);
          const times_r = computeActionTimes(enriched, adjPeakH_r, ratioMult_r);
          const takeOutMs_r = implicitTakeOutMs(enriched, times_r);
          candidates_r.push({
            ...enriched,
            score: enriched.score - _extraFeeds_r * FEED_COUNT_COST,
            ...(takeOutMs_r != null ? { takeOutMs: takeOutMs_r } : {}),
            actionTimesMs: takeOutMs_r != null ? [...times_r, takeOutMs_r] : times_r,
          });
        }

        const feed1Ms_r = peakTime
          ? (lastFedTime ? lastFedTime.getTime() : peakTime.getTime() - adjPeakH_r * 3600000)
          : (lastFedTime?.getTime() ?? Date.now());

        if (peakTime) {
          const peak1HBF = (bakeMs - peakTime.getTime()) / 3600000;
          for (let mixHBF = scanFrom_r; mixHBF >= scanTo_r; mixHBF -= STEP_r) {
            if (bakeMs - mixHBF * 3600000 <= nowMs_r) continue;
            if (inBlocker(mixHBF)) continue;
            const ss = starterScore_r(mixHBF, peak1HBF);
            if (ss === 0) continue;
            if (!riseCompleteEnough(mixHBF, peak1HBF, _starterRefeedTime?.getTime() ?? feed1Ms_r) || !secondFeedReady(bakeMs - mixHBF * 3600000)) continue;
            pushCand_r({
              mixHBF, peakHBF: peak1HBF, feedMs: feed1Ms_r,
              usingPeak2: false, feed2Ms: null,
              score: combinedScore_r(mixHBF, peak1HBF, feed1Ms_r), sscore: ss,
            });
          }
        }

        if (planningMode === 'last_fed' && lastFedTime) {
          const troughMs = restRules() ? ceilQuarterMs(lastFedTime.getTime() + troughH_r * 3600000) : lastFedTime.getTime() + troughH_r * 3600000;
          const peak2AHBF = (bakeMs - computeStarterPeakMs(troughMs, _refPeakForPreMix_r, adjPeakH_r)) / 3600000;
          if (troughMs >= nowMs_r) {
            for (let mixHBF = scanFrom_r; mixHBF >= scanTo_r; mixHBF -= STEP_r) {
              if (bakeMs - mixHBF * 3600000 <= nowMs_r) continue;
              if (inBlocker(mixHBF)) continue;
              if (inBlockerMs(troughMs)) continue;
              const ss = starterScore_r(mixHBF, peak2AHBF);
              if (ss === 0) continue;
              if (!riseCompleteEnough(mixHBF, peak2AHBF, troughMs)) continue;
              pushCand_r({
                mixHBF, peakHBF: peak2AHBF, feedMs: troughMs,
                usingPeak2: true, feed2Ms: troughMs,
                score: combinedScore_r(mixHBF, peak2AHBF, troughMs, true), sscore: ss,
              });
            }
          }
          if (_starterRefeedTime && !isBlockedActionMs(_starterRefeedTime.getTime())) {
            const refeedMs = _starterRefeedTime.getTime();
            const peak2BHBF = (bakeMs - computeStarterPeakMs(refeedMs, _refPeakForPreMix_r, adjPeakH_r)) / 3600000;
            for (let mixHBF = scanFrom_r; mixHBF >= scanTo_r; mixHBF -= STEP_r) {
              if (bakeMs - mixHBF * 3600000 <= nowMs_r) continue;
              if (inBlocker(mixHBF)) continue;
              const ss = starterScore_r(mixHBF, peak2BHBF);
              if (ss === 0) continue;
              if (!riseCompleteEnough(mixHBF, peak2BHBF, refeedMs)) continue;
              pushCand_r({
                mixHBF, peakHBF: peak2BHBF, feedMs: refeedMs,
                usingPeak2: true, feed2Ms: refeedMs,
                score: combinedScore_r(mixHBF, peak2BHBF, refeedMs, true) + 6, sscore: ss,
              });
            }
          }

          // Option C mirror: delayed single refresh timed backward from the
          // mix (see Stage-1 family) — evaluated per-ratio so allClear /
          // bestScore reflect the same plan space Stage 1 will solve.
          // Skipped when the baker pinned the refresh (mirror of Stage 1).
          if (_starterRefeedTime && manualRefreshRef.current == null) {
            const GRID_MS_r = 15 * 60000;
            for (let mixHBF = scanFrom_r; mixHBF >= scanTo_r; mixHBF -= STEP_r) {
              const mixMs = bakeMs - mixHBF * 3600000;
              if (mixMs <= nowMs_r) continue;
              if (inBlocker(mixHBF)) continue;
              let tR = mixMs - adjPeakH_r * 3600000;
              for (let it = 0; it < (restRules() ? 6 : 4); it++) {
                tR += mixMs - firstFeedPeakMs(tR, _refPeakForPreMix_r, adjPeakH_r, troughH_r, mixHBF, ratioMult_r);
              }
              tR = Math.round(tR / GRID_MS_r) * GRID_MS_r;
              if (tR <= nowMs_r + 15 * 60000) continue;
              if (inBlockerMs(tR)) continue;
              const peakCMs  = firstFeedPeakMs(tR, _refPeakForPreMix_r, adjPeakH_r, troughH_r, mixHBF, ratioMult_r);
              const peakCHBF = (bakeMs - peakCMs) / 3600000;
              const ss = starterScore_r(mixHBF, peakCHBF);
              if (ss === 0) continue;
              if (!riseCompleteEnough(mixHBF, peakCHBF, tR)) continue;
              pushCand_r({
                mixHBF, peakHBF: peakCHBF, feedMs: tR,
                usingPeak2: true, feed2Ms: tR,
                score: combinedScore_r(mixHBF, peakCHBF, tR, true) + 6, sscore: ss,
              });
            }
          }
        }

        // Future-feed candidates (always generated)
        {
          const idealMixTime2 = targetMixTime ?? new Date(bakeMs - ((sweetFromHBF + sweetToHBF) / 2) * 3600000);
          const baseFeed2 = (() => {
            let t = idealMixTime2.getTime() - adjPeakH_r * 3600000;
            if (_starterRefeedTime || !restRules()) return new Date(t);
            for (let i = 0; i < 6; i++) t += idealMixTime2.getTime() - futureFeedPeakMs(t, _refPeakForPreMix_r, adjPeakH_r, troughH_r, ratioMult_r);
            return new Date(Math.round(t / 900000) * 900000);
          })();
          // Round 62: mirrors Stage 1 (a pinned mix takes any feed that keeps it in the ready band).
          const _pinBandFeeds_r = _deferred && !!targetMixTime && manualFeed2Ref.current == null;
          const searchStart2 = targetMixTime
            ? new Date(baseFeed2.getTime() - (_pinBandFeeds_r ? rtTOL_r * 3600000 : 15 * 60000))
            : new Date(baseFeed2.getTime() - 36 * 3600000);
          const searchEnd2 = targetMixTime
            ? new Date(baseFeed2.getTime() + (_pinBandFeeds_r ? (rtTOL_r + 0.5) * 3600000 : 15 * 60000))
            : new Date(baseFeed2.getTime() + 2 * 3600000);
          const refreshPeakMsForStretch_r = _starterRefeedTime
            ? _starterRefeedTime.getTime() + _adjPeakH_refresh_r * 3600000
            : null;
          // Round 62: mirrors Stage 1 (daytime builds first, night builds only when none has the starter ready).
          for (const _nightBuilds_r of (_deferred && manualFeed2Ref.current == null ? [false, true] : [null])) {
          if (_nightBuilds_r && candidates_r.some(c => c.sscore === 2 && candidateValid(c))) break;
          for (let t2 = ceilQuarterMs(searchStart2.getTime()); t2 <= searchEnd2.getTime(); t2 += 15 * 60000) {
            if (t2 <= nowMs_r) continue;
            if (_nightBuilds_r != null && deferredNightFeed(t2) !== _nightBuilds_r) continue;
            const peakT2 = new Date(_starterRefeedTime ? computeStarterPeakMs(t2, _refPeakForPreMix_r, adjPeakH_r) : futureFeedPeakMs(t2, _refPeakForPreMix_r, adjPeakH_r, troughH_r, ratioMult_r));
            const mHBF2  = (bakeMs - peakT2.getTime()) / 3600000;
            if (mHBF2 < sweetToHBF - 4 || mHBF2 > sweetFromHBF + 4) continue;
            if (inBlockerMs(t2)) continue;
            if (refreshPeakMsForStretch_r != null) {
              const _gp = (t2 - refreshPeakMsForStretch_r) / 3600000;
              const _me = adjPeakH_r * 0.5;
              if (_gp < -_me || _gp > 6) continue;
            }
            // Near-peak mix offsets — mirrors the Stage-1 t2 scan.
            const _peakSlotBad2r = inBlocker(mHBF2) || bakeMs - mHBF2 * 3600000 <= nowMs_r;
            const _mixOffsets2r = _pinBandFeeds_r ? [(targetMixTime!.getTime() - peakT2.getTime()) / 3600000]
              : _peakSlotBad2r ? [-1.5, -1, -0.5, 0.5, 1, 1.5, 2, 2.5, 3] : [0];
            for (const _offH2r of _mixOffsets2r) {
              const _mixMsC2r  = peakT2.getTime() + _offH2r * 3600000;
              const _mixHBFC2r = (bakeMs - _mixMsC2r) / 3600000;
              if (_mixMsC2r <= nowMs_r) continue;
              if (inBlocker(_mixHBFC2r)) continue;
              const ss2 = starterScore_r(_mixHBFC2r, mHBF2);
              if (ss2 === 0) continue;
              if (!riseCompleteEnough(_mixHBFC2r, mHBF2, t2)) continue;
              const sc2 = combinedScore_r(_mixHBFC2r, mHBF2, t2, true);
              pushCand_r({
                mixHBF: _mixHBFC2r, peakHBF: mHBF2, feedMs: t2,
                usingPeak2: false, feed2Ms: t2,
                score: sc2 - Math.abs(_offH2r) * 2, sscore: ss2,
                isFutureFeedPath: true,
              });
            }
          }
          }
        }

        // Refresh + future-feed (declining/depleted, RT) — mirrors the main
        // solver: nBridge loop over [0,1,2] to close the 6–24h dead zone
        // between a single refresh peak and pre-mix.
        if (
          planningMode === 'last_fed' && lastFedTime &&
          (starterLocation === 'rt'
            || (starterLocation === 'fridge' && _starterRefeedTime !== null)) &&
          (Date.now() - lastFedTime.getTime()) / 3600000 > adjPeakH_r
          && !_deferred
        ) {
          const nowMs3 = Date.now();
          const refreshSpacingH_bridge_r = Math.max(6, adjPeakH_r * 1.25);
          // Same anchoring as the main solver: the shown primary refresh, and
          // a first bridge no earlier than that refresh's peak.
          const primaryRefreshMs_r = ceilQuarterMs(Math.max(nowMs3, _starterRefeedTime?.getTime() ?? nowMs3));
          const firstBridgeGapH_r = Math.max(refreshSpacingH_bridge_r, _adjPeakH_refresh_r);
          for (let nBridge = 0; nBridge <= 2; nBridge++) {
            const refreshMs = primaryRefreshMs_r;
            if (isBlockedActionMs(refreshMs)) break;
            const bridges_r: number[] = [];
            for (let i = 1; i <= nBridge; i++) {
              bridges_r.push(ceilQuarterMs(primaryRefreshMs_r + (firstBridgeGapH_r + (i - 1) * refreshSpacingH_bridge_r) * 3600000));
            }
            const finalRefreshMs_r     = bridges_r.length ? bridges_r[bridges_r.length - 1] : primaryRefreshMs_r;
            const finalRefreshPeakMs_r = finalRefreshMs_r + _adjPeakH_refresh_r * 3600000;
            let bridgesOk = true;
            for (const br of bridges_r) {
              if (inBlockerMs(br)) { bridgesOk = false; break; }
            }
            if (!bridgesOk) continue;
            const earliestPreMixMs = finalRefreshPeakMs_r - 12 * 3600000;
            const baseFeed3 = targetMixTime
              ? new Date(targetMixTime.getTime() - adjPeakH_r * 3600000)
              : null;
            const searchStart3 = baseFeed3
              ? new Date(baseFeed3.getTime() - 15 * 60000)
              : new Date(finalRefreshPeakMs_r - 12 * 3600000);
            const searchEnd3 = baseFeed3
              ? new Date(baseFeed3.getTime() + 15 * 60000)
              : new Date(finalRefreshPeakMs_r + 12 * 3600000);
            const minFeedGapH_r = Math.max(6, adjPeakH_r * 0.75);
            for (let t3 = ceilQuarterMs(Math.max(searchStart3.getTime(), earliestPreMixMs)); t3 <= searchEnd3.getTime(); t3 += 15 * 60000) {
              if (t3 <= nowMs_r) continue;
              // Pre-mix must be ≥ minFeedGapH after the final bridge — mirrors
              // the main solver's spacing rule.
              if (t3 - finalRefreshMs_r < minFeedGapH_r * 3600000) continue;
              const peakT3 = new Date(computeStarterPeakMs(t3, _refPeakForPreMix_r, adjPeakH_r));
              const mHBF3  = (bakeMs - peakT3.getTime()) / 3600000;
              if (mHBF3 < sweetToHBF - 4 || mHBF3 > sweetFromHBF + 4) continue;
              if (inBlockerMs(t3)) continue;
              const _gp3 = (t3 - finalRefreshPeakMs_r) / 3600000;
              const _me3 = adjPeakH_r * 0.5;
              if (_gp3 < -_me3 || _gp3 > 6) continue;
              // Near-peak mix offsets — mirrors the Stage-1 t3 scan.
              const _peakSlotBad3r = inBlocker(mHBF3) || bakeMs - mHBF3 * 3600000 <= nowMs_r;
              const _mixOffsets3r = _peakSlotBad3r ? [-1.5, -1, -0.5, 0.5, 1, 1.5, 2, 2.5, 3] : [0];
              const bridgeCost = nBridge * 8;
              for (const _offH3r of _mixOffsets3r) {
                const _mixMsC3r  = peakT3.getTime() + _offH3r * 3600000;
                const _mixHBFC3r = (bakeMs - _mixMsC3r) / 3600000;
                if (_mixMsC3r <= nowMs_r) continue;
                if (inBlocker(_mixHBFC3r)) continue;
                const ss3 = starterScore_r(_mixHBFC3r, mHBF3);
                if (ss3 === 0) continue;
                if (!riseCompleteEnough(_mixHBFC3r, mHBF3, t3)) continue;
                const sc3 = combinedScore_r(_mixHBFC3r, mHBF3, t3, true);
                pushCand_r({
                  mixHBF: _mixHBFC3r, peakHBF: mHBF3, feedMs: t3,
                  usingPeak2: false, feed2Ms: t3,
                  score: sc3 + 12 - bridgeCost - Math.abs(_offH3r) * 2, sscore: ss3,
                  isFutureFeedPath: true,
                  bridgeRefreshMs: bridges_r.length > 0 ? [...bridges_r] : undefined,
                });
              }
            }
          }
        }

        if (candidates_r.length === 0) {
          return { allClear: false, bestScore: 0, windowTooShort: false, green: false };
        }
        candidates_r.sort((a, b) => b.score - a.score);

        let bestR = candidates_r[0];
        let foundValidR = false;
        for (const cand of candidates_r) {
          // Per-ratio candidates carry their own actionTimesMs (populated by
          // pushCand_r at gen time). candidateValid reads cand.actionTimesMs
          // directly — no params needed.
          if (candidateValid(cand)) {
            bestR = cand;
            foundValidR = true;
            break;
          }
        }
        // Green mirrors Stage 1's _starterPillState: starter at peak at mix,
        // plan executable, and mix not too far down the declining side.
        const _pastPeakH_r = bestR.peakHBF - bestR.mixHBF;
        const _greenCeil_r = Math.min(TOL_r, Math.max(1.0, adjPeakH_r * 0.4));
        return { allClear: foundValidR, bestScore: bestR.score, windowTooShort: false,
                 green: foundValidR && bestR.sscore === 2 && _pastPeakH_r <= _greenCeil_r };
      };

      // Search: try every ratio, pick by priority:
      //   1) ratios that clear all blockers beat those that don't
      //   2) within same clear-state, higher combinedScore wins
      //   3) tie within RATIO_IMPROVE_THRESHOLD → prefer ratio closer to baker's usual
      const RATIOS_ARR: (1 | 2 | 4 | 5 | 10)[] = [1, 2, 4, 5, 10];
      const RATIO_IMPROVE_THRESHOLD = 18;
      let chosenRatio: 1 | 2 | 4 | 5 | 10 = lastFeedRatio;
      let chosenEval = evaluatePlanForRatio(lastFeedRatio);
      for (const rr of RATIOS_ARR) {
        if (rr === lastFeedRatio) continue;
        const cand = evaluatePlanForRatio(rr);
        const clearsWhenBaseDoesnt = cand.allClear && !chosenEval.allClear;
        const sameClearState = cand.allClear === chosenEval.allClear && !cand.windowTooShort && !chosenEval.windowTooShort;
        const betterScore = sameClearState && cand.bestScore > chosenEval.bestScore + RATIO_IMPROVE_THRESHOLD;
        const tie = sameClearState && Math.abs(cand.bestScore - chosenEval.bestScore) <= RATIO_IMPROVE_THRESHOLD;
        const closerToUsual = Math.abs(Math.log(rr) - Math.log(lastFeedRatio))
                           < Math.abs(Math.log(chosenRatio) - Math.log(lastFeedRatio));
        // Green tier sits between clear-state and raw score: a ratio whose
        // plan puts the starter at peak at mix beats one that doesn't,
        // regardless of the 18-pt threshold — and never regress from green.
        const greenRegression   = chosenEval.green && !cand.green;
        const greenWhenBaseIsnt = sameClearState && cand.green && !chosenEval.green;
        if (!greenRegression && (clearsWhenBaseDoesnt || greenWhenBaseIsnt || betterScore
            || (tie && closerToUsual && cand.green === chosenEval.green))) {
          chosenEval = cand;
          chosenRatio = rr;
        }
      }
      // ALWAYS emit the chosen ratio — even when it equals lastFeedRatio.
      // Emitting only on a delta made the applied ratio a one-way ratchet:
      // once auto-apply set nextFeedRatio to a recommendation, a later solve
      // whose best ratio was back at baseline emitted null, the effect did
      // nothing, and the stale ratio silently kept steering every plan
      // (live hysteresis: blocker off → ratio 2 applied → blocker back on →
      // single-feed plan persisted at ratio 2).
      _recommendedNextFeedRatio = chosenRatio;
    }
    // A probe solved at a chosen last-feed ratio recommends that ratio, so the
    // committed plan and the applied ratio agree (searchStarterCandidate).
    if (probeRatioRef.current != null) _recommendedNextFeedRatio = probeRatioRef.current;
    // Round 62 (night rule): a solve whose winner the night guard replaced recommends main's ratio.
    else if (_guardRatio != null && ratioMode === 'recommend') _recommendedNextFeedRatio = _guardRatio;

    buildAndSetResult();
  }

  // The solver reruns inside applyAndUpdate; by the time pendingStart settles
  // we can say whether the blockers moved it, and by how much.
  useEffect(() => {
    const rec = blockerMoveRef.current;
    if (!rec) return;
    blockerMoveRef.current = null;
    const deltaMin = Math.round((pendingStart.getTime() - rec.prevStart) / 60000);
    if (Math.abs(deltaMin) < 15) return;
    const at = fmtCardDT(pendingStart,isFr);
    const earlier = deltaMin < 0;
    setMovedNote(isFr
      ? `Pétrissage ${earlier ? 'avancé' : 'repoussé'} à ${at} — il tombait dans une plage bloquée.`
      : `Mix moved ${earlier ? 'earlier' : 'later'}, to ${at} — it fell inside a blocked window.`);
  }, [pendingStart, isFr]);

  // ── Handlers ─────────────────────────────────

  // Apply a suggested clear time from a busy-conflict note. One edit at a
  // time: this IS the baker's edit, so it flips the eyebrow and shows Reset.
  function applySuggestedTime(id: string, at: Date) {
    setAppliedSuggestion({ id, from: (id === 'mix' ? pendingStart : pendingEatTime).getTime() });
    commitRowTime(id, at);
  }

  function undoSuggestedTime() {
    const prev = appliedSuggestion;
    setAppliedSuggestion(null);
    if (!prev) return;
    commitRowTime(prev.id, new Date(prev.from));
  }

  // Commit a new time for one plan-list row. Accepts a Date or the raw
  // datetime-local string from the inline picker.
  function commitRowTime(id: string | null, value: Date | string) {
    if (!id) return;
    const at = typeof value === 'string' ? new Date(value) : value;
    if (isNaN(at.getTime())) return;
    hasManuallyDragged.current = true;
    setHasDragged(true);
    ratioApplyHistoryRef.current.length = 0;
    if (id === 'bake') {
      setPendingEatTime(at);
      setEatTimeSet(true);
      onChange(pendingStart, at, blocks, isSourdough ? undefined : {preservePlan:true});
      if (isSourdough) findOptimalPositionSourdough(at, undefined, localBlocks);
      return;
    }
    if (id === 'mix') {
      if ((pendingEatTime.getTime() - at.getTime()) / 3600000 < 0.5) return;
      setPendingStart(at);
      setRecommendedHBF(null);
      if (isSourdough) {
        setMixOverride(true);
        manualMixRef.current = at.getTime();
      }
      onChange(at, pendingEatTime, blocks, isSourdough ? undefined : {preservePlan:true});
      if (isSourdough) findOptimalPositionSourdough(pendingEatTime, at);
      return;
    }
    if (id === 'pref') {
      const newPrefOffsetH = (pendingStart.getTime() - at.getTime()) / 3600000;
      if (newPrefOffsetH >= 0) {
        setPrefOffsetH(newPrefOffsetH);
        onPrefOffsetChange?.(newPrefOffsetH);
      }
      return;
    }
    if (id.startsWith('ev:') && isSourdough) {
      // Starter feeds go through the same pin the drag path uses — never
      // rewrite lastFedTime, which survived Reset and made the original
      // recommendation unreachable (sweep run 1: reset:Next Feed DIVERGED).
      const step = 15 * 60000;
      const t = Math.round(at.getTime() / step) * step;
      manualRefreshRef.current = t;
      findOptimalPositionSourdough(pendingEatTime, undefined, localBlocks);
    }
  }

  // Reset — restores the recommended plan and clears every baker override.
  // Shared by the chart's Reset (custom mode) and the pill (simple mode).
  // Explicit missed-feed recovery must survive remount/reload and must never
  // treat an elapsed planned mix as a completed action.
  useEffect(()=>{
    if(!isSourdough||!replanRequested||!eatTimeSet||startTimeInPast)return;
    const timer=setTimeout(()=>{
      resumeFrozenRef.current=false;
      replanCurrentSchedule(solverBlocksRef.current,{},true);
    },180);
    return()=>clearTimeout(timer);
  },[isSourdough,replanRequested,eatTimeSet]);

  function resetToRecommendation() {
    setEditBoundaryMessage(null);hasManuallyDragged.current=false;setHasDragged(false);
    setStarterPins(null);setEditingRow(null);setEditingEnabled(false);setEditBaseTimes(null);
    setKeyAdjusted(false);keyBaselineRef.current=null;draftOverridesRef.current={};
    setAppliedSuggestion(null);setFocusRow(null);setUnkeptPin(null);
    manualRefreshRef.current=null;manualFeed2Ref.current=null;manualMixRef.current=null;
    rememberOverrides({});ratioApplyHistoryRef.current.length=0;
    // Round 113 (R1): after a recorded poolish or biga the remaining times are the ones its record gave, whatever was moved
    // since. The search aimed at the style's own hours, and refused every plan for a preferment made late.
    const rest=!isSourdough&&remainingRule?remainingRule(pendingEatTime):null;
    if(rest&&execution){
      const start=new Date(rest.mix),bake=new Date(rest.bake),offset=(rest.mix-execution.actualAt)/3600000;
      acceptedBakeRef.current=rest.bake;
      setPendingStart(start);setPendingEatTime(bake);setPrefOffsetH(offset);onPrefOffsetChange?.(offset);setSearchFailed(false);
      setPickerDate(`${bake.getFullYear()}-${String(bake.getMonth()+1).padStart(2,'0')}-${String(bake.getDate()).padStart(2,'0')}`);setPickerHour(bake.getHours());setPickerMinute(bake.getMinutes());
      onChange(start,bake,solverBlocksRef.current,{preservePlan:true,timingOverrides:{},prefOffsetHours:offset});
      return;
    }
    // Current blockers and method are retained; Reset never restores an old plan.
    replanCurrentSchedule(solverBlocksRef.current,{},true);
  }

  function adjustStart(deltaH: number) {
    const d = new Date(pendingStart.getTime() + deltaH * 3600000);
    setPendingStart(d);
    onChange(d, pendingEatTime, blocks);
  }

  function applyAndUpdate(proposedBlocks: AvailabilityBlock[], regenerated=false) {
    const newBlocks=chronologicalBlocks(proposedBlocks);
    // A new user constraint starts a new solve, not a runaway notification
    // loop from the previous one (also valid when the planning clock is frozen).
    solverNotifyBudgetRef.current={t:Date.now(),n:0};
    setMovedNote(null);setBlockerNote(null);ratioApplyHistoryRef.current.length=0;
    setStarterPins(null);setEditingRow(null);setEditingEnabled(false);setEditBaseTimes(null);draftOverridesRef.current={};
    const previousBlocks=solverBlocksRef.current;
    // Presets regenerated for a moved bake are not a busy time the baker removed: an entered amount's plan takes
    // `entryPlan` on this replan too (it had taken the search's plan, then entryPlan's a tick later: two plans for the
    // same inputs, the first saved for a moment). Automatic and sourdough plans keep the removal rule as before.
    const removingOnly=!(regenerated&&entryNightRuleOn()) && newBlocks.length<previousBlocks.length && newBlocks.every(next=>previousBlocks.some(old=>
      +old.from===+next.from && +old.to===+next.to && old.label===next.label && old.fridgeRemoval===next.fridgeRemoval));
    solverBlocksRef.current=newBlocks;setLocalBlocks(newBlocks);
    // Recompute automatic recommendations for the new availability, rather
    // than retaining a valid repair from a blocker that has since been removed.
    // Explicit baker choices still constrain the search; this is not Reset.
    replanCurrentSchedule(newBlocks,manualTimesRef.current,true,removingOnly);
  }

  // Work hours are the baker's: editable in place, remembered for the next bake (17 Nov retention review).
  function setWorkHours(from:string,to:string) {
    if(!/^\d\d:\d\d$/.test(from)||!/^\d\d:\d\d$/.test(to)||from===to)return;
    const previous=loadProfile()?.blockers ?? DEFAULT_BLOCKERS;
    updateProfile({blockers:{...previous,work:{...previous.work,enabled:true,from,to}}});
    const days=recurringBlockEntries('work',{enabled:true,from,to},blockerWindowStart,pendingEatTime);
    applyAndUpdate([..._effectiveBlocks.filter(b=>!b.label.startsWith('Work · ')),...days.map(d=>({from:d.blockStart,to:d.blockEnd,label:d.label}))]);
  }
  // Sleep hours are the baker's too (round 31, A2), edited like the weekday hours.
  function setSleepHours(from:string,to:string) {
    if(!/^\d\d:\d\d$/.test(from)||!/^\d\d:\d\d$/.test(to)||from===to)return;
    const previous=loadProfile()?.blockers ?? DEFAULT_BLOCKERS;
    updateProfile({blockers:{...previous,sleep:{...previous.sleep,enabled:true,from,to}}});
    setPresetTick(n=>n+1);
    const days=recurringBlockEntries('sleep',{enabled:true,from,to},blockerWindowStart,pendingEatTime);
    applyAndUpdate([..._effectiveBlocks.filter(b=>!b.label.endsWith(' night')),...days.map(d=>({from:d.blockStart,to:d.blockEnd,label:d.label}))]);
  }
  // The weekday question, asked once (round 31, A2): Yes applies the weekday daytimes and keeps them for later bakes;
  // either answer is remembered and never asked again.
  function answerWeekday(yes:boolean) {
    const previous=loadProfile()?.blockers ?? DEFAULT_BLOCKERS;
    updateProfile({weekdayAsked:true,blockers:{...previous,work:{...previous.work,enabled:yes}}});
    setWeekdayAnswered(true);
    if(yes&&!isWorkActive)applyAndUpdate([..._effectiveBlocks,...workdays.map(d=>({from:d.blockStart,to:d.blockEnd,label:d.label}))]);
  }
  function toggleWork() {
    setWorkHoursOpen(!isWorkActive);
    rememberPreset('work',!isWorkActive);
    const newBlocks = isWorkActive
      ? _effectiveBlocks.filter(b => !b.label.startsWith('Work · '))
      : [..._effectiveBlocks, ...workdays.map(d => ({ from: d.blockStart, to: d.blockEnd, label: d.label }))];
    applyAndUpdate(newBlocks);
  }

  // Night preset labels are `<Weekday> night`. Match the suffix, not membership
  // of the current `nights` array — the same predicate the regeneration effect
  // already uses, and the mirror of toggleWork's `startsWith('Work · ')`.
  //
  // Membership was the asymmetry that made Nights fail the round-trip while
  // Weekdays passed: a night added under one window is not in `nights` after
  // the window moves, so OFF left it in place AND isAnyNightActive() reported
  // false — the chip read off while that block was still constraining the
  // solver.
  function isAnyNightActive(): boolean {
    return _effectiveBlocks.some(b => b.label.endsWith(' night'));
  }

  function toggleAllNights() {
    const currentBlocks = solverBlocksRef.current;
    rememberPreset('sleep',!currentBlocks.some(b=>b.label.endsWith(' night')));
    const withoutNights = currentBlocks.filter(b => !b.label.endsWith(' night'));
    const newBlocks = currentBlocks.some(b => b.label.endsWith(' night'))
      ? withoutNights
      : [...withoutNights, ...nights.map(n => ({ from: n.blockStart, to: n.blockEnd, label: n.label }))];
    applyAndUpdate(newBlocks);
  }

  function removeBlock(block: AvailabilityBlock) {
    // The baker's own busy times live on the person (round 27, H4): removing one removes it for every bake; a
    // repeating one goes with all its days.
    const custom = loadCustomBusy();
    const repeating = custom.find(c => c.repeat !== 'once' && c.label === block.label);
    const kept = custom.filter(c => repeating ? c !== repeating
      : !(c.repeat === 'once' && c.label === block.label && +new Date(c.from) === +block.from && +new Date(c.to) === +block.to));
    if (kept.length !== custom.length) saveCustomBusy(kept);
    applyAndUpdate(_effectiveBlocks.filter(b => repeating ? b.label !== block.label : !(+b.from===+block.from&&+b.to===+block.to&&b.label===block.label)));
  }

  function addCustomBlock() {
    // The name is optional (round 31, A2): an unnamed one-off is "the time you set aside"; an unnamed repeating time
    // is named by its days and hours, which keeps it one entry.
    const ownDays = customRepeat !== 'once' && customDays.join() !== (customRepeat === 'daily' ? [0, 1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5]).join();
    const label = customLabel.trim() || (customRepeat === 'once' ? '' : `${ownDays ? daysWords(customDays, isFr) : customRepeat === 'daily' ? (isFr ? 'Tous les jours' : 'Every day') : (isFr ? 'En semaine' : 'Weekdays')} ${customFrom}–${customTo}`);
    const id = `busy_${Date.now().toString(36)}`;
    if (customRepeat === 'once') {
      const from = new Date(customFrom);
      const to   = new Date(customTo);
      if (isNaN(from.getTime()) || isNaN(to.getTime()) || to <= from) return;
      saveCustomBusy([...loadCustomBusy(), { id, label, repeat: 'once', from: customFrom, to: customTo }]);
      applyAndUpdate([..._effectiveBlocks, { from, to, label }]);
    } else {
      if (!/^\d\d:\d\d$/.test(customFrom) || !/^\d\d:\d\d$/.test(customTo) || customFrom === customTo) return;
      if (!customDays.length) return;
      const defaultDays = customRepeat === 'daily' ? [0, 1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5];
      const entry: CustomBusyTime = { id, label, repeat: customRepeat, from: customFrom, to: customTo, ...(customDays.join() !== defaultDays.join() ? { days: customDays } : {}) };
      // One name, one repeating time: a new one under the same name replaces it.
      saveCustomBusy([...loadCustomBusy().filter(c => !(c.repeat !== 'once' && c.label === label)), entry]);
      applyAndUpdate([..._effectiveBlocks.filter(b => b.label !== label), ...customBlocksForBake(blockerWindowStart, pendingEatTime, [entry])]);
    }
    setCustomLabel(''); setCustomFrom(''); setCustomTo(''); setCustomRepeat('once'); setCustomDays([1, 2, 3, 4, 5]);
    setShowCustom(false);
  }

  const customReady = !!customFrom && !!customTo
    && (customRepeat === 'once' ? new Date(customTo) > new Date(customFrom) : customFrom !== customTo);
  const repeatingCustom = loadCustomBusy().filter(c => c.repeat !== 'once');

  // ── Shared sub-components ─────────────────────
  const continueBtnStyle: React.CSSProperties = {
    marginTop: '16px', width: '100%', padding: '16px 24px',
    border: 'none', borderRadius: '16px',
    background: 'var(--terra)', color: '#fff',
    fontFamily: 'var(--font-ui)', fontSize: '17px', fontWeight: 700,
    cursor: 'pointer',
    boxShadow: '0 3px 10px rgba(107, 68, 35,0.25)',
    letterSpacing: '.01em',
  };

  // ── Unified render (bake time always visible) ─
  const { scenario } = suggestion;
  const startInvalid = startComputed && pendingStart >= pendingEatTime;
  const bulkConflict = schedule?.bulkConflict ?? null;
  // These are planning windows supplied by the existing engine, not a new
  // maturity model. In particular, a missing sourdough solve is unknown.
  const eveningPlan = (start: Date, bake: Date, blocks: AvailabilityBlock[]) => styleKey === 'brioche' && !isSourdough && prefermentType === 'none'
    && +bake - +start > ENRICHED_OVERNIGHT_MAX_H * 3600000
    && !!buildSchedule(start, bake, blocks, kitchenTemp, preheatMin, mixerType, styleKey, numItems, mixingBatches, false, 1, exitLeadMin, planLadder).eveningShaped;
  const commercialReadinessBounds = yeastTiming ? {from:yeastTiming.from,to:yeastTiming.to} : commercialReadinessWindow({
    ...(STYLE_FERM_DEFAULTS[styleKey ?? ''] ?? FERM_FALLBACK), styleKey, busy: prefermentType === 'none' && localBlocks.length > 0, evening: eveningPlan(pendingStart, pendingEatTime, localBlocks), flourStrength,
    kitchenTemp, preheatMin, totalWindowH: (pendingEatTime.getTime() - (completedMixAt??(execution?.method==='none'?execution.actualAt:Date.now()))) / 3600000,
  });
  const readinessFromH = isSourdough ? solverResult?.sourdoughSweetFrom ?? null : commercialReadinessBounds?.from ?? null;
  const readinessToH = isSourdough ? solverResult?.sourdoughSweetTo ?? null : commercialReadinessBounds?.to ?? null;
  const readinessUnsupported = ['brioche', 'pain_mie', 'pain_viennois'].includes(styleKey ?? '')
    && (isSourdough || prefermentType !== 'none');
  const readinessWindowValid = readinessFromH !== null && readinessToH !== null
    && Number.isFinite(readinessFromH) && Number.isFinite(readinessToH)
    && readinessFromH > readinessToH && readinessToH >= 0
    && !!STYLE_FERM_DEFAULTS[styleKey ?? '']
    && !readinessUnsupported && (!isSourdough || renderSweetFrom > renderSweetTo);
  const readinessWindowFrom = readinessWindowValid
    ? new Date(pendingEatTime.getTime() - readinessFromH! * 3600000) : null;
  const readinessWindowTo = readinessWindowValid
    ? new Date(pendingEatTime.getTime() - readinessToH! * 3600000) : null;
  const readinessNow = Date.now();
  // Preserve every explicit block and extend enabled recurring presets through
  // the repair search horizon. Later candidates must not escape future nights.
  type StarterPins = {mix:number|null;feed:number|null;refresh:number|null};
  // The take-out of a starter kept in the fridge before its first feed is one of the plan's steps (round 29, H3).
  const starterTakeOut={inFridge:isSourdough&&starterLocation==='fridge'&&planningMode==='last_fed',warmupH:getStarterFridgeWarmupH(kitchenTemp)};
  /** One read-only candidate check for the automatic search and slider probes. */
  function evaluateStarterCandidate(pins:StarterPins,candidateBlocks:AvailabilityBlock[]=solverBlocksRef.current,expectedEvents?:StarterEvent[],preserveStorage=true,committedResult?:SourdoughSolverResult,candidateBake:Date=pendingEatTime) {
    const checked=evaluateStarterCandidateRevival(pins,candidateBlocks,expectedEvents,preserveStorage,committedResult,candidateBake);
    // A displayed plan whose revival feed was timed from its pre-mix feed (eveningRevival) re-derives
    // only from that feed: a remounted picker judges it with that start, and the displayed events must
    // still match exactly (expectedEvents), so any other plan is judged as before.
    if(checked.valid||!expectedEvents||committedResult||completedMixAt!==undefined||probeRevivalAtRef.current!=null
      ||planningMode!=='last_fed'||starterLocation!=='fridge')return checked;
    const now=Date.now();
    const first=expectedEvents.filter(e=>(e.kind==='refresh'||e.kind==='intermediate_refresh')&&!e.historicalStorage&&+e.time>=now).sort((a,b)=>+a.time-+b.time)[0];
    if(!first||expectedEvents.some(e=>(e.kind==='fridge_in'||e.kind==='fridge_out')&&+e.time>=now&&!e.historicalStorage))return checked;
    probeRevivalAtRef.current=+first.time;
    try{const retry=evaluateStarterCandidateOnce(pins,candidateBlocks,expectedEvents,preserveStorage,committedResult,candidateBake);return retry.valid?retry:checked;}
    finally{probeRevivalAtRef.current=null;}
  }

  function evaluateStarterCandidateRevival(pins:StarterPins,candidateBlocks:AvailabilityBlock[],expectedEvents:StarterEvent[]|undefined,preserveStorage:boolean,committedResult:SourdoughSolverResult|undefined,candidateBake:Date) {
    const checked=evaluateStarterCandidateOnce(pins,candidateBlocks,expectedEvents,preserveStorage,committedResult,candidateBake);
    // Fridge revival at a fixed mix: when the bake-relative revival start finds no plan,
    // retry once with the revival started from this mix (deriveStarterPeakTime, fromMix).
    if(!revivalRetryRef.current||checked.valid||committedResult||completedMixAt!==undefined||probeRevivalFromMixRef.current||pins.mix===null||!candidateBlocks.length
      ||planningMode!=='last_fed'||starterLocation!=='fridge'||lastFedAge===null||revivalCycles(lastFedAge,starterMature,tang)<1)return checked;
    probeRevivalFromMixRef.current=true;
    try{const retry=evaluateStarterCandidateOnce(pins,candidateBlocks,expectedEvents,preserveStorage,committedResult,candidateBake);return retry.valid?retry:checked;}
    finally{probeRevivalFromMixRef.current=false;}
  }

  function evaluateStarterCandidateOnce(pins:StarterPins,candidateBlocks:AvailabilityBlock[],expectedEvents:StarterEvent[]|undefined,preserveStorage:boolean,committedResult:SourdoughSolverResult|undefined,candidateBake:Date) {
    const hour=3600000,now=Date.now();
    if(completedMixAt!==undefined){
      // Mixing is a recorded start, not a future starter-plan candidate. Keep
      // the current target and recipe; validate all remaining hands-on steps.
      const start=new Date(completedMixAt);
      const probe:StarterProbe={...pins,result:solverResult,start,effects:[]};
      const anchorsKept=(pins.mix===null||pins.mix===completedMixAt)&&eatTime!==null&&+candidateBake===+eatTime;
      const validation=assessScheduleDraft({planLadder,starterFactor:solverBulkFactor(),isSourdough,start,bake:candidateBake,from:readinessWindowFrom??new Date(+candidateBake-renderSweetFrom*hour),to:readinessWindowTo??new Date(+candidateBake-renderSweetTo*hour),completedMixAt,
        blocks:candidateBlocks,kitchenTemp,preheatMin,preheatExtraMin,mixerType,styleKey,numItems,mixingBatches,now,methodValid:anchorsKept});
      const valid=validation.valid;
      const message=valid?null:!anchorsKept?(isFr?'Le pétrissage a commencé. Conservez les horaires de cette pâte.':'Mixing has started. Keep this dough’s existing times.'):
        validation.reason==='busy'?(isFr?'Une étape restante tombe pendant vos indisponibilités.':'A remaining step falls during your unavailable hours.'):
        (isFr?'Vérifiez les étapes restantes de cette pâte.':'Review the remaining steps for this dough.');
      return {probe,valid,message,validation};
    }
    const probe:StarterProbe={...pins,result:null,start:new Date(pins.mix??+pendingStart),effects:[]};
    // Null means automatic: passing pendingStart here accidentally pins the
    // automatic search to the previous recommendation after blockers change.
    if(committedResult)probe.result=committedResult;
    else findOptimalPositionSourdough(candidateBake,pins.mix===null?undefined:new Date(pins.mix),candidateBlocks,probe);
    const result=probe.result;
    const events=result?.starterEvents??[];
    const actions=events.filter(e=>e.kind!=='last_fed'&&e.kind!=='known_peak'&&!e.historicalStorage);
    const requestedFeed=pins.feed===null||actions.some(e=>e.kind==='pre_mix'&&+e.time===pins.feed);
    const requestedRefresh=pins.refresh===null||actions.some(e=>e.kind==='refresh'&&+e.time===pins.refresh);
    const pinKept=(pins.mix===null||+probe.start===pins.mix)&&requestedFeed&&requestedRefresh;
    const coldPattern=(items:StarterEvent[])=>JSON.stringify(items.filter(e=>+e.time>=now&&(e.kind==='fridge_in'||e.kind==='fridge_out')).map(e=>e.kind));
    const storageKept=!preserveStorage||!displayStarterEvents.length||coldPattern(displayStarterEvents)===coldPattern(events);
    const eventSignature=(items:StarterEvent[])=>JSON.stringify(items.map(e=>[e.kind,+e.time]).sort((a,b)=>String(a).localeCompare(String(b))));
    // Current-plan feedback must validate precisely the events being displayed,
    // not a fresh hidden recommendation at the same mixing time.
    const displayedPlanKept=expectedEvents===undefined||eventSignature(expectedEvents)===eventSignature(events);
    // Only user observations are facts. A scheduled feed or fridge action
    // does not become immutable merely because its time passed.
    const history=displayStarterEvents.filter(e=>+e.time<now&&(
      (e.kind==='last_fed' && lastFedTime && +e.time===+lastFedTime) ||
      (e.kind==='known_peak' && knownPeakTime && +e.time===+knownPeakTime)));
    const historyKept=history.every(old=>events.some(e=>e.kind===old.kind&&+e.time===+old.time));
    const orderedActions=actions.every(e=>+e.time<=+probe.start);
    // Round 125 (Diego, a dead end): "feed now" is still now a few minutes later. A plan offered with a feed at 7:25pm was
    // refused by its own check at 7:26pm, for ever.
    const since=now-15*60000;
    const noNewPastActions=actions.every(e=>+e.time>=since||history.some(old=>old.kind===e.kind&&+old.time===+e.time));
    const peakOK=planningMode==='know_peak'
      ?!!result?.peakTime&&knownPeakMixUsable(probe.start,result.peakTime,result.adjPeakHValue??getPrefPeakH_RT('sourdough',kitchenTemp,styleKey))
      :result?.starterPillState==='green'&&!result.planConstrained
        // Round 149: a dough on the second feed itself, in the ready hours shown (half a quarter hour for the grid).
        &&(events.some(e=>['refresh','intermediate_refresh','pre_mix'].includes(e.kind)&&+e.time>+(lastFedTime??0)&&+e.time<+probe.start)||[0,450000,-450000].some(ms=>secondFeedReady(+probe.start+ms)));
    const bounds={from:result?.sourdoughSweetFrom!=null?new Date(+candidateBake-result.sourdoughSweetFrom*hour):null,to:result?.sourdoughSweetTo!=null?new Date(+candidateBake-result.sourdoughSweetTo*hour):null};
    const validation=assessScheduleDraft({planLadder,starterFactor:solverBulkFactor(),isSourdough,start:probe.start,bake:candidateBake,...bounds,blocks:candidateBlocks,kitchenTemp,preheatMin,preheatExtraMin,mixerType,styleKey,numItems,mixingBatches,now:since,
      extraActions:starterHandsOnActions(events,since,starterTakeOut),
      methodValid:!!result&&!result.windowTooShort&&pinKept&&peakOK&&historyKept&&noNewPastActions&&orderedActions&&storageKept&&displayedPlanKept});
    const allBatchPeaksUsable=planningMode!=='know_peak'||!validation.schedule?.batchMixWindows||!!result?.peakTime&&validation.schedule.batchMixWindows.every(batch=>knownPeakMixUsable(batch.start,result.peakTime!,result.adjPeakHValue??getPrefPeakH_RT('sourdough',kitchenTemp,styleKey)));
    // Round 115: a preference pass (coolBulkPreferenceG) looks only for a plan that runs this share of its bulk.
    const enoughBulk=bulkShareFloorRef.current==null||!styleKey||!validation.schedule||warmBulkShare(validation.schedule,solverBulkFactor())>=bulkShareFloorRef.current-1e-6&&(!overnightRiseRef.current||overnightRise(validation.schedule));
    const valid=validation.valid&&allBatchPeaksUsable&&enoughBulk&&(!jarHolds||jarHolds(events,probe.start));
    const message=valid?null:isTimeBlocked(candidateBake,candidateBlocks)
      ?(isFr?'La cuisson tombe pendant une indisponibilité. Décalez la cuisson ou ajustez vos disponibilités.':'Your bake falls during an unavailable period. Change your baking time or availability.')
      // No plan at all is not "a past preparation moved" (its empty events only fail the history check; round 7 Task 4).
      :result&&(!historyKept||!noNewPastActions)||validation.reason==='date'
      ?(isFr?'Ce changement déplacerait une préparation passée. Choisissez un autre horaire.':'This change would move a past preparation. Choose another time.')
      :validation.schedule?.batchTimingConflict?(isFr?'La première pétrissée nécessite un rabat avant la fin des suivantes. Réduisez la quantité de cette fournée.':'The first batch needs a fold before all mixing finishes. Reduce the quantity of this bake.')
      :validation.reason==='busy'?(isFr?'Étape pendant une indisponibilité : ':'Step during unavailable hours: ')+(foldActionLabel(validation.conflict?.id??'',locale,mixingBatches) ?? (conflictNames[validation.conflict?.id??'']??['une étape','an action'])[isFr?0:1])+'.'
      :!pinKept?(isFr?'Ce rafraîchi ne conserve pas les horaires choisis. Revenez aux horaires recommandés pour les libérer.':'This feed cannot keep your chosen times. Return to recommended times to release them.')
      :!storageKept?(isFr?'Ce changement nécessite un autre passage au froid. Conservez le protocole ou choisissez un autre horaire.':'This change requires a different fridge step. Keep the protocol or choose another time.')
      :(!peakOK||!allBatchPeaksUsable)?starterPeakGuidance
      :!displayedPlanKept?(isFr?'Ces horaires nécessitent un nouveau calcul du plan du levain.':'These times need a fresh starter plan calculation.')
      :validation.reason==='range'?(isFr?'Ce pétrissage ne laisse pas une fermentation adaptée avant la cuisson fixée.':'This mixing time does not fit the fermentation window before your fixed bake.')
      :(isFr?'Aucun plan complet trouvé pour ces horaires. Essayez un autre créneau.':'No complete plan found for these times. Try another slot.');
    return {probe,valid,message,validation};
  }

  /** A plan kept after recorded feeds (keptStarterPlan) is judged as shown: its remaining starter steps and
   * dough steps against the busy times, the mix near the pre-mix feed's peak (the shared peak model), every
   * starter step before the mix. Re-deriving it from the starter answers gave another plan, so Change times
   * and Fine-tune read a kept plan as "no time" (18 Nov 2026 retention, Priya's late feed). */
  function validateKeptStarterPlan(candidateBlocks:AvailabilityBlock[]) {
    const hour=3600000,now=Date.now();
    const start=new Date(+pendingStart);
    const events=displayStarterEvents;
    const feed=events.find(e=>e.kind==='pre_mix'&&+e.time>=now);
    const refresh=events.find(e=>e.kind==='refresh'&&+e.time>=now);
    const probe:StarterProbe={mix:+start,feed:feed?+feed.time:null,refresh:refresh?+refresh.time:null,result:solverResult,start,effects:[]};
    const feeds=events.filter(e=>['refresh','intermediate_refresh','pre_mix','last_fed'].includes(e.kind)).sort((a,b)=>+a.time-+b.time);
    const preMix=[...feeds].reverse().find(e=>e.kind==='pre_mix'&&+e.time<=+start);
    const before=preMix?feeds.filter(e=>+e.time<+preMix.time).at(-1):undefined;
    const peakOK=!preMix?.bellPeakTime||mixNearPeak(+start,+preMix.bellPeakTime,preMixRiseH(+preMix.time,+preMix.bellPeakTime,before?+before.time:null));
    const actions=starterHandsOnActions(events,now,starterTakeOut);
    const ordered=actions.every(action=>+action.at<=+start);
    const judge=(at:number)=>assessScheduleDraft({planLadder,starterFactor:solverBulkFactor(),isSourdough,start,bake:pendingEatTime,from:readinessWindowFrom??new Date(+pendingEatTime-renderSweetFrom*hour),to:readinessWindowTo??new Date(+pendingEatTime-renderSweetTo*hour),
      blocks:candidateBlocks,kitchenTemp,preheatMin,preheatExtraMin,mixerType,styleKey,numItems,mixingBatches,now:at,extraActions:actions,methodValid:peakOK&&ordered&&events.length>0});
    let validation=judge(now);
    // Round 117 (W3): the recipe's own plan while its flour and water rest (the autolyse has begun, the starter goes in
    // later) still fits: that first step is under way, not a new step in the past. Two minutes into it the plan was
    // refused, and "The earliest you can start is 7:15pm: too late" stood beside that same 7:15pm plan.
    const begun=validation.schedule?.availabilityActions?.find(action=>action.id==='autolyse');
    if(!validation.valid&&validation.reason==='timing'&&begun&&+begun.at<now&&now<+start&&recipeGenerated&&+start===+startTime&&eatTime!=null&&+pendingEatTime===+eatTime)validation=judge(+begun.at);
    const valid=validation.valid;
    const message=valid?null:validation.reason==='busy'?(isFr?'Étape pendant une indisponibilité : ':'Step during unavailable hours: ')+(foldActionLabel(validation.conflict?.id??'',locale,mixingBatches) ?? (conflictNames[validation.conflict?.id??'']??['une étape','an action'])[isFr?0:1])+'.'
      :!peakOK?starterPeakGuidance:(isFr?'Aucun plan complet trouvé pour ces horaires. Essayez un autre créneau.':'No complete plan found for these times. Try another slot.');
    return {probe,valid,message,validation};
  }

  function validateCurrentStarterCandidate(candidateBlocks:AvailabilityBlock[]=solverBlocksRef.current) {
    if(keptStarterPlan&&completedMixAt===undefined&&!solverResult&&displayStarterEvents.length)return validateKeptStarterPlan(candidateBlocks);
    // The active agenda is already solved. Validate its actual hands-on events
    // against the current blocks without turning automatic feeds into user pins.
    // A recorded mix is the plan's mix, even when it was done earlier or later than planned: the
    // remaining steps are judged from it, never reported as "Mixing has started" (17 Nov 2026 retention).
    if(solverResult) return evaluateStarterCandidate({mix:completedMixAt??+pendingStart,feed:manualTimesRef.current.feed??null,refresh:manualTimesRef.current.refresh??null},
      candidateBlocks,displayStarterEvents,true,solverResult);
    const feed=displayStarterEvents.find(e=>e.kind==='pre_mix'&&+e.time>=Date.now());
    const refresh=displayStarterEvents.find(e=>e.kind==='refresh'&&+e.time>=Date.now());
    // A remounted picker (each Custom step mounts its own) has no solver result: re-derive
    // the displayed plan. A plan the fallback search found with the fridge revival started
    // from the mix (searchStarterCandidate pass B/C, raised levain %) re-derives only that
    // way; the retry runs only when the bake-relative revival fails, and the displayed events
    // must still match exactly (expectedEvents), so a plan the established search found is
    // judged as before (17 Nov 2026 retention: a raised plan read "no time" on Fine-tune).
    const previous=revivalRetryRef.current,previousHold=holdLaterRef.current,previousOne=oneFeedRef.current;
    revivalRetryRef.current=true;holdLaterRef.current=true;oneFeedRef.current=true;
    let derived:ReturnType<typeof evaluateStarterCandidate>;
    try{
      derived=evaluateStarterCandidate({mix:completedMixAt??+pendingStart,feed:feed?+feed.time:null,refresh:refresh?+refresh.time:null},candidateBlocks,displayStarterEvents);
      // Round 62: a counter starter's plan made with the deferral the other way (main's plan kept by the night rule, or
      // a deferred plan reopened once its mix is nearer) re-derives that way.
      // A re-derivation that cannot keep the shown mix (no candidate at it in that reading: the solver's far-horizon
      // fallback moves it) gives way to one that keeps it, valid or not, so a reload shows the plan it saved.
      if(!derived.valid&&planningMode==='last_fed'&&starterLocation==='rt'&&completedMixAt===undefined)for(const mode of ['off','on'] as const){
        const previousMode=deferModeRef.current;deferModeRef.current=mode;
        try{
          const retry=evaluateStarterCandidate({mix:+pendingStart,feed:feed?+feed.time:null,refresh:refresh?+refresh.time:null},candidateBlocks,displayStarterEvents);
          if(retry.valid){derived=retry;break;}
          if(+derived.probe.start!==+pendingStart&&+retry.probe.start===+pendingStart)derived=retry;
        }
        finally{deferModeRef.current=previousMode;}
      }
    }
    finally{revivalRetryRef.current=previous;holdLaterRef.current=previousHold;oneFeedRef.current=previousOne;}
    // A generated recipe's saved plan that the current model no longer re-derives (made before a model change:
    // Priya's levain, planned Tuesday, opened Thursday, round 7 Task 4) is judged as shown, as a plan kept after
    // recorded feeds is: its remaining steps against the busy times, the mix near the pre-mix feed's shown peak.
    // Only the plan as saved (its own mix and bake), only when it is valid so; a plan that re-derives is judged as before.
    if(!derived.valid&&recipeGenerated&&completedMixAt===undefined&&!execution&&savedStarterEvents.length&&displayStarterEvents.length
      &&+pendingStart===+startTime&&eatTime!=null&&+pendingEatTime===+eatTime){
      const asShown=validateKeptStarterPlan(candidateBlocks);
      if(asShown.valid)return asShown;
    }
    return derived;
  }

  /** Bounded fixed-bake search; the caller alone commits a validated result. */
  function* replanStarterG(candidateBlocks:AvailabilityBlock[],overrides:TimingOverrides,holdRatio=false):SearchWork<ReturnType<typeof evaluateStarterCandidate>|null> {
    if(startTimeInPast||resumeFrozenRef.current||+pendingEatTime<=Date.now()||isTimeBlocked(pendingEatTime,candidateBlocks))return null;
    const pins:StarterPins={mix:overrides.mix??null,feed:overrides.feed??null,refresh:overrides.refresh??null};
    let checked=yield* searchStarterCandidateG(pins,candidateBlocks,Object.keys(overrides).length>0,pendingEatTime,true,holdRatio);
    if(replanRequested&&checked){
      const missed=checked.probe.result?.starterEvents.find(event=>['refresh','intermediate_refresh','pre_mix'].includes(event.kind)&&+event.time<=Date.now());
      if(missed){
        // A replacement plan must leave time to act. A new feed at exactly
        // "now" would instantly reopen the question just answered.
        const key=missed.kind==='pre_mix'?'feed':'refresh';
        const first=(Math.floor(Date.now()/900000)+1)*900000;
        checked=null;
        for(let at=first;at<=first+3*900000&&!checked;at+=900000){
          const candidate=yield* searchStarterCandidateG({...pins,[key]:at},candidateBlocks,false);
          if(candidate&&candidate.probe.result?.starterEvents.every(event=>!['refresh','intermediate_refresh','pre_mix'].includes(event.kind)||+event.time>Date.now()))checked=candidate;
        }
      }
    }
    return checked;
  }

  /** Round 56: the sync form, for callers that need the answer now (the search's slices: searchStarterCandidateG). */
  function searchStarterCandidate(pins:StarterPins,candidateBlocks:AvailabilityBlock[],preserveStorage=true,candidateBake:Date=pendingEatTime,ratios=false,holdRatio=false) {
    return runSync(searchStarterCandidateG(pins,candidateBlocks,preserveStorage,candidateBake,ratios,holdRatio));
  }
  function* searchStarterCandidateG(pins:StarterPins,candidateBlocks:AvailabilityBlock[],preserveStorage=true,candidateBake:Date=pendingEatTime,ratios=false,holdRatio=false):SearchWork<ReturnType<typeof evaluateStarterCandidate>|null> {
    // Pass A is the established search, unchanged: whatever it finds is the plan.
    // holdRatio: a plan found at the current ratio keeps it (it recommends that
    // ratio), so a raised-levain plan is not re-timed by the ratio-apply effect.
    const atRatio=function*(ratio:typeof nextFeedRatio|null):SearchWork<ReturnType<typeof evaluateStarterCandidate>|null>{
      const previous=probeRatioRef.current;
      if(ratio!==null)probeRatioRef.current=ratio;
      try{return yield* searchStarterCandidateAtRatioG(pins,candidateBlocks,preserveStorage,candidateBake);}finally{probeRatioRef.current=previous;}
    };
    const found=yield* atRatio(holdRatio&&probeRatioRef.current===null?nextFeedRatio:null);
    // Whichever pass found the requested bake's plan, a lighter run-up is preferred when it fits, and in Simple a
    // mix whose dough goes into the fridge once (oneTripLevain).
    const lighter=function*(plan:ReturnType<typeof evaluateStarterCandidate>|null):SearchWork<ReturnType<typeof evaluateStarterCandidate>|null>{
      if(!plan||!ratios)return plan;
      return yield* lighterRunUpG(plan,pins,candidateBlocks,preserveStorage,candidateBake,holdRatio);
    };
    if(found&&ratios&&probeRatioRef.current===null&&!revivalRetryRef.current)return yield* lighter(found);
    if(found||!ratios||probeRatioRef.current!==null||revivalRetryRef.current)return found;
    // Fallback passes, for the requested bake only (replanStarter), when pass A
    // finds nothing (17 Nov 2026 cool-kitchen review: an evening mix after work
    // needs the levain build fed before work).
    //  B: a fridge revival may start from each fixed mix (fromMix), at the current ratio.
    //  C: the same at the other last-feed ratios, nearest the baker's usual first;
    //     never in 'keep' or with a chosen ratio.
    // Every fallback probe recommends the ratio it was solved at, so the plan and
    // the applied ratio agree.
    let fallback:ReturnType<typeof evaluateStarterCandidate>|null=null;
    revivalRetryRef.current=true;
    try{
      fallback=yield* atRatio(nextFeedRatio);
      if(!fallback&&ratioMode==='recommend'&&nextFeedRatioOverride===null&&planningMode==='last_fed'){
        const order=([1,2,4,5,10] as const).filter(r=>r!==nextFeedRatio)
          .sort((a,b)=>Math.abs(Math.log(a/lastFeedRatio))-Math.abs(Math.log(b/lastFeedRatio))||a-b);
        for(const r of order){const checked=yield* atRatio(r);if(checked){fallback=checked;break;}}
      }
    }finally{revivalRetryRef.current=false;}
    return yield* lighter(fallback);
  }

  /** The plan the requested bake's search settles on from its pass-A plan: a lighter run-up when one fits, and in Simple a
   *  mix whose dough goes into the fridge once (oneTripLevain, eveningRevival). Round 66 (O2): the later-bake search runs
   *  it too, so a suggested bake shows the plan that choosing it gives (the sheet said "first step Wed 9:15pm", the
   *  plan then started Fri 9:15pm). */
  function* lighterRunUpG(plan:ReturnType<typeof evaluateStarterCandidate>,pins:StarterPins,candidateBlocks:AvailabilityBlock[],preserveStorage:boolean,candidateBake:Date,holdRatio:boolean):SearchWork<ReturnType<typeof evaluateStarterCandidate>>{
    if(probeRatioRef.current!==null||revivalRetryRef.current)return plan;
    const one=(yield* oneTripLevainG(plan,pins,candidateBlocks,preserveStorage,candidateBake))??plan;
    return (yield* eveningRevivalG(one,pins,candidateBlocks,preserveStorage,candidateBake,holdRatio))??one;
  }

  /** The starter and dough steps of a plan inside the baker's busy times (rule E1, as the sheet counts them). */
  function planBusySteps(c:ReturnType<typeof evaluateStarterCandidate>,candidateBlocks:AvailabilityBlock[]){
    const now=Date.now();
    const events=c.probe.result?.starterEvents??[];
    const acts=planActions(c.validation?.schedule?.availabilityActions??[],starterHandsOnActions(events,now,starterTakeOut));
    const seen=new Set<string>();
    const hits=findAvailabilityConflicts(acts,candidateBlocks,now).filter(h=>{const k=h.action.id+'@'+(+h.action.at);if(seen.has(k))return false;seen.add(k);return true;});
    const feeds=events.filter(e=>(e.kind==='refresh'||e.kind==='intermediate_refresh'||e.kind==='pre_mix')&&+e.time>=now&&!e.historicalStorage).length;
    const future=events.filter(e=>e.kind!=='last_fed'&&e.kind!=='known_peak'&&!e.historicalStorage&&+e.time>=now);
    // The run-up: from the first starter step still to do to the mix (shortest first, owner).
    const runUp=future.length?+c.probe.start-Math.min(...future.map(e=>+e.time)):0;
    return {total:hits.length,starter:hits.filter(h=>h.action.id.startsWith('starter-')).length,starterFeeds:hits.filter(h=>h.action.id==='starter-feed').length,feeds,runUp};
  }

  /** Round 62 (night rule): the plan's starter and dough steps still to do that fall 22:00–07:00 outside the night the
   *  baker declared free (newNightHandsOn, the rule the automatic plans keep). */
  function planNightSteps(c:ReturnType<typeof evaluateStarterCandidate>,candidateBlocks:AvailabilityBlock[]):number{
    const now=Date.now();
    const acts=planActions(c.validation?.schedule?.availabilityActions??[],starterHandsOnActions(c.probe.result?.starterEvents??[],now,starterTakeOut)).filter(a=>+a.at>=now);
    return newNightHandsOn(acts,candidateBlocks).length;
  }

  /** A plan with a recorded step whose longer bulk no longer fits: today's bulk, or null. */
  function* plainBulkPlanG(candidateBlocks:AvailabilityBlock[],overrides:TimingOverrides):SearchWork<ReturnType<typeof evaluateStarterCandidate>|null>{
    probeBulkFactorRef.current=plainBulkFactor;
    try{const c=yield* replanStarterG(candidateBlocks,overrides);return c?.valid?c:null;}finally{probeBulkFactorRef.current=null;}
  }
  /** The share of the modelled warm bulk (at this factor) a schedule runs before the fridge or the shaping. */
  const warmBulkShare=(sch:ScheduleResult,factor:number)=>sch.bulkFermHours/Math.max(0.1,sourdoughBulkH(styleKey??'pain_levain',kitchenTemp)*factor);

  /** Round 120: the dough rises through the night on the counter, is shaped in the morning, and the shaped dough waits in
   *  the fridge no longer than published for shaped loaves (OVERNIGHT_SHAPED_COLD_MAX_H). */
  const overnightRise=(sch:ScheduleResult):boolean=>{
    const shape=new Date(sch.divideBallTime),end=+shape-3600000*sch.bulkFermHours;
    return new Date(end).setHours(0,0,0,0)<new Date(shape).setHours(0,0,0,0)&&shape.getHours()<12
      &&fridgeSpellCount(sch)===1&&+(sch.coldRetard2Start??sch.coldRetard1Start??sch.coldRetardStart??0)>=+shape&&sch.totalColdHours<=OVERNIGHT_SHAPED_COLD_MAX_H;
  };

  /** Round 115 (owner, 26 Dec 2026: "use the longer rise whenever the baker's time allows it; for tight weekday plans keep
   *  today's timing", and no baker loses a plan). `main` is the plan today's search found for this bake. In a kitchen below
   *  COOL_BULK_FROM_C two plans are preferred to it, in this order, at the same bake:
   *   1. the longer warm bulk (coolBulkStretch), run at least as long as today's whole bulk and at least three quarters;
   *   2. today's bulk with at least bulkRetardMinShare of it before the bedtime fridge, with a little more levain if needed.
   *  Round 120: when plan 1 does not fit and `found` cuts its own rise short (or there is no plan: `found` null), a loaf in a
   *  kitchen up to OVERNIGHT_RISE_MAX_C rises whole through the night with less levain (overnightStarterPcts), before 2.
   *  Taken only when valid and green with nothing worse than `main`: no more night steps, starter steps or fridge trips.
   *  Null: `main` stands, untouched. */
  function* coolBulkPreferenceG(found:ReturnType<typeof evaluateStarterCandidate>|null,mainFactor:number,mainPct:number|null,candidateBlocks:AvailabilityBlock[],pins:StarterPins,preserveStorage:boolean,bake:Date,
    mayRaise:((pct:number,ratios:number[])=>boolean)|null):SearchWork<{checked:ReturnType<typeof evaluateStarterCandidate>;factor:number;pct:number|null;long:boolean}|null>{
    if(!onLongBulkChange||!styleKey||!isSourdough||!(kitchenTemp<COOL_BULK_FROM_C)||found&&(!found.valid||!found.probe.result||!found.validation.schedule||found.validation.schedule.sameDayRoom))return null;
    const now=Date.now(),hour=3600000;
    type Plan=ReturnType<typeof evaluateStarterCandidate>;
    const steps=(c:Plan)=>c.probe.result!.starterEvents.filter(e=>!e.historicalStorage&&+e.time>=now&&e.kind!=='last_fed'&&e.kind!=='known_peak').length;
    const measure=(c:Plan)=>[planNightSteps(c,candidateBlocks),steps(c),fridgeSpellCount(c.validation.schedule!)];
    const was=found?measure(found):[0,Infinity,Infinity];
    const sf=STYLE_FERM_DEFAULTS[styleKey]??FERM_FALLBACK;
    // The cheap necessary test of starterLeversAt, with the share: some mix gives dough steps clear of the busy times.
    // It yields as the searches do (searchSlicer), so the page keeps answering while it runs.
    const doughFits=function*(factor:number,floor:number):SearchWork<boolean>{
      const delta=sourdoughBulkH(styleKey,kitchenTemp)*(factor-1);
      const from=new Date(+bake-((sf.preferredColdH??sf.coldH)+sf.rtH+delta)*hour),to=new Date(+bake-Math.max(1,(sf.minTotalFermH??4)+delta)*hour);
      for(let at=Math.ceil(Math.max(+from,now+1)/900000)*900000;at<=+to;at+=900000){
        if(pins.mix!==null&&at!==pins.mix)continue;
        yield;
        const dough=assessScheduleDraft({planLadder,starterFactor:factor,isSourdough,start:new Date(at),bake,from,to,blocks:candidateBlocks,kitchenTemp,preheatMin,preheatExtraMin,mixerType,styleKey,numItems,mixingBatches,now,methodValid:true});
        if(dough.valid&&dough.schedule&&warmBulkShare(dough.schedule,factor)>=floor-1e-6&&newNightHandsOn((dough.schedule.availabilityActions??[]).filter(a=>+a.at>=now),candidateBlocks).length<=was[0])return true;
      }
      return false;
    };
    // At the last-feed ratio `main` recommends, and kept there: another ratio would be applied after the plan, the search
    // run again from it, and `main` itself be another plan (one had gained a feed that way).
    const mainRatio=(found?.probe.result?.recommendedNextFeedRatio??nextFeedRatio) as typeof nextFeedRatio;
    const attempt=function*(factor:number,floor:number):SearchWork<Plan|null>{
      if(!(yield* doughFits(factor,floor)))return null;
      const before=probeBulkFactorRef.current,beforeRatio=probeRatioRef.current;
      probeBulkFactorRef.current=factor;bulkShareFloorRef.current=floor;if(mainRatio!==nextFeedRatio)probeRatioRef.current=mainRatio;
      try{
        let c=yield* searchStarterCandidateG(pins,candidateBlocks,preserveStorage,bake,true,true);
        // At another ratio than the current one that search has no second pass: a fridge starter's revival from the mix.
        if(!c&&overnightRiseRef.current&&!revivalRetryRef.current&&probeRatioRef.current!==null){
          revivalRetryRef.current=true;
          try{c=yield* searchStarterCandidateG(pins,candidateBlocks,preserveStorage,bake,true,true);}finally{revivalRetryRef.current=false;}
        }
        return c?.valid&&c.probe.result&&c.validation.schedule&&(!found||(c.probe.result.recommendedNextFeedRatio??mainRatio)===mainRatio)&&measure(c).every((n,i)=>n<=was[i])?c:null;
      }finally{probeBulkFactorRef.current=before;bulkShareFloorRef.current=null;probeRatioRef.current=beforeRatio;}
    };
    const base=baseBulkFactor(),long=base*bulkStretch;
    const longer=found&&(yield* attempt(long,Math.max(BULK_RETARD_COOL_SHARE,1/bulkStretch)));
    if(longer)return {checked:longer,factor:long,pct:null,long:true};
    // A whole rise, to the quarter hour every step is set on.
    const wholeRise=(factor:number)=>1-0.25/(sourdoughBulkH(styleKey,kitchenTemp)*factor);
    // Round 120: no plan, or one that cuts its own rise short: the whole rise overnight, with less levain.
    if(mayRaise&&bakeType==='bread'&&planningMode==='last_fed'&&(!found||warmBulkShare(found.validation.schedule!,mainFactor)<wholeRise(mainFactor))){
      for(const pct of overnightStarterPcts(kitchenTemp)){
        const factor=starterBulkFactorFor(pct,kitchenTemp)*bulkStretch;
        overnightRiseRef.current=true;
        try{const c=yield* attempt(factor,wholeRise(factor));if(c)return {checked:c,factor,pct,long:true};}finally{overnightRiseRef.current=false;}
      }
    }
    const share=bulkRetardMinShare(kitchenTemp);
    if(!found||share<=BULK_RETARD_MIN_SHARE||warmBulkShare(found.validation.schedule!,mainFactor)>=share-1e-6)return null;
    if(mainPct===null){const same=yield* attempt(base,share);if(same)return {checked:same,factor:base,pct:null,long:false};}
    if(!mayRaise||!candidateBlocks.length||planningMode!=='last_fed')return null;
    for(const pct of raisedStarterPcts(kitchenTemp)){
      if(mainPct!==null&&pct<mainPct)continue;
      const factor=starterBulkFactorFor(pct,kitchenTemp),raised=yield* attempt(factor,share);
      if(!raised)continue;
      const ratios=raised.probe.result!.starterEvents.filter(e=>['refresh','intermediate_refresh','pre_mix'].includes(e.kind)&&+e.time>=now)
        .sort((a,b)=>+a.time-+b.time).map(e=>e.feedingRatio??nextFeedRatio);
      return mayRaise(pct,ratios)?{checked:raised,factor,pct,long:false}:null;
    }
    return null;
  }

  /** Round 66 (T2, one jar): a plan whose levain comes from another live bake's pre-mix feed (`jarFeeds`), or null. The
   *  feed is pinned at that bake's time and ratio (the remounted picker re-derives it from the shown pre-mix feed), first
   *  with the mix free, then at each quarter hour of that feed's ready window, nearest its peak first. Taken only when
   *  valid for this bake (busy times, its dough window, a green mix), its mix in the other feed's window (the pair
   *  sharedStarterFeedFor reads), and with no more undeclared night steps (newNightHandsOn) from the shared feed on than
   *  the plan found has in all. Null when the plan found already shares a feed. */
  function* sharedJarPlanG(found:ReturnType<typeof evaluateStarterCandidate>|null,shown:ReturnType<typeof evaluateStarterCandidate>|null,candidateBlocks:AvailabilityBlock[],baseFactor:number):SearchWork<{checked:ReturnType<typeof evaluateStarterCandidate>;blocks:AvailabilityBlock[]}|null>{
    const hour=3600000,q=900000,now=Date.now();
    // The dough's own window (the plan's, valid or not): a feed whose ready window misses it is never searched.
    const win=shown?.probe.result;
    const from=win?.sourdoughSweetFrom!=null?+pendingEatTime-win.sourdoughSweetFrom*hour:-Infinity,to=win?.sourdoughSweetTo!=null?+pendingEatTime-win.sourdoughSweetTo*hour:Infinity;
    const inWindow=(m:number)=>m>=from-hour&&m<=to+hour;
    const feeds=jarFeeds.filter(j=>j.at>now&&j.peakAt>j.at&&j.at<+pendingEatTime&&[1,2,4,5,10].includes(j.ratio));
    if(!feeds.length)return null;
    // Already shared: its mix in the feed's window, its own pre-mix feed not before it (so the bake already planned leads).
    const foundPre=found?.probe.result?.starterEvents.filter(e=>e.kind==='pre_mix'&&+e.time<=+found.probe.start).sort((a,b)=>+a.time-+b.time).at(-1);
    if(found?.probe.result&&foundPre&&feeds.some(j=>+foundPre.time>=j.at&&mixSharesJarFeed(+found.probe.start,j)))return null;
    const limit=found?.probe.result?planNightSteps(found,candidateBlocks):0;
    const nightFrom=(c:ReturnType<typeof evaluateStarterCandidate>,from:number,blocks:AvailabilityBlock[])=>{
      const acts=planActions(c.validation?.schedule?.availabilityActions??[],starterHandsOnActions(c.probe.result?.starterEvents??[],now,starterTakeOut)).filter(a=>+a.at>=from);
      return newNightHandsOn(acts,blocks).length;
    };
    // That bake's busy times by its own steps' minutes in place of the timeline's allowances (same label, either language).
    const title=(label:string)=>label.replace(/ · (?:other bake|autre fournée)$/,'');
    const blocksFor=(j:JarFeed):AvailabilityBlock[]=>j.busy?.length&&j.label
      ?chronologicalBlocks([...candidateBlocks.filter(b=>!(isOtherBakeBlock(b)&&title(b.label)===title(j.label!))),...j.busy]) as AvailabilityBlock[]:candidateBlocks;
    const previousRatio=probeRatioRef.current,previousFactor=probeBulkFactorRef.current;
    try{
      for(const j of feeds){
        probeRatioRef.current=j.ratio as 1|2|4|5|10;probeBulkFactorRef.current=baseFactor;
        const blocks=blocksFor(j);
        const ok=(c:ReturnType<typeof evaluateStarterCandidate>)=>c.valid&&!!c.probe.result&&mixSharesJarFeed(+c.probe.start,j)
          &&c.probe.result.starterEvents.some(e=>e.kind==='pre_mix'&&+e.time===j.at)&&nightFrom(c,j.at,blocks)<=limit;
        const mixes:number[]=[];
        for(let m=Math.ceil((j.peakAt-4*hour)/q)*q;m<=j.peakAt+3*hour;m+=q)if(m>now&&m<+pendingEatTime&&mixSharesJarFeed(m,j)&&inWindow(m))mixes.push(m);
        if(!mixes.length)continue;
        yield;
        const free=evaluateStarterCandidate({mix:null,feed:j.at,refresh:null},blocks,undefined,false);
        if(ok(free))return {checked:free,blocks};
        mixes.sort((a,b)=>Math.abs(a-j.peakAt)-Math.abs(b-j.peakAt)||a-b);
        for(const m of mixes){
          yield;
          const c=evaluateStarterCandidate({mix:m,feed:j.at,refresh:null},blocks,undefined,false);
          if(ok(c))return {checked:c,blocks};
        }
      }
    }finally{probeRatioRef.current=previousRatio;probeBulkFactorRef.current=previousFactor;}
    return null;
  }

  /** Round 27 (S1): when no plan at this bake is clear of the busy times, the plan with the fewest steps inside them.
   *  Ranking, in order: fewest starter and dough steps in busy times, fewest feeds in them, green before yellow,
   *  fewer feeds, nearest the plan found. Mixes on the half hour through the dough's window, the fewest dough clashes
   *  first (a feed cannot clear a fold); each with the bake-relative revival and, for a fridge starter that needs one,
   *  the revival started from that mix; then the other feed ratios for the best mixes (recommend mode, no chosen ratio).
   *  Returns null when nothing has fewer busy steps than the plan given. */
  function* fewestBusyPlanG(current:ReturnType<typeof evaluateStarterCandidate>|null,candidateBlocks:AvailabilityBlock[]):SearchWork<ReturnType<typeof evaluateStarterCandidate>|null>{
    const hour=3600000,now=Date.now(),step=1800000;
    const base=current?.probe.result?null:evaluateStarterCandidate({mix:null,feed:null,refresh:null},candidateBlocks,undefined,false);
    const ref=current?.probe.result?current:base;
    const result=ref?.probe.result;
    if(!ref||!result||result.sourdoughSweetFrom==null||result.sourdoughSweetTo==null)return null;
    type Found={c:ReturnType<typeof evaluateStarterCandidate>;busy:ReturnType<typeof planBusySteps>;green:boolean;mix:number};
    const usable=(c:ReturnType<typeof evaluateStarterCandidate>)=>!!c.probe.result&&c.validation.reason!=='timing'&&c.validation.reason!=='date'&&(c.probe.result.starterEvents?.length??0)>0;
    // Green as shown: the mix within the green band of the peak of the last feed before it (the shared peak model;
    // a pinned-mix probe's pill describes its candidate, not the mix shown), so green stays green.
    const shownGreen=(c:ReturnType<typeof evaluateStarterCandidate>)=>{
      const mix=+c.probe.start;
      const feeds=(c.probe.result?.starterEvents??[]).filter(e=>['last_fed','refresh','intermediate_refresh','pre_mix'].includes(e.kind)&&+e.time<=mix).sort((a,b)=>+a.time-+b.time);
      const last=feeds.at(-1);
      if(!last?.bellPeakTime)return false;
      const before=feeds.at(-2);
      return mixNearPeak(mix,+last.bellPeakTime,preMixRiseH(+last.time,+last.bellPeakTime,before?+before.time:null));
    };
    // A probe whose pill reads green while the mix shown misses that band (its own peak hours too) would be a false
    // green on screen: never taken.
    // A plan found with a green pill is kept with Keep (its busy steps covered, it is valid): a replacement must keep the
    // pill green too, or Keep would leave a plan that still needs another time (closing-levain harness).
    const keepsPill=(c:ReturnType<typeof evaluateStarterCandidate>)=>current?.probe.result?.starterPillState!=='green'||c.probe.result?.starterPillState==='green';
    const falseGreen=(c:ReturnType<typeof evaluateStarterCandidate>)=>{
      if(!keepsPill(c))return true;
      if(c.probe.result?.starterPillState!=='green')return false;
      if(!shownGreen(c))return true;
      const mix=+c.probe.start,adj=c.probe.result.adjPeakHValue;
      const last=(c.probe.result.starterEvents??[]).filter(e=>['last_fed','refresh','intermediate_refresh','pre_mix'].includes(e.kind)&&+e.time<=mix&&e.bellPeakTime).sort((a,b)=>+a.time-+b.time).at(-1);
      return !!(adj&&last?.bellPeakTime)&&!mixNearPeak(mix,+last.bellPeakTime,adj);
    };
    feedFreeSeenRef.current=false;
    const wrap=(c:ReturnType<typeof evaluateStarterCandidate>):Found=>{const busy=planBusySteps(c,candidateBlocks);if(busy.starterFeeds===0&&busy.feeds>0)feedFreeSeenRef.current=true;return {c,busy,green:shownGreen(c),mix:+c.probe.start};};
    const anchor=+ref.probe.start;
    const better=(a:Found,b:Found)=>a.busy.total-b.busy.total||a.busy.starterFeeds-b.busy.starterFeeds||a.busy.starter-b.busy.starter
      ||Number(b.green)-Number(a.green)||a.busy.feeds-b.busy.feeds||a.busy.runUp-b.busy.runUp||Math.abs(a.mix-anchor)-Math.abs(b.mix-anchor);
    let best:Found|null=current&&usable(current)?wrap(current):null;
    // The plan found reads green when it meets its peak as shown or its own pill says so (a Keep then makes it valid):
    // only plans that keep that are taken.
    if(best&&current?.probe.result?.starterPillState==='green')best={...best,green:true};
    const start=best;
    const from=Math.max(now+1,+pendingEatTime-result.sourdoughSweetFrom*hour),to=+pendingEatTime-result.sourdoughSweetTo*hour;
    const mixes:{at:number;dough:number}[]=[];
    for(let at=Math.ceil(from/step)*step;at<=to&&mixes.length<64;at+=step){
      yield;
      const dough=assessScheduleDraft({planLadder,starterFactor:solverBulkFactor(),isSourdough:true,start:new Date(at),bake:pendingEatTime,from:new Date(from),to:new Date(to),
        blocks:candidateBlocks,kitchenTemp,preheatMin,preheatExtraMin,mixerType,styleKey,numItems,mixingBatches,now,methodValid:true});
      if(!dough.schedule)continue;
      mixes.push({at,dough:findAvailabilityConflicts(dough.schedule.availabilityActions??[],candidateBlocks,now).length});
    }
    mixes.sort((a,b)=>a.dough-b.dough||Math.abs(a.at-anchor)-Math.abs(b.at-anchor));
    const revival=planningMode==='last_fed'&&starterLocation==='fridge'&&lastFedAge!==null&&revivalCycles(lastFedAge,starterMature,tang)>=1;
    const tryAt=function*(at:number):SearchWork<void>{
      yield;
      const tries=[evaluateStarterCandidateOnce({mix:at,feed:null,refresh:null},candidateBlocks,undefined,false,undefined,pendingEatTime)];
      if(revival){yield;probeRevivalFromMixRef.current=true;try{tries.push(evaluateStarterCandidateOnce({mix:at,feed:null,refresh:null},candidateBlocks,undefined,false,undefined,pendingEatTime));}finally{probeRevivalFromMixRef.current=false;}}
      for(const c of tries){if(!usable(c)||+c.probe.start!==at)continue;if(falseGreen(c))continue;const f=wrap(c);if(start&&(f.busy.starter>start.busy.starter||start.green&&!f.green))continue;if(!best||better(f,best)<0)best=f;}
    };
    const top:number[]=[];
    // At most 24 mixes are solved (each solve is the whole starter plan).
    for(const m of mixes.slice(0,24)){
      if(best&&m.dough>best.busy.total)break; // a mix's dough clashes alone already exceed the best plan
      yield* tryAt(m.at);if(top.length<4)top.push(m.at);
    }
    const ratioOf=(f:Found)=>f.c.probe.result?.starterEvents.filter(e=>e.kind==='pre_mix').at(-1)?.feedingRatio??probeRatioRef.current??nextFeedRatio;
    if(ratioMode==='recommend'&&nextFeedRatioOverride===null&&planningMode==='last_fed'&&best&&best.busy.starter>0){
      const previous=probeRatioRef.current;
      try{for(const r of [1,2,4,5,10] as const){if(r===nextFeedRatio)continue;probeRatioRef.current=r;for(const at of top)yield* tryAt(at);}}
      finally{probeRatioRef.current=previous;}
    }
    // A fridge starter's revival, shortest run-up first: later starts at the best plan's mix and ratio, the removal and
    // the first feed in free time (rule E1: the removal is quick), latest first (owner: "feed Friday evening, mix
    // Saturday morning" before a Wednesday revival).
    if(revival&&best){
      const mix=best.mix,warm=getStarterFridgeWarmupH(kitchenTemp)*hour;
      const previousRatio=probeRatioRef.current,previousAt=probeRevivalAtRef.current;
      try{
        probeRatioRef.current=ratioOf(best) as typeof nextFeedRatio;
        let n=0;
        for(let t=Math.floor((mix-6*hour)/step)*step;t>=Math.max(now+warm,mix-72*hour)&&n<16;t-=step){
          if(isTimeBlocked(t,starterBusyBlocks(candidateBlocks))||isTimeBlocked(t-warm,starterBusyBlocks(candidateBlocks),true))continue;
          if(best.busy.runUp<=mix-t)break; // no shorter than the best plan's own run-up
          n++;yield;probeRevivalAtRef.current=t;
          const c=evaluateStarterCandidateOnce({mix,feed:null,refresh:null},candidateBlocks,undefined,false,undefined,pendingEatTime);
          if(usable(c)&&+c.probe.start===mix&&!falseGreen(c)){const f=wrap(c);if(!(start&&(f.busy.starter>start.busy.starter||start.green&&!f.green))&&better(f,best)<0)best=f;}
        }
      }finally{probeRatioRef.current=previousRatio;probeRevivalAtRef.current=previousAt;}
    }
    return best&&best!==start&&(!start||better(best,start)<0)?best.c:null;
  }

  /** One trip to the fridge for a Simple levain dough (round 11, owner decision 4; Priya: sourdough pizza, 22 °C,
   * bake Sat 7:30pm, nights). The search's 5pm mix ended the bulk at 10:45pm, too late for the balls' spell to start
   * before the night, so the plan went in, out at 7:00 to shape, and back in. When the plan found (Simple: planLadder
   * 'all', no pinned or recorded mix) puts the dough in the fridge twice, the nearest other mix (15-minute steps, up
   * to 8 h, earlier first) whose complete plan is valid, puts it in once, keeps the starter pill, adds no starter
   * step (feed, fridge in/out) and no hands-on step in the night beyond the found plan's replaces it; else the found
   * plan stands. Plans with one trip are untouched. */
  function* oneTripLevainG(found:ReturnType<typeof evaluateStarterCandidate>,pins:StarterPins,candidateBlocks:AvailabilityBlock[],preserveStorage:boolean,candidateBake:Date):SearchWork<ReturnType<typeof evaluateStarterCandidate>|null> {
    const sched=found.validation?.schedule;
    if(!shapeAllowed('levainOneTripMix',{styleKey:styleKey??'',ferm:undefined,kitchenTemp,isSourdough:true,scope:planLadder})||!found.valid||!sched||fridgeSpellCount(sched)<2||pins.mix!==null||pins.feed!==null||pins.refresh!==null
      ||completedMixAt!==undefined||keptStarterPlan)return null;
    const now=Date.now(),quarter=900000,mix=+found.probe.start;
    const STEPS=['refresh','intermediate_refresh','pre_mix','fridge_in','fridge_out'];
    const starter=(list:StarterEvent[])=>list.filter(e=>+e.time>=now&&!e.historicalStorage&&STEPS.includes(e.kind));
    const nightIds=(c:ReturnType<typeof evaluateStarterCandidate>)=>newNightHandsOn([...(c.validation?.schedule?.availabilityActions??[]),
      ...starter(c.probe.result?.starterEvents??[]).map(e=>({id:'starter-'+e.kind,at:e.time}))],candidateBlocks).map(a=>a.id);
    const steps=starter(found.probe.result?.starterEvents??[]).length,night=nightIds(found),pill=found.probe.result?.starterPillState;
    for(let step=quarter;step<=8*3600000;step+=quarter)for(const sign of [-1,1]){
      const at=mix+sign*step;
      if(at<=now||at>=+candidateBake)continue;
      yield;
      const checked=evaluateStarterCandidate({mix:at,feed:null,refresh:null},candidateBlocks,undefined,preserveStorage,undefined,candidateBake);
      const dough=checked.validation?.schedule;
      if(!checked.valid||+checked.probe.start!==at||!dough||fridgeSpellCount(dough)!==1)continue;
      if(pill==='green'&&checked.probe.result?.starterPillState!=='green')continue;
      if(starter(checked.probe.result?.starterEvents??[]).length>steps)continue;
      const nights=nightIds(checked);
      if(nights.length>night.length||nights.some(id=>!night.includes(id)))continue;
      return checked;
    }
    return null;
  }

  /** A fridge-kept starter's run-up without a fridge spell (round 6 B3, owner: Simple's weekly run-up
   * "refresh Wed, fridge Thu, out Fri, feed Fri" is heavier than a baker would do). When the plan the
   * search found refreshes the starter and puts it back in the fridge before the pre-mix feed, or feeds
   * it more than twice, try one revival feed timed so its peak (the shared peak model, rest stretch included)
   * meets the pre-mix feed: the evening before it, for an evening feed. Only at the plan's own mix, only
   * when the removal and that feed are in free time and the result is a complete valid plan with no
   * fridge spell, no more feeds and fewer starter steps; else the found plan stands. Ratios: the plan's, then (recommend
   * mode, no chosen ratio) the others nearest it, each probe recommending the ratio it was solved at. */
  function* eveningRevivalG(found:ReturnType<typeof evaluateStarterCandidate>,pins:StarterPins,candidateBlocks:AvailabilityBlock[],preserveStorage:boolean,candidateBake:Date,holdRatio:boolean):SearchWork<ReturnType<typeof evaluateStarterCandidate>|null> {
    const hour=3600000,now=Date.now();
    if(planningMode!=='last_fed'||starterLocation!=='fridge'||!lastFedTime||lastFedAge===null||completedMixAt!==undefined||keptStarterPlan
      ||pins.mix!==null||pins.feed!==null||pins.refresh!==null||revivalCycles(lastFedAge,starterMature,tang)<1)return null;
    const events=found.probe.result?.starterEvents??[];
    const future=events.filter(e=>+e.time>=now&&!e.historicalStorage);
    const feeds=(list:StarterEvent[])=>list.filter(e=>e.kind==='refresh'||e.kind==='intermediate_refresh'||e.kind==='pre_mix');
    const steps=(list:StarterEvent[])=>list.filter(e=>['refresh','intermediate_refresh','pre_mix','fridge_in','fridge_out'].includes(e.kind)).length;
    const firstFeed=feeds(future)[0];
    const coldIn=future.find(e=>e.kind==='fridge_in'),coldOut=future.find(e=>e.kind==='fridge_out');
    // Heavier than one revival feed and the pre-mix feed: a fridge spell between them, or more feeds.
    const fridgeSpell=!!(firstFeed&&coldIn&&coldOut&&+coldIn.time>=+firstFeed.time);
    if(!firstFeed||!(fridgeSpell||feeds(future).length>2))return null;
    const mix=+found.probe.start;
    const ryeF=starterHasRye?0.8:1,matF=starterMature?1:1.2;
    const base=getPrefPeakH_RT('sourdough',kitchenTemp,styleKey??'neapolitan')*ryeF*matF;
    const troughBase=getStarterTroughH(kitchenTemp,starterMature,styleKey??'neapolitan')*ryeF;
    const warmupH=getStarterFridgeWarmupH(kitchenTemp);
    const busy=(ms:number)=>isTimeBlocked(ms,starterBusyBlocks(candidateBlocks));
    // Round 51 (5, the owner's night rule): with no night of their own declared, the starter is never taken out, nor
    // fed, in the clock night (after 22:00, before 07:00); the run-up then tries earlier starts in the evening, else
    // the found plan stands (a declared night is a busy time above, D4).
    const ownNight=candidateBlocks.some(b=>(b.label??'').endsWith(' night'));
    const inClockNight=(ms:number)=>{const d=new Date(ms),m=d.getHours()*60+d.getMinutes();return m>22*60||m<7*60;}; // edges exclusive (nightHandsOn)
    const clockNight=(t:number)=>!ownNight&&(inClockNight(t)||inClockNight(t-warmupH*hour));
    // The ratio the found plan was solved at (a fallback pass may have used another).
    const ratioNow=probeRatioRef.current??events.find(e=>e.kind==='pre_mix')?.feedingRatio??nextFeedRatio;
    const ratios=[ratioNow,...(ratioMode==='recommend'&&nextFeedRatioOverride===null&&!holdRatio
      ?([1,2,4,5,10] as const).filter(r=>r!==ratioNow).sort((a,b)=>Math.abs(Math.log(a/ratioNow))-Math.abs(Math.log(b/ratioNow))||a-b):[])];
    const previousRatio=probeRatioRef.current;
    try{
      for(const r of ratios){
        const mult=1+0.5*Math.log(r),adj=base*mult,trough=troughBase*mult;
        const preMix=latestFeedPeakingByMs(mix,null,adj);
        // The revival feed whose stretched peak lands at the pre-mix feed.
        let at=preMix-adj*1.5*hour;
        for(let i=0;i<6;i++)at=preMix-adj*restStretchFactor((at-+lastFedTime)/hour,adj,trough)*hour;
        // Its peak at or before the pre-mix feed (a later peak is a feed before the rise ends), and
        // close enough that no fridge spell is due between them (computeNonPathBFridgeTimes: under 3 h
        // from the peak to the removal before the pre-mix feed): latest free start first.
        const ideal=Math.floor(at/900000)*900000;
        const tries:number[]=[];
        for(let t=ideal;t>=ideal-(warmupH+3)*hour&&tries.length<3;t-=900000)
          if(t-warmupH*hour>now&&t<preMix-6*hour&&!busy(t)&&!isTimeBlocked(t-warmupH*hour,starterBusyBlocks(candidateBlocks),true)&&!clockNight(t))tries.push(t);
        for(const t of tries){
          yield;
          probeRatioRef.current=r;probeRevivalAtRef.current=t;
          const checked=evaluateStarterCandidateOnce({mix,feed:null,refresh:null},candidateBlocks,undefined,preserveStorage,undefined,candidateBake);
          const planned=(checked.probe.result?.starterEvents??[]).filter(e=>+e.time>=now&&!e.historicalStorage);
          if(checked.valid&&+checked.probe.start===mix&&!planned.some(e=>e.kind==='fridge_in'||e.kind==='fridge_out')
            &&feeds(planned).length<=feeds(future).length&&steps(planned)<steps(future)&&+feeds(planned)[0]?.time===t)return checked;
        }
      }
      return null;
    }finally{probeRatioRef.current=previousRatio;probeRevivalAtRef.current=null;}
  }

  function* searchStarterCandidateAtRatioG(pins:StarterPins,candidateBlocks:AvailabilityBlock[],preserveStorage=true,candidateBake:Date=pendingEatTime):SearchWork<ReturnType<typeof evaluateStarterCandidate>|null> {
    // Round 55: past the replan's budget a further search finds nothing (the plan found first stands).
    if(searchDeadlineRef.current!=null&&performance.now()>searchDeadlineRef.current)return null;
    const initial=evaluateStarterCandidate(pins,candidateBlocks,undefined,preserveStorage,undefined,candidateBake);
    // Explicit time edits retain their protocol. An automatic recommendation
    // may adapt future fridge stages to availability; retaining the previous
    // automatic cold pattern makes OFF/ON path-dependent. Starter location
    // and all historical actions remain unchanged in either mode.
    const now=Date.now();
    const coldPattern=(events:StarterEvent[])=>JSON.stringify(events.filter(e=>+e.time>=now&&(e.kind==='fridge_in'||e.kind==='fridge_out')).map(e=>e.kind));
    const existingCold=coldPattern(displayStarterEvents);
    const retainsStorage=(checked:ReturnType<typeof evaluateStarterCandidate>)=>!preserveStorage||!displayStarterEvents.length||existingCold===coldPattern(checked.probe.result?.starterEvents??[]);
    // Round 21 (rule E1, coordinator): a plan that fits only because a quick step sits on a busy time's start (main
    // called it a clash) never wins with hands-on steps 22:00–07:00 the baker did not declare free (newNightHandsOn,
    // the commercial ladder's rule): the search goes on, and takes it only when nothing else fits.
    const onEdgeWithNight=(checked:ReturnType<typeof evaluateStarterCandidate>)=>{
      const acts=[...(checked.validation?.schedule?.availabilityActions??[]),...starterHandsOnActions(checked.probe.result?.starterEvents??[],now,starterTakeOut)].filter(a=>+a.at>=now);
      return acts.some(a=>isQuickAction(a.id)&&!a.end&&candidateBlocks.some(b=>+b.from===+a.at))&&newNightHandsOn(acts,candidateBlocks).length>0;
    };
    let edgeFallback:ReturnType<typeof evaluateStarterCandidate>|null=null;
    if(initial.valid&&retainsStorage(initial)){if(!onEdgeWithNight(initial))return initial;edgeFallback=initial;}
    if(pins.mix!==null)return edgeFallback;
    const result=initial.probe.result;
    if(result?.sourdoughSweetFrom==null||result.sourdoughSweetTo==null)return edgeFallback;
    const step=900000;
    const from=Math.max(Date.now()+1,+candidateBake-result.sourdoughSweetFrom*3600000);
    const to=+candidateBake-result.sourdoughSweetTo*3600000;
    const candidates:number[]=[];
    for(let at=Math.ceil(from/step)*step;at<=to&&candidates.length<384;at+=step)candidates.push(at);
    candidates.sort((a,b)=>Math.abs(a-+initial.probe.start)-Math.abs(b-+initial.probe.start));
    // Round 55 (Bangkok: 45–70 s with work and sleep): a mix that starts inside a busy time is never a plan (the mix is a
    // long step, rule E1), so it is set aside before its dough is built; the drafts built are kept for the next pass.
    const covers=candidateBlocks.some(b=>(b.coveredActions?.length??0)>0);
    for(const mix of candidates){
      yield;
      if(searchDeadlineRef.current!=null&&performance.now()>searchDeadlineRef.current)break;
      if(candidateBlocks.length){
        if(!covers&&findAvailabilityConflicts([{id:'mix',at:new Date(mix),end:new Date(mix+1)}],candidateBlocks,now).length)continue;
        // Starter planning is much more expensive than constructing the dough
        // agenda. A feed cannot rescue a blocked preheat, fold or dough exit.
        const dough=assessScheduleDraft({planLadder,starterFactor:solverBulkFactor(),isSourdough:true,start:new Date(mix),bake:candidateBake,
          from:new Date(from),to:new Date(to),blocks:candidateBlocks,kitchenTemp,preheatMin,preheatExtraMin,mixerType,styleKey,numItems,mixingBatches,now,methodValid:true},draftCacheRef.current);
        if(!dough.valid)continue;
        yield;
      }
      const checked=evaluateStarterCandidate({...pins,mix},candidateBlocks,undefined,preserveStorage,undefined,candidateBake);
      if(checked.valid&&retainsStorage(checked)){if(!onEdgeWithNight(checked))return checked;edgeFallback??=checked;}
    }
    return edgeFallback;
  }

  const repairBlocks = [...localBlocks];
  const repairHorizon = new Date(+pendingEatTime + 72 * 3600000);
  const appendPreset = (entries: ReturnType<typeof getWorkdaysInWindow>) => {
    for (const entry of entries) if (!repairBlocks.some(b => +b.from === +entry.blockStart && +b.to === +entry.blockEnd)) {
      repairBlocks.push({ from: entry.blockStart, to: entry.blockEnd, label: entry.label });
    }
  };
  if (localBlocks.some(b => b.label.startsWith('Work · '))) appendPreset(getWorkdaysInWindow(pendingEatTime, repairHorizon));
  if (localBlocks.some(b => b.label.endsWith(' night'))) appendPreset(getNightsInWindow(pendingEatTime, repairHorizon));
  const recordedMixAt=completedMixAt??(execution?.method==='none'?execution.actualAt:undefined);
  const methodActions = (mix: Date): AvailabilityAction[] => {
    if(recordedMixAt!==undefined)return [];
    if (isSourdough) return starterHandsOnActions(displayStarterEvents,Date.now(),starterTakeOut);
    if (!hasPrefActive) return [];
    const conditioning=prefermentConditioningAction({prefWarmupHours:prefRTWarmupH,prefCooldownHours},mix);
    return [{id:'preferment',at:new Date(+mix-prefOffsetH*3600000)},...(conditioning?[conditioning]:[])];
  };
  const currentPlanActions=(dough:AvailabilityAction[])=>planActions(dough,methodActions(pendingStart),recordedMixAt);
  const readinessConflicts = findAvailabilityConflicts(currentPlanActions(schedule?.availabilityActions??[
    {id:'mix',at:pendingStart},{id:'bake',at:pendingEatTime}]),repairBlocks,readinessNow);

  // Round 52 (6): how far the bake must move for its busy steps to leave the busy times they fall in (the longest move).
  const clearJumpMs = Math.max(0, ...readinessConflicts.map(conflict => +conflict.block.to - +conflict.action.at));
  const readinessBusy = readinessConflicts.length > 0
    || !!(bulkConflict && +pendingStart > readinessNow);
  const conflictNames: Record<string, [string, string]> = {
    ...Object.fromEntries(Array.from({length:Math.max(0,mixingBatches-1)},(_,i)=>[
      [`mix-batch-${i+2}`, [`Pétrissée ${i+2}`,`Mix batch ${i+2}`]],
      [`mix-finish-batch-${i+2}`, [`Fin de la pétrissée ${i+2}`,`Finish mixing batch ${i+2}`]],
    ]).flat()) as Record<string,[string,string]>,
    autolyse: ['Autolyse · farine et eau', 'Autolyse · combine flour and water'],
    mix: ['Pétrir la pâte', 'Start Dough'], 'mix-finish': ['Fin du pétrissage', 'Finish mixing'],
    poach: ['Pochage', 'Poaching'], roll: ['Abaisse', 'Rolling'],
    'fold-1': ['Rabat 1', 'Fold 1'], 'fold-2': ['Rabat 2', 'Fold 2'],
    'fold-3': ['Rabat 3', 'Fold 3'], 'fold-4': ['Rabat 4', 'Fold 4'],
    divide: styleKey==='focaccia' ? [trayShapeTitle(styleKey, numItems??1, true)!, trayShapeTitle(styleKey, numItems??1, false)!] : bakeType==='bread' && numItems===1 ? ['Façonnage', 'Shape the loaf'] : ['Division et façonnage', 'Divide and shape'], preheat: ['Préchauffage', 'Preheat'], bake: ['Cuisson', 'Bake'],
    'cold-in': ['Pâte au frigo', 'Dough into the fridge'], 'cold-in-2': [bakeType==='bread' && numItems===1?'Pâton au frigo':'Pâtons au frigo', bakeType==='bread' && numItems===1?'Shaped loaf into the fridge':'Shaped dough into the fridge'],
    'cold-out': ['Sortir la pâte du réfrigérateur', 'Take the dough out of the fridge'], 'cold-out-2': [bakeType==='bread' && numItems===1?'Sortir le pâton du réfrigérateur':'Sortir les pâtons du réfrigérateur', 'Take the shaped dough out of the fridge'],
    'starter-feed': ['Rafraîchi du levain', 'Feed starter'], 'starter-cold': ['Étape au froid du levain', 'Starter fridge step'],
    'preferment-cold-in':['Réfrigérer le poolish','Chill the poolish'],
    // Round 50 (5): one name per step, the plan's own ("Make Biga", never "Prepare preferment").
    preferment: prefermentType==='biga' ? ['Préparer la biga', 'Make Biga'] : prefermentType==='poolish' ? ['Préparer le poolish', 'Make Poolish'] : ['Préparation du préferment', 'Prepare preferment'],
    'preferment-cold-out': prefermentType==='biga' ? ['Sortir la biga du réfrigérateur', 'Take the biga out of the fridge'] : prefermentType==='poolish' ? ['Sortir le poolish du réfrigérateur', 'Take the poolish out of the fridge'] : ['Sortie du préferment', 'Preferment fridge exit'],
  };
  const firstReadinessConflict = readinessConflicts[0];
  const conflictBlockLabel = firstReadinessConflict?.block.label;
  const localizedConflictBlock = conflictBlockLabel !== undefined ? (() => { const shade = busyShadeLabel(conflictBlockLabel, isFr); return shade.charAt(0).toUpperCase() + shade.slice(1); })()
    : (isFr ? 'Pas là' : 'Away');
  const conflictDescription = firstReadinessConflict
    ? `${(foldActionLabel(firstReadinessConflict.action.id,locale,mixingBatches) ?? (conflictNames[firstReadinessConflict.action.id] ?? ['Étape', 'Step'])[isFr ? 0 : 1])} · ${fmtCardDT(firstReadinessConflict.action.at, isFr)}${firstReadinessConflict.action.end ? `–${fmtCardHM(firstReadinessConflict.action.end, isFr)}` : ''} · ${localizedConflictBlock}`
    : undefined;
  // A commercial proposal is checked both while offered and again on tap.
  // Starter plans remain manual: the later sourdough solve may change feeds.
  const acceptsCommercialRepair = (candidate: { startTime: Date; eatTime: Date }, now: number) => {
    if (isSourdough || +candidate.startTime < now) return false;
    const duration = (+candidate.eatTime - +candidate.startTime) / 3600000;
    const bounds = commercialReadinessWindow({ ...(STYLE_FERM_DEFAULTS[styleKey ?? ''] ?? FERM_FALLBACK), styleKey, busy: prefermentType === 'none' && repairBlocks.length > 0, evening: eveningPlan(candidate.startTime, candidate.eatTime, repairBlocks),
      flourStrength, kitchenTemp, preheatMin, totalWindowH: (+candidate.eatTime - now) / 3600000 });
    if (!(bounds.from > bounds.to && duration >= bounds.to && duration <= bounds.from)) return false;
    if (!commercialPrefermentPlanValid({type:prefermentType, inFridge:prefGoesInFridge,
      mixTime:candidate.startTime, bakeTime:candidate.eatTime, offsetHours:prefOffsetH,
      blocks:repairBlocks, now:new Date(now)})) return false;
    const actions = methodActions(candidate.startTime);
    return actions.every(action => +action.at >= now)
      && findAvailabilityConflicts(actions, repairBlocks, now).length === 0;
  };
  const verifiedRepair = useMemo(() => !isSourdough && readinessBusy && readinessWindowValid && !restoredPrepOverdue && !startInvalid
    && !windowTooShort && !solverResult?.windowTooShort
    ? findScheduleRepair({ starterFactor: starterBulkFactor, isSourdough,startTime: pendingStart, eatTime: pendingEatTime, availabilityBlocks: repairBlocks, numItems, mixingBatches,
      kitchenTemp, preheatMin, exitLeadMin,planLadder, mixerType, styleKey, now: new Date(readinessNow), allowStartShift: true,
      mixWindow: bake=>{
        const bounds=commercialReadinessWindow({...(STYLE_FERM_DEFAULTS[styleKey]??FERM_FALLBACK),styleKey,busy:prefermentType==='none'&&repairBlocks.length>0,flourStrength,
          kitchenTemp,preheatMin,totalWindowH:(+bake-readinessNow)/3600000});
        return {from:new Date(+bake-bounds.from*3600000),to:new Date(+bake-bounds.to*3600000)};
      },
      acceptCandidate: candidate => acceptsCommercialRepair(candidate, readinessNow),
    }) : null, [readinessBusy, readinessWindowValid, restoredPrepOverdue, startInvalid, windowTooShort, solverResult, pendingStart, pendingEatTime, localBlocks, kitchenTemp, preheatMin,exitLeadMin,planLadder,preheatExtraMin, mixerType, numItems, mixingBatches, styleKey, isSourdough, flourStrength, prefermentType, prefGoesInFridge, prefOffsetH, prefRTWarmupH, displayStarterEvents]);
  const applyVerifiedRepair = () => {
    if (!verifiedRepair) return;
    if (!acceptsCommercialRepair(verifiedRepair, Date.now())) {
      setGuardNote(isFr ? 'Cette proposition a expiré. Choisissez un nouvel horaire.' : 'This proposal has expired. Choose a new time.');
      editReadinessTime('bake');
      return;
    }
    manualMixRef.current = +verifiedRepair.startTime;
    hasManuallyDragged.current = true;
    setHasDragged(true);
    setPendingStart(verifiedRepair.startTime);
    setPendingEatTime(verifiedRepair.eatTime);
    solverBlocksRef.current=repairBlocks;setLocalBlocks(repairBlocks);
    setStartComputed(true);
    setRecommendedHBF(null);
    setDismissedConflict(false);
    onChange(verifiedRepair.startTime, verifiedRepair.eatTime, repairBlocks, { preservePlan: true });
  };
  const editReadinessTime = (row: 'mix' | 'bake') => {
    if (startTimeInPast || row === 'bake') {
      if (row === 'bake') {
        dateInputRef.current?.scrollIntoView({ block: 'center', behavior: 'auto' });
        dateInputRef.current?.focus({ preventScroll: true });
      }
      return;
    }
    setFocusRow(row);
    beginRowEdit(row, +(row === 'mix' ? pendingStart : pendingEatTime));
  };
  const entryNightRuleOn=()=>!execution&&completedMixAt===undefined&&(yeastPctOverride!==undefined||prefYeastPctOverride!==undefined);
  /** The picker's inputs for the one automatic-plan function and its helpers (automaticCommercialPlan, round 15). */
  function planCtx():CommercialPlanContext{
    return {now:Date.now(),styleKey,kitchenTemp,fridgeTemp,flourStrength,tang,preheatMin,preheatExtraMin,exitLeadMin,planLadder,mixerType,numItems,mixingBatches,
      prefermentType,poolishStorage,bigaStorage,prefOffsetH,prefInFridge:prefGoesInFridge,poolishPeakAtMix,execution,completedMixAt,formulaValid:validateMadeFormula,
      targetDoughTemp,prefermentFlourPct,doughMassG,hydrationPct,flourTempC,
      yeastTiming:yeastTimingFor,prefTiming:prefYeastTimingFor,prefEnteredModes:prefYeastModes(true),prefYeastEntered:prefYeastPctOverride!==undefined};
  }
  function commercialCandidateInput(candidateBlocks:AvailabilityBlock[]=solverBlocksRef.current,inFridge=prefGoesInFridge,start=pendingStart,bake=pendingEatTime,method=prefermentType):EditInput {
    return commercialPlanInput(planCtx(),candidateBlocks,inFridge,start,bake,method);
  }
  function commercialRecommendation(candidateBlocks:AvailabilityBlock[],overrides:TimingOverrides,bake=pendingEatTime,start=new Date(+bake-_optimalMix*3600000)) {
    return commercialPlanRecommendation(planCtx(),candidateBlocks,overrides,bake,start);
  }
  function poolishLadder(overrides:TimingOverrides){
    return isSourdough?undefined:poolishLadderFor(planCtx(),overrides);
  }
  const [restartRevision,setRestartRevision]=useState(0);
  useEffect(()=>{if(!replanRequested)return;const timer=setInterval(()=>setRestartRevision(v=>v+1),30000);return()=>clearInterval(timer);},[replanRequested]);
  const restartOptions=useMemo(()=>{
    if(!replanRequested||execution||isSourdough||!eatTimeSet)return [];
    // Round 104: Simple offers no preferment the baker does not have (no Biga/Poolish for a baker who never chose one).
    const allMethods=['biga','poolish','none'] as const;
    const methods=mode==='simple'?allMethods.filter(method=>method==='none'||method===prefermentType):allMethods;
    const results=methods.flatMap(method=>{
      const modes=method==='poolish'?[true,false]:method==='biga'?bigaModes():[false];
      const choices=modes.map(inFridge=>{
        const start=new Date(+pendingEatTime-_optimalMix*3600000);
        const input=commercialCandidateInput(repairBlocks,inFridge,start,pendingEatTime,method);
        input.prefHours=method==='none'?0:prefTargetH(method,inFridge);
        return {inFridge,input};
      });
      const ladder=method==='poolish'&&poolishPeakAtMix&&!isSourdough?{peakAtMix:poolishPeakAtMix,storage:'auto' as const,timeSet:false}:undefined;
      const choice=method==='none'?{...choices[0],result:findFixedBakeSchedule(choices[0].input,{})}
        :ladder?recommendRipePoolish(choices,{}, {preferCold:kitchenTemp>=26,startThisEvening:kitchenTemp>=26},ladder)
        :method==='biga'?recommendBiga(choices,{},{preferCold:kitchenTemp>=26,startThisEvening:kitchenTemp>=26})
        :recommendPreferment(choices,{}, {preferCold:kitchenTemp>=26,startThisEvening:kitchenTemp>=26});
      return choice?.result.found?[{method,...choice,targetFit:Math.abs(choice.result.candidate.times.prefHours-choice.input.prefHours)<.01}]:[];
    });
    return results.sort((a,b)=>Number(b.method===prefermentType)-Number(a.method===prefermentType)||Number(b.targetFit)-Number(a.targetFit));
  // Re-run only on inputs that affect a whole-plan solve, never on proposal selection.
  },[restartRevision,replanRequested,execution,isSourdough,eatTimeSet,bigaStorage,+pendingEatTime,JSON.stringify(repairBlocks),kitchenTemp,fridgeTemp,styleKey,mixerType,numItems,mixingBatches,flourStrength,preheatMin,exitLeadMin,preheatExtraMin,prefermentType,targetDoughTemp,prefermentFlourPct,doughMassG,hydrationPct,flourTempC,poolishPeakAtMix,planLadder,mode]);
  // Round 37 (8): after "Not yet · Update plan" with no plan at this bake there is one state: the sheet's sentence and
  // its later bake. No "Updated plan" card saying no plan was found under it, and no stale Start Dough below.
  const replanNoPlan=replanRequested&&!execution&&!isSourdough&&restartOptions.length===0;
  const restartCard=replanRequested&&!execution&&!isSourdough?<section className="bh-start-status" aria-label={isFr?'Nouveau plan':'Updated plan'}>
    {restartOptions.length>0&&<p><strong>{isFr?'Plan actualisé':'Updated plan'} · {fmtCardDT(pendingEatTime,isFr)}</strong></p>}
    {restartOptions.length?<>
      <p>{restartOptions[0].method===prefermentType?(isFr?'Votre méthode reste possible. Voici les nouveaux horaires.':'Your method still works. Here are the updated times.'):(isFr?'Cette méthode convient mieux au temps disponible. La recette et les horaires seront actualisés.':'This method fits the time left better. Your recipe and times will update.')}</p>
      {restartOptions.map((option,index)=>{
        const name=option.method==='none'?(isFr?'Pâte directe':'Direct dough'):option.method==='biga'?'Biga':'Poolish';
        const times=option.result.candidate.times;
        const button=<button type="button" data-replan-method={option.method} className={index===0?'bh-start-primary':undefined} onClick={()=>{if(!validateScheduleCandidate({...option.input,now:Date.now()},times).valid){setRestartRevision(v=>v+1);return;}onAcceptReplan?.(option.method,times.start,times.bake,times.prefHours,option.inFridge,repairBlocks);}}>{isFr?'Utiliser ce plan':'Use this plan'} · {name}</button>;
        const summary=<p>{isFr?'Commencer':'Start'} · {fmtCardDT(new Date(+times.start-times.prefHours*3600000),isFr)}{option.method!=='none'?(option.inFridge?(isFr?' · Au réfrigérateur':' · Refrigerated'):option.method==='biga'?(isFr?' · Endroit frais':' · Cool spot'):(isFr?' · À température ambiante':' · Room temperature')):''}</p>;
        const mixSummary=option.method!=='none'?<p>{isFr?'Pétrir':'Mix dough'} · {fmtCardDT(times.start,isFr)}</p>:null;
        // A preferment brings its own yeast: say the entered amount goes before the baker switches.
        const replacesYeast=option.method!=='none'&&enteredYeastShownPct!==undefined?<p data-replaces-yeast>{isFr?`Cela remplace vos ${String(enteredYeastShownPct).replace('.',',')} % de levure.`:`This replaces your ${enteredYeastShownPct}% yeast.`}</p>:null;
        return index===0?<div key={option.method}>{summary}{mixSummary}{replacesYeast}{button}</div>:<details key={option.method}><summary>{name}</summary>{summary}{mixSummary}{replacesYeast}{button}</details>;
      })}
    </>:<p>{isFr?'Aucun plan complet trouvé pour cette cuisson. Choisissez une autre heure ou modifiez vos disponibilités ci-dessus.':'No complete plan found for this bake time. Choose another time or edit your availability above.'}</p>}
    <button type="button" className="bh-start-link" onClick={onCancelReplan}>{isFr?'Retour':'Back'}</button>
  </section>:null;
  const currentCandidate=isSourdough?validateCurrentStarterCandidate(repairBlocks):validateScheduleCandidate(commercialCandidateInput(repairBlocks));
  const committedSchedule='validation' in currentCandidate?currentCandidate.validation.schedule:currentCandidate.schedule;
  const finalFridgeRemoval=getFinalFridgeRemoval(committedSchedule?.availabilityActions??[]);
  const fridgeBlocks=finalFridgeRemoval?repairBlocks.filter(block=>busyHit(finalFridgeRemoval,+block.from,+block.to)):[];
  const fridgeRemovalCovered=!!finalFridgeRemoval&&fridgeBlocks.length>0&&fridgeBlocks.every(block=>isFridgeRemovalCovered(finalFridgeRemoval,block));
  const canArrangeFridgeRemoval=!!finalFridgeRemoval&&+finalFridgeRemoval.at>=Date.now()&&fridgeBlocks.length>0;
  useEffect(()=>{
    const previous=lastFridgeArrangementRef.current;
    if(!finalFridgeRemoval||!canArrangeFridgeRemoval)setFridgeArrangementChanged(false);
    else if(previous&&(previous.at!==+finalFridgeRemoval.at||previous.bake!==+pendingEatTime))setFridgeArrangementChanged(true);
    lastFridgeArrangementRef.current=localBlocks.find(block=>block.fridgeRemoval)?.fridgeRemoval;
  },[localBlocks,canArrangeFridgeRemoval,finalFridgeRemoval?.at.getTime(),+pendingEatTime]);
  function setFridgeRemovalCovered(covered:boolean) {
    if(!finalFridgeRemoval||!canArrangeFridgeRemoval)return;
    // A commitment changes availability for this action only. Never invoke the
    // recommendation solver: accepting/undoing must preserve all chosen times.
    const nextBlocks=localBlocks.map(block=>{
      const {fridgeRemoval:_previous,...plain}=block;
      return covered&&busyHit(finalFridgeRemoval,+block.from,+block.to)
        ?{...plain,fridgeRemoval:{at:+finalFridgeRemoval.at,bake:+pendingEatTime}}:plain;
    });
    lastFridgeArrangementRef.current=covered?{at:+finalFridgeRemoval.at,bake:+pendingEatTime}:undefined;
    setFridgeArrangementChanged(false);
    solverBlocksRef.current=nextBlocks;setLocalBlocks(nextBlocks);
    onChange(pendingStart,pendingEatTime,nextBlocks,{preservePlan:true,prefOffsetHours:prefOffsetH,timingOverrides:manualTimesRef.current});
  }
  function coverAction(action:AvailabilityAction) {
    if(action.id===finalFridgeRemoval?.id&&+action.at===+finalFridgeRemoval.at){setFridgeRemovalCovered(true);return;}
    const entry={id:action.id,at:+action.at,end:action.end?+action.end:undefined};
    const next=repairBlocks.filter(block=>+block.from<=+pendingEatTime).map(block=>findAvailabilityConflicts([action],[block]).length
      ? {...block,coveredActions:[...(block.coveredActions??[]),entry]}:block);
    solverBlocksRef.current=next;setLocalBlocks(next);
    onChange(pendingStart,pendingEatTime,next,{preservePlan:true,prefOffsetHours:prefOffsetH,timingOverrides:manualTimesRef.current});
  }
  // Simple: keep the chosen bake time and take on every clashing step at once.
  function coverAllActions(actions:AvailabilityAction[]) {
    let next=repairBlocks.filter(block=>+block.from<=+pendingEatTime);
    let fridge=false;
    for(const action of actions){
      if(action.id===finalFridgeRemoval?.id&&+action.at===+finalFridgeRemoval.at){fridge=true;continue;}
      const entry={id:action.id,at:+action.at,end:action.end?+action.end:undefined};
      next=next.map(block=>findAvailabilityConflicts([action],[block]).length&&!block.coveredActions?.some(c=>c.id===entry.id&&c.at===entry.at)
        ? {...block,coveredActions:[...(block.coveredActions??[]),entry]}:block);
    }
    // Arrange the fridge removal in the same blocks (setFridgeRemovalCovered
    // reads the pre-tap blocks and would drop the covers just added).
    if(fridge&&finalFridgeRemoval&&canArrangeFridgeRemoval){
      const removal={at:+finalFridgeRemoval.at,bake:+pendingEatTime};
      next=next.map(block=>busyHit({id:'cold-out-2',at:new Date(removal.at)},+block.from,+block.to)?{...block,fridgeRemoval:removal}:block);
      lastFridgeArrangementRef.current=removal;setFridgeArrangementChanged(false);
    }
    solverBlocksRef.current=next;setLocalBlocks(next);
    onChange(pendingStart,pendingEatTime,next,{preservePlan:true,prefOffsetHours:prefOffsetH,timingOverrides:manualTimesRef.current});
  }
  const currentCandidateValid=currentCandidate.valid;
  // A chosen yeast amount whose fermentation is longer than the time left before the bake.
  const yeastTooSlow=!isSourdough&&yeastPctOverride!==undefined&&!!yeastTiming&&yeastTiming.center>(+pendingEatTime-Date.now())/3600000;
  // Say why this bake time doesn't work, never just that it doesn't.
  const planStateReason=(()=>{
    if('message' in currentCandidate&&currentCandidate.message)return currentCandidate.message;
    if(yeastTiming&&!isSourdough&&yeastPctOverride!==undefined){
      const h=formatDuration(Math.round(yeastTiming.center*4)/4,isFr?'fr':'en');
      const clash=readinessConflicts[0];
      return isFr?`Avec cette quantité de levure, la pâte a besoin d’environ ${h} : pétrissage ${fmtCardDT(pendingStart,isFr)}${clash?', pendant une indisponibilité':''}. Choisissez une heure de cuisson plus loin, ou moins de levure.`
        :`With this yeast amount the dough needs about ${h}: mixing at ${fmtCardDT(pendingStart,isFr)}${clash?', during unavailable time':''}. Pick a later bake time, or use less yeast.`;
    }
    const issue='issue' in currentCandidate?currentCandidate.issue:null;
    const conflictId='conflict' in currentCandidate&&typeof currentCandidate.conflict==='string'?currentCandidate.conflict:undefined;
    const busy=readinessConflicts[0];
    if((issue==='busy'||busy)&&(busy||conflictId)){
      const id=busy?.action.id??conflictId!;
      const name=foldActionLabel(id,locale,mixingBatches)??(conflictNames[id]??['Une étape','A step'])[isFr?0:1];
      const label=busy?.block.label;
      const when=busyWhen({labels:[label??''],fr:isFr,workHours:presetHours('work'),spanText:busy&&!(label??'').trim()?otherBakeSpansText([{from:busy.block.from,to:busy.block.to}],isFr):undefined});
      return `${name}${busy?` ${isFr?'à':'at'} ${fmtCardDT(busy.action.at,isFr)}`:''} ${isFr?'tombe':'falls'} ${when}.`;
    }
    if(issue==='range')return isFr?'À cette heure, la pâte ne serait pas prête au bon moment.':'At this time, the dough would not be ready when you bake.';
    if(issue==='past'||issue==='date'||issue==='timing')return isFr?'Il ne reste pas assez de temps pour préparer la pâte avant cette cuisson.':'There is not enough time left to prepare the dough before this bake.';
    if(issue==='preferment')return isFr?'Le préferment ne peut pas être prêt pour cette cuisson.':'The preferment cannot be ready for this bake.';
    return isFr?'Cette heure de cuisson ne permet pas un planning complet.':'This bake time does not allow a complete plan.';
  })();
  useEffect(()=>{onScheduleValidityChange?.(currentCandidateValid);},[currentCandidateValid,onScheduleValidityChange]);
  useEffect(()=>{if(!isSourdough)onPrefermentValidityChange?.(currentCandidateValid);},[isSourdough,currentCandidateValid,onPrefermentValidityChange]);
  useEffect(()=>{if(isSourdough)onStarterTimingValidityChange?.((completedMixAt!==undefined||starterTimingValid)&&currentCandidateValid);},[isSourdough,completedMixAt,starterTimingValid,currentCandidateValid,onStarterTimingValidityChange]);
  /** Take the nearest mix that keeps a complete plan, as a pin (round 7, Task 2). */
  function applyNearestKeptMix(){
    if(!unkeptPin?.nearest)return;
    const overrides=normalizeTimingOverrides({...manualTimesRef.current,mix:unkeptPin.nearest,feed:undefined,feedLocked:undefined,refresh:undefined});
    rememberOverrides(overrides);setUnkeptPin(null);
    replanCurrentSchedule(solverBlocksRef.current,overrides);
  }
  /** The mix nearest a pinned one that keeps a complete plan with these busy times (30 min steps, up to
   * 8 h either way, earlier first at equal distance); null when none (round 7, Task 2). */
  function* nearestKeptMixG(mixMs:number,candidateBlocks:AvailabilityBlock[]):SearchWork<number|null>{
    const step=1800000,now=Date.now();
    for(let k=1;k<=16;k++)for(const at of [mixMs-k*step,mixMs+k*step]){
      if(at<=now||at>=+pendingEatTime)continue;
      // As replanStarter will search it (searchStarterCandidate keeps the storage of a pinned plan).
      if((yield* searchStarterCandidateG({mix:at,feed:null,refresh:null},candidateBlocks,true))?.valid)return at;
    }
    return null;
  }

  /** The preferment hours a plan without a fit shows: within its storage's window, never starting before the next quarter hour. */
  function shownPrefHours(hours:number,start:Date,inFridge:boolean){
    const window=commercialPrefermentWindow(prefermentType,inFridge,kitchenTemp,styleKey,fridgeTemp);
    return Math.max(0,Math.min(hours,window?.max??hours,Math.floor((+start-earliestQuarterStart(Date.now()))/900000)/4));
  }
  // Round 55 (Bangkok: a sourdough pizza with work and sleep blocked the page 45–70 s): one replan's mix searches share a
  // wall-clock budget; past it each scan stops with what it found (the later-bake search goes on in slices, round 28).
  // Harnesses lift it with window.__bhSearchBudgetMs, as for that search.
  // Round 56 (owner: the search never freezes the page): a sourdough replan runs in slices (runSearchJob): its first slice
  // at once, the rest between frames, a newer replan cancelling it; `onDone` runs once its plan is applied.
  function replanCurrentSchedule(candidateBlocks:AvailabilityBlock[],overrides:TimingOverrides,resetRecommendation=false,removingOnly=false,onDone?:()=>void) {
    const work=(function*():SearchWork<void>{
      const outer=searchDeadlineRef.current==null;
      if(outer){const lifted=typeof window!=='undefined'&&(window as unknown as {__bhSearchBudgetMs?:number}).__bhSearchBudgetMs;searchDeadlineRef.current=performance.now()+(lifted||REPLAN_SEARCH_BUDGET_MS);}
      try{yield* replanCurrentScheduleNowG(candidateBlocks,overrides,resetRecommendation,removingOnly);}finally{if(outer)searchDeadlineRef.current=null;}
    })();
    if(!isSourdough){runSync(work);onDone?.();return;}
    startReplanJob(work,onDone);
  }
  function* replanCurrentScheduleNowG(candidateBlocks:AvailabilityBlock[],overrides:TimingOverrides,resetRecommendation=false,removingOnly=false):SearchWork<void> {
    // Round 42 (11): a suggested bake found with a raised levain (starterLeversAt) was judged then with the jar's
    // amounts at the requested bake's feed-to-mix hours; once chosen, the plan's own hours change what
    // canRaiseStarterPct reads, and the raise was refused, so the fewest-busy fallback (S1) replaced the suggestion's
    // plan with one whose autolyse fell in the night. The chosen bake's own % stays allowed for that bake.
    // Historical preparation is immutable; changing availability cannot restart it.
    // Round 142 (Luca: his 0.3 % was accepted in Fine-tune, then refused): a planner opened on a made recipe seeds the biga's hours
    // with its default (48 h), so a plan of 24 h read as begun yesterday and was never replanned. The plan's own hours are the page's.
    const planPrefH=recipeGenerated&&savedPrefOffsetHours!==undefined&&Number.isFinite(savedPrefOffsetHours)&&+pendingStart===+startTime?savedPrefOffsetHours:prefOffsetH;
    const pastPreparation=startTimeInPast||(recipeGenerated&&!execution&&!replanRequested&&movedBakeRef.current!==+pendingEatTime&&(+pendingStart<=Date.now()||(!isSourdough&&hasPrefActive&&+pendingStart-planPrefH*3600000<Date.now())));
    if(!eatTimeSet||pastPreparation){onChange(pendingStart,pendingEatTime,candidateBlocks,{preservePlan:true,timingOverrides:overrides});return;}
    resumeFrozenRef.current=false;
    acceptedBakeRef.current=+pendingEatTime;
    if(isSourdough){
      const leverPct=appliedLeverRef.current&&appliedLeverRef.current.bake===+pendingEatTime?appliedLeverRef.current.pct:null;
      const mayRaise=(pct:number,ratios:number[])=>pct===leverPct||!!canRaiseStarterPct?.(pct,ratios);
      // The default levain % first (a planner-raised % is never its own baseline).
      // Once feeds are recorded the levain is built for the plan's %: it is the baseline (holdStarterPct).
      const baseFactor=baseBulkFactor();
      // Round 62 (night rule, binding): the whole search, run once as usual; with the counter starter's depletion deferred
      // it may run again (searchAll) with the deferral off (main's plan) and with a night cap.
      type SearchOutcome={checked:ReturnType<typeof evaluateStarterCandidate>|null;raisedPct:number|null;foundValid:boolean;unkept:{mix:number;nearest:number|null}|null};
      const searchAll=function*():SearchWork<SearchOutcome>{
        probeBulkFactorRef.current=baseFactor;
        let checked:ReturnType<typeof evaluateStarterCandidate>|null=null;
        let raisedPct:number|null=null;
        let foundValid=false;
        let unkept:{mix:number;nearest:number|null}|null=null;
        try{
        checked=yield* replanStarterG(candidateBlocks,overrides);
        // Relaxing constraints must never discard an agenda still feasible at its
        // exact original times. Recheck method, maturity, folds and every action.
        if(removingOnly && !checked && solverResult && currentCandidateValid){
          const retained=validateCurrentStarterCandidate(candidateBlocks);
          if(retained.valid)checked=retained;
        }
        foundValid=!!checked;
        // A failed full-agenda search must not leave the previous automatic
        // starter events on screen under newly enabled blockers. Recompute the
        // starter recommendation, but keep the complete-plan gate invalid.
        // Explicit baker pins are never discarded by this fallback.
        if(!checked&&Object.keys(overrides).length===0){
          const fresh=evaluateStarterCandidate({mix:null,feed:null,refresh:null},candidateBlocks,undefined,false);
          if(fresh.probe.result && fresh.validation.reason!=='timing' && fresh.validation.reason!=='date')checked=fresh;
          // A biologically valid starter agenda can still have a blocked dough
          // action (for example an early bake). Preserve its available feed times.
          if(!fresh.valid && fresh.validation.reason!=='busy' && candidateBlocks.length){
            // Find a biologically feasible plan at the requested bake time. Keep
            // its conflicts visible so the baker can explicitly arrange each action.
            const open=yield* searchStarterCandidateG({mix:null,feed:null,refresh:null},[],false);
            if(open?.valid&&open.probe.result){
              const covered=evaluateStarterCandidate({mix:+open.probe.start,feed:null,refresh:null},
                candidateBlocks,undefined,false,open.probe.result);
              if(covered.valid||covered.validation.reason==='busy')checked={...covered,probe:open.probe};
            }
          }
        }
        // The dough's warm bulk does not fit the free time at the default levain %:
        // a larger inoculation shortens it (starterBulkFactor, Craig's regression),
        // smallest raise first and never above AUTO_STARTER_MAX_PCT, when there is
        // enough starter for every planned feed. Never over a baker-entered %
        // (canRaiseStarterPct is absent then). Still nothing: another day, as before.
        if(!foundValid&&canRaiseStarterPct&&styleKey&&candidateBlocks.length&&planningMode==='last_fed'){
          for(const pct of raisedStarterPcts(kitchenTemp)){
            probeBulkFactorRef.current=starterBulkFactorFor(pct,kitchenTemp);
            const raised=yield* replanStarterG(candidateBlocks,overrides,true);
            if(!raised?.valid||!raised.probe.result)continue;
            const now=Date.now();
            const ratios=raised.probe.result.starterEvents.filter(e=>['refresh','intermediate_refresh','pre_mix'].includes(e.kind)&&+e.time>=now)
              .sort((a,b)=>+a.time-+b.time).map(e=>e.feedingRatio??nextFeedRatio);
            if(!mayRaise(pct,ratios))break; // more starter is needed at every higher %
            checked=raised;raisedPct=pct;foundValid=true;break;
          }
        }
        // Round 29 (B1): a counter starter with still no plan, at the default levain % and after every raise: the fridge
        // hold with its refresh after a busy time (holdLaterRef), through the same search (its ratio passes included).
        // Last, so every plan the established search and the raised levain find is unchanged.
        if(!foundValid&&candidateBlocks.length&&planningMode==='last_fed'&&starterLocation==='rt'&&completedMixAt===undefined&&!execution){
          holdLaterRef.current=true;
          try{
            probeBulkFactorRef.current=baseFactor;
            const later=yield* replanStarterG(candidateBlocks,overrides);
            if(later?.valid&&later.probe.result){checked=later;raisedPct=null;foundValid=true;}
            // Then the raised levain, as above (smallest first, only where the jar holds enough starter).
            if(!foundValid&&canRaiseStarterPct&&styleKey)for(const pct of raisedStarterPcts(kitchenTemp)){
              probeBulkFactorRef.current=starterBulkFactorFor(pct,kitchenTemp);
              const raised=yield* replanStarterG(candidateBlocks,overrides,true);
              if(!raised?.valid||!raised.probe.result)continue;
              const now=Date.now();
              const ratios=raised.probe.result.starterEvents.filter(e=>['refresh','intermediate_refresh','pre_mix'].includes(e.kind)&&+e.time>=now)
                .sort((x,y)=>+x.time-+y.time).map(e=>e.feedingRatio??nextFeedRatio);
              if(!mayRaise(pct,ratios))break;
              checked=raised;raisedPct=pct;foundValid=true;break;
            }
          }finally{holdLaterRef.current=false;}
        }
        // Round 53 (owner): no plan with the style's cold fits this bake, in a hot kitchen (sameDayLevainWindowH): the
        // same-day room plan, mixed and baked the same day, at the default levain % (or the baker's), when the search finds
        // one clear of the busy times and with no hands-on step 22:00–07:00 the baker did not declare free. Last, so every
        // plan the earlier passes find is unchanged.
        if(!foundValid&&overrides.mix==null&&completedMixAt===undefined&&!execution&&!keptStarterPlan&&sameDayWindow(baseFactor)){
          sameDayRef.current=true;
          try{
            probeBulkFactorRef.current=baseFactor;
            const sameFound=yield* replanStarterG(candidateBlocks,overrides);
            const same=yield* sameDayOnGridG(sameFound,candidateBlocks,pendingEatTime);
            if(same&&!sameDayNightSteps(same,candidateBlocks,pendingEatTime).length){checked=same;raisedPct=null;foundValid=true;}
          }finally{sameDayRef.current=false;}
        }
        // Round 134: a fridge starter with still no plan: the floor of one feed (oneFeedRef), at the default levain %, then the
        // raised ones. After every other pass, so every plan they find is unchanged.
        if(!foundValid&&planningMode==='last_fed'&&starterLocation==='fridge'&&completedMixAt===undefined&&!execution&&!keptStarterPlan){
          oneFeedRef.current=true;
          try{
            for(const pct of [null,...(canRaiseStarterPct&&styleKey?raisedStarterPcts(kitchenTemp):[])]){
              probeBulkFactorRef.current=pct===null?baseFactor:starterBulkFactorFor(pct,kitchenTemp);
              const one=yield* replanStarterG(candidateBlocks,overrides,pct!==null);
              if(!one?.valid||!one.probe.result)continue;
              if(pct!==null&&!mayRaise(pct,one.probe.result.starterEvents.filter(e=>['refresh','intermediate_refresh','pre_mix'].includes(e.kind)&&+e.time>=Date.now())
                .sort((x,y)=>+x.time-+y.time).map(e=>e.feedingRatio??nextFeedRatio)))break;
              checked=one;raisedPct=pct;foundValid=true;break;
            }
          }finally{oneFeedRef.current=false;}
        }
        // Round 27 (S1, owner: "very important"): no plan clear of the busy times at this bake → the plan with the
        // fewest starter and dough steps inside them is the one shown (and kept with Keep), before every other
        // preference. Without busy times, or once a plan fits, nothing changes.
        if(!foundValid&&candidateBlocks.length&&Object.keys(overrides).length===0&&completedMixAt===undefined&&!execution&&!keptStarterPlan){
          probeBulkFactorRef.current=baseFactor;
          const fewer=yield* fewestBusyPlanG(checked,candidateBlocks);
          if(fewer)checked=fewer;
        }
        // A pinned mix that can no longer be kept (round 7, Task 2: a confirmed mix, then Nights) keeps the plan
        // on screen at that mix (the displayed plan, judged against the new busy times), so the time editor and
        // its ways on remain: the nearest mix that works (unkeptPin.nearest) and Return to recommended times.
        // Never valid: the recipe still waits for a plan that fits.
        if(!foundValid&&overrides.mix!=null&&+pendingStart===overrides.mix&&completedMixAt===undefined&&!execution&&displayStarterEvents.length){
          probeBulkFactorRef.current=baseFactor;
          const kept=validateCurrentStarterCandidate(candidateBlocks);
          if(!kept.valid&&kept.probe.result&&+kept.probe.start===overrides.mix&&kept.probe.result.starterEvents.length){
            checked=kept;
            unkept={mix:overrides.mix,nearest:yield* nearestKeptMixG(overrides.mix,candidateBlocks)};
          }
        }
        }finally{probeBulkFactorRef.current=null;}
        return {checked,raisedPct,foundValid,unkept};
      };
      let {checked,raisedPct,foundValid,unkept}=yield* searchAll();
      // Round 62 (night rule, binding: no new hands-on step 22:00–07:00 the baker did not declare free). A plan made with
      // the depletion deferred is taken only when its starter and dough steps there are no more than those of main's plan
      // for the same inputs (the deferral off: deferModeRef). Else the search runs again deferred, with candidates capped
      // at main's count (nightCapRef, candidateValid); else main's plan is the plan. Only when the deferred plan has such
      // steps, so every other plan is searched once, as before.
      // A deferred search that finds no plan clear of the busy times gives way to main's search: its fallback (S1) is
      // re-solved at the ratio it recommends and could drift from main's night steps; main's fallback is the base one.
      if(starterDepletionDeferred(pendingEatTime)&&!foundValid&&completedMixAt===undefined&&!execution&&!keptStarterPlan){
        deferModeRef.current='off';
        try{({checked,raisedPct,foundValid,unkept}=yield* searchAll());}finally{deferModeRef.current='auto';}
      }
      else if(starterDepletionDeferred(pendingEatTime)&&checked?.probe.result&&completedMixAt===undefined&&!execution&&!keptStarterPlan
        &&planNightSteps(checked,candidateBlocks)>0){
        const deferredNight=planNightSteps(checked,candidateBlocks);
        let main:SearchOutcome;
        deferModeRef.current='off';
        try{main=yield* searchAll();}finally{deferModeRef.current='auto';}
        const mainNight=main.checked?.probe.result?planNightSteps(main.checked,candidateBlocks):Infinity;
        if(deferredNight>mainNight){
          let capped:SearchOutcome|null=null;
          if(main.checked?.probe.result){
            nightCapRef.current=mainNight;
            try{capped=yield* searchAll();}finally{nightCapRef.current=null;}
          }
          // A capped plan is taken only when it fits: a fallback that does not fit would be re-solved at the ratio it
          // recommends (the ratio-apply effect), away from the count it was capped at; main's fallback is the base one.
          const cappedOk=!!capped?.checked?.probe.result&&planNightSteps(capped.checked,candidateBlocks)<=mainNight&&capped.foundValid
            &&(capped.checked.probe.result.recommendedNextFeedRatio??null)===(main.checked?.probe.result?.recommendedNextFeedRatio??null);
          ({checked,raisedPct,foundValid,unkept}=cappedOk?capped!:main);
        }
      }
      // Round 66 (T2, one jar for two sourdough bakes): another live sourdough bake feeds the jar for its levain. A plan
      // that builds this levain from that very feed (its mix in the feed's ready window) is preferred whenever one is
      // valid for this bake: no own feed claims the jar beside it. Only with another sourdough bake (rule B) and no pin.
      let jarTaken=false;
      if(jarFeeds.length&&planningMode==='last_fed'&&Object.keys(overrides).length===0&&completedMixAt===undefined&&!execution&&!keptStarterPlan&&!holdStarterPct&&!replanRequested){
        const jar=yield* sharedJarPlanG(foundValid?checked:null,checked,candidateBlocks,baseFactor);
        // The other bake's busy times by its own steps' minutes go with the shared plan (the page keeps the blocks committed).
        if(jar){checked=jar.checked;raisedPct=null;foundValid=true;unkept=null;jarTaken=true;
          if(jar.blocks!==candidateBlocks){candidateBlocks=jar.blocks;solverBlocksRef.current=jar.blocks;setLocalBlocks(jar.blocks);}}
      }
      // Round 115: the longer bulk of a cool kitchen, else three quarters of today's, when this bake's plan allows it.
      // A plan with a recorded step keeps the bulk it was made with, unless that no longer fits.
      let longNow=longBulkKept();
      if(longNow&&!foundValid&&!checked?.valid&&completedMixAt===undefined){
        const plain=yield* plainBulkPlanG(candidateBlocks,overrides);
        if(plain){checked=plain;foundValid=true;unkept=null;longNow=false;}
      }else if(!longNow&&foundValid&&checked?.valid&&!jarTaken&&completedMixAt===undefined&&!execution&&!keptStarterPlan){
        // Round 124 (p2, two rounds): a plan asked for after a missed starter too: its sheet offered the whole night's rise,
        // and the tap gave 3 h 15 at 19 °C with 27 % levain.
        const pins:StarterPins={mix:overrides.mix??null,feed:overrides.feed??null,refresh:overrides.refresh??null};
        const better=yield* coolBulkPreferenceG(checked,raisedPct!==null?starterBulkFactorFor(raisedPct,kitchenTemp):baseFactor,raisedPct,candidateBlocks,pins,Object.keys(overrides).length>0,pendingEatTime,canRaiseStarterPct?mayRaise:null);
        if(better){checked=better.checked;raisedPct=better.pct;longNow=better.long;}
      }
      // Round 120: still no plan, at the feed ratio the search settled on (another one is applied and searched again first):
      // the whole rise overnight, with less levain.
      if(!foundValid&&((checked?.probe.result?.recommendedNextFeedRatio??nextFeedRatio)===nextFeedRatio||overnightAtRef.current===`${+pendingEatTime}/${nextFeedRatio}`)&&canRaiseStarterPct&&!holdStarterPct&&planningMode==='last_fed'&&Object.keys(overrides).length===0&&completedMixAt===undefined&&!execution&&!keptStarterPlan){
        const night=yield* coolBulkPreferenceG(null,1,null,candidateBlocks,{mix:null,feed:null,refresh:null},false,pendingEatTime,mayRaise);
        if(night){checked=night.checked;raisedPct=night.pct;longNow=night.long;foundValid=true;unkept=null;
          overnightAtRef.current=`${+pendingEatTime}/${night.checked.probe.result?.recommendedNextFeedRatio??nextFeedRatio}`;}
      }
      // Always said with the plan (the longer bulk too): a replan running from an earlier render cannot tell what the page holds now.
      if(!(holdStarterPct&&raisedPct===null))onAutoStarterPctChange?.(raisedPct);
      onLongBulkChange?.(longNow);
      setSearchFailed(!foundValid);
      setUnkeptPin(unkept);
      if(checked){
        const result=checked.probe.result!;
        checked.probe.effects.forEach(effect=>effect());
        sourdoughPlanBlockedRef.current=false;
        const recoveryResolved=replanRequested&&checked.valid&&result.starterEvents.every(event=>!['refresh','intermediate_refresh','pre_mix'].includes(event.kind)||+event.time>Date.now());
        const committedOverrides={...overrides};
        if(recoveryResolved){
          // Keep the exact validated recovery on reload. Otherwise the normal
          // solver may replace its future feed with a fresh "now" action.
          const refresh=result.starterEvents.find(event=>event.kind==='refresh');
          const feed=result.starterEvents.find(event=>event.kind==='pre_mix');
          if(refresh)committedOverrides.refresh=+refresh.time;
          if(feed)committedOverrides.feed=+feed.time;
          rememberOverrides(committedOverrides);
        }
        manualMixRef.current=committedOverrides.mix??null;manualFeed2Ref.current=committedOverrides.feed??null;manualRefreshRef.current=committedOverrides.refresh??null;
        // Round 123: this planner may leave in the very update that shows its plan (starter page → bake time), before its own
        // effect passes the feed ratio on (`applyRecommendedRatio`): the next planner takes it from here.
        {const rec=checked.probe.result?.recommendedNextFeedRatio;leavingRatio=ratioMode==='recommend'&&nextFeedRatioOverride===null&&rec!=null&&rec!==nextFeedRatio&&!ratioApplyHistoryRef.current.includes(rec)?{ratio:rec,start:+checked.probe.start,bake:+pendingEatTime}:null;}
        setPendingStart(checked.probe.start);
        onChange(checked.probe.start,pendingEatTime,candidateBlocks,{preservePlan:true,timingOverrides:committedOverrides,starterRecoveryResolved:recoveryResolved,starterPlan:{events:result.starterEvents,fridgeOutTime:result.fridgeOutTime,usingPeak2:result.usingPeak2,feed2Time:result.feed2Time,starterFridgeInTime:result.starterFridgeInTime}});
      }else{
        // An unsuccessful solve must clear the old plan's future timestamps.
        // Otherwise a bake-time edit leaves a previous bake's feeds on screen.
        // A pin with no plan to keep (none displayed yet) stays the editor's mix, so the editor and its ways on
        // remain (round 7, Task 2); otherwise the next quarter, as before.
        const pinStays=overrides.mix!=null&&overrides.mix>Date.now()&&overrides.mix<+pendingEatTime&&completedMixAt===undefined&&!execution;
        const unresolvedStart=pinStays?new Date(overrides.mix!):new Date((Math.floor(Date.now()/900000)+1)*900000);
        if(pinStays){const nearest=yield* nearestKeptMixG(overrides.mix!,candidateBlocks);setUnkeptPin({mix:overrides.mix!,nearest});}
        setPendingStart(unresolvedStart);
        setSolverResult(null);
        onFeedTimeChange?.(null);onFeed2TimeChange?.(null);
        onFridgeOutTimeChange?.(null);onStarterFridgeInTimeChange?.(null);
        onStarterPeakTimeChange?.(null);onUsingPeak2Change?.(false);
        onStarterEventsChange?.([]);
        onChange(unresolvedStart,pendingEatTime,candidateBlocks,{preservePlan:true,timingOverrides:overrides,starterPlan:{events:[],fridgeOutTime:null,usingPeak2:false,feed2Time:null,starterFridgeInTime:null}});
      }
    }else{
      // Round 11: a baker-entered amount gets the page's plan (yeastEntry `entryPlan`: clear of busy times and of new
      // night steps when it can be, else with night steps, the baker's own nights covered; decision O1), applied as
      // found so the night line, the Recipe and Preparation name the plan that is saved (a busy-time change too: the
      // baker's nights then read as O1 says). A pinned time, or a busy time removed, keeps the search.
      if(!removingOnly&&entryNightRuleOn()&&planEntry&&overrides.mix===undefined&&overrides.pref===undefined){
        const shared=planEntry(candidateBlocks,pendingEatTime);
        const storage=shared?.inFridge??prefGoesInFridge;
        // Judged with the shape and window it was found with (the page's exitLeadMin follows once the busy times reach it).
        // Round 17: the plan's own shape, the engine's plain plan included (`undefined`), never the shape of the plan on screen.
        const check=shared?validateScheduleCandidate({...commercialCandidateInput(shared.blocks,storage,shared.times.start,pendingEatTime),exitLeadMin:shared.shape,window:()=>shared.window,prefHours:shared.times.prefHours},shared.times):null;
        if(shared&&check?.valid){
          if(hasPrefActive)noteChosenStorage(storage);
          setSearchFailed(false);
          solverBlocksRef.current=shared.blocks;setLocalBlocks(shared.blocks);
          setPendingStart(shared.times.start);setPrefOffsetH(shared.times.prefHours);setStartComputed(true);
          setPrefAlgoRed(false);setWindowTooShort(false);
          onChange(shared.times.start,pendingEatTime,shared.blocks,{preservePlan:true,prefOffsetHours:shared.times.prefHours,prefInFridge:storage,timingOverrides:overrides});
          return;
        }
      }
      // Round 140 (Claire: sleep off, then on again, moved a brioche from 4:30pm to 8:45pm without a word): the same answers
      // give the plan the page opened with. The automatic plan is one function; the search below is for a time the baker
      // set, an entered amount, a step already done, or a bake the automatic plan does not fit.
      if(resetRecommendation&&!execution&&completedMixAt===undefined&&!Object.keys(overrides).length&&yeastPctOverride===undefined&&!fridgeTimeH&&prefYeastPctOverride===undefined){
        const plan=automaticCommercialPlan(planCtx(),candidateBlocks,pendingEatTime,overrides);
        const storage=plan.kind==='preferment'?plan.chosen.inFridge:prefGoesInFridge,prefHours=plan.times?.prefHours??0;
        const check=plan.times&&(plan.kind!=='preferment'||plan.chosen.result.found)
          ?validateScheduleCandidate({...commercialCandidateInput(candidateBlocks,storage,plan.times.start),prefHours},{start:plan.times.start,bake:pendingEatTime,prefHours}):null;
        if(plan.times&&check?.valid){
          if(hasPrefActive)noteChosenStorage(storage);
          setSearchFailed(false);setPendingStart(plan.times.start);setPrefOffsetH(prefHours);setStartComputed(true);
          setPrefAlgoRed(false);setWindowTooShort(false);
          onChange(plan.times.start,pendingEatTime,candidateBlocks,{preservePlan:true,prefOffsetHours:prefHours,prefInFridge:storage,timingOverrides:overrides});
          return;
        }
      }
      const searchOnce=()=>{
      // A cool-spot biga the planner chose keeps its no-night-step rule on every replan (D1).
      const plainInput=commercialCandidateInput(candidateBlocks);
      const input=prefermentType==='biga'&&!prefGoesInFridge&&bigaStorage==='auto'?withoutNightSteps(plainInput):plainInput;
      if(resetRecommendation){
        // Re-seed from the current model's preferred centre, not the manual time.
        input.start=new Date(+pendingEatTime-_optimalMix*3600000);
        input.at=input.start;
        input.prefHours=hasPrefActive?prefTargetH(prefermentType,prefGoesInFridge):0;
      }
      const ladder=hasPrefActive?poolishLadder(overrides):undefined;
      const keptPins={mix:overrides.mix===undefined?undefined:new Date(overrides.mix),preferment:execution&&execution.method!=='none'?new Date(execution.actualAt):overrides.pref===undefined?undefined:new Date(overrides.pref)};
      // The kept storage, with the same poolish levers as a fresh recommendation. Only a lever that
      // moves the plan replaces the kept search; otherwise this path runs exactly as before.
      const ripened=!resetRecommendation&&ladder&&(poolishStorage==='auto'||prefGoesInFridge===(poolishStorage==='fridge'))
        ?ripenFixedPoolish(input,prefGoesInFridge,keptPins,{...ladder,optionFor:inFridge=>commercialCandidateInput(candidateBlocks,inFridge)}):null;
      let recommendation=resetRecommendation&&hasPrefActive?commercialRecommendation(candidateBlocks,overrides)
        :ripened&&(ripened.lever==='fridge'||ripened.lever==='later')?ripened:null;
      let result=recommendation?.result??findFixedBakeSchedule(input,keptPins);
      // A kept biga storage with no plan: the biga's own order (fridge, then a cool spot, D1) before a clash is shown.
      if(!result.found&&!recommendation&&prefermentType==='biga'&&!execution&&completedMixAt===undefined&&bigaModes().length>1){
        const alt=commercialRecommendation(candidateBlocks,overrides);
        if(alt.result.found){recommendation=alt;result=alt.result;}
      }
      return {input,recommendation,result};
      };
      const {input,recommendation,result}=searchOnce();
      const usable=result.found||result.preparationRepaired;
      const storage=usable&&recommendation?recommendation.inFridge:prefGoesInFridge;
      if(usable&&recommendation)noteChosenStorage(storage);
      setSearchFailed(!result.found);
      // A chosen yeast amount fixes the length even when no free slot fits it:
      // show that start (and its clash) rather than leaving the old one.
      const yeastStart=!usable?yeastTimingFor(pendingEatTime,candidateBlocks):null;
      // No clash-free plan and no explicit mix time: use the plan that needs
      // the baker during the fewest busy moments, not the previous start.
      const least=!usable&&!yeastStart&&!hasPrefActive&&overrides.mix===undefined&&result.leastConflict
        ?result.leastConflict.candidate.times:null;
      const shown=usable?result.candidate.times:yeastStart?{start:new Date(Math.round((+pendingEatTime-yeastStart.center*3600000)/900000)*900000),bake:pendingEatTime,prefHours:hasPrefActive?input.prefHours:0}:least??{start:pendingStart,bake:pendingEatTime,prefHours:prefYeastTimingFor(prefermentType,storage)?.hours??prefOffsetH};
      // A plan shown without a fit never starts its preferment in the past (round 9, bug H): it starts at the next quarter hour at the
      // earliest; nor holds it longer than its storage takes (round 11: a cool-spot biga read 24 h).
      const times=!usable&&hasPrefActive&&!execution?{...shown,prefHours:shownPrefHours(shown.prefHours,shown.start,storage)}:shown;
      setPendingStart(times.start);setPrefOffsetH(times.prefHours);setStartComputed(true);
      setPrefAlgoRed(!result.found);setWindowTooShort(false);
      onChange(times.start,pendingEatTime,candidateBlocks,{preservePlan:true,prefOffsetHours:times.prefHours,prefInFridge:storage,timingOverrides:overrides});
    }
  }
  useEffect(()=>{if(replanRequested&&execution&&!completedMixAt)replanCurrentSchedule(repairBlocks,{},true);},[replanRequested]);
  const readinessPanel = !(isSourdough && planningMode === 'last_fed' && lastFedAge === null) && (
        <FermentationReadiness
          isFr={isFr}
          compact
          showRange={false}
          showConfirmation={lastEditedRow === 'mix'}
          mixTime={pendingStart}
          bakeTime={pendingEatTime}
          windowFrom={readinessWindowFrom}
          windowTo={readinessWindowTo}
          isSourdough={isSourdough}
          prefermentType={prefermentType}
          starterPeak={readinessUnsupported ? null : solverResult?.peakTime ?? null}
          starterState={readinessUnsupported ? null : solverResult?.starterPillState ?? null}
          blocked={simpleKnownPeakConflict || sourdoughPlanBlockedRef.current || startInvalid || windowTooShort || !!solverResult?.windowTooShort || !commercialPrefValid}
          overdue={restoredPrepOverdue}
          busy={readinessConflicts.some(conflict => conflict.action.id === 'mix')}
          conflictDescription={conflictDescription}
          repairLabel={verifiedRepair ? `${verifiedRepair.kind === 'start' ? (isFr ? 'Pétrir à ' : 'Mix at ') : (isFr ? 'Cuire à ' : 'Bake at ')}${fmtCardDT(verifiedRepair.kind === 'start' ? verifiedRepair.startTime : verifiedRepair.eatTime, isFr)}` : undefined}
          onApplyRepair={verifiedRepair ? applyVerifiedRepair : undefined}
          kitchenTemp={kitchenTemp}
          fridgeTemp={fridgeTemp}
          canEdit={!startTimeInPast}
          unavailableReason={startTimeInPast ? 'started' : readinessUnsupported ? 'unsupported' : undefined}
          onEditMix={() => editReadinessTime('mix')}
          onEditBake={() => editReadinessTime('bake')}
          onReviewAvailability={() => {
            if(availabilityControlsRef.current)availabilityControlsRef.current.open=true;availabilityControlsRef.current?.scrollIntoView({ block: 'center', behavior: 'auto' });
            availabilityControlsRef.current?.focus({ preventScroll: true });
          }}
        />
      );
  // A bake time already in the past can't be planned backwards from — show a
  // calm message instead of letting the solver build an impossible schedule
  // (which produced invalid dates and an error screen). 2-min grace so a
  // just-now pick isn't rejected mid-interaction.
  // ONLY during fresh planning. A GENERATED or RESTORED plan legitimately has
  // past times once the baker has started baking — frozen historical steps,
  // not a mistake. Never re-solve or nag a committed plan being executed.
  const bakeInPast = eatTimeSet
    && !recipeGenerated
    && !sessionRestored
    && !isNaN(pendingEatTime.getTime())
    && pendingEatTime.getTime() < Date.now() - 2 * 60 * 1000;

  // Another live bake's oven time (owner's rule B: nothing of it with one bake).
  const ovenShareKey=JSON.stringify(ovenShare?.others.length?ovenShare:null);
  const ovenClashAt=useCallback((bakeMs:number):OvenUse|null=>ovenShare&&ovenShare.others.length&&Number.isFinite(bakeMs)
    ?ovenClash({from:bakeMs-ovenShare.leadMin*60000,to:ovenUseEnd(bakeMs,ovenShare.busyMin),ovenType:ovenShare.ovenType},ovenShare.others):null,
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [ovenShareKey]);
  /** A suggested sourdough bake found with the requested bake's levers (round 25): `pct` the raised levain % it was
   * planned at (null: the default %), `ratio` its levain build's feed when that is not the baker's current one. */
  type StarterLevers={pct:number|null;ratio:number|null;factor:number;sameDay?:boolean};
  type SuggestedTargets=Array<{start:Date;bake:Date;prefHours:number;inFridge?:boolean;blocks:AvailabilityBlock[];assistance?:number;clearedAction?:AvailabilityAction;starter?:ReturnType<typeof evaluateStarterCandidate>;levers?:StarterLevers;/** Round 143: the bake of the full rise, offered before the nearest one. */fullRise?:boolean;
    /** Round 115: the bulk this bake's plan takes (coolBulkPreferenceG). */ cool?:{factor:number;pct:number|null;long:boolean}}>;
  /** Hands-on steps of a starter plan, its dough included, between 22:00 and 07:00 the baker did not declare free
   * (newNightHandsOn, rule E1 edges): a suggestion never has one (round 25). */
  function starterPlanNightSteps(checked:ReturnType<typeof evaluateStarterCandidate>,candidateBlocks:AvailabilityBlock[]) {
    const now=Date.now();
    return newNightHandsOn([...(checked.validation?.schedule?.availabilityActions??[]),...starterHandsOnActions(checked.probe.result?.starterEvents??[],now,starterTakeOut)]
      .filter(action=>+action.at>=now),candidateBlocks);
  }
  /** Round 53: hands-on steps 22:00–07:00 of a same-day plan the baker did not declare free (newNightHandsOn). Their
   * declared sleep counts as their own night even where it ended before now: a plan made on waking takes the starter out
   * at the night's end, which is not a night step. */
  function sameDayNightSteps(checked:ReturnType<typeof evaluateStarterCandidate>,candidateBlocks:AvailabilityBlock[],bake:Date) {
    const declared=presetHours('sleep').enabled||candidateBlocks.some(b=>b.label.endsWith(' night'));
    const nights=declared?getNightsInWindow(new Date(Date.now()-86400000),bake).map(e=>({from:e.blockStart,to:e.blockEnd,label:e.label})):[];
    return starterPlanNightSteps(checked,[...candidateBlocks,...nights]);
  }
  /** Round 53: the same-day plan a search found, on the quarter-hour grid (a trough feed's peak can place the mix
   * between quarters): the nearest quarter-hour mix that keeps a valid plan, else none. Called with sameDayRef set. */
  function* sameDayOnGridG(found:ReturnType<typeof searchStarterCandidate>,candidateBlocks:AvailabilityBlock[],bake:Date):SearchWork<ReturnType<typeof searchStarterCandidate>> {
    if(!found?.valid||!found.probe.result)return null;
    if(+found.probe.start%900000===0)return found;
    const q=Math.round(+found.probe.start/900000)*900000;
    for(const at of [q,q-900000,q+900000]){
      const pinned=yield* searchStarterCandidateG({mix:at,feed:null,refresh:null},candidateBlocks,false,bake);
      if(pinned?.valid&&pinned.probe.result)return pinned;
    }
    return null;
  }
  /** Round 25 (owner: "the value of the app is to find tricks to match the schedule"): a later bake or another day is
   * searched with the levers the requested bake's search uses (replanCurrentSchedule), in the same order, so a plan the
   * default search finds is always the one taken. At the default levain %: the fallback passes (B: the fridge revival
   * started from the mix; C: the other last-feed ratios, nearest the baker's usual first, never in 'keep' or with a
   * chosen ratio). Then the raised levain %, smallest first, only without a baker-entered % (canRaiseStarterPct), with
   * busy times, never while the levain % is held for recorded feeds, and only while raisedLevainFits. Called only for
   * bakes where the default search found nothing. Yields between probes so the scan stays in small batches. */
  /** Round 115: a later bake the default search offers takes the longer bulk of a cool kitchen on the terms the requested
   *  bake does (coolBulkPreferenceG), so choosing it gives the plan it would get. */
  function* withCoolBulk(candidate:SuggestedTargets[number],candidateBlocks:AvailabilityBlock[]):SearchWork<SuggestedTargets[number]>{
    if(!candidate.starter)return candidate;
    // Round 122 (p2: Thursday taken with 27 % levain and 3 h 15 of rise at 19 °C, where typing Thursday gives 11 h at 15 %): a
    // bake its levers plan gets the same preference, judged from its own levain %.
    const factor=candidate.levers?.factor??baseBulkFactor(),before=probeBulkFactorRef.current;
    const better=yield* coolBulkPreferenceG(candidate.starter,factor,candidate.levers?.pct??null,candidateBlocks,{mix:null,feed:null,refresh:null},false,candidate.bake,canRaiseStarterPct??null);
    probeBulkFactorRef.current=before;
    return better?{...candidate,...(candidate.levers?{levers:{...candidate.levers,pct:better.pct!==null&&candidate.levers.pct!==null&&better.pct>=candidate.levers.pct?better.pct:null,factor:better.factor}}:{}),start:better.checked.probe.start,starter:better.checked,cool:{factor:better.factor,pct:better.pct,long:better.long}}:candidate;
  }
  function* starterLeversAt(bake:Date,candidateBlocks:AvailabilityBlock[]):Generator<void,SuggestedTargets[number]|null>{
    const found=yield* starterLeversOnceAt(bake,candidateBlocks);
    // Round 134: then the floor of one feed, as the requested bake's last pass (oneFeedRef), so the nearest bake is the one offered.
    if(found||starterLocation!=='fridge'||planningMode!=='last_fed'||!candidateBlocks.length)return found;
    oneFeedRef.current=true;
    try{return yield* starterLeversOnceAt(bake,candidateBlocks);}finally{oneFeedRef.current=false;}
  }
  function* starterLeversOnceAt(bake:Date,candidateBlocks:AvailabilityBlock[]):Generator<void,SuggestedTargets[number]|null>{
    const pins:StarterPins={mix:null,feed:null,refresh:null};
    const baseFactor=baseBulkFactor();
    const levers=(checked:ReturnType<typeof evaluateStarterCandidate>,pct:number|null,factor:number):SuggestedTargets[number]|null=>{
      if(!checked.valid||!checked.probe.result||starterPlanNightSteps(checked,candidateBlocks).length)return null;
      const build=checked.probe.result.starterEvents.filter(e=>e.kind==='pre_mix'&&+e.time<=+checked.probe.start).at(-1);
      const ratio=build?.feedingRatio!=null&&build.feedingRatio!==nextFeedRatio?build.feedingRatio:null;
      return {start:checked.probe.start,bake,prefHours:prefOffsetH,blocks:chronologicalBlocks(candidateBlocks),starter:checked,levers:{pct,ratio,factor}};
    };
    const probe=function*(factor:number,holdRatio:boolean):SearchWork<ReturnType<typeof evaluateStarterCandidate>|null>{
      probeBulkFactorRef.current=factor;
      try{return yield* searchStarterCandidateG(pins,candidateBlocks,false,bake,true,holdRatio);}finally{probeBulkFactorRef.current=null;}
    };
    // A cheap necessary test before each search: some mix in the dough's window (the solver's sweet window at this
    // levain %, as the plan is validated with) gives dough steps clear of the busy times and of undeclared night
    // steps. The levers only change the starter's run-up and, with a raised %, the bulk; without such a mix no
    // search at that % can return a suggestion.
    const sf=STYLE_FERM_DEFAULTS[styleKey??'']??FERM_FALLBACK;
    const now=Date.now(),hour=3600000;
    const doughFits=(factor:number)=>{
      const delta=styleKey?sourdoughBulkH(styleKey,kitchenTemp)*(factor-1):0;
      const from=new Date(+bake-((sf.preferredColdH??sf.coldH)+sf.rtH+delta)*hour);
      const to=new Date(+bake-Math.max(1,(sf.minTotalFermH??4)+delta)*hour);
      for(let at=Math.ceil(Math.max(+from,now+1)/900000)*900000;at<=+to;at+=900000){
        const dough=assessScheduleDraft({planLadder,starterFactor:factor,isSourdough,start:new Date(at),bake,from,to,blocks:candidateBlocks,kitchenTemp,preheatMin,preheatExtraMin,mixerType,styleKey,numItems,mixingBatches,now,methodValid:true});
        if(dough.valid&&!newNightHandsOn((dough.schedule?.availabilityActions??[]).filter(action=>+action.at>=now),candidateBlocks).length)return true;
      }
      return false;
    };
    const atDefault=doughFits(baseFactor)?yield* probe(baseFactor,false):null;
    if(atDefault){const found=levers(atDefault,null,baseFactor);if(found)return found;}
    // Round 53: the last lever, the same-day room plan of a hot kitchen (sameDayLevainWindowH), at the default levain %,
    // with no hands-on step in the night the baker did not declare free.
    const sameDay=function*():SearchWork<SuggestedTargets[number]|null>{
      if(!sameDayWindow(baseFactor)||planningMode!=='last_fed')return null;
      sameDayRef.current=true;probeBulkFactorRef.current=baseFactor;
      try{
        const sameFound=yield* searchStarterCandidateG(pins,candidateBlocks,false,bake,true,false);
        const same=yield* sameDayOnGridG(sameFound,candidateBlocks,bake);
        if(!same||sameDayNightSteps(same,candidateBlocks,bake).length)return null;
        const found=levers(same,null,baseFactor);
        return found?{...found,levers:{...found.levers!,sameDay:true}}:null;
      }finally{sameDayRef.current=false;probeBulkFactorRef.current=null;}
    };
    if(!canRaiseStarterPct||holdStarterPct||!styleKey||!candidateBlocks.length||planningMode!=='last_fed'){yield;return yield* sameDay();}
    for(const pct of raisedStarterPcts(kitchenTemp)){
      yield;
      const factor=starterBulkFactorFor(pct,kitchenTemp);
      if(!doughFits(factor))continue;
      const raised=yield* probe(factor,true);
      if(!raised?.valid||!raised.probe.result)continue;
      const ratios=raised.probe.result.starterEvents.filter(e=>['refresh','intermediate_refresh','pre_mix'].includes(e.kind)&&+e.time>=now)
        .sort((a,b)=>+a.time-+b.time).map(e=>e.feedingRatio??nextFeedRatio);
      if(!canRaiseStarterPct(pct,ratios))break; // more starter is needed at every higher %
      const found=levers(raised,pct,factor);
      if(found)return found;
    }
    yield;
    return yield* sameDay();
  }
  const [repairRevision,setRepairRevision]=useState(0);
  // Round 32 (2): the baker's sleep around a suggested bake, or null when they declared none (the clock night then
  // applies, suggestedBakeInNight). The Asleep row is on with a night in the plan's window, and reads the saved
  // preset when the window has none (Thu 4pm for 9pm: "Bake at Fri 12:30am" was offered inside Asleep).
  const suggestionNights=(now:number,bake:Date,blocks:AvailabilityBlock[]):AvailabilityBlock[]|null=>{
    const own=blocks.filter(b=>b.label.endsWith(' night'));
    const declared=localBlocks.some(b=>b.label.endsWith(' night'))||own.length>0
      ||(eatTimeSet?!getNightsInWindow(new Date(now),pendingEatTime).length&&!!presetHours('sleep').enabled:!!presetHours('sleep').enabled);
    if(!declared)return null;
    return [...own,...getNightsInWindow(new Date(now),new Date(+bake+86400000)).map(e=>({from:e.blockStart,to:e.blockEnd,label:e.label}))];
  };
  type TargetSink={found?:SuggestedTargets;assisted?:SuggestedTargets[number];lever?:SuggestedTargets[number];nextDay?:SuggestedTargets[number];phase?:'levers';stopLevers?:boolean;/** Round 149: one earlier bake, judged as a later one. */earlierAt?:(bake:Date)=>Generator<void,SuggestedTargets[number]|null>};
  const targetSearch=useMemo(()=>function* (sink?:TargetSink):Generator<void,SuggestedTargets>{
    // Round 11 (item 4): a bake-time edit after the recipe gets the nearest bakes that fit too; a bake under way none.
    if(readinessUnsupported||!!execution||completedMixAt!==undefined||(eatTimeSet&&currentCandidateValid))return [];
    if(isSourdough && (planningMode==='last_fed'&&!lastFedTime || planningMode==='know_peak'&&!knownPeakTime))return [];
    const found:SuggestedTargets=[];
    if(sink)sink.found=found;
    let assisted:SuggestedTargets[number]|undefined;
    const now=Date.now();
    const overrides=normalizeTimingOverrides(manualTimes);
    const pins={mix:overrides.mix===undefined?undefined:new Date(overrides.mix),preferment:overrides.prefLocked&&overrides.pref!==undefined?new Date(overrides.pref):undefined};
    // Before a bake time is chosen the busy times are not on the plan yet: suggest only bakes that
    // the saved ones allow (17 Nov 2026 retention: "Fri 11:30" offered inside a 9:00–19:00 work day).
    // Round 118 (3): a first-time baker has no profile yet and Asleep on by default: the suggested bakes were planned, and
    // applied, without their nights ("Shape 9:45pm"), while the same answers through a reopened draft had them (10:00pm).
    const savedPresets=!eatTimeSet?loadProfile()?.blockers??DEFAULT_BLOCKERS:undefined;
    // A blocked selected bake needs alternatives relative to that bake, not
    // today's presets (which may all precede a bake planned for next week).
    const bakeChoices: Date[]=[];
    let nearChoices=0;
    if(eatTimeSet) {
      // Suggested bakes sit on the quarter-hour grid even when the chosen bake does not.
      const gridBake=Math.floor(+pendingEatTime/900000)*900000;
      for(let quarter=1;quarter<=288;quarter++) bakeChoices.push(new Date(gridBake+quarter*900000));
      const weekend=new Date(+pendingEatTime+72*3600000);
      while(weekend.getDay()!==6)weekend.setDate(weekend.getDate()+1);
      weekend.setHours(7,0,0,0);
      for(let slot=0;slot<160;slot++){const at=new Date(+weekend+slot*900000);if(+at>+pendingEatTime+72*3600000)bakeChoices.push(at);}
      nearChoices=bakeChoices.length;
      // Nothing in those: look on to a week ahead, hourly (18 Nov 2026 retention, owner: 7 days before none).
      for(let h=73;h<=168;h++){const at=new Date(gridBake+h*3600000);if(!bakeChoices.some(c=>+c===+at))bakeChoices.push(at);}
    } else {
      for(let day=0;day<7;day++)for(const hour of [11,19]) {
        const bake=new Date(now);bake.setDate(bake.getDate()+day);bake.setHours(hour,30,0,0);bakeChoices.push(bake);
      }
    }
    // Round 33 (owner): a later bake on the requested day, else the requested clock time on a later day (Thu 9pm → Fri
    // 9pm, never Fri 7:45am first). Those come first, in time order, near and far alike; any other bake only when none
    // of them fits, and never after one that does.
    const preferredBake=(bake:Date)=>!eatTimeSet||laterBakePreferred(bake,pendingEatTime);
    if(eatTimeSet){
      const near=bakeChoices.slice(0,nearChoices),far=bakeChoices.slice(nearChoices);
      const order=(list:Date[])=>[...list.filter(preferredBake),...list.filter(b=>!preferredBake(b))];
      bakeChoices.splice(0,bakeChoices.length,...order(near),...order(far));
    }
    // The first 4 days (3 days and the next weekend once a bake time is set) come first; later days only when they found nothing.
    if(!eatTimeSet){const limit=new Date(now);limit.setDate(limit.getDate()+4);limit.setHours(0,0,0,0);nearChoices=bakeChoices.filter(bake=>+bake<+limit).length;}
    // The busy times a bake at this time is planned with, or null when the bake itself cannot be offered.
    const blocksFor=(bake:Date):AvailabilityBlock[]|null=>{
      const candidateBlocks:AvailabilityBlock[]=localBlocks.map(({label,from,to})=>({label,from,to}));
      if(savedPresets&&!candidateBlocks.length)candidateBlocks.push(...personBlocksForBake(new Date(now),bake,savedPresets,loadCustomBusy(),otherBakeBusy));
      // The baker's repeating busy times carry to a later bake, as the presets do (round 27, H7).
      {const repeating=loadCustomBusy().filter(c=>c.repeat!=='once'&&localBlocks.some(b=>b.label===c.label));
        for(const e of customBlocksForBake(new Date(now),bake,repeating))if(!candidateBlocks.some(b=>+b.from===+e.from&&+b.to===+e.to))candidateBlocks.push(e);}
      const append=(entries:ReturnType<typeof getWorkdaysInWindow>)=>{for(const e of entries)if(!candidateBlocks.some(b=>+b.from===+e.blockStart&&+b.to===+e.blockEnd))candidateBlocks.push({from:e.blockStart,to:e.blockEnd,label:e.label});};
      if(localBlocks.some(b=>b.label.startsWith('Work · ')))append(getWorkdaysInWindow(new Date(now),bake));
      if(localBlocks.some(b=>b.label.endsWith(' night')))append(getNightsInWindow(new Date(now),bake));
      if(isTimeBlocked(bake,candidateBlocks)||isTimeBlocked(+bake-(preheatMin+preheatExtraMin)*60000,candidateBlocks))return null;
      if(suggestedBakeInNight(bake,preheatMin+preheatExtraMin,suggestionNights(now,bake,candidateBlocks)))return null;
      // A suggestion never puts this bake in the oven while another live bake is in it.
      if(ovenClashAt(+bake))return null;
      return candidateBlocks;
    };
    // Round 50 (2): a sourdough bake that does not fit is searched on its own day first, the default plan then the
    // levers (round 25), before the rest of the near scan: on a long plan (a fridge starter nine days ahead, busy times
    // over the whole window since round 49) every failing bake costs a full search, and the scan of the next 72 h
    // spent the search budget before the same day's levers were tried (Chicago: 5:00pm requested, 7:30pm plans at a
    // little more levain, only Keep offered). Same-day bakes are the first of bakeChoices (preferred and nearest), so
    // the order of what is found, and what is shown, is unchanged; only the budget reaches the same day's answer first.
    const dayOf=(at:Date)=>new Date(at).setHours(0,0,0,0);
    const requestedDay=dayOf(pendingEatTime);
    const onDay=(bake:Date,offset:number)=>{const day=dayOf(bake);
      return day>=requestedDay+offset*86400000-3*3600000&&day<=requestedDay+offset*86400000+3*3600000;}; // that calendar day (DST-safe)
    const sameDayFirst=isSourdough&&eatTimeSet;
    const tried=new Map<number,SuggestedTargets[number]|null>();
    const leverAt=function*(bake:Date):Generator<void,SuggestedTargets[number]|null>{
      if(tried.has(+bake))return tried.get(+bake)!;
      yield;
      const candidateBlocks=blocksFor(bake);
      const lever=candidateBlocks?yield* starterLeversAt(bake,candidateBlocks):null;
      const found=lever&&candidateBlocks?yield* withCoolBulk(lever,candidateBlocks):lever;
      tried.set(+bake,found);
      return found;
    };
    // Round 25: the nearest later bake on that day (offset 0: the requested day; 1: the next day, from the requested
    // time, round 33) that the requested bake's levers plan, only before the default search's own suggestion.
    const leverOnDay=function*(offset:number,first:SuggestedTargets[number]|undefined):Generator<void,SuggestedTargets[number]|null>{
      const bakes=bakeChoices.slice(0,nearChoices).filter(bake=>onDay(bake,offset)
        &&+bake>now&&+bake>+pendingEatTime&&(!first||+bake<+first.bake)&&preferredBake(bake));
      // Every half hour, then the quarter before a half hour that plans (the nearest), to halve the searches.
      let lever:SuggestedTargets[number]|null=null;
      for(let i=Math.min(1,bakes.length-1);i>=0&&i<bakes.length&&!lever&&!sink?.stopLevers;i=i===bakes.length-1?bakes.length:Math.min(i+2,bakes.length-1)){
        const found=yield* leverAt(bakes[i]);
        if(found)lever=(i>0?yield* leverAt(bakes[i-1]):null)??found;
      }
      return lever;
    };
    // One commercial bake: its fixed-bake plan with the busy times it would have, or null (round 52: shared by the scan and
    // the jump below).
    const commercialAt=(bake:Date,given?:AvailabilityBlock[]|null):SuggestedTargets[number]|null=>{
      const candidateBlocks=given??blocksFor(bake);
      if(!candidateBlocks)return null;
      const input=commercialCandidateInput(candidateBlocks);
      const start=new Date(+bake-_optimalMix*3600000);
      let result=findFixedBakeSchedule({...input,start,at:start,bake,prefHours:hasPrefActive?prefTargetH(prefermentType,prefGoesInFridge):0},pins);
      let coolTarget=false;
      // A biga in 'auto': a cool spot when the fridge has no plan for that bake (D1), as the recommendation does.
      if(!result.found&&prefermentType==='biga'&&prefGoesInFridge&&bigaModes().length>1){
        const cool=withoutNightSteps(commercialCandidateInput(candidateBlocks,false));
        const spot=findFixedBakeSchedule({...cool,start,at:start,bake,prefHours:prefTargetH('biga',false)},pins);
        if(spot.found){result=spot;coolTarget=true;}
      }
      // A suggestion the dough cannot meet is no suggestion: even the most yeast the engine allows
      // would leave it behind (14 Nov 2026 audit: a suggested pita bake was "78% risen").
      const sched=result.found?result.candidate.schedule:undefined;
      if(result.found&&!hasPrefActive&&sched&&fermentationBudget(1.5,(sched.bulkFermHours??0)+(sched.finalProofHours??0),kitchenTemp,sched.coldRetardHours??0,fridgeTemp)<0.9)return null;
      return result.found?{...result.candidate.times,...(coolTarget?{inFridge:false}:{}),blocks:chronologicalBlocks(candidateBlocks),clearedAction:firstReadinessConflict && result.candidate.schedule?.availabilityActions?.find(a=>a.id===firstReadinessConflict.action.id)}:null;
    };
    // Round 149 (owner, 1 Jan 2027; Julien: a 2pm brioche was offered 3:45pm alone, 12:30pm fits): the nearest earlier bake of
    // the day too (the effect below walks back with this). Judged as a later bake is, and never with a hands-on step in a night
    // the baker did not declare free, nor a soft dough's rise cut short.
    if(sink&&eatTimeSet)sink.earlierAt=function*(bake:Date){
      const at=blocksFor(bake);
      if(!at)return null;
      if(!isSourdough){const c=commercialAt(bake,at);if(!c)return null;
        const plan=buildSchedule(c.start,bake,at,kitchenTemp,preheatMin,mixerType??'hand',styleKey,numItems,mixingBatches,false,1,exitLeadMin,planLadder);
        const steps=[...(plan.availabilityActions??[]),...(hasPrefActive?[{id:'preferment',at:new Date(+c.start-c.prefHours*3600000)}]:[])];
        return newNightHandsOn(steps,at).length||!hasPrefActive&&softRiseAt(c.start,bake,at)?null:c;}
      probeBulkFactorRef.current=baseBulkFactor();
      let found:SuggestedTargets[number]|null=null;
      try{
        const found0=yield* searchStarterCandidateG({mix:null,feed:null,refresh:null},at,false,bake);
        const checked=found0?.valid?yield* lighterRunUpG(found0,{mix:null,feed:null,refresh:null},at,false,bake,false):found0;
        if(checked?.valid&&!starterPlanNightSteps(checked,at).length)
          found=yield* withCoolBulk({start:checked.probe.start,bake,prefHours:prefOffsetH,blocks:chronologicalBlocks(at),starter:checked},at);
      }finally{probeBulkFactorRef.current=null;}
      return found??(canRaiseStarterPct?yield* leverAt(bake):null);
    };
    let sameDayLever:SuggestedTargets[number]|null=null;
    // Round 113: in a cool kitchen more of the warm bulk comes before the bedtime fridge (bulkRetardMinShare), and the
    // default search alone may then find no bake in a week. When no bake from the requested clock time on fits, the later
    // days are tried at that time with the same levers, nearest first, before the other hours: a sheet with another day,
    // never Keep alone.
    let laterDayLever:SuggestedTargets[number]|null=null,laterDaysTried=false;
    const scan=function*(pass:'day'|'rest'|'all'):Generator<void,void>{
    for(const [index,bake] of bakeChoices.entries()) {
      if(pass==='day'&&!(index<nearChoices&&onDay(bake,0)))continue;
      if(pass==='rest'&&index<nearChoices&&onDay(bake,0))continue;
      yield;
      if(index>=nearChoices&&(found.length||assisted))break;
      if(found.length&&!preferredBake(bake))break;
      if(+bake<=now||(eatTimeSet&&+bake===+pendingEatTime))continue;
      if(sameDayFirst&&kitchenTemp<BULK_RETARD_COOL_C&&pass==='rest'&&!laterDaysTried&&!found.length&&!sink?.nextDay&&!preferredBake(bake)){
        laterDaysTried=true;
        for(let day=2;day<=7&&!laterDayLever;day++){const at=new Date(pendingEatTime);at.setDate(at.getDate()+day);laterDayLever=yield* leverAt(at);}
        if(laterDayLever){if(sink)sink.nextDay=laterDayLever;break;}
      }
      const candidateBlocks=blocksFor(bake);
      if(!candidateBlocks)continue;
      if(isSourdough){
        // The default levain % and the established search first: whatever it finds at a bake is that bake's plan.
        probeBulkFactorRef.current=baseBulkFactor();
        try{
        const found0=yield* searchStarterCandidateG({mix:null,feed:null,refresh:null},candidateBlocks,false,bake);
        // Round 66 (O2): the plan choosing this bake gives (the replan's lighter run-up), never a plan it replaces.
        const checked=found0?.valid?yield* lighterRunUpG(found0,{mix:null,feed:null,refresh:null},candidateBlocks,false,bake,false):found0;
        // Never a suggestion with a hands-on step in the night the baker did not declare free (round 25).
        if(checked?.valid&&!starterPlanNightSteps(checked,candidateBlocks).length){
          found.push(yield* withCoolBulk({start:checked.probe.start,bake,prefHours:prefOffsetH,blocks:chronologicalBlocks(candidateBlocks),starter:checked},candidateBlocks));
          break;
        }
        // That bake's plan is the one with the night step (choosing the bake lands on it): no "steps need someone" either.
        if(!assisted&&!checked?.valid&&candidateBlocks.length&&+bake<=+pendingEatTime+72*3600000){
          // Preserve every unavailable period. A later plan can sometimes
          // work only with help; present those commitments for individual review.
          const open=yield* searchStarterCandidateG({mix:null,feed:null,refresh:null},[],false,bake);
          if(open?.probe.result){
            const withRules=evaluateStarterCandidate({mix:+open.probe.start,feed:null,refresh:null},candidateBlocks,undefined,false,open.probe.result,bake);
            if(withRules.valid||withRules.validation.reason==='busy'){
              const actions=planActions(withRules.validation.schedule?.availabilityActions??[],starterHandsOnActions(open.probe.result.starterEvents,now,starterTakeOut));
              const count=new Set(findAvailabilityConflicts(actions,candidateBlocks,now).map(({action})=>action.id+'@'+(+action.at))).size;
              const candidate={start:open.probe.start,bake,prefHours:prefOffsetH,blocks:chronologicalBlocks(candidateBlocks),starter:{...withRules,probe:open.probe},assistance:count};
              if(!count&&withRules.valid&&!starterPlanNightSteps(withRules,candidateBlocks).length){found.push(candidate);break;}
              if(count&&!starterPlanNightSteps(withRules,candidateBlocks).length){assisted=candidate;if(sink)sink.assisted=candidate;}
            }
          }
        }
        }finally{probeBulkFactorRef.current=null;}
        continue;
      }
      const hit=commercialAt(bake,candidateBlocks);
      if(hit)found.push(hit);
      if(found.length===3)break;
    }
    };
    if(sameDayFirst){
      // Round 70 (6, commuter: Sat 9:00 with ten clashes, only Keep; Sunday 9:00 planned by hand): the next day at the
      // requested clock time is probed once first and kept aside (sink.nextDay). The scan's order is unchanged; when the
      // search budget ends before it finds anything, that bake is offered instead of Keep alone.
      {
        const nextDay=new Date(+pendingEatTime);nextDay.setDate(nextDay.getDate()+1);
        const nextBlocks=+nextDay>now?blocksFor(nextDay):null;
        if(nextBlocks){
          yield;
          probeBulkFactorRef.current=baseBulkFactor();
          try{
            const found0=yield* searchStarterCandidateG({mix:null,feed:null,refresh:null},nextBlocks,false,nextDay);
            const checked=found0?.valid?yield* lighterRunUpG(found0,{mix:null,feed:null,refresh:null},nextBlocks,false,nextDay,false):found0;
            if(checked?.valid&&!starterPlanNightSteps(checked,nextBlocks).length&&sink)
              sink.nextDay=yield* withCoolBulk({start:checked.probe.start,bake:nextDay,prefHours:prefOffsetH,blocks:chronologicalBlocks(nextBlocks),starter:checked},nextBlocks);
          }finally{probeBulkFactorRef.current=null;}
          // Its levers (round 25: the fallback passes, a little more levain) when the default plan has none there.
          if(sink&&!sink.nextDay&&canRaiseStarterPct){const lever=yield* leverAt(nextDay);if(lever)sink.nextDay=lever;}
        }
      }
      // The requested day: its default plans, then (before the first of them) its levers.
      yield* scan('day');
      // Round 51 (4): the same day's levers are timed apart (sink.phase): when they find nothing, their work does not
      // count against the budget of the default search that follows, so it gets the budget it had before round 50.
      if(sink)sink.phase='levers';
      sameDayLever=yield* leverOnDay(0,found[0]);
      if(sink){sink.phase=undefined;sink.stopLevers=false;}
      if(sameDayLever&&sink)sink.lever=sameDayLever;
      // The default search's own suggestion after the requested day, as before (shown second beside a lever).
      if(!found.length)yield* scan('rest');
    }else{
      // Round 52 (6, Nantes: biga, bake Fri 7:30am, take-out 5:00 and preheat 6:45 in her sleep to 7:00): each fixed-bake
      // search of a biga plan takes about a second, so the quarter-hour scan from 7:45 spent the search budget before the
      // first sleep-free bake (9:30) and the sheet offered Keep alone. A commercial dough first tries the bake that moves
      // its busy steps past the busy time they fall in (the requested bake + the longest such move, then the next hour by
      // the quarter); from a bake that plans, it walks back by the half hour while bakes still plan, then the quarter
      // before, so the nearest of that run is offered. Else the scan as before.
      if(eatTimeSet&&clearJumpMs>0){
        const jump=Math.ceil((+pendingEatTime+clearJumpMs)/900000)*900000;
        let hit:SuggestedTargets[number]|null=null;
        for(let q=0;q<5&&!hit;q++){yield;const at=new Date(jump+q*900000);if(preferredBake(at))hit=commercialAt(at);}
        if(hit){
          for(let t=+hit.bake-1800000;t>+pendingEatTime&&t>now;t-=1800000){yield;const c=commercialAt(new Date(t));if(!c)break;hit=c;}
          if(+hit.bake-900000>+pendingEatTime){yield;const c=commercialAt(new Date(+hit.bake-900000));if(c)hit=c;}
          found.push(hit);
          // Custom's list shows up to three bakes: the next quarters after it, as the scan found them.
          for(let q=1,more=0;q<=4&&more<2;q++){yield;const c=commercialAt(new Date(+hit.bake+q*900000));if(c){found.push(c);more++;}}
        }
      }
      if(!found.length)yield* scan('all');
    }
    // Round 143 (owner, 31 Dec 2026; Nok: a 7:15am brioche was offered 7:45am, 45 min after the fridge): when the nearest bake
    // cuts a soft dough's rise, the bake that gives the full one is offered first and the nearest second. Order only.
    const nearest=found[0],cutRise=nearest&&!isSourdough&&!hasPrefActive?softRiseAt(nearest.start,nearest.bake,nearest.blocks):null;
    if(cutRise){
      const from=Math.ceil((+nearest.bake+(cutRise.freeH-cutRise.outH)*3600000)/900000)*900000;
      for(let q=0;q<5;q++){yield;const c=commercialAt(new Date(from+q*900000));if(c&&!softRiseAt(c.start,c.bake,c.blocks)){found.splice(0,found.length,{...c,fullRise:true},nearest);break;}}
    }
    const plain=!found.length&&assisted?[assisted]:found;
    // Round 25: a sourdough bake that does not fit gets, first, the nearest later bake on the requested day that the
    // requested bake's levers plan (starterLeversAt), else the nearest on the next day; then the default search's own
    // suggestion. Only bakes before that suggestion are searched (where the default plan fits, it is the plan). At most
    // two suggestions.
    if(sameDayFirst){
      const first=plain[0];
      // The next day only when the requested day has none (and only before the default suggestion).
      const lever=sameDayLever??(yield* leverOnDay(1,first));
      if(lever)return first&&+first.bake!==+lever.bake?[lever,first]:[lever];
      if(laterDayLever)return [laterDayLever];
    }
    return plain;
  },[clearJumpMs,canRaiseStarterPct,nextFeedRatioOverride,ovenClashAt,repairRevision,bigaStorage,isSourdough,readinessUnsupported,execution,completedMixAt,eatTimeSet,currentCandidateValid,+pendingEatTime,JSON.stringify(manualTimes),JSON.stringify(localBlocks.map(b=>[b.label,+b.from,+b.to])),styleKey,flourStrength,kitchenTemp,fridgeTemp,preheatMin,exitLeadMin,preheatExtraMin,mixerType,numItems,mixingBatches,prefermentType,hasPrefActive,prefGoesInFridge,prefOffsetH,prefRTWarmupH,prefCooldownHours,_optimalMix,planningMode,lastFedTime?.getTime(),lastFedAge,starterLocation,lastFeedRatio,nextFeedRatio,ratioMode,starterMature,starterHasRye,knownPeakTime?.getTime(),tang,holdStarterPct,starterBulkFactor,autoStarterPct,planLadder]);

  // Each cover action updates validation immediately. The expensive later-bake
  // scan runs in small cancellable batches so it never holds up those controls.
  const [completedSearch,setCompletedSearch]=useState<{source:typeof targetSearch;targets:SuggestedTargets;earlier?:SuggestedTargets[number]}|null>(null);
  useEffect(()=>{
    // Round 28 (B1): the search always ends. Past TARGET_SEARCH_BUDGET_MS of work it stops with what it has found
    // (possibly nothing: the sheet then offers Keep and the busy times), so "Finding the first available baking
    // time…" never stays on screen (a second sourdough bake beside another bake searched for minutes).
    const sink:TargetSink={};
    // Round 56: it waits for the plan's own search (planSearching), whose result it depends on, and runs in slices that
    // keep its probe settings to itself (searchSlicer: its searches yield between probes).
    if(planSearching)return;
    const search=targetSearch(sink);
    const slice=searchSlicer(search,false);
    let timer:ReturnType<typeof setTimeout>;
    // Round 149: what the search found is unchanged; then, up to EARLIER_SEARCH_MS more, the nearest earlier bake of the same
    // day: every half hour back, then the quarter after the one that plans. Only where busy times are in the way.
    const finish=(targets:SuggestedTargets)=>{
      const at0=sink.earlierAt,step=900000,grid=Math.floor(+pendingEatTime/step)*step;
      if(!at0||!localBlocks.length||+pendingEatTime<=Date.now()){setCompletedSearch({source:targetSearch,targets});return;}
      const back=function*():Generator<void,SuggestedTargets[number]|null>{
        // Only nearer than the later bake beside it, and a pizza at a meal: 11am at the earliest (round 33: never the morning instead).
        const meal=new Date(pendingEatTime);meal.setHours(bakeType==='pizza'?11:0,0,0,0);
        const first=targets[0]?Math.max(+meal,+pendingEatTime-Math.abs(+targets[0].bake-+pendingEatTime)):+meal;
        for(let t=grid-2*step;t>Date.now()&&t>=first;t-=2*step){
          yield;const c=yield* at0(new Date(t));
          if(c){yield;return (yield* at0(new Date(t+step)))??c;}
        }
        return null;
      };
      const walk=searchSlicer(back(),false);let spent=0;
      const on=()=>{const from=performance.now(),next=walk();spent+=performance.now()-from;
        const limit=(typeof window!=='undefined'&&(window as unknown as {__bhSearchBudgetMs?:number}).__bhSearchBudgetMs)||EARLIER_SEARCH_MS;
        if(next.done||spent>limit){setCompletedSearch({source:targetSearch,targets,...(next.done&&next.value?{earlier:{...next.value,clearedAction:undefined}}:{})});return;}
        timer=setTimeout(on,0);};
      on();
    };
    let worked=0,leverWork=0;
    const advance=()=>{
      const started=performance.now();
      const inLevers=sink.phase==='levers';
      // Round 56: slices of SEARCH_SLICE_MS (was 12 ms): the searches yield between probes now, and shorter slices only
      // added gaps (a quarter of the time in jsdom's heaviest case).
      const next=slice();
      if(next.done){finish(next.value);return;}
      worked+=performance.now()-started;
      if(inLevers)leverWork+=performance.now()-started;
      // Harnesses (jsdom, several times slower) may lift the budget: window.__bhSearchBudgetMs.
      const budget=(typeof window!=='undefined'&&(window as unknown as {__bhSearchBudgetMs?:number}).__bhSearchBudgetMs)||TARGET_SEARCH_BUDGET_MS;
      // Round 51 (4): never fewer suggestions than before round 50: the same day's levers (searched first since round
      // 50) do not use up the budget of the default search that follows them, which gets the budget it had before; the
      // levers stop where round 50's budget ended the search, and the whole search ends within twice the budget.
      if(inLevers&&worked>budget)sink.stopLevers=true;
      const counted=worked-leverWork;
      // Round 70 (6, commuter: Sat 9:00 with ten clashes and only Keep): a search that has found nothing yet goes on to the
      // first bake it can offer, up to four times the budget, rather than leave the sheet with Keep alone.
      const nothingYet=!(sink.found?.length)&&!sink.lever&&!sink.nextDay;
      if((counted>budget||worked>2*budget)&&!(nothingYet&&worked<=4*budget)){
        const found=sink.found??[];
        const plain=found.length?found.slice(0,3):sink.nextDay?[sink.nextDay]:sink.assisted?[sink.assisted]:[];
        // Round 50 (2): a same-day lever found before the budget ran out is still offered first.
        const lever=sink.lever;
        finish(lever?[lever,...plain.filter(c=>+c.bake!==+lever.bake).slice(0,1)]:plain);
        return;
      }
      timer=setTimeout(advance,0);
    };
    timer=setTimeout(advance,0);
    return ()=>clearTimeout(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[targetSearch,planSearching]);
  const searchingTargets=completedSearch?.source!==targetSearch;
  const suggestedTargets:SuggestedTargets=searchingTargets?[]:completedSearch!.targets;
  const earlierTarget=searchingTargets?undefined:completedSearch!.earlier;
  // An empty bake time opens the picker where the dough is at its best, at a meal time:
  // the style's preferred fermentation (cold + room temperature, e.g. about 48 h for a
  // Neapolitan), on the nearest 7:00pm for pizza or 10:00am for bread, never before the
  // earliest workable bake. Nothing is set until the baker confirms the picker.
  const defaultPickValue=useMemo(()=>{
    const hour=bakeType==='pizza'?19:10;
    const ferm=STYLE_FERM_DEFAULTS[styleKey]??FERM_FALLBACK;
    const ideal=Date.now()+((('preferredColdH' in ferm&&ferm.preferredColdH)||ferm.coldH)+ferm.rtH)*3600000;
    const earliest=Math.max(Date.now()+ferm.minTotalFermH*3600000,suggestedTargets.length?Math.min(...suggestedTargets.map(target=>+target.bake)):0);
    // the meal time nearest the ideal (the day before, the same day or the day after)
    const base=new Date(ideal);base.setHours(hour,0,0,0);
    const options=[-1,0,1].map(shift=>{const d=new Date(base);d.setDate(d.getDate()+shift);return d;});
    const at=options.reduce((best,d)=>Math.abs(+d-ideal)<Math.abs(+best-ideal)?d:best);
    while(+at<earliest)at.setDate(at.getDate()+1);
    const pad=(n:number)=>String(n).padStart(2,'0');
    return `${at.getFullYear()}-${pad(at.getMonth()+1)}-${pad(at.getDate())}T${pad(hour)}:00`;
  },[suggestedTargets,bakeType,styleKey]);
  const applySuggestedTarget=(candidate:typeof suggestedTargets[number]):boolean=>{
    {const pct=candidate.cool?candidate.cool.pct:candidate.levers?.pct??null;appliedLeverRef.current=pct!=null?{bake:+candidate.bake,pct}:null;}
    // Suggested bakes are planned at the default levain %, or at the raised % their levers found (targetSearch).
    probeBulkFactorRef.current=candidate.cool?.factor??candidate.levers?.factor??baseBulkFactor();
    let verify:ReturnType<typeof evaluateStarterCandidate>|null=null;
    try{verify=candidate.starter?evaluateStarterCandidate({mix:+candidate.start,feed:null,refresh:null},
      candidate.blocks,undefined,false,candidate.starter.probe.result??undefined,candidate.bake):null;}
    finally{probeBulkFactorRef.current=null;}
    const stillFits=verify?(verify.valid||(!!candidate.assistance&&verify.validation.reason==='busy'))
      :validateScheduleCandidate(commercialCandidateInput(candidate.blocks,candidate.inFridge??prefGoesInFridge,candidate.start,candidate.bake),
          {start:candidate.start,bake:candidate.bake,prefHours:candidate.prefHours}).valid;
    // Round 99: a suggestion that no longer fits at the tap is said (one line above the options, which the search
    // then renews), never a silent return.
    if(!stillFits){warnRefusedApply('suggested-bake','no longer fits');setStaleChoice(+pendingEatTime);setRepairRevision(value=>value+1);return false;}
    setStaleChoice(null);
    const overrides=candidate.starter?{}:normalizeTimingOverrides(manualTimesRef.current);
    if(!overrides.prefLocked)delete overrides.pref;
    rememberOverrides(overrides);
    setStarterPins(null);setEditingRow(null);setEditingEnabled(false);setEditBaseTimes(null);draftOverridesRef.current={};
    acceptedBakeRef.current=+candidate.bake;
    setPendingStart(candidate.start);setPendingEatTime(candidate.bake);setEatTimeSet(true);setStartComputed(true);
    solverBlocksRef.current=candidate.blocks;setLocalBlocks(candidate.blocks);setPrefOffsetH(candidate.prefHours);onPrefOffsetChange?.(candidate.prefHours);
    setSearchFailed(false);setPrefAlgoRed(false);setWindowTooShort(false);
    const target=candidate.bake;setPickerDate(`${target.getFullYear()}-${String(target.getMonth()+1).padStart(2,'0')}-${String(target.getDate()).padStart(2,'0')}`);setPickerHour(target.getHours());setPickerMinute(target.getMinutes());
    if(candidate.starter){
      const pct=candidate.cool?candidate.cool.pct:candidate.levers?.pct??null;
      onLongBulkChange?.(!!candidate.cool?.long);
      if(pct!==null)onAutoStarterPctChange?.(pct);
      else if(autoStarterPct!=null&&!holdStarterPct)onAutoStarterPctChange?.(null);
      candidate.starter.probe.effects.forEach(effect=>effect());
      const result=candidate.starter.probe.result!;
      manualMixRef.current=null;manualFeed2Ref.current=null;manualRefreshRef.current=null;
      onChange(candidate.start,candidate.bake,candidate.blocks,{preservePlan:true,timingOverrides:{},starterPlan:{events:result.starterEvents,fridgeOutTime:result.fridgeOutTime,usingPeak2:result.usingPeak2,feed2Time:result.feed2Time,starterFridgeInTime:result.starterFridgeInTime}});
    }else{
      if(candidate.inFridge!==undefined)noteChosenStorage(candidate.inFridge);
      onChange(candidate.start,candidate.bake,candidate.blocks,{preservePlan:true,prefOffsetHours:candidate.prefHours,...(candidate.inFridge!==undefined?{prefInFridge:candidate.inFridge}:{}),timingOverrides:overrides});
    }
    if(!candidate.assistance)onReady?.();
    return true;
  };
  // Round 157 (owner): a brioche that clears the baker's sleep with a bedtime up to an hour later says so first.
  const bedPending=styleKey==='brioche'&&eatTimeSet&&!currentCandidateValid&&!execution&&completedMixAt===undefined;
  const bedOffer=useMemo(()=>{try{return bedPending||askBed?laterBedtime(planCtx(),uncovered(repairBlocks),pendingEatTime):null;}catch{return null;}},
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [bedPending,askBed,+pendingEatTime,JSON.stringify(repairBlocks.map(b=>[+b.from,+b.to,b.label])),kitchenTemp,preheatMin,mixerType,numItems,mixingBatches,Math.floor(Date.now()/900000)]);
  const applyBed=()=>!!bedOffer&&applySuggestedTarget({start:bedOffer.start,bake:new Date(pendingEatTime),prefHours:0,blocks:bedOffer.blocks});
  const bedShape=bedOffer?buildSchedule(bedOffer.start,pendingEatTime,bedOffer.blocks,kitchenTemp,preheatMin,mixerType,styleKey,numItems,mixingBatches,false,1,undefined,planLadder).divideBallTime:null;
  useEffect(()=>{if(!askBed)return;applyBed();onBakeAsked?.();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[askBed]);
  const staleChoiceLine=staleChoice===+pendingEatTime?<p data-stale-choice style={{margin:'0 0 8px',fontSize:15,lineHeight:1.45,color:'var(--char)'}}>{STALE_DRAFT_REASON[isFr?'fr':'en']}</p>:null;
  const previewStarter='probe' in currentCandidate?currentCandidate.probe.result:null;
  const timelineStarterEvents=displayStarterEvents.length?displayStarterEvents:(previewStarter?.starterEvents??[]);
  // A pinned mix with no starter plan at it (round 7, Task 2): the editor stays, at the pin, with its ways on.
  const starterPlanCoherent=!previewStarter?.windowTooShort&&!!timelineStarterEvents.length&&starterHandsOnActions(timelineStarterEvents,Date.now()).every(action=>+action.at<=+pendingStart);
  const pinWithoutPlan=isSourdough&&completedMixAt===undefined&&!execution&&manualTimes.mix!=null&&+pendingStart===manualTimes.mix&&!starterPlanCoherent;
  // A bake time the baker just moved to that has no plan (round 13, item 1): the bakes that fit, offered above, are the
  // answer; no plan is drawn for it (the seed start read "too long", a preferment "0 min … in the past").
  const chipsAlone=eatTimeSet&&!currentCandidateValid&&mode!=='simple'&&!inputsOnly&&movedBakeRef.current===+pendingEatTime
    &&!execution&&completedMixAt===undefined&&(searchingTargets||suggestedTargets.length>0)
    // A plan that only meets a busy time keeps its ways (cover a step, the fridge arrangement): it exists.
    &&('validation' in currentCandidate?currentCandidate.validation.reason:currentCandidate.issue)!=='busy';
  const coherentTimes=+pendingStart<+pendingEatTime&&(!committedSchedule||(+committedSchedule.divideBallTime<=+pendingEatTime&&
    (committedSchedule.availabilityActions??[]).every(action=>+action.at<=+pendingEatTime)))&&(!isSourdough||pinWithoutPlan||
    (completedMixAt!==undefined||!previewStarter?.windowTooShort&&!!timelineStarterEvents.length&&starterHandsOnActions(timelineStarterEvents,Date.now()).every(action=>+action.at<=+pendingStart)));
  // ── One decision, never a repair workshop ──
  // Simple never asks the baker to inspect or cover individual steps. When the
  // requested bake does not fit, it shows one card: what clashes, the nearest
  // verified time as the primary action and, when the only clash is the final
  // fridge removal, the option to keep the time with someone at home.
  // Custom shows the same card when steps fall during busy times, and keeps the
  // per-step list below it for bakers who cover only some steps.
  // A sourdough plan exists only once the starter is described; ask nothing about it before.
  const starterDescribed=!isSourdough||(planningMode==='know_peak'?!!knownPeakTime:lastFedAge!==null&&!!lastFedTime);
  // A clash is read from a complete plan only: before the starter is described the dough
  // steps hang off a provisional mix (round 6, Priya: Customize after a Simple recipe
  // clears the implied last feed, and "Dough into the fridge falls at Tue 1 Dec · 1:30am"
  // was offered for a Sunday bake while the Starter question was still unanswered).
  const simpleConflicts=eatTimeSet&&starterDescribed&&!currentCandidateValid&&schedulerSection!=='starter'
    ? findAvailabilityConflicts(currentPlanActions(committedSchedule?.availabilityActions??[]),repairBlocks,Date.now())
        .filter((conflict,index,all)=>all.findIndex(other=>other.action.id===conflict.action.id&&+other.action.at===+conflict.action.at)===index)
    : [];
  // Round 52 (P2, Singapore: "Starter fridge step Wed 6:00pm"): a fridge starter's fridge step with no event of its own,
  // before its first feed, is the take-out the plan shows (withStarterTakeOut / implicitTakeOutMs), named as the baker does it.
  const implicitTakeOutName=(action:AvailabilityAction)=>{
    if(action.id!=='starter-cold'||starterLocation!=='fridge')return null;
    const feeds=displayStarterEvents.filter(e=>!e.historicalStorage&&['refresh','intermediate_refresh','pre_mix'].includes(e.kind)).sort((a,b)=>+a.time-+b.time);
    return feeds.length&&+action.at<+feeds[0].time&&!displayStarterEvents.some(e=>e.kind==='fridge_out'&&!e.historicalStorage&&+e.time<=+feeds[0].time)?(isFr?'Sortir le levain du réfrigérateur':'Take the starter out of the fridge'):null;
  };
  const simpleConflictName=(action:AvailabilityAction)=>(action.id.startsWith('starter-')?displayStarterEvents.find(event=>+event.time===+action.at&&!event.historicalStorage)?.label??implicitTakeOutName(action):null)
    ??foldActionLabel(action.id,locale,mixingBatches)??(conflictNames[action.id]??['Étape','Step'])[isFr?0:1];
  const simpleOnlyFridgeClash=canArrangeFridgeRemoval&&!fridgeRemovalCovered&&simpleConflicts.length>0
    &&simpleConflicts.every(conflict=>conflict.action.id===finalFridgeRemoval?.id);
  // Lean shaped loaves whose only clash is the final fridge exit can bake
  // straight from the fridge, when the dough still meets its fermentation target.
  const fromFridgeOption=useMemo(()=>mode==='simple'&&simpleOnlyFridgeClash&&finalFridgeRemoval
    ? bakeFromFridgeOption({start:pendingStart,bake:pendingEatTime,blocks:repairBlocks,kitchenTemp,preheatMin,exitLeadMin,planLadder,mixerType,styleKey,numItems:numItems??4,itemWeight:itemWeight??250,mixingBatches,fridgeTemp,hydration:hydrationPct??65,isSourdough,starterFactor:starterBulkFactor})
    : null,
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [mode,simpleOnlyFridgeClash,finalFridgeRemoval?.at.getTime(),+pendingStart,+pendingEatTime,JSON.stringify(repairBlocks.map(b=>[+b.from,+b.to,b.label,b.bakeFromFridge])),kitchenTemp,preheatMin,exitLeadMin,planLadder,preheatExtraMin,mixerType,styleKey,numItems,itemWeight,mixingBatches,fridgeTemp,hydrationPct,isSourdough,starterBulkFactor]);
  const bakingFromFridge=mode==='simple'&&eatTimeSet&&BAKE_FROM_FRIDGE_STYLES.has(styleKey)&&localBlocks.some(block=>block.bakeFromFridge===+pendingEatTime)&&!!committedSchedule?.coldRetard2End&&!committedSchedule.rtWarmupStart;
  function setBakeFromFridge(on:boolean,nextBlocks?:AvailabilityBlock[]) {
    // Like the fridge-removal arrangement, this changes the plan's last step only:
    // the mixing and bake times stay exactly as they are.
    const next=on&&nextBlocks?nextBlocks:localBlocks.map(({bakeFromFridge:_removed,...block})=>block);
    solverBlocksRef.current=next;setLocalBlocks(next);
    onChange(pendingStart,pendingEatTime,next,{preservePlan:true,prefOffsetHours:prefOffsetH,timingOverrides:manualTimesRef.current});
  }
  const openAvailability=()=>{if(availabilityControlsRef.current)availabilityControlsRef.current.open=true;availabilityControlsRef.current?.scrollIntoView({block:'center',behavior:'auto'});availabilityControlsRef.current?.focus({preventScroll:true});};
  const simpleTimeLabel=(at:Date)=>at.toDateString()===pendingEatTime.toDateString()?fmtCardHM(at,isFr):fmtCardDT(at,isFr);
  // Round 50 (5): an option card says its day: "Bake Wed 7:15pm" on the requested day, the date on another
  // ("Bake Thu 10 Dec · 7:15pm"), and Keep the whole date ("Keep Wed 9 Dec · 12:30pm").
  const capFirst=(x:string)=>x.charAt(0).toUpperCase()+x.slice(1);
  const optionWhen=(at:Date)=>at.toDateString()===pendingEatTime.toDateString()
    ?`${at.toLocaleDateString(isFr?'fr-FR':enDateTag(),{weekday:'short'})} ${fmtCardHM(at,isFr)}`:fmtCardDT(at,isFr);
  const firstSuggestedTarget=suggestedTargets[0];
  const isFridgeExit=(id:string)=>id===finalFridgeRemoval?.id;
  // Name the busy time the baker chose, never a generic "unavailable".
  // Round 27 (H7): a busy time of the baker's own is said by its name ("during “Sleep”"), never "work hours".
  const clashLabels=new Set(simpleConflicts.map(conflict=>conflict.block.label??''));
  // Round 31 (design A2): busy times in the baker's words, never "work" ("…falls while you're asleep", "…in your
  // weekday daytime (9am–6pm)", "…during “School run”", "…when you can't get to the dough").
  const firstClashBlock=simpleConflicts[0]?.block;
  const during=busyWhen({labels:[...clashLabels],fr:isFr,workHours:presetHours('work'),spanText:firstClashBlock&&!(firstClashBlock.label??'').trim()?otherBakeSpansText([{from:firstClashBlock.from,to:firstClashBlock.to}],isFr):undefined});
  // Two live bakes in one oven: the same sheet says it in the same statement, so the baker
  // makes one decision for both (18 Nov 2026 retention round 4: a night-exit sheet, then an oven sheet).
  const ovenOther=eatTimeSet&&!currentCandidateValid?ovenClashAt(+pendingEatTime):null;
  const ovenClause=ovenOther?ovenBusyClause(ovenOther,isFr,ms=>simpleTimeLabel(new Date(ms))):null;
  const ovenJoined=ovenClause?(isFr?', et ':', and ')+(ovenOther?.subject?ovenClause.charAt(0).toLowerCase()+ovenClause.slice(1):ovenClause):'';
  const keepOven=()=>{if(ovenOther)onOvenKept?.(+pendingEatTime);};
  // Round 27 (T2): an option's time out of the fridge beside the sentence's (the plan's own, "2 h 30 before"): a shorter
  // one says so ("a shorter warm-up, 1 h 45"), so the two never read as a need and a contradiction.
  const planExitLeadMs=simpleConflicts.length===1&&isFridgeExit(simpleConflicts[0].action.id)?+pendingEatTime-+simpleConflicts[0].action.at:null;
  const warmWords=(ms:number,warm:string)=>planExitLeadMs!=null&&ms<planExitLeadMs
    ?(isFr?`réchauffage plus court, ${warm}`:`a shorter warm-up, ${warm}`):(isFr?`${warm} pour se réchauffer`:`${warm} to warm up`);
  const simpleDecisionSentence=(simpleConflicts.length===1
    ? isFridgeExit(simpleConflicts[0].action.id)
      // Lead with the baker's own time, so both options read as answers to it.
      // Round 27 (T2, owner): the plan's own time out of the fridge, said as this plan's ("2 h 30 before"), so the
      // shortest warm-up's own time ("a shorter warm-up, 1 h 45") never reads as a contradiction of a "need".
      ? (()=>{const lead=formatDuration(Math.round((+pendingEatTime-+simpleConflicts[0].action.at)/900000)/4,isFr?'fr':'en');
        return isFr?`Pour enfourner à ${simpleTimeLabel(pendingEatTime)}, ce plan sort la pâte du réfrigérateur à ${simpleTimeLabel(simpleConflicts[0].action.at)} (${lead} avant), ${during}${ovenJoined}.`
        :`To bake at ${simpleTimeLabel(pendingEatTime)}, this plan takes your dough out of the fridge at ${simpleTimeLabel(simpleConflicts[0].action.at)} (${lead} before), ${during}${ovenJoined}.`;})()
      : (isFr?`${simpleConflictName(simpleConflicts[0].action)} tombe à ${simpleTimeLabel(simpleConflicts[0].action.at)}, ${during}.`
        :`${simpleConflictName(simpleConflicts[0].action)} falls at ${simpleTimeLabel(simpleConflicts[0].action.at)}, ${during}.`)
    : simpleConflicts.length>1
      // Round 42 (2): a count, the steps behind "See which ▾" (the decision is a later bake or Keep; Keep says the same count).
      ? (isFr?`${simpleConflicts.length} étapes tombent ${during}.`:`${simpleConflicts.length} steps fall ${during}.`)
      : (()=>{
          // Say how long the dough needs and how far away the bake is, not just that it does not fit.
          const target=!searchingTargets?firstSuggestedTarget:undefined;
          // Round 33: the dough's shortest plan (the cards' tag, styleSpeed), not the suggestion's own span: the next
          // evening's plan takes the style's sweet spot ("needs about 26 h" for a dough that needs 8).
          const shortest=!isSourdough&&styleKey?shortestHours(styleKey,kitchenTemp):null;
          const neededH=target?Math.round((+target.bake-+target.start)/900000)/4:0;
          const awayH=Math.round((+pendingEatTime-Date.now())/900000)/4;
          const shownNeedH=shortest!==null&&shortest<neededH&&awayH<shortest?shortest:neededH;
          if(!target||neededH<=0||awayH<=0||awayH>=neededH){
            // Round 21 (P): name the step and its time, never a bare "doesn't leave the dough the time it needs": the
            // plan's first step (the preferment's start, else Start Dough) and why it does not work.
            const prefFirst=hasPrefActive&&prefOffsetH>0;
            const at=prefFirst?new Date(+pendingStart-prefOffsetH*3600000):pendingStart;
            const name=prefFirst?(prefermentType==='biga'?(isFr?'Préparer la biga':'Make Biga'):(isFr?'Préparer le poolish':'Make Poolish')):conflictNames.mix[isFr?0:1];
            // Round 65 (P3, Wei: "would be Fri 18 Dec · 9:05pm, which has passed" at 9:05pm): within the quarter hour it is now.
            if(Date.now()-+at<15*60000&&+at<=Date.now())return isFr?`${name} tomberait maintenant.`:`${name} would be now.`;
            if(+at<=Date.now())return isFr?`${name} tomberait ${fmtCardDT(new Date(Math.floor(+at/900000)*900000),true)}, une heure déjà passée.`:`${name} would be ${fmtCardDT(new Date(Math.floor(+at/900000)*900000),false)}, which has passed.`;
            // Round 31, item 4: the earliest start, how late it is, and the bake that fits as a question (the sheet's
            // first option below it).
            return tooLateSentence({start:at,eat:pendingEatTime,laterBake:target&&+target.bake>+pendingEatTime?target.bake:undefined,
              step:prefFirst?(prefermentType==='biga'?'biga':'poolish'):isSourdough&&planningMode==='last_fed'?'starter':'mix',isFr});
          }
          // Round 128 (Diego: "needs about 27 h 30", the suggestion's own span, for a dough whose plan on screen took 18): a levain's
          // hours depend on its starter's next peak, so no figure is given as the dough's need.
          if(isSourdough)return isFr?`Aucun planning ne tient à ${fmtCardHM(pendingEatTime,true)} avec votre levain et vos horaires.`:`No plan fits ${fmtCardHM(pendingEatTime,false)} with your starter and your busy times.`;
          const lang=isFr?'fr':'en';
          return isFr
            ?`Cette pâte demande environ ${formatDuration(shownNeedH,lang)} entre le pétrissage et la cuisson. ${fmtCardHM(pendingEatTime,true)}, c’est dans ${formatCountdown(awayH,lang)}.`
            :`This dough needs about ${formatDuration(shownNeedH,lang)} from mixing to baking. ${fmtCardHM(pendingEatTime,false)} is ${formatCountdown(awayH,lang)} away.`;
        })())+(ovenClause&&!(simpleConflicts.length===1&&isFridgeExit(simpleConflicts[0].action.id))?` ${ovenClause}.`:'');
  // Round 69 (03, review "Compare the cost of both choices"): several steps in busy times read as one heading, the count
  // and where ("4 steps during work"), then the day and hours on a quiet line ("Friday · 9am–6pm"); the steps stay under
  // "See the 4 steps". The consequence is said once, here: the options below say only what each one changes.
  const clashKinds=new Set(simpleConflicts.map(c=>busyKind(c.block.label??'')));
  const clashWhere=clashKinds.size===1?(()=>{const k=[...clashKinds][0];const label=simpleConflicts[0].block.label??'';
      if(k==='weekday')return isFr?'pendant le travail':'during work';
      if(k==='sleep')return isFr?'pendant la nuit':'while you sleep';
      if(k==='other-bake'){const name=label.replace(/ · (?:other bake|autre fournée)$/,'');return isFr?`pendant ${name}`:`during ${name}`;}
      if(k==='named'&&new Set(simpleConflicts.map(c=>c.block.label)).size===1)return isFr?`pendant « ${label} »`:`during “${label}”`;
      return isFr?'pendant vos indisponibilités':'in your busy times';})()
    :(isFr?'pendant vos indisponibilités':'in your busy times');
  const clashSpan=(()=>{const first=simpleConflicts[0]?.block;if(!first||simpleConflicts.some(c=>+c.block.from!==+first.from||+c.block.to!==+first.to))return null;
    const hm=(d:Date)=>`${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
    const day=capFirst(new Date(first.from).toLocaleDateString(isFr?'fr-FR':enDateTag(),{weekday:'long'}));
    return `${day} · ${hoursRange(hm(new Date(first.from)),hm(new Date(first.to)),isFr)}`;})();
  const clashHeading=simpleConflicts.length>1?<><strong data-clash-heading style={{display:'block',fontSize:17,lineHeight:1.3}}>{isFr?`${simpleConflicts.length} étapes ${clashWhere}`:`${simpleConflicts.length} steps ${clashWhere}`}</strong>
    {clashSpan&&<span data-clash-span style={{display:'block',fontSize:15,color:'var(--ash)'}}>{clashSpan}</span>}{ovenClause&&<span style={{display:'block'}}>{ovenClause}.</span>}</>:null;
  /** An option's day and time, the time on the right edge, the same on every option ("Ven. 18 déc.      19h30"). */
  const whenRow=(at:Date,data:Record<string,string>)=>{const full=fmtCardDT(at,isFr);const cut=full.lastIndexOf(' · ');
    // The words read as one date ("Fri 18 Dec · 7:30pm"), the separator hidden on screen.
    return <strong {...data} style={{display:'flex',justifyContent:'space-between',gap:12}}><span>{capFirst(cut>0?full.slice(0,cut):full)}{cut>0&&<span className="bh-visually-hidden"> · </span>}</span><span style={{whiteSpace:'nowrap'}}>{cut>0?full.slice(cut+3):''}</span></strong>;};
  /** What an option's plan meets: "Clear of work and sleep" when none of its steps falls in a busy time, else the count. */
  const optionWords=(key:string)=>{const m=sheetLineModels?.lines.get(key);if(!m)return null;
    if(m.busyCount>0)return busyStepsLine(m,sheetLineModels!.busy,isFr?'fr':'en',sheetLineModels!.scale,m.busyCount);
    const kinds=new Set(sheetLineModels!.busy.map(b=>busyKind(b.label??'')));
    if(kinds.size===2&&kinds.has('sleep')&&kinds.has('weekday'))return isFr?'hors travail et nuit':'clear of work and sleep';
    if(kinds.size===1&&kinds.has('sleep'))return isFr?'en dehors de la nuit':'clear of sleep';
    if(kinds.size===1&&kinds.has('weekday'))return isFr?'hors travail':'clear of work';
    return isFr?'hors de vos indisponibilités':'clear of your busy times';};
  // Every way out of a clash is an equal choice: same card, title and one line under it.
  const optionCard:React.CSSProperties={display:'block',width:'100%',minHeight:56,marginTop:8,padding:'12px 14px',border:'1.5px solid var(--border)',borderRadius:12,background:'var(--card, #fff)',color:'var(--char)',textAlign:'left',whiteSpace:'normal',fontSize:15,lineHeight:1.4,cursor:'pointer'};
  const simpleSuggestion=!searchingTargets?firstSuggestedTarget:undefined;
  // The sheet's ways to another bake (round 25): a bake found with the levers first, then the default search's own; else that one alone.
  // Two options that give the same plan are one (round 26, B2: "Start mixing 6pm" and "Bake at 10pm" were the same).
  // Round 29 polish: a later bake whose plan still needs as many steps covered as the bake on screen ("Bake at 8:00pm ·
  // 5 steps need someone at home" beside "Keep 7:00pm · I'll handle these 4 steps") does not remove the clash's cause:
  // it is not offered.
  const removesCause=(c:SuggestedTargets[number],clashes:number)=>!c.assistance||!clashes||c.assistance<clashes;
  /** The rise a soft dough gets after the fridge at a bake offered here, when busy times cut it (softRiseCut; display only). */
  const softRiseAt=(start:Date,bake:Date,at:AvailabilityBlock[])=>{
    if(!SOFT_RISE_STYLES.includes(styleKey)||!mixerType)return null;
    const s=buildSchedule(start,bake,at,kitchenTemp,preheatMin,mixerType,styleKey,numItems,mixingBatches,false,1,undefined,planLadder);
    return softRiseCut({exit:s.coldRetard2End??(s.coldRetardHours>0?s.coldRetardEnd:null),start,bake,styleKey,kitchenTemp,preheatMin,mixerType,numItems,mixingBatches,planLadder:planLadder??'hot'});
  };
  const sheetSuggestions=[...(simpleSuggestion?(simpleSuggestion.levers||simpleSuggestion.fullRise?suggestedTargets.slice(0,2):[simpleSuggestion]):[]),...(earlierTarget?[earlierTarget]:[])]
    .filter((c,i,all)=>all.findIndex(o=>+o.bake===+c.bake&&+o.start===+c.start&&o.prefHours===c.prefHours)===i)
    .filter(c=>removesCause(c,simpleConflicts.length));
  /** What a suggestion found with the requested bake's levers changes, in one short line; null for none to say. */
  const leverLine=(candidate:SuggestedTargets[number]):string|null=>{
    const levers=candidate.levers;
    // Round 53: a same-day room plan says so, one line.
    if(levers?.sameDay)return isFr?'Le jour même, sans frigo':'Same day, no fridge';
    if(!levers||(levers.ratio===null&&levers.pct===null))return null;
    const parts:string[]=[];
    if(levers.ratio!==null){
      const build=candidate.starter?.probe.result?.starterEvents.filter(e=>e.kind==='pre_mix'&&+e.time<=+candidate.start).at(-1);
      const r=`1:${levers.ratio}:${levers.ratio}`;
      let when='';
      if(build){
        const days=Math.round((new Date(candidate.bake).setHours(0,0,0,0)-new Date(build.time).setHours(0,0,0,0))/86400000);
        const h=new Date(build.time).getHours();
        when=days===0?(isFr?` à ${fmtCardHM(build.time,true)}`:` at ${fmtCardHM(build.time,false)}`)
          :days===1?(isFr?(h>=17?' la veille au soir':h<12?' la veille au matin':' la veille'):(h>=17?' the evening before':h<12?' the morning before':' the day before'))
          :` ${fmtCardDT(build.time,isFr)}`;
      }
      parts.push(isFr?`rafraîchi ${r}${when}`:`feed ${r}${when}`);
    }
    // Round 121 (p2): where a loaf may then rise overnight, its plan can end with less levain than now: not promised here.
    if(levers.pct!==null&&kitchenTemp>OVERNIGHT_RISE_MAX_C)parts.push(isFr?'un peu plus de levain':'a little more levain');
    if(!parts.length)return null;
    const line=parts.join(', ');
    return line.charAt(0).toUpperCase()+line.slice(1);
  };
  // A fridge exit in busy time: take the dough out when the baker is free again and bake after the
  // shortest warm-up, the oven heating meanwhile (round 6, Thomas: out at 19:00 after work, bake 20:45),
  // when it bakes earlier than the later bake already offered. Commercial dough only (sourdough keeps
  // its starter plan), never over a baker-entered yeast amount (it times its own plan).
  const shortWarmupChoice=useMemo(()=>{
    const option=simpleOnlyFridgeClash&&finalFridgeRemoval&&!isSourdough&&yeastPctOverride===undefined
    ? shortWarmupOption({planLadder,start:pendingStart,bake:pendingEatTime,blocks:repairBlocks,kitchenTemp,preheatMin,mixerType,styleKey,numItems:numItems??4,mixingBatches,
        isSourdough:false,before:simpleSuggestion?.bake})
    : null;
    // Round 32 (2): never a bake in the baker's sleep or the night.
    if(option&&!laterBakePreferred(option.bake,pendingEatTime))return null; // round 33: not the next morning
    return option&&suggestedBakeInNight(option.bake,preheatMin,suggestionNights(Date.now(),option.bake,repairBlocks))?null:option;
  },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [simpleOnlyFridgeClash,finalFridgeRemoval?.at.getTime(),isSourdough,yeastPctOverride,+pendingStart,+pendingEatTime,JSON.stringify(repairBlocks.map(b=>[+b.from,+b.to,b.label,b.shortWarmup])),kitchenTemp,preheatMin,mixerType,styleKey,numItems,mixingBatches,simpleSuggestion?.bake.getTime()]);
  // Round 43 (Bake Line, zoom 2): each option of the "Before your recipe" sheet carries a 24 px line on one shared time
  // scale (busy times hatched, steps in them ringed in gold), so the options compare at a glance. Each line is the
  // option's own dough plan (the same builder as its validation) plus its starter steps; display only.
  const sheetLineModels=useMemo(()=>{
    if(!eatTimeSet||!starterDescribed||currentCandidateValid)return null;
    const busy=uncovered(repairBlocks);
    // Round 50 (2): a suggestion's line is its own plan, at the levain % it was found with (a lever's raised %, else the
    // default the suggestions are searched at); with the requested bake's % a "little more levain" bake read
    // "1 step while you sleep" that its plan does not have.
    const build=(start:Date,bake:Date,blocks:AvailabilityBlock[],starterSteps:{key:string;at:Date;label:string}[],factor:number=solverBulkFactor()):(BakeLineModel&{busyCount:number})|null=>{
      try{
        const sched=buildSchedule(start,bake,blocks,kitchenTemp,preheatMin,mixerType,styleKey,numItems??4,mixingBatches,isSourdough,factor,exitLeadMin,planLadder);
        const actions=sched.availabilityActions??[];
        const events=keyPlanEvents(actions,isFr,{});
        const first=events.find(e=>e.key==='mix');
        if(!first)return null;
        const hit=(key:string,at:Date,end?:Date)=>(key.startsWith('starter')?starterBusyBlocks(busy):busy).some(b=>busyHit({id:key,at,end},+b.from,+b.to));
        // Round 44 (owner C): every option shows all its dough steps and only the starter steps in a busy time (the options
        // are compared on their clashes, so Keep and the suggestions follow one rule).
        const steps=[...starterSteps.filter(e=>hit(e.key,e.at)),...events.filter(e=>e!==first)].filter(e=>+e.at>Date.now()-60000).map(e=>({key:e.key??String(+e.at),at:e.at,label:e.label,busy:hit(e.key??'',e.at)}));
        const lead=steps.filter(e=>+e.at<+first.at).sort((a,b)=>+a.at-+b.at)[0];
        const startRow=lead??{key:'mix',at:first.at,label:first.label,busy:hit('mix',first.at,first.end)};
        const model=buildBakeLine({locale:isFr?'fr':'en',start:startRow.at,startKey:startRow.key,startLabel:startRow.label,startBusy:startRow.busy,startStarter:startRow.key.startsWith('starter'),
          steps:lead?[{key:'mix',at:first.at,label:first.label,busy:hit('mix',first.at,first.end)},...steps.filter(e=>e!==lead)]:steps,
          bakeAt:bake,actions,blocks:busy});
        // Round 44: steps in busy times counted as the sheet counts them (each hands-on action, each fold).
        const count=actions.filter(a=>+a.at>Date.now()-60000&&hit(a.id,a.at,a.end)).length+starterSteps.filter(e=>hit(e.key,e.at)).length;
        return Object.assign(model,{busyCount:count});
      }catch{return null;}
    };
    const starterOf=(events?:readonly {kind:string;time:Date}[])=>(events??[]).filter(e=>['refresh','intermediate_refresh','pre_mix','fridge_out','fridge_in'].includes(e.kind)&&+e.time>Date.now())
      .map((e,i)=>({key:`starter-${e.kind}-${i}`,at:new Date(e.time),label:e.kind}));
    const lines=new Map<string,BakeLineModel&{busyCount:number}>();
    for(const c of sheetSuggestions){const m=build(c.start,c.bake,c.blocks??repairBlocks,starterOf(c.starter?.probe.result?.starterEvents),
      c.starter?(c.cool?.factor??c.levers?.factor??baseBulkFactor()):solverBulkFactor());if(m)lines.set(`bake:${+c.bake}`,m);}
    if(shortWarmupChoice){const m=build(pendingStart,shortWarmupChoice.bake,shortWarmupChoice.blocks,[]);if(m)lines.set('short',m);}
    // Keep: the plan on screen, its starter steps in busy times included (they are the clash).
    const keepStarter=simpleConflicts.filter(c=>c.action.id.startsWith('starter')).map((c,i)=>({key:`${c.action.id}-${i}`,at:c.action.at,label:c.action.id}));
    const keep=build(pendingStart,pendingEatTime,repairBlocks,keepStarter);if(keep)lines.set('keep',keep);
    if(!lines.size)return null;
    return {lines,scale:sharedScale([...lines.values()]),busy};
  },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [eatTimeSet,starterDescribed,currentCandidateValid,sheetSuggestions.map(c=>`${+c.start}:${+c.bake}`).join(),shortWarmupChoice?.bake.getTime(),+pendingStart,+pendingEatTime,simpleConflicts.map(c=>`${c.action.id}@${+c.action.at}`).join(),JSON.stringify(repairBlocks.map(b=>[+b.from,+b.to,b.label])),kitchenTemp,preheatMin,mixerType,styleKey,numItems,mixingBatches,isSourdough,planLadder,isFr,autoStarterPct,holdStarterPct,starterBulkFactor]);
  // On the warm card ground (the first option is the brown one), so the line keeps its contrast.
  // Round 44: under the line, the same fact in words ("No steps while you sleep" / "2 steps while you sleep").
  // Round 48 (8): each clashing step says its day and why: "Tue 2:15am (asleep)", "Tue 5:45pm (at work)".
  const clashReason=(at:Date)=>{const b=repairBlocks.find(x=>+x.from<=+at&&+at<+x.to)??repairBlocks.find(x=>+x.from<=+at&&+at<=+x.to);if(!b)return '';
    const k=busyKind(b.label??'');
    const why=k==='sleep'?(isFr?'pendant la nuit':'asleep'):k==='weekday'?(isFr?'au travail':'at work'):k==='other-bake'?(isFr?'autre fournée':'other bake'):b.label?.trim()?b.label:(isFr?'indisponible':'busy');
    return ` (${why})`;};
  const optionLine=(key:string)=>{const m=sheetLineModels?.lines.get(key);if(!m)return null;// Keep counts the clash itself, so its words and the sheet's sentence say the same number.
    const words=busyStepsLine(m,sheetLineModels!.busy,isFr?'fr':'en',sheetLineModels!.scale,key==='keep'?simpleConflicts.length:m.busyCount);
    return <><span data-option-line={key} style={{display:'block',marginTop:10,padding:'4px 6px',borderRadius:8,background:'var(--warm)'}}><BakeLineMini model={m} scale={sheetLineModels!.scale} blocks={sheetLineModels!.busy}/></span>
      {words&&<small data-option-busy style={{display:'block',marginTop:6,fontWeight:500}}>{words}</small>}</>;};
  // Custom: only for busy-time clashes; a fridge exit alone keeps its own arrangement card.
  const customDecision=mode==='custom'&&simpleConflicts.length>0&&!simpleOnlyFridgeClash;
  // The bake-time question (Simple, and Custom before the recipe or from My bake) asks one
  // card for every clash; the full Custom editor keeps its own fridge arrangement card.
  // Round 125 (Diego: "Start Dough 9:15pm" kept two hours after a feed that peaks the next afternoon, without a word): keeping
  // a bake whose starter is far from ready says so on the choice.
  const starterLateLine=(()=>{if(!isSourdough||completedMixAt!==undefined)return null;const events='probe' in currentCandidate?currentCandidate.probe.result?.starterEvents??[]:[];
    const feed=events.filter(e=>(e.kind==='pre_mix'||e.kind==='last_fed'||e.kind==='refresh')&&+e.time<=+pendingStart).sort((a,b)=>+a.time-+b.time).at(-1),peak=feed?.bellPeakTime?+feed.bellPeakTime:NaN;
    if(!feed||!(peak-+pendingStart>0.4*(peak-+feed.time)))return null;
    return isFr?`Votre levain ne serait pas prêt\u00a0: il culmine vers ${fmtCardDT(new Date(Math.round(peak/900000)*900000),isFr)}.`:`Your starter would not be ready: it peaks around ${fmtCardDT(new Date(Math.round(peak/900000)*900000),isFr)}.`;})();
  const simpleDecision=eatTimeSet&&starterDescribed&&!currentCandidateValid&&(mode==='simple'||inputsOnly?(simpleSuggestion||simpleOnlyFridgeClash||customDecision||simpleConflicts.length>0):customDecision)
    ? <div className="bh-simple-decision" data-simple-decision role="status" style={{border:'1px solid var(--border)',borderRadius:12,padding:'14px 16px',margin:'12px 0',background:'var(--warm)'}}>
        {bedOffer?<p style={{margin:'0 0 4px',fontSize:15,lineHeight:1.4,color:'var(--char)'}}>{isFr?`Pour cuire à ${fmtCardHM(pendingEatTime,true)}, la brioche se façonne la veille, après votre heure de coucher.`:`To bake at ${fmtCardHM(pendingEatTime,false)}, the brioche is shaped the evening before, after your bedtime.`}</p>
          :clashHeading?<p style={{margin:'0 0 4px',fontSize:15,lineHeight:1.4,color:'var(--char)'}}>{clashHeading}</p>
          :<p style={{margin:'0 0 12px',fontSize:15,lineHeight:1.5,color:'var(--char)'}}>{simpleDecisionSentence}</p>}
        {staleChoiceLine}
        {simpleConflicts.length>1&&<details data-clash-steps style={{margin:'-6px 0 4px'}}>
          <summary className="bh-chevron" style={{minHeight:44,display:'flex',alignItems:'center',gap:4,cursor:'pointer',fontSize:15,color:'var(--terra)'}}>{isFr?`Voir les ${simpleConflicts.length} étapes`:`See the ${simpleConflicts.length} steps`}</summary>
          <ul style={{margin:'0 0 4px',paddingLeft:18,display:'grid',gap:4,fontSize:15,lineHeight:1.45,color:'var(--char)'}}>
            {/* Round 52 (P2): times on the plan's quarter-hour grid ("10:56pm" read as a typo). Round 61 (item 14): floored, so a step
                inside a night never reads as the minute the night ends ("7:00am (asleep)" for 6:55). */}
            {[...simpleConflicts].sort((a,b)=>+a.action.at-+b.action.at).map(conflict=><li key={conflict.action.id+':'+(+conflict.action.at)}>{simpleConflictName(conflict.action)} · {optionWhen(new Date(Math.floor(+conflict.action.at/900000)*900000))}{clashReason(conflict.action.at)}</li>)}
          </ul>
        </details>}
        {/* Round 27 (S1, the commuter case): the plan shown is the one with the fewest steps in busy times; when even it
            feeds the starter in them, say so once (the options below are bakes whose feeds all fit). */}
        {isSourdough&&!feedFreeSeenRef.current&&simpleConflicts.some(conflict=>conflict.action.id==='starter-feed')&&<p data-no-home-cadence style={{margin:'0 0 12px',fontSize:15,lineHeight:1.5,color:'var(--char)'}}>{isFr
          ?`À ${fmtCardHM(pendingEatTime,true)}, chaque plan prévoit un rafraîchi pendant vos indisponibilités.`
          :`At ${fmtCardHM(pendingEatTime,false)}, every plan puts a feed in your busy times.`}</p>/* round 61 (item 14): the bake it is about, so the free options below it never read as a contradiction */}
        {bedOffer&&<button type="button" className="bh-plan-option" data-simple-bed={+bedOffer.bed} style={optionCard} onClick={()=>{applyBed();}}>
          <strong style={{display:'block'}}>{isFr?`Vous coucher à ${fmtCardHM(bedOffer.bed,true)}`:`Go to bed at ${fmtCardHM(bedOffer.bed,false)}`}</strong>{' '}
          <small style={{display:'block',fontWeight:400}}>{isFr?`Façonner ${dayClock(bedShape!,'fr')} · cuisson inchangée`:`Shape ${dayClock(bedShape!,'en')} · same bake time`}</small>
        </button>}
        {sheetSuggestions.map((simpleSuggestion,place)=><button type="button" key={+simpleSuggestion.bake} className="bh-plan-option" {...(place===0?{'data-simple-accept':''}:{'data-simple-accept-next':''})} data-suggest-bake={+simpleSuggestion.bake} style={optionCard} onClick={()=>{const from=new Date(pendingEatTime);if(applySuggestedTarget(simpleSuggestion))setSimpleMoved({from,to:+simpleSuggestion.bake});}}>
          {(()=>{
            // Every option names its bake time; a moved mix is said with it, once (round 26, B2):
            // "Mix at 6:00pm, bake at 10:00pm" / « Pétrir à 18h00, cuire à 22h00 ».
            const cleared=simpleSuggestion.clearedAction;
            const sameDay=Math.round((new Date(simpleSuggestion.bake).setHours(0,0,0,0)-new Date(pendingEatTime).setHours(0,0,0,0))/86400000)===0;
            // Round 52 (P2, Edinburgh: the same option read "Bake Sun 11:00am" on one visit and "Mix at 7:00am, bake at
            // 11:00am" on the next): a same-day option whose mix moves always says both.
            const mixAt=cleared&&/^mix|start/.test(cleared.id)?cleared.at:(!cleared||/^(autolyse|fold|divide)/.test(cleared.id))&&+simpleSuggestion.start!==+pendingStart&&simpleSuggestion.start.toDateString()===simpleSuggestion.bake.toDateString()?simpleSuggestion.start:null;
            // Round 65 (P3): a poolish or biga that starts within a day is named first, with its time ("Poolish 9:30pm, mix
            // Sat 7:00am, bake Sat 3:00pm" / « Poolish à 21h30, pétrir sam. 7h00, cuire sam. 15h00 »).
            const prefStart=hasPrefActive&&simpleSuggestion.prefHours>0?new Date(Math.round((+simpleSuggestion.start-simpleSuggestion.prefHours*3600000)/900000)*900000):null;
            if(prefStart&&+prefStart-Date.now()<24*3600000){
              // Round 71 (owner): the preferment's start and the mix carry their day, today included.
              const at=(d:Date)=>dayClock(d,isFr?'fr':'en');
              const mixShown=new Date(Math.round(+simpleSuggestion.start/900000)*900000);
              const fa=(d:Date)=>dayClock(d,'fr');
              const pref=prefermentType==='biga'?(isFr?'Biga':'Biga'):'Poolish';
              return <strong style={{display:'block'}} data-suggest-mix data-suggest-pref>{isFr?`${pref} ${fa(prefStart)}, pétrir ${fa(mixShown)}, cuire ${fa(simpleSuggestion.bake)}`:`${pref} ${at(prefStart)}, mix ${at(mixShown)}, bake ${at(simpleSuggestion.bake)}`}</strong>;
            }
            if(sameDay&&!leverLine(simpleSuggestion)&&mixAt){
              // Round 60 (h, FB C10 "Mix at 11:02am"): the mix as every shown time is, on the quarter hour (display only).
              // Round 71 (owner): the mix carries its day ("Mix Fri 6:00pm, bake at 10:00pm" / « Pétrir ven. 18h00, cuire à 22h00 »).
              const mixShown=new Date(Math.round(+mixAt/900000)*900000);
              return <strong style={{display:'block'}} data-suggest-mix>{isFr?`Pétrir ${dayClock(mixShown,'fr')}, cuire à ${simpleTimeLabel(simpleSuggestion.bake)}`:`Mix ${dayClock(mixShown,'en')}, bake at ${simpleTimeLabel(simpleSuggestion.bake)}`}</strong>;
            }
            // Round 72 (9): a later bake the same day says when it is eaten ("Bake 10:15am · Slice ~2:00pm" / « Cuire 10h15 ·
            // tranches ~14h00 »; a party's last pizza "· last ~8:10pm"), so the meal is known before the choice.
            const served=sameDay?servedAt?.(+simpleSuggestion.bake):null;
            if(served)return <strong style={{display:'block'}} data-suggest-when data-suggest-served>{isFr?`Cuire ${simpleTimeLabel(simpleSuggestion.bake)} · ${served}`:`Bake ${simpleTimeLabel(simpleSuggestion.bake)} · ${served}`}</strong>;
            // Round 68 (03): each option leads with its day and time ("Sun 20 Dec · 10:15am" / « Dim. 20 déc. · 10h15 »).
            // Round 69 (03): the same full date as Keep, the time on the right edge.
            return whenRow(simpleSuggestion.bake,{'data-suggest-when':''});
          })()}{' '}
          {(()=>{
            // Round 25: a bake its levers plan says what changed ("Feed 1:2:2 the evening before, a little more levain").
            const changed=leverLine(simpleSuggestion);
            // Round 69 (03): and what it clears, as every option says it.
            if(changed){const clear=optionWords(`bake:${+simpleSuggestion.bake}`);return <small style={{display:'block',fontWeight:400}}><span data-suggest-levers>{changed}</span>{clear&&<span data-option-busy>{` · ${clear}`}</span>}</small>;}
            // A different day needs its reason; otherwise say what the move frees.
            const dayDiff=Math.round((new Date(simpleSuggestion.bake).setHours(0,0,0,0)-new Date(pendingEatTime).setHours(0,0,0,0))/86400000);
            const laterH=(+simpleSuggestion.bake-+pendingEatTime)/3600000;
            const at=(d:Date)=>d.toDateString()===simpleSuggestion.bake.toDateString()?fmtCardHM(d,isFr):fmtCardDT(d,isFr);
            // Say how much later in hours under a day: 20:30 → 2:00 is not "a day later".
            const later=laterH<20?formatDuration(Math.round(laterH*4)/4,isFr?'fr':'en')+(isFr?' plus tard':' later')
              :isFr?(Math.round(laterH/24)<=1?'Un jour plus tard':`${Math.round(laterH/24)} jours plus tard`):(Math.round(laterH/24)<=1?'A day later':`${Math.round(laterH/24)} days later`);
            // Round 52 (P2, Singapore): the plan's first step when it comes before the mix (a starter's take-out, a feed, the
            // preferment): "A day later · first step Fri 10:30am"; "start Fri 8:15pm" matched neither the take-out nor the mix.
            const firstStep=(()=>{
              const mixAt=+simpleSuggestion.start;
              const ev=(simpleSuggestion.starter?.probe.result?.starterEvents??[]).filter(e=>!e.historicalStorage&&['refresh','intermediate_refresh','pre_mix','fridge_in','fridge_out'].includes(e.kind)&&+e.time>=Date.now()).sort((a,b)=>+a.time-+b.time);
              let first=ev.length?+ev[0].time:mixAt;
              if(ev.length&&starterLocation==='fridge'&&ev[0].kind!=='fridge_out'&&ev[0].kind!=='fridge_in')first=Math.max(Date.now(),first-getStarterFridgeWarmupH(kitchenTemp)*3600000);
              if(!isSourdough&&simpleSuggestion.prefHours>0)first=mixAt-simpleSuggestion.prefHours*3600000;
              return first<mixAt-60000?new Date(Math.round(first/900000)*900000):null;
            })();
            // Round 68 (03): then the first commitment, "Start Fri 18 Dec · 9:15pm" / « Début ven. 18 déc. · 21h15 » (the
            // lead line already says the day, so no "A day later").
            void later;
            if(dayDiff>0){const clear=optionWords(`bake:${+simpleSuggestion.bake}`);
              return <small style={{display:'block',fontWeight:400}}><span data-suggest-start>{isFr?`Début ${fmtCardDT(firstStep??new Date(Math.round(+simpleSuggestion.start/900000)*900000),true)}`:`Start ${fmtCardDT(firstStep??new Date(Math.round(+simpleSuggestion.start/900000)*900000),false)}`}</span>{clear&&<span data-option-busy>{` · ${clear}`}</span>}</small>;}
            const cleared=simpleSuggestion.clearedAction;
            // Round 48 (8): the bake itself moved: the card says how it differs from the time asked ("Bake 15 min later").
            if(!cleared||/^mix|start/.test(cleared.id)||cleared.id==='bake'){
              const minutes=Math.round((+simpleSuggestion.bake-+pendingEatTime)/900000)*15;
              if(!minutes)return null;
              const d=formatDuration(Math.abs(minutes)/60,isFr?'fr':'en');
              // Round 69 (03): what the option changes and what it clears, on one line ("Move 5 h 30 later · clear of work and sleep").
              const clear=optionWords(`bake:${+simpleSuggestion.bake}`);
              return <small style={{display:'block',fontWeight:400}}><span data-suggest-diff>{isFr?(minutes>0?`Décaler de ${d}`:`Avancer de ${d}`):`Move ${d} ${minutes>0?'later':'earlier'}`}</span>{simpleSuggestion===earlierTarget&&!isSourdough&&simpleSuggestion.prefHours<=0
                ?<> · {isFr?'Pétrir':'Knead'} {dayClock(new Date(Math.round(+simpleSuggestion.start/900000)*900000),isFr?'fr':'en')}</>:clear&&<span data-option-busy>{` · ${clear}`}</span>}</small>;
            }
            const movedMin=Math.round((+simpleSuggestion.bake-+pendingEatTime)/900000)*15;
            const movedD=formatDuration(Math.abs(movedMin)/60,isFr?'fr':'en');
            const movedBy=movedMin?(isFr?(movedMin>0?`Décaler de ${movedD}`:`Avancer de ${movedD}`):`Move ${movedD} ${movedMin>0?'later':'earlier'}`)+' · ':'';
            // Round 69 (03): with several steps in busy times the heading says the cost; the option says its move and what it clears.
            if(simpleConflicts.length>1){const clear=optionWords(`bake:${+simpleSuggestion.bake}`);
              return <small style={{display:'block',fontWeight:400}}><span data-suggest-diff>{movedBy.replace(/ · $/,'')}</span>{clear&&<span data-option-busy>{`${movedBy?' · ':''}${clear}`}</span>}</small>;}
            return <small style={{display:'block',fontWeight:400}}><span data-suggest-diff>{movedBy}</span>{/cold-out/.test(cleared.id)
              // Say why the exit moved: it now waits until you're free, so the warm-up is shorter.
              ? (()=>{const warm=formatDuration(Math.round((+simpleSuggestion.bake-+cleared.at)/900000)/4,isFr?'fr':'en');
                  return isFr?`Sortie du frigo à ${at(cleared.at)}, quand vous êtes libre · ${warmWords(+simpleSuggestion.bake-+cleared.at,warm)}`:`Out of the fridge at ${at(cleared.at)}, when you’re free · ${warmWords(+simpleSuggestion.bake-+cleared.at,warm)}`;})()
              // Round 55 (Montréal: "Lot 1 · Rabat 1 · jeu. 10 déc. · 17h56"): the option says when to knead, on the quarter hour.
              // Round 71 (owner): with its day ("Knead Fri 4:30pm").
              : <>{isFr?'Pétrir':'Knead'} {dayClock(new Date(Math.round(+simpleSuggestion.start/900000)*900000),isFr?'fr':'en')}</>}</small>;
          })()}
          {/* Round 142 (Nok: "7:45am · clear of sleep" for a brioche hid what the same bake says when typed): an option says it too. */}
          {(()=>{const cut=isSourdough||hasPrefActive||!mixerType?null:softRiseAt(simpleSuggestion.start,simpleSuggestion.bake,simpleSuggestion.blocks);
            return cut&&<small data-option-short-rise style={{display:'block',fontWeight:400}}>{softRiseWords(Math.round(cut.outH*4)/4,Math.round(cut.freeH*4)/4,isFr,bakerHours)}</small>;})()}
          {simpleSuggestion.assistance?<small style={{display:'block',fontWeight:400}}>{isFr?`${simpleSuggestion.assistance} étape${simpleSuggestion.assistance>1?'s demandent':' demande'} quelqu’un sur place`:`${simpleSuggestion.assistance} step${simpleSuggestion.assistance>1?'s need':' needs'} someone at home`}</small>:null}
        </button>)}
        {/* A pinned mix the busy times no longer allow: the nearest mix that keeps this bake time (round 7, Task 2). */}
        {isSourdough&&unkeptPin?.nearest!=null&&+pendingStart===unkeptPin.mix&&sheetSuggestions.length<2&&<button type="button" className="bh-plan-option" data-nearest-mix style={optionCard} onClick={applyNearestKeptMix}>
          <strong style={{display:'block'}}>{isFr?`Pétrir ${fmtCardDT(new Date(unkeptPin.nearest),true)}`:`Start Dough ${fmtCardDT(new Date(unkeptPin.nearest),false)}`}</strong>{' '}<small style={{display:'block',fontWeight:400}}>{isFr?`L’horaire le plus proche qui convient · cuisson à ${simpleTimeLabel(pendingEatTime)}`:`The nearest time that fits · bake at ${simpleTimeLabel(pendingEatTime)}`}</small>
        </button>}
        {shortWarmupChoice&&!sheetSuggestions.some(c=>+c.bake===+shortWarmupChoice.bake)&&sheetSuggestions.length<2&&<button type="button" className="bh-plan-option" data-simple-short-warmup data-short-warmup-bake={+shortWarmupChoice.bake} style={optionCard} onClick={()=>{const from=new Date(pendingEatTime);if(applySuggestedTarget({start:pendingStart,bake:shortWarmupChoice.bake,prefHours:prefOffsetH,blocks:shortWarmupChoice.blocks})){keepOven();setSimpleMoved({from,to:+shortWarmupChoice.bake});}}}>
          <strong style={{display:'block'}}>{isFr?`Enfourner ${optionWhen(shortWarmupChoice.bake)}`:`Bake ${optionWhen(shortWarmupChoice.bake)}`}</strong>{' '}<small style={{display:'block',fontWeight:400}}>{(()=>{const warm=formatDuration(shortWarmupChoice.warmMin/60,isFr?'fr':'en');
            return isFr?`Sortie du frigo à ${simpleTimeLabel(shortWarmupChoice.exitAt)}, quand vous êtes libre · ${warmWords(shortWarmupChoice.warmMin*60000,warm)}`:`Out of the fridge at ${simpleTimeLabel(shortWarmupChoice.exitAt)}, when you’re free · ${warmWords(shortWarmupChoice.warmMin*60000,warm)}`;})()}</small>
          {optionLine('short')}
        </button>}
        {/* Round 37 (13): too little time for this dough: a faster style of the same family, from the style speed table,
            whose shortest plan fits before the requested bake. A plain option, never a second brown button. */}
        {simpleConflicts.length===0&&!isSourdough&&fasterStyle&&onFasterStyle&&<button type="button" className="bh-plan-option" data-faster-style={fasterStyle.key} style={optionCard} onClick={()=>onFasterStyle(fasterStyle.key)}>
          <strong style={{display:'block'}}>{isFr?`Plus rapide : ${fasterStyle.name.charAt(0).toLowerCase()+fasterStyle.name.slice(1)}, prête pour ${simpleTimeLabel(pendingEatTime)}`:`Make it faster: ${fasterStyle.name}, ready by ${simpleTimeLabel(pendingEatTime)}`}</strong>{fasterStyle.note&&<>{' '}<small data-faster-count style={{display:'block',fontWeight:400}}>{fasterStyle.note}</small></>}
        </button>}
        {simpleOnlyFridgeClash&&finalFridgeRemoval&&<button type="button" className="bh-plan-option" data-simple-keep style={optionCard} onClick={()=>{keepOven();setFridgeRemovalCovered(true);}}>
          <strong style={{display:'block'}}>{isFr?`Garder ${fmtCardDT(pendingEatTime,isFr)}`:`Keep ${fmtCardDT(pendingEatTime,isFr)}`}</strong>{' '}<small style={{display:'block',fontWeight:400}}>{isFr?`Vous, ou quelqu’un d’autre, sortez la pâte à ${fmtCardHM(finalFridgeRemoval.at,isFr)}`:`You or someone else takes the dough out at ${fmtCardHM(finalFridgeRemoval.at,isFr)}`}</small>
          {optionLine('keep')}
        </button>}
        {fromFridgeOption&&<button type="button" className="bh-plan-option" data-simple-from-fridge style={optionCard} onClick={()=>{keepOven();setBakeFromFridge(true,fromFridgeOption.blocks);}}>
          <strong style={{display:'block'}}>{isFr?'Cuire à la sortie du frigo':'Bake straight from the fridge'}</strong>{' '}<small style={{display:'block',fontWeight:400}}>{isFr?`Sortez les pâtons à ${fmtCardHM(fromFridgeOption.exitAt,isFr)}, pendant que le four chauffe`:`Take the loaves out at ${fmtCardHM(fromFridgeOption.exitAt,isFr)} while the oven heats`}</small>
        </button>}
        {/* Round 130 (Nadia: a starter fed at 7:15pm, 6:00pm kept, the mix at 8:00pm): someone at home cannot make a starter ready. */}
        {!simpleOnlyFridgeClash&&simpleConflicts.length>0&&!(starterLateLine&&simpleSuggestion)&&<button type="button" className="bh-plan-option" data-simple-keep-all style={optionCard} onClick={()=>{keepOven();coverAllActions(simpleConflicts.map(conflict=>conflict.action));}}>
          {/* Round 68 (03): the day and time first, then the explicit acknowledgement. */}
          {whenRow(pendingEatTime,{'data-keep-when':''})}{' '}<small style={{display:'block',fontWeight:400}}>{simpleConflicts.length===1
            ?(isFr?'Je garde cet horaire et j’assure cette étape.':'I keep this time and handle this step.')
            :(isFr?`Je garde cet horaire et j’assure les ${simpleConflicts.length}\u00a0étapes.`:`I keep this time and handle the ${simpleConflicts.length}\u00a0steps.`)}{starterLateLine?` ${starterLateLine}`:''}</small>
        </button>}
        {mode==='custom'&&yeastPctOverride!==undefined&&!isSourdough&&onUseCalculatedYeast&&<button type="button" className="bh-plan-option" data-clash-use-calculated style={optionCard} onClick={onUseCalculatedYeast}>
          <strong style={{display:'block'}}>{isFr?'Utiliser la quantité de levure calculée':'Use the calculated yeast amount'}</strong>{' '}<small style={{display:'block',fontWeight:400}}>{isFr?'Le planning s’adapte à vos disponibilités':'The plan fits around your free time'}</small>
        </button>}
        {/* "Change my busy times" only when the card has no other way out: one action (18 Nov 2026 retention). */}
        {!(simpleSuggestion||simpleOnlyFridgeClash&&finalFridgeRemoval||fromFridgeOption||!simpleOnlyFridgeClash&&simpleConflicts.length>0||mode==='custom'&&yeastPctOverride!==undefined&&!isSourdough&&onUseCalculatedYeast)&&<button type="button" className="bh-back-action" data-decision-availability style={{minHeight:44,marginTop:8,whiteSpace:'normal',textAlign:'left'}} onClick={openAvailability}>
          {isFr?'Modifier ces moments':'Change these times'}
        </button>}
      </div>
    : null;
  const simpleDecisionPending=!!simpleDecision;

  const firstSuggestedBake=suggestedTargets[0]?+suggestedTargets[0].bake:undefined;
  // Round 143 (Manon, Dev: "1 clash" did not say what): the step, its time and why; several, the count and where.
  const clashWords=simpleConflicts.length===1?`${simpleConflictName(simpleConflicts[0].action)} · ${optionWhen(new Date(Math.floor(+simpleConflicts[0].action.at/900000)*900000))}${clashReason(simpleConflicts[0].action.at)}`
    :simpleConflicts.length>1?(isFr?`${simpleConflicts.length} étapes ${clashWhere}`:`${simpleConflicts.length} steps ${clashWhere}`):undefined;
  useEffect(()=>{onSimpleDecisionChange?.(simpleDecisionPending,simpleConflicts.length,firstSuggestedBake,clashWords);},[simpleDecisionPending,simpleConflicts.length,firstSuggestedBake,clashWords,onSimpleDecisionChange]);
  const simpleCoveredNote=mode==='simple'&&eatTimeSet&&fridgeRemovalCovered&&canArrangeFridgeRemoval&&finalFridgeRemoval
    ? <p className="bh-key-detail" role="status" data-simple-covered>{isFr?`Vous, ou quelqu’un d’autre, sortez la pâte à ${fmtCardHM(finalFridgeRemoval.at,isFr)}.`:`You or someone else takes the dough out at ${fmtCardHM(finalFridgeRemoval.at,isFr)}.`}{' '}
        <button type="button" className="bh-back-action" data-simple-undo style={{minHeight:44,minWidth:44}} onClick={()=>setFridgeRemovalCovered(false)}>{isFr?'Annuler':'Undo'}</button></p>
    : null;
  const simpleMovedNote=simpleMoved&&eatTimeSet&&+pendingEatTime===simpleMoved.to&&!simpleDecision
    ? <p className="bh-key-detail" role="status" data-simple-moved>{isFr?`Enfournement déplacé à ${fmtCardHM(pendingEatTime,isFr)}.`:`Moved to ${fmtCardHM(pendingEatTime,isFr)}.`}{' '}
        <button type="button" className="bh-back-action" data-simple-moved-undo style={{minHeight:44,minWidth:44}} onClick={()=>{const previous=simpleMoved.from;setSimpleMoved(null);
          applyTimePick(`${previous.getFullYear()}-${String(previous.getMonth()+1).padStart(2,'0')}-${String(previous.getDate()).padStart(2,'0')}`,previous.getHours(),previous.getMinutes());}}>{isFr?'Annuler':'Undo'}</button></p>
    : null;
  const shownTargets=[...(earlierTarget?suggestedTargets.slice(0,2):suggestedTargets),...(earlierTarget?[earlierTarget]:[])].filter(c=>!eatTimeSet||removesCause(c,readinessConflicts.length));
  // Round 31 (design C): a "Today" chip before a bake time is chosen (commercial doughs; a sourdough's today depends on
  // its starter, so it has none): the first meal slot today (12:30pm, then 7:00pm) at or after the earliest plan, else
  // that earliest time, never after 9:30pm and never with a hands-on step 22:00–07:00 the baker did not declare free.
  // None: "Too late for today: this dough needs about 10 h." The earliest plan is the automatic plan's (one engine).
  const todayTarget=useMemo(()=>{
    if(eatTimeSet||isSourdough||!styleKey)return null;
    try{
      const now=Date.now(),day=new Date(now);
      const at=(h:number,m:number)=>{const d=new Date(day);d.setHours(h,m,0,0);return d;};
      const latest=+at(21,30);
      const presets=loadProfile()?.blockers??DEFAULT_BLOCKERS;
      const blocksFor=(bake:Date):AvailabilityBlock[]=>localBlocks.length?localBlocks.map(({label,from,to})=>({label,from,to})):presets?personBlocksForBake(new Date(now),bake,presets,loadCustomBusy(),otherBakeBusy):[];
      const tryBake=(bake:Date)=>{
        if(+bake<=now)return null;
        // The engine's shortest accepted plan (the cards' tags, styleSpeed): never a window the picker would refuse.
        const need=shortestHours(styleKey,kitchenTemp);
        if(need&&(+bake-now)/3600000<need)return null;
        const blocks=blocksFor(bake);
        const plan=automaticCommercialPlan({...planCtx(),now},blocks,bake,{});
        if(!plan.times||+plan.times.start<now-60000)return null;
        const s=buildSchedule(plan.times.start,bake,blocks,kitchenTemp,preheatMin,mixerType,styleKey,numItems,mixingBatches,false,1,exitLeadMin,planLadder);
        const acts=[...(s.availabilityActions??[]),...(plan.times.prefHours>0?[{id:'preferment',at:new Date(+plan.times.start-plan.times.prefHours*3600000)}]:[])].filter(a=>+a.at>=now);
        if(newNightHandsOn(acts,blocks).length||findAvailabilityConflicts(acts,blocks,now).length)return null;
        return {start:plan.times.start,bake,prefHours:plan.times.prefHours,inFridge:plan.times.inFridge,blocks};
      };
      for(const slot of [at(12,30),at(19,0)]){const c=tryBake(slot);if(c)return {candidate:c,tooLateH:null as number|null,tooLateBusy:false};}
      // The earliest plan today, on the quarter hour, up to 9:30pm.
      const first=Math.ceil((now+3600000)/900000)*900000;
      for(let t=first;t<=latest;t+=900000){const c=tryBake(new Date(t));if(c)return {candidate:c,tooLateH:null as number|null,tooLateBusy:false};}
      // Too late: how long this dough needs, the engine's shortest accepted plan (styleSpeed, the cards' tags).
      const need=shortestHours(styleKey,kitchenTemp);
      if(!need)return null;
      // Round 95 (4): the sentence names the binding cause. The dough's length only when it does not fit before the last
      // bake today; when it does, busy times are what push the bake to tomorrow, and the line says so in the same slot;
      // with neither, no line (the suggested bakes give the earliest time).
      if(now+need*3600000>latest)return {candidate:null,tooLateH:Math.max(1,Math.round(need)),tooLateBusy:false};
      const busy=blocksFor(new Date(latest)).some(b=>+new Date(b.to)>now&&+new Date(b.from)<latest);
      return busy?{candidate:null,tooLateH:null,tooLateBusy:true}:null;
    }catch{return null;}
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[eatTimeSet,isSourdough,styleKey,kitchenTemp,prefermentType,numItems,mixingBatches,preheatMin,planLadder,localBlocks]);
  // Round 37 (11, the most requested): "Start now · bake at 7:15pm": the earliest bake whose automatic plan starts
  // as soon as the planner can (within START_NOW_MIN: the next quarter hour and 15 minutes to get ready), with the busy times and the night rule (no undeclared night step, no bake or preheat in
  // the night: when the first such bake is in the night, the first one after it, said in one line). Commercial yeast
  // only, as the Today chip; a sourdough plan starts with the starter (said in one line instead).
  const startNowTarget=useMemo(()=>{
    if(eatTimeSet||!styleKey)return null;
    if(isSourdough){
      // Round 38 (2, owner): a starter at its peak now ('know_peak', Simple's "bubbly and risen right now") can be mixed
      // now. The mix is pinned at the planner's earliest start (the next quarter hour with 15 minutes to get ready, within
      // START_NOW_MIN) and the solver judges it as it judges any plan on a known peak (knownPeakMixUsable, no new
      // constant); the bake is the earliest whose complete plan is valid, with no starter step before the mix, no
      // undeclared night step and no bake or preheat in the night. Any other starter answer needs a feed first.
      if(planningMode!=='know_peak'||!knownPeakTime)return {candidate:null,skippedNight:false,sourdough:true};
      try{
        const now=Date.now(),hour=3600000,quarter=900000;
        const sf=STYLE_FERM_DEFAULTS[styleKey]??FERM_FALLBACK;
        const factor=baseBulkFactor();
        const delta=sourdoughBulkH(styleKey,kitchenTemp)*(factor-1);
        const presets=loadProfile()?.blockers??DEFAULT_BLOCKERS;
        const blocksFor=(bake:Date):AvailabilityBlock[]=>localBlocks.length?localBlocks.map(({label,from,to})=>({label,from,to})):presets?personBlocksForBake(new Date(now),bake,presets,loadCustomBusy(),otherBakeBusy):[];
        let skippedNight=false,solved=0;
        // The mix may follow an autolyse (Simple levain kneaded by hand): the plan's first hands-on step, not the mix
        // itself, is what starts within START_NOW_MIN, as the commercial chip reads the plan's first action.
        const firstStep=(actions:{at:Date}[])=>Math.min(...actions.map(a=>+a.at));
        for(let mix=Math.ceil((now+15*60000)/quarter)*quarter;mix<=now+(START_NOW_MIN+60)*60000;mix+=quarter){
          const shortest=Math.max(1,(sf.minTotalFermH??4)+delta),longest=(sf.preferredColdH??sf.coldH)+sf.rtH+delta;
          for(let t=Math.ceil((mix+shortest*hour)/quarter)*quarter;t<=mix+longest*hour&&solved<8;t+=quarter){
            const bake=new Date(t),blocks=blocksFor(bake);
            if(isTimeBlocked(bake,blocks)||isTimeBlocked(+bake-preheatMin*60000,blocks))continue;
            // A cheap test before the solver: the dough's own steps from this mix, clear of busy times and night steps.
            const dough=assessScheduleDraft({planLadder,starterFactor:factor,isSourdough,start:new Date(mix),bake,from:new Date(+bake-longest*hour),to:new Date(+bake-shortest*hour),blocks,kitchenTemp,preheatMin,preheatExtraMin,mixerType,styleKey,numItems,mixingBatches,now,methodValid:true});
            if(!dough.valid)continue;
            const first=firstStep(dough.schedule?.availabilityActions??[]);
            if(first<now||first>now+START_NOW_MIN*60000)continue;
            const nightBake=suggestedBakeInNight(bake,preheatMin,suggestionNights(now,bake,blocks));
            if(nightBake||newNightHandsOn((dough.schedule?.availabilityActions??[]).filter(a=>+a.at>=now),blocks).length){skippedNight=true;continue;}
            solved++;
            probeBulkFactorRef.current=factor;
            let checked:ReturnType<typeof evaluateStarterCandidate>;
            try{checked=evaluateStarterCandidate({mix,feed:null,refresh:null},blocks,undefined,false,undefined,bake);}finally{probeBulkFactorRef.current=null;}
            if(!checked.valid||!checked.probe.result||+checked.probe.start!==mix)continue;
            // Nothing to do for the starter before the mix: its peak is now.
            if(starterHandsOnActions(checked.probe.result.starterEvents,now,starterTakeOut).some(a=>+a.at<mix))continue;
            if(starterPlanNightSteps(checked,blocks).length){skippedNight=true;continue;}
            return {candidate:{start:checked.probe.start,bake,prefHours:prefOffsetH,blocks:chronologicalBlocks(blocks),starter:checked} as SuggestedTargets[number],skippedNight,sourdough:true};
          }
        }
        return {candidate:null,skippedNight,sourdough:true};
      }catch{return {candidate:null,skippedNight:false,sourdough:true};}
    }
    try{
      const now=Date.now();
      const need=shortestHours(styleKey,kitchenTemp)??1;
      const presets=loadProfile()?.blockers??DEFAULT_BLOCKERS;
      const blocksFor=(bake:Date):AvailabilityBlock[]=>localBlocks.length?localBlocks.map(({label,from,to})=>({label,from,to})):presets?personBlocksForBake(new Date(now),bake,presets,loadCustomBusy(),otherBakeBusy):[];
      let skippedNight=false;
      const first=Math.ceil((now+need*3600000)/900000)*900000;
      for(let t=first;t<=now+(need+30)*3600000;t+=900000){
        const bake=new Date(t),blocks=blocksFor(bake);
        if(isTimeBlocked(bake,blocks)||isTimeBlocked(+bake-preheatMin*60000,blocks))continue;
        const plan=automaticCommercialPlan({...planCtx(),now},blocks,bake,{});
        if(!plan.times)continue;
        const firstAction=+plan.times.start-plan.times.prefHours*3600000;
        if(firstAction<now-60000)continue;
        // The planner's own earliest start is the next quarter hour with 15 minutes to get ready (11:00 → 11:30 at the
        // latest), so "now" is any start within START_NOW_MIN.
        if(firstAction>now+START_NOW_MIN*60000)continue;
        const s=buildSchedule(plan.times.start,bake,blocks,kitchenTemp,preheatMin,mixerType,styleKey,numItems,mixingBatches,false,1,exitLeadMin,planLadder);
        const acts=[...(s.availabilityActions??[]),...(plan.times.prefHours>0?[{id:'preferment',at:new Date(firstAction)}]:[])].filter(a=>+a.at>=now);
        if(findAvailabilityConflicts(acts,blocks,now).length)continue;
        if(newNightHandsOn(acts,blocks).length||suggestedBakeInNight(bake,preheatMin,suggestionNights(now,bake,blocks))){skippedNight=true;continue;}
        return {candidate:{start:plan.times.start,bake,prefHours:plan.times.prefHours,inFridge:plan.times.inFridge,blocks},skippedNight,sourdough:false};
      }
      return {candidate:null,skippedNight,sourdough:false};
    }catch{return null;}
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[eatTimeSet,isSourdough,styleKey,kitchenTemp,prefermentType,numItems,mixingBatches,preheatMin,planLadder,localBlocks,Math.floor(Date.now()/900000),planningMode,knownPeakTime&&+knownPeakTime,starterBulkFactor,autoStarterPct]);
  const startNowChip=startNowTarget?.candidate?<button type="button" data-start-now key="start-now" onClick={()=>applySuggestedTarget(startNowTarget.candidate!)}>{(()=>{const bake=startNowTarget.candidate!.bake;const today=bake.toDateString()===new Date().toDateString();const when=today?fmtCardHM(bake,isFr):fmtCardDT(bake,isFr);
    // Two lines, as the other chips' sublines: the label never wraps mid-phrase at 320 px (« Commencer maintenant » / « cuisson à 19h30 »).
    return <><span style={{display:'block'}}>{isFr?'Commencer maintenant':'Start now'}</span><small style={{display:'block'}}>{isFr?`cuisson ${today?'à ':''}${when}`:`bake ${today?'at ':''}${when}`}</small></>;})()}</button>:null;
  const startNowNote=startNowTarget?.sourdough&&mode==='simple'&&simpleStarterAnswer!=='ready'&&!startNowTarget.candidate?<p data-start-now-note style={{fontSize:14,color:'var(--ash)',margin:'0 0 8px'}}>{isFr?'Commencer maintenant demande un levain bien monté : il faut d’abord le rafraîchir.':'Starting now needs a bubbly starter: it needs a feed first.'}</p>
    :startNowTarget?.candidate&&startNowTarget.skippedNight?<p data-start-now-note style={{fontSize:14,color:'var(--ash)',margin:'0 0 8px'}}>{isFr?'En commençant maintenant, la première cuisson tomberait la nuit : voici la première après.':'Starting now, the first bake would fall in the night: this is the first one after it.'}</p>:null;
  const todayChip=todayTarget?.candidate?<button type="button" data-today-chip key="today" onClick={()=>applySuggestedTarget(todayTarget.candidate!)}>{isFr?'Aujourd’hui':'Today'} · {fmtCardHM(todayTarget.candidate.bake,isFr)}</button>:null;
  const tooLateToday=todayTarget?.tooLateH?<p data-too-late-today style={{fontSize:14,color:'var(--ash)',margin:'0 0 8px'}}>{isFr?`Trop tard pour aujourd’hui : cette pâte demande environ ${todayTarget.tooLateH} h.`:`Too late for today: this dough needs about ${todayTarget.tooLateH} h.`}</p>
    :todayTarget?.tooLateBusy?<p data-too-late-today="busy" style={{fontSize:14,color:'var(--ash)',margin:'0 0 8px'}}>{isFr?'Trop tard pour aujourd’hui avec vos indisponibilités.':'Too late for today with your busy times.'}</p>:null;
  const targetChoices=<div className="bh-target-choices">{[...(!eatTimeSet&&todayChip?[todayChip]:[]),...(!eatTimeSet&&startNowChip?[startNowChip]:[]),...shownTargets.filter(c=>eatTimeSet||!todayTarget?.candidate||c.bake.toDateString()!==todayTarget.candidate.bake.toDateString()).map(candidate=><button type="button" key={+candidate.bake} data-suggest-bake={+candidate.bake} onClick={()=>applySuggestedTarget(candidate)}>{candidate.bake.toDateString()===pendingEatTime.toDateString()&&suggestedTargets.every(other=>other.bake.toDateString()===pendingEatTime.toDateString())?fmtCardHM(candidate.bake,isFr):fmtCardDT(candidate.bake,isFr)}{candidate.assistance?<small style={{display:'block'}}>{isFr?`Vérifier ${candidate.assistance} intervention${candidate.assistance>1?'s':''} à assurer`:`Review ${candidate.assistance} step${candidate.assistance>1?'s':''} needing cover`}</small>:null}{leverLine(candidate)&&<small style={{display:'block'}} data-suggest-levers>{leverLine(candidate)}</small>}{/* Round 61 (item 12): no second line naming the step that cleared ("Fold 2 · 7:59pm" read as the chip's title, off the quarter grid). */}</button>)]}</div>;

  // The starter's own questions. Custom levain shows them on the Starter step
  // (schedulerSection 'starter') and leaves the bake-time step to the plan.
  // Simple asks about the starter on its own screen before the bake time; here it
  // only says why the plan adds a refresh to a starter that was ready earlier.
  const simpleRefreshNote = mode === 'simple' && isSourdough && (simpleReadyRefresh || (simpleStarterAnswer === 'ready' && planningMode === 'last_fed'))
    ? <p role="status" data-simple-starter-note className="bh-key-detail" style={{ margin: '12px 0 0', fontSize: 15, lineHeight: 1.5 }}>{isFr
        ? 'Votre levain est prêt maintenant, mais la cuisson est encore loin : le plan prévoit un rafraîchi de plus, pour qu’il soit à son pic au pétrissage.'
        : 'Your starter is ready now, and the bake is still far off: the plan refreshes it once more so it peaks when you mix.'}</p>
    : null;
  const starterCard = isSourdough && mode === 'simple' ? simpleRefreshNote : isSourdough ? (
        <div className="bh-starter-controls" style={{
          background: 'var(--warm)',
          border: '1.5px solid var(--border)',
          borderRadius: '16px',
          padding: '20px',
          marginTop: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}>

          {/* The step's title already says "Your starter": no second label on the card. */}

          {<div style={{ display: 'grid', gap: '16px' }}>
          {/* ── Q1: Where has it been since last fed? ── Asked once (round 28): not again when the starter screen
              ("Where is your starter now?") already answered it. */}
          {!(simpleStarterAnswer === 'counter' || simpleStarterAnswer === 'fridge' || simpleStarterAnswer === 'unknown') && <div>
            <div style={STARTER_LABEL_STYLE}>
              {isFr ? 'Où était-il depuis son dernier rafraîchi ?' : 'Where has it been since last fed?'}
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              {(['rt', 'fridge'] as const).map(loc => (
                <button
                  key={loc} aria-pressed={starterLocationAnswered && starterLocation === loc}
                  onClick={() => {
                    setStarterLocation(loc);
                    onStarterLocationChange?.(loc);
                    setFridgeOutTime(null);
                    onFridgeOutTimeChange?.(null);
                    onStarterStateChange?.(loc === 'fridge' ? 'fridge_unfed' : 'rt_fed');
                    setHasDragged(false);
                    hasManuallyDragged.current = false;
                    if (isSourdough) {
                      const sfDef = STYLE_FERM_DEFAULTS[styleKey ?? ''] ?? FERM_FALLBACK;
                      const sweetCenter = ((sfDef.preferredColdH ?? sfDef.coldH ?? 0)
                        + (climateRtH(sfDef.rtH, kitchenTemp, isSourdough) + starterBulkDeltaH) + Math.max(1, (sfDef.minTotalFermH ?? 12) + starterBulkDeltaH)) / 2;
                      setPendingStart(new Date(pendingEatTime.getTime() - sweetCenter * 3600000));
                    }
                  }}
                  style={starterPillButton(starterLocationAnswered && starterLocation === loc)}
                >
                  {loc === 'rt' ? (isFr ? 'Température ambiante' : 'Room temp') : (isFr ? 'Frigo' : 'Fridge')}
                </button>
              ))}
            </div>
          </div>}

          {/* ── Mode A: last fed — age chip flow ── */}
          {/* Asked once the baker has said where it has been (16 Nov 2026 review: the fridge wording
              appeared before the fridge was chosen). */}
          {planningMode === 'last_fed' && starterLocationAnswered && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={STARTER_LABEL_STYLE}>
                {/* For a fridge starter, time-since-feed and time-in-fridge are
                    the same clock (fed, then chilled) — and fridge time is what
                    bakers actually remember. Label only; `lastFedAge` is
                    unchanged, so the engine reads exactly the same value. */}
                {starterLocation === 'fridge'
                  ? (isFr ? 'Quand a-t-il été rafraîchi avant d’aller au frigo ?' : 'When was it last fed before going in the fridge?')
                  : (isFr ? 'Quand a-t-il été rafraîchi ?' : 'When was it last fed?')}
              </div>

              {/* Age chips — always visible */}
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {([
                  { id: 'today',     en: 'Today',       fr: "Aujourd’hui" },
                  { id: 'yesterday', en: 'Yesterday',    fr: 'Hier' },
                  { id: 'days23',    en: '2–3 days ago', fr: 'Il y a 2–3 jours' },
                  { id: 'days45',    en: '4–5 days ago', fr: 'Il y a 4–5 jours' },
                  { id: 'week',      en: 'A week+',      fr: 'Une semaine+' },
                ] as { id: 'today'|'yesterday'|'days23'|'days45'|'week'; en: string; fr: string }[]).map(chip => (
                  <button
                    key={chip.id} aria-pressed={lastFedAge === chip.id}
                    onClick={() => {
                      const now = new Date();
                      let prefill: Date;
                      if (chip.id === 'today') {
                        prefill = new Date(now.getTime() - 2 * 3600000);
                        const m = Math.round(prefill.getMinutes() / 15) * 15;
                        prefill.setMinutes(m === 60 ? 0 : m, 0, 0);
                        if (m === 60) prefill.setHours(prefill.getHours() + 1);
                      } else if (chip.id === 'yesterday') {
                        prefill = new Date(now);
                        prefill.setDate(prefill.getDate() - 1);
                        prefill.setHours(20, 0, 0, 0);
                      } else if (chip.id === 'days23') {
                        prefill = new Date(now.getTime() - 60 * 3600000);
                      } else if (chip.id === 'days45') {
                        prefill = new Date(now.getTime() - 108 * 3600000);
                      } else {
                        prefill = new Date(now.getTime() - 196 * 3600000);
                      }
                      if(lastFedTime&&['today','yesterday'].includes(lastFedAge??''))savedFedClock.current={hour:lastFedTime.getHours(),minute:lastFedTime.getMinutes()};
                      if(savedFedClock.current&&['today','yesterday'].includes(chip.id)){
                        prefill.setHours(savedFedClock.current.hour,savedFedClock.current.minute,0,0);
                        if(+prefill>+now)prefill=new Date(+now-15*60000);
                      }
                      setLastFedAge(chip.id);
                      onLastFedAgeChange?.(chip.id);
                      setLastFedTime(prefill);
                      onLastFedTimeChange?.(prefill);
                    }}
                    style={{
                      padding: '4px 12px',
                      borderRadius: '20px',
                      border: `1.5px solid ${lastFedAge === chip.id ? 'var(--terra)' : 'var(--border)'}`,
                      background: lastFedAge === chip.id ? 'var(--cream)' : 'transparent',
                      color: lastFedAge === chip.id ? 'var(--terra)' : 'var(--smoke)',
                      fontFamily: 'var(--font-ui)',
                      fontSize: '13px',
                      cursor: 'pointer',
                      fontWeight: lastFedAge === chip.id ? 600 : 400,
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {isFr ? chip.fr : chip.en}
                  </button>
                ))}
              </div>

              {/* Time select — inline, Today / Yesterday only */}
              {(lastFedAge === 'today' || lastFedAge === 'yesterday') && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '.1rem' }}>
                  <div style={{ fontSize: '12px', color: 'var(--smoke)', fontFamily: 'var(--font-ui)' }}>
                    {isFr ? 'à' : 'at'}
                  </div>
                  <select
                    value={lastFedTime
                      ? `${lastFedTime.getHours()}:${String(lastFedTime.getMinutes()).padStart(2,'0')}`
                      : ''}
                    onChange={e => {
                      const [h, m] = e.target.value.split(':').map(Number);
                      const base = lastFedAge === 'today'
                        ? new Date()
                        : (() => { const d = new Date(); d.setDate(d.getDate() - 1); return d; })();
                      base.setHours(h, m, 0, 0);
                      if (base > new Date()) return;
                      setLastFedTime(base);
                      onLastFedTimeChange?.(base);
                    }}
                    style={{
                      fontFamily: 'var(--font-ui)',
                      fontSize: '13px',
                      padding: '4px 8px',
                      borderRadius: '16px',
                      border: '1.5px solid var(--border)',
                      background: 'var(--warm)',
                      color: 'var(--char)',
                      minWidth: '100px',
                    }}
                  >
                    {Array.from({ length: 96 }, (_, i) => {
                      const h = Math.floor(i / 4);
                      const m = (i % 4) * 15;
                      if (lastFedAge === 'today') {
                        const now = new Date();
                        if (h > now.getHours() || (h === now.getHours() && m > now.getMinutes())) return null;
                      }
                      const mm = String(m).padStart(2, '0');
                      const label = isFr
                        ? `${h}h${m === 0 ? '' : mm}`
                        : `${h === 0 ? 12 : h > 12 ? h - 12 : h}:${mm} ${h < 12 ? 'am' : 'pm'}`;
                      return <option key={i} value={`${h}:${mm}`}>{label}</option>;
                    }).filter(Boolean)}
                  </select>
                </div>
              )}

              {/* No filler under the age chips: the plan itself shows the feeds. */}

              {/* ── Last feed ratio (belongs to the feed) ── */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {!lastFeedRatioEditing ? (
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: '8px',
                    fontFamily: 'var(--font-ui)', fontSize: '12px',
                    color: 'var(--smoke)',
                  }}>
                    <span>
                      {isFr ? `Rafraîchi à 1:${lastFeedRatio}:${lastFeedRatio}` : `Fed at 1:${lastFeedRatio}:${lastFeedRatio}`}
                    </span>
                    <button
                      onClick={() => setLastFeedRatioEditing(true)}
                      style={{
                        background: 'none', border: 'none', cursor: 'pointer',
                        color: 'var(--smoke)', fontFamily: 'var(--font-ui)',
                        fontSize: '12px',
                        textDecoration: 'underline', textUnderlineOffset: '2px',
                        padding: 0,
                      }}
                    >
                      {isFr ? 'modifier →' : 'change →'}
                    </button>
                  </div>
                ) : (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <div style={{ ...STARTER_LABEL_STYLE, marginBottom: 0 }}>
                        {isFr ? 'Ratio du dernier rafraîchi' : 'Last feed ratio'}
                      </div>
                    </div>
                    {/* Shown, not hidden behind a dot: it is one line, and it
                        answers the question the label raises. */}
                    <div style={{ fontSize: '11.5px', color: 'var(--smoke)', fontFamily: 'var(--font-ui)', lineHeight: 1.45, marginBottom: '8px' }}>
                      {isFr
                        ? "Levain : eau : farine. Levain à 100 % d’hydratation (autant d’eau que de farine)."
                        : 'Starter : water : flour. Starter at 100% hydration (equal weights of water and flour).'}
                    </div>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      {([1, 2, 4, 5, 10] as const).map(r => (
                        <button
                          key={r} aria-pressed={lastFeedRatio === r}
                          onClick={() => {
                            setLastFeedRatio(r);
                            onLastFeedRatioChange?.(r);
                            setLastFeedRatioEditing(false);
                          }}
                          style={{
                            padding: '4px 12px', borderRadius: '20px',
                            border: `1.5px solid ${lastFeedRatio === r ? 'var(--bread)' : 'var(--border)'}`,
                            background: lastFeedRatio === r ? 'rgba(139,105,20,0.10)' : 'transparent',
                            color: lastFeedRatio === r ? 'var(--bread)' : 'var(--smoke)',
                            fontFamily: 'var(--font-ui)', fontSize: '12px', cursor: 'pointer',
                          }}
                        >
                          1:{r}:{r}
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={() => setLastFeedRatioEditing(false)}
                      style={{
                        background: 'none', border: 'none', cursor: 'pointer',
                        color: 'var(--smoke)', fontFamily: 'var(--font-ui)',
                        fontSize: '12px',
                        textDecoration: 'underline', textUnderlineOffset: '2px',
                        padding: 0, alignSelf: 'flex-start', marginTop: '.2rem',
                      }}
                    >
                      {isFr ? 'terminé' : 'done'}
                    </button>
                  </>
                )}
              </div>

              {/* ── Ratio mode (Recommend best | Keep my usual) ── */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '.1rem' }}>
                  <div style={{ ...STARTER_LABEL_STYLE, marginBottom: 0 }}>
                    {isFr ? 'Ratio pour cette fournée' : 'Feed ratio for this bake'}
                  </div>
                </div>
                <div style={{ fontSize: '11.5px', color: 'var(--smoke)', fontFamily: 'var(--font-ui)', lineHeight: 1.45 }}>
                  {isFr
                    ? "Un rafraîchi plus fort ou plus léger peut décaler le pétrissage hors de vos heures bloquées — même levain, autres horaires."
                    : 'A stronger or lighter feed can move your mix out of your blocked hours — same starter, different timing.'}
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {([
                    { id: 'recommend', en: 'Optimized',          fr: 'Optimisé' },
                    { id: 'keep',      en: 'Same as last feed',  fr: 'Comme le dernier rafraîchi' },
                  ] as { id: 'recommend' | 'keep'; en: string; fr: string }[]).map(opt => (
                    <button
                      key={opt.id} aria-pressed={ratioMode === opt.id}
                      onClick={() => {
                        setRatioMode(opt.id);
                        onRatioModeChange?.(opt.id);
                        if (opt.id === 'keep') {
                          // Clear any prior override + force nextFeedRatio = lastFeedRatio
                          setNextFeedRatioOverride(null);
                          onNextFeedRatioOverrideChange?.(null);
                          if (nextFeedRatio !== lastFeedRatio) {
                            setNextFeedRatio(lastFeedRatio);
                            onNextFeedRatioChange?.(lastFeedRatio);
                          }
                        }
                      }}
                      // Match sibling pills (lastFeedRatio chips) — no bold on
                      // selected, so this toggle doesn't pop out more than its
                      // neighbours in the setup section.
                      style={{
                        padding: '4px 12px', borderRadius: '20px',
                        border: `1.5px solid ${ratioMode === opt.id ? 'var(--bread)' : 'var(--border)'}`,
                        background: ratioMode === opt.id ? 'rgba(139,105,20,0.10)' : 'transparent',
                        color: ratioMode === opt.id ? 'var(--bread)' : 'var(--smoke)',
                        fontFamily: 'var(--font-ui)', fontSize: '12px', cursor: 'pointer',
                      }}
                    >
                      {isFr ? opt.fr : opt.en}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ── Maturity + rye ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div style={STARTER_LABEL_STYLE}>
              {isFr ? 'Comment est-il en forme ?' : 'How active is it?'}
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {([
                { value: true,  label: isFr ? 'Actif & en forme' : 'Active & healthy' },
                { value: false, label: isFr ? 'Jeune (<6 mois)' : 'Young (<6 months)' },
              ] as { value: boolean; label: string }[]).map(opt => (
                <button
                  key={String(opt.value)} aria-pressed={starterMatureAnswered && starterMature === opt.value}
                  onClick={() => { setStarterMature(opt.value); onStarterMatureChange?.(opt.value); }}
                  style={starterPillButton(starterMatureAnswered && starterMature === opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div>
              <button aria-pressed={starterHasRye}
                onClick={() => { setStarterHasRye(!starterHasRye); onStarterHasRyeChange?.(!starterHasRye); }}
                style={{
                  padding: '4px 12px', borderRadius: '20px',
                  border: `1.5px solid ${starterHasRye ? 'var(--sage)' : 'var(--border)'}`,
                  background: starterHasRye ? 'rgba(107,122,90,0.08)' : 'transparent',
                  color: starterHasRye ? 'var(--sage)' : 'var(--smoke)',
                  fontFamily: 'var(--font-ui)', fontSize: '13px', cursor: 'pointer',
                }}
              >
                {isFr ? 'Levain de seigle' : 'Rye starter'}
              </button>
            </div>
          </div>

          {/* ── Mode B toggle link / picker ── */}
          {planningMode === 'last_fed' && (
            <button
              onClick={() => {
                setPlanningMode('know_peak');
                onPlanningModeChange?.('know_peak');
                if (!knownPeakTime) {
                  const seed = new Date();
                  seed.setDate(seed.getDate() + 1);
                  seed.setHours(9, 0, 0, 0);
                  setKnownPeakTime(seed);
                  onKnownPeakTimeChange?.(seed);
                }
              }}
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                color: 'var(--smoke)', fontSize: '11px',
                fontFamily: 'var(--font-ui)',
                textDecoration: 'underline',
                textUnderlineOffset: '2px',
                padding: 0, alignSelf: 'flex-start',
              }}
            >
              {isFr ? 'Je sais quand mon levain sera à son pic →' : 'I know when my starter will peak →'}
            </button>
          )}

          {planningMode === 'know_peak' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div>
                <div style={STARTER_LABEL_STYLE}>
                  {isFr ? 'À quelle heure votre levain est-il à son pic ?' : 'When does your starter peak?'}
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <select
                    value={knownPeakTime
                      ? `${knownPeakTime.getFullYear()}-${String(knownPeakTime.getMonth()+1).padStart(2,'0')}-${String(knownPeakTime.getDate()).padStart(2,'0')}`
                      : ''}
                    onChange={e => {
                      const [y,mo,d] = e.target.value.split('-').map(Number);
                      const base = knownPeakTime ?? new Date();
                      const next = new Date(y, mo-1, d, base.getHours(), base.getMinutes(), 0, 0);
                      setKnownPeakTime(next);
                      onKnownPeakTimeChange?.(next);
                    }}
                    style={STARTER_SELECT_STYLE}
                  >
                    {[0, 1, 2].map(offset => {
                      const dt = new Date();
                      dt.setDate(dt.getDate() + offset);
                      const val = `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`;
                      const lbl = offset === 0
                        ? (isFr ? "Aujourd’hui" : 'Today')
                        : offset === 1
                        ? (isFr ? 'Demain' : 'Tomorrow')
                        : dt.toLocaleDateString(isFr ? 'fr-FR' : 'en-US', { weekday: 'short', month: 'short', day: 'numeric' });
                      return <option key={offset} value={val}>{lbl}</option>;
                    })}
                  </select>
                  <select
                    value={knownPeakTime
                      ? `${knownPeakTime.getHours()}:${String(knownPeakTime.getMinutes()).padStart(2,'0')}`
                      : ''}
                    onChange={e => {
                      const [h, m] = e.target.value.split(':').map(Number);
                      const base = knownPeakTime ?? new Date();
                      const next = new Date(base.getFullYear(), base.getMonth(), base.getDate(), h, m, 0, 0);
                      setKnownPeakTime(next);
                      onKnownPeakTimeChange?.(next);
                    }}
                    style={STARTER_SELECT_STYLE}
                  >
                    {Array.from({ length: 96 }, (_, i) => {
                      const h = Math.floor(i / 4);
                      const m = (i % 4) * 15;
                      const val = `${h}:${String(m).padStart(2,'0')}`;
                      const lbl = isFr
                        ? `${h}h${String(m).padStart(2,'0')}`
                        : `${h === 0 ? 12 : h > 12 ? h-12 : h}:${String(m).padStart(2,'0')} ${h < 12 ? 'am' : 'pm'}`;
                      return <option key={i} value={val}>{lbl}</option>;
                    })}
                  </select>
                </div>
                <div style={{ fontSize: '12px', color: 'var(--smoke)', fontFamily: 'var(--font-ui)', marginTop: '4px' }}>
                  {isFr ? 'La fenêtre de mélange sera centrée sur ce moment' : 'Mix window will be centered on this time'}
                </div>
              </div>
              <button
                onClick={() => {
                  setPlanningMode('last_fed');
                  onPlanningModeChange?.('last_fed');
                  setKnownPeakTime(null);
                  onKnownPeakTimeChange?.(null);
                }}
                style={{
                  background: 'none', border: 'none', cursor: 'pointer',
                  color: 'var(--smoke)', fontSize: '11px',
                  fontFamily: 'var(--font-ui)',
                  textDecoration: 'underline',
                  textUnderlineOffset: '2px',
                  padding: 0, alignSelf: 'flex-start',
                }}
              >
                {isFr ? '← Retour' : '← Back'}
              </button>
            </div>
          )}

          {/* ── Tang taste control (setup input, not card output) ── */}
          {_tangRelevant && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ ...STARTER_LABEL_STYLE, marginBottom: 0 }}>
                  {isFr ? 'Goût' : 'Taste'}
                </span>
                <button
                  aria-expanded={showTasteInfo} onClick={() => setShowTasteInfo(v => !v)}
                  aria-label={isFr ? 'En savoir plus' : 'Learn more'}
                  style={{
                    background: 'none', border: 'none', cursor: 'pointer',
                    color: 'var(--smoke)', padding: 0,
                    fontFamily: 'var(--font-ui)',
                    fontSize: '11px', lineHeight: 1,
                  }}
                >ⓘ</button>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {(['mild', 'balanced', 'tangy'] as const).map(t => (
                  <button
                    key={t} aria-pressed={tang === t}
                    onClick={() => { onTangChange?.(t); }}
                    style={starterPillButton(tang === t)}
                  >
                    {t === 'mild'
                      ? (isFr ? 'Plus doux' : 'Milder')
                      : t === 'balanced'
                      ? (isFr ? 'Équilibré' : 'Balanced')
                      : (isFr ? 'Plus acidulé' : 'Tangier')}
                  </button>
                ))}
              </div>
              {showTasteInfo && (
                <div style={{ marginTop: '8px', fontSize: '11px', color: 'var(--smoke)', fontFamily: 'var(--font-ui)', lineHeight: 1.5 }}>
                  {t('taste.info')}
                </div>
              )}
            </div>
          )}

          </div>}
          {mode!=='simple'&&<StarterHydrationNotice isFr={isFr} />}
        </div>
  ) : null;
  if (schedulerSection === 'starter') return <div style={{ fontFamily: 'var(--font-ui)' }}>{starterCard}</div>;

  /** The bake moved by minutes, through the same path as the field (several taps are one change). */
  const nudgeBake = (minutes: number) => {
    if (!pickerDate) return;
    const [y, m, d] = pickerDate.split('-').map(Number), at = new Date(y, m - 1, d, pickerHour ?? 18, pickerMinute + minutes);
    if (+at <= Date.now()) return;
    const date = `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`;
    setPickerDate(date); setPickerHour(at.getHours()); setPickerMinute(at.getMinutes());
    if (applyDebounceRef.current) clearTimeout(applyDebounceRef.current);
    applyDebounceRef.current = setTimeout(() => { applyDebounceRef.current = null; applyTimePick(date, at.getHours(), at.getMinutes()); }, 600);
  };

  return (
    <div className={planInline?'bh-plan-inline':undefined} style={{ fontFamily: 'var(--font-ui)' }}>

      {/* Bake time inputs — always visible */}
      <div style={{ marginBottom: '16px' }}>
        {cover && !planInline ? <PageCover src={cover} kind="time"><h2 className="bh-page-title" data-bake-question>{targetLabel}</h2></PageCover> : <h2 className="bh-page-title" data-bake-question style={{ margin: '0 0 14px' }}>{targetLabel}</h2>}
        {madeForLine && !planInline && <p data-made-for style={{ margin: '0 0 14px', fontSize: 16, lineHeight: 1.45, color: 'var(--ash)' }}>{madeForLine}</p>}
        {/* Round 114: half an hour earlier or later beside the field; the field itself opens the date and time as before. */}
        <div className={eatTimeSet ? 'bh-stepper' : undefined} style={{ position: 'relative' }}>
          {eatTimeSet && <button type="button" data-bake-step="earlier" aria-label={isFr ? '30 minutes plus tôt' : '30 minutes earlier'} onClick={() => nudgeBake(-30)}><StepSign/></button>}
          {/* Date — native picker styled as "Sat 4 Apr" */}
          <div style={{ flex: 2, minWidth: 0, position: 'relative' }}>
            <div style={{
              ...INPUT_STYLE, width: '100%',
              display: 'flex', alignItems: 'center',
              color: pickerDate ? 'var(--char)' : 'var(--smoke)',
              position: 'relative', zIndex: 1, cursor: 'pointer',
              pointerEvents: 'none',
              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
              minWidth: 0,
            }}>
              {pickerDate ? (() => {
                const [y, m, d] = pickerDate.split('-').map(Number);
                const dt = new Date(y, m - 1, d);
                dt.setHours(pickerHour,pickerMinute);
                return fmtCardDT(dt,isFr);
              })() : (isFr?'Choisir la date et l’heure':'Choose date and time')}
            </div>
            <span id="bh-bake-time-long" className="bh-visually-hidden">{pickerDate ? (() => {
              const [y, m, d] = pickerDate.split('-').map(Number);
              const dt = new Date(y, m - 1, d); dt.setHours(pickerHour ?? 18, pickerMinute);
              return `${dt.toLocaleDateString(isFr?'fr-FR':enDateTag(),{weekday:'long',day:'numeric',month:'long'})}, ${fmtCardHM(dt,isFr)}`;
            })() : ''}</span>
            <input
              ref={dateInputRef}
              type="datetime-local"
              aria-label={isFr?'Date et heure de cuisson':'Bake date and time'}
              // Round 37 (C.md 3.6): the long date for a screen reader ("Saturday 5 December, 7:00pm"), not the raw value.
              aria-describedby="bh-bake-time-long"
              // The proposal is the input's value from the start: iOS opens its native wheel on the value it has
              // when the tap lands, and an empty input opens on today. (Round 31 tried an empty value until focus
              // for screen readers; WebKit kept it empty and the wheel would open on now, so it was dropped.)
              value={pickerDate ? `${pickerDate}T${String(pickerHour ?? 18).padStart(2,'0')}:${String(pickerMinute).padStart(2,'0')}` : defaultPickValue}
              onChange={e=>{
                const [date,clock]=e.currentTarget.value.split('T');
                if(!date||!clock)return;
                const [hour,minute]=clock.split(':').map(Number);
                setPickerDate(date);setPickerHour(hour);setPickerMinute(minute);
                if(applyDebounceRef.current)clearTimeout(applyDebounceRef.current);
                applyDebounceRef.current=setTimeout(()=>{applyDebounceRef.current=null;applyTimePick(date,hour,minute);},350);
              }}
              onBlur={e=>{
                // A phone picker confirmed on its opening value sends no change: keep that value.
                // Round 65 (P11): also a picker opened with a click (desktop) and closed on the time it proposed.
                const opened=pickerOpenedRef.current;pickerOpenedRef.current=false;
                if(!applyDebounceRef.current&&!pickerDate&&typeof window!=='undefined'&&(opened||window.matchMedia?.('(pointer: coarse)').matches)){
                  const [date,clock]=e.currentTarget.value.split('T');
                  if(date&&clock){const [hour,minute]=clock.split(':').map(Number);setPickerDate(date);setPickerHour(hour);setPickerMinute(minute);applyTimePick(date,hour,minute);}
                  return;
                }
                if(!applyDebounceRef.current)return;
                clearTimeout(applyDebounceRef.current);applyDebounceRef.current=null;
                const [date,clock]=e.currentTarget.value.split('T');
                if(date&&clock){const [hour,minute]=clock.split(':').map(Number);applyTimePick(date,hour,minute);}
              }}
              onClick={e => {
                pickerOpenedRef.current = true;
                // Desktop browsers need showPicker() to open the calendar.
                // On touch devices (iOS/Android) the tap ALREADY opens the native
                // picker — calling showPicker() on top of it double-triggers and
                // dismisses the sheet on first tap ("field collapses" bug).
                // Only call it for fine pointers (mouse/trackpad).
                if (typeof window !== 'undefined'
                    && window.matchMedia?.('(pointer: coarse)').matches) return;
                try {
                  (e.currentTarget as HTMLInputElement).showPicker?.();
                } catch {
                  // Older browsers — native behavior already opens picker
                }
              }}
              style={{
                position: 'absolute', inset: 0, opacity: 0,
                cursor: 'pointer', width: '100%', height: '100%',
                zIndex: 2, fontSize: 16,
              }}
            />
          </div>
          {eatTimeSet && <button type="button" data-bake-step="later" aria-label={isFr ? '30 minutes plus tard' : '30 minutes later'} onClick={() => nudgeBake(30)}><StepSign plus/></button>}
        </div>
        {afterBakeInput&&<div style={{marginTop:16}}>{afterBakeInput}</div>}
        {inputsOnly&&eatTimeSet&&!bakeInPast&&simpleRefreshNote}
        {/* A chosen yeast amount too slow for the time left: say why, and offer the way out. */}
        {/* Round 117 (W3): "Already falling" → "Adjust the plan", the last feed done and the starter not yet in the dough: the
            recipe's own plan still fits, said with the time it holds for. */}
        {!inputsOnly&&eatTimeSet&&isSourdough&&recipeGenerated&&completedMixAt===undefined&&currentCandidateValid&&+pendingStart===+startTime&&eatTime!=null&&+pendingEatTime===+eatTime&&Date.now()<+pendingStart
          &&displayStarterEvents.filter(e=>e.kind==='pre_mix').some(e=>+e.time<=Date.now())&&<p data-plan-still-fits className="bh-key-detail" role="status">
          {isFr?`Votre planning tient toujours\u00a0: levain ${pendingStart.toDateString()===new Date().toDateString()?`à ${fmtCardHM(pendingStart,true)}`:fmtCardDT(pendingStart,true)}.`:`Your plan still fits: starter in ${pendingStart.toDateString()===new Date().toDateString()?`at ${fmtCardHM(pendingStart)}`:fmtCardDT(pendingStart,false)}.`}</p>}
        {!inputsOnly&&eatTimeSet&&!bakeInPast&&yeastTooSlow&&yeastTiming&&!chipsAlone&&<div className="bh-plan-notice" data-yeast-too-slow role="status" style={{margin:'8px 0 12px'}}>
          <p style={{margin:'0 0 10px',fontSize:15,lineHeight:1.5}}>{isFr
            ?`${String(enteredYeastShownPct??yeastPctOverride).replace('.',',')} % de levure demande environ ${formatDuration(Math.round(yeastTiming.center*4)/4,'fr')} : enfournez plus tard ou mettez plus de levure.`
            :`${enteredYeastShownPct??yeastPctOverride}% yeast needs about ${formatDuration(Math.round(yeastTiming.center*4)/4,'en')}: bake later or use more yeast.`}</p>
          {onUseCalculatedYeast&&<button type="button" className="bh-apply-plan" data-use-calculated-yeast style={{minHeight:44,width:'100%'}} onClick={onUseCalculatedYeast}>{isFr?'Revenir à la quantité calculée':'Use the calculated amount'}</button>}
        </div>}
        {!inputsOnly&&eatTimeSet&&starterDescribed&&!coherentTimes&&simpleKnownPeakConflict&&<p className="bh-key-note">{starterPeakGuidance}</p>}
        {!inputsOnly&&eatTimeSet&&starterDescribed&&!coherentTimes&&!currentCandidateValid&&!yeastTooSlow&&<p className="bh-plan-state" role="status">
          {planStateReason}</p>}
        {!inputsOnly&&eatTimeSet&&currentCandidateValid&&!localBlocks.some(block=>block.label.endsWith(' night'))&&
          currentPlanActions(committedSchedule?.availabilityActions??[]).some(isOvernightPreparation)&&
          /* Round 136 (Pierre): "no daytime plan fits" was said without a search, and adding his night found one. */
          <p className="bh-key-detail" data-overnight-preparation>{isFr?'Un geste de préparation est prévu entre 23 h et 7 h. Ajoutez votre nuit pour l’éviter.':'A preparation step falls between 11pm and 7am. Add your sleep to avoid it.'}</p>}
        {/* The suggestions wait for the plan's search too: until it ends nothing is final (data-searching-bakes, read by the harnesses). */}
        {planSearching&&eatTimeSet&&<p role="status" data-searching-plan data-searching-bakes>{isFr?'Recherche d’un créneau…':'Finding a time…'}</p>}
        {searchingTargets&&!planSearching&&eatTimeSet&&!currentCandidateValid&&<p role="status" data-searching-bakes>{isFr?'Recherche du premier créneau compatible…':'Finding the first available baking time…'}</p>}
        {/* Custom's single list of alternatives; Simple uses its decision card. */}
        {!eatTimeSet&&tooLateToday}{!eatTimeSet&&startNowNote}{(!eatTimeSet||(!currentCandidateValid&&mode!=='simple'&&!inputsOnly))&&(shownTargets.length>0||(!eatTimeSet&&(!!todayChip||!!startNowChip)))&&<div className="bh-target-presets"><p>{eatTimeSet?(shownTargets[0]?.assistance?(isFr?'Ce créneau laisse le temps au levain. Certaines interventions nécessitent de l’aide.':'This bake gives the starter time to mature. Some steps need someone available.'):(isFr?'Ces enfournements conviennent à votre planning :':'These baking times fit your plan:')):(isFr?'Enfournements proposés':'Suggested baking times')}</p>{staleChoiceLine}{targetChoices}</div>}
        {eatTimeSet&&!currentCandidateValid&&!recipeGenerated&&suggestedTargets.length===0&&!searchingTargets&&!readinessUnsupported&&(!isSourdough||lastFedAge||knownPeakTime)&&<p role="status">{repairBlocks.length
          ?<>{isFr?'Les durées de préparation et vos indisponibilités ne laissent aucun créneau vérifié.':'Preparation and your unavailable hours leave no verified baking time.'}{' '}<button type="button" className="bh-back-action" data-decision-availability style={{minHeight:44}} onClick={openAvailability}>{isFr?'Modifier ces moments':'Change these times'}</button></>
          :(isFr?'La préparation nécessite plus de temps. Choisissez un autre jour de cuisson.':'Preparation needs more time. Choose a later baking day.')}</p>}
        {isSourdough&&!inputsOnly&&!eatTimeSet&&<p style={{fontSize:14,color:'var(--smoke)'}}>{isFr?'Choisissez votre horaire : sa faisabilité dépendra de votre levain.':'Choose your time: feasibility depends on your starter.'}</p>}
      </div>

      {!inputsOnly && eatTimeSet && schedule?.coldTimingConflict && <p role="alert" style={{ fontSize: 14, lineHeight: 1.5, color: 'var(--terra)' }}>{coldTimingMessage(schedule.coldTimingConflict,isFr)}</p>}
      {/* Phase 2 content — only once bake time is set */}
      {/* Past bake time — calm guidance, no plan (never a crash) */}
      {bakeInPast && (
        <div style={{
          background: 'var(--warm)', border: '1px solid var(--border)',
          borderRadius: '16px', padding: '16px 20px', marginTop: '16px',
          fontFamily: 'var(--font-ui)',
        }}>
          <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--char)', fontFamily: 'var(--font-ui)', marginBottom: '4px' }}>
            {isFr ? 'Cet horaire est déjà passé' : "That bake time has already passed"}
          </div>
          <div style={{ fontSize: '13px', color: 'var(--smoke)', lineHeight: 1.55 }}>
            {isFr
              ? 'Choisissez une date et une heure à venir — Baker Hub planifie à rebours depuis la cuisson.'
              : 'Pick a date and time in the future — Baker Hub plans backwards from your bake.'}
          </div>
        </div>
      )}

      {!inputsOnly && eatTimeSet && !bakeInPast && (<div>

      {/* Sourdough starter section (Custom levain asks it on its own step) */}
      {schedulerSection!=='plan' && starterCard}

      </div>)}

      {eatTimeSet && (<div>

      {/* Blocker section — always visible */}
      {/* Round 31 (design A2): busy times for everyone. One question in words, real checkboxes, the sleep hours
          ticked and editable, weekday daytimes never pre-applied (asked once, from tomorrow on, never for a bake in the
          next 12 h), and on later bakes the section folds to one line. The stored labels (' night', 'Work · ') are
          what the engine reads; only the words change. */}
      <section ref={availabilityControlsRef as unknown as React.Ref<HTMLElement>} data-busy-section role="group" tabIndex={-1} aria-labelledby="bh-busy-question" style={{marginBottom:16}}>
      {/* Round 42 (3): one row of toggle chips under the question: Asleep (ticked by default), Weekday daytimes (asked
          once and saved: an unanswered chip is off, one tap answers yes), "+ Add". A selected chip has ✓ and a separate
          pencil that opens its hours inline. Stored labels (' night', 'Work · ') unchanged: display only. */}
      <p id="bh-busy-question" data-busy-question style={{margin:'0 0 8px',fontWeight:600,fontSize:16,color:'var(--char)'}}>{isFr?'Quand ne pouvez-vous pas vous occuper de la pâte ?':'When can\u2019t you touch the dough?'}</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 12 }}>
        <div data-busy-chips style={{display:'flex',flexWrap:'wrap',gap:8}}>
          {(()=>{
            const chip=(kind:'sleep'|'weekday',on:boolean,label:string,onTap:()=>void,editOpen:boolean,onEdit:()=>void,extra?:Record<string,string|number>)=>
              <span key={kind} data-busy-row={kind} {...extra} style={{display:'inline-flex',alignItems:'stretch',minWidth:0,borderRadius:22,border:on?'1.5px solid var(--terra)':'1px solid var(--border)',background:on?'var(--cream)':'transparent',maxWidth:'100%'}}>
                <button type="button" data-busy-chip={kind} aria-pressed={on} onClick={onTap} style={{minHeight:44,minWidth:0,padding:on?'6px 4px 6px 14px':'6px 14px',border:0,background:'transparent',font:'inherit',fontSize:15,fontWeight:on?600:500,color:'var(--char)',whiteSpace:'normal',overflowWrap:'anywhere',textAlign:'left',cursor:'pointer'}}>
                  {label}
                </button>
                {on&&<button type="button" data-busy-edit={kind} aria-expanded={editOpen} aria-label={isFr?`Modifier les heures de ${kind==='sleep'?ASLEEP.fr:'Journées en semaine'}`:`Edit hours for ${kind==='sleep'?'Asleep':'Weekday daytimes'}`} onClick={onEdit}
                  // Round 71 (owner): a larger pencil, its target at least 48 × 44 px.
                  style={{minHeight:44,minWidth:48,padding:'0 12px 0 6px',border:0,background:'transparent',font:'inherit',fontSize:22,color:'var(--terra)',cursor:'pointer'}}><OpensHere/></button>}
              </span>;
            const sleepOn=nights.length ? isAnyNightActive() : !!presetHours('sleep').enabled;
            const workAnswered=weekdayAnswered||!!loadProfile()?.weekdayAsked;
            return <>
              {chip('sleep',sleepOn,`${isFr?ASLEEP.fr:ASLEEP.en} ${hoursRange(presetHours('sleep').from,presetHours('sleep').to,isFr)}`,
                nights.length ? toggleAllNights : () => { rememberPreset('sleep', !presetHours('sleep').enabled); setPresetTick(n => n + 1); },
                sleepHoursOpen,()=>{setSleepHoursOpen(v=>!v);setWorkHoursOpen(false);},{'data-busy-nights':nights.length})}
              {(isWorkActive||workdays.length>0)&&chip('weekday',isWorkActive,`${isFr?'Journées en semaine':WEEKDAY_DAYTIMES.en} ${hoursRange(presetHours('work').from,presetHours('work').to,isFr)}`,
                ()=>{if(!workAnswered&&!isWorkActive){answerWeekday(true);return;}setWorkHoursOpen(false);toggleWork();setWorkHoursOpen(false);},
                workHoursOpen,()=>{setWorkHoursOpen(v=>!v);setSleepHoursOpen(false);})}
              <button type="button" data-busy-add aria-expanded={showCustom} aria-label={isFr?'Ajouter un moment':'Add a busy time'} onClick={() => setShowCustom(v => !v)}
                style={{minHeight:44,padding:'0 14px',borderRadius:22,border:'1px solid var(--border)',background:showCustom?'var(--cream)':'transparent',font:'inherit',fontSize:15,fontWeight:500,color:'var(--char)',whiteSpace:'nowrap',cursor:'pointer'}}>
                {isFr?'+ Ajouter':'+ Add'}
              </button>
            </>;
          })()}
        </div>
        {sleepHoursOpen && <div data-sleep-hours style={{display:'flex',alignItems:'center',gap:8,fontSize:14,color:'var(--ash)'}}>
          <input type="time" aria-label={isFr?'Je me couche à':'Asleep from'} value={presetHours('sleep').from} onChange={e=>setSleepHours(e.target.value,presetHours('sleep').to)} style={{minHeight:44,padding:'0 8px',border:'1px solid var(--border)',borderRadius:8,background:'#fff',font:'inherit'}}/>
          <span aria-hidden="true">–</span>
          <input type="time" aria-label={isFr?'Je me lève à':'Awake at'} value={presetHours('sleep').to} onChange={e=>setSleepHours(presetHours('sleep').from,e.target.value)} style={{minHeight:44,padding:'0 8px',border:'1px solid var(--border)',borderRadius:8,background:'#fff',font:'inherit'}}/>
        </div>}
        {workHoursOpen && isWorkActive && <div data-work-hours style={{display:'flex',alignItems:'center',gap:8,fontSize:14,color:'var(--ash)'}}>
          <input type="time" aria-label={isFr?'En semaine, pris à partir de':'Weekdays, tied up from'} value={presetHours('work').from} onChange={e=>setWorkHours(e.target.value,presetHours('work').to)} style={{minHeight:44,padding:'0 8px',border:'1px solid var(--border)',borderRadius:8,background:'#fff',font:'inherit'}}/>
          <span aria-hidden="true">–</span>
          <input type="time" aria-label={isFr?'En semaine, libre à partir de':'Weekdays, free from'} value={presetHours('work').to} onChange={e=>setWorkHours(presetHours('work').from,e.target.value)} style={{minHeight:44,padding:'0 8px',border:'1px solid var(--border)',borderRadius:8,background:'#fff',font:'inherit'}}/>
        </div>}
      </div>

      {/* Custom block form */}
      {showCustom && (
        <div style={{
          border: '1.5px solid var(--border)', borderRadius: '16px',
          padding: '16px 16px', background: 'var(--warm)',
          marginBottom: '12px',
        }}>
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--char)', marginBottom: '12px' }}>
            {t('blockers.customTitle')}
          </div>
          <p data-busy-add-note style={{ margin: '-6px 0 12px', fontSize: 13, lineHeight: 1.45, color: 'var(--smoke)' }}>{isFr?'Aucune étape à faire pendant ces moments. Les moments qui se répètent sont gardés pour la prochaine fois.':'We keep every hands-on step out of these times. Repeating times are saved for next time.'}</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <input
              type="text"
              placeholder={t('blockers.customLabelPlaceholder')}
              aria-label={isFr ? 'Nom de cette indisponibilité' : 'Name of this busy time'}
              value={customLabel}
              onChange={e => setCustomLabel(e.target.value)}
              style={{
                padding: '8px 12px',
                border: '1.5px solid var(--border)', borderRadius: '8px',
                background: 'var(--card)', color: 'var(--char)',
                fontSize: '13px', fontFamily: 'var(--font-ui)', outline: 'none',
              }}
            />
            <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, fontSize: '13px', color: 'var(--ash)' }}>
              {isFr ? 'Se répète' : 'Repeats'}
              <select data-busy-repeat value={customRepeat} onChange={e => { const r = e.target.value as CustomBusyTime['repeat']; setCustomRepeat(r); setCustomDays(r === 'daily' ? [0, 1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5]); setCustomFrom(''); setCustomTo(''); }}
                style={{ minHeight: 44, padding: '8px 10px', fontSize: 15, border: '1.5px solid var(--border)', borderRadius: 8, background: 'var(--card)', color: 'var(--char)' }}>
                <option value="once">{isFr ? 'Cette fois seulement' : 'Just this bake'}</option>
                <option value="daily">{isFr ? 'Tous les jours' : 'Every day'}</option>
                <option value="weekdays">{isFr ? 'En semaine' : 'Weekdays'}</option>
              </select>
            </label>
            {customRepeat !== 'once' && <div data-busy-days role="group" aria-label={isFr ? 'Jours' : 'Days'} style={{ display: 'flex', gap: 4, flexWrap: 'nowrap' }}>
              {[1, 2, 3, 4, 5, 6, 0].map(d => { const on = customDays.includes(d);
                const name = new Date(2026, 10, 29 + d).toLocaleDateString(isFr ? 'fr-FR' : enDateTag(), { weekday: 'long' });
                const short = isFr ? ['D', 'L', 'M', 'M', 'J', 'V', 'S'][d] : ['S', 'M', 'T', 'W', 'T', 'F', 'S'][d];
                return <button key={d} type="button" aria-pressed={on} aria-label={name} data-busy-day={d} onClick={() => setCustomDays(on ? customDays.filter(x => x !== d) : [...customDays, d].sort())}
                  style={{ flex: '1 1 0', minWidth: 0, minHeight: 44, padding: 0, borderRadius: 20, border: on ? '1.5px solid var(--terra)' : '1px solid var(--border)', background: on ? 'var(--cream)' : 'var(--warm)', color: 'var(--char)', fontSize: 14, fontWeight: on ? 600 : 400, cursor: 'pointer' }}>{short}</button>; })}
            </div>}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))', gap: '8px' }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '13px', color: 'var(--ash)', fontFamily: 'var(--font-ui)', marginBottom: '4px' }}>
                  {t('blockers.from')}
                </div>
                <input
                  type={customRepeat === 'once' ? 'datetime-local' : 'time'}
                  aria-label={isFr ? 'Occupé à partir de' : 'Busy from'}
                  step={900}
                  value={customFrom}
                  onChange={e => setCustomFrom(e.target.value)}
                  style={{
                    width: '100%', minWidth: 0, maxWidth: '100%', boxSizing: 'border-box',
                    padding: '8px 8px',
                    border: '1.5px solid var(--border)', borderRadius: '8px',
                    background: 'var(--card)', color: 'var(--char)',
                    fontSize: '12px', fontFamily: 'var(--font-ui)', outline: 'none',
                  }}
                />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '13px', color: 'var(--ash)', fontFamily: 'var(--font-ui)', marginBottom: '4px' }}>
                  {t('blockers.to')}
                </div>
                <input
                  type={customRepeat === 'once' ? 'datetime-local' : 'time'}
                  aria-label={isFr ? 'Occupé jusqu’à' : 'Busy until'}
                  step={900}
                  value={customTo}
                  onChange={e => setCustomTo(e.target.value)}
                  style={{
                    width: '100%', minWidth: 0, maxWidth: '100%', boxSizing: 'border-box',
                    padding: '8px 8px',
                    border: '1.5px solid var(--border)', borderRadius: '8px',
                    background: 'var(--card)', color: 'var(--char)',
                    fontSize: '12px', fontFamily: 'var(--font-ui)', outline: 'none',
                  }}
                />
              </div>
            </div>
            <button
              onClick={addCustomBlock}
              disabled={!customReady}
              style={{
                alignSelf: 'flex-start', padding: '8px 16px', minHeight: '44px',
                border: 'none', borderRadius: '12px',
                background: customReady ? 'var(--terra)' : 'var(--border)',
                color: customReady ? '#fff' : 'var(--smoke)',
                fontSize: '13px', fontWeight: 500,
                cursor: customReady ? 'pointer' : 'default',
                transition: 'all .15s',
              }}
            >
              {t('blockers.addBlock')}
            </button>
          </div>
        </div>
      )}

      {/* Round 70 (6): other bakes that this plan does not clash with: one quiet line, their dated times one tap away. */}
      {(() => {
        const quiet = localBlocks.filter((block, index, all) => isOtherBakeBlock(block) && !clashLabels.has(block.label) && all.findIndex(b => b.label === block.label) === index
          && all.some(b => b.label === block.label && +b.to > +blockerWindowStart && +b.from < +pendingEatTime));
        if (!quiet.length) return null;
        // Round 93 (owner's design): "1 other bake scheduled ⌄", brown, the whole row the tap target; the chevron turns up open.
        const many = quiet.length > 1;
        return <div data-other-bakes-collapsed style={{ margin: '0 0 8px', fontSize: 14, color: 'var(--ash)' }}>
          <button type="button" data-other-bakes-toggle className="bh-other-bakes-toggle" aria-expanded={otherBakesOpen} aria-controls={otherBakesListId} onClick={() => setOtherBakesOpen(open => !open)}>
            <span>{isFr ? `${quiet.length} autre${many ? 's' : ''} fournée${many ? 's' : ''} prévue${many ? 's' : ''}` : `${quiet.length} other bake${many ? 's' : ''} scheduled`}</span>
            <svg aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 16 16"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </button>
          <div id={otherBakesListId} hidden={!otherBakesOpen}>
          {quiet.map((block, i) => { const spans = localBlocks.filter(b => b.label === block.label).sort((a, b) => +a.from - +b.from); const name = block.label.replace(/ · (?:other bake|autre fournée)$/, '');
            return <p key={i} data-other-bake-busy style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '4px 0', lineHeight: 1.4 }}><span style={{ flex: 1, minWidth: 0 }}><span style={{ fontWeight: 600, color: 'var(--char)' }}>{name}</span>{' · '}{otherBakeSpansText(spans, isFr)}</span>
              <button type="button" onClick={() => applyAndUpdate(_effectiveBlocks.filter(b => b.label !== block.label))} aria-label={(isFr ? 'Retirer ' : 'Remove ') + name} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--smoke)', fontSize: 13, minWidth: 44, minHeight: 44, flexShrink: 0 }}>✕</button></p>; })}
          </div>
        </div>;
      })()}
      {/* Active block chips — custom blocks only */}
      {localBlocks.some(b => !b.label.endsWith(' night') && !b.label.startsWith('Work · ') && !(isOtherBakeBlock(b) && !clashLabels.has(b.label))) && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '8px' }}>
          {localBlocks.filter((block, index, all) => {
            const isNightBlock = block.label.endsWith(' night');
            const isWorkBlock = block.label.startsWith('Work · ');
            // A repeating busy time is one chip, its first day (round 27, H7); another bake is one dated chip (round 28, B1).
            // Round 42 (3): another bake's chip only when one of its times overlaps this bake's window.
            // Round 70 (6): another bake's dated line only when this plan clashes with it; the others are one collapsed line below.
            if (isOtherBakeBlock(block)) return all.findIndex(b => b.label === block.label) === index && clashLabels.has(block.label) && all.some(b => b.label === block.label && +b.to > +blockerWindowStart && +b.from < +pendingEatTime);
            if (repeatingCustom.some(c => c.label === block.label)) return all.findIndex(b => b.label === block.label) === index;
            return !isNightBlock && !isWorkBlock;
          }).map((block, i) => {
            const durationH = (block.to.getTime() - block.from.getTime()) / 3600000;
            const repeat = repeatingCustom.find(c => c.label === block.label);
            if (isOtherBakeBlock(block)) {
              // Another live bake: one line, its name and its dated times ("Pizza night (other bake) · Sat 9:00–9:10am").
              const spans = localBlocks.filter(b => b.label === block.label).sort((a, b) => +a.from - +b.from);
              const name = block.label.replace(/ · (?:other bake|autre fournée)$/, '');
              return (
                <div key={i} data-other-bake-busy style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 12px', background: 'var(--cream)', border: '1.5px solid var(--border)', borderRadius: '16px' }}>
                  <div style={{ flex: 1, minWidth: 0, fontSize: '13px', color: 'var(--char)', lineHeight: 1.4 }}>
                    <span style={{ fontWeight: 600 }}>{isFr ? `${name} (autre fournée)` : `${name} (other bake)`}</span>
                    {' · '}{otherBakeSpansText(spans, isFr)}
                  </div>
                  <button onClick={() => applyAndUpdate(_effectiveBlocks.filter(b => b.label !== block.label))} aria-label={(isFr ? 'Retirer ' : 'Remove ') + name}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--smoke)', fontSize: '13px', minWidth: 44, minHeight: 44, flexShrink: 0 }}>✕</button>
                </div>
              );
            }
            return (
              <div
                key={i}
                style={{
                  display: 'flex', alignItems: 'center', gap: '8px',
                  padding: '8px 12px',
                  background: 'var(--cream)', border: '1.5px solid var(--terra)',
                  borderRadius: '16px',
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--terra)' }}>
                    {block.label || (isFr ? 'Moment réservé' : 'Time set aside')}
                  </span>
                  <span style={{ opacity: .7, marginLeft: '.3rem' }}><Tick/></span>
                  <span style={{
                    marginLeft: '.5rem', fontSize: '12px',
                    color: 'var(--terra)', opacity: .75, fontFamily: 'var(--font-ui)',
                  }}>
                    {repeat ? `${repeat.days?.length ? daysWords(repeat.days, isFr) : repeat.repeat === 'daily' ? (isFr ? 'tous les jours' : 'every day') : (isFr ? 'en semaine' : 'weekdays')} · ${fmtCardHM(block.from, isFr)} → ${fmtCardHM(block.to, isFr)}` : otherBakeSpansText([block], isFr)}
                  </span>
                  <span style={{
                    marginLeft: '.35rem', fontSize: '11px',
                    color: 'var(--terra)', opacity: .5, fontFamily: 'var(--font-ui)',
                  }}>
                    ({hoursLabel(durationH,isFr?'fr':'en')})
                  </span>
                </div>
                <button
                  onClick={() => removeBlock(block)}
                  title={isFr?"Supprimer":"Remove"}
                  aria-label={(isFr?"Supprimer ":"Remove ")+(block.label || (isFr ? "le moment réservé" : "the time set aside"))}
                  style={{
                    background: 'none', border: 'none', cursor: 'pointer',
                    color: 'var(--smoke)', fontSize: '13px',
                    padding: '.15rem 4px', minWidth:44, minHeight:44, borderRadius: '4px',
                    lineHeight: 1, flexShrink: 0, transition: 'color .15s',
                  }}
                >
                  ✕
                </button>
              </div>
            );
          })}
        </div>
      )}
      </section>
      {/* The full editor shows a clash where it arises. The bake-time question asks it once,
          in a sheet, when the baker creates the recipe (or returns from an edit). */}
      {inputsOnly
        // Round 123: never over a plan still being worked out (a slow phone: Keep took a half-made plan, and no recipe came).
        ? (decisionSheet&&simpleDecision&&planSettled&&!planSearching
          ? <div className="bh-decision-sheet" data-decision-sheet style={{position:'fixed',inset:0,zIndex:1000,background:'rgba(43,36,32,0.42)',display:'flex',alignItems:'flex-end',justifyContent:'center'}}
              onClick={event=>{if(event.target===event.currentTarget)onDecisionSheetClose?.();}}>
              <div role="dialog" aria-modal="true" aria-labelledby="bh-decision-sheet-title"
                onClickCapture={event=>{if((event.target as HTMLElement).closest('[data-decision-availability]'))onDecisionSheetClose?.();}}
                style={{width:'100%',maxWidth:560,maxHeight:'85vh',overflowY:'auto',background:'var(--cream)',borderRadius:'18px 18px 0 0',padding:'18px 16px calc(18px + env(safe-area-inset-bottom, 0px))',boxShadow:'0 -4px 24px rgba(43,36,32,0.18)'}}>
                <h2 id="bh-decision-sheet-title" style={{margin:'0 0 4px',fontSize:19,fontWeight:700,color:'var(--char)'}}>{isFr?'Avant votre recette':'Before your recipe'}</h2>
                {simpleDecision}
                {/* Round 42 (2): one way back. "Back to the bake time" goes to the bake time and opens its picker on the
                    baker's own date (round 33's "Choose another time", round 37: the suggestion is not applied). */}
                <button type="button" className="bh-back-action" data-decision-sheet-close style={{minHeight:44,display:'block'}} onClick={()=>{
                  (onDecisionSheetBack??onDecisionSheetClose)?.();
                  const input=dateInputRef.current;
                  if(input?.isConnected){try{input.focus({preventScroll:false});input.showPicker?.();}catch{/* the field stays focused; a tap opens it */}}
                }}>{isFr?'Retour à l’heure de cuisson':'Back to the bake time'}</button>
              </div>
            </div>
          : null)
        : planSearching?null:simpleDecision}
      {simpleCoveredNote}{simpleMovedNote}
      {bakingFromFridge&&committedSchedule?.coldRetard2End&&<p className="bh-key-detail" role="status" data-simple-from-fridge-note>{isFr
        ?`Cuisson à la sortie du frigo : sortez les pâtons à ${fmtCardHM(committedSchedule.coldRetard2End,isFr)}, pendant que le four chauffe.`
        :`Baking straight from the fridge: take the loaves out at ${fmtCardHM(committedSchedule.coldRetard2End,isFr)} while the oven heats.`}{' '}
        <button type="button" className="bh-back-action" data-simple-from-fridge-undo style={{minHeight:44,minWidth:44}} onClick={()=>setBakeFromFridge(false)}>{isFr?'Annuler':'Undo'}</button></p>}

      {!inputsOnly && <>
      {(windowTooShort && !startComputed || !!solverResult?.windowTooShort) && eatTimeSet && (
        <div style={{
          background: 'var(--cream)',
          borderRadius: '16px',
          border: '1.5px solid var(--border)',
          padding: '16px 20px',
          marginBottom: '16px',
          fontFamily: 'var(--font-ui)',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
        }}>
          <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--char)', fontFamily: 'var(--font-ui)' }}>
            {isFr ? 'Pas assez de temps pour ce créneau' : 'Not enough time for this bake'}
          </div>
          <div style={{ fontSize: '13px', color: 'var(--smoke)', lineHeight: 1.55 }}>
            {keptStarterPlan && blocks.length > 0 ? (isFr ? 'Votre levain est rafraîchi\u00a0; ce sont les moments occupés qui bloquent.' : 'Your starter is fed; it is the busy times that leave no room.') : solverResult?.windowTooShort ? (isFr?'Le levain doit reprendre son activité avant le pétrissage et la pâte doit ensuite lever.':'Your starter needs time to recover before mixing, followed by the dough rise.') : isFr
              ? `Il faut au moins ${Math.ceil(minTotalRTRef.current)}h entre maintenant et la cuisson.`
              : `You need at least ${Math.ceil(minTotalRTRef.current)}h between now and your bake.`}
          </div>

        </div>
      )}

      {simpleKnownPeakConflict && !startComputed && eatTimeSet && <p role="alert" style={{fontSize:15,color:'var(--terra)',lineHeight:1.5}}>{isFr
        ? 'Votre levain prêt à l’heure indiquée ne peut pas attendre jusqu’à ce mélange sans nouveau rafraîchi. Prochaine étape : choisissez « Autre horaire / détails du levain » pour planifier un rafraîchi, ou rapprochez la cuisson. La recette reste bloquée tant que ce créneau n’est pas compatible.'
        : 'Your starter cannot wait from the stated peak until this mix without another feed. Next: choose “Other timing / starter details” to plan a feed, or move baking earlier. The recipe stays blocked until this timing is compatible.'}</p>}
      {guardNote && !startComputed && !windowTooShort && eatTimeSet && (
        <div style={{
          fontSize: '13px',
          color: 'var(--smoke)',
          lineHeight: 1.55,
          padding: '8px 0',
          fontFamily: 'var(--font-ui)',
        }}>
          {guardNote}
        </div>
      )}

      {startComputed && !solverResult?.windowTooShort && (<>

      {/* Divider */}
      <div style={{ borderTop: '1px solid var(--border)', margin: '1.1rem 0 1rem' }} />



      {!(replanNoPlan&&simpleDecision)&&restartCard}
      {!onAcceptReplan && restoredPrepOverdue && <p role="status" style={{fontSize:14,color:'var(--terra)',lineHeight:1.5}}>{isFr
        ? 'L’heure prévue de préparation du préferment est passée. Si vous ne l’avez pas préparé, choisissez un nouveau planning.'
        : 'The planned preferment preparation time has passed. If you have not prepared it, choose a new schedule.'}</p>}



      {/* Fermentation chart stays separate from the action list. */}
      {isSourdough && planningMode === 'last_fed' && lastFedAge === null && (
        <div style={{
          padding: '24px 20px',
          textAlign: 'center',
          color: 'var(--smoke)',
          fontFamily: 'var(--font-ui)',
          fontSize: '13px',
          lineHeight: 1.6,
        }}>
          {isFr
            ? 'Indiquez quand votre levain a été rafraîchi pour voir votre plan.'
            : 'Tell us when your starter was last fed to see your plan.'}
        </div>
      )}
      {eatTimeSet && (
        <div style={{ marginTop: '8px', marginBottom: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>

          {/* Read-only note — past sessions */}
          {startTimeInPast && (
            <div style={{
              fontSize: '12px', color: 'var(--smoke)',
              fontFamily: 'var(--font-ui)',
              textAlign: 'center', padding: '8px 0',
            }}>
              {locale === 'fr'
                ? 'Préparation confirmée — les ingrédients utilisés sont conservés.'
                : 'Preparation confirmed — ingredients already used are kept.'}
            </div>
          )}

        </div>
      )}

      {/* ── Message cards: State 0 (bake in blocker), State 1 (fallback), State 2 (blocker note), State 3 (bulk conflict) ── */}

      {/* State 0 — bake time falls in a blocker */}
      {bakeTimeInBlocker && !startComputed && eatTimeSet && (
        <div style={{
          background: 'var(--cream)',
          borderLeft: '4px solid var(--gold)',
          borderRadius: '16px',
          padding: '12px 16px',
          marginBottom: '12px',
          fontFamily: 'var(--font-ui)',
          fontSize: '13px',
          color: 'var(--ash)',
        }}>
          {locale === 'fr'
            ? "Votre heure de cuisson tombe dans une plage occupée — visiblement, le four passe avant tout."
            : "Your bake time falls in one of your busy windows — looks like the oven wins."}
        </div>
      )}
      {showFallbackPopup && fallbackOptions && (
        <div style={{
          background: 'var(--cream)', borderLeft: '4px solid var(--terra)',
          borderRadius: '16px', padding: '12px 16px',
          marginBottom: '12px', fontFamily: 'var(--font-ui)',
        }}>
          <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--char)', marginBottom: '8px' }}>
            No free mixing window found
          </div>
          <div style={{ fontSize: '13px', color: 'var(--smoke)', marginBottom: '12px', lineHeight: 1.5 }}>
            Your blocked times don&apos;t leave a clear mixing window. Here are your options:
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'flex-start' }}>
            {fallbackOptions.outsideZone && (
              <button
                onClick={() => {
                  const { mixHBF } = fallbackOptions!.outsideZone!;
                  const newStart = new Date(pendingEatTime.getTime() - mixHBF * 3600000);
                  setPendingStart(newStart);
                  setRecommendedHBF(mixHBF);
                  onChange(newStart, pendingEatTime, blocks);
                  setShowFallbackPopup(false);
                }}
                style={{
                  background: 'var(--terra)', color: 'white', border: 'none',
                  borderRadius: '12px', padding: '8px 16px', fontSize: '12px',
                  fontWeight: 600, cursor: 'pointer', textAlign: 'left',
                  marginBottom: '8px',
                }}
              >
                <div>{tRoot('schedulePicker.fallbackBtn1')}</div>
                <div style={{ fontSize: '12px', marginTop: '2px', opacity: 0.8 }}>{tRoot('schedulePicker.fallbackBtn1Sub')}</div>
              </button>
            )}
            {fallbackOptions.inBlocker && (
              <button
                onClick={() => {
                  const bakeMs = pendingEatTime.getTime();
                  const scFrom = renderSweetFrom;
                  const scTo   = renderSweetTo;
                  const sc = (scFrom + scTo) / 2;
                  let bestHBF = sc;
                  let bestDist = Infinity;
                  for (const b of blocks) {
                    const edgeStart = (bakeMs - b.from.getTime()) / 3600000;
                    const edgeEnd   = (bakeMs - b.to.getTime())   / 3600000;
                    for (const edge of [edgeStart, edgeEnd]) {
                      const dist = Math.abs(edge - sc);
                      if (dist < bestDist) { bestDist = dist; bestHBF = edge; }
                    }
                  }
                  const newStart = new Date(bakeMs - bestHBF * 3600000);
                  setPendingStart(newStart);
                  setRecommendedHBF(null);
                  onChange(newStart, pendingEatTime, blocks);
                  setShowFallbackPopup(false);
                }}
                style={{
                  background: 'transparent', color: 'var(--smoke)',
                  border: '1px solid var(--border)',
                  borderRadius: '12px', padding: '8px 16px', fontSize: '12px',
                  cursor: 'pointer', textAlign: 'left',
                  marginBottom: '12px',
                }}
              >
                <div>{tRoot('schedulePicker.fallbackBtn2')}</div>
                <div style={{ fontSize: '12px', marginTop: '2px', opacity: 0.8 }}>{tRoot('schedulePicker.fallbackBtn2Sub')}</div>
              </button>
            )}
            <button
              onClick={() => {
                setShowFallbackPopup(false);
                hasManuallyDragged.current = true;
                setHasDragged(true);
              }}
              style={{
                background: 'transparent', color: 'var(--smoke)',
                border: 'none', fontSize: '12px', cursor: 'pointer', padding: '8px 0',
              }}
            >
              I&apos;ll set it myself
            </button>
          </div>
        </div>
      )}

      {/* Availability conflicts and verified repairs are presented once, in
          the shared summary above the tabs. No unchecked phase-only shifts. */}

      {/* Both modes use the full action list, including starter and preferment actions. */}
      <div>
      {/* Round 92 (1): while the restart card offers a plan it is the one answer: the editor (its rows, heading, "past" and
          "too long" sentences, all judged on the plan the card replaces) comes back after "Use this plan" or "Back". */}
      {startComputed && coherentTimes && !chipsAlone && !replanNoPlan && !(restartCard && restartOptions.length > 0) && (() => {
        const isLevainType = prefermentType === 'levain' || isSourdough;
        const cardPrefColor = isLevainType ? '#4A7FA5' : '#C4A030';
        // The pref/mix ZONE-TIER computation (green/gold/red bands and their
        // status strings) lived here and fed the pills on the old boxed cards.
        // The list has no pills: green pills confirming the engine's own work
        // were the largest source of noise. The window bounds below are still
        // needed — they drive the chart's window lane and the "room to move"
        // note on a selected row.
        const cardPrefTime = hasPrefActive
          ? new Date(pendingEatTime.getTime() - (mixOffsetH + prefOffsetH) * 3600000)
          : null;
        const doughZoneFrom = isSourdough && solverResult?.sourdoughSweetFrom !== null && solverResult?.sourdoughSweetFrom !== undefined
          ? solverResult.sourdoughSweetFrom : renderSweetFrom;
        const doughZoneTo   = isSourdough && solverResult?.sourdoughSweetTo !== null && solverResult?.sourdoughSweetTo !== undefined
          ? solverResult.sourdoughSweetTo : renderSweetTo;
        const bakeMs = pendingEatTime.getTime();
        // ── Build the plan list ──────────────────────────────
        // One row per event in chronological order, including Bake and Out of
        // fridge — both were previously missing or buried in the cards.
        const _blocks = isSourdough ? localBlocks : blocks;
        const inAnyBlocker = (d: Date, quick = false) => isTimeBlocked(d, _blocks, quick);
        const rows: PlanRow[] = [];

        // Estimated history renders day-only — the minute is fiction.
        const dayOnly = (d: Date) =>
          `≈ ${d.toLocaleDateString(isFr ? 'fr-FR' : 'en-US', { weekday: 'short' })}`;

        const busyNote = (id: string, at: Date): React.ReactNode | undefined => {
          if (!inAnyBlocker(at, isQuickAction(id)) && !readinessConflicts.some(conflict => conflict.action.id === id)) return undefined;
          return isFr ? 'Cette étape chevauche une indisponibilité. Vérifiez le planning ci-dessus.'
            : 'This step overlaps an unavailable period. Review the plan above.';
        };

        const appliedNote = (id: string): React.ReactNode | undefined => {
          if (appliedSuggestion?.id !== id) return undefined;
          return (
            <span style={{ color: '#4A7A3A' }}>
              {tRoot('schedulePicker.movedClear')}
              <button
                onClick={() => undoSuggestedTime()}
                style={{
                  marginLeft: '7px', fontSize: '11px', color: 'var(--smoke)',
                  textDecoration: 'underline', background: 'none', border: 'none',
                  cursor: 'pointer', padding: 0, fontFamily: 'var(--font-ui)',
                }}
              >{tRoot('schedulePicker.undo')}</button>
            </span>
          );
        };

        // Window guidance lives in the shared readiness panel, with full dates.
        // Row notes retain applied suggestions and availability conflicts only.
        const noteFor = (id: string, at: Date): React.ReactNode | undefined =>
          appliedNote(id) ?? busyNote(id, at);

        // 1 — sourdough starter events (history + feeds + fridge consequences)
        if (isSourdough && displayStarterEvents.length) {
          for (const ev of displayStarterEvents) {
            if (ev.kind === 'last_fed' && (lastFedAssumed || ev.assumed)) continue;
            const isHist = ev.isPast && !ev.isActive;
            // Fridge steps on the quarter-hour grid (round 8, S8; display only, the event time is unchanged).
            const timeText = ev.kind === 'fridge_out'
              ? fmtCardDT(starterStepShownTime(ev), isFr)
              : ev.cardTimeFormat === 'relative'
                ? (() => {
                    const fifteen = 15 * 60 * 1000;
                    const rounded = new Date(Math.ceil(ev.time.getTime() / fifteen) * fifteen);
                    return `${tRoot('schedulePicker.nowPrefix')} · ${fmtCardHM(rounded, isFr)}`;
                  })()
                : ev.timeIsEstimate && ev.isPast
                  ? dayOnly(ev.time)
                  : `${ev.timeIsEstimate ? '≈ ' : ''}${fmtCardDT(starterStepShownTime(ev), isFr)}`;
            const isCold = ev.kind === 'fridge_out' || ev.kind === 'fridge_in';
            rows.push({
              id: `ev:${displayStarterEvents.indexOf(ev)}`,
              at: ev.time.getTime(),
              name: ev.label,
              timeText,
              marker: isCold ? 'cold' : isHist ? 'history' : 'step',
              color: isCold ? '#5B87AD' : '#4A7FA5',
              editable: !isCold && !isHist && ev.isDraggable,
              isHistory: isHist,
              note: isCold || isHist ? undefined
                : noteFor(`ev:${displayStarterEvents.indexOf(ev)}`, ev.time),
            });
          }
        }

        // 2 — preferment (poolish / biga)
        if (!isSourdough && cardPrefTime) {
          rows.push({
            id: 'pref',
            at: cardPrefTime.getTime(),
            name: prefLabel,
            timeText: fmtCardDT(cardPrefTime, isFr),
            marker: 'step',
            color: cardPrefColor,
            editable: true,
            note: noteFor('pref', cardPrefTime),
          });
        }

        if(!isSourdough&&cardPrefTime&&prefGoesInFridge&&prefRTWarmupH>0&&prefRemoveFromFridgeTime){
          rows.push({id:'pref-out',at:+prefRemoveFromFridgeTime,name:isFr?'Sortir le préferment du réfrigérateur':'Take preferment out of the fridge',timeText:fmtCardDT(prefRemoveFromFridgeTime,isFr),marker:'cold',color:'#5B87AD',editable:false,waitLabel:isFr?'Retour à température':'Warming up'});
        }

        if(cardPrefTime&&prefCooldownHours>0){
          const at=new Date(+pendingStart-prefCooldownHours*3600000);
          rows.push({id:'pref-in',at:+at,name:isFr?'Réfrigérer le poolish':'Chill the poolish',timeText:fmtCardDT(at,isFr),marker:'cold',color:'#5B87AD',editable:false});
        }

        // 3 — Start Dough
        rows.push({
          id: 'mix',
          at: pendingStart.getTime(),
          name: tRoot('schedulePicker.startDough'),
          timeText: fmtCardDT(pendingStart, isFr),
          marker: 'step',
          color: '#3D5A30',
          editable: !startTimeInPast,
          waitLabel:isFr?'Repos de la pâte':'Dough rest',
          endAt: schedule?.availabilityActions?.find(a=>a.id==='mix')?.end?.getTime(),
          note: <>{noteFor('mix', pendingStart)}{readinessPanel}</>,
        });

        // Derived hands-on actions stay visible, using the protocol's canonical times.
        for(const action of schedule?.availabilityActions ?? []) {
          if(action.id === 'mix' || action.id === 'bake' || +action.at < +pendingStart || +action.at > +pendingEatTime) continue;
          rows.push({id:`dough:${action.id}`,at:+action.at,endAt:action.id==='preheat'?+action.at+(preheatMin+preheatExtraMin+(schedule?.hotPreheatExtraMin??0))*60000:action.end ? +action.end : undefined,
            name:(foldActionLabel(action.id,locale,mixingBatches) ?? (conflictNames[action.id] ?? ['Étape','Step'])[isFr?0:1]),timeText:fmtCardDT(action.at,isFr),
            waitLabel:action.id==='cold-in'||action.id==='cold-in-2'?(isFr?'Fermentation au réfrigérateur':'Fermentation in the fridge'):action.id==='preheat'?(isFr?'Préchauffage du four':'Oven preheating'):action.id==='mix-finish'||action.id==='cold-out-2'?(isFr?'Levée à température ambiante':'Rise at room temperature'):action.id==='mix'?(isFr?'Repos de la pâte':'Dough rest'):undefined,
            marker:action.id.startsWith('cold')?'cold':'step',color:action.id.startsWith('cold')?'#5B87AD':'#3D5A30',editable:false,
            note:noteFor(action.id,action.at)});
        }

        // 5 — Bake
        rows.push({
          id: 'bake',
          at: pendingEatTime.getTime(),
          name: isFr ? 'Enfournement' : 'Bake',
          waitLabel: readyOffset ? (isFr ? 'Cuisson et repos avant dégustation' : 'Cooking and resting before serving') : undefined,
          timeText: fmtCardDT(pendingEatTime, isFr),
          marker: 'bake',
          color: '#7A4A22',
          editable: !startTimeInPast,
        });

        if(readyOffset) rows.push({id:'ready',at:+pendingEatTime+readyOffset*60000,name:readyTimeLabel??(isFr?'Prêt':'Ready'),timeText:fmtCardDT(new Date(+pendingEatTime+readyOffset*60000),isFr),marker:'bake',color:'#7A4A22',editable:false});
        for(const row of rows) if(row.id==='pref')row.waitLabel=isFr?'Maturation du préferment':'Preferment maturation';
        rows.sort((a, b) => a.at - b.at);

        const editedRow=rows.find(r=>r.id===editingRow);
        const draft=new Date(draftRowTime);
        const changed=!!editedRow&&(+draft!==editedRow.at||editBaseTimes!==null);
        const commercialInput=commercialCandidateInput(repairBlocks);
        const coldWindow=prefermentType==='poolish'?commercialCandidateInput(repairBlocks,true).prefWindow:undefined;
        const prefWindow=coldWindow&&commercialInput.prefWindow?{min:Math.min(coldWindow.min,commercialInput.prefWindow.min),max:Math.max(coldWindow.max,commercialInput.prefWindow.max)}:commercialInput.prefWindow;
        const activeOverrides=normalizeTimingOverrides({...manualTimes,...draftOverridesRef.current});
        const editInput:EditInput={...commercialInput,
          id:editingRow??'mix',at:draft,start:editBaseTimes?.start??pendingStart,bake:alternativeBake??editBaseTimes?.bake??pendingEatTime,
          prefHours:editingRow==='mix'&&hasPrefActive&&!activeOverrides.prefLocked?prefTargetH(prefermentType,prefGoesInFridge):editBaseTimes?.prefHours??prefOffsetH,
          pins:{mix:activeOverrides.mix===undefined?undefined:new Date(activeOverrides.mix),preferment:execution&&execution.method!=='none'?new Date(execution.actualAt):activeOverrides.pref===undefined?undefined:new Date(activeOverrides.pref)},
        };
        // Round 45 (7): `blocks` other than the busy times on screen = the same blocks with the draft's busy steps covered.
        const proposeCommercialEdit=(input:EditInput,blocks:AvailabilityBlock[]=repairBlocks)=>{
          const modes=execution?[execution.inFridge]:prefermentType==='poolish'?(poolishStorage==='fridge'?[true]:poolishStorage==='room'?[false]:kitchenTemp>=26?[true,false]:[prefGoesInFridge,!prefGoesInFridge]):[prefGoesInFridge];
          let fallback:ReturnType<typeof proposeScheduleEdit>&{inFridge:boolean;input:EditInput}|undefined;
          for(const inFridge of modes){
            const protocol=commercialCandidateInput(blocks,inFridge,input.start,input.bake);
            const candidate={...input,...(blocks!==repairBlocks?{blocks}:{}),prefWindow:protocol.prefWindow,prefWarmupHours:protocol.prefWarmupHours,prefCooldownHours:protocol.prefCooldownHours,methodValid:protocol.methodValid};
            const choice={...proposeScheduleEdit(candidate),inFridge,input:candidate};
            if(choice.valid)return ripenEdit(choice);
            if(!fallback||inFridge===prefGoesInFridge)fallback=choice;
          }
          return fallback!;
        };
        // An edited plan gets the same poolish levers (its mix and any set time stay the baker's).
        function ripenEdit(choice:ReturnType<typeof proposeScheduleEdit>&{inFridge:boolean;input:EditInput}){
          const ladder=poolishLadder(activeOverrides);
          if(!ladder)return choice;
          const asSearch=(candidate:ReturnType<typeof proposeScheduleEdit>)=>({candidate,found:candidate.valid,searched:1,exhausted:false});
          const protocol=(inFridge:boolean)=>{const p=commercialCandidateInput(repairBlocks,inFridge,choice.input.start,choice.input.bake);return {...choice.input,prefWindow:p.prefWindow,prefWarmupHours:p.prefWarmupHours,prefCooldownHours:p.prefCooldownHours,methodValid:p.methodValid};};
          const ripe=ripenPoolish({inFridge:choice.inFridge,input:choice.input,result:asSearch(choice)},{...ladder,timeSet:ladder.timeSet||editingRow==='pref',
            optionFor:protocol,searchStorage:input=>asSearch(proposeScheduleEdit(input))});
          return ripe.lever==='fridge'||ripe.lever==='later'?{...ripe.result.candidate,inFridge:ripe.inFridge,input:ripe.input}:choice;
        }
        // Round 99: the draft's one check, read by the preview (Apply's enabled state) and by Apply's handler. The input
        // carries the clock of its render (`now`); the tap passes its own, so a draft the clock has passed is refused.
        const checkCommercialDraft=(now?:number)=>proposeCommercialEdit(now===undefined?editInput:{...editInput,now});
        const preview=!isSourdough?(changed?checkCommercialDraft():{...validateScheduleCandidate(editInput),inFridge:prefGoesInFridge,input:editInput}):null;
        const draftInFridge=preview?.inFridge??prefGoesInFridge;
        const validationWindow=preview?.input.prefWindow??commercialInput.prefWindow;
        const draftMix=preview&&Number.isFinite(+preview.times.start)?preview.times.start:pendingStart;
        const draftBake=preview&&Number.isFinite(+preview.times.bake)?preview.times.bake:pendingEatTime;
        const draftPrefOffset=preview&&Number.isFinite(preview.times.prefHours)?preview.times.prefHours:prefOffsetH;
        const {from:draftFrom,to:draftTo}=editInput.window(draftBake);
        const originalBounds=editInput.window(pendingEatTime);
        const sliderFrom=editingRow==='pref'&&prefWindow&&originalBounds.from?Math.max(Date.now(),+originalBounds.from-prefWindow.max*3600000):editingRow==='mix'&&originalBounds.from?Math.max(Date.now(),+originalBounds.from):Math.max(Date.now(),+(editedRow?.at??pendingEatTime)-12*3600000);
        const sliderTo=editingRow==='pref'&&prefWindow&&originalBounds.to?+originalBounds.to-prefWindow.min*3600000:editingRow==='mix'&&originalBounds.to?+originalBounds.to:+(editedRow?.at??pendingEatTime)+12*3600000;
        const setDraftAt=(at:number)=>{const d=new Date(at);setAlternativeBake(null);setDraftRowTime(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}T${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`);};
        const canFindLater=changed&&preview&&!preview.valid&&!isSourdough&&['range','timing'].includes(preview.issue??'');
        const previewRows=rows.filter(row=>(row.id!=='pref-in'||!!preview?.input.prefCooldownHours)&&(row.id!=='pref-out'||!!preview?.input.prefWarmupHours)).filter(row=>!row.id.startsWith('dough:')||!preview?.schedule||preview.schedule.availabilityActions?.some(a=>`dough:${a.id}`===row.id)).map(row=>{
          const action=preview?.schedule?.availabilityActions?.find(a=>`dough:${a.id}`===row.id||a.id===row.id);
          const at=row.id==='pref'?+draftMix-draftPrefOffset*3600000:row.id==='pref-out'?+draftMix-(preview?.input.prefWarmupHours??0)*3600000:row.id==='pref-in'?+draftMix-(preview?.input.prefCooldownHours??0)*3600000:row.id==='ready'?+draftBake+readyOffset*60000:action?+action.at:row.at;
          return preview?.schedule?{...row,at,originalAt:at!==row.at?row.at:undefined,endAt:action?(action.id==='preheat'?+action.at+(preheatMin+preheatExtraMin+(preview.schedule.hotPreheatExtraMin??0))*60000:action.end?+action.end:undefined):row.endAt,note:undefined,timeText:fmtCardDT(new Date(at),isFr)}:row;
        }).sort((a,b)=>a.at-b.at);
        const conditioning=preview&&hasPrefActive?prefermentConditioningAction(preview.input,draftMix):undefined;
        if(conditioning&&!previewRows.some(r=>r.id===(conditioning.id==='preferment-cold-in'?'pref-in':'pref-out'))){
          previewRows.push({id:conditioning.id==='preferment-cold-in'?'pref-in':'pref-out',at:+conditioning.at,name:conflictNames[conditioning.id][isFr?0:1],timeText:fmtCardDT(conditioning.at,isFr),marker:'cold',color:'#5B87AD',editable:false});
        }
        // A new candidate may introduce or remove a cold phase: display its full action set.
        for(const action of preview?.schedule?.availabilityActions??[]) {
          if(action.id==='mix'||action.id==='bake'||action.id==='preferment-cold-in'||previewRows.some(row=>row.id===`dough:${action.id}`))continue;
          previewRows.push({id:`dough:${action.id}`,at:+action.at,endAt:action.id==='preheat'?+action.at+(preheatMin+preheatExtraMin+(preview?.schedule?.hotPreheatExtraMin??0))*60000:action.end?+action.end:undefined,name:(foldActionLabel(action.id,locale,mixingBatches) ?? (conflictNames[action.id]??['Étape','Step'])[isFr?0:1]),timeText:fmtCardDT(action.at,isFr),marker:action.id.startsWith('cold')?'cold':'step',color:action.id.startsWith('cold')?'#5B87AD':'#3D5A30',editable:false,waitLabel:action.id==='cold-in'||action.id==='cold-in-2'?(isFr?'Fermentation au réfrigérateur':'Fermentation in the fridge'):undefined});
        }
        previewRows.sort((a,b)=>a.at-b.at);
        // "14 h 20", not "14.3 h".
        const duration=(hours:number)=>formatDuration(Math.round(Math.max(0,hours)*12)/12,isFr?'fr':'en');
        const remaining=(+draftBake-+draftMix)/3600000;
        const minNeeded=draftTo?(+draftBake-+draftTo)/3600000:null;
        const maxAllowed=draftFrom?(+draftBake-+draftFrom)/3600000:null;
        // Round 45 (7): "Short by 0 min" came from a typed time off the quarter grid (iOS ignores step) a minute or two past
        // the latest start, rounded to five minutes. Times typed are snapped to the grid (ScheduleKeyTimings), and the
        // shortfall is said rounded up, never under 5 min, with the needed time rounded up and the time left rounded down.
        const shortH=minNeeded!==null?Math.max(5,Math.ceil((minNeeded-remaining)*60/5)*5)/60:0;
        const rangeExplanation=preview&&!preview.valid&&minNeeded!==null&&remaining<minNeeded
          ?(isFr?`Temps avant cuisson : ${duration(Math.floor(remaining*12)/12)} ; ce protocole demande au moins ${duration(Math.ceil(minNeeded*12)/12)}. Il manque ${duration(shortH)}.`:`Time before baking: ${duration(Math.floor(remaining*12)/12)}; this protocol needs at least ${duration(Math.ceil(minNeeded*12)/12)}. Short by ${duration(shortH)}.`)
          :preview&&!preview.valid&&maxAllowed!==null&&remaining>maxAllowed
          ?(prefermentType==='poolish'||prefermentType==='biga')?prefermentLimitLine(prefermentType,duration(remaining),duration(maxAllowed),isFr?'fr':'en'):(isFr?`Fermentation trop longue : ${duration(remaining)} avant cuisson, au-delà de la limite conseillée de ${duration(maxAllowed)}.`:`Fermentation too long: ${duration(remaining)} before baking, beyond the recommended ${duration(maxAllowed)} limit.`):null;
        const draftConflict = preview?.issue === 'busy' ? findAvailabilityConflicts([
          ...(preview.schedule?.availabilityActions ?? []),
          {id:'mix',at:draftMix},
          ...(hasPrefActive ? [{id:'preferment',at:new Date(+draftMix-draftPrefOffset*3600000)},
            ...(conditioning?[conditioning]:[])] : []),
        ], repairBlocks, Date.now()).find(c=>c.action.id===preview.conflict) : undefined;
        const blockedPeriod = draftConflict
          ? `${fmtCardHM(draftConflict.block.from,isFr)}–${fmtCardHM(draftConflict.block.to,isFr)}` : null;
        // Round 45 (7, WebKit CI): 'preferment' is also what the method check returns when Start Dough or the preferment's
        // start falls in a busy time (commercialPrefermentPlanValid), and the range check runs before the busy one, so a mix
        // both too late and in the night read "Preferment maturation: 13 h; recommended window: 8 h–24 h. Move…" with 13 h
        // inside the window. The maturation sentence is said only when the hours are outside it; else the step in the busy
        // time is named (the same words as a busy draft), and the hours before baking come first when they are short.
        const prefHoursFit=!validationWindow||(draftPrefOffset>=validationWindow.min&&draftPrefOffset<=validationWindow.max);
        const prefMethodBusy=preview?.issue==='preferment'&&prefHoursFit&&draftPrefOffset>0
          ?findAvailabilityConflicts([{id:'mix',at:draftMix},...(hasPrefActive?[{id:'preferment',at:new Date(+draftMix-draftPrefOffset*3600000)}]:[])],repairBlocks,Date.now())[0]?.action:undefined;
        const draftMessage=prefMethodBusy?(isFr?'Étape pendant une indisponibilité : ':'Step during unavailable hours: ')+(conflictNames[prefMethodBusy.id]??['une étape','an action'])[isFr?0:1]+' · '+fmtCardDT(prefMethodBusy.at,isFr)+'.'
          :preview?.issue==='formula'?(isFr?'La levure déjà utilisée ne correspond pas à ces horaires. Conservez le plan actuel ou essayez une autre heure de cuisson.':'The yeast already used does not fit these times. Keep the current plan or try another bake time.'):preview?.issue==='busy'?(isFr?'Étape pendant une indisponibilité : ':'Step during unavailable hours: ')+(foldActionLabel(preview.conflict??'',locale,mixingBatches) ?? (conflictNames[preview.conflict??'']??['une étape','an action'])[isFr?0:1])+' · '+fmtCardDT(new Date(Math.round(+(draftConflict?.action.at ?? (preview.conflict==='mix'?draftMix:preview.conflict==='preferment'?new Date(+draftMix-draftPrefOffset*3600000):preview.schedule?.availabilityActions?.find(a=>a.id===preview.conflict)?.at??draftMix))/900000)*900000),isFr)+'.' /* round 61 (12): on the quarter grid, as every shown time */
          :preview?.issue==='past'?(isFr?'Ce changement placerait une préparation dans le passé. Choisissez un départ plus tardif.':'This change would put preparation in the past. Choose a later start.')
          :preview?.issue==='unsupported'?(isFr?'Fenêtre non calculée pour cette méthode. Revoyez les réglages.':'Window not calculated for this method. Review its settings.')
          :preview?.issue==='date'?(isFr?'Indiquez une date et une heure complètes.':'Enter a complete date and time.')
          // Round 26 (H6): the sentence about the last mixer loads and the window is gone; where the baker’s yeast
          // amount sets the window, the yeast is named as the cause.
          :preview?.issue==='range'&&yeastPctOverride!==undefined&&!isSourdough?(isFr?'Cet horaire ne convient pas à cette quantité de levure.':'This timing doesn’t fit this yeast amount.')
          :preview?.issue==='preferment'&&mixingBatches>1?(isFr?'Le préferment doit rester dans sa fenêtre de maturité jusqu’à la dernière pétrissée. Ajustez ses horaires ou préparez moins de lots.':'The preferment must remain within its maturity window until the final mixer load. Adjust its timing or prepare fewer batches.')
          :preview?.issue==='preferment'&&draftPrefOffset<=0?(isFr?'Le préferment doit être préparé avant le pétrissage. Choisissez un créneau proposé.':'Prepare the preferment before mixing. Choose a suggested window.')
          :preview?.issue==='preferment'&&validationWindow&&!prefHoursFit?(isFr?`Maturation du préferment : ${duration(draftPrefOffset)} ; fenêtre conseillée : ${duration(validationWindow.min)}–${duration(validationWindow.max)}. Déplacez le préferment ou le pétrissage.`:`Preferment maturation: ${duration(draftPrefOffset)}; recommended window: ${duration(validationWindow.min)}–${duration(validationWindow.max)}. Move the preferment or mixing.`)
          :preview?.schedule?.coldTimingConflict?coldTimingMessage(preview.schedule.coldTimingConflict,isFr)
          :preview?.schedule?.batchTimingConflict?(isFr?`La première pétrissée nécessite un rabat à ${fmtCardHM(preview.schedule.batchTimingConflict.firstFoldAt,isFr)}, avant la fin des pétrissées à ${fmtCardHM(preview.schedule.batchTimingConflict.mixingEnd,isFr)}. Réduisez la quantité de cette fournée en respectant la capacité du pétrin.`:`The first batch needs a fold at ${fmtCardHM(preview.schedule.batchTimingConflict.firstFoldAt,isFr)}, before mixing finishes at ${fmtCardHM(preview.schedule.batchTimingConflict.mixingEnd,isFr)}. Reduce this bake’s quantity within your mixer’s capacity.`)
          :preview?.schedule?.bulkConflict?(isFr?`Repos avant mise au froid trop court : il manque ${preview.schedule.bulkConflict.missingMin} min. Avancez le pétrissage.`:`Rest before refrigeration is short by ${preview.schedule.bulkConflict.missingMin} min. Start mixing earlier.`)
          :preview?.schedule?.coldExitConflict?(isFr?`La sortie du réfrigérateur tombe pendant ${preview.schedule.coldExitConflict.blockLabel}. Déplacez la cuisson ou cette indisponibilité.`:`Taking the dough out overlaps ${preview.schedule.coldExitConflict.blockLabel}. Move the bake or this unavailable period.`)
          :preview&&!preview.valid?(isFr?'Aucun horaire ne convient à toutes les étapes. Essayez une cuisson plus tardive.':'No time fits all steps. Try a later bake time.'):null;
        // Round 45 (7): one place for what is wrong with the draft: the timing sentence ("Short by …") sits on the row being
        // moved, like the busy-time sentence, never in a box above the editor; the preferment's row when it is the cause or
        // the row on screen (inline on the Recipe the editor shows one row).
        const sentenceOnPref=hasPrefActive&&(planInline?planInline.focus==='pref':(preview?.issue==='preferment'&&prefMethodBusy?.id!=='mix')||!!preview?.conflict?.startsWith('preferment'));
        // A specific cause (unsupported method, preferment window, past, formula…) is said as itself; for a draft too short or
        // too long the hours are the cause, said before a busy step (the nearest free time offered under it fixes both).
        const rowSentence=draftMessage&&preview?.issue&&!['range','timing','busy'].includes(preview.issue)&&!prefMethodBusy?draftMessage:(rangeExplanation||draftMessage);
        // Round 45 (7): a draft whose only fault is steps in busy times can be kept from the editor, the steps taken on
        // with the cover the clash sheet's Keep uses (coverAllActions), so the baker is not sent back to the busy times.
        const editorCover=(()=>{
          if(isSourdough||!changed||!preview||preview.valid||preview.issue!=='busy'||execution)return undefined;
          const actions:AvailabilityAction[]=[...(preview.schedule?.availabilityActions??[]),{id:'mix',at:draftMix},
            ...(hasPrefActive?[{id:'preferment',at:new Date(+draftMix-draftPrefOffset*3600000)},...(conditioning?[conditioning]:[])]:[])];
          const conflicts=findAvailabilityConflicts(actions,repairBlocks,Date.now())
            .filter((c,i,all)=>all.findIndex(o=>o.action.id===c.action.id&&+o.action.at===+c.action.at)===i);
          if(!conflicts.length)return undefined;
          let covered=repairBlocks;
          for(const {action} of conflicts){
            const entry={id:action.id,at:+action.at,end:action.end?+action.end:undefined};
            covered=covered.map(block=>findAvailabilityConflicts([action],[block]).length&&!block.coveredActions?.some(c=>c.id===entry.id&&c.at===entry.at)
              ?{...block,coveredActions:[...(block.coveredActions??[]),entry]}:block);
          }
          const checked=proposeCommercialEdit(editInput,covered);
          if(!checked.valid)return undefined;
          const recheck=()=>proposeCommercialEdit({...editInput,now:Date.now()},covered);
          const n=new Set(conflicts.map(c=>c.action.id==='mix-finish'?'mix':c.action.id)).size;
          return {label:n===1?(isFr?'Je m’occupe de cette étape':'I’ll handle this step'):(isFr?`Je m’occupe de ces ${n} étapes`:`I’ll handle these ${n} steps`),
            // Round 99: the cover re-asks its check at the tap, as Apply does (the clock may have passed the draft).
            onCover:()=>{runApply('editor-cover',true,()=>{const fresh=recheck();return {valid:fresh.valid,value:fresh};},({value})=>{const fresh=value!;
              setUndoTimes({start:pendingStart,bake:pendingEatTime,offset:prefOffsetH,blocks:localBlocks});applyTimes(fresh.times.start,fresh.times.bake,fresh.times.prefHours,covered);closeEdit();},reason=>setApplyRefusal({key:cacheKey,reason}));}};
        })();
        const applyTimes=(start:Date,bake:Date,offset:number,appliedBlocks:AvailabilityBlock[]=repairBlocks)=>{
          acceptedBakeRef.current=+bake;
          hasManuallyDragged.current=true;setHasDragged(true);setRecommendedHBF(null);
          if(isSourdough){setMixOverride(true);manualMixRef.current=+start;}
          setPendingStart(start);setPendingEatTime(bake);setPrefOffsetH(offset);onPrefOffsetChange?.(offset);
          const target=new Date(+bake);
          setPickerDate(`${target.getFullYear()}-${String(target.getMonth()+1).padStart(2,'0')}-${String(target.getDate()).padStart(2,'0')}`);
          setPickerHour(target.getHours());setPickerMinute(target.getMinutes());
          solverBlocksRef.current=appliedBlocks;setLocalBlocks(appliedBlocks);
          const overrides=normalizeTimingOverrides({...manualTimesRef.current,...draftOverridesRef.current});
          if(overrides.mix!==undefined)overrides.mix=+start;
          if(overrides.pref!==undefined)overrides.pref=+start-offset*3600000;
          rememberOverrides(overrides);setSearchFailed(false);
          noteChosenStorage(draftInFridge);
          onChange(start,bake,appliedBlocks,{preservePlan:true,prefOffsetHours:offset,prefInFridge:draftInFridge,timingOverrides:overrides});
        };
        const closeEdit=()=>{draftOverridesRef.current={};setEditingRow(null);setEditingEnabled(false);setAlternativeBake(null);setEditBaseTimes(null);};
        const hour=3600000,step=900000;
        const originalSignature=JSON.stringify([+pendingStart,+pendingEatTime,prefOffsetH,displayStarterEvents.map(e=>[e.kind,+e.time])]);
        const captureBaseline=()=>{if(keyBaselineRef.current===null)keyBaselineRef.current=originalSignature;};
        const displayedTimes={start:draftMix,bake:draftBake,prefHours:draftPrefOffset};
        const slotInput={...editInput,...displayedTimes};
        const commercialChange=(id:string,at:number)=>{
          captureBaseline();
          draftOverridesRef.current={...draftOverridesRef.current,...(id==='mix'&&!activeOverrides.prefLocked?{pref:undefined,prefLocked:undefined}:{}),[id]:at};
          if(id!==editingRow){beginRowEdit(id,at);setEditBaseTimes(displayedTimes);}else setDraftAt(at);
        };
        // Starter edits go through the joint starter solver, not the commercial
        // preferment window. Observed feeds/peaks stay immutable.
        type Pins={mix:number|null;feed:number|null;refresh:number|null};
        const basePins:Pins=starterPins??{mix:manualTimes.mix??null,feed:manualTimes.feed??null,refresh:manualTimes.refresh??null};
        const evaluateStarter=(pins:Pins)=>{
          // Prefer the displayed automatic mix, but it is not an explicit pin.
          // A feed edit may move dependent mixing through the same bounded
          // search as automatic replanning, with storage/history safeguards.
          const retained=evaluateStarterCandidate({...pins,mix:pins.mix??+pendingStart},repairBlocks);
          return retained.valid||pins.mix!==null?retained:(searchStarterCandidate(pins,repairBlocks)??retained);
        };
        // Round 99: the starter draft's one check, read by the preview (Apply's enabled state) and by Apply's handler.
        const checkStarterDraft=()=>evaluateStarter(basePins);
        const starterPreview=isSourdough?(starterPins?checkStarterDraft():validateCurrentStarterCandidate(repairBlocks)):null;
        const starterResult=starterPreview?.probe.result??solverResult;
        const starterMix=starterPins?.mix!=null?new Date(starterPins.mix):(starterPreview?.probe.start??pendingStart);
        const starterEvents=(starterPins?starterResult?.starterEvents??displayStarterEvents:displayStarterEvents.length?displayStarterEvents:starterResult?.starterEvents??[]).map(labelEvent);
        const pinsFor=(id:string,at:number):Pins=>id==='mix'?{...basePins,mix:at,feed:activeOverrides.feedLocked?basePins.feed:null}:id==='starter:pre_mix'?{...basePins,feed:at}:{...basePins,refresh:at};
        const starterChange=(id:string,at:number)=>{
          const current=id==='mix'?+starterMix:+(starterEvents.find(event=>'starter:'+event.kind===id)?.time??pendingStart);
          const requested=at;
          if(!evaluateStarter(pinsFor(id,at)).valid){
            const direction=Math.sign(at-current);
            let bounded=current;
            // Round 62 (c): from a plan that fits, the move stops at the first time that does not (as before). From a
            // plan that does not fit (a step in a busy time, no Keep yet) there is no fitting run to walk: the walk
            // stopped at once and Start Dough could not be moved at all. It then goes on to the requested time and takes
            // the fitting time nearest to it. Start Dough only: each probe of a feed row is a whole search.
            const fromFit=!!starterPreview?.valid||id!=='mix';
            for(let probeAt=current+direction*step;direction!==0&&(direction>0?probeAt<=at:probeAt>=at);probeAt+=direction*step){
              if(evaluateStarter(pinsFor(id,probeAt)).valid)bounded=probeAt;
              else if(fromFit)break;
            }
            at=bounded;
            // Round 65 (Dana: "+30 min" clamped silently, then "Use 7:30pm" beside 7:30pm): the bound in one sentence.
            const bound=new Date(at).toDateString()===new Date(current).toDateString()?formatClock(new Date(at),isFr?'fr':'en'):fmtCardDT(new Date(at),isFr);
            setEditBoundaryMessage(direction>0
              ? (isFr?`${bound} est l’heure la plus tardive possible.`:`${bound} is the latest that fits.`)
              : direction<0 ? (isFr?`${bound} est l’heure la plus matinale possible.`:`${bound} is the earliest that fits.`)
              : (isFr?'Limite compatible avec le levain et vos disponibilités : '+bound+'.':'Limit that fits your starter and availability: '+bound+'.'));
          }else setEditBoundaryMessage(null);
          if(at===current&&requested!==current)return;
          captureBaseline();draftOverridesRef.current={...draftOverridesRef.current,...(id==='mix'&&!activeOverrides.feedLocked?{feed:undefined,feedLocked:undefined}:{}),[id==='mix'?'mix':id==='starter:pre_mix'?'feed':'refresh']:at};setStarterPins(pinsFor(id,at));setEditingRow(id);setEditingEnabled(true);
        };
        const times=isSourdough?{start:starterMix,bake:pendingEatTime,prefHours:prefOffsetH}:displayedTimes;
        const bounds=isSourdough&&starterResult?{from:starterResult.sourdoughSweetFrom!=null?new Date(+times.bake-starterResult.sourdoughSweetFrom*hour):null,to:starterResult.sourdoughSweetTo!=null?new Date(+times.bake-starterResult.sourdoughSweetTo*hour):null}:editInput.window(times.bake);
        const clampBounds=(from:number,to:number,at:number)=>({from:Math.floor(Math.min(at,Math.max(Date.now(),from))/step)*step,to:Math.ceil(Math.max(at,to)/step)*step});
        const anchors:KeyTimingAnchor[]=[];
        // A pin with no starter plan that reaches it lists no starter steps (round 7, Task 2): only the mix and the bake.
        if(isSourdough&&!(pinWithoutPlan&&!starterPins)){
          for(const event of starterEvents){
            if(event.kind==='known_peak')continue;
            // An age chip ("2–3 days ago") is not a date: don't print an invented one.
            if(event.kind==='last_fed'&&event.timeIsEstimate)continue;
            // Inferred from the Simple starter answer: not something the baker told us, so not shown as a fact.
            if(event.kind==='last_fed'&&(lastFedAssumed||event.assumed))continue;
            // Nor its fridge spell: "Refrigerate starter · Wed 18 Nov · Already done" was dated from that estimate (round 9, N).
            if(inventedStarterHistory(event))continue;
            const editable=!startTimeInPast&&!readinessUnsupported&&!event.isPast&&+event.time>Date.now()&&['refresh','pre_mix'].includes(event.kind);
            const id='starter:'+event.kind;
            const requested=editingRow===id?(event.kind==='pre_mix'?basePins.feed:basePins.refresh):null;
            const at=requested??+event.time;
            // Keep the track stationary while its handle moves.
            const axisTime=+(displayStarterEvents.find(e=>e.kind===event.kind)?.time??event.time);
            anchors.push({dayOnly:event.isPast&&event.timeIsEstimate,valid:starterPreview?.valid,id:id+(!editable?':'+anchors.length:''),name:event.label,at,planned:axisTime,editable,
              ...clampBounds(axisTime-6*hour,Math.min(+pendingStart-step,axisTime+6*hour),at),
              locked:event.kind==='pre_mix'&&!!activeOverrides.feedLocked,
              detail:event.kind==='last_fed'||event.historicalStorage?(isFr?'Déjà effectué':'Already done'):event.isPast?(isFr?'Horaire passé':'Past time'):event.kind.startsWith('fridge')?(isFr?'Calculé avec les rafraîchis':'Calculated with the feeds'):peakNote(event,isFr),
              note:editingRow===id?starterPreview?.message:null});
          }
        }else if(hasPrefActive){
          const at=+draftMix-draftPrefOffset*hour;
          anchors.push({id:'pref',name:prefLabel,at,planned:+pendingStart-prefOffsetH*hour,valid:preview?.valid,editable:!execution&&!startTimeInPast&&!readinessUnsupported,
            ...clampBounds(+(originalBounds.from??draftMix)-(prefWindow?.max??prefOffsetH+6)*hour,+(originalBounds.to??draftMix)-(prefWindow?.min??Math.max(.25,prefOffsetH-6))*hour,at),
            locked:!!activeOverrides.prefLocked,
            // One line says where and how long (the summary); no second "Maturation" line (17 Nov 2026 retention).
            summary:(draftInFridge?(isFr?'Au réfrigérateur':'Refrigerated'):prefermentType==='biga'?(isFr?'Endroit frais':'Cool spot'):(isFr?'À température ambiante':'Room temperature'))+' · '+duration(draftPrefOffset),
            note:sentenceOnPref?rowSentence:null,cover:sentenceOnPref?editorCover:undefined});
        }
        const finalFeed=starterEvents.find(event=>event.kind==='pre_mix'&&+event.time>Date.now());
        const keptPreparation=isSourdough?!!activeOverrides.feedLocked:!!activeOverrides.prefLocked;
        const preparationAt=isSourdough?(activeOverrides.feed??(finalFeed?+finalFeed.time:undefined)):+draftMix-draftPrefOffset*hour;
        const preparationName=isSourdough
          ?(isFr?'du rafraîchi pour la pâte':'of the final feed')
          :prefermentType==='poolish'?(isFr?'du poolish':'of the poolish')
          :prefermentType==='biga'?(isFr?'de la biga':'of the biga'):(isFr?'du préferment':'of the preferment');
        const keepPreparationControl=(hasPrefActive||isSourdough&&(finalFeed||activeOverrides.feedLocked))&&preparationAt!==undefined?<>
          <p className="bh-key-detail">{keptPreparation
            ?(isFr?'Heure conservée : ':'Time kept: ')+fmtCardDT(new Date(preparationAt),isFr)+'.'
            :isSourdough?(isFr?'Si vous déplacez le pétrissage, le rafraîchi pour la pâte est recalculé.':'If you move mixing, the final feed is recalculated.')
            :(isFr?'Si vous déplacez le pétrissage, l’heure '+preparationName+' est recalculée.':'If you move mixing, the time '+preparationName+' is recalculated.')}</p>
          <label className="bh-key-lock"><input disabled={startTimeInPast||readinessUnsupported} type="checkbox" checked={keptPreparation} onChange={event=>{
            captureBaseline();
            const keep=event.target.checked;
            if(isSourdough){
              draftOverridesRef.current={...draftOverridesRef.current,feed:keep?preparationAt:undefined,feedLocked:keep||undefined};
              setStarterPins({...basePins,mix:+starterMix,feed:keep?preparationAt:null});setEditingRow('mix');setEditingEnabled(true);
            }else{
              draftOverridesRef.current={...draftOverridesRef.current,pref:keep?preparationAt:undefined,prefLocked:keep||undefined};
              beginRowEdit('mix',+draftMix);setEditBaseTimes(displayedTimes);
            }
          }}/>{(isFr?'Conserver l’heure ':'Keep the time ')+preparationName}</label>
        </>:undefined;
        anchors.push({id:'mix',name:isFr?'Pétrir la pâte':'Start Dough',at:+times.start,planned:+pendingStart,valid:isSourdough?starterPreview?.valid:preview?.valid,editable:!startTimeInPast&&!readinessUnsupported,
          ...clampBounds(+(bounds.from??new Date(+times.start-6*hour)),+(bounds.to??new Date(+times.start+6*hour)),+times.start),
          control:keepPreparationControl,
          // An autolyse starts before mixing: named under the time, closed or open, so key times and guide agree (round
          // 122, p8: "Start Dough 12:15pm" alone hid the 11:45am flour and water). Round 70 (5): on the quarter hour.
          summary:(()=>{const autolyse=committedSchedule?.availabilityActions?.find(a=>a.id==='autolyse');
            const shownAt=autolyse?new Date(Math.round(+autolyse.at/900000)*900000):null;
            return autolyse&&shownAt&&+autolyse.at<+times.start&&+times.start-+autolyse.at<3*hour?(isFr?`Farine et eau à ${fmtCardHM(shownAt,isFr)}`:`Flour and water at ${fmtCardHM(shownAt,isFr)}`):undefined;})(),
          detail:duration((+times.bake-+times.start)/hour)+(isFr?' avant cuisson':' before baking'),
          note:isSourdough?(editBoundaryMessage??starterPreview?.message):sentenceOnPref?null:rowSentence,cover:isSourdough||sentenceOnPref?undefined:editorCover});
        const cacheKey=JSON.stringify([originalSignature,mixingBatches,activeOverrides,manualTimes,starterPins,editingRow,draftRowTime,editBaseTimes,kitchenTemp,fridgeTemp,flourStrength,lastFeedRatio,nextFeedRatio,ratioMode,starterLocation,planningMode,lastFedAge,knownPeakTime,prefermentType,repairBlocks,mixerType,targetDoughTemp,prefermentFlourPct,doughMassG,hydrationPct,flourTempC]);
        const check=(id:string,at:number)=>isSourdough?evaluateStarter(pinsFor(id,at)).valid:proposeCommercialEdit({...slotInput,id,at:new Date(at),...(id==='mix'&&hasPrefActive&&!activeOverrides.prefLocked?{prefHours:prefTargetH(prefermentType,prefGoesInFridge),pins:{...slotInput.pins,preferment:undefined}}:{})}).valid;
        const overrideChanged=JSON.stringify(activeOverrides)!==JSON.stringify(normalizeTimingOverrides(manualTimes));
        const dirty=isSourdough?starterPins!==null&&(+starterMix!==+pendingStart||JSON.stringify(starterEvents.map(e=>[e.kind,+e.time]))!==JSON.stringify(displayStarterEvents.map(e=>[e.kind,+e.time]))||overrideChanged):changed&&(+draftMix!==+pendingStart||+draftBake!==+pendingEatTime||draftPrefOffset!==prefOffsetH||draftInFridge!==prefGoesInFridge||overrideChanged);
        const valid=isSourdough?!!starterPreview?.valid:!!preview?.valid;
        const cancel=()=>{setEditBoundaryMessage(null);setApplyRefusal(null);setStarterPins(null);closeEdit();};
        // Round 99 (owner: "Apply never does nothing"): Apply is enabled only when the draft's check passes, and its
        // handler asks that same check again at the tap. Round 98 found the handler returning in silence when the
        // re-check failed (the clock past the draft, a re-derived plan) although Apply was enabled. Now the refusal is
        // kept for this draft: Apply greys and the edited row says why (its own sentence, else STALE_DRAFT_REASON).
        const applyRefused=applyRefusal?.key===cacheKey?applyRefusal:null;
        const refuseApply=(reason:string|null)=>setApplyRefusal({key:cacheKey,reason});
        const accept=():boolean=>{
          setEditBoundaryMessage(null);
          if(isSourdough)return runApply('key-timings',dirty,()=>{const checked=checkStarterDraft();return {valid:checked.valid,reason:checked.message,value:checked};},({value})=>{
            const checked=value!;
            manualMixRef.current=basePins.mix;manualFeed2Ref.current=basePins.feed;manualRefreshRef.current=basePins.refresh;
            checked.probe.effects.forEach(effect=>effect());setHasDragged(true);hasManuallyDragged.current=true;
            const result=checked.probe.result!;acceptedBakeRef.current=+pendingEatTime;
            const overrides=normalizeTimingOverrides({...manualTimesRef.current,...draftOverridesRef.current});rememberOverrides(overrides);setSearchFailed(false);setUnkeptPin(null);
            onChange(checked.probe.start,pendingEatTime,repairBlocks,{preservePlan:true,timingOverrides:overrides,starterRecoveryResolved:replanRequested&&checked.valid&&result.starterEvents.every(event=>!['refresh','intermediate_refresh','pre_mix'].includes(event.kind)||+event.time>Date.now()),starterPlan:{events:result.starterEvents,fridgeOutTime:result.fridgeOutTime,usingPeak2:result.usingPeak2,feed2Time:result.feed2Time,starterFridgeInTime:result.starterFridgeInTime}});
            setKeyAdjusted(JSON.stringify([+checked.probe.start,+pendingEatTime,prefOffsetH,result.starterEvents.map(e=>[e.kind,+e.time])])!==keyBaselineRef.current);setApplyRefusal(null);setStarterPins(null);closeEdit();
          },refuseApply);
          return runApply('key-timings',dirty,()=>{const checked=checkCommercialDraft(Date.now());return {valid:checked.valid,value:checked};},({value})=>{
            const checked=value!;
            setKeyAdjusted(JSON.stringify([+draftMix,+draftBake,draftPrefOffset,displayStarterEvents.map(e=>[e.kind,+e.time])])!==keyBaselineRef.current);
            setUndoTimes({start:pendingStart,bake:pendingEatTime,offset:prefOffsetH,blocks:localBlocks});
            applyTimes(checked.times.start,checked.times.bake,checked.times.prefHours);setApplyRefusal(null);closeEdit();
          },refuseApply);
        };
        // Show the actual candidate's downstream actions, including changed folds
        // and cold transitions. A sourdough draft uses its own validation build.
        const interventionRows = isSourdough
          ? [
              ...starterEvents.filter(event=>event.kind!=='known_peak'&&event.kind!=='last_fed'&&!event.historicalStorage&&!event.isPast).map((event,index)=>({id:`feed:${index}`,at:+event.time,endAt:undefined,name:event.label})),
              ...(starterPreview?.validation.schedule?.availabilityActions??[]).map(action=>({id:action.id,at:+action.at,endAt:action.end?+action.end:undefined,name:(foldActionLabel(action.id,locale,mixingBatches) ?? (conflictNames[action.id]??['Étape','Step'])[isFr?0:1])})),
            ].filter(row=>Number.isFinite(row.at)).sort((a,b)=>a.at-b.at)
          : previewRows.filter(row=>row.id!=='ready'&&Number.isFinite(row.at)).map(row=>({id:row.id,at:row.at,name:row.name,endAt:row.endAt}));
        // Preparation's steps, as Preparation shows them (round 23, item 7): the end of mixing belongs to Start Dough
        // (no "Resume kneading" row), times on the quarter-hour grid (folds read 9:25 here, 9:30 there), and a span
        // only for the bake ("Start Dough 8:15–8:17pm" was the mix's own two minutes).
        const handsOnRows=interventionRows.filter(row=>!/(?:^|:)mix-finish/.test(row.id))
          .map(row=>({...row,at:Math.round(row.at/900000)*900000,endAt:row.id==='bake'||row.id==='dough:bake'?row.endAt:undefined}));
        if(isSourdough&&((planningMode==='know_peak'&&!knownPeakTime)||(planningMode==='last_fed'&&(!lastFedTime||lastFedAge===null))))return null;

        const adjustment=dirty&&editingRow==='mix'&&hasPrefActive&&!activeOverrides.prefLocked
          ? <>{+draftMix-draftPrefOffset*hour===+pendingStart-prefOffsetH*hour
              // The preferment by its name (round 20: « Préferment recalé à » read as jargon).
              ? (isFr?(prefermentType==='biga'?'Biga inchangée à ':'Poolish inchangé à '):(prefermentType==='biga'?'Biga unchanged at ':'Poolish unchanged at '))
              : (isFr?(prefermentType==='biga'?'Biga déplacée à ':'Poolish déplacé à '):(prefermentType==='biga'?'Biga moved to ':'Poolish moved to '))}{fmtCardDT(new Date(+draftMix-draftPrefOffset*hour),isFr)}{+draftMix-draftPrefOffset*hour===+pendingStart-prefOffsetH*hour?(isFr?' — compatible avec ce pétrissage.':' — compatible with this mixing time.'):'.'}
              {/* Round 56 (owner, Montréal: kneading 30 min later started the poolish 30 min earlier, at her wake-up, with no
                  word why): one reason line, only when a later knead moves the preferment earlier. */}
              {+draftMix>+pendingStart&&+draftMix-draftPrefOffset*hour<+pendingStart-prefOffsetH*hour&&<span data-pref-earlier-why style={{display:'block'}}>{prefermentType==='biga'
                ?(isFr?'La biga commence plus tôt pour être mûre au nouveau pétrissage.':'The biga starts earlier so it is ripe at the new knead.')
                :(isFr?'Le poolish commence plus tôt pour être mûr au nouveau pétrissage.':'The poolish starts earlier so it is ripe at the new knead.')}</span>}</>
          :dirty&&editingRow!=='mix'&&+times.start!==+pendingStart?<>{isFr?'Pétrissage recalé à ':'Mixing moved to '}{fmtCardDT(times.start,isFr)}.</>:null;
        const batchConflict=(isSourdough?starterPreview?.validation.schedule:preview?.schedule)?.batchTimingConflict;
        // Simple resolves clashes in its one decision card above the plan.
        // The decision card's "Keep" covers the fridge exit too: no second card for it (18 Nov 2026 retention).
        const showFridgeArrangement=mode!=='simple'&&!simpleDecisionPending&&!dirty&&!keyDragging&&canArrangeFridgeRemoval;
        const currentConflicts=findAvailabilityConflicts(currentPlanActions(committedSchedule?.availabilityActions??[]),repairBlocks,Date.now())
          .filter((conflict,index,all)=>all.findIndex(other=>other.action.id===conflict.action.id&&+other.action.at===+conflict.action.at)===index);
        const otherConflicts=currentConflicts.filter(conflict=>conflict.action.id!==finalFridgeRemoval?.id);
        const busyWithFridge=showFridgeArrangement&&(isSourdough?('validation' in currentCandidate&&currentCandidate.validation.reason==='busy'):preview?.issue==='busy');
        const showResolutionChoice=busyWithFridge&&!fridgeRemovalCovered&&!valid&&otherConflicts.length===0&&!batchConflict&&suggestedTargets.length>0;
        if(showFridgeArrangement&&finalFridgeRemoval){
          const mix=anchors.find(anchor=>anchor.id==='mix');
          if(mix&&busyWithFridge&&otherConflicts.length===0){mix.note=null;mix.valid=true;}
          anchors.push({id:'fridge-removal',name:isFr?'Sortir la pâte du réfrigérateur':'Take dough out',at:+finalFridgeRemoval.at,from:+finalFridgeRemoval.at,to:+finalFridgeRemoval.at,editable:false,valid:fridgeRemovalCovered,note:fridgeRemovalCovered?(isFr?'Quelqu’un d’autre sort la pâte.':'Someone else takes the dough out.'):(isFr?'À confirmer ci-dessus.':'Confirm this step above.')});
        }
        const editAvailability=<button type="button" className="bh-back-action" onClick={()=>{if(availabilityControlsRef.current)availabilityControlsRef.current.open=true;availabilityControlsRef.current?.scrollIntoView({block:'center',behavior:'auto'});availabilityControlsRef.current?.focus({preventScroll:true});}}>{isFr?'Modifier ces moments':'Change these times'}</button>;
        const fridgeArrangement=showFridgeArrangement?<div className="bh-fridge-arrangement" data-fridge-removal={fridgeRemovalCovered?'arranged':'pending'} style={{padding:'12px 14px',marginBottom:12,border:'1px solid var(--border)',borderRadius:12}}>
          <strong>{isFr?'Sortie du réfrigérateur · ':'Take dough out · '}{fmtCardDT(finalFridgeRemoval!.at,isFr)}</strong>
          {fridgeRemovalCovered?<div role="status"><span>{isFr?'Quelqu’un d’autre sort la pâte.':'Someone else takes the dough out.'}</span>{' '}<button type="button" className="bh-back-action" style={{minHeight:44,minWidth:44}} onClick={()=>setFridgeRemovalCovered(false)}>{isFr?'Annuler':'Undo'}</button></div>:<>
            {showResolutionChoice&&<p style={{margin:'8px 0 16px',color:'var(--smoke)'}}>{isFr?'Vous êtes indisponible à ce moment-là.':'You’re unavailable then.'}</p>}
            {showResolutionChoice&&<h3 style={{fontSize:16,fontWeight:600,margin:'0 0 8px'}}>{isFr?'Garder l’enfournement à':'Keep baking at'} {fmtCardHM(pendingEatTime,isFr)}</h3>}
            <p style={{margin:'8px 0'}}>{showResolutionChoice?(isFr?`Vous ou quelqu’un sur place pouvez sortir la pâte à ${fmtCardHM(finalFridgeRemoval!.at,isFr)} ?`:`Can you or someone at home take the dough out at ${fmtCardHM(finalFridgeRemoval!.at,isFr)}?`):(isFr?'Pendant votre indisponibilité. Vous ou quelqu’un sur place pouvez sortir la pâte ?':'During your unavailable hours. Can you or someone at home take the dough out?')}</p>
            <button type="button" className="bh-apply-plan" style={{minHeight:44,whiteSpace:'normal'}} onClick={()=>setFridgeRemovalCovered(true)}>{isFr?'Oui, quelqu’un s’en charge':'Yes, someone will'}</button>
            {showResolutionChoice&&<p style={{margin:'12px 0 0',color:'var(--smoke)',fontSize:14}}>{isFr?'Ou choisissez un enfournement plus tard parmi ceux proposés plus haut.':'Or pick one of the later baking times above.'}</p>}
          </>}
        </div>:null;
        // Simple's decision card replaces this notice; without a card (another
        // kind of conflict) Simple keeps the explanation so it is never a dead end.
        // One statement, one action (17 Nov 2026 retention): when the busy steps are listed under the
        // heading ("5 steps fall during…"), the notice does not say it again, and it offers "Change my
        // busy times" only where the heading has no "Find compatible times". After mixing, the steps
        // follow the dough: no search, the busy times are the one thing to change.
        // One statement, one action, a way back (18 Nov 2026 retention): with the decision card above, the
        // steps are not listed again with one "I can cover this step" each, and no search is offered beside it.
        const listedConflicts=!planInline&&!(simpleDecisionPending||mode==='simple'&&fridgeRemovalCovered)&&currentConflicts.length>0;
        // Round 28 (B1): no "Find compatible times" (it re-ran the search that had just found this plan and changed nothing);
        // the header resets chosen times, or the remaining times of a bake under way.
        const headerReset=dirty||hasTimingOverrides||(!dirty&&!valid&&!simpleDecisionPending&&!!execution&&!(isSourdough&&completedMixAt!==undefined));
        const noticeAction=batchConflict||simpleDecisionPending||!(listedConflicts&&headerReset);
        // "Change my busy times" only when a busy time is the cause (round 11, item 4): a window too short or too long
        // is answered by the bakes that fit, offered above.
        const busyCause=repairBlocks.length>0&&(currentConflicts.length>0||(isSourdough?('validation' in currentCandidate&&currentCandidate.validation.reason==='busy'):preview?.issue==='busy'));
        // The sentence is said once (round 23, item 4: "…dans le passé" read twice, under the row and in this notice):
        // when the row being moved already carries it, the notice does not repeat it.
        const noticeSentence=isSourdough?starterPreview?.message:(rangeExplanation||draftMessage);
        const noticeOnRow=!!noticeSentence&&anchors.some(anchor=>anchor.note===noticeSentence);
        const conflictNotice=!simpleDecisionPending&&!valid&&!keyDragging&&!showResolutionChoice&&!(listedConflicts&&!busyWithFridge&&!noticeAction&&!hasTimingOverrides)?<div className="bh-plan-notice" role="status">
          {!busyWithFridge&&!listedConflicts&&!noticeOnRow&&<strong>{isSourdough ? (starterPreview?.message || (isFr?'Aucun planning compatible trouvé.':'No compatible schedule found.')) : (rangeExplanation || draftMessage || (isFr?'Aucun planning compatible trouvé.':'No compatible schedule found.'))}</strong>}
          {busyWithFridge&&otherConflicts.length>0&&<><strong>{isFr?'Autres étapes pendant votre indisponibilité :':'Other steps during your unavailable hours:'}</strong><ul>{otherConflicts.map(({action})=><li key={`${action.id}:${+action.at}`}>{foldActionLabel(action.id,locale,mixingBatches)??(conflictNames[action.id]??['Étape','Step'])[isFr?0:1]} · {fmtCardDT(action.at,isFr)}</li>)}</ul></>}
          {!busyWithFridge&&blockedPeriod&&['cold-out-2','preheat'].includes(preview?.conflict??'')&&<p>{isFr?`Cette intervention tombe dans votre indisponibilité de ${blockedPeriod}. Cette étape doit respecter la remise en température de la pâte ou le préchauffage du four. Choisissez une cuisson plus tardive, ou modifiez vos disponibilités si vous pouvez intervenir.`:`This hands-on step overlaps your unavailable period (${blockedPeriod}). The remaining step must fit the dough’s readiness window or oven preheating. Choose a later baking time, or change availability if you can do this step.`}</p>}
          {!dirty&&hasTimingOverrides&&<p>{isFr?'Vos horaires choisis sont conservés. Le retour à la recommandation les libère pour chercher un autre planning.':'Your chosen times are kept. Return to the recommendation to release them and find another plan.'}</p>}
          {batchConflict ? <BatchRepairNotice isFr={isFr} numItems={numItems ?? 1} itemWeight={itemWeight} mixerCapacityG={mixerCapacityG} wastePct={wastePct} onEditQuantity={onEditQuantity} /> : simpleDecisionPending || !noticeAction || !busyCause || editorCover || (!!rangeExplanation&&anchors.some(anchor=>anchor.note===rangeExplanation)) ? null : editAvailability}
        </div>:undefined;
        // A pinned mix the busy times no longer allow (round 7, Task 2): one statement, and the ways on: the nearest
        // mix that works, or Return to recommended times (the header). No step list, no per-row busy note beside it.
        const pinUnkept=isSourdough&&!dirty&&(!!unkeptPin&&+times.start===unkeptPin.mix||pinWithoutPlan);
        const unkeptMix=unkeptPin?.mix??manualTimes.mix??+times.start,unkeptNearest=unkeptPin?.nearest??null;
        // With the clash card above, the card says it and carries the nearest mix: nothing more here.
        const unkeptOwnNotice=pinUnkept&&!simpleDecisionPending;
        const unkeptNotice=unkeptOwnNotice?<div className="bh-plan-notice" role="status" data-unkept-pin>
          <strong>{isFr?`Pétrir ${fmtCardDT(new Date(unkeptMix),true)} ne s’accorde plus avec vos indisponibilités.`:`Starting the dough ${fmtCardDT(new Date(unkeptMix),false)} no longer fits your busy times.`}</strong>
          {unkeptNearest!=null&&<button type="button" className="bh-plan-option" data-nearest-mix style={{display:'block',width:'100%',minHeight:48,marginTop:10,padding:'10px 14px',border:'1.5px solid var(--border)',borderRadius:12,background:'var(--card, #fff)',color:'var(--char)',textAlign:'left',whiteSpace:'normal',fontSize:15,cursor:'pointer'}} onClick={applyNearestKeptMix}>
            <strong style={{display:'block'}}>{isFr?`Pétrir ${fmtCardDT(new Date(unkeptNearest),true)}`:`Start Dough ${fmtCardDT(new Date(unkeptNearest),false)}`}</strong>
            <span style={{color:'var(--smoke)',fontSize:14}}>{isFr?'L’horaire le plus proche qui convient':'The nearest time that fits'}</span>
          </button>}
        </div>:null;
        if(pinUnkept)for(const anchor of anchors)anchor.note=null;
        const notice=pinUnkept&&simpleDecisionPending?undefined:unkeptNotice??((fridgeArrangement||conflictNotice||(!dirty&&fridgeArrangementChanged))?<>{!dirty&&fridgeArrangementChanged&&<p role="status" className="bh-key-detail">{isFr?'Le planning a changé. La sortie du réfrigérateur n’est plus confirmée.':'The plan changed. Fridge removal is no longer confirmed.'}</p>}{fridgeArrangement}{showResolutionChoice&&<div style={{marginBottom:12}}>{editAvailability}</div>}{conflictNotice}</>:undefined);
        // Steps the baker agreed to handle in a busy time: the Recipe marks them "during a busy time",
        // so the editor does too and does not call the plan "Recommended" (17 Nov 2026 retention).
        const coveredConflicts=findAvailabilityConflicts(currentPlanActions(committedSchedule?.availabilityActions??[]),
          repairBlocks.map(block=>({label:block.label,from:block.from,to:block.to})),Date.now())
          .filter(conflict=>!currentConflicts.some(other=>other.action.id===conflict.action.id&&+other.action.at===+conflict.action.at));
        // The autolyse and the end of mixing belong to the Start Dough row (the Recipe joins them too).
        for(const anchor of anchors)if(!anchor.note&&coveredConflicts.some(({action})=>+action.at===anchor.at||anchor.id==='mix'&&['autolyse','mix-finish'].includes(action.id)))anchor.note=isFr?'Pendant un moment occupé':'During a busy time';
        if(simpleDecisionPending&&!dirty)for(const anchor of anchors)if(anchor.id==='mix')anchor.note=null;
        // Round 99: a refused Apply says why on the row being edited, in the slot that already says what is wrong with
        // a draft (re-rendered at the tap, the check's own sentence is usually there already: "…in the past…").
        if(applyRefused){
          const target=anchors.find(anchor=>anchor.id===editingRow)??anchors.find(anchor=>anchor.id==='mix');
          if(target){target.note=target.note||applyRefused.reason||(isSourdough?starterPreview?.message:rowSentence)||STALE_DRAFT_REASON[isFr?'fr':'en'];target.valid=false;}
        }
        const conflictRows=(simpleDecisionPending||pinUnkept||mode==='simple'&&fridgeRemovalCovered?[]:currentConflicts).map(({action})=>({id:action.id,at:+action.at,
          name:(action.id.startsWith('starter-')?displayStarterEvents.find(event=>+event.time===+action.at&&!event.historicalStorage)?.label:null)??foldActionLabel(action.id,locale,mixingBatches)??(conflictNames[action.id]??['Étape','Step'])[isFr?0:1],
          cover:()=>coverAction(action)}));
        return <ScheduleKeyTimings quietClash={simpleDecisionPending} conflictRows={conflictRows} anchors={anchors} blocks={repairBlocks} isFr={isFr} onChange={isSourdough?starterChange:commercialChange} check={check} cacheKey={cacheKey} hasDraft={dirty} onInteractionChange={setKeyDragging} onCancel={cancel} ovenAt={+times.bake} personalized={hasTimingOverrides||coveredConflicts.length>0} adjustment={adjustment} onApply={accept} canApply={applyEnabled(dirty,{valid},!!applyRefused)} onOpenChange={handleKeyEditorOpen} focusId={planInline?.focus} inline={!!planInline} onClose={handleInlineClose} applyLabel={planInline?.applyLabel} notice={notice} header={headerReset?<button type="button" className="bh-key-reset" disabled={keyDragging} onClick={resetToRecommendation}>{execution?(isFr?'Recalculer les étapes restantes':'Reset remaining times'):(isFr?'Revenir aux horaires recommandés':'Return to recommended times')}</button>:undefined}>
          {/* Round 15 (O2): an entered amount's night steps carry the same Use/Keep line here as in Fine-tune and on the Recipe. */}
          {!isSourdough&&entryNightNode}
          {/* Custom has no "About this plan" (20 Nov 2026 chart review, owner): the curve is gone, and its time list and
              the Hands-on list repeated the plan above (three copies of the times). Simple keeps its closed list. */}
          {mode!=='custom' && <>
          {handsOnRows.length>0&&<details className="bh-key-detail" style={{marginTop:12}}><summary style={{minHeight:44,display:'flex',alignItems:'center',cursor:'pointer'}}>{isFr?'Voir toutes les interventions':'See all hands-on steps'}</summary><ol style={{listStyle:'none',padding:0,margin:0}}>{handsOnRows.map(row=><li key={row.id} style={{display:'flex',flexWrap:'wrap',justifyContent:'space-between',gap:'4px 12px',padding:'8px 0',borderBottom:'1px solid var(--border)'}}><span>{row.name}</span><time dateTime={new Date(row.at).toISOString()} style={{fontWeight:600}}>{fmtCardDT(new Date(row.at),isFr)}{row.endAt&&row.endAt>row.at?`–${fmtCardHM(new Date(row.endAt),isFr)}`:null}</time></li>)}</ol></details>}
          <details className="bh-key-detail" style={{marginTop:12}}><summary style={{minHeight:44,padding:'10px 0',cursor:'pointer'}}>{isFr?'Comment fonctionne votre planning':'How your plan works'}</summary><p>{isFr?'Nous partons de votre heure de cuisson pour prévoir le temps de levée et organiser la préparation selon vos disponibilités. Si une étape tombe pendant une période où vous êtes indisponible, nous vous aidons à ajuster le planning.':'We work backwards from your baking time, allowing time for the dough to rise and fitting preparation around your availability. If a step clashes, we help you adjust the plan.'}</p></details>
          </>}
          {searchFailed&&hasTimingOverrides&&!editingRow&&!(isSourdough?starterPreview?.message:draftMessage)&&<p className="bh-key-detail">{isFr?'Aucun créneau trouvé avec vos horaires. Revenez aux horaires recommandés pour élargir la recherche.':'No slot found with your chosen times. Return to recommended times to widen the search.'}</p>}
        </ScheduleKeyTimings>;

      })()}


      </div>

      {/* scheduleNote moved into Start Dough card */}

      </>)}



      {startInvalid && (
        <div style={{
          fontSize: '12px', color: 'var(--terra)',
          background: 'var(--cream)', border: '1px solid #F5C4B0',
          borderRadius: '16px', padding: '8px 12px',
          marginBottom: '12px', marginTop: '8px',
        }}>
          {t('startBeforeBake')}
        </div>
      )}

      </>}
      </div>)} {/* end eatTimeSet */}

    </div>
  );
}

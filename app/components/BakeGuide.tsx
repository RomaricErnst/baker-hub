'use client';
import { dayClock as startDayClock } from '../utils/startNotice';
import { trayShapeTitle, focacciaTray } from '../utils/breadNames';
import { barStepTitle } from '../utils/barStepTitle';
import { BackLabel } from './BackLabel';
import { NEXT_CTA, oneLineCta } from '../lib/navButtons';
import { flourProductName } from '../lib/flourGuidance';
import { prefermentFlourByPart } from '../utils/recipeStages';
import { formatCountdown, formatDuration, formatPlanDuration } from '../utils/duration';
import StarterDestinations, { type StarterDestination } from './StarterDestinations';
import { REFEED_SHARE, starterBuild, starterFeedLabelFor, type FeedGrams } from '../utils/starterBuild';
import BottomActions from './BottomActions';
import JourneyCompletion, { type CompletionActions } from './JourneyCompletion';
import { SECONDARY_CTA } from '../lib/navButtons';
import {createPortal} from 'react-dom';
import type { StarterEvent } from './SchedulePicker';
import { Fragment, isValidElement, useState, useReducer, useRef, useEffect, useLayoutEffect, useCallback, useMemo, createContext, useContext, type ReactNode } from 'react';
import { markPageBack } from '../lib/pageBack';
import { useTranslations, useLocale } from 'next-intl';
import { poolishCoolingAt } from '../utils/poolishCoolingAt';
import { busyHit, foldActionLabel } from '../utils/scheduleAvailability';
import { confidenceKeys, confidenceLine } from '../utils/confidenceAdvice';
import { type ScheduleResult, formatPlanTime, formatTime, finalProofWindow, sourdoughBulkH, ballTimeOut, styleMaxFinalProofHours } from '../utils';
import { HOT_PROOF_KITCHEN_C } from '../utils/ovenPreheat';
import { breadOutAt, breadCooling, breadCoolingRange, SERVED_WARM_BREADS } from '../utils/servingTime';
import { buildMaestroContext, maestroStepWhen, maestroWhen } from '../utils/maestroContext';
import { pieceWeightG } from '../utils/doughAllowance';
import { pieceWeightAnswer } from '../utils/pieceTolerance';
import { askPost } from '../lib/askToken';
import { dryRolledDough, DRY_DOUGH_OIL_FROM } from '../utils/hydrationZones';
import { PIZZA_STYLES, MIXER_TYPES, isLevainStyle, AUTOLYSE_MIN, autolyseMinFor, kneadMinFor, preMixAutolyseMinFor, type MixerType } from '../data';
import LearnModal from './LearnModal';
import { IconPreferment, IconStarter, IconMix, IconBulk, IconCold, IconDivide, IconProof, IconPreheat, IconBake } from './StepIcons';
import { ovenBackTitle } from '../utils/sharedOven';
import { starterStepShownTime } from '../utils/sharedStarter';
import { bulkRiseCheck, bulkRiseCheckLine, laterShapingAt, slowRiseLine, slowRiseUntil, singleFeedSign, singleFridgeFeed, waitingBalls, waitingBallsLine, ballsRestAt, ballsRestTitle, ballsRestKey, BALLS_REST_ID } from '../utils/readinessSigns';
import { startWithRest, toggleStepCompletion, guideStepSignatures, remapCompletedSteps, clockMark, missedKeyStep, mixClosesAt, openMixQuestion, starterWaiting, startedUntil, missedStepQuestion, openHandStep, openHandLine, isShapingTitle, type ClockStep } from '../utils/guideProgress';
import { mixingBatchPlan, largeManualDough } from '../utils/mixingBatches';
import PhaseSummary from './PhaseSummary';
import { partyPacing, pacingLine, lastPizzaOut, homeOvenBakeMinutes } from '../utils/partyPacing';
import WaterPreparation, { waterSplit, waterGuideLine, iceMixWords, holdBackWords, type WaterSource, type WaterSettingsProps } from './WaterPreparation';
import { type UnitSystem, weightUnits, displayTemp, displayWeight, displaySaltWeight, formatPlanClock, clockRange, tempC, tempRange, enDateTag, imperialRunningText, usEnglish } from '../utils/units';
import { getPrefPeakH_RT, getStarterFridgeWarmupH } from './FermentChart';
import { GUIDE_FAQ } from '../lib/guideFaq';
import { WOOD_OVEN_FAQ, WOOD_FIRE_GUIDE, WOOD_FIRE_SOURCES } from '../lib/woodOvenFaq';
import { formatPrefermentDose, formatYeastDose } from '../utils/prefermentDose';
import { getBreadProtocol, ROLL_LATE_BREADS, rollTitle } from '../utils/breadProfiles';
import { firstBatchFoldMinutes, scheduledFoldMinutes } from '../utils/scheduleFolds';
import { LOAF_RECOVERY_MIN, leanBreadMinutes, leanBreadBake, withoutPreheatMinutes, nextLoadMinutes, guideUnitText, guideWeightText, type RoundsTakeOut } from '../utils/leanBreadBake';
import { loafTin, withLoafTin, smallLoafRim, atTheOven } from '../utils/loafTin';
import { panPizzaGuide, isPanPizzaStyle } from '../utils/panPizza';
import { needsScaleHelp, yeastSpoonMeasure, DILUTION_BASE_YEAST_G, SCALE_HELP_BELOW_G, scaleHelpText } from '../utils/yeastMeasure';
import { prefermentDilution } from '../utils/prefermentDose';
import { cupsLine, volumeShown, volumeText, CUP_MIN_G, freshYeastMeasure, yeastSpoonDilution } from '../utils/kitchenMeasures';
import { commercialDilution } from '../utils';
import { RECORDED_ON_PLAN_MS, RECORDED_YEAST_BAND } from '../utils/bakeExecution';
import { withLateFolds } from '../utils/lateFolds';
import { onTimeMs } from '../utils/remainingPlan';
import { actionsAsTicked, ownFridgeTimes, leftOutLine, riseWaitKey } from '../utils/lateShaping';
import { ovenTopWord } from '../utils/ovenWords';
import { buildBakeLine, lineDay, type LineRow, type LineGap, type LineSpellKind } from '../utils/bakeLine';
import Chevron, { Arrow, Tick } from './Chevron';
import { markJustTicked } from '../utils/calmMotion';
import StepCta from './StepCta';
import { stepPhoto } from '../utils/stepPhotos';
import { MIX_ADD_ID } from '../lib/localJournal';
import { directNeighbours, directStatus as directStatusOf, foldHost, foldStillDue as foldStillDueAt, buildPages, pageIndex, pageSteps, pageTitle, actionDoneLabel, foldDoneLabel, readyBeforeLead, isFridgeIn, isShaping, isMix, type DirectStatus, type GuidePage, type PageItem } from '../utils/directGuide';
import { Rail, Dot, Part, GUTTER } from './BakeLine';
import PageCover from './PageCover';
import { resolveArrival, nearestStep, type GuideArrival, type ArrivalOutcome } from '../utils/guideArrival';
import { formatClock, roundToQuarter, usReader, ukReader, fahrenheitFirst, ukOvenText } from '../utils/units';
import { withChillActions, chillOutTitle } from '../utils/chillBack';

interface BakeGuideProps extends WaterSettingsProps, CompletionActions {
  /** Round 61 (item 4): every Baking & serving step done, the button opens this bake's rating sheet. */
  onRate?: () => void;
  /** Round 118: a bake moved after the mix, from a missed take-out (page.tsx moveBakeAfterMix). */
  onMoveBake?: (bake: Date) => boolean;
  /** Round 46 (B): what Your plan's line reads besides the steps: the busy times and the preferment. */
  lineBlocks?: { from: Date; to: Date; label?: string }[];
  linePreferment?: { at: Date; name: string } | null;
  preparationMade?: boolean;
  /** The take-out after a busy time (round 31, item 3): "Take the dough out at 6:00pm, when you're free. It has 1 h to warm up before baking." */
  takeOutNote?: string;
  /** Cups and spoons instead of a scale (round 31, design pass B): Maestro gets the app's cups too. */
  measure?: 'scale' | 'noScale';
  onStarterFed?:(event:StarterEvent)=>void;
  /** A feed done at a time the baker gives (a late tap's "Done just now", or "Different time?"). */
  onStarterFedAt?:(event:StarterEvent,at:number)=>void;
  /** Round 72 (1): "I'm starting now" on the preview's first step; `done` records it the step's own way (a feed, a tick). */
  onStartNow?:(request:{kind:'preferment'|'mix'|'feed'|'other';plannedAt:number;event?:StarterEvent;done:()=>void})=>void;
  /** Round 53: the recorded feeds (amounts as done, the time given, the mix a late feed kept). */
  starterFeedRecords?:{plannedAt:number;actualAt:number;stated?:boolean;seed?:number;flour?:number;mixKept?:number}[];
  /** The mix done at a time the baker gives (round 26: a late tap's "Done just now"). */
  onMixDoneAt?:(at:number)=>void;
  /** Round 92 (2): "Not yet" on an overdue preferment, mix or feed: the Recipe's own "Not yet · Update plan". */
  onNotYet?:(request:{kind:'preferment'|'mix'|'feed';event?:StarterEvent})=>void;
  /** Round 102: the one way in. Every entry the page knows (Home's card and rows, a resumed bake, a section opened, a
   *  step picked: "Start now", a row of the other section) arrives as one object naming the section and the step (the
   *  named one, else the due step). It is consumed once, by the guide showing that section (`resolveArrival`); it replaced
   *  `openMixRequest`, `openAtRequest` and `prepEntry`. */
  arrival?: GuideArrival | null;
  /** The arrival was consumed (opened, kept or ignored): the page drops it. */
  onArrived?: (n: number) => void;
  /** Undoing a feed's tick (a tap recorded no time of its own). */
  onStarterUnfed?:(event:StarterEvent)=>void;
  /** Times of starter feeds already confirmed (planned and actual): their steps read as done. */
  starterFedTimes?:number[];
  mixingMade?:boolean;
  /** Round 112 (C4): the mix, or the poolish or biga, was recorded by answering the late question, not by a tick. */
  mixAnswered?:boolean;prefAnswered?:boolean;
  onMixComplete?:(done:boolean)=>void;
  /** Round 122: "Yes, started" while the mix's own time runs: the mix is under way from the plan's time, not finished. */
  /** With a time: "Have you started the dough?", a time typed (round 127: 8:30pm read "Done at 9:06pm"). */
  onMixStarted?:(at?:number)=>void;
  onPreparationComplete?: (done:boolean)=>void;
  afterSteps?: React.ReactNode;
  onBackToRecipe?: () => void;
  /** The overview's bottom bar goes back one section (Shopping list before Preparation, Preparation before Baking). */
  backSection?: { label: string; onClick: () => void };
  /** Preparation: true while the summary of steps is shown (no step open). */
  onOverviewChange?: (overview: boolean) => void;
  onBakedChange?: (done:boolean)=>void;
  completionEnabled?: boolean;
  progressTarget?: HTMLElement|null;
  schedule: ScheduleResult;
  mixerType: MixerType;
  styleKey: string;
  kitchenTemp: number;
  mixingBatches?: number;
  mixerCapacityG?: number;
  onMixingBatchesChange?: (count: number) => void;
  fridgeTemp?: number;
  waterSource?: WaterSource;
  onWaterSourceChange?: (source: WaterSource) => void;
  numItems: number;
  prefermentType?: string;
  oil: number;
  hydration: number;
  ovenType?: string;
  ovenConstruction?: 'tabletop' | 'masonry' | 'home' | 'micro';
  prefStartTime?: Date | null;
  feedTime?: Date | null;
  starterEvents?: StarterEvent[];
  feed2Time?: Date | null;
  fridgeOutTime?: Date | null;
  starterState?: 'rt_fed' | 'fridge_unfed' | 'fridge_fed';
  starterMature?: boolean;
  starterHasRye?: boolean;
  usingPeak2?: boolean;
  planningMode?: 'last_fed' | 'know_peak';
  feedRatio?: 1 | 2 | 4 | 5 | 10;
  starterLocation?: 'rt' | 'fridge';
  /** Round 106: the levain % factor of the room-temperature bulk (starterBulkFactor), to tell a bulk cut short. */
  levainBulkFactor?: number;
  units?: UnitSystem;
  locale?: string;
  onNavigateToPizzaParty?: () => void;
  pizzaActionLabel?: string;
  /** Pizzas are already chosen for this bake. */
  pizzasChosen?: boolean;
  onNavigateToFillings?: () => void;
  fillingsActionLabel?: string;
  onPrepareFillings?: () => void;
  simpleMode?: boolean;
  /** Round 71 (6): a Simple pizza in the assumed home oven: the preheat step's one quiet way to Customize. */
  addSeeds?: boolean;
  phase?: 'preparation' | 'cooking';
  active?: boolean;
  /** Preparation reports the step the clock says the baker is on, or the next one, so the bar names the same step. */
  onClockStep?: (step: { kind: 'now' | 'next'; title: string; at: number; cooking?: boolean; done?: number[];
    /** Round 70 (A): the guide is a preview (its first step not due yet, nothing ticked). */
    preview?: boolean;
    /** Round 46 (D3): the marked step is something to do (a wait is not); the next thing to do after now. */
    action?: boolean; nextAction?: { title: string; at: number; exact?: boolean; cooking?: boolean } | null;
    /** Round 55: when each ticked step was ticked, by its planned time (an early take-out says "out since 5:40pm"). */
    tickedAt?: Record<string, number>;
    /** Round 78: the green line's time on the step being read in Preparation (null: none), so the bar never says "Next"
     *  with another time on the same screen. */
    /** Round 114: the page open in this section. */ read?: { title: string; at: number; cooking: boolean; done: boolean } } | null) => void;
  /** Round 102: with a step, the section opens on it (the page issues the arrival). */
  onNavigateToCooking?: (step?: number) => void;
  /** Round 114: the strip under each step's photo, the bake's name under its title, a note above its content (the plan
   *  that starts now), another bake's due step, and the toppings' row of "All steps". */
  strip?: ReactNode; bakeName?: string; headNote?: ReactNode; /** Round 156: the dough or balls back in the fridge, on the oven's pages too. */ backNote?: ReactNode; /** Baking & serving's way to the toppings, under the title (round 145: it stood above the photo). */ sectionLink?: ReactNode;
  /** Round 124: hours the balls were out before they went back in the fridge for a later bake. */
  ballsUsedH?: number;
  otherBakeDue?: { name: string; line: string; onOpen: () => void } | null;
  toppingsRow?: { title: string; line: string; done: boolean; onPick: () => void };
  /** Round 60 (b): the number of rows Preparation's list shows (its steps and the oven's two), for Your plan. */
  onStepCount?: (n: number) => void;
  /** Round 60 (d): extra facts for Maestro (the flour's water range, a typed yeast amount against the calculated one). */
  maestroFacts?: string;
  onNavigateToPreparation?: (step?: number) => void;
  recipe?: import('../utils').RecipeResult | null;
  /** Round pizzas: the diameter the baker chose with the quantity, in cm. */
  pizzaDiameterCm?: number;
  /** Round 125: the pizzas really baked (chosen, on the bake's day); the balls keep `numItems`. */
  bakeCount?: number;
  /** Round 63 (item 9): the starter check's way to the existing Adjust timing ("Still rising" / "Already falling"). */
  onStarterCheck?: () => void;
  /** Round 118 (2): a dough never put in the fridge, its fermentation by now as a share of the plan's (lateShaping.ts). */
  leftOut?: (spell: 1 | 2, now: number) => number;
  /** Round 118 (1): the shaping or the fridge was off the plan: the line, and the planned times it was read at. */
  shapingNote?: { text: string; planned: number[] } | null;
  /** Round 63 (item 5): the tray size the dough was sized from (cm). */
  trayCm?: readonly [number, number] | null;
  /** The bake these ticks belong to (its journal id): ticks follow the bake, not a schedule snapshot,
   *  so a shifted plan or a switch to another bake and back keeps them (17 Nov 2026 retention round 2). */
  progressScope?: string | null;
  /** When the mix / the preferment was recorded, and how to change it (shown on its step). */
  mixDoneAt?: number | null;
  /** The oven's own heating time, in minutes. */
  ovenHeatMin?: number;
  mixNowClash?: () => string | null;
  onOtherBake?: () => void;
  /** The balls were out and go back in the fridge, as the head note says: the fridge is not asked about again (round 130). */
  ballsGoBack?: boolean;
  /** Round 150: "Starter ready ~4–10pm", as Key times say it. */
  starterReady?: string | null;
  /** Whether `onMoveBake` would take this time (round 130): a button is offered only for one it takes. */
  canMoveBake?: (bake: Date) => boolean;
  prefDoneAt?: number | null;
  /** Whether the baker gave that time ("Different time?"); a tap shows "Done" with no time (18 Nov 2026 retention round 4). */
  mixDoneStated?: boolean;
  /** Round 104: the baker said they are starting the mix: the step reads "Started" and stays Now (not done). */
  mixStarted?: boolean;
  /** Round 110 (1.2): the poolish or biga was started from the rescue card: under way, not done. */
  prefStarted?: boolean;
  /** Round 104: "Not yet" is being answered by the page's card: the step does not ask again under it. */
  lateAnswering?: boolean;
  prefDoneStated?: boolean;
  /** Pizzas baked one after another: when the last comes out, for the bake step's time ("7:30–9:00pm"). */
  bakeEnd?: Date | null;
  /** Another live bake in the same oven comes out after this one's preheat would start (sharedOvenFor): the
   *  preheat step is "Bring the oven back to 250 °C after the campagne", timed when it comes out. */
  sharedOven?: { at: number; after: string } | null;
  /** Another live sourdough bake builds its levain from the same feed (sharedStarterFeedFor, round 7 B5): the
   *  pre-mix feed is sized for both and says so once ("Feed 1:2:2 for both bakes · 180 g: …"). */
  sharedStarterFeed?: { at: number; seed: number; flour: number; water: number; ratio: number; jarNeed?: { mid: number; max: number }; dests?: StarterDestination[] } | null;
  /** Round 66: the jar follows another bake until its mix (jarHandoverFor): its feeds before then, with that bake's amounts. */
  jarSteps?: { before: number; need: { mid: number; max: number } } | null;
  /** Round 157: the grams of each feed of this bake's own chain (feedBuild). */
  feedGrams?: (at: number) => FeedGrams | undefined;
  /** Round 107: when another live sourdough bake's plan has the jar out of the fridge (jarOutSpans). */
  jarOut?: readonly { name: string; from: number; until: number }[] | null;
  onMixTimeChange?: (at: number) => void;
  onPrefTimeChange?: (at: number) => void;
  /** Bake again: the note from the bake this one repeats, shown on the oven steps ("Last time: …"). */
  previousNote?: string;
  /** Round 101 (4): the choices were edited and the recipe is not updated yet: the plan on screen is not the bake's. */
  planUnaccepted?: boolean;
  /** Round 78: the plan's summary (Adjust timing, Add to my calendar, the clash line), at the top of "All steps". */
  sheetSummary?: ReactNode;
  /** Round 78: the plan's range ("Sat 9:45am → Sun 11:30am"), the sheet's start line once the bake is under way. */
  prepRangeText?: string;
}

// ── Design tokens ────────────────────────────────────
// Ingredient order in the bowl for a batch (unknown keys last).
const BATCH_ORDER = ['flour','water','milk','eggs','preferment','starter','yeast','salt','sugar','oil','butter'];

const D = {
  char: '#2B2420', ash: '#3D3530', cream: '#F0EBE0',
  terra: '#6B4423', gold: '#9C8248', sage: '#526446',
  smoke: '#6D625C', border: '#E8E0D5', warm: '#FDFBF7',
};

// ── Section sub-component ────────────────────────────
/** Round 82: a heading a page of several steps says once ("What to do" over its first part only). */
const SaidHeadingCtx = createContext<string | null>(null);
/** Round 114: the headings the layout now says by itself: kept for screen readers only. */
const QUIET_HEADINGS: ReadonlySet<string> = new Set(['What to do', 'Que faire', 'Use now', 'À incorporer']);
function Section({ icon, title, children }: {
  icon: string | null; title: string; children: React.ReactNode;
}) {
  const said = useContext(SaidHeadingCtx);
  const quiet = QUIET_HEADINGS.has(title);
  // Round 84: a trimmed list can be empty; its heading goes with it.
  if (isValidElement(children) && children.type === Bullets && !((children.props as { items: unknown[] }).items ?? []).filter(Boolean).length) return null;
  return (
    <div style={{ marginTop: quiet ? 4 : 16 }}>
      <div hidden={said === title} className={quiet ? 'bh-visually-hidden' : undefined} style={quiet ? { display: said === title ? 'none' : undefined } : {
        fontSize: '18px', fontWeight: 600, color: D.char,
        fontFamily: 'var(--font-ui)', marginBottom: '8px',
        display: said === title ? 'none' : 'flex', alignItems: 'center', gap: '4px',
      }}>
        {icon && <span>{icon}</span>}{title}
      </div>
      <div className="bh-guide-text" style={{ color: D.char, fontFamily: 'var(--font-ui)' }}>
        {children}
      </div>
    </div>
  );
}

/** Round 114: only what is weighed, timed or heated is bold in an instruction, each kept on one line. */
const FIGURE_RE = /((?:≈\s?)?\d[\d.,\u00a0\u202f]*(?:\s?[¼½¾⅛⅓⅔⅜⅝⅞])?(?:(?:\s?[–-]\s?|[\s\u00a0]à[\s\u00a0])\d[\d.,]*)?[\s\u00a0\u202f]?(?:kg|g|ml|cl|oz|lb|fl oz|min|h|°C|°F|cm|mm|inches|in|tsp|tbsp)(?![\wÀ-ÿ])(?:[\s\u00a0]\d{1,2}(?![\d:h]))?|\d{1,2}(?::\d{2})?(?:am|pm)|\d{1,2}h\d{2})/g;
export function figures(text: string): React.ReactNode {
  const parts = text.split(FIGURE_RE);
  return parts.length < 2 ? text : parts.map((part, i) => i % 2 ? <strong key={i} style={{ whiteSpace: 'nowrap' }}>{part}</strong> : part);
}
const sentence = (text: string) => { const v = text.trim(); return !v ? '' : v[0].toUpperCase() + v.slice(1) + (/[.!?:…)]$/.test(v) ? '' : '.'); };

/** Round 114: what goes into the bowl, as large figures in two columns: the amount, its name, one line of detail. */
export interface AmountRow { key: string; value: string; name: string; detail?: React.ReactNode; wide?: boolean }
export function Amounts({ rows }: { rows: AmountRow[] }) {
  return <dl className="bh-amounts" data-step-amounts>{rows.map(given => {
    // "258 g (≈ 2 cups)": the volume is the detail line.
    // "2 ⅜ tsp table salt · 14 g": so are the salt's kind and grams (round 117: cut off at 390 px, "· 14").
    const vol = /^(.*?) \((.*)\)$/.exec(given.value) ?? /^(.*?(?:tsp|c\. à café)) (?:de )?((?:table salt|sel fin) · .*)$/.exec(given.value);
    const row = vol ? { ...given, value: vol[1], detail: <>{vol[2]}{given.detail && <> · {given.detail}</>}</> } : given;
    const m = /^([≈\s\d.,\u00a0\u202f¼½¾⅛⅓⅔⅜⅝⅞–-]+)(\D.*)?$/.exec(row.value);
    return <div key={row.key} data-amount={row.key} data-wide={row.wide || undefined}>
      <dd className="bh-amount">{m ? <>{m[1].trim()}{m[2] && <span className="bh-amount-unit">{'\u00a0'}{m[2].trim()}</span>}</> : row.value}</dd>
      <dt>{row.name}</dt>
      {row.detail && <dd className="bh-amount-detail">{row.detail}</dd>}
    </div>; })}</dl>;
}

// ── Bullet list ──────────────────────────────────────
function Bullets({ items }: { items: (string | React.ReactNode)[] }) {
  const simple = useContext(SimpleModeCtx);
  const weightText = useWeightText();
  if (simple) {
    items = items.filter(it => typeof it !== 'string' || !JARGON_RE.test(it));
  }
  items = items.map(it => typeof it === 'string' ? weightText(it) : it);
  if (items.length === 0) return null;
  return (
    <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '4px' }}>
      {items.map((item, i) => (
        <li key={i} style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
          <span style={{ color: D.terra, flexShrink: 0, marginTop: '.1rem' }}>·</span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

// ── Numbered steps ───────────────────────────────────

// Simple-mode content gate: Simple bakers asked for "very easy" — the same
// steps, minus technique jargon (windowpane, pumpkin, bassinage, autolyse).
// Context (not a module flag) because Simple and Custom layouts can both
// keep a BakeGuide mounted at once with different modes.
const SimpleModeCtx = createContext(false);
/** Round 70 (A, owner): the guide before its first step is due is a preview: every step readable, nothing to tick. */
const GuidePreviewCtx = createContext(false);
/** A first line every step list of a section starts with (round 9 nit: the shaping step after a fridge spell
 *  says to take the dough out first, whichever list the style shows). */
const StepsLeadCtx = createContext<{ bold: string; note: string } | null>(null);
// The baker's unit system, so every weight a step or tip writes in grams reads
// in ounces for imperial bakers (weights under 6 g stay in grams).
const UnitsCtx = createContext<UnitSystem>('metric');
// Whether the plan has a cold stage: fridge questions stay out of plans without one.
const PlanHasFridgeCtx = createContext(true);
/** Maestro's bake facts for every step's "Ask about this step" line (round 27, H3). */
type MaestroBase = { styleKey: string; kitchenTemp: number; prefermentType?: string; locale: string; ovenType?: string; recipeContext?: string };
const MaestroCtx = createContext<MaestroBase | null>(null);
/** The step's own question id and title, set by its tips (StepExtras) when it has them. */
type AskSpec = { id: string; title: string };
const AskSlotCtx = createContext<((spec: AskSpec) => void) | null>(null);
/** Round 42 (1): the open step's footer, one row of quiet chips (Why · Tips · Ask), one panel open at a time. The step's
 *  "Why?" list (Steps) and its tips (StepExtras) stay where they are, hidden until their chip opens them; each registers
 *  that it has content, so a chip shows only for a step that has some. Outside a step card they keep their disclosure. */
type FooterKind = 'why' | 'tips';
type StepFooter = { panel: FooterKind | 'ask' | null; reg: (kind: FooterKind) => () => void; setTipsName: (name: string) => void };
const StepFooterCtx = createContext<StepFooter | null>(null);
/** A quiet outlined chip, 44 px, aria-pressed; on: cream fill and a brown border (round 41's view chips). */
export function QuietChip({ on, label, name, onTap, data }: { on: boolean; label: string; name?: string; onTap: () => void; data?: string }) {
  return <button type="button" data-footer-chip={data} aria-pressed={on} aria-label={name} onClick={onTap}
    className="bh-act" data-on={on || undefined}>{label}<Chevron up={on}/></button>;
}
/** Round 63 (item 9): under the starter's readiness signs, three plain choices. Ready only says to go on as planned (the
 *  step is never ticked for the baker); Still rising and Already falling open the existing Adjust timing. */
/** Round 84 (D10, owner): the last feed before mixing keeps the readiness decision in view, one short action per state, no
 *  fixed hours. Sources: The Perfect Loaf, "Sourdough starter maintenance" (growth continues for hours after the first rise;
 *  use it "at its peak ripeness or shortly thereafter"; a levain just starting to collapse can still be mixed; one that has
 *  "gone way too far … needs a refreshment") and King Arthur Baking, "Ripe sourdough starter" (risen, beginning to sag:
 *  time to mix; still rising: not yet ripe). */
export function StarterStates({ fr }: { fr: boolean }) {
  const rows = fr ? [['Monte encore :', 'attendez, puis vérifiez à nouveau.'], ['À son pic :', 'pétrissez.'], ['Commence à redescendre :', 'à peine, vous pouvez encore pétrir ; s’il est bien retombé, rafraîchissez-le à nouveau.']]
    : [['Still rising:', 'wait, then check again.'], ['At its peak:', 'start the dough.'], ['Already falling:', 'if it has only just begun, you can still start the dough; if it has fallen well back, feed it again.']];
  return <ul data-starter-states style={{ margin: '8px 0 4px', padding: 0, listStyle: 'none', display: 'grid', gap: 4, fontSize: 15, lineHeight: 1.45 }}>
    {rows.map(([state, action]) => <li key={state}><strong style={{ color: D.char }}>{state}</strong> {action}</li>)}
  </ul>;
}
export function StarterCheck({ fr, onFedAgain, onRising, feed, late = false }: { fr: boolean; onFedAgain: () => void; onRising?: () => void; /** Round 127 (Nadia): what to feed it, in words. */ feed?: string; /** The mix's planned time has passed. */ late?: boolean }) {
  // Round 110 (2.4): each answer is given in place, in the words of the readiness signs above (`StarterStates`). "Still
  // rising" and "Already falling" opened the bake-time page, which read "No complete plan found" for a plan that had not
  // changed; round 120 (A2): under
  // "Already falling" the one link says it was fed again, and the plan follows that feed ("Adjust the plan" answered that
  // the old plan still fits).
  const [answer, setAnswer] = useState<'ready' | 'rising' | 'falling' | null>(null);
  const chip = (on: boolean): React.CSSProperties => ({ minHeight: 44, padding: '0 6px', borderRadius: 12, border: on ? '1.5px solid var(--terra)' : '1px solid var(--border)', background: on ? 'var(--cream)' : 'var(--paper)', color: 'var(--char)', font: 'inherit', fontSize: 14, fontWeight: on ? 600 : 500, cursor: 'pointer' });
  const line = answer === 'ready' ? late ? (fr ? 'Pétrissez maintenant\u00a0: les horaires suivront.' : 'Start the dough now: the times will follow.') : (fr ? 'Pétrissez à l’heure prévue.' : 'Start the dough at the planned time.')
    : answer === 'rising' ? (fr ? 'Attendez une heure, puis vérifiez à nouveau. Pétrissez quand il est prêt\u00a0: les horaires suivront.' : 'Give it an hour, then check again. Start the dough when it is ready: the times will follow.')
    : answer === 'falling' ? (fr ? 'Retombe à peine\u00a0? Pétrissez maintenant. Plat ou bien retombé\u00a0? Rafraîchissez-le à nouveau' : 'Only just falling? Start the dough now. Flat, or well back? Feed it again') + (feed ? `${fr ? '\u00a0' : ''}: ${feed}.` : '.') : null;
  return <div data-starter-check style={{ margin: '4px 0 12px' }}>
    <div role="group" aria-label={fr ? 'Où en est votre levain ?' : 'How is your starter?'} style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6 }}>
      <button type="button" data-starter-check-ready aria-pressed={answer === 'ready'} style={chip(answer === 'ready')} onClick={() => setAnswer('ready')}>{fr ? 'Prêt' : 'Ready'}</button>
      <button type="button" data-starter-check-rising aria-pressed={answer === 'rising'} style={chip(answer === 'rising')} onClick={() => { setAnswer('rising'); onRising?.(); }}>{fr ? 'Monte encore' : 'Still rising'}</button>
      <button type="button" data-starter-check-falling aria-pressed={answer === 'falling'} style={chip(answer === 'falling')} onClick={() => setAnswer('falling')}>{fr ? 'Plat ou retombé' : 'Flat or falling'}</button>
    </div>
    {line && <p role="status" data-starter-check-answer={answer ?? undefined} style={{ margin: '6px 0 0', fontSize: 14, color: 'var(--ash)' }}>{line}
      {answer === 'falling' && <>{' '}<button type="button" data-starter-fed-again onClick={onFedAgain} style={{ minHeight: 44, padding: '0 2px', border: 0, background: 'transparent', font: 'inherit', color: 'var(--terra)', cursor: 'pointer' }}>{fr ? 'C’est fait, rafraîchi à l’instant' : 'I’ve just fed it again'}</button></>}</p>}
  </div>;
}
function useWeightText() {
  const units = useContext(UnitsCtx);
  const locale = useLocale();
  // Round 48 (4): °F first for an American reader; fan and gas mark beside an oven's °C for a British one.
  return (text: string) => {
    let out = guideWeightText(text, units, locale);
    // Round 61 (item 17): an imperial reader's lone °C and centimetres, an American reader's words ("center").
    if (locale !== 'fr' && units === 'imperial') out = imperialRunningText(out);
    out = usEnglish(out, locale);
    // Round 107: every guide line names the oven's top heat for its reader (it was the bake steps and the FAQ only).
    if (locale !== 'fr') out = ovenTopWord(out);
    if (locale !== 'fr' && (units === 'imperial' || usReader())) out = fahrenheitFirst(out);
    if (locale !== 'fr' && units === 'metric' && ukReader()) out = ukOvenText(out);
    return out;
  };
}
// One autolyse, one number. The schedule reserves AUTOLYSE_MIN between the
// initial and the final mix (see autolyseMinFor), so this copy must read from
// the same constant — it used to say 20 while nothing reserved any time at
// all, which is two encodings of one fact and the plan winning by silence.
const AUTOLYSE_NOTE = {
  en: 'autolyse — gluten forms without kneading',
  fr: 'autolyse — le gluten se forme sans pétrir',
};

const JARGON_RE = /windowpane|membrane|pumpkin|citrouille|bassinage|autolyse|\bFDT\b|\bDDT\b|\bTFP\b/i;
const SIMPLE_HIDDEN_TERMS = new Set(['windowpane', 'pumpkin', 'bassinage', 'autolyse', 'fdt']);
function easyBold(s: string): string {
  return s
    .replace(/Speed 2 until pumpkin shape forms/, 'Speed 2 until the dough gathers into a smooth ball')
    .replace(/Vitesse 2 jusqu\u2019\u00e0 la forme de citrouille/, 'Vitesse 2 jusqu\u2019\u00e0 une boule lisse qui se d\u00e9colle de la cuve')
    .replace(/Once pumpkin is stable \u2014 /, '')
    .replace(/Citrouille stable \u2014 /, '');
}

type StepItem = { bold: string; note: string; ask?: [string, string][] };
function Steps({ items, plain = false }: { items: StepItem[]; /** Round 143: signs to check before the steps, unnumbered (two lists both began at 1). */ plain?: boolean }) {
  const simple = useContext(SimpleModeCtx);
  const weightText = useWeightText();
  const lead = useContext(StepsLeadCtx);
  items = (lead ? [lead, ...items] : items).filter(it => it.bold !== '').map(it => ({ bold: weightText(it.bold), note: weightText(it.note), ask: (it as StepItem).ask }));
  if (simple) {
    items = items.map(it => ({
      bold: easyBold(it.bold),
      note: JARGON_RE.test(it.note) ? '' : it.note,
      ask: it.ask,
    }));
  }
  // Round 84: no "Why" chip. A reason is a clause of the line it explains (its note); a note that was not a reason is gone.
  return (<>
    <ol className="bh-guide-steps bh-guide-text">
      {items.map((item, i) => (
        <li key={i}>
          {!plain && <span className="bh-guide-n">{i + 1}</span>}
          <span>
            {figures(item.note ? sentence(item.bold) : item.bold)}
            {item.note && <span className="bh-guide-note"> {figures(sentence(item.note))}</span>}
            {/* Round 68 (05): a decision step leads with its question, each answer under it. */}
            {item.ask?.map(([q, a], k) => <span key={k} data-step-ask-line style={{ display: 'block', marginTop: k ? 4 : 2, color: D.char }}><span style={{ fontWeight: 600 }}>{q}</span> {a}</span>)}
          </span>
        </li>
      ))}
    </ol>
  </>);
}

// ── Pumpkin shape SVG (spiral mixer) ────────────────
function PumpkinSVG() {
  return null;
}

// ── Sparkle SVG — marks AI-powered learn links ───────
function SparkleSVG() {
  return (
    <svg viewBox="0 0 12 12" width={10} height={10} fill="none"
      stroke="currentColor" strokeWidth="1.3"
      strokeLinecap="round" strokeLinejoin="round"
      style={{ display: 'inline', marginRight: 4, verticalAlign: 'middle' }}>
      <path d="M6 1v2M6 9v2M1 6h2M9 6h2M2.4 2.4l1.4 1.4M8.2 8.2l1.4 1.4M2.4 9.6l1.4-1.4M8.2 3.8l1.4-1.4"/>
    </svg>
  );
}

// ── Pill tag ─────────────────────────────────────────
function Pill({ label, color }: { label: string; color?: string }) {
  return (
    <span style={{
      display: 'inline-block',
      background: color ? `${color}18` : '#F0EBE020',
      border: `1px solid ${color ?? D.border}40`,
      borderRadius: '20px',
      padding: '.15rem 8px',
      fontSize: '11px',
      fontFamily: 'var(--font-ui)',
      color: color ?? D.smoke,
      marginLeft: '.5rem',
    }}>{label}</span>
  );
}

// Each step registers its start, so a step's shown duration can end where the
// next step begins (rounding and handling time otherwise leave 5–15 min gaps).
type StepTimes = { times: Map<number, number>; bump: () => void };
const StepTimesCtx = createContext<StepTimes | null>(null);
/** Round 46 (B): Preparation is one progression on Your plan's rail. Each step's row, the gap after it (where the
 *  dough is, in words) and the day header come from the same model as Your plan (`buildBakeLine`). */
interface PrepLineInfo { row: LineRow; gap: LineGap | null; before: LineSpellKind | null; day?: string; nowNote?: string;
  /** Round 50 (3): a finished day (every step before the step the bar names, on an earlier day) folds under its header. */
  dayFold?: { first: boolean; count: number; open: boolean; toggle: () => void } }
const PrepLineCtx = createContext<Map<number, PrepLineInfo> | null>(null);
/** Round 78 (owner, 19 Dec 2026): Preparation is a direct guide. One step fills the page: a status line ("Preview", "Now",
 *  "Ahead", "Done", else no word) with "All steps ›" beside it, the title, its day and time, the step's own content, then
 *  the way back to the due step when reading another and one green line naming the next outstanding timed action. */
interface DirectInfo { status: DirectStatus; onAllSteps: (opener: HTMLElement) => void; after?: ReactNode;
  /** Round 114: the page's photo (its first action's, or the fold's), its strip and the bake it belongs to. */
  photo?: string | null; strip?: ReactNode; bakeName?: string; back?: ReactNode;
  /** Round 114: where this card's completion control goes: the bottom bar's button (`done`), its "Done · Undo" line (`undo`),
   *  or the end of the step for one that is ahead (`early`). Null while the bar has not mounted; absent: no control. */
  control?: { place: 'done' | 'undo'; host: HTMLElement | null; now: boolean } | { place: 'early' };
  /** Round 82: a page of several steps (one kitchen visit). `head`: this card opens the page and names it (the page's
   *  title, its first action's time and the actions' length); false: a later part of the page (no head). Absent: the
   *  card is the page, as before. */
  head?: { title: string; time?: Date; duration?: number | null; exact?: boolean } | false;
  /** Round 82: this card is one part of a page of several: its own line (time and title, h3) and, for an action, its own
   *  named completion control (`doneLabel`). A wait has no control: its content is the readiness of the next action. */
  part?: 'action' | 'wait';
  /** Round 122: this half's time when a late shaping moved it (the card's own time stays its key). */
  partTime?: Date;
  /** Round 127 (Paul: shaped at 6:55pm, "18h00 Façonner le pain" under it): a recorded time, to the minute. */
  partExact?: boolean;
  doneLabel?: { todo: string; done: string };
  /** Round 82: one Tips / Ask row for the whole page, on its last part (`chips`), the panels shared (`footer`). */
  footer?: PageFooter; chips?: boolean;
  /** Round 82: a readiness sign moved here from the rise before this action ("Before shaping: …"). */
  before?: ReactNode;
  /** Round 82: a heading an earlier part of the page already shows ("What to do"): not repeated. */
  saidHeading?: string }
/** Round 82: the Tips / Ask state of a page of several cards (one row of chips for the page). */
type PageFooter = StepFooter & { setPanel: (update: (p: 'why' | 'tips' | 'ask' | null) => 'why' | 'tips' | 'ask' | null) => void; counts: { why: number; tips: number }; tipsName: string };
function usePageFooter(): PageFooter {
  const [panel, setPanel] = useState<'why' | 'tips' | 'ask' | null>(null);
  const [counts, setCounts] = useState({ why: 0, tips: 0 });
  const [tipsName, setTipsName] = useState('');
  const reg = useCallback((kind: FooterKind) => { setCounts(c => ({ ...c, [kind]: c[kind] + 1 })); return () => setCounts(c => ({ ...c, [kind]: c[kind] - 1 })); }, []);
  return useMemo(() => ({ panel, setPanel, counts, tipsName, reg, setTipsName }), [panel, counts, tipsName, reg]);
}
export const directStatusWord = (status: DirectStatus, fr: boolean): string => status === 'preview' ? (fr ? 'Aperçu' : 'Preview')
  : status === 'now' ? (fr ? 'Maintenant' : 'Now') : status === 'ahead' ? (fr ? 'En avance' : 'Ahead') : status === 'done' ? (fr ? 'Fait' : 'Done') : '';
/** The wall clock, read where the guide renders its marks (the guide re-renders each minute). */
const clockNow = () => Date.now();
// Round 50 (4): a tick this long before the step's time asks once first.
const EARLY_TICK_ASK_MS = 30 * 60000;
/** Round 114: how far ahead a step can be ticked (a baker ahead of the plan, never tomorrow's take-out). */
const EARLY_REACH_MS = 3 * 3600000;
/** Round 60 (a): the bar's button jumps to a step from an hour before it; earlier it is the section's forward. */
export const PREP_JUMP_AHEAD_MS = 60 * 60000;
/** Round 61 (item 10): an unticked fold is no longer "now" an hour after its time. */
export const FOLD_LATE_MS = 60 * 60000;
function earlyTickLine(at: number, now: number, locale: string): string {
  const fr = locale === 'fr';
  const d = new Date(Math.round(at / 900000) * 900000);
  const when = d.toDateString() === new Date(now).toDateString() ? formatClock(d, locale) : `${d.toLocaleDateString(fr ? 'fr-FR' : enDateTag(), { weekday: 'short' })} ${formatClock(d, locale)}`;
  return fr ? `Pas encore (${when}). Cocher quand même ?` : `Not yet (${when}). Tick anyway?`;
}
/** Round 81 (coordinator: the step's time said twice, "Fri 6:45pm · 45 min" then "Not yet: at Fri 6:45pm, in 24 h 15"):
 *  a step more than 30 min ahead says only how long until it, on its own time line ("Fri 6:45pm · 45 min · in 24 h 15"
 *  / « ven. 18h45 · 45 min · dans 24 h 15 »). Due or past, nothing: the status word says Now or Done. */
function notYetIn(at: number, now: number, locale: string): string {
  // Round 48 (4): to the plan's quarter grid. Round 55 (Sydney: "2 h 10" on the bar, "in 2 h 15" here): the bar's count,
  // to the step's quarter-hour time, by 5 min.
  const d = new Date(Math.round(at / 900000) * 900000);
  const left = formatCountdown(Math.max(300000, Math.round((+d - now) / 300000) * 300000) / 3600000, locale);
  // Round 108 (Priya: "· in 1 / h" broke before the unit): the count never breaks inside.
  const whole = left.replace(/ /g, '\u00a0');
  return locale === 'fr' ? `dans\u00a0${whole}` : `in\u00a0${whole}`;
}
function useStepTimes(): StepTimes {
  const [, setVersion] = useState(0);
  const ref = useRef<StepTimes | null>(null);
  if (!ref.current) ref.current = { times: new Map(), bump: () => setVersion(v => v + 1) };
  return ref.current;
}
// Snap to the next step's start when the two are within 20 min; a larger gap is
// a real break or a parallel step, so the step keeps its own duration.
/** A wait never starts before the work it follows ends: past its quarter hour by five minutes or more, to five minutes. */
function waitFrom(time: Date): Date { const q = roundToQuarter(time); return +time - +q >= 4.5 * 60000 ? new Date(Math.ceil(+time / 300000) * 300000) : q; }
function shownDuration(number: number, time: Date | undefined, duration: number | null | undefined, ctx: StepTimes | null) {
  if (!duration || !time || !ctx) return duration;
  const next = ctx.times.get(number + 1);
  if (next === undefined) return duration;
  // Round 67 (03): the gap between the two times as shown (each on the quarter hour), so a card ends where the next one
  // starts: "1:30pm · 45 min" before a rise shown at 2:15pm (the rise's unrounded 2:18pm gave "50 min", ending after it).
  const gapH = (Math.round(next / 900000) - Math.round(+time / 900000)) / 4;
  // Round 125 (Marc, Tom: 20 min of kneading in a step of "15 min", the rise already begun): never less than the work, to 5 min.
  if (gapH > 0 && duration - gapH > 4.5 / 60 && duration - gapH <= 20 / 60) return Math.ceil(duration * 12 - 1e-6) / 12;
  return gapH > 0 && Math.abs(gapH - duration) <= 20 / 60 ? gapH : duration;
}

// A recorded time, changed where it is shown (the strip above Preparation said it a second time).
// "Different time?" on a tap recorded at the plan's time opens on now, to 5 minutes (round 23, item 8: it opened on the
// planned time, which the baker had just said was not when they did it); a time the baker gave opens on itself.
function DoneTimeEditor({at,fr,stated,finish=false,onChange}:{/** Round 151 (Camille: 5:55pm, the starter's time, was read as the end of the kneading): which moment is asked. */finish?:boolean;at:number;fr:boolean;stated:boolean;onChange:(at:number)=>void}){
  const [value,setValue]=useState<string|null>(null);
  const local=(ms:number)=>{const d=new Date(ms);d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,16);};
  const link={minHeight:44,padding:'10px 0',border:0,background:'transparent',font:'inherit',fontSize:15,fontWeight:500,color:D.terra,cursor:'pointer'} as const;
  if(value===null)return <p data-done-time style={{margin:'-8px 0 8px'}}><button type="button" style={link} onClick={()=>setValue(local(stated||Date.now()-at>3*3600000/* round 125: hours later it opens on the plan's day, not today */?at:Math.min(Date.now(),at)<Date.now()-5*60000?Math.floor(Date.now()/300000)*300000:Math.min(Date.now(),at)))}>{stated?(fr?'Modifier l’heure':'Change time'):(fr?'À une autre heure ?':'Different time?')}</button></p>;
  const parsed=+new Date(value),valid=!!value&&Number.isFinite(parsed);
  return <p data-done-time style={{display:'flex',flexWrap:'wrap',gap:8,alignItems:'center',margin:'-8px 0 8px'}}>
    {finish&&<span data-done-finish style={{flexBasis:'100%',fontSize:15,color:D.ash}}>{fr?'Fin du pétrissage\u00a0:':'Kneading finished at:'}</span>}
    <input type="datetime-local" aria-label={finish?(fr?'Fin du pétrissage':'Kneading finished at'):fr?'Heure réelle':'Actual time'} value={value} onChange={e=>setValue(e.target.value)} style={{minHeight:44}}/>
    <button type="button" disabled={!valid} style={{...SECONDARY_CTA,width:'auto',minHeight:44,padding:'8px 14px'}} onClick={()=>{if(parsed>Date.now())return;onChange(parsed);setValue(null);}}>{fr?'Enregistrer':'Set time'}</button>
    {valid&&parsed>Date.now()&&<FutureTimeNote fr={fr}/>}
  </p>;
}

/** Round 125 (Hanna: a time still to come, "Set time" did nothing): why it is not taken. */
function FutureTimeNote({fr}:{fr:boolean}){return <span role="status" data-future-time style={{flexBasis:'100%',fontSize:15,color:D.ash}}>{fr?'Cette heure est encore à venir\u00a0: vérifiez le jour.':'That time is still to come: check the day.'}</span>;}

/** A timed action tapped more than 15 minutes after its planned time: two plain buttons, no primary between them, and
 *  "Different time?" beside them (round 26, owner B1.2: a late tap can mean "I forgot to tick" or "I mixed late"; only
 *  the baker knows). "Done at 5:30pm (as planned)" keeps the plan; "Done just now · 6:10pm" records the tap's clock. */
/** `finishLeadMs` (the mix): "Done just now" means the mixing is finished at the tap (round 28, H1): the mix is recorded
 *  as started that long before, so the rise starts at the tap ("Finished mixing just now · 6:30pm"). */
/** Round 92 (2): `onNotYet` adds "Not yet" beside "Different time?" on the same line: the Recipe's "Not yet · Update plan"
 *  (Adjust timing for a preferment or a mix, the starter re-plan for a feed), so "I haven't started" is as near as Done. */
export function LateDoneChoice({fr,plannedAt,tappedAt,onPlanned,onAt,finishLeadMs,onNotYet,onTime=false}:{
  /** Round 113 (R6): the mix's planned time is not over: one answer, "Yes". */
  onTime?:boolean;fr:boolean;plannedAt:number;tappedAt:number;onPlanned:()=>void;onAt:(at:number)=>void;finishLeadMs?:number;onNotYet?:()=>void}){
  const locale=fr?'fr':'en';
  const [value,setValue]=useState<string|null>(null);
  const local=(ms:number)=>{const d=new Date(ms);d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,16);};
  const plain={...SECONDARY_CTA,width:'auto',minHeight:44,padding:'10px 14px',fontSize:15,color:'var(--char)'} as const;
  const link={minHeight:44,padding:'10px 0',border:0,background:'transparent',font:'inherit',fontSize:15,fontWeight:500,color:D.terra,cursor:'pointer'} as const;
  const parsed=value?+new Date(value):NaN,valid=!!value&&Number.isFinite(parsed);
  // Round 53: a feed or preferment done "just now" is recorded on the 5-minute grid the label shows (as "Different
  // time?" opens), so the step reads the time the button said.
  const five=(ms:number)=>Math.floor(ms/300000)*300000;
  const shownNow=finishLeadMs!==undefined?tappedAt:five(tappedAt);
  return <div data-late-done style={{display:'flex',flexWrap:'wrap',gap:8,alignItems:'center',margin:'-4px 0 12px'}}>
    <button type="button" data-late-planned style={plain} onClick={onPlanned}>{onTime?(fr?'Oui':'Yes'):finishLeadMs!==undefined?/* the planned time is when the mix starts, not when it is done */(fr?`Commencé à ${formatPlanClock(new Date(plannedAt),locale)}, comme prévu`:`Started at ${formatPlanClock(new Date(plannedAt),locale)}, as planned`):fr?`Fait à ${formatPlanClock(new Date(plannedAt),locale)} (comme prévu)`:`Done at ${formatPlanClock(new Date(plannedAt),locale)} (as planned)`}</button>
    {!onTime&&<button type="button" data-late-now style={plain} onClick={()=>{const now=clockNow(),grid=Math.floor(now/300000)*300000;onAt(finishLeadMs!==undefined?now-finishLeadMs:grid-shownNow<=300000?shownNow:grid);}}>{finishLeadMs!==undefined
      ?(fr?`Pétrissage terminé à l’instant · ${formatClock(new Date(tappedAt),locale)}`:`Finished mixing just now · ${formatClock(new Date(tappedAt),locale)}`)
      :(fr?`Fait à l’instant · ${formatClock(new Date(shownNow),locale)}`:`Done just now · ${formatClock(new Date(shownNow),locale)}`)}</button>}
    {value===null
      ?<span style={{display:'inline-flex',alignItems:'center',whiteSpace:'nowrap'}}><button type="button" style={link} onClick={()=>setValue(local(Date.now()-plannedAt>3*3600000?plannedAt:Math.floor(Date.now()/300000)*300000))}>{fr?'À une autre heure ?':'Different time?'}</button>
        {onNotYet&&<><span aria-hidden="true" style={{padding:'0 8px',color:D.smoke}}>·</span><button type="button" data-late-not-yet style={link} onClick={onNotYet}>{fr?'Pas encore':'Not yet'}</button></>}</span>
      :<>{/* Round 150 (Camille: the starter's time typed, read as the end of kneading): which moment is asked. */}<label style={{display:'flex',flexWrap:'wrap',alignItems:'center',gap:8,fontSize:15}}>{onTime?(fr?'Commencé à':'Started at'):finishLeadMs!==undefined?(fr?'Pétrissage terminé à':'Finished mixing at'):(fr?'Fait à':'Done at')} <input type="datetime-local" value={value} onChange={e=>setValue(e.target.value)} style={{minHeight:44}}/></label>
        <button type="button" disabled={!valid} style={plain} onClick={()=>{/* Round 125: "Have you mixed?" asks when it was done (5:35pm typed read "Done at 6:15pm"). */if(valid&&parsed<=Date.now())onAt(parsed-(onTime?0:finishLeadMs??0));}}>{fr?'Enregistrer':'Set time'}</button>{valid&&parsed>Date.now()&&<FutureTimeNote fr={fr}/>}</>}
  </div>;
}

// ── Step card ────────────────────────────────────────
function StepCard({
  number, displayNumber = number, icon, title, prefAsk, waitingStarter = false, mixNowClash, onOtherBake, mixUnanswered = false, previewStart = false, onStartNow, exactTime = false, time, duration, open, done, overview = false, onToggle, onDone, children, divRef, final = false, completeLabel, batchCompletion = false, preview = false, onReturnCurrent, onPrevious, onNext, hidden = false, stepPhase = 'preparation', after, previousLabel, nextLabel, passive = false, overviewNote, noteClosedOnly = false, mark, anchor = false, action, held = false, finishLeadH, started = false, lateMixAfterH, doneAt, doneStated = false, doneReplacesTime = false, onDoneTimeChange, until, onDoneAt, onNotYet, onLateStarted, folded = false, lateQuestion, direct, wait = false, quick = false, photo,
}: {
  number: number; displayNumber?: number; icon: React.ReactNode; title: string; overview?: boolean; totalSteps?: number;
  /** Round 114: the step's photo (`stepPhoto`), shown by the page it opens. */
  photo?: string | null;
  externalProgress?: boolean; hidden?: boolean; stepPhase?: 'preparation' | 'cooking'; previousLabel?: string; nextLabel?: string;
  time?: Date; duration?: number | null; accent?: string; passive?: boolean; overviewNote?: React.ReactNode;
  /** The overview note repeats what the open step lists (the fold times): shown on the collapsed row only (round 42, 1). */
  noteClosedOnly?: boolean;
  /** The step the clock says the baker is on (now) or comes to next, marked in the overview. */
  mark?: 'now' | 'next';
  /** Round 47 (5): a closed row that is done or behind the clock reads as one line (title · time · Done). */
  folded?: boolean;
  /** Round 47 (6a): the question a late timed action asks on its own step ("Have you mixed the dough?"). */
  lateQuestion?: string;
  /** Round 78: Preparation's direct guide (this card is the page when open). */
  direct?: DirectInfo;
  /** Round 82: a pure wait (a rise, a proof with no take-out): no page of its own in the direct guide. */
  wait?: boolean;
  /** Round 82: its hands-on part is over at its start (the preheat: the oven heats on its own while the baker leaves). */
  quick?: boolean;
  /** Mixing or making the preferment. */
  anchor?: boolean;
  /** Something the baker does (defaults to every step that is not a wait); only these hold Now after their time. */
  action?: boolean;
  /** Now is held on this unticked step after its time: one quiet line offers the tick, nothing waits for it. */
  held?: boolean;
  /** A recorded mix or preferment: its time, said on the step, with Change time inside it. */
  doneAt?: number;
  /** Round 53: a feed done at a time the baker gave: its row says that time once ("Done 3:20pm"), not the plan's. */
  doneReplacesTime?: boolean;
  /** The baker gave that time; otherwise the step reads "Done" with no time. */
  doneStated?: boolean;
  onDoneTimeChange?: (at: number) => void;
  /** A timed action (mix, preferment, starter feed) recorded at a time the baker gives. A tap more than 15 minutes
   *  after the planned time asks which it was (round 26, owner B1): "Done at 5:30pm (as planned)" or "Done just now". */
  onDoneAt?: (at: number) => void;
  /** Round 92 (2): the step's "Not yet" beside the late Done choices. */
  onNotYet?: () => void;
  /** Round 136: the baker said the starter is not ready yet. */
  waitingStarter?: boolean;
  /** The preview's first step: one quiet "Start now" that records the start at the tap (owner, 16 Dec 2026). */
  previewStart?: boolean;
  /** Round 72 (1): the page judges "I'm starting now" (keep, revised plan, or too early) before anything is recorded. */
  onStartNow?: () => void;
  /** Round 72 (4): several mixer batches: the engine's own minutes (the quarter grid hid the second batch). */
  exactTime?: boolean;
  /** The mix's own length (hours): a late "Done just now" ends the mix at the tap (round 28, H1). */
  finishLeadH?: number;
  /** Round 104: started, not finished: the status word says so. */
  started?: boolean;
  /** Round 55: a mix that starts with an autolyse is asked about this many hours after its start. */
  lateMixAfterH?: number;
  /** Round 110 (2.3): the mix of a dough whose poolish or biga was never recorded asks about it, once, on the step. */
  prefAsk?: { question: string; yes: () => void; notYet: () => void };
  mixUnanswered?: boolean;
  /** When the step ends, shown as a range ("Sat 7:30–9:00pm"). */
  until?: Date | null;
  /** Shown under the step's own actions (the end-of-bake block follows "Step done"). */
  after?: ReactNode;
  /** Round 155: what starting now puts in the baker's busy times, said before the tap, and the way to another bake. */
  mixNowClash?: string | null; onOtherBake?: () => void; onLateStarted?: (at?: number) => void; onPrevious?: () => void; onNext?: () => void; preview?: boolean; onReturnCurrent?: () => void; completeLabel?: string; batchCompletion?: boolean; final?: boolean; open: boolean; done: boolean; onToggle: () => void; onDone: () => void;
  children: React.ReactNode; divRef?: React.RefCallback<HTMLDivElement>;
}) {
  const locale = useLocale();
  const fr = locale === 'fr';
  const stepTimes = useContext(StepTimesCtx);
  const planPreview = useContext(GuidePreviewCtx);
  if (planPreview) { mark = undefined; held = false; }
  const at = time ? +time : undefined;
  useLayoutEffect(() => {
    if (!stepTimes) return;
    if (at === undefined) { if (stepTimes.times.delete(number)) stepTimes.bump(); return; }
    if (stepTimes.times.get(number) !== at) { stepTimes.times.set(number, at); stepTimes.bump(); }
  });
  if (!exactTime) duration = shownDuration(number, time, duration, stepTimes);
  const clockOf = (d: Date) => exactTime ? formatClock(d, locale) : formatPlanClock(d, locale);
  const timeOf = (d: Date) => exactTime ? formatTime(d, locale) : formatPlanTime(d, locale);
  const durationOf = (h: number) => exactTime ? formatDuration(h, fr ? 'fr' : 'en') : formatPlanDuration(h, fr ? 'fr' : 'en');
  const TitleContainer = overview ? 'button' : 'div';
  const lineMap = useContext(PrepLineCtx);
  const line = overview ? lineMap?.get(number) ?? null : null;
  // Round 46 (B): a step opened before its time says so, and its tick is plain (never blocked).
  const early = overview && open && !done && at !== undefined && at - clockNow() > 30 * 60000;
  // A late tap on a timed action: the baker says whether it was done as planned or just now (round 26, B1.2).
  const [lateAsk, setLateAsk] = useState<number | null>(null);
  // Round 47 (6a, owner): a timed action more than 15 minutes late and unrecorded asks on its own step, open on the list
  // ("Have you mixed the dough?" with the B1.2 pair), not in a card above the list. Never a gate: the clock moves on.
  // Round 55 (Bangkok, 12:05 just after the starter and salt went in): a mix that starts with an autolyse is asked about
  // 15 minutes after the starter (or yeast) and salt go in, never mid-autolyse (`lateMixAfterH`).
  const askAfterMs = finishLeadH !== undefined && lateMixAfterH !== undefined ? Math.max(RECORDED_ON_PLAN_MS, Math.round(lateMixAfterH * 3600000)) : RECORDED_ON_PLAN_MS;
  // Round 113 (R6): a mix is late only after its planned end (plus 15 minutes): before, its tick is one tap, and the
  // question it asks once it could have begun has one Done ("Yes") beside "Not yet".
  /** Round 146 (Paolo, Claire, Wei: the dough just mixed, "Have you started the dough?" and nothing to say it was done):
   *  from the mix's planned end the question is whether it is mixed; "Just started" is for the baker running late. */
  const mixOver = finishLeadH !== undefined && at !== undefined && clockNow() >= at + Math.max(finishLeadH, lateMixAfterH ?? 0) * 3600000;
  const lateAfterMs = finishLeadH !== undefined ? onTimeMs(finishLeadH, lateMixAfterH !== undefined ? lateMixAfterH - 0.25 : 0) : RECORDED_ON_PLAN_MS;
  const lateHere = overview && open && !done && !started && !preview && !planPreview && !!onDoneAt && !!lateQuestion && at !== undefined && clockNow() - at > askAfterMs && !prefAsk;
  // The step's question line (round 27, H3): its tips name the subject; a step without tips asks about itself.
  const [askSpec, setAskSpec] = useState<AskSpec | null>(null);
  // Round 42 (1): the footer's chips and panels; one panel open at a time.
  const [panel, setPanel] = useState<'why' | 'tips' | 'ask' | null>(null);
  const [counts, setCounts] = useState({ why: 0, tips: 0 });
  const [tipsName, setTipsName] = useState('');
  const reg = useCallback((kind: FooterKind) => { setCounts(c => ({ ...c, [kind]: c[kind] + 1 })); return () => setCounts(c => ({ ...c, [kind]: c[kind] - 1 })); }, []);
  const ownFooter = useMemo<StepFooter>(() => ({ panel, reg, setTipsName }), [panel, reg]);
  // Round 82: the cards of one page share one Tips / Ask row (on the last card) and its panels.
  const pageFooter = direct?.footer;
  const footer: StepFooter = pageFooter ?? ownFooter;
  const footerPanel = pageFooter ? pageFooter.panel : panel;
  const footerCounts = pageFooter ? pageFooter.counts : counts;
  const footerTipsName = pageFooter ? pageFooter.tipsName : tipsName;
  const setFooterPanel = pageFooter ? pageFooter.setPanel : setPanel;
  const chipsHere = direct?.chips !== false;
  const maestro = useContext(MaestroCtx);
  const askRef = useRef<HTMLDivElement>(null);
  const chips: { kind: 'why' | 'tips' | 'ask'; label: string; name: string }[] = !chipsHere ? [] : [
    ...(footerCounts.tips > 0 ? [{ kind: 'tips' as const, label: fr ? 'Astuces' : 'Tips', name: footerTipsName ? (fr ? footerTipsName.replace(/^Conseils/, 'Astuces') : footerTipsName) : (fr ? 'Astuces pour cette étape' : 'Tips for this step') }] : []),
    ...(!preview && maestro ? [{ kind: 'ask' as const, label: fr ? 'Poser une question' : 'Ask about this step', name: fr ? 'Poser une question sur cette étape' : 'Ask about this step' }] : []),
  ];
  // Round 50 (4): a tick more than EARLY_TICK_ASK_MS before the step's time asks once, inline: "Not yet (10:00pm). Tick
  // anyway?" with Tick / Cancel (a blind tap at 8:25pm ticked the 10:00pm step). Never blocked: Tick ticks.
  const [earlyAsk, setEarlyAsk] = useState(false);
  const tap = () => {
    // Preparation's planned steps only (Toulouse's 10pm fridge step at 8:25pm): Baking & serving follows the oven's own
    // pace, and the due step or one within 30 minutes always ticks at once (never block on ticks).
    if (!done && stepPhase === 'preparation' && at !== undefined && at - clockNow() > EARLY_TICK_ASK_MS && !earlyAsk) { setEarlyAsk(true); return; }
    setEarlyAsk(false);
    if (!done && !started && onDoneAt && at !== undefined && Date.now() - at > lateAfterMs) { setLateAsk(Date.now()); return; }
    setLateAsk(null); onDone();
  };

  // Round 114: the tick sits in the bottom bar; what it asks (as planned or just now, or a tick ahead of time) is brought
  // into view when it opens in the step.
  const askBox = useRef<HTMLDivElement>(null);
  const asking = lateAsk !== null || earlyAsk;
  useEffect(() => { if (asking) askBox.current?.scrollIntoView({ block: 'center', behavior: 'instant' }); }, [asking]);

  // Round 67 (08): the one next action of the overview sits on a warm tint (cream) with its time bold; waits and later steps
  // are plain rows; a tick only for a recorded completion (`done`). It follows `mark`, which reads state (guideMark).
  const nextAction = overview && !!mark && !done && !passive;
  // Round 82: when its hands-on part ends (a fridge move or a take-out ends where it starts): two actions share a page
  // when the second starts then. The plan's own end, unrounded (`duration` above may be snapped to the next step).
  const handsEnd = at !== undefined ? at + (passive || quick || !duration ? 0 : Math.round(duration * 3600000)) : undefined;
  const headInfo = direct?.head;
  const part = direct?.part;
  const headAt = headInfo ? (headInfo.time ? +headInfo.time : undefined) : at;
  const earlyHead = overview && open && !done && headAt !== undefined && headAt - clockNow() > 30 * 60000;
  const doneLabel = direct?.doneLabel;
  const titleId = direct && headInfo !== false ? `bh-step-title-${number}` : direct && part ? `bh-step-part-${number}` : undefined;
  return (
    <section ref={divRef} data-guide-step={number} data-guide-phase={stepPhase} data-guide-title={title} data-guide-photo={photo ?? undefined} data-guide-done={done ? 'true' : undefined} data-mix-unanswered={mixUnanswered ? '' : undefined} data-guide-anchor={anchor ? 'true' : undefined} data-guide-action={(action ?? !passive) ? 'true' : undefined} data-guide-wait={wait ? 'true' : undefined} data-guide-end={handsEnd} data-guide-exact={exactTime ? 'true' : undefined} data-guide-mark={overview ? mark : undefined} hidden={hidden} tabIndex={-1} aria-label={direct ? undefined : `${title} · ${fr ? 'Étape' : 'Step'} ${displayNumber}`} aria-labelledby={titleId} data-direct-step={direct && headInfo !== false ? 'true' : undefined} data-direct-part={direct && part ? part : undefined} style={{ display: !hidden && (open || (overview && !direct)) ? undefined : 'none', background: D.warm, borderRadius: 0,
      // Longhands only: the bottom border changes with the overview, and a shorthand beside it makes React warn.
      borderTop: 'none', borderLeft: 'none', borderRight: 'none', borderBottom: overview && !line && !direct ? `1px solid ${D.border}` : 'none', scrollMarginTop: 140 }}>
      {line?.day && <div data-line-day style={{ display: 'flex', alignItems: 'stretch' }}>
        <span aria-hidden="true" style={{ position: 'relative', flex: `0 0 ${GUTTER}px` }}><Rail kind={line.before} /></span>
        {line.dayFold?.first
          ? <button type="button" data-day-fold aria-expanded={line.dayFold.open} onClick={line.dayFold.toggle} style={{ margin: 0, minHeight: 44, padding: '10px 0 4px', border: 0, borderBottom: `1px solid ${D.border}`, background: 'transparent', font: 'inherit', fontSize: 14, fontWeight: 700, color: 'var(--char)', flex: 1, textAlign: 'left', cursor: 'pointer' }}>
              {line.day}<span style={{ fontWeight: 400, color: D.smoke }}>{` · ${fr ? (line.dayFold.count > 1 ? `${line.dayFold.count} étapes passées` : '1 étape passée') : (line.dayFold.count > 1 ? `${line.dayFold.count} steps behind you` : '1 step behind you')}`}</span>{' '}<Chevron up={line.dayFold.open}/></button>
          : <p style={{ margin: 0, padding: '10px 0 4px', fontSize: 14, fontWeight: 700, color: 'var(--char)', flex: 1, borderBottom: `1px solid ${D.border}` }}>{line.day}</p>}
      </div>}
      {line?.dayFold && !line.dayFold.open ? null : <>
      {/* Round 46 (B): with nothing due, the rail says where the baker is ("Now 7:00am · nothing to do until 9:15am"). */}
      {line?.nowNote && <div data-prep-now style={{ display: 'flex', alignItems: 'stretch' }}>
        <span aria-hidden="true" style={{ position: 'relative', flex: `0 0 ${GUTTER}px` }}><Rail kind={line.before} />
          <span style={{ position: 'absolute', left: 0, width: GUTTER - 4, top: '50%', height: 2, marginTop: -1, background: 'var(--char)' }} /></span>
        <p role="status" style={{ flex: 1, margin: '8px 0', padding: '10px 0', border: '1.5px solid transparent', fontSize: 15, lineHeight: 1.4, color: D.ash }}>{line.nowNote}</p>
      </div>}
      {(() => { const body = <>
      {/* Round 78: the direct guide's page head: the status word and "All steps ›" on one line, then the title (display
          serif, the page's heading for this step) and its day and time. No step number. */}
      {direct ? (open ? <>{headInfo !== false && <div data-direct-head>
        {(() => {
        const words = <>
        <span className="bh-visually-hidden" data-prep-status={direct.status ?? 'plain'} data-prep-state={direct.status === 'preview' ? 'preview' : 'live'} data-prep-started={started && !done ? '' : undefined}>{started && !done && direct.status !== 'preview' ? (fr ? 'Commencé' : 'Started') : directStatusWord(direct.status, fr)}</span>
        <h2 id={`bh-step-title-${number}`} data-direct-title tabIndex={-1} className="bh-direct-title bh-page-title" style={{ margin: '2px 0 4px' }}>{headInfo ? headInfo.title : title}</h2>
        {/* Round 82: a page of several steps says its first action's time and the actions' length ("Thu 10:30pm · 15 min"). */}
        {headInfo ? headInfo.time && <p data-direct-when className="bh-step-when">
          {direct.bakeName && <span data-direct-bake>{direct.bakeName} · </span>}{headInfo.exact ? formatTime(headInfo.time, locale) : formatPlanTime(headInfo.time, locale)}{headInfo.duration ? ` · ${headInfo.exact ? formatDuration(headInfo.duration, fr ? 'fr' : 'en') : formatPlanDuration(headInfo.duration, fr ? 'fr' : 'en')}` : ''}{earlyHead && headAt !== undefined && <span data-not-yet>{` · ${notYetIn(headAt, clockNow(), locale)}`}</span>}
        </p>
        : time && <p data-direct-when className="bh-step-when">
          {direct.bakeName && <span data-direct-bake>{direct.bakeName} · </span>}
          {/* Round 110 (2.1): a mix the baker timed shows ONE time, the one they gave: when it was finished ("Sat · Done at
              8:35am"). It read "Sat 8:00am · 30 min" over "Done · 7:55–8:35am" beside a plan line's 8:30. */}
          {done && doneAt && doneStated && finishLeadH ? <span data-done-one-time style={{ color: D.sage }}>{[formatPlanTime(time, locale).replace(/\s*\S+$/, ''), `${fr ? 'Terminé à' : 'Done at'} ${formatClock(new Date(doneAt + Math.round(finishLeadH * 3600000)), locale)}`].filter(Boolean).join(' · ')}</span> : <>
          {until && +until > +time ? `${formatPlanTime(time, locale).replace(/\s*\S+$/, '')} ${clockRange(roundToQuarter(time), until, locale)}` : timeOf(time)}{duration && !(until && +until > +time) ? ` · ${durationOf(duration)}` : ''}{early && at !== undefined && <span data-not-yet>{` · ${notYetIn(at, clockNow(), locale)}`}</span>}
          {overviewNote && !noteClosedOnly && <span data-direct-note style={{ display: 'block', marginTop: 4, fontWeight: 400, color: D.terra, lineHeight: 1.5 }}>{overviewNote}</span>}
          {done && doneAt && doneStated && <span style={{ display: 'block', marginTop: 4, fontWeight: 400, color: D.sage }}>{fr ? 'Terminé' : 'Done'} · {formatClock(new Date(doneAt), locale)}</span>}</>}
        </p>}
        </>;
        // Round 145: the title and its time sit on the step's photo; the strip follows. Without a photo, on a plain band.
        const line = <>
        {/* Round 114: the strip and "All steps" are one control. The status word stays for screen readers (the bar shows it). */}
        <button type="button" data-all-steps className="bh-strip-button" aria-haspopup="dialog" onClick={event => direct.onAllSteps(event.currentTarget)}>
          {direct.strip ?? <span className="bh-act">{fr ? 'Toutes les étapes' : 'All steps'}<Chevron/></span>}
          {direct.strip && <span className="bh-visually-hidden">{fr ? 'Toutes les étapes' : 'All steps'}</span>}</button>
        </>;
        return <><PageCover src={direct.photo ?? null} kind="step">{words}</PageCover>{line}</>;
        })()}
        {direct.back}
      </div>}
      {/* Round 82: one part of a page of several: its own time and title, then its note and recorded time. */}
      {part && <div data-direct-part-head style={{ margin: headInfo === false ? '18px 0 8px' : '4px 0 8px', paddingTop: headInfo === false ? 14 : 0, borderTop: headInfo === false ? `1px solid ${D.border}` : 'none' }}>
        <h3 id={`bh-step-part-${number}`} data-direct-action={part === 'action' ? title : undefined} data-direct-wait={part === 'wait' ? title : undefined} style={{ margin: 0, fontSize: 17, fontWeight: 700, lineHeight: 1.3, color: D.char }}>
          {time && <span style={{ color: D.terra, fontVariantNumeric: 'tabular-nums', marginRight: 10 }}>{part === 'wait' && duration ? clockRange(waitFrom(time), roundToQuarter(new Date(+time + duration * 3600000)), locale) : direct?.partTime ? (direct.partExact ? formatClock : formatPlanClock)(direct.partTime, locale) : exactTime ? formatClock(time, locale) : part === 'wait' ? formatClock(waitFrom(time), locale) : formatPlanClock(time, locale)}</span>}{title}</h3>
        {overviewNote && !noteClosedOnly && <span data-direct-note style={{ display: 'block', marginTop: 4, fontSize: 15, color: D.terra, lineHeight: 1.5 }}>{overviewNote}</span>}
        {done && doneAt && doneStated && <span style={{ display: 'block', marginTop: 4, fontSize: 15, color: D.sage }}>{fr ? 'Terminé' : 'Done'} · {finishLeadH ? clockRange(new Date(doneAt), new Date(doneAt + Math.round(finishLeadH * 3600000)), locale) : formatClock(new Date(doneAt), locale)}</span>}
      </div>}</> : null) :
      overview && folded && !open ? <TitleContainer type="button" onClick={onToggle} data-step-folded
         style={{ width: '100%', display: 'flex', gap: 8, alignItems: 'center', minHeight: 44, padding: '8px 0', border: 0, background: 'transparent', textAlign: 'left', cursor: 'pointer', color: D.char }}>
        <span style={{ flex: 1, minWidth: 0, display: 'flex', gap: 6, alignItems: 'baseline', fontSize: 15 }}>
          <strong style={{ fontWeight: done ? 500 : 600, color: done ? D.ash : D.char, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>{title}</strong>
          <span style={{ flex: '0 0 auto', fontSize: 14, color: D.smoke, whiteSpace: 'nowrap' }}>{time && !(done && doneReplacesTime && doneAt) ? `· ${clockOf(time)}` : ''}{done ? <span style={{ color: D.sage }}>{` · ${fr ? 'Terminé' : 'Done'}`}{doneAt && doneStated ? ` ${formatClock(new Date(doneAt), locale)}` : ''}</span> : null}</span>
        </span>
        <span aria-hidden="true">{'›'}</span>
      </TitleContainer> :
      <TitleContainer type={overview ? "button" : undefined} onClick={overview ? onToggle : undefined} data-next-action={nextAction || undefined}
         style={{ width: nextAction ? 'calc(100% + 10px)' : '100%', display: 'flex', gap: 12,
          alignItems: 'center', minHeight:44, padding: nextAction ? '12px 10px' : overview ? '12px 0' : '0 0 16px', margin: nextAction ? '0 0 0 -10px' : undefined, border: 0, borderRadius: nextAction ? 12 : undefined, background: nextAction ? 'var(--cream)' : 'transparent', textAlign: 'left', cursor: overview ? 'pointer' : 'default', color: D.char }}>
        {/* The icon itself becomes the tick once done: no column reserved for it (16 Nov 2026). */}
        <span aria-hidden="true" style={{ color: done ? D.sage : D.terra, width: 22, height: 22, display: overview && !line ? 'inline-flex' : 'none', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: done ? 18 : undefined }}>{done ? <Tick size={18}/> : icon}</span>
        <span style={{ flex: 1 }}>
          <strong role={overview?undefined:'heading'} aria-level={overview?undefined:2} style={{ display: 'block', fontSize: overview ? 15 : 22, fontFamily: 'inherit', fontWeight: overview && !nextAction && !done ? (passive ? 500 : 600) : 700, lineHeight:1.2 }}>{title}{overview && mark && !done && ' '}{overview && mark && !done && <span className="bh-step-mark" data-step-mark={mark}>{mark === 'now' ? (fr ? 'Maintenant' : 'Now') : (fr ? 'Ensuite' : 'Next')}</span>}</strong>
          {time && <span style={{ display: 'block', marginTop: 4, fontSize: 14, color: D.smoke }}>
            {/* Inside a step its own time is the one to read at a glance. */}
            <strong style={nextAction ? { fontWeight: 700, color: D.terra } : overview ? { fontWeight: 400 } : { fontSize: 16, fontWeight: 700, color: 'var(--char)' }}>{until && +until > +time ? `${formatPlanTime(time, locale).replace(/\s*\S+$/, '')} ${clockRange(roundToQuarter(time), until, locale)}` : timeOf(time)}</strong>{duration && !(until && +until > +time) ? ` · ${overview ? (passive ? (fr ? 'repos ' : 'rest ') : (fr ? 'durée ' : 'duration ')) : ''}${durationOf(duration)}` : ''}
          </span>}
          {overview && overviewNote && !(open && noteClosedOnly) && <span style={{display:'block',fontSize:14,lineHeight:1.5,color:D.terra,marginTop:4}}>{overviewNote}</span>}
          {/* A tick never states a time the baker did not give (18 Nov 2026 retention round 4, owner's design). */}
          {/* Round 61 (item 8: "Finished mixing just now · 8:40am" then read "Done · 8:04am", the start the rule records): the mix
              reads as the span it took, ending at the tap ("Done · 8:04–8:40am"); the strip's start is that end. */}
          {done && <span style={{ fontSize: 14, color: D.sage }}>{fr ? 'Terminé' : 'Done'}{doneAt && doneStated ? ` · ${finishLeadH ? clockRange(new Date(doneAt), new Date(doneAt + Math.round(finishLeadH * 3600000)), locale) : formatClock(new Date(doneAt), locale)}` : ''}</span>}
        </span>
        {overview && <span aria-hidden="true">{'›'}</span>}
      </TitleContainer>}
      {open && <div id={`bake-step-${number}`} style={{ padding: direct ? (direct.chips === false ? '0' : '0 0 20px') : overview ? (line ? '0 4px 20px 0' : '0 20px 20px') : '0 0 20px' }}>
        {direct?.before}
        {preview && <p style={{color:D.smoke,fontSize:12}}>{fr ? 'Aperçu — votre progression ne change pas.' : 'Preview — your progress stays unchanged.'}</p>}
        {/* Round 110 (2.1): the mix's time is when it was finished, here as on its heading (the record keeps its start). */}
        {done && doneAt && onDoneTimeChange && (() => { const lead = finishLeadH ? Math.round(finishLeadH * 3600000) : 0; return <DoneTimeEditor at={doneAt + lead} fr={fr} stated={doneStated} finish={lead > 0} onChange={t => onDoneTimeChange(t - lead)}/>; })()}
        {prefAsk && !done && !preview && !planPreview && <div data-pref-ask role="group" aria-label={prefAsk.question} style={{ margin: '0 0 12px' }}>
          <p style={{ margin: '0 0 8px', fontSize: 16, fontWeight: 700, color: D.char }}>{prefAsk.question}</p>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 16 }}>
            <button type="button" data-pref-ask-yes onClick={prefAsk.yes} style={{ ...SECONDARY_CTA, width: 'auto', minHeight: 44, padding: '10px 14px', fontSize: 15, color: 'var(--char)' }}>{fr ? 'Oui' : 'Yes'}</button>
            <button type="button" data-pref-ask-no onClick={prefAsk.notYet} style={{ minHeight: 44, padding: '10px 0', border: 0, background: 'transparent', font: 'inherit', fontSize: 15, color: D.terra, cursor: 'pointer' }}>{fr ? 'Pas encore' : 'Not yet'}</button>
          </span>
        </div>}
        {lateHere && waitingStarter && onLateStarted && <div data-starter-waits style={{ margin: '0 0 12px' }}><p style={{ margin: '0 0 8px', fontSize: 16, color: D.char }}>{fr ? 'Pétrissez quand votre levain est prêt\u00a0: les horaires suivront.' : 'Start the dough when your starter is ready: the times will follow.'}</p>
          <button type="button" data-start-ripe onClick={() => onLateStarted(clockNow())} style={{ ...SECONDARY_CTA, width: 'auto', minHeight: 44, padding: '10px 14px', fontSize: 15, color: 'var(--char)' }}>{fr ? 'Je commence maintenant' : 'I’m starting now'}</button>
          {mixNowClash && <p data-mix-now-clash style={{ margin: '10px 0 0', fontSize: 15, lineHeight: 1.45, color: D.char }}>{mixNowClash}{onOtherBake && <button type="button" data-other-bake className="bh-act" style={{ display: 'block' }} onClick={onOtherBake}>{fr ? 'Choisir une autre cuisson' : 'Choose another bake time'}</button>}</p>}</div>}
        {lateHere && !waitingStarter && lateAsk === null && at !== undefined && onDoneAt && <div data-late-question><p style={{ margin: '0 0 8px', fontSize: 16, fontWeight: 700, color: D.char }}>{/* Round 121 (p6): while the mix's own time runs, its question is whether it began. */ finishLeadH !== undefined && at !== undefined && !mixOver ? (fr ? 'Avez-vous commencé la pâte\u00a0?' : 'Have you started the dough?') : lateQuestion}</p>
          <LateDoneChoice onTime={clockNow() - at <= lateAfterMs} fr={fr} plannedAt={at} tappedAt={clockNow()} finishLeadMs={finishLeadH !== undefined ? Math.round(finishLeadH * 3600000) : undefined} onPlanned={() => !mixOver && onLateStarted ? onLateStarted() : onDone()} onAt={t => clockNow() - at <= lateAfterMs && onLateStarted ? onLateStarted(t) : onDoneAt(t)} onNotYet={onNotYet}/></div>}
        {held && !direct && !lateHere && !done && (action ?? !passive) && part !== 'wait' && lateAsk === null && <p data-held-step style={{margin:'-8px 0 12px',fontSize:15,color:D.ash}}>{fr ? 'Fait ?' : 'Done?'} · <button type="button" onClick={tap} style={{minHeight:44,padding:'10px 0',border:0,background:'transparent',font:'inherit',color:D.terra,textDecoration:'underline',textUnderlineOffset:3,cursor:'pointer'}}>{fr ? 'Étape faite' : 'Step done'}</button></p>}
        {/* "Step done" near the top of the open step, full size (round 26, B1.5: an 18 px box below long panels was
            missed, and the one tapped belonged to whatever step had opened). The bottom bar keeps back and forward only. */}
        {/* Round 46 (B, D4): a wait has nothing to tick; a step opened early keeps a plain tick (never blocked). */}
        {planPreview && previewStart && !done && (action ?? !passive) && <button type="button" data-preview-start onClick={() => { if (onStartNow) { onStartNow(); return; } const t = Date.now(); if (onDoneAt) onDoneAt(t); else onDone(); }} style={{ ...SECONDARY_CTA, width: 'auto', minHeight: 44, padding: '8px 14px', margin: '-4px 0 12px' }}>{fr ? 'Je commence maintenant' : 'I’m starting now'}</button>}
        {!preview && !planPreview && !batchCompletion && (!held || !!direct) && !lateHere && (action ?? !passive) && part !== 'wait' && lateAsk === null && !earlyAsk && (() => {
          const control = direct?.control;
          if (direct && !control) return null;
          const words = doneLabel ? (done ? doneLabel.done : doneLabel.todo) : done ? (fr ? 'Terminé' : 'Done') : (fr ? 'Étape faite' : 'Step done');
          if (control?.place === 'early') return null; // at the end of the step
          const label = <StepDone place={control?.place ?? 'early'} now={!!control?.now} done={done} words={words} fr={fr} onTap={tap} data={{ 'data-step-done': '', 'data-action-done': doneLabel ? title : undefined }}/>;
          return control ? control.host ? createPortal(label, control.host) : null : label;
        })()}
        {earlyAsk && !done && at !== undefined && <div ref={askBox} data-early-tick role="group" aria-label={fr ? 'Cocher en avance' : 'Tick early'} style={{ margin: '-4px 0 12px' }}>
          <p style={{ margin: '0 0 6px', fontSize: 15, color: D.char }}>{earlyTickLine(at, clockNow(), locale)}</p>
          <span style={{ display: 'inline-flex', gap: 20 }}>
            <button type="button" data-early-tick-yes onClick={tap} style={{ minHeight: 44, padding: '10px 0', border: 0, background: 'transparent', font: 'inherit', fontWeight: 600, color: D.terra, cursor: 'pointer' }}>{fr ? 'Cocher' : 'Tick'}</button>
            <button type="button" data-early-tick-no onClick={() => setEarlyAsk(false)} style={{ minHeight: 44, padding: '10px 0', border: 0, background: 'transparent', font: 'inherit', color: D.ash, textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer' }}>{fr ? 'Annuler' : 'Cancel'}</button>
          </span>
        </div>}
        {lateAsk !== null && !done && at !== undefined && onDoneAt && <div ref={askBox}><LateDoneChoice fr={fr} plannedAt={at} tappedAt={lateAsk} finishLeadMs={finishLeadH !== undefined ? Math.round(finishLeadH * 3600000) : undefined} onPlanned={() => { setLateAsk(null); onDone(); }} onAt={t => { setLateAsk(null); onDoneAt(t); }} onNotYet={onNotYet}/></div>}
        <SaidHeadingCtx.Provider value={direct?.saidHeading ?? null}><StepFooterCtx.Provider value={footer}><AskSlotCtx.Provider value={setAskSpec}>{children}</AskSlotCtx.Provider></StepFooterCtx.Provider></SaidHeadingCtx.Provider>
        {direct?.control?.place === 'early' && !preview && !planPreview && !lateHere && (action ?? !passive) && part !== 'wait' && lateAsk === null && !earlyAsk &&
          <StepDone place="early" now={false} done={done} words={doneLabel ? (done ? doneLabel.done : doneLabel.todo) : done ? (fr ? 'Terminé' : 'Done') : (fr ? 'Étape faite' : 'Step done')} fr={fr} onTap={tap} data={{ 'data-step-done': '', 'data-step-done-plain': 'true', 'data-action-done': doneLabel ? title : undefined }}/>}
        {direct?.after}
        {chips.length > 0 && <div data-step-footer role="group" aria-label={fr ? 'En savoir plus sur cette étape' : 'More about this step'} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 16 }}>
          {chips.map(c => <QuietChip key={c.kind} data={c.kind} on={footerPanel === c.kind} label={c.label} name={c.name} onTap={() => setFooterPanel(p => p === c.kind ? null : c.kind)} />)}
        </div>}
        {chipsHere && footerPanel === 'ask' && maestro && !preview && <div ref={askRef} data-step-ask data-step-panel="ask" style={{ marginTop: 8 }}>
          <AskMaestro stepId={(askSpec ?? { id: 'step', title }).id} stepTitle={(askSpec ?? { id: 'step', title }).title} styleKey={maestro.styleKey} kitchenTemp={maestro.kitchenTemp} prefermentType={maestro.prefermentType}
            locale={maestro.locale} ovenType={maestro.ovenType} recipeContext={maestro.recipeContext} autoFocus stepAt={at}
            stepFacts={() => stepFactsText(askRef.current?.closest('[data-guide-step]') ?? null)} />
        </div>}
        {/* Round 60 (a): a row open on a list has no step bar, so no empty band under its chips (the blank gap). */}
        {(!overview || preview || (batchCompletion && !done)) && <div className="bh-guide-actions" style={{position:'relative',borderTop:`1px solid ${D.border}`,marginTop:24,background:D.warm,paddingTop:12,paddingBottom:'max(8px, env(safe-area-inset-bottom))'}}>
        {preview ? <button type="button" onClick={onReturnCurrent} style={{minHeight:44}}>{fr ? 'Revenir à l’étape en cours' : 'Back to current step'}</button>
          : batchCompletion && !done ? <button type="button" onClick={onDone} style={{minHeight:44,padding:'8px 12px',marginBottom:8,border:`1px solid ${D.terra}`,borderRadius:10,background:D.terra,color:'white',cursor:'pointer'}}>{completeLabel}</button>
          : null}
        {/* Same shape as the section bars: back as text on the left, next filled on the right (14 Nov 2026 audit).
            A step open on the overview has none: the section's own bar is the one bar (round 31, item 8). */}
        {!overview && <nav aria-label={fr ? 'Navigation entre les étapes' : 'Step navigation'} className="bh-guide-step-nav" style={{display:'flex',gap:12,alignItems:'center'}}>
          {onPrevious?<button type="button" className="bh-back-action" onClick={onPrevious} style={{minHeight:44,flex:'0 1 auto',maxWidth:'42%'}}><BackLabel text={previousLabel ?? (fr ? 'Étape précédente' : 'Previous step')}/></button>:null}
          {/* Round 37 (4): the step's forward button takes the free width on one line and is the screen's one brown
              button (at 320–375 px the old grid put it in the narrow column, two lines high, outlined). A title too
              long for one line at 320 px reads "Next step →"; the title stays its accessible name. */}
          {!final && (() => { const full = nextLabel ?? (fr ? 'Étape suivante' : 'Next step'); const shown = barStepTitle(full); const cta = oneLineCta(shown.length <= NEXT_TITLE_FITS ? shown : (fr ? 'Étape suivante' : 'Next step')); const primary = !(batchCompletion && !done);
            // Round 55 (Sydney, WCAG 2.5.3): the accessible name starts with the words on the button.
            const seen = shown.length <= NEXT_TITLE_FITS ? shown : (fr ? 'Étape suivante' : 'Next step');
            return <button type="button" className={`bh-guide-next ${cta.className}`} aria-label={seen === full ? `${full} →` : `${seen}${fr ? ' : ' : ': '}${full} →`} onClick={onNext} style={primary ? {...NEXT_CTA,flex:1,minWidth:0,width:'auto',minHeight:48,padding:'12px 16px'} : {...SECONDARY_CTA,flex:1,minWidth:0,width:'auto',minHeight:48,padding:'12px 16px',color:'var(--char)',fontWeight:600}}>{cta.children}</button>; })()}
        </nav>}
        </div>}
        {after}
      </div>}
      </>;
      // Round 46 (B): on the Preparation list the row sits beside the rail; elsewhere the card is as before.
      return line ? <div style={{ display: 'flex', alignItems: 'stretch' }}>
        <span aria-hidden="true" style={{ position: 'relative', flex: `0 0 ${GUTTER}px`, minHeight: 30 }}>
          <Rail kind={line.before} top={0} bottom="calc(100% - 21px)" />
          <Rail kind={line.row.spell} top={21} bottom={0} />
          <span style={{ position: "absolute", left: 0, right: 0, top: 6 }}><Dot row={line.row} done={done} /></span>
        </span>
        <div style={{ flex: 1, minWidth: 0, borderBottom: `1px solid ${D.border}` }}>{body}</div>
      </div> : body; })()}
      {line?.gap && line.gap.parts.length > 0 && <div aria-hidden="true" data-line-gap>{line.gap.parts.map((part, k) => <Part key={k} part={part} fr={fr} />)}</div>}
      </>}
    </section>
  );
}

/** The key of the "Starter and salt in" control among a page's controls (no step or fold has it). */
const MIX_ADD_KEY = -1000;
/** Round 114: one completion control, moved where the baker is: the bottom bar's button when the step is due, the bar's
 *  "Done · Undo" line once it is done, and a quiet line at the end of a step that is still ahead. */
function StepDone({ place, now, done, words, fr, onTap, data }: { place: 'done' | 'undo' | 'early'; now: boolean; done: boolean; words: string; fr: boolean; onTap: () => void; data: Record<string, string | undefined> }) {
  return <label {...data} data-done-place={place} data-done-now={now || undefined} className="bh-step-done">
    <input type="checkbox" checked={done} onChange={() => { if (!done) markJustTicked(); onTap(); }} title={done ? (fr ? 'Annuler cette étape' : 'Undo this step') : (fr ? 'Marquer comme terminée' : 'Mark as completed')}/>
    <span className="bh-done-mark" aria-hidden="true"><svg width="12" height="10" viewBox="0 0 12 10" fill="none"><path d="M1.5 5.2 4.6 8.2 10.5 1.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg></span>
    {/* The named controls' words end with their own Undo ("Folded at 9:45pm · Undo"): it is the button here, said once. */}
    <span>{done ? words.replace(/ · (Undo|Annuler)$/, '') : words}</span>{done && <span className="bh-done-undo">{fr ? 'Annuler' : 'Undo'}</span>}
  </label>;
}

/** Round 135: a brioche's bake gives the time of the size being baked, not both. */
function briocheSize(line: string, styleKey: string, grams: number): string {
  if (styleKey !== 'brioche' || !grams) return line;
  return grams >= 300 ? line.replace(/ for a 500 g loaf; 20–30 min for 60–100 g buns/, ' for a 500 g loaf').replace(/ pour 500 g ; 20–30 min pour des petites brioches de 60–100 g/, ' pour 500 g')
    : grams <= 120 ? line.replace(/30–45 min for a 500 g loaf; /, '').replace(/30–45 min pour 500 g ; /, '') : line;
}
/** Round 114: a page's photo across the screen. The room is kept before it loads (no shift); decorative (the title names it). */
/** Round 46 (B, D5): the bar's forward button: its full label when it fits ("Next step: Start Dough ↓"), else the short
 *  one, never cut. The full label is always the accessible name. Round 47 (1): with `lines` 2 the label may wrap to two
 *  lines, so "Next step: Take the dough out of the fridge · 3:30pm ↓" keeps the step's name; the short label then
 *  carries the step's short name ("Next step: Dough out · 3:30pm ↓"), never a bare "Next step ↓". */
export function FitCta({ full, short, shorter, bare, last, name, onClick, style, data, lines = 1 }: { full: string; short: string; shorter?: string; bare?: string; /** Round 76: when even `bare` is too wide (« Étaler la pâte dans la plaque ↓ » at 320 px). */ last?: string; name: string; onClick: () => void; style: React.CSSProperties; data?: Record<string, string | boolean | undefined>; lines?: 1 | 2 }) {
  const button = useRef<HTMLButtonElement>(null);
  const [shown, setShown] = useState<'full' | 'short' | 'shorter' | 'bare' | 'last'>('full');
  useLayoutEffect(() => {
    const b = button.current;
    if (!b) return;
    // Measured with the button's own font (no hidden copy inside it: that would read as cut text). Two lines: the words
    // are wrapped as the browser wraps them (greedy, by word), so a label that needs a third line is never shown.
    const check = () => {
      const large = document.documentElement.classList.contains('bh-large-text');
      // Round 48: measured on laid-out text (the canvas measure, without the web font's metrics, let « … · 11h15 ↓ » wrap
      // its arrow to a third line): a hidden copy of the button, at its width, takes each candidate; its lines are counted.
      const host = b.parentElement;
      if (!host || !b.clientWidth) return;
      const copy = b.cloneNode(true) as HTMLButtonElement;
      copy.removeAttribute('data-prep-next'); copy.setAttribute('aria-hidden', 'true'); copy.tabIndex = -1;
      Object.assign(copy.style, { position: 'absolute', visibility: 'hidden', pointerEvents: 'none', left: '0', top: '0', width: `${b.offsetWidth}px`, flex: 'none', minHeight: '0' });
      host.appendChild(copy);
      const span = copy.querySelector('span');
      const lineH = span ? parseFloat(getComputedStyle(span).lineHeight) || parseFloat(getComputedStyle(copy).fontSize) * 1.25 : 0;
      const fits = (text: string) => {
        if (!span) return true;
        span.textContent = text;
        if (copy.scrollWidth > copy.clientWidth + 1) return false;
        void lineH;
        // Round 55 (Sydney): with larger text one more line, never the bare "Now ↓".
        return span.getClientRects().length <= lines + (large ? 1 : 0) && (lines > 1 || large || span.getClientRects().length <= 1);
      };
      const pick = fits(full) ? 'full' : !shorter || fits(short) ? 'short' : !bare || large || fits(shorter) ? 'shorter' : !last || fits(bare) ? 'bare' : 'last';
      copy.remove();
      setShown(pick);
    };
    check();
    void document.fonts?.ready.then(check);
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(check); ro.observe(b);
    return () => ro.disconnect();
  }, [full, short, shorter, bare, last, lines]);
  // Round 55 (WCAG 2.5.3): the accessible name starts with the words shown, then the full step when they differ.
  const visible = (shown === 'full' ? full : shown === 'short' ? short : shown === 'shorter' ? shorter ?? short : bare ?? short).replace(/\s*↓$/, '');
  const ariaName = name.startsWith(visible) ? name : `${visible} (${name})`;
  return <button ref={button} type="button" aria-label={ariaName} onClick={onClick} {...data} data-cta-fits={shown}
    className="bh-fit-cta" style={{ ...style, ...(lines === 1 ? { whiteSpace: 'nowrap' } : { whiteSpace: 'normal', lineHeight: 1.25, textAlign: 'center' }), overflow: 'hidden', flex: 1, minWidth: 0, width: 'auto' }}>
    <span aria-hidden="true">{shown === 'full' ? full : shown === 'short' ? short : shown === 'shorter' ? shorter : shown === 'bare' ? bare : last}</span>
  </button>;
}


/** The longest step title the step bar's forward button shows on one line at 320 px beside "‹ Previous" (round 37, item 4). */
const NEXT_TITLE_FITS = 16;

// ── Learn link ───────────────────────────────────────
function LearnLink({ term, label, onOpen, showSparkle = false }: {
  term: string; label: string; onOpen: (t: string) => void; showSparkle?: boolean;
}) {
  const simple = useContext(SimpleModeCtx);
  if (simple && SIMPLE_HIDDEN_TERMS.has(term)) return null;
  return (
    <button
      onClick={() => onOpen(term)}
      style={{
        background: 'none', border: 'none', cursor: 'pointer',
        color: D.terra, fontSize: '14px',
        fontFamily: 'var(--font-ui)',
        textDecoration: 'underline', textUnderlineOffset: '2px',
        minHeight: 44, minWidth: 44, padding: '8px 0', display: 'inline-flex', alignItems: 'center',
      }}
    >
      {showSparkle && <SparkleSVG />}
      {label}
    </button>
  );
}

/** Round 73 (7): the questions bakers ask at this step, offered as taps in the question box (they replace its example,
 *  round 23: "My dough is sticky…" sat on the preheat and the pizza card too). One or two, the problem first. */
export function askSuggestions(stepId: string, fr: boolean, bread = false): string[] {
  const id = stepId.toLowerCase();
  const q = (en: string, f: string) => fr ? f.replace(/ \?$/, '\u00a0?') : en;
  if (id === 'preheat' || id === 'pizza_maestro') return [q('Base pale or burnt?', 'Base pâle ou brûlée ?'), q('Is my oven hot enough?', 'Mon four est-il assez chaud ?')];
  if (id === 'bake') return [q('Crust pale or burnt?', 'Croûte pâle ou brûlée ?'), q('How do I know it is baked?', 'Comment savoir s’il est cuit ?')];
  if (id === 'bulk') return [q('Dough barely rising?', 'La pâte lève à peine ?'), q('Has it risen enough?', 'A-t-elle assez levé ?')];
  if (id === 'proof') return [q('Is it ready to bake?', 'Est-elle prête à cuire ?'), bread ? q('Loaf spreading flat?', 'Le pâton s’étale ?') : q('Balls spreading flat?', 'Les pâtons s’étalent ?')];
  if (id === 'shape') return [q('Dough springs back?', 'La pâte se rétracte ?'), q('It tears when I shape it?', 'Elle se déchire au façonnage ?')];
  if (id === 'cool') return [q('Can it stay longer in the fridge?', 'Peut-elle rester plus longtemps au frigo ?')];
  if (id === 'starter') return [q('Starter still rising?', 'Le levain monte encore ?'), q('Starter not rising?', 'Le levain ne monte pas ?')];
  if (id === 'poolish') return [q('Poolish already collapsing?', 'Le poolish retombe déjà ?'), q('Is my poolish ready?', 'Mon poolish est-il prêt ?')];
  if (id === 'biga') return [q('Is my biga ready?', 'Ma biga est-elle prête ?')];
  if (id === 'step') return [q('What should I check now?', 'Que dois-je vérifier maintenant ?')];
  // Round 61 (item 20, Dana: "Why did my balls flatten?" under a loaf): a loaf's own question.
  if (id === 'after-bake') return [bread ? q('Why is the crumb dense?', 'Pourquoi la mie est-elle serrée ?') : q('Why did my balls flatten?', 'Pourquoi mes pâtons se sont-ils affaissés ?')];
  return [q('Dough too sticky?', 'Pâte trop collante ?'), q('Dough keeps tearing?', 'La pâte se déchire ?')];
}

// ── Ask Maestro — a question about this step, in words (24 Nov 2026 round 18: photo verdicts were wrong
// too often to keep, so Maestro reads no photos). ─────────
export function AskMaestro({ stepId, stepTitle, styleKey, kitchenTemp, prefermentType, locale, ovenType, recipeContext, stepFacts, stepAt, autoFocus = false, label, units: unitsProp }: {
  /** Round 61 (item 1): the reader's units where the box sits outside the guide (the rating sheet). */
  units?: UnitSystem;
  /** Round 60 (d): the box's own question line (the rating sheet asks about the bake, not a step). */
  label?: string;
  stepId: string; stepTitle: string; styleKey: string; kitchenTemp: number;
  prefermentType?: string; locale: string; ovenType?: string; recipeContext?: string;
  /** The step's own instructions as shown (rack, preheat time, oven method, temperatures), read when asked (round 27, H3). */
  stepFacts?: () => string; autoFocus?: boolean;
  /** The step's planned time (round 31, item 1): Maestro gets today's date and the step's, never guesses "tonight". */
  stepAt?: number;
}) {
  // The baker's units go with the question (round 28, H4: an imperial baker got °C in the answer).
  const unitsCtx = useContext(UnitsCtx);
  const units = unitsProp ?? unitsCtx;
  const [q, setQ] = useState('');
  const [answer, setAnswer] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<'busy' | 'failed' | null>(null);
  const l = locale === 'fr' ? 'fr' : 'en';
  // Round 31, item 6 (blind review, screen reader: the answer was never announced and focus fell to <body>): the
  // answer sits in a live region that exists before it arrives, and focus moves to it.
  const answerRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (answer) answerRef.current?.focus(); }, [answer]);

  async function ask(text?: string) {
    const question = (text ?? q).trim();
    if (!question || loading) return;
    setLoading(true); setError(null); setAnswer(null);
    try {
      const body = JSON.stringify({ question, stepId, stepTitle, styleKey, kitchenTemp, prefermentType, locale, ovenType, recipeContext, stepFacts: stepFacts?.() || undefined, units,
        now: maestroWhen(new Date(), l), stepAt: stepAt !== undefined ? maestroStepWhen(new Date(stepAt), new Date(), l) : undefined });
      // A token from before a deployment or past its time: one fresh try, silently (askPost).
      const res = await askPost('bake-coach', body);
      const data = await res.json().catch(() => ({}));
      if (res.ok && typeof data.feedback === 'string' && data.feedback.trim()) setAnswer(data.feedback);
      else setError(res.status === 429 ? 'busy' : 'failed');
    } catch { setError('failed'); } finally { setLoading(false); }
  }

  const canAsk = !loading && q.trim().length > 0;

  return (
    <div data-ask-maestro style={{ marginTop: '12px' }}>
      {!answer && <label htmlFor={`ask-${stepId}`} style={{ display: 'block', fontFamily: 'var(--font-ui)', fontSize: '14px', color: D.char, fontWeight: 600, marginBottom: '8px' }}>
        {label ?? (l === 'fr' ? 'Une question sur cette étape ?' : 'A question about this step?')}
      </label>}
      <div style={{ display: 'flex', gap: '8px' }}>
        <input
          id={`ask-${stepId}`}
          aria-label={label ?? (l === 'fr' ? 'Une question sur cette étape ?' : 'A question about this step?')}
          maxLength={500}
          value={q}
          onChange={e => setQ(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') ask(); }}
          autoFocus={autoFocus}
          style={{
            flex: 1, border: `1px solid ${D.border}`, borderRadius: '8px', minHeight: 44, boxSizing: 'border-box',
            padding: '8px 12px', fontSize: '16px', fontFamily: 'var(--font-ui)',
            color: D.char, background: '#fff', outline: 'none', minWidth: 0,
          }}
        />
        <button
          type="button"
          onClick={() => ask()}
          disabled={!canAsk}
          aria-label={l === 'fr' ? 'Demander' : 'Ask'}
          style={{
            background: '#2B2420', color: '#F0EBE0', border: 'none',
            borderRadius: '12px', padding: '12px 16px', minHeight: '44px', fontSize: '14px',
            fontFamily: 'var(--font-ui)', cursor: canAsk ? 'pointer' : 'default',
            opacity: canAsk ? 1 : 0.6, whiteSpace: 'nowrap',
          }}
        >
          {loading ? '…' : (l === 'fr' ? 'Demander' : 'Ask')}
        </button>
      </div>
      {!answer && !loading && <div data-ask-suggestions role="group" aria-label={l === 'fr' ? 'Questions fréquentes' : 'Common questions'} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
        {askSuggestions(stepId, l === 'fr', !!styleKey && !(styleKey in PIZZA_STYLES)).map(text => <button key={text} type="button" data-ask-suggestion onClick={() => { setQ(text); ask(text); }}
          style={{ minHeight: 44, padding: '8px 12px', border: `1px solid ${D.border}`, borderRadius: 20, background: 'var(--warm)', color: D.char, fontSize: 14, fontFamily: 'var(--font-ui)', cursor: 'pointer' }}>{text}</button>)}
      </div>}
      <div aria-live="polite" data-maestro-live>
      {answer && (
        <div data-maestro-answer ref={answerRef} tabIndex={-1} aria-label={l === 'fr' ? 'Réponse' : 'Answer'} role="region" style={{ outline: 'none',
          // Light on cream (round 20): the dark box was heavy beside the step.
          background: 'var(--cream)', borderLeft: '3px solid var(--terra)', borderRadius: '12px',
          padding: '12px 16px', marginTop: '8px',
          color: 'var(--char)', fontSize: '14px', fontFamily: 'var(--font-ui)', lineHeight: 1.6, whiteSpace: 'pre-line',
        }}>
          {answer}
          <div>
            <button
              type="button"
              onClick={() => { setAnswer(null); setQ(''); }}
              style={{
                background: 'none', border: 'none', cursor: 'pointer', minHeight: 44,
                color: 'var(--terra)', fontSize: '13px', fontFamily: 'var(--font-ui)',
                textDecoration: 'underline', padding: 0,
              }}
            >
              {l === 'fr' ? 'Autre question' : 'Ask another'}
            </button>
          </div>
        </div>
      )}
      </div>
      {error && (
        <div role="status" style={{ fontSize: '13px', color: D.smoke, marginTop: '8px', fontFamily: 'var(--font-ui)' }}>
          {error === 'busy'
            ? (l === 'fr' ? 'Beaucoup de questions d’un coup. Réessayez dans quelques minutes.' : 'Lots of questions at once. Try again in a few minutes.')
            : (l === 'fr' ? 'L’aide n’est pas disponible pour le moment. Réessayez dans une minute.' : 'Help is unavailable right now. Try again in a minute.')}
        </div>
      )}
    </div>
  );
}

/** The step's own words, as shown, for Maestro (round 27, H3: Maestro said "a shelf in the lower third" beside
 *  "upper-middle rack", and 20–30 min of preheat beside the plan's 45): the open step's text without its tips, the
 *  question box and the step buttons. Read when the baker asks, never during render. */
export function stepFactsText(section: Element | null): string {
  if (!section) return '';
  const copy = section.cloneNode(true) as Element;
  // Round 46 (B): on the Preparation list the title sits in the row's button and the rail's words (day, gap, Now line)
  // belong to the list, not the step: the title leads, the rail's text is left out.
  copy.querySelectorAll('details, [data-ask-maestro], [data-step-ask], [data-step-footer], [data-step-panel], .bh-guide-actions, button, input, label[data-step-done], [data-late-done], [data-line-day], [data-line-gap], [data-prep-now], [data-not-yet]').forEach(node => node.remove());
  const title = section.getAttribute('data-guide-title') ?? '';
  const text = (copy.textContent ?? '').replace(/\s+/g, ' ').trim();
  return (title && !text.includes(title) ? `${title}. ${text}` : text).slice(0, 1500);
}

// ── Step extras — practical tips and optional questions ─────────────
// Keeps the timeline clean: the step card shows only "what to do";
// Practical advice and optional troubleshooting are sibling disclosures, never nested.
// Inside the closed disclosure the questions and figure titles are bold
// paragraphs, not headings: a heading in collapsed content was read out as an
// empty heading in the Preparation outline.
function StepExtras({ tips, visuals, faqKey, faqOverride, coachStepId, coachTitle, styleKey, locale, ovenType, inline, links, kitchenTemp }: {
  tips: React.ReactNode;
  /** Round 84 (D7, D10): the advice as a disclosure in the step itself (a later feed, the starter's fridge removal), opened in
   *  place, never in the Tips panel. */
  inline?: { label: string };
  /** Round 84: links at the end of the tips (a guide entry, a page), after the questions. */
  links?: React.ReactNode;
  visuals?: React.ReactNode;
  faqKey?: string;
  faqOverride?: (typeof GUIDE_FAQ)[string];
  coachStepId?: string;
  coachTitle: string;
  styleKey: string;
  kitchenTemp: number;
  prefermentType?: string;
  locale: string;
  ovenType?: string;
  recipeContext?: string;
}) {
  const l = locale === 'fr' ? 'fr' : 'en';
  const simpleFaq = useContext(SimpleModeCtx);
  const units = useContext(UnitsCtx);
  const planHasFridge = useContext(PlanHasFridgeCtx);
  const panPizza = isPanPizzaStyle(styleKey);
  const bread = !!getBreadProtocol(styleKey) || ['pain_campagne','pain_levain','baguette','pain_complet','pain_seigle','pain_au_seigle','fougasse','brioche','pain_mie','pain_viennois'].includes(styleKey);
  const roundPizza = !bread && !isPanPizzaStyle(styleKey);
  // Round 110 (4, Thomas at 31 °C): in a kitchen of 28 °C or more there is no cooler spot to send the dough to: an answer
  // that is only that advice is not shown, and one that also offers a shorter proof keeps that half.
  const hot = kitchenTemp >= 28;
  const noCoolerSpot = (e: (typeof GUIDE_FAQ)[string][number]) => !hot ? e : { ...e, a: { en: e.a.en.replace('A cooler spot or shorter proof next time restores', 'A shorter proof next time restores'), fr: e.a.fr.replace('Un endroit plus frais ou une pousse plus courte la prochaine fois redonnera', 'Une pousse plus courte la prochaine fois redonnera') } };
  const faq = (faqOverride ?? (faqKey ? (GUIDE_FAQ[faqKey] ?? []) : [])).map(e => panPizza && e.pan ? { ...e, a: e.pan } : e).map(noCoolerSpot).filter(e => !(hot && /somewhere cooler/.test(e.a.en))).filter(e =>
    (!e.fridge || planHasFridge) &&
    (!e.except || !e.except.includes(styleKey)) &&
    // Each question appears only where it applies: bread or pizza, the oven in
    // use, and round-pizza handling (balls, peel) only for round pizzas.
    (!e.only || e.only === (bread ? 'bread' : 'pizza')) &&
    (!e.ovens || (!!ovenType && e.ovens.includes(ovenType))) &&
    (!e.round || roundPizza) &&
    (!e.panOnly || panPizza) &&
    (!bread || !/pizza|\bballs?\b|boules?|stone|steel/i.test(e.q.en+' '+e.a.en+' '+e.q.fr+' '+e.a.fr)) &&
    // Rye dough is never folded or poke-tested; those answers would contradict its steps.
    (styleKey !== 'pain_seigle' || !/poke|test du doigt|\bfolds?\b|rabats?/i.test(e.q.en+' '+e.a.en+' '+e.q.fr+' '+e.a.fr)) &&
    (!simpleFaq || !(JARGON_RE.test(e.q.en + ' ' + e.q.fr + ' ' + e.a.en + ' ' + e.a.fr))));

  const helpTitles: Record<string,[string,string]> = {
    mix:['Conseils de pétrissage','Kneading tips'],
    starter:['Conseils pour le levain','Starter tips'],
    poolish:['Conseils pour le poolish','Poolish tips'],
    biga:['Conseils pour la biga','Biga tips'],
    bulk:['Conseils de pointage','Rising tips'],
    cold:['Conseils pour le repos au froid','Cold fermentation tips'],
    divide:['Conseils de façonnage','Shaping tips'],
    proof:['Conseils pour l’apprêt','Final rise tips'],
    preheat:['Conseils de préchauffage','Preheating tips'],
    bake:['Conseils de cuisson','Baking tips'],
    // Round 84 (D8): the Cool step is about cooling (the slicing time and why), not storage.
    cool:['Conseils de refroidissement','Cooling tips'],
  };
  const helpTitle = (helpTitles[faqKey ?? coachStepId ?? ''] ?? ['Conseils pour cette étape','Tips for this step'])[l === 'fr' ? 0 : 1];
  // The question box is the step's own line now (StepAsk, round 27 H3): the tips name its subject.
  const setAsk = useContext(AskSlotCtx);
  const askId = coachStepId ?? faqKey ?? 'mix';
  useEffect(() => { setAsk?.({ id: askId, title: coachTitle }); }, [setAsk, askId, coachTitle]);
  // Round 42 (1): the tips open from the step's "Tips" chip.
  const footer = useContext(StepFooterCtx);
  const reg = footer?.reg, setTipsName = footer?.setTipsName;
  const hasTips = !!tips || !!visuals || faq.length > 0 || !!links;
  useEffect(() => { if (!reg || !hasTips || inline) return; return reg('tips'); }, [reg, hasTips, inline]);
  useEffect(() => { if (!inline) setTipsName?.(helpTitle); }, [setTipsName, helpTitle, inline]);
  const body = <>
        {visuals}
        <div style={{fontSize:15,lineHeight:1.55}}>{tips}</div>
        {faq.length > 0 && <div role="group" aria-label={l === 'fr' ? 'Questions fréquentes' : 'Common questions'} style={{marginTop:12}}>
          {faq.map((f,i)=><div key={i} style={{marginBottom:16}}>
            <p style={{fontSize:14,fontWeight:600,margin:'0 0 4px',color:D.char}}>{usEnglish(guideUnitText(l === 'en' ? ovenTopWord(f.q[l]) : f.q[l], units, l), l)}</p>
            <p style={{fontSize:14,lineHeight:1.6,margin:0,color:D.ash}}>{/* Round 110 (4): the answers in the reader's English too ("colour", "top element"). */}{usEnglish(guideUnitText(l === 'en' ? ovenTopWord(f.a[l]) : f.a[l], units, l), l)}</p>
          </div>)}
        </div>}
        {links && <div data-tips-links style={{ marginTop: 8, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>{links}</div>}
  </>;
  if (inline) return hasTips ? <details data-starter-advice style={{ marginTop: 8 }}>
        <summary className="bh-chevron" style={{ minHeight: 44, padding: '10px 0', cursor: 'pointer', fontSize: 15, color: D.terra }}>{inline.label}</summary>
        {body}
      </details> : null;
  if (footer) return hasTips ? <div data-step-panel="tips" data-tips-title={helpTitle} hidden={footer.panel !== 'tips'} style={{ marginTop: 8 }}>{body}</div> : null;
  return (
    <div>
      <details style={{ marginTop:16, borderTop:`1px solid ${D.border}`, paddingTop:8 }}>
        <summary className="bh-chevron" style={{minHeight:44,padding:'10px 0',cursor:'pointer',fontSize:16}}>{helpTitle}</summary>
        {body}
      </details>
    </div>
  );
}

// ── External link ────────────────────────────────────
function ExtLink({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" style={{
      color: D.terra, fontSize: '12px',
      fontFamily: 'var(--font-ui)',
      textDecoration: 'underline', textUnderlineOffset: '2px',
    }}>{label} →</a>
  );
}

function StepVisual({ kind, includeSpiral = false, locale, caption = true }: { includeSpiral?: boolean; kind: 'mix' | 'spiral' | 'fold' | 'poolish' | 'biga' | 'starter'; locale: string;
  /** Round 84: false where the caption repeats the step's own instruction or readiness line; it stays the photo's alt text. */
  caption?: boolean }) {
  const fr = locale === 'fr';
  const figures: Record<string, [string, string, string][]> = {
    starter: [['/images/approved/leavening-v2/starter.webp', 'Look for a clear rise, bubbles and a rounded top before it collapses.', 'Observez une nette montée, des bulles et un dessus bombé avant qu’il ne retombe.']],
    mix: [['/step-visuals/windowpane-v1.webp', 'Gently stretch a small piece; if it tears at once, let the dough rest, then test again.', 'Étirez doucement un petit morceau ; s’il se déchire aussitôt, laissez reposer la pâte, puis réessayez.']],
    spiral: [['/step-visuals/spiral-pumpkin-wide-v1.webp', 'Spiral mixer: the dough gathers into a rounded “pumpkin” shape. This is a development cue, not a precise endpoint; also check stretch and temperature.', 'Pétrin à spirale : la pâte se rassemble en forme de « citrouille ». C’est un indice de développement ; vérifiez aussi son élasticité et sa température.']],
    fold: [['/step-visuals/bowl-fold-v1.webp', 'Bowl fold: lift one edge gently, then fold it over the middle. Turn the bowl and repeat without tearing.', 'Rabat en cuve : étirez doucement un bord, puis repliez-le au centre. Tournez le bol et répétez sans déchirer.'], ['/step-visuals/coil-fold-v2.webp', 'Coil fold: support the middle from underneath with both hands. Lift gently, then lower so the ends tuck under. Turn the container for the next side.', 'Rabat en bobine : soutenez le milieu par dessous avec les deux mains. Soulevez doucement, puis reposez pour replier les extrémités dessous. Tournez le bac pour le côté suivant.']],
    poolish: [['/preferment-photos/poolish-v1.webp', 'Poolish is loose and bubbly as it matures. Judge its rise and surface as well as the schedule.', 'La poolish est souple et bulleuse à maturité. Observez sa montée et sa surface, en complément du planning.']],
    biga: [['/preferment-photos/biga-v1.webp', 'Biga starts rough, not smooth. When mature, break a piece open to check for aeration inside.', 'La biga commence en morceaux irréguliers. À maturité, ouvrez un morceau pour observer les alvéoles à l’intérieur.']],
  };
  return <div style={{ margin: '14px 0' }}><p style={{fontSize:16,fontWeight:600,margin:0,color:D.char}}>{fr ? 'Les signes à observer' : 'What to look for'}</p>
    {[...figures[kind], ...(includeSpiral ? figures.spiral : [])].map(([src,en,french]) => <figure key={src} style={{margin:'12px 0'}}><img src={src} alt={fr ? french : en} loading="lazy" style={{display:'block',width:'100%',maxHeight:280,objectFit:'contain',borderRadius:12}}/>{caption && <figcaption style={{fontSize:14,lineHeight:1.45,marginTop:8}}>{fr ? french : en}</figcaption>}</figure>)}
  </div>;
}

// The cooling allowance lives with the serving-time rules, shared with the bake-time note (page.tsx).
export { breadCoolingRange };

// ── Main component ───────────────────────────────────
const TERM_TO_STEPID: Record<string, string> = {
  windowpane:        'mix',
  bulk_fermentation: 'bulk',
  poke_test:         'proof',
  preferment_ready:  'poolish',
  shape_check:       'shape',
  score_technique:   'score',
  stretch_bake:      'open',
};

/** Round 78: one row of "All steps" (a step with its time, its folds, the wait after it). */
interface SheetRow { n: number; at: number; title: string; done: boolean; folds: string | null; waits: { text: string; busy: boolean }[];
  /** Round 82: a fold page's own minute (several mixer batches). `folds` holds a page's actions and times. */
  exact?: boolean; /** An oven step (Baking & serving). */ oven?: boolean }
/** Round 78 (owner): "All steps" / « Toutes les étapes », the overview as a bottom sheet over the step being read. A dialog:
 *  Close, the backdrop, Escape and the browser's Back close it; the focus stays inside and returns where it was; the page
 *  keeps its step and scroll. Day headings, one row per step (time, title, its folds), the waits between rows as quiet
 *  lines; marks: done (the tick), the due step ("Now") and the step being read ("Reading"), each on its own. A row opens
 *  its step. Its top holds the plan's summary links (Adjust timing, Add to my calendar, the clash line) and the start. */
function AllStepsSheet({ fr, locale, rows, reading, due, dueNow, subtitle, summary, onPick, onClose, openedBy, toppings }: {
  fr: boolean; locale: string; rows: SheetRow[]; reading: number; due: number; dueNow: boolean; subtitle: ReactNode; summary?: ReactNode;
  /** The control that opened the sheet: WebKit does not focus a tapped button, so the focus at open can be the body. */
  openedBy?: HTMLElement | null;
  onPick: (n: number) => void; onClose: () => void; toppings?: { title: string; line: string; done: boolean; onPick: () => void };
}) {
  const panel = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const closeNow = useRef(onClose); closeNow.current = onClose;
  const openedByAtOpen = useRef(openedBy);
  useEffect(() => {
    const active = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;
    const opener = openedByAtOpen.current ?? active;
    const scrollY = window.scrollY;
    // The browser's Back closes the sheet: one history entry while it is open, taken back by any other close.
    let popped = false;
    const token = Date.now();
    try { history.pushState({ ...(history.state ?? {}), bhAllSteps: token }, ''); } catch {}
    const onPop = () => { popped = true; closeNow.current(); };
    window.addEventListener('popstate', onPop);
    // Escape closes it wherever the focus is (a control inside it that re-rendered can leave the focus on the page).
    const onEsc = (event: KeyboardEvent) => { if (event.key === 'Escape' && !event.defaultPrevented) { event.preventDefault(); closeNow.current(); } };
    document.addEventListener('keydown', onEsc);
    closeRef.current?.focus({ preventScroll: true });
    // The row being read stays in view on open (inside the sheet only; the page keeps its place).
    const p = panel.current, row = p?.querySelector<HTMLElement>('[data-sheet-reading]');
    if (p && row) { const r = row.getBoundingClientRect(), b = p.getBoundingClientRect(), head = p.querySelector('[data-sheet-head]')?.getBoundingClientRect().height ?? 0;
      if (r.bottom > b.bottom - 8 || r.top < b.top + head) p.scrollTop += r.top - b.top - head - Math.max(0, (b.height - head - r.height) / 2); }
    return () => {
      window.removeEventListener('popstate', onPop);
      document.removeEventListener('keydown', onEsc);
      const restore = () => { if (Math.abs(window.scrollY - scrollY) > 1) window.scrollTo({ top: scrollY, behavior: 'instant' }); };
      // The page keeps its place, also once the history entry taken back has popped.
      // Only the sheet's own entry is taken back: a close caused by leaving for another section (Adjust timing opens the
      // Recipe's editor) keeps the page's new entry.
      // Checked after the page's own effects of this render: a navigation it pushed means the entry is no longer ours.
      if (!popped) setTimeout(() => { if (history.state?.bhAllSteps !== token) return;
        const once = () => { window.removeEventListener('popstate', once); requestAnimationFrame(restore); };
        window.addEventListener('popstate', once); try { history.back(); } catch { window.removeEventListener('popstate', once); } }, 0);
      restore(); requestAnimationFrame(restore);
      if (opener && document.contains(opener) && !opener.closest('[hidden]') && opener.offsetParent !== null) opener.focus({ preventScroll: true });
    };
  }, []);
  const onKey = (event: React.KeyboardEvent) => {
    if (event.key !== 'Tab' || !panel.current) return;
    const items = Array.from(panel.current.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')).filter(el => !el.hasAttribute('disabled') && el.offsetParent !== null);
    if (!items.length) return;
    const first = items[0], last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  };
  return createPortal(<div data-all-steps-sheet onKeyDown={onKey} style={{ position: 'fixed', inset: 0, zIndex: 1000 }}>
    <div aria-hidden="true" data-sheet-backdrop onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(43,36,32,.38)' }} />
    <div ref={panel} role="dialog" aria-modal="true" aria-labelledby="bh-all-steps-title" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: '88vh', overflowY: 'auto', overscrollBehavior: 'contain', background: 'var(--card, #fff)', borderRadius: '18px 18px 0 0', padding: '18px 16px calc(24px + env(safe-area-inset-bottom, 0px))', boxShadow: '0 -4px 24px rgba(43,36,32,.12)', maxWidth: 680, margin: '0 auto' }}>
      <div data-sheet-head style={{ position: 'sticky', top: -18, zIndex: 1, margin: '-18px -16px 0', padding: '18px 16px 4px', background: 'var(--card, #fff)', borderRadius: '18px 18px 0 0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <h2 id="bh-all-steps-title" style={{ margin: 0, fontFamily: 'var(--font-display, Georgia, serif)', fontSize: 24, fontWeight: 700, lineHeight: 1.2, color: D.char }}>{fr ? 'Toutes les étapes' : 'All steps'}</h2>
        <button ref={closeRef} type="button" data-sheet-close onClick={onClose} style={{ minHeight: 44, minWidth: 44, padding: '10px 0 10px 8px', border: 0, background: 'transparent', font: 'inherit', fontSize: 16, color: D.terra, cursor: 'pointer' }}>{fr ? 'Fermer' : 'Close'}</button>
      </div>
      <p data-sheet-start style={{ margin: '2px 0 8px', fontSize: 14, color: D.smoke }}>{subtitle}</p>
      {summary && <div data-sheet-summary>{summary}</div>}
      {rows.map((row, i) => {
        const topping = toppings && (row.oven && !rows[i - 1]?.oven) ? <button type="button" data-sheet-toppings onClick={toppings.onPick} className="bh-sheet-toppings"><span className="bh-sheet-title">{toppings.title}{toppings.done && <span className="bh-visually-hidden">{fr ? ' · fait' : ' · done'}</span>}</span><span className="bh-sheet-sub">{toppings.line}</span></button> : null;
        const day = row.at ? lineDay(new Date(row.at), locale) : '';
        const before = i > 0 && rows[i - 1].at ? lineDay(new Date(rows[i - 1].at), locale) : '';
        const header = day && day !== before ? <h3 style={{ margin: '14px 0 2px', fontSize: 15, fontWeight: 700, color: D.terra }}>{day}</h3> : null;
        const isReading = row.n === reading, isDue = row.n === due && dueNow;
        return <Fragment key={row.n}>
          {topping}{header}
          <button type="button" data-sheet-row={String(row.n)} data-sheet-reading={isReading || undefined} data-sheet-now={isDue || undefined} data-sheet-done={row.done || undefined}
            aria-current={isReading ? 'step' : undefined} onClick={() => onPick(row.n)} className="bh-sheet-row">
            <span className="bh-sheet-time">{row.at ? (row.exact ? formatClock(new Date(row.at), locale) : formatPlanClock(new Date(row.at), locale)) : ''}</span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span className="bh-sheet-title">{row.title}{row.done && <span className="bh-visually-hidden">{fr ? ' · fait' : ' · done'}</span>}</span>
              {row.folds && <span data-sheet-actions className="bh-sheet-sub">{row.folds}</span>}
              {isDue && <span className="bh-sheet-now" data-sheet-mark="now">{fr ? 'Maintenant' : 'Now'}</span>}
              {isReading && <span data-sheet-mark="reading" className="bh-visually-hidden">{fr ? ' · vous lisez' : ' · reading'}</span>}
            </span>
            {row.done && <span aria-hidden="true" className="bh-done-mark" data-on="true"><svg width="12" height="10" viewBox="0 0 12 10" fill="none"><path d="M1.5 5.2 4.6 8.2 10.5 1.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg></span>}
          </button>
          {row.waits.map((w, k) => <p key={k} data-sheet-wait={w.busy ? undefined : ''} data-sheet-busy={w.busy ? '' : undefined} style={{ margin: 0, padding: '2px 0 6px 80px', fontSize: 14, color: w.busy ? D.ash : D.smoke }}>{w.text}</p>)}
        </Fragment>;
      })}
    </div>
  </div>, document.body);
}

export default function BakeGuide({mixAnswered=false,prefAnswered=false,measure,takeOutNote,sharedOven,sharedStarterFeed,jarSteps,feedGrams,jarOut,onStarterFed, onStarterFedAt, onStartNow, onMixDoneAt, onNotYet, arrival, onArrived, onStarterUnfed, starterFedTimes, starterFeedRecords, mixingMade,onMixStarted,onMixComplete,preparationMade, onPreparationComplete,
  onSave,onShare,onRepeat,resultNotes,onResultNotesChange,sessionSaved,onBakedChange,completionEnabled=true,
  schedule: plannedSchedule, mixerType, styleKey, kitchenTemp, fridgeTemp = 4, measuredWaterTemp, onMeasuredWaterTempChange, waterMethod, onWaterMethodChange, spiralIceConfirmed, onSpiralIceConfirmedChange, mixingBatches, mixerCapacityG, onMixingBatchesChange, waterSource = 'room', onWaterSourceChange, numItems,
  prefermentType, oil, hydration, ovenType, ovenConstruction, prefStartTime, feedTime, starterEvents,
  feed2Time = null, fridgeOutTime = null,
  starterState = 'rt_fed', starterMature = true, starterHasRye = false,
  usingPeak2 = false, planningMode = 'last_fed',
  feedRatio = 1, starterLocation = 'rt', levainBulkFactor,
  units, locale,
  afterSteps, onBackToRecipe, backSection, onOverviewChange, onNavigateToPizzaParty, pizzaActionLabel, pizzasChosen, onNavigateToFillings, fillingsActionLabel, onPrepareFillings, recipe, simpleMode, addSeeds,
  leftOut, starterReady = null, shapingNote = null, ballsUsedH = 0, strip, bakeName, headNote, backNote, sectionLink, otherBakeDue = null, toppingsRow, phase, active = true, onClockStep, onNavigateToCooking, onStepCount, maestroFacts, onNavigateToPreparation, progressTarget, pizzaDiameterCm, bakeCount, trayCm, onStarterCheck,
  progressScope, previousNote, planUnaccepted = false, mixStarted = false, prefStarted = false, lateAnswering = false, mixDoneAt, prefDoneAt, mixDoneStated, prefDoneStated, bakeEnd, ovenHeatMin, mixNowClash, onOtherBake, canMoveBake, ballsGoBack = false, onMixTimeChange, onPrefTimeChange,
  lineBlocks, linePreferment, onRate, onMoveBake, sheetSummary, prepRangeText,
}: BakeGuideProps) {
  const [doneFolds, setDoneFolds] = useState<Set<string>>(new Set());
  const [tickedAt, setTickedAt] = useState<Record<string, number>>({});
  // Round 124: the folds after one ticked late keep their spacing from it (`withLateFolds`).
  const schedule = useMemo(() => withLateFolds(plannedSchedule, doneFolds, tickedAt, RECORDED_ON_PLAN_MS), [plannedSchedule, doneFolds, tickedAt]);
  const u = units ?? 'metric';
  const l = locale === 'fr' ? 'fr' : 'en';
  const enriched = !!recipe?.enrichment;
  // Round 47 (4): with Cups on, a feed reads its cups beside the weights ("≈ 2 tbsp starter, ¼ cup + 3 tbsp flour, 3 tbsp water").
  const feedCups = (seed: number, part: number) => {
    const c = (kind: 'starter' | 'flour' | 'water', g: number) => (cupsLine(kind, g, u, l) ?? (g > 0 ? `≈ ${volumeText(kind === 'water' ? 'water' : kind, g, u, l)}` : '')).replace(/^≈ /, '').replace(/^(About|Environ) /, '').replace(/, (stirred down|remué)$/, '');
    return l === 'fr' ? ` · ≈ ${c('starter', seed)} de levain, ${c('flour', part)} de farine, ${c('water', part)} d’eau` : ` · ≈ ${c('starter', seed)} starter, ${c('flour', part)} flour, ${c('water', part)} water`;
  };
  const preMixAutolyse=preMixAutolyseMinFor(mixerType,styleKey);
  const autolyseAction=schedule.availabilityActions?.find(action=>action.id==='autolyse');
  // Round 55: hours from the mixing step's start (the autolyse) to 15 minutes after the starter/yeast and salt go in.
  const lateMixAfterGuideH = (() => { const mixAct = schedule.availabilityActions?.find(a => a.id === 'mix');
    return autolyseAction && mixAct && +mixAct.at > +autolyseAction.at ? (+mixAct.at - +autolyseAction.at) / 3600000 + 0.25 : undefined; })();
  /** Round 118 (4): Home, the bar and the Recipe ask about the mix once its own length and 15 minutes have passed (R6,
   *  `onTimeMs`). The step itself still offers "Yes · Not yet" from 15 minutes in: a baker who has not begun answers there. */
  const mixAskAfterMs = onTimeMs(Math.ceil((schedule.mixingDurationH ?? 0) * 4 - 1e-6) / 4 /* the step's length as shown, on the plan's quarter hours */, lateMixAfterGuideH !== undefined ? lateMixAfterGuideH - 0.25 : 0);
  const [learnTerm, setLearnTerm] = useState<string | null>(null);
  // Round 60 (a): Baking & serving is a list like Preparation (rows open in place); only the phase-less guide pages.
  const [currentStep, setCurrentStep] = useState(phase ? 0 : 1);
  // Round 46 (B): Preparation opens its steps in place, one at a time. 0: the clock's rule (the step due within 30
  // minutes); a step number: the step the baker opened (it stays open until the baker opens another or closes it);
  // -1: the baker closed it.
  const [openRow, setOpenRow] = useState(0);
  const scrollRowRef = useRef(0);
  /** Round 82: the page model of this render, for the effects declared before it (scroll, landing). */
  const pagesRef = useRef<{ pageKeyOf: (n: number) => number; headStepOf: (key: number) => number }>({ pageKeyOf: n => n, headStepOf: n => n });
  /** Round 78: the step last read in this bake (kept with the bake, `:open:view`), where a preview reopens. */
  const rememberedRead = useRef(0);
  /** Round 81: the step last read in Baking & serving (kept with the bake, `:open:cook:view`). */
  const rememberedCook = useRef(0);
  /** Round 78: the green line's time on the step being read (reported to the bar with the clock's step). */
  /** The page being read, told to the bar and to the buttons that lead back here. */
  const readRef = useRef<{ title: string; at: number; cooking: boolean; done: boolean } | undefined>(undefined);
  // The Now/Next mark follows the clock while Preparation stays open.
  const [, clockTick] = useReducer((x: number) => x + 1, 0);
  useEffect(() => { if (!phase) return; const t = setInterval(clockTick, 60000); return () => clearInterval(t); }, [phase]);
  const [totalSteps, setTotalSteps] = useState(0);
  useEffect(() => { if (totalSteps > 0 && currentStep > totalSteps) setCurrentStep(totalSteps); }, [totalSteps, currentStep]);
  useEffect(() => { if (phase === 'preparation') onOverviewChange?.(currentStep === 0); }, [phase, currentStep, onOverviewChange]);
  const [loadedProgressKey,setLoadedProgressKey]=useState<string|null>(null);
  // The clock's step, read by effects declared before it is computed.
  const markRef = useRef<{ step: number; kind: 'now' | 'next'; cooking: boolean } | null>(null);
  const [doneSteps, setDoneSteps] = useState<Set<number>>(new Set());
  const foldScrollRef = useRef<string | null>(null);
  /** Round 77 (B): the next scroll brings the step's own question into view (a missed step the plan depends on). */
  const questionScrollRef = useRef(false);
  const [activeBatch, setActiveBatch] = useState(0);
  // Batches are listed together ("for each batch"); there is no per-batch tap to move on.
  void activeBatch;
  const batch = recipe ? mixingBatchPlan(recipe, mixerType, mixingBatches, 0, mixerCapacityG) : null;
  const batchPortions = recipe && batch && batch.count > 1 ? Array.from({length: batch.count}, (_, i) => mixingBatchPlan(recipe, mixerType, mixingBatches, i, mixerCapacityG).portion) : null;
  const stepRefs = useRef<(HTMLDivElement | null)[]>([]);
  /** The step the overview opened for the baker (round 26, B1.1): it stays open until ticked or another is opened. */
  const pinnedOpen = useRef(0);
  /** When the page was last hidden: a return to the foreground says how long the baker was away. */
  const hiddenAt = useRef(0);
  /** Round 102: the guide's own arrivals, a page loaded inside the bake ('reload') and a return to the foreground
   *  ('return'). They wait for the guide to be on screen and belong to the section then shown; an arrival from the page
   *  replaces them. */
  const ownArrival = useRef<GuideArrival | null>(null);
  /** The page's arrival already consumed (its number). */
  const seenArrival = useRef(0);
  const focusRequestedStep = useRef<number | null>(null);
  const previousGuideView = useRef({active:false,phase});
  const viewedPhase = useRef<'preparation' | 'cooking' | undefined>(undefined);
  const phasePositions = useRef<Partial<Record<'preparation' | 'cooking', number>>>({});
  /** Round 81 (owner, 19 Dec 2026): the oven's steps live in Baking & serving only. A step of the other section (a row of
   *  "All steps", the oven step the clock names) opens that section on that step. Round 102: the page issues the arrival
   *  that names the step; the guide of that section opens it (one path, no row set here beside it). */
  function goToSectionStep(step: number) {
    const target = stepRefs.current[step]?.dataset.guidePhase === 'cooking' ? 'cooking' : 'preparation';
    if (target === 'cooking') onNavigateToCooking?.(step); else onNavigateToPreparation?.(step);
  }
  /** Round 60 (a): Baking & serving, open on this step (Preparation's "Baking & serving →" while the oven is on). */
  function navigateGuideStep(step: number) {
    const targetPhase = stepRefs.current[step]?.dataset.guidePhase;
    // Round 81: a step of the other section opens that section on it (each step lives in one section).
    if (phase && targetPhase && targetPhase !== phase) { goToSectionStep(step); return; }
    // Round 46 (B): in Preparation a step opens in place on the list. Round 60 (a): Baking & serving too.
    // Round 77 (B): a missed step the plan depends on opens with its question in view.
    if (phase === 'preparation' && targetPhase === phase && missedKeyStep(clockSteps(), Date.now())?.step === step) questionScrollRef.current = true;
    if (phase && targetPhase === phase) {
      // Round 82: the page that shows the step (one kitchen visit can hold several steps).
      const key = pagesRef.current.pageKeyOf(step) || step;
      pinnedOpen.current = 0; scrollRowRef.current = key;
      setOpenRow(key); setCurrentStep(0); setScrollNow(n => n + 1);
      return;
    }
    focusRequestedStep.current = step;
    pinnedOpen.current = 0;
    setCurrentStep(step);
  }
  // Batch CI (round 60 follow-up): each section keeps the row the baker opened there. Both lists share `openRow`, so
  // opening the Bake row in Baking & serving closed Preparation's open step (a late toppings detour no longer returned
  // to its dough step). Leaving a section remembers its row; arriving restores that section's (0: the clock's rule).
  const openRowByPhase = useRef<Partial<Record<'preparation' | 'cooking', number>>>({});
  const openRowPhase = useRef(phase);
  useEffect(() => {
    const prev = openRowPhase.current;
    openRowPhase.current = phase;
    if (!prev || !phase || prev === phase) return;
    openRowByPhase.current[prev] = openRow;
    const back = openRowByPhase.current[phase] ?? 0;
    if (back !== openRow) setOpenRow(back);
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps
  const [scrollNow, setScrollNow] = useState(0);
  const scrollOnlyRef = useRef(false);
  const openRowSeen = useRef(false);
  // Round 81: each section remembers the step last read in it (Preparation `:open:view`, Baking & serving `:open:cook:view`).
  useEffect(() => { if (!openRowSeen.current) { openRowSeen.current = true; return; }
    const cook = openRow > 0 && stepRefs.current[openRow]?.dataset.guidePhase === 'cooking';
    if (cook) rememberedCook.current = openRow; else if (openRow > 0) rememberedRead.current = openRow;
    try { if (cook) localStorage.setItem(progressKey + ':open:cook:view', String(openRow)); else if (openRow) localStorage.setItem(progressKey + ':open:view', String(openRow)); else localStorage.removeItem(progressKey + ':open:view'); } catch {} }, [openRow]); // eslint-disable-line react-hooks/exhaustive-deps
  // Round 46 (B): the row opened in place comes into view under the bars.
  useEffect(() => {
    const step = scrollRowRef.current;
    if (!step || !active) return;
    scrollRowRef.current = 0;
    // Round 50 (3): landing on Now only scrolls; the arrival focus stays on the page's title (usePageTop).
    const scrollOnly = scrollOnlyRef.current; scrollOnlyRef.current = false;
    // Round 82: a page key scrolls to the card that opens its page.
    const el = stepRefs.current[phase ? pagesRef.current.headStepOf(step) : step];
    if (!el || el.hidden) return;
    if (!scrollOnly) el.focus({ preventScroll: true });
    const headerBottom = Math.max(0, document.querySelector('.bh-header-stack')?.getBoundingClientRect().bottom ?? 0,
      document.querySelector('.bh-bake-navigator')?.getBoundingClientRect().bottom ?? 0) + 12;
    // Round 52 (1): "Now: Fold 1 ↓" brings that fold's tick into view inside the rise card.
    const fold = foldScrollRef.current ? el.querySelector(`[data-fold-tick="${foldScrollRef.current}"]`) : null;
    foldScrollRef.current = null;
    const question = questionScrollRef.current ? el.querySelector('[data-late-question]') : null;
    questionScrollRef.current = false;
    // Round 78: a page change in the direct guide moves the focus to the new step's title and the page to its top; a
    // fold named by a reminder or a missed step's question is brought into view instead. Round 81: Baking & serving too.
    if (phase) {
      if (!scrollOnly) el.querySelector<HTMLElement>('[data-direct-title]')?.focus({ preventScroll: true });
      const target = fold ?? question;
      if (!target) { window.scrollTo({ top: 0, behavior: 'instant' }); return; }
      const t = target.getBoundingClientRect();
      if (t.top < headerBottom || t.top > window.innerHeight * .6) window.scrollTo({ top: Math.max(0, t.top + window.scrollY - headerBottom), behavior: 'instant' });
      return;
    }
    const r = (fold ?? question ?? el).getBoundingClientRect();
    if (r.top < headerBottom || r.top > window.innerHeight * .6) window.scrollTo({ top: Math.max(0, r.top + window.scrollY - headerBottom), behavior: 'instant' });
  }, [openRow, active, scrollNow, phase]);
  useEffect(() => { setTotalSteps(stepRefs.current.filter(Boolean).length); });
  const t = useTranslations('bakeGuide');
  const rootT = useTranslations();
  const _fmtLocale = useLocale();
  const _isFr = _fmtLocale === 'fr';
  // A changed recipe/schedule must never inherit another bake's completion. With the bake's own id the
  // ticks belong to that bake: a late feed that shifts the plan, or switching to another bake and back,
  // keeps them; without one, the schedule snapshot keys them as before (17 Nov 2026 retention round 2).
  const legacyProgressKey = 'bh_guide_done_v2:' + JSON.stringify({
    styleKey, mixerType, numItems, prefermentType, oil, hydration, ovenType,
    schedule: plannedSchedule, prefStartTime, feedTime, feed2Time, starterEvents: starterEvents?.map(event => ({kind:event.kind,time:event.time})), recipe, mixingBatches,
  });
  const progressKey = progressScope ? 'bh_guide_done_v2:' + JSON.stringify({bake: progressScope}) : legacyProgressKey;
  const currentSignatures = () => guideStepSignatures(stepRefs.current.map(el => el ? { phase: el.dataset.guidePhase, title: el.dataset.guideTitle } : null));
  const knownSignatures = useRef<string[]>([]);
  const saveProgress = (steps: Iterable<number>) => {
    try {
      localStorage.setItem(progressKey, JSON.stringify([...steps]));
      localStorage.setItem(progressKey + ':steps', JSON.stringify(currentSignatures()));
    } catch {}
  };
  useEffect(() => {
    focusRequestedStep.current = null;
    // The step last read comes back with the bake, to be judged by the arrival (round 102): a page loaded inside the bake
    // is a 'reload' arrival (kept only when not ticked and not behind a due step, within a short absence); Home, a
    // resumed bake or another bake opened arrive from the page and replace it.
    { let kept = 0, seen = 0; try { kept = Number(localStorage.getItem(progressKey + ':open:view')) || 0;
        seen = Number(localStorage.getItem(progressKey.replace('bh_guide_done_v2:', 'bh_guide_seen_v1:'))) || 0; } catch {}
      // Round 78: Preparation reopens the step last read (a live bake then lands on its due step, below).
      rememberedRead.current = Number.isInteger(kept) && kept > 0 ? kept : 0;
      let cookKept = 0; try { cookKept = Number(localStorage.getItem(progressKey + ':open:cook:view')) || 0; } catch {}
      rememberedCook.current = Number.isInteger(cookKept) && cookKept > 0 ? cookKept : 0;
      // Round 81: Baking & serving reopens its own step last read.
      const own = phase === 'cooking' ? rememberedCook.current : rememberedRead.current;
      setOpenRow(phase && own > 0 ? own : 0); pinnedOpen.current = 0; hiddenAt.current = 0;
      openRowByPhase.current = {};
      ownArrival.current = { n: 0, way: 'reload', section: phase ?? 'preparation', awayMs: seen > 0 ? Math.max(0, Date.now() - seen) : Infinity }; }
    viewedPhase.current = undefined;
    phasePositions.current = {};
    try {
      const saved=JSON.parse(localStorage.getItem(progressKey+':view')??'{}');
      for(const key of ['preparation','cooking'] as const){
        const index=saved[key];
        if(Number.isInteger(index)&&index>=0&&(index===0||stepRefs.current[index]?.dataset.guidePhase===key))phasePositions.current[key]=index;
      }
    } catch {}
    let completed: number[] = [];
    let savedSignatures: string[] = [];
    try {
      const raw = localStorage.getItem(progressKey) ?? (progressScope ? localStorage.getItem(legacyProgressKey) : null);
      const stored: unknown = JSON.parse(raw ?? '[]');
      if (Array.isArray(stored)) completed = stored.filter((value): value is number =>
        typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= 30);
      const savedSteps: unknown = JSON.parse(localStorage.getItem(progressKey + ':steps') ?? '[]');
      // The list is saved with an empty slot 0 (steps count from 1), which reads back as null: it was refused as
      // "not all strings", so a restored bake never matched its ticks to its steps.
      if (Array.isArray(savedSteps) && savedSteps.every(sig => sig === null || typeof sig === 'string')) { savedSignatures = savedSteps.map(sig => typeof sig === 'string' ? sig : ''); completed = remapCompletedSteps(completed, savedSignatures, currentSignatures()); }
    } catch {}
    // Round 101 (3): a restored bake matches each tick to its step by title: once "Take starter out of the fridge" had
    // left the list (its feed's time had come), its tick sat on the feed that took its number. Where the steps are not
    // on the page yet, the saved titles wait for them and the effect below does the matching; a tick whose step is gone
    // is dropped, never moved.
    { const current = currentSignatures(); knownSignatures.current = current.some(Boolean) ? current : savedSignatures; }
    setDoneSteps(new Set(completed));
    try { const at: unknown = JSON.parse(localStorage.getItem(progressKey + ':at') ?? '{}');
      setTickedAt(at && typeof at === 'object' && !Array.isArray(at) ? Object.fromEntries(Object.entries(at as Record<string, unknown>).filter((e): e is [string, number] => typeof e[1] === 'number')) : {}); } catch { setTickedAt({}); }
    try { const folds: unknown = JSON.parse(localStorage.getItem(progressKey + ':folds') ?? '[]');
      setDoneFolds(new Set(Array.isArray(folds) ? folds.filter((f): f is string => typeof f === 'string' && /^fold-\d+(-batch-\d+)?$/.test(f)) /* round 55: a later batch's folds too (Montréal) */ : [])); } catch { setDoneFolds(new Set()); }
    try { setActiveBatch(Math.max(0, Number(localStorage.getItem(progressKey + ':batch')) || 0)); } catch { setActiveBatch(0); }
    let firstUndone = 1;
    while (completed.includes(firstUndone)) firstUndone++;
    setCurrentStep(phase&&phasePositions.current[phase]!==undefined?phasePositions.current[phase]!:(phase==='preparation'&&completed.length===0?0:firstUndone));
    setLoadedProgressKey(progressKey);
  }, [progressKey]); // eslint-disable-line react-hooks/exhaustive-deps
  // The plan changed under the same bake (a late feed adds a refresh, a new plan drops one): each tick
  // follows its step instead of staying on a number that now names another step.
  useEffect(() => {
    if (loadedProgressKey !== progressKey) return;
    const now = currentSignatures();
    if (!now.some(Boolean)) return;
    const before = knownSignatures.current;
    knownSignatures.current = now;
    if (!before.length || before.join('\n') === now.join('\n')) return;
    // Round 124: the open page follows its step too ("Balls out of the fridge? Yes" drops the second-half step before the
    // preheat: the page slid from the preheat to the bake).
    const follow = (n: number) => { const to = n > 0 && before[n] ? now.indexOf(before[n]) : -1; return to > 0 ? to : n; };
    if (openRow > 0 && follow(openRow) !== openRow) setOpenRow(follow(openRow));
    if (currentStep > 0 && follow(currentStep) !== currentStep) setCurrentStep(follow(currentStep));
    if (!doneSteps.size) return;
    const moved = remapCompletedSteps(doneSteps, before, now);
    if (moved.join() === [...doneSteps].sort((a, b) => a - b).join()) return;
    setDoneSteps(new Set(moved));
    saveProgress(moved);
  });
  // Round 122: the balls put back in the fridge for a later bake: their take-out is ahead again (page.tsx ballsBackFor).
  const untickRef = useRef<(at: number) => void>(() => {});
  useEffect(() => { const on = (e: Event) => untickRef.current(Number((e as CustomEvent).detail)); window.addEventListener('bh-untick', on); return () => window.removeEventListener('bh-untick', on); }, []);



  // Browsing and completion are independent. Each destination resumes its last
  // viewed detail; overview browsing preserves it. Explicit navigation takes precedence.
  useEffect(() => {
    if (!active || !phase || loadedProgressKey !== progressKey) return;
    const changedPhase = viewedPhase.current !== phase;
    viewedPhase.current = phase;
    const belongsToPhase = currentStep === 0 || stepRefs.current[currentStep]?.dataset.guidePhase === phase;
    const explicitNavigation = focusRequestedStep.current === currentStep && currentStep > 0;
    if (belongsToPhase && (!changedPhase || explicitNavigation)) {
      if(currentStep > 0) phasePositions.current[phase] = currentStep;
      if(loadedProgressKey===progressKey){
        try {localStorage.setItem(progressKey+':view',JSON.stringify(phasePositions.current));} catch {}
      }
      return;
    }
    const candidates = stepRefs.current.flatMap((el, index) => el?.dataset.guidePhase === phase ? [index] : []);
    const remembered = phasePositions.current[phase];
    // Baking & serving opens on the step the bar names (18 Nov 2026 retention round 3: it opened on an
    // unticked Preheat while the bar said "Now: Bake").
    const marked = markRef.current;
    // Round 46 (B): Preparation is one list (its steps open in place), so it always shows at 0; Baking & serving keeps
    // its pager (arriving from Preparation's list it opens on its overview, as from Preparation's overview before).
    // Round 60 (a): Baking & serving is a list too (its step the bar names opens in place, `overviewOpens`).
    void marked;
    const target = phase ? 0
      : remembered === 0 || (remembered !== undefined && candidates.includes(remembered))
      ? remembered
      : belongsToPhase ? currentStep : candidates.find(index => !doneSteps.has(index)) ?? candidates[0];
    if (target !== undefined) {
      phasePositions.current[phase] = target;
      setCurrentStep(target);
    }
  }, [active, phase, currentStep, doneSteps, totalSteps, loadedProgressKey, progressKey]);

  useEffect(() => {
    const samePage=previousGuideView.current.active&&previousGuideView.current.phase===phase;
    previousGuideView.current={active,phase};
    const requested=focusRequestedStep.current===currentStep;
    // Entering/reopening a section belongs to the page-level scroll reset.
    // Only an explicit next/previous instruction within this section may
    // bring its card into view; restoring remembered progress must not scroll.
    if(!active||!samePage){focusRequestedStep.current=null;return;}
    if(!requested||currentStep<=0)return;
    focusRequestedStep.current=null;
    const el=stepRefs.current[currentStep];
    if(!el||el.hidden)return;
    el.focus({preventScroll:true});
    const r=el.getBoundingClientRect();
    const headerBottom=Math.max(0,
      document.querySelector('.bh-header-stack')?.getBoundingClientRect().bottom??0,
      document.querySelector('.bh-bake-navigator')?.getBoundingClientRect().bottom??0)+12;
    if(r.top<headerBottom||r.top>window.innerHeight*.6){
      window.scrollTo({top:Math.max(0,r.top+window.scrollY-headerBottom),behavior:'instant'});
    }
  }, [currentStep,active,phase]);

  const isSourdough = recipe ? !!recipe.sourdough : isLevainStyle(styleKey);
  const breadProtocol = getBreadProtocol(styleKey);
  const hasPoachStep = breadProtocol?.cooking === 'boil-bake' && !!schedule.poachStart;
  // One piece is not "divided into 1 pieces": the line keeps the dough whole.
  const singlePiece = (line: string) => numItems !== 1 ? line : line
    .replace('Divide into {count} pieces of {weight} g', 'Keep the dough as one piece of {weight} g')
    .replace('Divisez en {count} pâtons de {weight} g', 'Gardez la pâte en un seul pâton de {weight} g')
    .replace('Cut {count} rectangles of about', 'Cut one rectangle of about')
    .replace('Découpez {count} rectangles d’environ', 'Découpez un rectangle d’environ');
  const profileSteps = (lines: readonly string[]) => lines.map(line => briocheSize(line, styleKey, recipe?.totalDough ? pieceWeightG(recipe.totalDough, numItems, recipe.wastePct) : 0)).map(line => ({ bold: guideUnitText(withLoafTin(smallLoafRim(singlePiece(line), styleKey, recipe?.totalDough ? pieceWeightG(recipe.totalDough, numItems, recipe.wastePct) : 0), styleKey, recipe?.totalDough ? pieceWeightG(recipe.totalDough, numItems, recipe.wastePct) : 0, u === 'imperial').replaceAll('{count}', String(numItems)).replaceAll('{weight}', String(Math.round(recipe?.totalDough ? pieceWeightG(recipe.totalDough, numItems, recipe.wastePct) /* round 127: the bowl's extra is not in the pieces */ : breadProtocol?.portions.weight ?? 100))), u, l), note: '' }));
  const fillingsAction = onNavigateToFillings && <button type="button" onClick={onNavigateToFillings} style={{width:'100%',minHeight:48,margin:'14px 0',border:0,borderRadius:10,background:D.terra,color:'white'}}>{fillingsActionLabel ?? (l === 'fr' ? 'Sandwichs et garnitures' : 'Sandwiches & fillings')} →</button>;
  const isBread       = !!breadProtocol || ['pain_campagne','pain_levain','baguette','pain_complet','pain_seigle','pain_au_seigle','fougasse','brioche','pain_mie','pain_viennois'].includes(styleKey);
  const isNeapolitan  = styleKey === 'neapolitan' || styleKey === 'contemporary';
  const isFougasse    = styleKey === 'fougasse';
  // Pitas are eaten warm (round 31, item 10): no cooling step; the bake is the last step.
  const servedWarm = isBread && SERVED_WARM_BREADS.includes(styleKey);
  const isBaguette    = styleKey === 'baguette';
  const isLoafTin     = ['brioche','pain_mie','pain_viennois','pain_seigle'].includes(styleKey);
  const isBoule       = ['pain_campagne','pain_levain','sourdough','pain_complet','pain_au_seigle'].includes(styleKey);
  // Pain de seigle: a rye paste, not a gluten dough. No folds and no poke test;
  // it is judged by the cracks on its surface.
  const isRye         = styleKey === 'pain_seigle';
  // A short rise that goes straight into the fridge: most of the growth happens cold.
  const briefBulk = !isSourdough && schedule.bulkFermHours < 0.25 && !schedule.availabilityActions?.some(a => a.id.startsWith('fold-'));
  const shortColdBulk = !isRye && !isSourdough && !!schedule.coldRetardStart && schedule.bulkFermHours < 2;
  // The rise's readiness cue (round 26, H6: a short rise before the fridge is judged by how it looks now).
  // Round 84 (D3, owner): one cue for the end of the rise, the same in the plan row, the step and the tips, with no universal
  // percentage (The Perfect Loaf, "The ultimate guide to bread dough bulk fermentation": several signs judged together).
  const bulkEndSign = l === 'fr' ? 'La pâte a pris du volume. Des bulles apparaissent sur les côtés, les bords sont légèrement bombés et la pâte tremble un peu quand on bouge le bol.' : 'Look for a visible rise, bubbles at the sides and gently rounded edges. The dough should wobble slightly when you move the bowl.';
  const riseReadyCue = shortColdBulk ? <><strong>{l==='fr'?'Prête quand':'Ready when'}</strong>{l==='fr'?' elle est lisse et légèrement gonflée.':' it looks smooth and a little puffy.'}</> : <><strong>{l==='fr'?'Prêt quand : ':'Ready when: '}</strong>{isRye ? (l==='fr'?'La pâte a un peu gonflé et de fines fissures apparaissent en surface.':'The dough has risen a little and fine cracks show on its surface.') : bulkEndSign}</>;
  /** Round 82: the rise's readiness sign as one sentence, for the page of the action that ends it ("Before shaping: …"). */
  const riseReadyText = shortColdBulk ? (l==='fr'?'Lisse et légèrement gonflée.':'Smooth and a little puffy.') : isRye ? (l==='fr'?'La pâte a un peu gonflé et de fines fissures apparaissent en surface.':'The dough has risen a little and fine cracks show on its surface.') : bulkEndSign;
  // Round 84 (D6): the wood-fire guide, opened in place from Preheat and Bake (pizza oven), with its sources.
  const woodFireLink = <details data-wood-fire style={{ width: '100%' }}>
    <summary className="bh-chevron" style={{ minHeight: 44, padding: '10px 0', cursor: 'pointer', fontSize: 15, color: D.terra }}>{l === 'fr' ? 'Faire un feu de bois' : 'Running a wood fire'}</summary>
    {WOOD_FIRE_GUIDE.map((f, i) => <div key={i} style={{ marginBottom: 14 }}>
      <p style={{ fontSize: 14, fontWeight: 600, margin: '0 0 4px', color: D.char }}>{f.q[l]}</p>
      <p style={{ fontSize: 14, lineHeight: 1.6, margin: 0, color: D.ash }}>{f.a[l]}</p>
    </div>)}
    <p data-wood-sources style={{ fontSize: 13, lineHeight: 1.5, margin: '4px 0 0', color: D.smoke }}>{WOOD_FIRE_SOURCES[l]}</p>
  </details>;
  // Round 84 (owner): the fridge-planning questions ("shorten or extend the fridge time", "no room in the fridge") live on How
  // it works, one link from the fridge steps.
  const changingPlanLink = <a data-changing-plan href={l === 'fr' ? '/fr/how-it-works#changing-the-plan' : '/how-it-works#changing-the-plan'} onClick={() => markPageBack()} style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, color: D.terra, textDecoration: 'underline', fontSize: 15 }}>{l === 'fr' ? 'Modifier le planning ›' : 'Changing the plan ›'}</a>;
  // Round 56: the clock is inside the rise (from its start to its end).
  const riseUnderWay = !!schedule.bulkFermStart && schedule.bulkFermHours > 0 && clockNow() >= +schedule.bulkFermStart && clockNow() < +schedule.bulkFermStart + schedule.bulkFermHours * 3600000;
  // Round 124 (p6: "about 330 g" for 320 g baguettes): a piece without the bowl's allowance, as it is weighed.
  const pieceWeight   = recipe?.totalDough ? pieceWeightG(recipe.totalDough, numItems, recipe.wastePct) : numItems * 750 / Math.max(1, numItems);
  // Lean breads without a protocol get style-specific oven cards (real
  // temperatures and times); null keeps the oven-keyed message steps.
  // Several pieces: if they don't all fit, the waiting ones leave the fridge relative to their own
  // turn (the shaped cold proof's warm-up), or go straight in when the bake is from the fridge.
  const shapedColdEnd = schedule.coldRetard2Start && schedule.coldRetard2End ? schedule.coldRetard2End : null;
  const roundsTakeOut: RoundsTakeOut = !shapedColdEnd ? null
    : !schedule.rtWarmupStart && +shapedColdEnd >= +schedule.bakeStart - 60000 ? { fromFridge: true }
    : { takeOutMin: Math.round((+schedule.bakeStart - +shapedColdEnd) / 60000) };
  // Round 70 (4): a Dutch oven bakes one loaf at a time: the next one's time, from the plan's bake.
  const nextLoadMin = isBread ? nextLoadMinutes(styleKey, pieceWeight, ovenType, numItems) : null;
  const nextLoadAt = nextLoadMin ? roundToQuarter(new Date(+schedule.bakeStart + nextLoadMin * 60000)) : null;
  const oneLoafFirst = !!nextLoadAt;
  const leanBake      = !breadProtocol && isBread ? leanBreadBake(styleKey, pieceWeight, ovenType, numItems, roundsTakeOut, nextLoadAt ? formatClock(nextLoadAt, _fmtLocale) : undefined) : null;
  // "Bake straight from the fridge" chosen: the cold proof runs up to the bake.
  // Several batches whose first fold waits for the last batch: one line says when.
  /** Round 128 (Tom: "Set 1, after 30 min" under a 45 % dough whose plan has no fold): a dry rolled dough is not folded. */
  const noFolds = dryRolledDough(styleKey, hydration);
  const batchFirstFoldShown = !noFolds && (schedule.batchMixWindows?.length ?? 0) > 1 && firstBatchFoldMinutes(schedule).length > 0 && firstBatchFoldMinutes(schedule)[0] !== scheduledFoldMinutes(schedule.bulkFermHours, styleKey)[0];
  const bakesFromFridge = !!leanBake && !!schedule.coldRetard2Start && !schedule.rtWarmupStart && !!schedule.coldRetard2End && +schedule.coldRetard2End >= +schedule.bakeStart - 60000;
  // Oven settings in message steps follow the unit system; small values there
  // are temperature differences ("loses 20–30°C") and stay as written.
  // Simple bakers never set a hydration: tips name the dough, not a percentage.
  const hydEn = simpleMode ? 'With a dough this wet' : `At ${hydration}% hydration`;
  const hydFr = simpleMode ? 'Avec autant d’eau dans la pâte' : `À ${hydration}\u00a0% d’hydratation`;
  // Round 84 (owner): a hydration figure only where it is the dough's own (Custom, and no reserve water the baker may leave out).
  const hydNumber = !simpleMode && !((recipe?.waterReserve ?? 0) > 0);
  const oilEn = simpleMode ? 'This dough contains oil' : `Enriched dough at ${hydration}%`;
  // A brioche is not called "pain" in French, nor "bread" on its own card.
  // Round 50 (11): the bake is named by what is made: "Bake the focaccia", never "Bake the bread" for a focaccia.
  const breadNoun = styleKey === 'brioche' ? (l === 'fr' ? 'la brioche' : 'the brioche') : styleKey === 'focaccia' ? (l === 'fr' ? 'la focaccia' : 'the focaccia') : (l === 'fr' ? 'le pain' : 'the bread');
  const ovenSteps = (items: { bold: string; note: string }[]) => items.map(item => ({ bold: guideUnitText(item.bold, u, l, 120), note: guideUnitText(item.note, u, l, 120) }));
  /** Round 142 (Greg: the take-out step said to preheat and gave no temperature, one step early): the bread's own preheat. */
  const preheatTo = (() => { const m = leanBake && ovenSteps(leanBake.preheat[l]).map(x => `${x.bold} ${x.note}`).join(' ').match(/\d{3}[\s\u00a0\u202f]?°[CF]/); return m ? (l === 'fr' ? ` à ${m[0]}` : ` to ${m[0]}`) : ''; })();
  // Round pizzas: the size to open each ball to, and in a home oven one pizza
  // at a time with its bake time, so the baker can pace the whole batch.
  const roundPizzaBake = (items: { bold: string; note: string }[]) => {
    if (!items.length) return items;
    const out = [...items];
    if (pizzaDiameterCm && pizzaDiameterCm > 0) {
      const size = u === 'imperial' ? `${Math.round(pizzaDiameterCm / 2.54)} in` : `${Math.round(pizzaDiameterCm)}\u00a0cm`;
      const target = l === 'fr'
        ? `environ ${size} de diamètre` : `about ${size} across`;
      // Round 125 (Tom): the thin Roman is rolled to the edge (Baking Steel: a rolling pin, about 1/8 inch, docked with a fork).
      if (styleKey === 'pizza_romana') { const paper = ovenType === 'home_oven_standard' || !ovenType;
        const thick = u === 'imperial' ? '1/8 in' : '3 mm';
        out[0] = l === 'fr' ? { bold: `Étalez au rouleau sur une surface farinée, puis posez la pâte sur ${paper ? 'du papier cuisson' : 'une pelle avec semoule fine'}`, note: `${target}, ${thick} d’épaisseur, jusqu’au bord ; piquez à la fourchette${paper ? ' ; seulement un papier qui supporte la chaleur de votre four' : ''}` }
          : { bold: `Roll it out with a rolling pin on a floured surface, then lay it on ${paper ? 'baking paper' : 'a peel dusted with fine semolina'}`, note: `${target}, ${thick} thick, right to the edge; prick it with a fork${paper ? '; only paper rated for your oven’s heat' : ''}` }; }
      else out[0] = { bold: out[0].bold, note: out[0].note ? `${target} ; ${out[0].note}`.replace(' ; ', l === 'fr' ? ' ; ' : '; ') : target };
    }
    const homeMinutes = homeOvenBakeMinutes(ovenType || 'home_oven_standard'); // one figure with the pace line (round 122, p4: 8–10 above, 8–12 here)
    if (numItems > 1 && homeMinutes) out.push(l === 'fr'
      // Round 124 (p1, p4, p7): the minutes are the step above's; this line said a third figure.
      ? { bold: 'Étalez la suivante pendant la cuisson', note: 'garnissez-la quand le four est de nouveau chaud, quelques minutes après : une pizza garnie qui attend colle' }
      : { bold: 'Stretch the next one while it bakes', note: 'top it once the oven is hot again, a few minutes later: a topped pizza that waits sticks' });
    return out;
  };
  // Shaping label: what we call the shaped piece
  const isSpiral      = mixerType === 'spiral';
  const hasPref       = !!prefermentType && prefermentType !== 'none';
  const isPoolish     = prefermentType === 'poolish';
  const isBiga        = prefermentType === 'biga';
  const isTwoPhase    = schedule.coldRetard2Start !== null;
  // A cold-proofed loaf out of the fridge as the oven heats: the Recipe's plan calls this step "Take the
  // shaped loaf out of the fridge · Preheat the oven"; Preparation names it the same (18 Nov 2026 retention).
  // Round 125 (Marc, 5 baguettes): the bake step said "take each round out 3 h before" when everything was already out.
  const laterRoundMin = leanBake && numItems >= 3 && ovenType !== 'dutch_oven' ? Math.ceil(((leanBreadMinutes(styleKey, pieceWeight)?.[1] ?? 30) + 10) / 15) * 15 : 0;
  const shapedOutAtPreheat = isBread && isTwoPhase && !bakesFromFridge && !!schedule.coldRetard2End && !!schedule.preheatStart && +schedule.coldRetard2End >= +schedule.preheatStart - 60000;
  const hasCold       = (schedule.coldRetardHours ?? 0) > 0;
  // Shaping after a fridge spell (the bulk chilled before shaping): the shaping step starts with the take-out, as the
  // plan's line does ("Take the dough out of the fridge · Divide and shape"; round 9 nit, Maya). At the exit itself
  // one line; when shaping waits after it (busy time), the exit's time.
  const bulkExit = hasCold && schedule.coldRetard1Start && schedule.coldRetard1End && schedule.divideBallTime
    && +schedule.coldRetard1End <= +schedule.divideBallTime + 60000 ? schedule.coldRetard1End : null;
  // Round 106 (C): a levain bulk cut short at bedtime, or any levain bulk in a kitchen below 21 °C, is checked by eye
  // at the take-out before shaping (readinessSigns.ts); no other plan gets the line.
  // Round 113: the line names a shaping time the plan holds (the bake never moves), or is not there.
  const riseLater = bulkExit && bulkRiseCheck({ isSourdough, shapedAfterCold: true, kitchenTemp, bulkH: schedule.bulkFermHours,
    fullBulkH: levainBulkFactor === undefined ? undefined : sourdoughBulkH(styleKey, kitchenTemp) * levainBulkFactor })
    ? laterShapingAt({ takeOut: +schedule.divideBallTime, endBy: schedule.coldRetard2Start && schedule.coldRetard2End ? +schedule.coldRetard2End - 2 * 3600000 : +schedule.bakeStart - 3600000, divisionMin: schedule.divisionMinutes ?? 15,
      busy: (from, to) => (lineBlocks ?? []).some(b => busyHit({ id: 'divide', at: new Date(from), end: new Date(to) }, +b.from, +b.to)) }) : null;
  // Round 117 (S2): the plan holds no later shaping (a dough out of the fridge after work): the step that ends the warm
  // rise says what to do instead, one sentence, for the same doughs (`bulkRiseCheck`).
  const slowRise = (title: string, at: number): string => {
    const fridge = isFridgeIn(title), out = schedule.coldRetard2End ?? schedule.coldRetardEnd;
    if (riseLater || !hasCold || !out || !(fridge ? bulkExit : !bulkExit && isShaping(title))
      || !bulkRiseCheck({ isSourdough, shapedAfterCold: true, kitchenTemp, bulkH: schedule.bulkFermHours, fullBulkH: levainBulkFactor === undefined ? undefined : sourdoughBulkH(styleKey, kitchenTemp) * levainBulkFactor })) return '';
    const doneMin = fridge ? 0 : schedule.divisionMinutes ?? 15;
    const until = slowRiseUntil({ at, doneMin, endBy: +(fridge ? bulkExit! : out) - (2 * 60 + doneMin) * 60000,
      busy: t => (lineBlocks ?? []).some(b => busyHit(fridge ? { id: 'cold-in', at: new Date(t) } : { id: 'divide', at: new Date(t), end: new Date(t + doneMin * 60000) }, +b.from, +b.to)) });
    return slowRiseLine(l === 'fr', fridge ? 'fridge' : 'shape', until ? formatPlanClock(new Date(until), _fmtLocale) : null);
  };
  // Round 155 (Jonas: told to leave it out until 8:15am, he did; Home kept "Now: Shape" and the strip kept it in the fridge): his
  // answer is kept with the ticks, and the shaping is due at that time.
  const riseWait = riseLater && Number.isFinite(tickedAt[riseWaitKey(+schedule.divideBallTime)]) ? riseLater : null;
  const riseCheck = riseWait ? (l === 'fr' ? `Gardez-la couverte hors du frigo, et façonnez à ${formatPlanClock(new Date(riseWait), _fmtLocale)}.` : `Keep it covered, out of the fridge, and shape at ${formatPlanClock(new Date(riseWait), _fmtLocale)}.`)
    : riseLater ? bulkRiseCheckLine(l === 'fr', formatPlanClock(new Date(riseLater), _fmtLocale)) : '';
  // Round 106 (D): cold-proofed balls with a time out of the fridge (Neapolitan, New York): the take-out step's line.
  const ballsWait = !isBread && isTwoPhase && schedule.coldRetard2End ? waitingBalls({ exit: +schedule.coldRetard2End, plannedExit: schedule.recorded ? +schedule.recorded.plannedOut : undefined, bake: +schedule.bakeStart, bakeEnd: bakeEnd ? +bakeEnd : null,
    maxH: (max => max === undefined ? undefined : Math.max(0, max - ballsUsedH))(ballTimeOut(styleKey, kitchenTemp, isSourdough)?.maxH) }) : null;
  // Round 113 (R2): what the take-out asked for when it was ticked is what was done: all the balls, or half and the rest
  // later. A bake moved since never adds "the rest of the balls" at a time already past, nor takes it away.
  // Before the ticks are in state (the first render of a reopened bake) the record is read where it is kept: the step
  // "the rest of the balls" came and went between two renders, and Home's "Preheat" opened the step after it.
  { let ticks: Record<string, unknown> = tickedAt;
    if (loadedProgressKey !== progressKey && ballsWait) { try { ticks = JSON.parse(localStorage.getItem(progressKey + ':at') ?? '{}') ?? {}; } catch { ticks = {}; } }
    const found = ballsWait && schedule.coldRetard2End ? ticks[ballsRestKey(+schedule.coldRetard2End)] : undefined;
    const kept = typeof found === 'number' ? found : undefined;
    if (ballsWait && kept !== undefined) ballsWait.staggerMin = kept > 0 ? kept : null; }
  const shapeAfterFridgeLead = !bulkExit ? null
    : +schedule.divideBallTime - +bulkExit <= 5 * 60000
      ? { bold: l === 'fr' ? 'Sortez la pâte du réfrigérateur.' : 'Take the dough out of the fridge.', note: riseCheck }
      : { bold: l === 'fr' ? `Sortez la pâte du réfrigérateur à ${formatPlanClock(bulkExit, _fmtLocale)} et gardez-la couverte jusqu’au façonnage.` : `Take the dough out of the fridge at ${formatPlanClock(bulkExit, _fmtLocale)} and keep it covered until shaping.`, note: riseCheck };
  // Another live bake still in the same oven when this one's preheat would start (20 Nov 2026 round 6, Thomas).
  const ovenBack = sharedOven && breadProtocol?.cooking !== 'griddle' && +sharedOven.at <= +schedule.bakeStart && (!schedule.preheatStart || +sharedOven.at > +schedule.preheatStart) ? sharedOven : null;
  // Pan / Detroit and Roman teglia bake in their pan: own shaping, preheat and
  // bake cards on every oven, and no round-ball instructions.
  const panGuide      = isBread ? null : panPizzaGuide({ noScale: measure === 'noScale', styleKey, pieceWeightG: recipe?.totalDough ? pieceWeightG(recipe.totalDough, numItems, recipe.wastePct) : NaN, count: numItems, ovenType, units: u, chilledAfterShaping: isTwoPhase, trayCm });
  // Round 81 (owner, 19 Dec 2026: "one sentence per fact"): a preheat whose time line gives its duration ("Mon 6:45pm ·
  // 45 min") drops the separate "Allow 30–45 min to preheat" instruction (tabletop and unnamed pizza ovens, the steam
  // oven; the standard home oven since round 5); the reason that line gave stays as the time line's detail.
  const preheatTimed = !ovenBack && !!schedule.preheatStart && +schedule.bakeStart > +schedule.preheatStart;
  const homeStandardTimed = !!schedule.preheatStart && +schedule.bakeStart - +schedule.preheatStart >= 45 * 60000;
  const preheatReason = !preheatTimed || breadProtocol || leanBake ? null
    : isBread ? (ovenType === 'steam_oven' ? (l === 'fr' ? 'La cavité doit être saturée de vapeur.' : 'The cavity must be fully saturated with steam.') : null)
    : panGuide ? null
    : ovenType === 'pizza_oven' ? (ovenConstruction === 'masonry' ? null : ovenConstruction === 'tabletop'
      ? (l === 'fr' ? 'La pierre doit chauffer à cœur, pas seulement en surface.' : 'The stone must heat through, not just its surface.')
      : (l === 'fr' ? 'Flamme active tout au long : la masse doit être saturée, pas seulement la surface.' : 'Flame active throughout: the mass must saturate, not just the surface.'))
    : ovenType === 'electric_pizza' || ovenType === 'home_oven_steel' ? null
    : homeStandardTimed ? (l === 'fr' ? 'La plaque doit garder sa chaleur d’une pizza à l’autre.' : 'The tray must hold its heat through each pizza.') : null;
  const extraBalls    = Math.max(0, numItems - 4);
  const divideMin     = schedule.divisionMinutes ?? 15 + 2 * extraBalls;

  // Recipe quantity helpers — used in mixing order steps.
  // Sourdough (no preferment object): half the starter is flour, half water —
  // subtract so mixing amounts match the Recipe card's tallying totals.
  const bgSdMid  = recipe?.sourdough ? recipe.sourdough.starterGramsMid : 0;
  const bgSdHalf = recipe?.sourdough && !recipe?.preferment ? Math.round(bgSdMid / 2) : 0;
  const bgMainFlour = batch?.portion.flour ?? null;
  const bgMainWater = batch?.portion.water ?? null;
  const feedR = feedRatio ?? 1;
  const feedMaximum = recipe?.sourdough?.starterGramsMax ?? bgSdMid;
  const build = starterBuild(bgSdMid, feedMaximum, feedR);
  // Round 127 (Nadia: "Feed it again", no amounts; the plan after it asked for more levain than her jar held): the plan after
  // a second feed may raise the levain by about a third, so the feed is a third larger.
  const refeed = starterBuild(bgSdMid * REFEED_SHARE, feedMaximum * REFEED_SHARE, feedR);
  const {seed:feedSeed, flour:feedPart, total:feedTotal} = build;
  const bgWater90   = bgMainWater ? Math.round(bgMainWater * 0.9) : null;
  const bgWater10   = bgMainWater ? bgMainWater - (bgWater90 ?? 0) : null;
  const bgSaltG = batch?.portion.salt ?? null;
  // convertedGrams, NOT grams — grams is the IDY-equivalent (see Timeline)
  const bgYeastG = batch?.portion.yeast ? formatYeastDose(batch.portion.yeast,l) : null;
  // Mix STARTS before bulk fermentation — header and Mix step previously used
  // bulkFermStart, so the Guide disagreed with the Recipe timeline by the
  // mixing duration (16:15 vs 16:00 / 25h45 vs 26h).
  const chillPoolishAt = poolishCoolingAt(schedule,recipe);
  const bgMixStart  = (() => {
    const raw = new Date(schedule.bulkFermStart.getTime() - (schedule.mixingDurationH ?? 0.25) * 3600000);
    return raw;
  })();
  // No end-of-bake block on the last step (18 Nov 2026 retention round 3: it showed "Buon appetito … How did it
  // turn out?" at the bake time, before any pizza was in). Reopening after the bake opens the rating sheet,
  // whose Bake again starts the next one.
  const currentMixWindow = batch && batch.count > 1 ? schedule.batchMixWindows?.[batch.active] : undefined;
  // The step header shows the whole mixing window (all batches), as the overview does;
  // the active batch's own times are in the step body.
  const displayedMixTime = schedule.batchMixWindows?.[0]?.start ?? bgMixStart;
  // Round 75 (4): the methodology's lower-confidence regimes as advice on the step they concern (a warm or cool kitchen on
  // the rise; the long fridge's line is on "Why this recipe?" only since round 115: this step has its own test). A poolish and a levain already say what to look for on their own steps
  // ("Ready when: the surface is bubbly…", "The next time is a guide: check the starter."), so nothing is added there.
  const confKeys = confidenceKeys({ kitchenC: kitchenTemp, planH: (+schedule.bakeStart - +displayedMixTime) / 3600000, fridgeH: schedule.totalColdHours ?? 0, sourdough: isSourdough, poolishInFridge: false });
  const confNote = (key: 'warm' | 'cool') => confKeys.includes(key) ? <p data-step-check={key} style={{margin:'0 0 12px',fontSize:15,lineHeight:1.5,color:D.ash}}>{confidenceLine(key, l)}</p> : null;
  const displayedMixDuration = schedule.mixingDurationH;
  const laterAutolysedBatch = preMixAutolyse > 0 && currentStep !== 0 && (batch?.active ?? 0) > 0;
  const showAutolyseStart = preMixAutolyse > 0 && !laterAutolysedBatch;
  // Round 65 (R06): the autolyse card's length runs from its shown start (on the quarter hour) to the start of the rise,
  // so "6:15pm · 1 h" ends where the bulk begins (7:15pm); it read "1 h 15" (an unrounded 62 min shown up to the quarter).
  const autolyseCardStart = showAutolyseStart ? (autolyseAction?.at ?? new Date(+displayedMixTime - (preMixAutolyse + 2 * (schedule.mixingBatches ?? 1)) * 60000)) : null;
  const autolyseCardHours = autolyseCardStart ? Math.max(0.25, (+displayedMixTime + (displayedMixDuration ?? 0) * 3600000 - +roundToQuarter(autolyseCardStart)) / 3600000) : 0;
  // Round 72 (4): several mixer batches show the engine's own minutes (each batch's start, the rise after the last, each
  // lot's fold): on the quarter grid two 8-minute batches read "4:30pm · 15 min", the rise 4:45pm and both folds 5:00pm.
  const batchTimes = (schedule.batchMixWindows?.length ?? 0) > 1;
  const mixingOverviewNote = batch && batch.count > 1 ? (batchTimes
    ? `${l === 'fr' ? `${schedule.batchMixWindows!.length} pétrissées` : `${schedule.batchMixWindows!.length} batches`} · ${schedule.batchMixWindows!.map(w => formatClock(w.start, _fmtLocale)).join(', ')}`
    : (l === 'fr' ? `${batch.count} pétrissées à la suite` : `${batch.count} consecutive batches`)) : undefined;
  const serialMixNote = batch && batch.count > 1 ? <p>{l === 'fr' ? 'Faites les pétrissées l’une après l’autre. La première commence à lever pendant que vous pétrissez la suivante.' : 'Mix the batches one after the other. The first starts rising while you mix the next.'}</p> : null;
  const bgPoolishG = batch?.portion.preferment || null;
  // The bake's own numbers for Maestro (one builder with Pizza Party's box, `buildMaestroContext`).
  const maestroBuilt = buildMaestroContext({ recipe, schedule, styleKey, numItems, hydration, kitchenTemp, prefermentType, ovenType, locale: l, units: u, measure, starterSteps: starterEvents, sharedFeed: sharedStarterFeed?.dests ? { total: sharedStarterFeed.seed + sharedStarterFeed.flour + sharedStarterFeed.water, dests: sharedStarterFeed.dests } : null , now: new Date(clockNow()), mode: simpleMode === undefined ? undefined : simpleMode ? 'simple' : 'custom' });
  const maestroRecipeContext = maestroBuilt && maestroFacts ? `${maestroBuilt}\n${maestroFacts}` : maestroBuilt;
  const maestroBase: MaestroBase = { styleKey, kitchenTemp, prefermentType, locale: locale ?? 'en', ovenType, recipeContext: maestroRecipeContext };

  const bgFlour90Label = bgMainFlour && bgWater90 ? (l === 'fr' ? `${bgMainFlour}g de farine + ${bgWater90}g d’eau (90%)` : `${bgMainFlour}g flour + ${bgWater90}g water (90%)`) : (l === 'fr' ? 'Farine + 90% de votre eau' : 'Flour + 90% of your water');
  const bgSaltLabel    = bgSaltG ? (l === 'fr' ? `Ajoutez le sel (${bgSaltG}g)` : `Add salt (${bgSaltG}g)`) : (l === 'fr' ? 'Ajoutez le sel' : 'Add salt');
  const bgYeastLabel   = bgYeastG ? (l === 'fr' ? `Ajoutez la levure (${bgYeastG})` : `Add yeast (${bgYeastG})`) : (l === 'fr' ? 'Ajoutez la levure' : 'Add yeast');
  const bgWater10Label = bgWater10 ? (l === 'fr' ? `Ajoutez l’eau restante (${bgWater10}g)` : `Add remaining water (${bgWater10}g)`) : (l === 'fr' ? 'Ajoutez les 10% d’eau restants' : 'Add remaining 10% water');
  const bgPoolishLabel = bgPoolishG ? (l === 'fr' ? `Ajoutez votre ${prefermentType} (${bgPoolishG}g au total)` : `Add your ${prefermentType} (${bgPoolishG}g total)`) : (l === 'fr' ? `Ajoutez votre ${prefermentType} (en entier)` : `Add your ${prefermentType} (all of it)`);


  // ── Mixing sequence: one ordered list, each rest stated with its clock time ──
  // The schedule's own actions give the times: `autolyse` (flour and water before
  // the mix), `mix` (the first minutes of mixing) and `mix-finish` (kneading
  // resumes after the rest that autolyseMinFor reserves).
  const batchSuffix = batch && batch.active > 0 ? `-batch-${batch.active + 1}` : '';
  const mixAction = schedule.availabilityActions?.find(action => action.id === 'mix' + batchSuffix);
  const mixFinishAction = schedule.availabilityActions?.find(action => action.id === 'mix-finish' + batchSuffix);
  const mixRestMin = autolyseMinFor(mixerType, styleKey);
  const mixFirstMin = mixAction?.end ? Math.round((+mixAction.end - +mixAction.at) / 60000) : 0;
  const clockFor = (date: Date, sameDayAs: Date) => date.toDateString() === sameDayAs.toDateString() ? formatPlanClock(date, _fmtLocale) : formatPlanTime(date, _fmtLocale);
  // Round 57 (1): one water reserve, the recipe's (bassinage: Water 2, only if the dough holds). It replaced the guide's
  // own 10 % kept back above 70 % hydration, which was always added back and the recipe never showed.
  const recipeMixingWater = recipe ? (recipe.preferment ? recipe.preferment.finalWater : recipe.sourdough ? recipe.water - (recipe.sourdough.starterGramsMid - Math.round(recipe.sourdough.starterGramsMid / 2)) : recipe.water) : 0;
  const reserveWater = !enriched && (recipe?.waterReserve ?? 0) > 0 && mixerType !== 'no_knead' && styleKey !== 'pain_seigle';
  const directIceMix = waterMethod === 'direct' && mixerType === 'spiral' && recipe?.oil === 0 && recipe?.sugar === 0 && !['brioche','pain_mie','pain_viennois'].includes(styleKey);
  // Liquid water actually poured: with ice in the mixer, the ice is not part of it.
  const liquidWater = (() => {
    if (bgMainWater == null) return null;
    if (!directIceMix || recipe?.waterTemp == null) return bgMainWater;
    return waterSplit({waterGrams:bgMainWater,targetTemp:recipe.waterTemp,kitchenTemp,fridgeTemp,source:waterSource,measuredWaterTemp,waterMethod,idealWaterTemp:recipe.thermal?.idealWaterTemp,directIceSupported:true})?.water ?? bgMainWater;
  })();
  // Same pattern as the recipe: the temperature on the line, the method behind a toggle.
  // Inline with a 44 px tap area that adds no line height, so the hint sits under its ingredient (16 Nov 2026 design pass).
  const helpSummary = {display:'inline',padding:'13px 0',margin:'-13px 0',cursor:'pointer',color:'var(--terra)'} as const;
  const waterHelp = (() => {
    if (enriched || recipe?.waterTemp == null || bgMainWater == null) return null;
    const guide = waterGuideLine({waterGrams:bgMainWater,targetTemp:recipe.waterTemp,kitchenTemp,fridgeTemp,source:waterSource,measuredWaterTemp,waterMethod,idealWaterTemp:recipe.thermal?.idealWaterTemp,directIceSupported:mixerType==='spiral',locale:l,units:u});
    if (!guide.help) return <div data-guide-water style={{fontSize:14,color:D.ash,marginTop:-4,marginBottom:6}}><span data-water-temp>{guide.text}</span></div>;
    return <div data-guide-water style={{fontSize:14,color:D.ash,marginTop:-4,marginBottom:6}}><span data-water-temp>{guide.text}</span> · <details data-water-help style={{display:'inline'}}><summary style={helpSummary}>{l==='fr'?'comment l’obtenir':'how to get it'}</summary><div style={{padding:'4px 0 8px'}}><WaterPreparation readOnly
            waterGrams={bgMainWater} targetTemp={recipe.waterTemp} kitchenTemp={kitchenTemp}
            fridgeTemp={fridgeTemp} locale={l} units={u} source={waterSource} onSourceChange={onWaterSourceChange} measuredWaterTemp={measuredWaterTemp} onMeasuredWaterTempChange={onMeasuredWaterTempChange} waterMethod={waterMethod} onWaterMethodChange={onWaterMethodChange} spiralIceConfirmed={spiralIceConfirmed} onSpiralIceConfirmedChange={onSpiralIceConfirmedChange} targetDoughTemp={recipe.thermal?.targetDoughTemp} achievedDoughTempC={recipe.thermal?.doughTempC} waterWasClamped={recipe.thermal?.waterWasClamped} idealWaterTemp={recipe.thermal?.idealWaterTemp} directIceSupported={mixerType === 'spiral' && recipe.oil === 0 && recipe.sugar === 0 && !['brioche','pain_mie','pain_viennois'].includes(styleKey)} /></div></details></div>;
  })();
  // Round 37 (5): the spoon once (a row that already shows it passes withSpoon false), and no "how to weigh it"
  // without a scale: the dilution is a scale method.
  // Round 48 (3): a spoon for every yeast without a scale, fresh included ("≈ ¼ cube (42 g)", "≈ ½ tsp crumbled").
  const noScaleYeastSpoon = (grams: number, type: string) => type === 'fresh' ? freshYeastMeasure(grams, l) : yeastSpoonMeasure(grams, type, l);
  const yeastHelp = (grams:number, withSpoon = true) => {
    const type = recipe?.yeast?.yeastType ?? 'instant';
    const spoon = withSpoon ? (measure === 'noScale' ? noScaleYeastSpoon(grams,type) : yeastSpoonMeasure(grams,type,l)) : '';
    const small = !hasPref && needsScaleHelp(grams) && measure !== 'noScale';
    // Round 48 (3): without a scale, a dose no spoon reaches reads as a dilution in spoons.
    const spoonDilution = measure === 'noScale' && !noScaleYeastSpoon(grams, type) ? yeastSpoonDilution(grams, type, u, l) : null;
    if (spoonDilution) return <div data-guide-yeast data-yeast-spoon-dilution style={{fontSize:14,color:D.ash,marginTop:-4,marginBottom:6}}>{spoonDilution}</div>;
    if (!spoon && !small) return null;
    const tip = small && bgMainWater != null ? commercialDilution(grams, iceInMix ? mixSplit!.water : bgMainWater, SCALE_HELP_BELOW_G) : null; // round 113 (p6, F3): up to the dose the help is shown for (0.5 g only: "or the method below" had none)
    const kg = (g:number) => g >= 10 ? Math.round(g) : Math.round(g*10)/10;
    return <div data-guide-yeast style={{fontSize:14,color:D.ash,marginTop:-4,marginBottom:6}}>{spoon && <span>{spoon}</span>}{spoon && small && ' · '}{small && <details data-yeast-help style={{display:'inline'}}><summary style={helpSummary}>{l==='fr'?'comment la peser':'how to weigh it'}</summary><p>{scaleHelpText(rootT('recipeOutput.precisionScaleBody',{amount:formatYeastDose(grams,l)}),!!tip)}</p>{tip && <p>{rootT('recipeOutput.dilutionBody',{yeastG:DILUTION_BASE_YEAST_G,waterG:tip.waterG*DILUTION_BASE_YEAST_G,solutionG:kg(tip.solutionG),waterInSolutionG:kg(tip.waterInSolutionGrams),remainingWaterG:kg(tip.remainingWaterGrams ?? 0)})}</p>}</details>}</div>;
  };
  // Final rise: the poke test in plain words, and the preheat as a time that leads to the next section.
  // Round 52 (P2, Edinburgh): one time to start checking, not "every 15–20 min" across a 5 h rest: from the preheat or an
  // hour before the bake, whichever is first. Round 112 (B1): a bread's test starts when its oven goes on, never before
  // (ready with a cold oven, there was nothing to do with it).
  const pokeAt = isBread && schedule?.preheatStart ? +schedule.preheatStart : Math.min(schedule?.preheatStart ? +schedule.preheatStart : Infinity, +(schedule?.bakeStart ?? 0) - 3600000);
  // Round 124 (p3: shaped late, out at 6:00pm, "From 6:00pm, press…"): never on balls just out of the fridge: 45 minutes
  // after the take-out (their warm-up in the plan), at the latest a quarter hour before the bake.
  const pokeWarm = !isBread && schedule?.coldRetard2End ? Math.min(+schedule.coldRetard2End + 45 * 60000, +schedule.bakeStart - 900000) : 0;
  // Round 125 (Somchai, 32 °C: dinner an hour later moved the first test an hour too): a hot kitchen's balls are tested from 1 h 15 out.
  const pokeCap = kitchenTemp >= 28 && schedule?.coldRetard2End ? +schedule.coldRetard2End + 75 * 60000 : Infinity;
  // Round 156 (Priyanka: trays back in the fridge at 5:20pm, and the oven's page "From 5:00pm, press a fingertip"): a dough put
  // back in the fridge is tested 45 minutes after it comes out again; baked straight from the fridge, not at all.
  const backTo = schedule?.chill?.to, straightBake = backTo !== undefined && backTo >= +schedule.bakeStart;
  const pokeFrom = schedule?.bakeStart ? new Date(backTo !== undefined ? Math.round(Math.min(backTo + 45 * 60000, +schedule.bakeStart - 900000) / 900000) * 900000 : Math.round(Math.max(Math.min(pokeAt, pokeCap), pokeWarm) / 900000) * 900000) : null;
  // Round 112 (B1): in a hot kitchen a shaped bread can be ready before its oven: what to do with it, one line.
  const readyEarly: StepItem[] = isBread && kitchenTemp >= HOT_PROOF_KITCHEN_C ? [{ bold: l === 'fr' ? 'Prête plus tôt\u00a0? Remettez-la au frigo jusqu’à ce que le four soit chaud.' : 'Ready early? Back in the fridge until the oven is hot.', note: '' }] : [];
  // Round 65 (P8): a pan pizza rises in its pan, not as balls.
  const pokeWhereFr = isBread ? 'la pâte' : panGuide ? (styleKey === 'pan' ? 'la pâte d’un moule' : 'la pâte d’une plaque') : 'un pâton';
  const pokeWhereEn = isBread ? 'the dough' : panGuide ? 'the dough in one pan' : 'one ball';
  const finalRisePoke = {bold: isTwoPhase && pokeFrom
    ? (l === 'fr' ? `À partir de ${formatClock(pokeFrom, _fmtLocale)}, enfoncez un doigt fariné dans ${pokeWhereFr} — c’est prêt quand le creux remonte lentement.` : `From ${formatClock(pokeFrom, _fmtLocale)}, press a floured fingertip into ${pokeWhereEn} — it’s ready when the dent fills back slowly.`)
    : isTwoPhase
    ? (l === 'fr' ? `Après environ une heure, enfoncez un doigt fariné dans ${pokeWhereFr} toutes les 15–20 min — c’est prêt quand le creux remonte lentement.` : `After about an hour, press a floured fingertip into ${pokeWhereEn} every 15–20 min — it’s ready when the dent fills back slowly.`)
    : (l === 'fr' ? `Enfoncez un doigt fariné dans ${pokeWhereFr} toutes les 15–20 min — c’est prêt quand le creux remonte lentement.` : `Press a floured fingertip into ${pokeWhereEn} every 15–20 min — it’s ready when the dent fills back slowly.`), note: ''};
  const finalRisePreheat = {bold: schedule?.preheatStart
    ? (l === 'fr' ? `${formatPlanClock(schedule.preheatStart,_fmtLocale)} — préchauffez le four` : `${formatPlanClock(schedule.preheatStart,_fmtLocale)} — preheat the oven`)
    : (l === 'fr' ? 'Préchauffez le four pendant l’apprêt' : 'Preheat the oven during the final rise'),
    note: l === 'fr' ? 'étape suivante : Cuisson & service' : 'next: Baking & serving'};
  // Bake again: last time's note where it is acted on, at the oven (17 Nov 2026 retention round 2).
  // Round 63 (item 9): the starter check sits on the last feed before mixing, from its time until the mix.
  const starterCheckHere = (event: { kind: string; time: Date; isPast?: boolean }) => !!onStarterCheck && event.kind === 'pre_mix' && +event.time <= Date.now() - 2 * 3600000 /* round 146 (Erik): not at the minute it is fed */ && !mixingMade && Date.now() < +bgMixStart + 6 * 3600000; // round 125: until the dough is mixed, not until its hour
  // Round 150 (Rosa: "base a bit pale" repeated on three pages and never answered): what to do about it, in the same line.
  const paleBase = !isBread && /\bpale\b|pâle|\bblanc(?:he)?s?\b/i.test(previousNote ?? '') ? (ovenType === 'pizza_oven' || ovenType === 'electric_pizza'
    ? (l === 'fr' ? 'Cette fois, laissez la sole bien rechauffer avant chaque pizza.' : 'This time, let the floor get hot again before each pizza.')
    : l === 'fr' ? 'Cette fois, descendez la pizza d’un cran ou prolongez de 2 à 3 min.' : 'This time, bake one rack lower or give it 2–3 min more.') : '';
  const lastTimeLine = previousNote?.trim() ? <p data-previous-note style={{margin:'0 0 8px',fontSize:15,color:D.ash}}><strong>{l === 'fr' ? 'La dernière fois : ' : 'Last time: '}</strong>{previousNote.trim()}{paleBase && <span data-pale-base style={{display:'block'}}>{paleBase}</span>}</p> : null;
  // This batch's share of the reserve (the whole reserve with one batch), never more than the liquid water poured.
  const batchReserve = reserveWater && bgMainWater != null && recipeMixingWater > 0 ? Math.round((recipe?.waterReserve ?? 0) * bgMainWater / recipeMixingWater) : 0;
  // Round 113 (p3, F3): beside ice, the reserve comes from the liquid water only, and never holds back more than there is.
  const mixSplit = !enriched && recipe?.waterTemp != null && bgMainWater != null
    ? waterSplit({waterGrams:bgMainWater,targetTemp:recipe.waterTemp,kitchenTemp,fridgeTemp,source:waterSource,measuredWaterTemp,waterMethod,idealWaterTemp:recipe.thermal?.idealWaterTemp,directIceSupported:mixerType==='spiral'}) : null;
  const iceInMix = (mixSplit?.ice ?? 0) > 0;
  const iceKept = iceInMix && mixerType !== 'stand' && mixerType !== 'spiral' ? 'melted' as const : iceInMix; // round 117: by hand it has melted by then
  const firstWater = liquidWater != null ? liquidWater - Math.min(batchReserve, liquidWater, iceInMix ? Math.floor(mixSplit!.water) : Infinity) : null;
  // Round 72 (8): batches of different water ("306 g" and "305 g") each split their own (the instruction read 268 + 38 for both).
  const batchReserveOf = (water: number) => reserveWater && recipeMixingWater > 0 ? Math.min(water, Math.round((recipe?.waterReserve ?? 0) * water / recipeMixingWater)) : 0;
  const unevenBatchWater = reserveWater && !directIceMix && !!batchPortions && new Set(batchPortions.map(p => p.water)).size > 1;
  // Round 48 (3): with Cups on, every gram amount in a step carries its volume: "271 g (≈ 1 cup + 2 tbsp)".
  const withCups = (g: number, kind: 'water' | 'flour' | 'starter') => {
    const w = displayWeight(g, u, l);
    if (measure !== 'noScale') return w;
    const c = kind === 'water' && g < CUP_MIN_G ? volumeText('water', g, 'imperial', l) : cupsLine(kind, g, u, l)?.replace(/^≈ /, '');
    return c ? `${w} (≈ ${c})` : w;
  };
  const waterAmount = (g: number) => withCups(g, 'water');
  // Round 150 (Ken, no scale: "2.7 oz starter, 2.7 oz flour, 2.7 oz water" with Cups on): this feed in cups too.
  const refeedWords = (([s, f, w]) => l === 'fr' ? `${s} de levain, ${f} de farine, ${w} d’eau` : `${s} starter, ${f} flour, ${w} water`)([withCups(refeed.seed, 'starter'), withCups(refeed.flour, 'flour'), withCups(refeed.water, 'water')]);
  const keptWater = liquidWater != null && firstWater != null ? liquidWater - firstWater : null;
  // Sugar goes in with the flour and water; oil comes last.
  const withSugar = !!recipe && recipe.sugar > 0;
  // Round 115 (A1, A4; King Arthur, "Using the autolyse method", 2017): after a flour-and-water rest, dry instant yeast
  // does not dissolve in the dough: it is stirred into a little of the water kept back from the rest. A liquid preferment
  // (poolish) goes in before the rest, for the water it holds; a stiff one (biga) after it. No extra water in either case.
  const restInMix = preMixAutolyse === 0 && autolyseMinFor(mixerType, styleKey) > 0;
  // Round 133 (Claire: 426 g of flour in 213 g of water, then the poolish): the poolish goes in with the water on every mixer.
  const poolishFirst = isPoolish;
  const mixYeastG = batch?.portion.yeast ?? 0;
  const yeastDilutedInSpoons = measure === 'noScale' && !noScaleYeastSpoon(mixYeastG, 'instant') && !!yeastSpoonDilution(mixYeastG, 'instant', u, l);
  const stirYeast = restInMix && !isSourdough && mixYeastG > 0 && (recipe?.yeast?.yeastType ?? 'instant') === 'instant' && !yeastDilutedInSpoons;
  // Beside "how to weigh it" the yeast may already be in its water: words true of both.
  const yeastWaterLittle = !hasPref && measure !== 'noScale' && needsScaleHelp(mixYeastG);
  const flourWaterLine = (rest: string) => {
    const pool = poolishFirst ? (l === 'fr' ? 'le poolish préparé' : 'prepared poolish') : '';
    const flourFr = pool ? `la farine${withSugar ? ', le sucre' : ''} et ${pool}` : withSugar ? 'la farine et le sucre' : 'la farine', flourEn = pool ? `the flour${withSugar ? ', sugar' : ''} and ${pool}` : withSugar ? 'the flour and sugar' : 'the flour';
    const andWater = l === 'fr' ? (pool ? `, l’eau et ${pool}` : ' et l’eau') : (pool ? `, water and ${pool}` : ' and water');
    if (!reserveWater) return (l === 'fr' ? `Mélangez ${withSugar ? 'la farine, le sucre' : 'la farine'}${andWater}${rest}.` : `Mix ${withSugar ? 'the flour, sugar' : 'the flour'}${andWater}${rest}.`)
      + (stirYeast ? (l === 'fr' ? ` Gardez ${yeastWaterLittle ? 'un peu d’eau' : 'une cuillerée d’eau'} de côté pour la levure.` : ` Keep ${yeastWaterLittle ? 'a little' : 'a spoonful'} of the water aside for the yeast.`) : '');
    // Round 85 (owner A): the Recipe's labels, "start with" and "hold back" (its Water 1 / Water 2 rows are gone).
    if (firstWater == null || keptWater == null || keptWater <= 0 || unevenBatchWater) return l === 'fr' ? `Mélangez ${flourFr} avec l’eau de départ de la pétrissée${rest} ; gardez le reste de côté.` : `Mix ${flourEn} with the batch’s starting water${rest}; hold back the rest.`;
    // Round 88 (owner): the reserve is said here, where the water goes in, and only here ("Hold back 15 g; add it only if
    // the dough holds."); the Recipe gives the water's amount alone. The grams are unchanged (`keptWater`).
    return l === 'fr'
      ? `Mélangez ${withSugar ? 'la farine, le sucre' : 'la farine'}${andWater}${rest}. ${holdBackWords(waterAmount(keptWater), true, iceKept, stirYeast)}`
      : `Mix ${withSugar ? 'the flour, sugar' : 'the flour'}${andWater}${rest}. ${holdBackWords(waterAmount(keptWater), false, iceKept, stirYeast)}`;
  };
  // Round 88 (owner, "the Recipe says what, Preparation says how"): the ice in this mix is one instruction, before the
  // water goes in: with a stand or spiral mixer "Add the ice with the water; it melts as it mixes.", else "Stir until the
  // ice is gone." (`iceMixWords`). The split itself (grams of water and ice) is the "Use now" water line's, unchanged.
  // Round 155 (Hannah, a 77 % focaccia: "until smooth and stretchy", then "Ready when: soft and sticky", and no word on how to knead):
  // one aim for the knead and its sign, and the movement beside it.
  const stickyDough = hydration >= 74 && !isSourdough, kneadGoal = l === 'fr' ? (stickyDough ? 'élastique, encore collante' : 'lisse et souple') : stickyDough ? 'stretchy, still sticky' : 'smooth and stretchy';
  const mixCardStart = showAutolyseStart ? (autolyseAction?.at ?? displayedMixTime) : displayedMixTime;
  const finalDoughYeast = (hasPref && recipe?.preferment?.finalYeastGrams !== undefined ? recipe.preferment.finalYeastGrams : recipe?.yeast?.convertedGrams ?? 0) > 0;
  // Round 124 (p8, two bakes from one jar): what to do with the rest of a fridge starter was only in the Recipe's folded card.
  const jarNote = isSourdough && !sharedStarterFeed && (starterLocation === 'fridge' || (starterEvents ?? []).some(e => e.kind === 'fridge_out'))
    ? (l === 'fr' ? 'Rafraîchissez le reste du levain et remettez-le au frigo.' : 'Feed the rest of the starter and put it back in the fridge.') : '';
  // Round 133 (Claire): fresh yeast is crumbled in, never added as a lump.
  const crumbled = recipe?.yeast?.yeastType === 'fresh', laLevure = crumbled ? 'la levure émiettée' : 'la levure', theYeast = crumbled ? 'the crumbled yeast' : 'the yeast';
  // Round 152 (Tomás, both visits): the water is reckoned with the biga at the fridge's temperature; the step never said so.
  const coldBiga = isBiga && !!recipe?.preferment?.cold, laBiga = `la biga ${coldBiga ? 'sortie du frigo, ' : ''}en petits morceaux`, theBiga = `biga${coldBiga ? ' straight from the fridge,' : ''} in small pieces`;
  const leavenLine = isSourdough ? (l === 'fr' ? 'le levain mûr et le sel' : 'the ripe starter and salt')
    // Since the yeast model (19 Nov 2026) the final dough after a poolish or biga has its own yeast: the method
    // names it (20 Nov 2026 round 6, Thomas: "Levure 2,8 g" was listed, never added in the steps).
    : hasPref && !poolishFirst ? (finalDoughYeast
      ? (l === 'fr' ? `${isBiga ? laBiga : 'le poolish préparé'} et ${laLevure}, puis le sel` : `the ${isBiga ? theBiga : 'prepared poolish'} and ${theYeast}, then the salt`)
      : (l === 'fr' ? `${isBiga ? laBiga : 'le poolish préparé'}, puis le sel` : `the ${isBiga ? theBiga : 'prepared poolish'}, then the salt`))
    : poolishFirst && !finalDoughYeast ? (l === 'fr' ? 'le sel' : 'the salt')
    : (l === 'fr' ? `${laLevure} et le sel` : `${theYeast} and salt`);
  const leavenStep = !stirYeast ? (l === 'fr' ? `Ajoutez ${leavenLine}.` : `Add ${leavenLine}.`)
    : (isBiga ? (l === 'fr' ? `Ajoutez ${laBiga}. ` : `Add the ${theBiga}. `) : '')
      + (l === 'fr' ? `Délayez la levure dans ${yeastWaterLittle ? 'un peu' : 'une cuillerée'} de l’eau gardée de côté, puis ajoutez-la avec le sel.` : `Stir the yeast into ${yeastWaterLittle ? 'a little' : 'a spoonful'} of the water kept aside, then add it with the salt.`);
  // A mix started late says the rest's length, not a clock time it has already missed: at 6:20 "rest 30 min,
  // until 6:30pm" was wrong by 20 minutes (20 Nov 2026 retention round 5). The plan itself is unchanged.
  // Also after a one-tap tick, which records the plan's time (20 Nov 2026 round 6, Thomas: ticked at 14:50, the card
  // read "until 14h45"); a time the baker typed re-times the card, so its clock times hold.
  const mixOpenedLate = !!phase && !mixDoneStated && Date.now() > +mixCardStart + 5 * 60000;
  const kneadResumes = mixFinishAction && !mixOpenedLate ? clockFor(mixFinishAction.at, mixCardStart) : null;
  // Round 118 (4): while that rest is still under way by the plan, its end is said for a baker who began on time.
  const restEnds = mixOpenedLate && !kneadResumes && mixFinishAction && +mixFinishAction.at > Date.now() ? clockFor(mixFinishAction.at, mixCardStart) : null;
  const mixSequence: { bold: string; note: string }[] = preMixAutolyse > 0 ? [
    // Wheat sourdough: autolyse before the mix, then starter and salt, then the planned rest.
    laterAutolysedBatch
      ? {bold:l==='fr'?'Reprenez le mélange farine-eau de cette pétrissée, préparé avant la première pétrissée : son autolyse est faite.':'Take this batch’s flour-water mixture, prepared before the first mix: it has already autolysed.',note:''}
      : {bold:`${flourWaterLine('')} ${l === 'fr' ? `Couvrez et laissez reposer jusqu’à ${clockFor(displayedMixTime, mixCardStart)}.` : `Cover and rest until ${clockFor(displayedMixTime, mixCardStart)}.`}`,note:l==='fr'?AUTOLYSE_NOTE.fr:AUTOLYSE_NOTE.en},
    {bold:l==='fr'?`À ${clockFor(displayedMixTime, mixCardStart)}, ajoutez ${leavenLine}${mixFirstMin ? ` et pétrissez ${mixFirstMin} min pour les incorporer` : ''}.`:`At ${clockFor(displayedMixTime, mixCardStart)}, add ${leavenLine}${mixFirstMin ? ` and mix ${mixFirstMin} min to combine` : ''}.`,note:jarNote},
    ...(mixRestMin > 0 && kneadResumes ? [{bold:l==='fr'?`Couvrez et laissez reposer ${mixRestMin} min ; reprenez le pétrissage à ${kneadResumes}.`:`Cover and rest ${mixRestMin} min; resume kneading at ${kneadResumes}.`,note:''}] : mixRestMin > 0 && mixOpenedLate && mixFinishAction ? [{bold:l==='fr'?`Couvrez et laissez reposer ${mixRestMin} min, puis reprenez le pétrissage.`:`Cover and rest ${mixRestMin} min, then resume kneading.`,note:''}] : []),
  ] : mixRestMin > 0 ? [
    // Autolyse inside the mixing window: flour and water, the planned rest, then leavening and salt.
    {bold:flourWaterLine(''),note:''},
    {bold:kneadResumes?(l==='fr'?`Couvrez et laissez reposer ${mixRestMin} min, jusqu’à ${kneadResumes}.`:`Cover and rest ${mixRestMin} min, until ${kneadResumes}.`):(mixOpenedLate?(l==='fr'?`Couvrez et laissez reposer ${mixRestMin} min${restEnds?`, jusqu’à ${restEnds} si vous avez commencé à l’heure`:''}.`:`Cover and rest ${mixRestMin} min${restEnds?`, until ${restEnds} if you began on time`:''}.`):l==='fr'?`Couvrez et laissez reposer ${mixRestMin} min, comme prévu au planning.`:`Cover and rest ${mixRestMin} min, as scheduled.`),note:l==='fr'?AUTOLYSE_NOTE.fr:AUTOLYSE_NOTE.en},
    {bold:leavenStep,note:jarNote},
  ] : [
    {bold:flourWaterLine(''),note:''},
    {bold:l==='fr'?`Ajoutez ${leavenLine}.`:`Add ${leavenLine}.`,note:jarNote},
  ];
  // Round 88: the ice before the water goes in (it replaced "Add the measured ice during mixing if shown above."). A later
  // batch already autolysed took its ice with its flour-water mixture.
  // Round 124 (owner's thin-pizza restaurant): a very dry rolled dough takes its oil into the flour before the water
  // (Pizza Today, thin-crust dough: 50 % water, 15 % oil, oil first); worked in last it slides off a dry dough.
  const oilFirst = dryRolledDough(styleKey, hydration) && oil >= DRY_DOUGH_OIL_FROM;
  if (oilFirst && !laterAutolysedBatch) {
    // Round 125 (Tom): yeast and salt never go into a crumbly dough afterwards: with the flour, unless the yeast needs water.
    const allIn = !isSourdough && recipe?.yeast?.yeastType === 'instant';
    if (allIn) mixSequence.splice(mixSequence.findIndex(step => step.bold === leavenStep || step.bold.includes(leavenLine)), 1);
    mixSequence[0] = { bold: allIn ? (l === 'fr' ? 'Mélangez la farine, la levure et le sel. Frottez-y l’huile, puis ajoutez l’eau.' : 'Mix the flour, yeast and salt. Rub in the oil, then add the water.') : l === 'fr' ? 'Frottez l’huile dans la farine, puis ajoutez l’eau.' : 'Rub the oil into the flour, then add the water.',
    note: l === 'fr' ? 'La pâte reste sèche et friable : pressez-la, laissez-la reposer, n’ajoutez pas d’eau.' : 'The dough stays dry and crumbly: press it together, let it rest, add no water.' };
  }
  const mixAddFrom = 1 + (iceInMix && !laterAutolysedBatch ? 1 : 0);
  if (iceInMix && !(preMixAutolyse > 0 && laterAutolysedBatch)) mixSequence.unshift({bold:iceMixWords(mixerType, l === 'fr'),note:''});

  const stepTimesCtx = useStepTimes();
  // What each step's tick depends on, recorded as the steps render. Done-ness is read from the current
  // props and state through it, never from the DOM of the previous render: "Step done" moves the bar and
  // "Go to: …" at once (17 Nov 2026 retention round 2: they named the finished step until a reload).
  const stepKinds = useRef(new Map<number, { mixing: boolean; firstAction: boolean; feed?: number; asks?: ClockStep['asks'] }>());
  const stepIsDone = (s: number) => {
    const kind = stepKinds.current.get(s);
    if (!kind) return doneSteps.has(s);
    return kind.mixing && onMixComplete ? !!mixingMade : kind.firstAction ? !!preparationMade : doneSteps.has(s) || (kind.feed !== undefined && !!starterFedTimes?.includes(kind.feed));
  };
  // Round 151 (Camille: a new plan's final feed, Friday 5:30pm, read "done" by Thursday's tick, both called "Final feed"): a tick
  // belongs to the feed it was given for; a later feed the jar has not had loses it.
  useEffect(() => {
    if (loadedProgressKey !== progressKey || !starterFedTimes?.length || !doneSteps.size) return;
    const last = Math.max(...starterFedTimes), kept = [...doneSteps].filter(s => { const feed = stepKinds.current.get(s)?.feed; return feed === undefined || feed <= last + 5 * 60000 || tickedAt[String(feed)] !== undefined || !!starterFeedRecords?.some(r => r.plannedAt === feed || r.actualAt === feed); /* round 156 (Priyanka): a new feed 15 minutes after the last one arrived ticked */ });
    if (kept.length === doneSteps.size) return;
    setDoneSteps(new Set(kept)); saveProgress(kept);
  });
  const stepPhaseOf = (s: number) => stepRefs.current[s]?.dataset.guidePhase;
  // Coming back mid-bake: the clock picks the step to be on (clockMark: a baker who ticks nothing follows the
  // clock; after a tick an unticked action step holds Now until the next action's time). Before the first
  // step, the first pending step is "Next" (16 Nov 2026 review; 18 Nov 2026 retention round 3).
  // The oven is its own moment after Preparation: at the preheat time the bar says "Now: Preheat the oven"
  // and Preparation leads on to Baking & serving. Once the bake is three hours past, nothing is marked.
  const coolStep = Math.max(0, ...Object.entries(stepRefs.current).filter(([, el]) => /^(Cool |Laisser refroidir )/.test(el?.dataset.guideTitle ?? '')).map(([n]) => +n));
  // Round 156 (Marco: "Only turning it on now?", Bake at 7:45pm, and the page then said "Next: Preheat · 7:00pm"): his answer says the
  // oven is on: its step is done, at that minute, once the plan has moved.
  const ovenJustOn = useRef<{ step: number; at: number; bake: number } | null>(null), preheatAt = schedule?.preheatStart ? +schedule.preheatStart : 0;
  useEffect(() => { const on = ovenJustOn.current; if (!on || !preheatAt || +schedule.bakeStart === on.bake) return; ovenJustOn.current = null;
    if (preheatAt - on.at > 30 * 60000) return; // a loaf still in the fridge sets the time: the oven waits too
    const next = new Set(doneSteps).add(on.step); setDoneSteps(next); saveProgress(next); keepTicks({ ...tickedAt, [String(preheatAt)]: on.at });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preheatAt, +(schedule?.bakeStart ?? 0)]);
  const clockSteps = (): ClockStep[] => {
    if (!stepTimesCtx) return [];
    const timed = [...stepTimesCtx.times.entries()].filter(([n]) => !!stepRefs.current[n]);
    const cooking = timed.filter(([n]) => stepPhaseOf(n) === 'cooking').sort((a, b) => a[0] - b[0]).slice(0, 2);
    const wait = riseWait && !timed.some(([n, at]) => at === +schedule.divideBallTime && stepIsDone(n)) ? riseWait - +schedule.divideBallTime : 0;
    return [...timed.filter(([n]) => stepPhaseOf(n) === 'preparation'), ...cooking]
      .map(([n, at]): [number, number] => [n, wait && at >= +schedule.divideBallTime && at <= +(schedule.coldRetard2Start ?? schedule.divideBallTime) ? at + wait : at])
      .map(([n, at]) => { const asks = stepPhaseOf(n) === 'preparation' ? stepKinds.current.get(n)?.asks : undefined;
        const mix = stepPhaseOf(n) === 'preparation' && !!stepKinds.current.get(n)?.mixing;
        // Round 144 (Inès, twice: cooling ticked, and a reload said "Now: Bake the brioche"): a bread ticked as cooled was baked.
        const done = stepIsDone(n) || (stepPhaseOf(n) === 'cooking' && !!coolStep && stepIsDone(coolStep)), answer = done && ((mix && mixAnswered) || ((asks === 'poolish' || asks === 'biga') && prefAnswered));
        // Round 113: started, not done: it is the one to do until the next fold or action, never done by the clock.
        const under = !done && ((mix && mixStarted) || (!!stepKinds.current.get(n)?.firstAction && prefStarted));
        // Round 143 (Nok, Dev, Greg: one start asked for two taps, and Home kept Fold 1 back until the second): a start stays the
        // step to do for its own length, then the plan goes on; the tick stays on its page.
        const holdUntil = under ? Math.min(startedUntil(at, mix ? mixAskAfterMs : undefined), ...(schedule.availabilityActions ?? []).filter(a => a.id.startsWith('fold-') && +a.at > at).map(a => +a.at)) : Infinity;
        return { step: n, at, phase: stepPhaseOf(n), ...(under ? { started: true, ...(Number.isFinite(holdUntil) ? { holdUntil } : {}) } : {}), action: stepRefs.current[n]?.dataset.guideAction === 'true', done, ...(answer ? { answer } : {}), ...(asks ? { asks } : {}), ...(mix ? { mix, askAfterMs: mixAskAfterMs } : {}) }; });
  };
  const coolingFrom = (now: number): number | null => {
    if (!isBread || servedWarm || !coolStep || stepIsDone(coolStep) || now < +schedule.bakeStart) return null;
    // Round 148 (Erik: Home "Bake loaf 2", the page it opens "Now: Cool the bread"): a loaf still to bake comes first, as on Home.
    if (nextLoadMin && !stepIsDone(coolStep - 1) && now < +schedule.bakeStart + (numItems * nextLoadMin - LOAF_RECOVERY_MIN) * 60000) return null;
    const out = breadOutAt(styleKey, pieceWeight, schedule.bakeStart);
    return out && (now >= +out || stepIsDone(coolStep - 1)) ? +out : null;
  };
  // Round 136 (Claire: "Still rising", an hour later Home said "Now: Add starter and salt" with nothing mixed): the baker's own
  // word that the starter is not ready keeps the plan on the mix, for six hours; kept with the ticks.
  const autolyseLeadMs = autolyseAction ? Math.max(0, +(schedule.availabilityActions?.find(a => a.id === 'mix')?.at ?? autolyseAction.at) - +autolyseAction.at) : 0;
  const starterWaits = () => isSourdough && starterWaiting(tickedAt, +bgMixStart, Date.now());
  const waitForStarter = () => { const map = { ...tickedAt, [`wait:${+bgMixStart}`]: Date.now() }; setTickedAt(map); try { localStorage.setItem(progressKey + ':at', JSON.stringify(map)); } catch {} };
  const guideMark = (() => {
    if (!phase || !stepTimesCtx) return null;
    const now = Date.now();
    if (now > +schedule.bakeStart + 3 * 3600000) return null;
    // Round 152 (Tomás): a ticked fold says the dough was mixed, as on Home.
    const clock = clockMark(doneFolds.size ? clockSteps().map(st => st.mix && !st.done ? { ...st, done: true, answer: true } : st) : clockSteps(), now);
    if (!clock) return null;
    let mark = clock;
    // Round 110 (2.2): while Home asks "Did you mix the dough?" (`missedMixStep`: the mix late, not recorded, not ticked,
    // nothing ticked after it) the mark stays on the mix: the bar read "Rising · fold 7:15pm" for a dough that was not
    // mixed. One mark for the bar and the guide's own Now: they are the same value, and a page saying "Now: Fold 1"
    // under a bar saying "Now: Start Dough" would be two answers. Never a gate: every page stays reachable.
    const folds = (schedule.availabilityActions ?? []).filter(a => a.id.startsWith('fold-'));
    // Round 112: one question for Home, the bar and the Recipe (`openMixQuestion`): the poolish or biga first when it was
    // never recorded, then the mix; closed on its own once the dough would be out of the fridge or the oven's time has come.
    const unmixed = onMixComplete && !folds.some(f => doneFolds.has(f.id)) ? openMixQuestion(clockSteps(), now, { closesAt: mixClosesAt(schedule.availabilityActions), prefRecorded: !!preparationMade || !!prefStarted, foldTimes: folds.map(f => +f.at), waiting: starterWaits() }) : null;
    // Owner, 28 Dec 2026 (round 126, it replaced 24 Dec's rule): a later fold or hands-on step that has come is Now, the
    // question beside it (`mixAside`).
    // Round 136 (Tom, Sofia: Home "Now: Fold 1", its page "Now: Flour and water"): once a fold or a hands-on step has come, the
    // clock's own mark leads here too, the mix's question beside it.
    if (unmixed?.aside && mark.step === unmixed.step.step) mark = clockMark(clockSteps().map(st => st.step === unmixed.step.step ? { ...st, done: true, answer: true } : st), now) ?? mark;
    if (unmixed && !unmixed.aside && mark.step !== unmixed.step.step) mark = { step: unmixed.step.step, kind: 'now', held: true };
    // Round 133 (Aisha, Tom, Pierre: Home "Cool the brioche", the bar "Now: Bake the brioche"): a bread out of the oven by the
    // plan, or its bake ticked, is cooling, as on Home (`breadCoolingNow`).
    if (coolingFrom(now)) mark = { step: coolStep, kind: 'now', held: false };
    const { step, kind, held } = mark;
    return { step, kind, held, mixAsked: !!unmixed?.due, ...(unmixed?.aside ? { mixAside: { step: unmixed.step.step, ask: unmixed.ask } } : {}), cooking: stepPhaseOf(step) === 'cooking', started: kind === 'now' || doneSteps.size > 0 || !!mixingMade || !!preparationMade, title: stepRefs.current[step]?.dataset.guideTitle ?? '' };
  })();
  markRef.current = guideMark;
  // Round 70 (A, owner 16 Dec): until the plan's first step is due (the bar's clock rule: its quarter-hour time has come)
  // and nothing is ticked or recorded, Preparation and Baking & serving are a preview: no tick, no "Step done", no Now
  // mark; the button pages through the steps. At the first step's time it becomes the live guide by itself.
  // The plan's first step (any section), not the step the clock marks: after a long rest the mark is the step after it
  // ('next'), and the bake has begun.
  const previewFirstAt = Math.min(...clockSteps().map(st => st.at).filter(at => Number.isFinite(at) && at > 0), Infinity);
  // A step recorded done (a feed carried from the other bake's jar included) ends the preview, as a tick does.
  const guidePreview = !!phase && !!guideMark && !guideMark.started && Number.isFinite(previewFirstAt) && !clockSteps().some(st => st.done)
    && !(previewFirstAt <= Date.now() + 60000 || Math.round(previewFirstAt / 900000) * 900000 <= Date.now());
  const previewStartAt = guidePreview ? previewFirstAt : null;
  // Owner (16 Dec 2026): the preview's first step offers "Start now"; it records the start at the tap and the guide is live.
  const previewFirstStep = guidePreview ? Math.min(...clockSteps().filter(st => st.at === previewFirstAt).map(st => st.step)) : 0;
  const markAt = guideMark ? stepTimesCtx?.times.get(guideMark.step) ?? (guideMark.step === coolStep ? coolingFrom(Date.now()) : null) ?? 0 : 0;
  // Round 55 (Bangkok): inside a mix that starts with an autolyse, once the starter (or yeast) and salt go in, the bar names
  // that moment ("Now: Add starter and salt · 12:00pm" / « Maintenant : Levain et sel · 12h00 ») until the mix ends.
  const addYeastTitle = isSourdough ? (l === 'fr' ? 'Levain et sel' : 'Add starter and salt') : !finalDoughYeast && isBiga ? (l === 'fr' ? 'Biga et sel' : 'Add biga and salt') : !finalDoughYeast && poolishFirst ? (l === 'fr' ? 'Ajouter le sel' : 'Add salt') : (l === 'fr' ? 'Levure et sel' : 'Add yeast and salt');
  /** Round 150: when the yeast (or starter) and salt go in after a flour-and-water rest inside the mix (one batch). */
  const restAddAt = !autolyseAction && restInMix && mixRestMin > 0 && !oilFirst && (schedule.mixingBatches ?? 1) <= 1 && mixFinishAction && +mixFinishAction.at - +displayedMixTime >= 15 * 60000 ? +mixFinishAction.at : null;
  const mixSub = (() => {
    if (starterWaits()) return null;
    if (!guideMark || guideMark.kind !== 'now' || doneSteps.has(guideMark.step)) return null;
    const mixAct = schedule.availabilityActions?.find(a => a.id === 'mix');
    if (!autolyseAction) { // round 150 (Lina): the yeast and salt of a rest inside the mix, by their time
      const last = schedule.availabilityActions?.find(a => a.id === 'mix-finish');
      return restAddAt === null || !mixAct || Math.abs(+mixAct.at - markAt) > 15 * 60000 || Date.now() < restAddAt || Date.now() >= +(last!.end ?? last!.at) ? null : { at: restAddAt, title: addYeastTitle };
    }
    if (!mixAct || +mixAct.at <= markAt || Math.abs(+autolyseAction.at - markAt) > 15 * 60000) return null;
    const finish = schedule.availabilityActions?.find(a => a.id === 'mix-finish');
    const end = finish ? +(finish.end ?? finish.at) : +mixAct.at + 3600000;
    const now = Date.now();
    if (now < +mixAct.at || now >= end) return null;
    return { at: +mixAct.at, title: addYeastTitle };
  })();
  // Round 110 (1.8): the mix card ticked while its autolyse was still under way (Priya ticked "Mix flour and water, rest
  // 30 min" after mixing them; at the starter's time Home said "1:15pm · Fold 1"). The moment the starter (or yeast)
  // and salt go in stays named, on the bar and on Home, from the tick until the mix ends. Nothing is recorded; a tick
  // at or after that moment, a recorded time, or any later tick ends it.
  const mixAdd = (() => {
    if (!phase || !stepTimesCtx || guidePreview) return null;
    const mixAct = schedule.availabilityActions?.find(a => a.id === 'mix'), finishAt = restAddAt;
    if (!mixAct || (autolyseAction ? +mixAct.at <= +autolyseAction.at : finishAt === null)) return null;
    const step = [...stepKinds.current.entries()].find(([n, kind]) => kind.mixing && !!stepRefs.current[n])?.[0] ?? 0;
    const planned = step ? stepTimesCtx.times.get(step) : undefined;
    if (!step || planned === undefined || !stepIsDone(step)) return null;
    const ticked = tickedAt[String(planned)];
    if (ticked === undefined) return null;
    // Round 150 (Ken, his country loaf, twice: "Step done" after the flour and water, and the button went on to "Fold 1"; the
    // yeast and salt were never named again): a rest inside the mix has the same second moment.
    if (!autolyseAction) {
      if (ticked >= finishAt! - 10 * 60000 || clockSteps().some(st => st.done && st.at > planned) || (schedule.availabilityActions ?? []).some(a => a.id.startsWith('fold-') && doneFolds.has(a.id))) return null;
      const last = schedule.availabilityActions!.find(a => a.id === 'mix-finish')!, end = Math.max(+(last.end ?? last.at), finishAt! + 15 * 60000);
      return Date.now() >= end ? null : { step, at: finishAt!, end, knead: false, now: finishAt! <= Date.now() + 60000, title: addYeastTitle };
    }
    // Round 121 (p8: "Starter and salt in" ticked at 12:15, and the 12:45 kneading and its held-back water were gone, Home
    // said "Fold 1"): by hand the dough rests, then is kneaded; that moment is named too, until its own tick or its end.
    const finishAct = schedule.availabilityActions?.find(a => a.id === 'mix-finish');
    const knead = ticked >= +mixAct.at - 60000;
    // Round 150 (Sven: the starter in at 7:33pm for 7:00, and "Now: Knead" at once): the rest runs from when it went in.
    const addedAt = tickedAt[`addin:${planned}`] === ticked && ticked - +mixAct.at > 10 * 60000 ? ticked : null;
    if (knead && (!finishAct || (schedule.mixingBatches ?? 1) > 1 || +finishAct.at - +mixAct.at < 10 * 60000 || ticked >= +finishAct.at - 60000 && addedAt === null)) return null;
    const at = knead ? addedAt !== null ? addedAt + +finishAct!.at - +mixAct.at : +finishAct!.at : +mixAct.at;
    if (clockSteps().some(st => st.done && st.at > planned) || (schedule.availabilityActions ?? []).some(a => a.id.startsWith('fold-') && doneFolds.has(a.id))) return null;
    const finish = schedule.availabilityActions?.find(a => a.id === 'mix-finish');
    const end = Math.max(finish ? +(finish.end ?? finish.at) : +mixAct.at + 3600000, knead && addedAt !== null ? at + 20 * 60000 : 0);
    // Round 122 (p8): the kneading is Now on its shown quarter hour, and stays the one to do until the first fold.
    const fold = Math.min(...(schedule.availabilityActions ?? []).filter(a => a.id.startsWith('fold-')).map(a => +a.at));
    if (Date.now() >= (knead && Number.isFinite(fold) ? Math.max(end, fold) : end)) return null;
    return { step, at, end: knead && Number.isFinite(fold) ? Math.max(end, fold) : end, knead, now: at <= Date.now() + 60000 || knead && Math.round(at / 900000) * 900000 <= Date.now(), title: knead ? (l === 'fr' ? 'Pétrir' : 'Knead') : addYeastTitle };
  })();
  // Round 120 (C2): the moment opened before its time (the button after the tick, Home's or the bar's "Next"): the same page.
  const [addOpen, setAddOpen] = useState(false);
  const mixAdding = !!mixAdd && (mixAdd.now || addOpen);
  /** Its card then says that moment only: what goes in now, from "add the ripe starter and salt" on. */
  // Round 152 (Ken: "Add yeast and salt" showed the whole mixing page again, from "Measure the ingredients"): a rest inside the mix too.
  const addingNow = mixAdding && (preMixAutolyse > 0 || restAddAt !== null);
  const kneadingNow = addingNow && !!mixAdd?.knead;
  /** Round 121 (p7: out at 7:20pm for a planned 5:45pm, « Hors du frigo · 3 h »): the take-out ticked more than 15 minutes
   *  late, before the bake: the list and the strip read its own time. Display only. */
  /** Round 150 (Oliver, Sven, Amélie: in the fridge at 10:52pm, "12:15am · done", « Frigo 10 h » for 10 h 30): a dough put in
   *  the fridge more than 15 minutes off the plan reads its own time too (`ownFridgeTimes`, the strip's reader as well). */
  const ownFridge = ownFridgeTimes(schedule, tickedAt), takenOutLate = ownFridge.out, chilledOff = ownFridge.chilled;
  useEffect(() => { untickRef.current = at => { const step = clockSteps().find(st => st.at === at)?.step; if (!step) return;
    const next = new Set([...doneSteps].filter(n => n !== step)); setDoneSteps(next); saveProgress(next);
    const map = Object.fromEntries(Object.entries(tickedAt).filter(([key]) => key !== String(at) && key !== ballsRestKey(at))); setTickedAt(map); try { localStorage.setItem(progressKey + ':at', JSON.stringify(map)); } catch {} }; });
  const ballsRest = ballsWait?.staggerMin != null && schedule.coldRetard2End ? { at: ballsRestAt(+schedule.coldRetard2End, ballsWait.staggerMin), title: ballsRestTitle(l === 'fr') } : null;
  const doneTimes = stepTimesCtx ? clockSteps().filter(step => step.done).map(step => step.at) : [];
  // Round 46 (D3): a wait is never "now" on the bar: the bar says where the dough is and the next thing to do.
  const markAction = guideMark ? guideMark.cooking || stepRefs.current[guideMark.step]?.dataset.guideAction === 'true' : false;
  // Round 50 (3): the folds are hands-on actions inside the rise card ("Fold 1, batch 2 · 6:00pm"): each one is a next
  // action of its own for the bar and the button, hosted by the rise step that lists it, never behind a step the baker
  // has ticked since. Round 52 (1): a fold is ticked on its own (`doneFolds`), and an unticked fold is the current action
  // from its time until the next hands-on moment after it (the next fold or action step): "Now: Fold 1 · 7:15pm ↓". Round
  // 50 kept it current for 10 min only, so a fold opened at 7:16 already read "Now: Let the dough rise".
  const foldActions = (() => {
    if (!stepTimesCtx) return [] as { id: string; step: number; at: number; title: string }[];
    const prep = clockSteps().filter(st => st.phase === 'preparation').sort((a, b) => a.at - b.at || a.step - b.step);
    // Round 110 (1.1): a ticked fold is a tick too. A fold planned before the last tick, a later fold's included, is
    // behind the baker (ticking a late Fold 4 named "Now · Fold 3" on the bar and on Home).
    const lastTick = Math.max(0, ...prep.filter(st => st.done).map(st => st.at), ...(schedule.availabilityActions ?? []).filter(a => a.id.startsWith('fold-') && doneFolds.has(a.id)).map(a => +a.at));
    return (schedule.availabilityActions ?? []).filter(a => a.id.startsWith('fold-') && +a.at > lastTick && !doneFolds.has(a.id))
      .flatMap(a => { const host = [...prep].reverse().find(st => st.at <= +a.at && !st.action); return host ? [{ id: a.id, step: host.step, at: +a.at, title: foldActionLabel(a.id, l, schedule.mixingBatches) ?? (l === 'fr' ? 'Rabat' : 'Fold') }] : []; })
      .sort((a, b) => a.at - b.at);
  })();
  // Round 52 (1): the rise card's fold ticks, every fold of the plan in order.
  const foldTicks = phase ? (schedule.availabilityActions ?? []).filter(a => a.id.startsWith('fold-')).slice().sort((a, b) => +a.at - +b.at)
    .map(a => ({ id: a.id, at: +a.at, title: foldActionLabel(a.id, l, schedule.mixingBatches) ?? (l === 'fr' ? 'Rabat' : 'Fold') })) : [];
  // Round 65 (review 25): a fold's own cue (the set's note from the second set on); the technique is said once.
  const foldCue = (id: string): string | null => { const n = Number(/^fold-(\d+)$/.exec(id)?.[1] ?? 0); if (n < 2 || n > 4 || foldTicks.length < 2) return null; return usEnglish((t.raw(`bulk.set${n}`) as { note: string }).note, l); };
  const foldsAsChecklist = foldTicks.length > 1;
  const toggleFold = (id: string) => {
    const next = new Set(doneFolds); if (next.has(id)) next.delete(id); else next.add(id);
    setDoneFolds(next);
    try { localStorage.setItem(progressKey + ':folds', JSON.stringify([...next])); } catch {}
    const map = { ...tickedAt }; if (next.has(id)) map[`fold:${id}`] = Date.now(); else delete map[`fold:${id}`];
    setTickedAt(map); try { localStorage.setItem(progressKey + ':at', JSON.stringify(map)); } catch {}
  };
  /** Round 117 (W4): a fold's words. Ticked within 15 minutes of the plan it is the plan's fold, at the plan's time; further
   *  off, "Folded" alone: a tick never states a time the baker did not give ("Folded at 9:15pm", ticked at 9:46pm). */
  const foldWords = (f: { id: string; at: number }) => { const ticked = tickedAt[`fold:${f.id}`];
    return foldDoneLabel(l === 'fr', ticked !== undefined && Math.abs(ticked - f.at) > RECORDED_ON_PLAN_MS ? null : formatClock(new Date(batchTimes ? f.at : Math.round(f.at / 900000) * 900000), _fmtLocale)); };
  // Round 76 (B): one word for one moment. A step is "Now" when its time has come (a batch's fold at its own minute,
  // else its quarter hour), the rule Preparation's button has used since round 55; the header reads it too.
  const dueNowAt = (at: number, exact = false, now = Date.now()) => at <= now + 60000 || (!exact && Math.round(at / 900000) * 900000 <= now);
  const nextActionStep = (() => {
    if (!guideMark || markAction || !stepTimesCtx) return null;
    const now = Date.now();
    const steps = clockSteps().sort((a, b) => a.at - b.at || a.step - b.step).filter(st => !st.done && (st.action || st.phase === 'cooking'));
    const next = steps.find(st => st.at > now);
    // Round 61 (item 10, Dana: "fold 4 now" at 1pm for a 10:45 fold, home saying "Let the dough rise"): an unticked fold
    // stays current at most an hour (`FOLD_LATE_MS`), then the bar names the next step.
    const fold = foldActions.find(f => foldStillDueAt(f.at, now, foldActions.map(g => g.at), steps.map(st => st.at), FOLD_LATE_MS));
    if (fold && (!next || fold.at <= next.at)) return { title: fold.title, at: fold.at, step: fold.step, cooking: false, fold: true, id: fold.id };
    return next ? { title: stepRefs.current[next.step]?.dataset.guideTitle ?? '', at: next.at, step: next.step, cooking: next.phase === 'cooking', fold: false } : null;
  })();
  // ── Round 46 (B): Preparation as one progression on Your plan's rail ─────────────────────────────────
  // The same model Your plan draws (`buildBakeLine`): one row per guide step (nothing merged), the spells between them
  // in words, busy times named, day headers; the oven's two steps close it. Round 78: it gives "All steps" its waits;
  // round 81: the same whole day in both sections.
  const prepLine = (() => {
    // Only while Preparation or Baking & serving is on screen (the guide stays mounted, hidden, behind the other sections).
    if (!phase || !stepTimesCtx || !active) return null;
    const all = clockSteps();
    const prep = all.filter(st => st.phase === 'preparation').sort((a, b) => a.at - b.at || a.step - b.step);
    const cook = all.filter(st => st.phase === 'cooking').sort((a, b) => a.at - b.at || a.step - b.step);
    const title = (n: number) => stepRefs.current[n]?.dataset.guideTitle ?? '';
    if (!prep.length) return null;
    const bakeStep = cook.length ? cook[cook.length - 1] : null;
    const preheat = cook.length > 1 ? cook[0] : null;
    const steps = [...prep.slice(1), ...(preheat ? [preheat] : [])].map(st => ({ key: `g${st.step}`, at: new Date(st.at), label: title(st.step) }));
    try {
      const model = buildBakeLine({ locale: l, start: new Date(prep[0].at), startKey: `g${prep[0].step}`, startLabel: title(prep[0].step), steps,
        bakeAt: new Date(bakeStep ? bakeStep.at : +schedule.bakeStart), bakeLabel: bakeStep ? title(bakeStep.step) : (l === 'fr' ? 'Cuisson' : 'Bake'),
        actions: actionsAsTicked(schedule, ownFridge) ?? (schedule.chill ? withChillActions(schedule) : schedule.availabilityActions ?? []), blocks: lineBlocks, preferment: linePreferment ?? null,
        editable: [`g${prep[0].step}`, ...steps.map(x => x.key)] });
      const stepOf = (key: string) => key === 'bake' ? bakeStep?.step ?? 0 : Number(key.slice(1));
      return { model, stepOf };
    } catch { return null; }
  })();
  const prepCount = phase === 'preparation' ? prepLine?.model.rows.length ?? 0 : 0;
  // Round 60 (b): Preparation's row count, known while the guide sits hidden behind the Recipe (one row per timed step,
  // the oven's two included, as `prepLine` draws them).
  const listCount = clockSteps().length;
  useEffect(() => { onStepCount?.(listCount); }, [listCount]); // eslint-disable-line react-hooks/exhaustive-deps
  /** The steps the section on screen shows. Round 81 (owner): each step lives in one section; the oven's steps are
   *  Baking & serving's only (Preparation ends before the oven; its "All steps" sheet still lists them). */
  // ── Round 82 (owner, 19 Dec 2026): one page per kitchen visit ────────────────────────────────────────────────────
  // The direct guide's pages, from the steps as rendered (their section, time, hands-on end, wait-ness) and the folds:
  // two actions share a page when the second starts as the first ends; a pure wait is no page (its content shows on
  // the page of the action that ends it); a rise's folds are pages of their own. Ticks, ids and reminders stay per step.
  const guidePages: GuidePage[] = (() => {
    if (!phase || !stepTimesCtx) return [];
    const at = (n: number) => stepTimesCtx.times.get(n) ?? 0;
    const els = stepRefs.current.flatMap((el, i) => el && (el.dataset.guidePhase === 'preparation' || el.dataset.guidePhase === 'cooking') ? [i] : []);
    const order = (p: string) => els.filter(i => stepRefs.current[i]!.dataset.guidePhase === p).sort((a, b) => (at(a) || Number.MAX_SAFE_INTEGER) - (at(b) || Number.MAX_SAFE_INTEGER) || a - b);
    const items: PageItem[] = [...order('preparation'), ...order('cooking')].map(n => { const el = stepRefs.current[n]!;
      const wait = el.dataset.guidePhase === 'preparation' && (el.dataset.guideWait === 'true' || el.dataset.guideAction !== 'true');
      return { step: n, at: at(n), end: Number(el.dataset.guideEnd) || at(n), phase: el.dataset.guidePhase ?? '', wait, exact: el.dataset.guideExact === 'true',
        folds: wait ? foldTicks.filter(f => foldHostOf(f.at) === n).map(f => ({ id: f.id, at: f.at })) : undefined }; });
    return buildPages(items);
  })();
  const pageByKey = new Map(guidePages.map(p => [p.key, p]));
  const pageOfIndex = pageIndex(guidePages);
  /** The page that shows step or page `n` (0: none). */
  const pageKeyOf = (n: number) => pageOfIndex.get(n) ?? 0;
  /** The card that opens page `key` (the first in the guide's order: it carries the page's head). */
  const headStepOf = (key: number) => { const p = pageByKey.get(key); return p ? pageSteps(p)[0] : key; };
  pagesRef.current = { pageKeyOf, headStepOf };
  const foldPageOf = (id: string) => guidePages.find(p => p.fold?.id === id)?.key ?? 0;
  const inList = (n: number) => { if (!phase) return false; const p = pageByKey.get(pageKeyOf(n)); return p ? p.phase === phase : stepRefs.current[n]?.dataset.guidePhase === phase; };
  // The page's subline slot ("All 8 steps, in order · "), filled here so the page does not re-render for the count.
  // Round 70 (A/B): Preparation's line says which it is: a preview until the first step is due ("Preview · starts Thu
  // 7:45pm"), then the live guide and what it is on ("Live · Now: Fold 1"). The page's own range gives way to it.
  const countText = (() => {
    // Round 75 (1): a batch's fold is named at its own minute ("Next: Batch 2 · Fold 1 · 5:06pm"), as its tick.
    const dayClock = (at: number, exact = false) => { const d = new Date(exact ? at : Math.round(at / 900000) * 900000);
      return d.toDateString() === new Date().toDateString() ? formatClock(d, l) : `${d.toLocaleDateString(l === 'fr' ? 'fr-FR' : enDateTag(), { weekday: 'short' })} ${formatClock(d, l)}`; };
    // Round 71 (owner): a start carries its day, today included ("Preview · starts Thu 7:45pm").
    if (guidePreview && previewStartAt !== null && Number.isFinite(previewStartAt)) { const start = startDayClock(new Date(Math.round(previewStartAt / 900000) * 900000), l);
      return <span data-prep-state="preview">{l === 'fr' ? `Aperçu · début ${start}` : `Preview · starts ${start}`}</span>; }
    if (!guideMark) return prepCount > 0 ? (l === 'fr' ? `Les ${prepCount} étapes, dans l’ordre · ` : `All ${prepCount} steps, in order · `) : '';
    const target = markAction || !nextActionStep ? { title: mixSub ? mixSub.title : guideMark.title, at: mixSub ? mixSub.at : markAt, now: guideMark.kind === 'now', exact: false } : { title: nextActionStep.title, at: nextActionStep.at, now: dueNowAt(nextActionStep.at, batchTimes && !!nextActionStep.fold), exact: batchTimes && nextActionStep.fold };
    const lead = target.now ? (l === 'fr' ? 'Maintenant' : 'Now') : (l === 'fr' ? 'Ensuite' : 'Next');
    return <span data-prep-state="live">{l === 'fr' ? `En cours · ${lead} : ${target.title}${target.now ? '' : ` · ${dayClock(target.at, target.exact)}`}` : `Live · ${lead}: ${target.title}${target.now ? '' : ` · ${dayClock(target.at, target.exact)}`}`}</span>;
  })();
  useEffect(() => {
    if (!phase) return;
    // Round 43: the times of ticked steps, so the bar's line puts a check on their dots (a tick never moves Now).
    // Round 150 (Rosa, Tomás: "Now: Into the fridge" over a page that says to shape first): the page's first action left to do,
    // for a baker who ticks; one who ticks nothing follows the clock.
    const first = guideMark?.kind === 'now' && !mixSub && (doneFolds.size > 0 || doneSteps.size > 1) ? clockSteps().filter(st => st.action && !st.done && st.step !== guideMark.step && st.at <= markAt && markAt - st.at <= 45 * 60000 && !!pageKeyOf(st.step) && pageKeyOf(st.step) === pageKeyOf(guideMark.step)).sort((a, b) => a.at - b.at)[0] : undefined;
    onClockStep?.(guideMark && mixAdd ? { kind: mixAdd.now ? 'now' : 'next', title: mixAdd.title, at: mixAdd.at, cooking: false, done: doneTimes, action: true, nextAction: null, tickedAt, preview: false,
      read: readRef.current }
    : guideMark ? { kind: guideMark.kind, title: mixSub ? mixSub.title : first ? titleOfStep(first.step) : guideMark.title, at: mixSub ? mixSub.at : first ? first.at : markAt, cooking: guideMark.cooking, done: doneTimes,
      action: markAction, nextAction: nextActionStep ? { ...nextActionStep, exact: batchTimes && nextActionStep.fold } : null, tickedAt, preview: guidePreview,
      read: readRef.current } : null);
  }, [phase, active, guidePreview, mixAdd?.at, mixAdd?.now, mixSub?.title, mixSub?.at, guideMark?.kind, guideMark?.title, guideMark?.cooking, markAt, doneTimes.join(), markAction, nextActionStep?.title, nextActionStep?.at, JSON.stringify(tickedAt), JSON.stringify(readRef.current)]); // eslint-disable-line react-hooks/exhaustive-deps
  // Round 102: the guide's own arrivals. Leaving the page stamps when this bake was last seen; coming back to the
  // foreground is a 'return' (how long away), judged with the page's arrivals by `resolveArrival` below. While the baker
  // is reading, nothing here moves the step (round 26, B1.1): the clock moves the marks and the bar only.
  useEffect(() => {
    const seen = () => { try { localStorage.setItem(progressKey.replace('bh_guide_done_v2:', 'bh_guide_seen_v1:'), String(Date.now())); } catch {} };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') { seen(); hiddenAt.current = Date.now(); return; }
      ownArrival.current = { n: 0, way: 'return', section: 'preparation', awayMs: hiddenAt.current ? Math.max(0, Date.now() - hiddenAt.current) : Infinity };
      clockTick();
    };
    document.addEventListener('visibilitychange', onVisibility); window.addEventListener('pagehide', seen);
    return () => { seen(); document.removeEventListener('visibilitychange', onVisibility); window.removeEventListener('pagehide', seen); };
  }, [progressKey]);
  let firstPendingPreparation = 0;
  let firstPendingCooking = 0;
  // The overview opens one step when it is due within 30 minutes: the marked Preparation step, else the first pending one.
  // An open step never switches under the baker (round 26, owner B1.1): the step the overview opened stays open on its
  // panel until the baker ticks it or opens another; the clock moves only the Now mark and the bar (rule A).
  const pinnedStillOpen = () => {
    if (openRow > 0 && inList(openRow)) return openRow;
    if (openRow < 0) return 0;
    const p = pinnedOpen.current;
    return p > 0 && inList(p) && !stepIsDone(p) ? p : 0;
  };
  // Round 47 (6a): a timed action (mix, preferment, feed) more than 15 minutes late, unrecorded, with no later step begun,
  // opens on the list, so its question ("Have you made the poolish?") is in view (the card above the list is gone).
  const lateTimedStep = (() => {
    if (!phase || !stepTimesCtx) return 0;
    const now = Date.now();
    // Round 77 (B): a missed step the plan depends on opens first (its question is the one asked).
    const missed = missedKeyStep(clockSteps(), now);
    if (missed) return missed.step;
    const begun = clockSteps().filter(st => st.phase === 'preparation' && st.at <= now).sort((a, b) => a.at - b.at || a.step - b.step);
    if (!begun.length) return 0;
    const latestAt = begun[begun.length - 1].at;
    const first = begun.find(st => st.at === latestAt)!;
    const kind = stepKinds.current.get(first.step);
    if (first.done || first.started || now - first.at <= (kind?.mixing && lateMixAfterGuideH !== undefined ? Math.max(RECORDED_ON_PLAN_MS, lateMixAfterGuideH * 3600000) : RECORDED_ON_PLAN_MS)) return 0;
    return kind && (kind.mixing || kind.firstAction || kind.feed !== undefined) ? first.step : 0;
  })();
  const overviewOpens = (s: number) => {
    const pinned = pinnedStillOpen();
    if (pinned) return s === pinned;
    if (openRow < 0) return false;
    // Round 60 (a): Baking & serving opens the oven step the bar names (now or next), else its first step due within 30 minutes.
    if (phase === 'cooking') {
      const step = guideMark?.cooking && !stepIsDone(guideMark.step) ? guideMark.step : firstPendingCooking;
      const at = stepTimesCtx?.times.get(s);
      const opens = step === s && at !== undefined && at - Date.now() <= 30 * 60000;
      if (opens && currentStep === 0 && active) pinnedOpen.current = s;
      return opens;
    }
    if (guideMark?.cooking) return false;
    // Round 46 (B): a wait is never the step that opens; the next thing to do opens when it is due within 30 minutes.
    const step = lateTimedStep || (guideMark ? (markAction ? guideMark.step : nextActionStep && !nextActionStep.cooking ? nextActionStep.step : 0) : firstPendingPreparation);
    const at = stepTimesCtx?.times.get(s);
    const opens = step === s && at !== undefined && at - Date.now() <= 30 * 60000;
    if (opens && currentStep === 0 && active) pinnedOpen.current = s;
    return opens;
  };
  // ── Round 78 (owner, 19 Dec 2026): Preparation as a direct guide ─────────────────────────────────────────────────
  // One step fills the page (`readStep`); the arrows move through the steps in their displayed order and never record
  // anything; "All steps ›" opens the overview as a sheet. The step on screen changes only when the baker moves (an
  // arrow, a row of the sheet, "Back to · …", a landing): the clock moves the marks and the bar, never the page (B1.1).
  // Round 81 (owner, 19 Dec 2026: "a few repeats at the end of preparation"): Baking & serving is the same direct guide,
  // and each step lives in one section: Preparation ends before the oven, the oven's steps are Baking & serving's pages.
  const directOn = !!phase;
  const timeOfStep = (n: number) => stepTimesCtx?.times.get(n) ?? 0;
  const titleOfStep = (n: number) => stepRefs.current[n]?.dataset.guideTitle ?? '';
  /** Round 82: the pages of the section on screen (one kitchen visit each; `guidePages`). */
  const pageOrder = directOn ? guidePages.filter(p => p.phase === phase).map(p => p.key) : [];
  /** The whole day's pages in order, the oven's last: the green line, the status words and "All steps" read it. */
  const dayOrder = directOn ? guidePages.map(p => p.key) : [];
  /** The wait step that lists a fold (the rise), as the bar's folds are hosted (`foldActions`). */
  function foldHostOf(at: number) { return foldHost(clockSteps().filter(st => st.phase === 'preparation'), at); }
  /** The step on screen, kept as it is (no scroll, no focus move). */
  function keepRead(n: number) { setOpenRow(n); }
  function goDirect(n: number) { if (!n) return; setAddOpen(false); pinnedOpen.current = 0; scrollRowRef.current = n; setOpenRow(n); setScrollNow(x => x + 1); }
  /** Round 82: a page's fold (a fold page), its first action's time and title, its own name, whether all of it is done. */
  const foldOfPage = (key: number) => { const p = pageByKey.get(key); return p?.fold ? foldTicks.find(f => f.id === p.fold!.id) ?? null : null; };
  const pageActions = (key: number) => pageByKey.get(key)?.actions ?? [];
  const pageAt = (key: number) => { const f = foldOfPage(key); if (f) return f.at; const a = pageActions(key); return a.length ? timeOfStep(a[0]) : timeOfStep(key); };
  const pageTitleOf = (key: number) => { const f = foldOfPage(key); if (f) return f.title; const a = pageActions(key); return a.length ? pageTitle(a.map(titleOfStep), l === 'fr', barStepTitle) : titleOfStep(key); };
  // Round 114: a page's photo is its first action's; a fold page's shows the fold.
  const photoFacts = { styleKey, mixer: mixerType, oven: ovenType, items: numItems, weight: pieceWeight };
  const pagePhoto = (key: number): string | null => foldOfPage(key) ? stepPhoto('fold', photoFacts) : stepRefs.current[pageActions(key)[0] ?? key]?.dataset.guidePhoto ?? null;
  // Home names each bake under way by this guide's own step and time (18 Nov 2026 retention round 3: rows
  // named plan labels, in another language, for steps already ticked). Kept with the bake's ticks.
  // Round 94: each step carries the title of the page that shows it (`page`, what a tap from home opens), and the fold
  // pages are listed (`folds`: id, time, title), so home's card names exactly the page its tap opens. Only Preparation's
  // guide knows the folds; the other guide keeps the folds already saved.
  // Round 101 (4): no snapshot of a plan the baker has not accepted (choices edited, recipe not updated).
  const chilledAtOf = (step: ClockStep) => { const real = schedule.recorded?.chilledAt;
    return real && !step.done && schedule.coldRetard2Start && step.at === +schedule.coldRetard2Start && Math.abs(+real - step.at) > RECORDED_ON_PLAN_MS ? +real : step.at; };
  const planSnapshot = progressScope && !planUnaccepted && loadedProgressKey === progressKey && stepTimesCtx
    ? JSON.stringify({ locale: l, mixClosesAt: mixClosesAt(schedule.availabilityActions), steps: clockSteps().map(step => ({ ...step, at: chilledAtOf(step), title: stepRefs.current[step.step]?.dataset.guideTitle ?? '', page: pageTitleOf(pageKeyOf(step.step) || step.step), ...((photo => photo ? { photo } : {})(pagePhoto(pageKeyOf(step.step) || step.step))) })),
      ...(phase === 'preparation' ? { folds: [...guidePages.flatMap(p => { const f = p.fold ? foldOfPage(p.key) : null; return f ? [{ id: f.id, at: f.at, title: f.title }] : []; }),
        // Round 110 (1.8): the starter-and-salt moment after an early tick, read by Home as a hands-on moment of its own.
        ...(mixAdd ? [{ id: MIX_ADD_ID, at: mixAdd.at, title: mixAdd.title, until: mixAdd.end }] : [])] } : {}) }) : null;
  useEffect(() => {
    if (!planSnapshot) return;
    // One copy per language as well: home names a bake in the page's language (18 Nov 2026 retention round 4).
    try { for (const key of [progressKey + ':plan', progressKey + ':plan:' + l]) {
      const stored = localStorage.getItem(key);
      let value = planSnapshot;
      if (phase !== 'preparation') { try { const folds = stored ? JSON.parse(stored).folds : undefined; if (Array.isArray(folds)) value = JSON.stringify({ ...JSON.parse(planSnapshot), folds }); } catch {} }
      if (stored !== value) localStorage.setItem(key, value);
    } } catch {}
  }, [planSnapshot, progressKey, l, phase]);
  const pageDone = (key: number) => { const f = foldOfPage(key); if (f) return doneFolds.has(f.id); const a = pageActions(key); return a.length > 0 && a.every(n => stepIsDone(n)); };
  const directMissed = directOn && guideMark && !guidePreview ? missedKeyStep(clockSteps(), Date.now())?.step ?? 0 : 0;
  /** During a bake, the step due in the whole day: the missed key step (round 77 B), a late timed action, else the clock's mark. */
  // Round 124 (p8): a quarter hour before it too: reopened a minute before kneading, the page was Fold 1.
  const mixAddDue = mixAdd && (mixAdd.now || mixAdd.at > Date.now() && mixAdd.at - Date.now() <= 15 * 60000) && !directMissed && !lateTimedStep ? mixAdd.step : 0;
  const dayDue = !directOn || !guideMark || guidePreview ? 0 : directMissed || lateTimedStep || mixAddDue || guideMark.step;
  const dayDueNow = !!dayDue && (dayDue === directMissed || dayDue === lateTimedStep || dayDue === mixAddDue || (guideMark?.kind === 'now' && guideMark.step === dayDue));
  /** Round 82: the page of the due step. A fold due now is its own page; a wait (no page of its own) points to the next
   *  page still to come (the fold or the action that ends it), not due yet; an action is on its page. */
  const dueFoldNow = nextActionStep?.fold && 'id' in nextActionStep && nextActionStep.id && dueNowAt(nextActionStep.at, batchTimes) ? nextActionStep.id : null;
  const dueIsWait = !!dayDue && !pageByKey.get(pageKeyOf(dayDue))?.actions.includes(dayDue) && stepRefs.current[dayDue]?.dataset.guidePhase === 'preparation';
  // A late timed action or a missed key step stays the due page before a fold (round 77 B, round 47 6a).
  const duePage = !dayDue ? 0 : dueFoldNow && dueIsWait && foldPageOf(dueFoldNow) ? foldPageOf(dueFoldNow)
    : dueIsWait ? (dayOrder.find(k => pageAt(k) >= Date.now() - 60000 && !pageDone(k)) ?? pageKeyOf(dayDue)) : pageKeyOf(dayDue) || dayDue;
  const duePageNow = !!duePage && (dueFoldNow && duePage === foldPageOf(dueFoldNow) ? true : dueIsWait ? false : dayDueNow);
  /** The due page when it is a page of this section (the landing and "Back to · …"). */
  const directDue = duePage && inList(duePage) ? duePage : 0;
  const rememberedHere = phase === 'cooking' ? rememberedCook.current : rememberedRead.current;
  // Round 82: a step number (an older visit's, a reminder's) reads as the page that shows it.
  const openKey = openRow > 0 ? pageKeyOf(openRow) : 0;
  const rememberedKey = rememberedHere > 0 ? pageKeyOf(rememberedHere) : 0;
  // ── Round 102 (owner, 23 Dec 2026): one explicit arrival ─────────────────────────────────────────────────────────
  // Every way in is an arrival (`app/utils/guideArrival.ts`): the page's (Home's card and rows, a resumed bake, a
  // section opened, a step picked) or the guide's own (a reload, a return to the foreground). It is resolved once, here,
  // from the state of this render (`resolveArrival`: entry × state → step), by the guide showing its section; the step
  // it opens is the step shown in this same render (no card of another visit in between). It replaced the landing
  // effect, the card restore's 30-minute rule, the row and mix requests and the entry counter.
  const pageArrival = arrival && arrival.n !== seenArrival.current ? arrival : null;
  const pendingArrival = pageArrival ?? ownArrival.current;
  const arrivalReady = directOn && active && loadedProgressKey === progressKey && !!stepTimesCtx && guidePages.length > 0;
  /** The step an arrival names, as a page of this section, a step of the other, and a fold to bring into view. */
  const arrivalNamed = (() => {
    const none = { page: 0, elsewhere: 0, fold: null as string | null, step: 0 };
    const a = pendingArrival;
    if (!a || !arrivalReady || a.way === 'reload' || a.way === 'return') return none;
    const ofStep = (n: number) => !n || !stepRefs.current[n] ? none : inList(n) ? { ...none, page: pageKeyOf(n) || n, step: n } : { ...none, elsewhere: n, step: n };
    if (a.step) return ofStep(a.step);
    if (a.mix) return ofStep([...stepKinds.current.entries()].find(([n, kind]) => kind.mixing && !!stepRefs.current[n])?.[0] ?? 0);
    if (a.pref) return ofStep([...stepKinds.current.entries()].find(([n, kind]) => kind.firstAction && !kind.mixing && !!stepRefs.current[n])?.[0] ?? 0);
    // Round 113: the bread on its rack: the oven section's last card (Cool), which has no time of its own.
    if (a.cool) return ofStep(isBread && !servedWarm ? stepRefs.current.reduce((last, el, i) => el?.dataset.guidePhase === 'cooking' ? i : last, 0) : 0);
    if (a.at === undefined) return none;
    if (mixAdd && a.label === mixAdd.title && Math.abs(a.at - mixAdd.at) <= 5 * 60000) return ofStep(mixAdd.step);
    const steps = [...(stepTimesCtx?.times.entries() ?? [])].filter(([n]) => !!stepRefs.current[n]).map(([n, at]) => ({ step: n, at, title: titleOfStep(n), page: pageTitleOf(pageKeyOf(n) || n) }));
    // A reminder or a row at a fold's time lands on that fold (round 78), unless the control named a step planned then.
    const fold = phase === 'preparation' ? foldTicks.find(f => Math.abs(f.at - a.at!) <= 5 * 60000) : undefined;
    const host = fold ? foldHostOf(fold.at) : 0;
    const stepNamed = !!a.label && a.label !== fold?.title && steps.some(st => Math.abs(st.at - a.at!) <= 5 * 60000 && (st.title === a.label || st.page === a.label));
    if (fold && host && !stepNamed) { const own = foldPageOf(fold.id); return own ? { ...none, page: own } : { ...none, page: pageKeyOf(host) || host, fold: fold.id }; }
    return ofStep(nearestStep(steps, a.at, a.label));
  })();
  const arrivalOutcome: ArrivalOutcome | null = (() => {
    const a = pendingArrival;
    if (!a || !arrivalReady || !phase) return null;
    const open = openKey > 0 && inList(openKey) ? openKey : 0;
    const dueIndex = duePage ? dayOrder.indexOf(duePage) : -1, openIndex = open ? dayOrder.indexOf(open) : -1;
    const dueStepElsewhere = duePage && !directDue && duePageNow ? (pageActions(duePage).includes(dayDue) ? dayDue : headStepOf(duePage)) : 0;
    return resolveArrival(a, { section: phase, open, openDone: !!open && pageDone(open), openBehind: openIndex >= 0 && dueIndex >= 0 && openIndex < dueIndex,
      due: directDue, dueElsewhere: dueStepElsewhere, dueNow: duePageNow, named: arrivalNamed.page, namedElsewhere: arrivalNamed.elsewhere,
      remembered: rememberedKey > 0 && inList(rememberedKey) ? rememberedKey : 0, first: pageOrder[0] ?? 0 });
  })();
  const readStep = !directOn ? 0 : arrivalOutcome?.kind === 'open' ? arrivalOutcome.page : openKey > 0 && inList(openKey) ? openKey
    : directDue || (rememberedKey > 0 && inList(rememberedKey) ? rememberedKey : 0) || pageOrder[0] || 0;
  useEffect(() => {
    // An arrival for the other section is dropped where it would be consumed (a slow phone: the baker had already left
    // the section a home row opened, and the row's step was served in the section opened next).
    if (pageArrival && directOn && pageArrival.section !== phase) { seenArrival.current = pageArrival.n; onArrived?.(pageArrival.n); return; }
    const o = arrivalOutcome;
    if (!o || !pendingArrival) return;
    if (pageArrival) { seenArrival.current = pageArrival.n; onArrived?.(pageArrival.n); }
    ownArrival.current = null; hiddenAt.current = 0;
    if (o.kind === 'ignore') return;
    if (o.kind === 'section') { goToSectionStep(o.step); return; }
    // A missed step the plan depends on opens with its question in view (round 77 B).
    const missedPage = phase === 'preparation' ? pageKeyOf(missedKeyStep(clockSteps(), Date.now())?.step ?? 0) : 0;
    if (o.kind === 'keep') {
      if (o.page && o.page === directDue && missedPage === o.page) { questionScrollRef.current = true; scrollRowRef.current = o.page; scrollOnlyRef.current = true; setScrollNow(n => n + 1); }
      return;
    }
    if (o.why === 'fallback') { keepRead(o.page); return; }
    if (missedPage === o.page) questionScrollRef.current = true;
    if (o.why === 'named') { if (arrivalNamed.fold) foldScrollRef.current = arrivalNamed.fold; goDirect(o.page); if (mixAdd && pendingArrival.label === mixAdd.title) setAddOpen(true); return; }
    // A fold due now on no page of its own is brought into view inside the due step (round 78).
    const dueFold = nextActionStep?.fold && 'id' in nextActionStep && dueNowAt(nextActionStep.at, batchTimes) && !foldPageOf(nextActionStep.id ?? '') && pageKeyOf(nextActionStep.step) === o.page ? nextActionStep.id ?? null : null;
    if (dueFold) foldScrollRef.current = dueFold;
    scrollOnlyRef.current = true; goDirect(o.page);
  });
  // The step shown is the step kept: a fallback (nothing chosen yet) is pinned at once, so the clock never moves the page.
  useEffect(() => { if (directOn && active && loadedProgressKey === progressKey && readStep > 0 && openRow !== readStep) keepRead(readStep); });
  const readPage = pageByKey.get(readStep) ?? null;
  /** The cards on screen together: the page's steps (a fold page: its rise). */
  const readSteps = readPage ? pageSteps(readPage) : [];
  const compoundPage = !!readPage && !readPage.fold && readSteps.length > 1;
  const pageFooter = usePageFooter();
  const setPageFooterPanel = pageFooter.setPanel;
  useEffect(() => { setPageFooterPanel(() => null); }, [readStep, setPageFooterPanel]);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetOpener, setSheetOpener] = useState<HTMLElement | null>(null);
  useEffect(() => { if (!active || !directOn) setSheetOpen(false); }, [active, directOn]);
  /** Round 117 (F7): the mix ticked during its flour-and-water rest, the starter (or yeast) and salt due now: the mix's page
   *  is that moment, as the bar and Home say it: its title, Now, and a control of its own (its tap never undoes the mix). */
  const addHere = (key: number) => !!mixAdd && mixAdding && !guidePreview && pageActions(key).includes(mixAdd.step);
  const directStatus = (key: number): DirectStatus => directStatusOf({ step: key, order: dayOrder, done: pageDone(key) && !addHere(key), preview: guidePreview, due: duePage, dueNow: duePageNow });
  const onDay = (at: number, ref: number, exact = false) => { const d = new Date(exact ? at : Math.round(at / 900000) * 900000);
    return d.toDateString() === new Date(ref).toDateString() ? formatClock(d, l) : `${d.toLocaleDateString(l === 'fr' ? 'fr-FR' : enDateTag(), { weekday: 'short' })} ${formatClock(d, l)}`; };
  const onClock = (at: number, exact = false) => formatClock(new Date(exact ? at : Math.round(at / 900000) * 900000), l);
  readRef.current = readPage ? { title: pageTitleOf(readStep), at: pageAt(readStep), cooking: phase === 'cooking', done: pageDone(readStep) } : undefined;
  /** The due action the way back names (the individual action, not its page: "Back to · 10:45pm · Shaped dough into the fridge"). */
  const dueAction = directDue && pageActions(directDue).includes(dayDue) ? dayDue : 0;
  /** Reading another page: one way back, under the title: to the step due now, or (reading ahead) to the next one. */
  const backToNow = (key: number) => {
    const fr = l === 'fr';
    if (!directDue || key === directDue || guidePreview || !(duePageNow || dayOrder.indexOf(key) > dayOrder.indexOf(directDue))) return undefined;
    const title = barStepTitle(dueAction ? titleOfStep(dueAction) : pageTitleOf(directDue));
    return <button type="button" className="bh-act" data-direct-back-to-due={String(directDue)} onClick={() => goDirect(directDue)}>
      {`‹ ${fr ? 'Revenir\u00a0: ' : duePageNow ? 'Back to now: ' : 'Back to: '}${title}`}</button>;
  };
  /** Round 126 (owner): the mix never confirmed, on the page of the step that is due: one small line to its own question. */
  const mixAsideLine = (key: number): ReactNode => { const aside = guideMark?.mixAside, page = aside ? pageKeyOf(aside.step) || aside.step : 0;
    return !aside || !page || page === key || !inList(page) ? null
      : <button type="button" className="bh-act" data-mix-aside onClick={() => goDirect(page)}>{missedStepQuestion(aside.ask, l === 'fr')}<Arrow/></button>; };
  /** Round 130: beside the oven, the hands-on step before it that was never ticked; its page holds the tick. */
  const handAsideLine = (key: number): ReactNode => { const hand = !guidePreview && !lateBalls && !missedFridge && !coolingFrom(Date.now()) ? openHandStep(clockSteps(), Date.now(), undefined, s => isShapingTitle(titleOfStep(s.step))) : null, page = (n: number) => pageKeyOf(n) || n;
    if (hand && (page(hand.step) === key || phase !== 'cooking' && Date.now() >= +schedule.preheatStart)) return null;
    // Heating and cooking on one page (flatbreads): its own tick is there already.
    if (hand && clockSteps().some(s => s.phase === 'cooking' && s.step !== hand.step && page(s.step) === page(hand.step))) return null;
    return hand && <button type="button" className="bh-act" data-hand-aside style={{ whiteSpace: 'normal' }} onClick={() => navigateGuideStep(hand.step)}>{openHandLine(pageTitleOf(pageKeyOf(hand.step) || hand.step), l === 'fr')}<Arrow/></button>; };
  /** Round 117 (F4): cold balls whose take-out was never ticked, its time passed by more than 15 minutes, the bake ahead:
   *  asked once above the step on screen, as the late mix is. Never a gate; a later tick, or the bake's time, ends it. */
  const [ballsNotOut, setBallsNotOut] = useState(false);
  const keepTicks = (map: Record<string, number>) => { setTickedAt(map); try { localStorage.setItem(progressKey + ':at', JSON.stringify(map)); } catch {} };
  /** Round 146 (Maya, her first dough, shaped the day after: "Balls in the fridge" under "Now: Dough out"): "Shaping done"
   *  ticked after the balls' own take-out time. Shaped then, or the evening before and ticked now? Asked once. */
  const shapedAfterOut = (() => {
    const out = !isBread && isTwoPhase && schedule.coldRetard2End && ballTimeOut(styleKey, kitchenTemp, isSourdough) ? +schedule.coldRetard2End : null, shape = +schedule.divideBallTime, at = tickedAt[String(shape)];
    if (!out || guidePreview || !Number.isFinite(at) || at < out || Date.now() >= +schedule.bakeStart + 2 * 3600000) return null;
    const steps = clockSteps().filter(st => st.phase === 'preparation' && st.at >= shape - 60000 && (isFridgeIn(titleOfStep(st.step)) || Math.abs(st.at - out) <= 60000));
    const now = tickedAt[`shapednow:${shape}`];
    return !now && !steps.some(st => !st.done) ? null : { shape, at, out, steps, now };
  })();
  const shapedLate = (): ReactNode => {
    if (!shapedAfterOut) return null;
    const fr = l === 'fr', { shape, at, out, steps, now } = shapedAfterOut;
    const all = (time: (st: { at: number }) => number, more: Record<string, number>, which = steps) => { const next = new Set(doneSteps); which.forEach(st => next.add(st.step)); setDoneSteps(next); saveProgress(next);
      keepTicks({ ...tickedAt, ...Object.fromEntries(which.map(st => [String(st.at), time(st)])), ...more }); };
    // Balls formed again need 3 to 4 hours at room temperature before they stretch (Baking Steel, re-balling).
    const ready = Math.ceil((at + 3 * 3600000) / 900000) * 900000, clock = formatPlanClock(new Date(ready), _fmtLocale), later = ready > +schedule.bakeStart;
    return <div className="bh-start-status" data-shaped-late={now ? 'now' : 'ask'} role="status">{now
      ? <><p style={{ margin: 0 }}>{fr ? `Laissez les pâtons dehors, couverts\u00a0: tout juste formés, ils s’étaleront bien vers ${clock}.` : `Leave the balls out, covered: freshly shaped, they stretch well from about ${clock}.`}</p>
        {later && onMoveBake && (!canMoveBake || canMoveBake(new Date(ready))) && <button type="button" className="bh-start-link" data-shaped-bake-later onClick={() => onMoveBake(new Date(ready))}>{fr ? `Cuire à ${clock}` : `Bake at ${clock}`}</button>}</>
      : <p style={{ margin: 0, display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 16 }}><span>{fr ? 'Façonnés à l’instant\u00a0?' : 'Shaped just now?'}</span>
        <button type="button" className="bh-start-link" data-shaped-now onClick={() => all(() => at, { [`shapednow:${shape}`]: at, [ballsRestKey(out)]: 0 })}>{fr ? 'Oui' : 'Yes'}</button>
        <button type="button" className="bh-start-link" data-shaped-before onClick={() => all(st => st.at, { [String(shape)]: shape }, steps.filter(st => Math.abs(st.at - out) > 60000))}>{fr ? 'Non, à l’heure prévue' : 'No, on time'}</button></p>}</div>;
  };
  /** Round 118 (Lucas): nothing about the balls or the fridge is asked while the mix itself is not recorded. */
  const mixUnrecorded = () => clockSteps().some(st => st.mix && !st.done && !st.started);
  const lateBalls = (() => {
    const out = !isBread && isTwoPhase && schedule.coldRetard2End ? +schedule.coldRetard2End : null, time = out ? ballTimeOut(styleKey, kitchenTemp, isSourdough) : null;
    if (!out || !time || guidePreview || mixUnrecorded() || Date.now() - out <= RECORDED_ON_PLAN_MS || Date.now() >= +schedule.bakeStart) return null;
    const steps = clockSteps(), step = steps.find(st => st.phase === 'preparation' && Math.abs(st.at - out) <= 60000 && !isFridgeIn(titleOfStep(st.step)));
    // Round 129 (Marc: the oven ticked, the question gone, cold dough stretched at 7:30pm): the oven on says nothing about the balls.
    return !step || step.done || steps.some(st => st.done && st.at > step.at && st.phase !== 'cooking') ? null : { step: step.step, at: step.at, minH: time.minH };
  })();
  /** Round 122 (p7, three runs: both folds forgotten, no page said whether it matters): once, when no fold was ticked and
   *  the baker ticks steps. Round 123: on the first step after the folds (the dough into the fridge that evening), else on
   *  the shaping page. Time gives strength too (Modernist Bread and King Arthur on no-knead dough). */
  const missedFolds = (key: number): ReactNode => {
    const folds = (schedule.availabilityActions ?? []).filter(a => a.id.startsWith('fold-') && +a.at < +schedule.divideBallTime);
    if (phase !== 'preparation' || guidePreview || !folds.length || folds.some(f => doneFolds.has(f.id)) || !clockSteps().some(st => st.done)) return null;
    const divide = +schedule.divideBallTime, chill = schedule.coldRetard1Start && +schedule.coldRetard1Start < divide && +schedule.coldRetard1Start >= Math.max(...folds.map(f => +f.at)) ? +schedule.coldRetard1Start : null;
    const chilled = chill !== null && clockSteps().some(st => st.at === chill && st.done);
    const on = (at: number) => Date.now() >= at - 15 * 60000 && pageActions(key).some(n => timeOfStep(n) === at && !stepIsDone(n));
    if (!(chill !== null && on(chill)) && !(!chilled && on(divide))) return null;
    const one = folds.length === 1;
    return <p data-missed-folds style={{ margin: '0 0 8px', fontSize: 15, color: D.char }}>{l === 'fr' ? `${one ? 'Rabat oublié' : 'Rabats oubliés'}\u00a0? Continuez\u00a0: la pâte sera un peu plus molle, son long repos lui donne aussi de la tenue.` : `Missed the ${one ? 'fold' : 'folds'}? Carry on: the dough will be a little softer, and its long rest builds strength too.`}</p>;
  };
  const ballsQuestion = (key: number): ReactNode => {
    if (!lateBalls || shapedAfterOut || key === pageKeyOf(lateBalls.step)) return null;
    // "Yes" says they came out as planned; "Bake at …" after "Not yet", that they come out now (round 121).
    const fr = l === 'fr', ready = Math.ceil((Date.now() + lateBalls.minH * 3600000) / 900000) * 900000, yes = (now = false) => { const next = new Set(doneSteps); next.add(lateBalls.step); setDoneSteps(next); saveProgress(next);
      const map = { ...tickedAt, [String(lateBalls.at)]: now ? Date.now() : lateBalls.at, [ballsRestKey(lateBalls.at)]: 0, ...(now ? { [`late:${lateBalls.at}`]: ready } : {}) }; // round 150 (Lina: 7:15pm taken, then "better baked at about 8:00pm"): this time is the answer
      setTickedAt(map); try { localStorage.setItem(progressKey + ':at', JSON.stringify(map)); } catch {} };
    // Not yet: the balls' own shortest time out (utils.ts `ballTimeOut`, soft enough to stretch), from now.
    // Round 118: past the planned bake, the answer offers the bake that fits (it said "from 8:45pm" under an 8:00pm bake).
    const at = formatPlanClock(new Date(ready), _fmtLocale), later = ready > +schedule.bakeStart;
    return <div className="bh-start-status" data-late-balls={ballsNotOut ? 'no' : 'ask'} role="status">{ballsNotOut
      ? <><p style={{ margin: 0 }}>{fr ? `Sortez les pâtons maintenant\u00a0: ils s’étaleront bien à partir de ${at}${later ? `, après votre cuisson de ${formatPlanClock(new Date(+schedule.bakeStart), _fmtLocale)}` : ''}.` : `Take the balls out now: they will stretch well from ${at}${later ? `, after your ${formatPlanClock(new Date(+schedule.bakeStart), _fmtLocale)} bake` : ''}.`}</p>
        {later && onMoveBake && <button type="button" className="bh-start-link" data-balls-bake-later onClick={() => { yes(true); if (onMoveBake(new Date(ready))) setBallsNotOut(false); }}>{fr ? `Cuire à ${at}` : `Bake at ${at}`}</button>}</>
      : <p style={{ margin: 0, display: 'flex', alignItems: 'center', columnGap: 16 }}><span>{fr ? 'Pâtons sortis\u00a0?' : 'Balls out of the fridge?'}</span><button type="button" className="bh-start-link" data-balls-out onClick={() => yes()}>{fr ? 'Oui' : 'Yes'}</button><button type="button" className="bh-start-link" data-balls-not-out onClick={() => setBallsNotOut(true)}>{fr ? 'Pas encore' : 'Not yet'}</button></p>}</div>;
  };
  /** Round 118 (2): a fridge step a ticking baker never ticked, two hours after it (the bar has moved on to the next step):
   *  asked once, above the step on screen, until answered, a later tick or the oven. Never a gate. */
  const missedFridge = (() => {
    if (!leftOut || guidePreview || mixUnrecorded() || Date.now() >= +schedule.bakeStart) return null;
    const steps = clockSteps(), now = Date.now();
    // Round 123 (p1, p5): "Yes, started" or a ticked fold is a baker who ticks too: balls left out all night got no question.
    if (!steps.some(st => st.done || st.started) && !doneFolds.size) return null;
    const spells = [{ spell: 1 as const, from: schedule.coldRetard1Start }, { spell: 2 as const, from: schedule.coldRetard2Start }];
    // Round 148 (Julien, home an hour late, the trays still in the fridge: asked "In the fridge at 10:30pm?" about the night before):
    // a take-out of its own gone by unticked is the thing to ask about (`openHandStep`, `lateBalls`).
    if (steps.some(st => !st.done && st.phase === 'preparation' && !!schedule.coldRetard2End && Math.abs(st.at - +schedule.coldRetard2End) <= 60000 && /^(?:Take|Sortir)/.test(titleOfStep(st.step)) && now - st.at > 15 * 60000)) return null;
    for (const { spell, from } of spells) { const at = from ? +from : 0, step = at ? steps.find(st => st.phase === 'preparation' && Math.abs(st.at - at) <= 60000 && isFridgeIn(titleOfStep(st.step))) : undefined;
      // Round 150 (Oliver: "Chill it now" at 8:05pm, done; next morning "It has risen too far"): told to chill it, and its own
      // take-out come since, the dough is where the page said to put it.
      const told = step ? tickedAt[`nofridge:${step.at}`] : undefined, exit = spell === 1 ? +(schedule.coldRetard1End ?? NaN) : +(schedule.coldRetard2End ?? NaN);
      if (told !== undefined && told < exit && now >= exit) continue;
      if (step && !step.done && !(ballsGoBack && spell === 2) && now - at >= 2 * 3600000 && !steps.some(st => st.done && st.at > step.at)) return { spell, step }; }
    return null;
  })();
  // Round 146 (Maya: answered, then asked again after Home): the "No" is kept with the ticks, until the fridge is ticked.
  const notChilled = !!missedFridge && `nofridge:${missedFridge.step.at}` in tickedAt;
  /** Never divided and shaped either: that comes before the fridge, and its page's button is the thing to do. */
  const unshapedStep = notChilled && missedFridge?.spell === 2 ? clockSteps().find(st => !st.done && Math.abs(st.at - +schedule.divideBallTime) <= 60000 && isShapingTitle(titleOfStep(st.step))) : undefined;
  const fridgeQuestion = (): ReactNode => {
    if (!missedFridge) return null;
    const fr = l === 'fr', { spell, step } = missedFridge, now = Date.now(), balls = spell === 2 && !isBread;
    const chilled = () => { const next = new Set(doneSteps); next.add(step.step); setDoneSteps(next); saveProgress(next);
      const map: Record<string, number> = { ...tickedAt, [String(step.at)]: Date.now() }; delete map[`nofridge:${step.at}`]; keepTicks(map); };
    const yes = () => { const next = new Set(doneSteps); next.add(step.step); setDoneSteps(next); saveProgress(next);
      // Never before the shaping the baker ticked (round 124: "8:10am shape · 7:15am balls in the fridge").
      const before = clockSteps().filter(st => st.done && Math.abs(st.at - +schedule.divideBallTime) <= 60000 && st.at <= step.at).map(st => tickedAt[String(st.at)] ?? 0), map = { ...tickedAt, [String(step.at)]: Math.max(step.at, ...before) }; setTickedAt(map); try { localStorage.setItem(progressKey + ':at', JSON.stringify(map)); } catch {} };
    const out = schedule.coldRetard2End ? +schedule.coldRetard2End : null, share = leftOut!(spell, now);
    const shapeStep = unshapedStep;
    return <div className="bh-start-status" data-missed-fridge={notChilled ? 'no' : 'ask'} role="status">{notChilled && Number.isFinite(share)
      ? <><p style={{ margin: 0 }}>{leftOutLine({ unshaped: !!shapeStep, share, spell, sourdough: isSourdough, bread: isBread, untilChill: spell === 2 && out && out - now >= 2 * 3600000 ? out : null, restH: out ? (+schedule.bakeStart - out) / 3600000 : schedule.finalProofHours }, ms => formatPlanClock(new Date(ms), _fmtLocale), h => formatPlanDuration(h, _fmtLocale), fr)}</p>
        {shapeStep && !pageActions(readStep).includes(shapeStep.step) && <button type="button" className="bh-start-link" data-shape-first onClick={() => navigateGuideStep(shapeStep.step)}>{pageTitleOf(pageKeyOf(shapeStep.step) || shapeStep.step)}</button>}{' '}
        {!shapeStep && !(isSourdough && share > RECORDED_YEAST_BAND.max) && (spell === 1 || !!out && out - now >= 2 * 3600000) && <><button type="button" className="bh-start-link" data-fridge-now onClick={chilled}>{fr ? 'C’est au frigo' : 'It’s in the fridge'}</button>{' '}</>}
        <button type="button" className="bh-start-link" data-fridge-undo onClick={() => { const map = { ...tickedAt }; delete map[`nofridge:${step.at}`]; keepTicks(map); }}>{fr ? 'Annuler' : 'Undo'}</button></>
      : <p style={{ margin: 0, display: 'flex', alignItems: 'center', columnGap: 16 }}>{/* Round 142 (Manon, her loaf just out in the morning: "Dough in the fridge?" No → "press the air out"): the evening before, by its time. */}<span>{fr ? `Au frigo à ${formatPlanClock(new Date(step.at), _fmtLocale)}\u00a0?` : `In the fridge at ${formatPlanClock(new Date(step.at), _fmtLocale)}?`}</span><button type="button" className="bh-start-link" data-fridge-yes onClick={yes}>{fr ? 'Oui' : 'Yes'}</button><button type="button" className="bh-start-link" data-fridge-no onClick={() => keepTicks({ ...tickedAt, [`nofridge:${step.at}`]: now })}>{fr ? 'Non' : 'No'}</button></p>}</div>;
  };
  /** Round 118 (1): said above every Preparation step until the take-out is done; "It was on time" takes the ticks back to
   *  the plan's times (steps ticked long after they were done), and the plan with them. */
  const shapingLine = (() => {
    const out = schedule.coldRetard2End;
    if (!shapingNote || guidePreview || !out || clockSteps().some(st => st.done && Math.abs(st.at - +out) <= 60000)) return null;
    const onTime = () => { const map = { ...tickedAt }; for (const at of shapingNote.planned) if (map[String(at)] !== undefined) map[String(at)] = at;
      setTickedAt(map); try { localStorage.setItem(progressKey + ':at', JSON.stringify(map)); } catch {} };
    return <div className="bh-start-status" data-shaping-note role="status"><p style={{ margin: 0 }}>{shapingNote.text}</p>
      <button type="button" className="bh-start-link" data-shaping-on-time onClick={onTime}>{l === 'fr' ? 'C’était à l’heure' : 'It was on time'}</button></div>;
  })();
  const [doneHost, setDoneHost] = useState<HTMLElement | null>(null), [undoHost, setUndoHost] = useState<HTMLElement | null>(null);
  /** A fold's key among the step numbers (folds are pages with no number of their own). */
  const foldKey = (id: string) => -1 - foldTicks.findIndex(f => f.id === id);
  /** Round 114: the page's completion controls. The first action not done whose time has come has the bar's button; the
   *  last one done has the bar's "Done · Undo"; one still ahead is ticked at the end of its step, when nothing before it
   *  is still to come; so is a page's other action. Nothing waits for any of them. */
  const pageControls = ((): Map<number, NonNullable<DirectInfo['control']>> => {
    const out = new Map<number, NonNullable<DirectInfo['control']>>();
    if (!readPage || guidePreview) return out;
    const fold = foldOfPage(readStep), now = Date.now();
    // A step the baker said they started is under way, whatever its planned minute; one whose rescue is open ("Not yet":
    // start now?) is not offered as done beside it.
    const kinds = (n: number) => stepKinds.current.get(n);
    const begun = (n: number) => !!kinds(n)?.mixing && mixStarted || !!kinds(n)?.firstAction && prefStarted;
    if (lateAnswering && readPage.actions.some(n => kinds(n)?.mixing || kinds(n)?.firstAction)) return out;
    const acts = fold ? [{ n: foldKey(fold.id), at: fold.at, done: doneFolds.has(fold.id), exact: batchTimes }] : readPage.actions.map(n => ({ n, at: begun(n) ? 0 : timeOfStep(n), done: stepIsDone(n), exact: false }));
    // Early only once nothing earlier is still to do: done, or behind the step the plan is on (a fold is not ticked while
    // the mix is due; a step whose time has passed unticked holds nothing).
    const reached = dayOrder.slice(0, dayOrder.indexOf(readStep)).every(k => pageDone(k) || k !== duePage && dueNowAt(pageAt(k)));
    if (addHere(readStep)) { out.set(MIX_ADD_KEY, { place: 'done', host: doneHost, now: !!mixAdd?.now }); return out; }
    // Round 146: into the fridge is over once the dough's own take-out time has come.
    const over = (a: { n: number; at: number }) => a.n > 0 && !!schedule.coldRetard2End && now >= +schedule.coldRetard2End && a.at < +schedule.coldRetard2End && isFridgeIn(titleOfStep(a.n));
    const open = acts.find(a => !a.done && !over(a)), last = acts.filter(a => a.done && !(shapedAfterOut?.now && over(a))).at(-1);
    if (last) out.set(last.n, { place: 'undo', host: undoHost, now: false });
    if (open) {
      // Round 118 (Lucas): shaped, the balls go to the fridge minutes later: that is the bar's button, not Saturday's step.
      const follows = !!last && phase === 'preparation' && open.at - now <= 20 * 60000 && acts.indexOf(open) === acts.indexOf(last) + 1;
      const due = !open.at || follows || dueNowAt(open.at, open.exact);
      // The oven's steps follow the oven, not the clock: they are always ticked in the bar.
      const before = reached;
      // Never for a step far ahead: only one the baker may have reached early.
      const near = !open.at || open.at - now <= EARLY_REACH_MS;
      // Round 118 (Sofia, 1 of 4 baked, one tap on "Step done" ended the evening): with pizzas chosen their own counts end
      // the bake, so its page has "My pizzas" in the bar, never "Step done".
      if (phase === 'cooking' && !isBread && pizzasChosen && onNavigateToPizzaParty && open.at && Math.abs(open.at - +schedule.bakeStart) <= 60000) return out;
      if (due || phase === 'cooking' && before && near) out.set(open.n, { place: 'done', host: doneHost, now: open.at === 0 || follows || open.n === unshapedStep?.step || readStep === directDue && duePageNow || phase === 'cooking' && due });
      else if (before && near) out.set(open.n, { place: 'early' });
    }
    // A page of several actions (shape, then the fridge): each of the others keeps its own quiet line, so a later one can be
    // ticked without the first ("says I shaped when I didn't", D2), and an earlier one undone.
    for (const a of acts) if (!(shapedAfterOut && over(a)) && a !== open && a !== last && (a.done || a.at - now <= EARLY_REACH_MS && (reached || !!open && out.has(open.n)))) out.set(a.n, { place: 'early' });
    return out;
  })();
  const controlFor = (n: number) => pageControls.get(n);
  /** A fold's own control: in the bar like a step's (`atEnd` false), or at the end of its page while it is ahead. */
  const foldControl = (id: string, atEnd: boolean) => {
    const f = foldTicks.find(x => x.id === id), control = f && !guidePreview ? controlFor(foldKey(id)) : undefined;
    if (!f || !control || atEnd !== (control.place === 'early')) return null;
    const done = doneFolds.has(id), words = foldWords(f);
    const box = <StepDone place={control.place} now={control.place !== 'early' && control.now} done={done} words={done ? words.done : words.todo} fr={l === 'fr'} onTap={() => toggleFold(id)} data={{ 'data-fold-tick': id, 'data-fold-done': done ? 'true' : undefined }}/>;
    return control.place === 'early' ? box : control.host ? createPortal(box, control.host) : null;
  };
  /** The starter and salt are in: kept as the mix's own tick time, now at or after that moment (`mixAdd` ends). */
  const addControl = () => {
    const control = pageControls.get(MIX_ADD_KEY), planned = mixAdd ? stepTimesCtx?.times.get(mixAdd.step) : undefined;
    if (control?.place !== 'done' || !control.host || !mixAdd || planned === undefined) return null;
    const words = mixAdd.knead || !autolyseAction ? (l === 'fr' ? 'Pétrissage terminé' : 'Kneading done') : isSourdough ? (l === 'fr' ? 'Levain et sel ajoutés' : 'Starter and salt in') : (l === 'fr' ? 'Levure et sel ajoutés' : 'Yeast and salt in');
    return createPortal(<StepDone place="done" now={mixAdd.now} done={false} words={words} fr={l === 'fr'} data={{ 'data-mix-add': '' }} onTap={() => { const time = Math.max(Date.now(), mixAdd.at), map: Record<string, number> = { ...tickedAt, [String(planned)]: time }; if (!mixAdd.knead && autolyseAction) map[`addin:${planned}`] = time; else delete map[`addin:${planned}`]; setAddOpen(!mixAdd.knead && !!autolyseAction && !!kneadResumes); // round 124 (p8): the kneading that follows, not the flour and water again
     
      setTickedAt(map); try { localStorage.setItem(progressKey + ':at', JSON.stringify(map)); } catch {} }}/>, control.host);
  };
  /** Round 82: the rise's readiness sign, on the page of the action that ends it ("Before shaping: Risen by about half…"). */
  const readyBefore = (s: number): ReactNode => {
    if (!readPage || readPage.fold || !readPage.ready.length || readPage.actions[0] !== s) return undefined;
    return <div data-ready-before><p style={{ margin: '0 0 12px', fontSize: 17, lineHeight: 1.4, color: D.char }}><strong>{readyBeforeLead(titleOfStep(s), l === 'fr')}</strong>{riseReadyText}{(() => { const x = slowRise(titleOfStep(s), timeOfStep(s)); return x ? <span data-slow-rise> {x}</span> : null; })()}</p>{confNote('warm') ?? confNote('cool')}</div>;
  };
  /** Round 82: when step `s` was done as the guide records it (a tap within 15 minutes of the plan: the plan's time). */
  /** Round 122 (p3: shaped at 11:45, "10:15am Into the fridge"): after a late shaping, the fridge's own new time. */
  const movedFridgeIn = (n: number): number | null => { const planned = timeOfStep(n), real = schedule.recorded?.chilledAt;
    return real && schedule.coldRetard2Start && planned === +schedule.coldRetard2Start && !stepIsDone(n) && Math.abs(+real - planned) > RECORDED_ON_PLAN_MS ? +roundToQuarter(real) : null; };
  const recordedClock = (s: number) => { const planned = timeOfStep(s), ticked = tickedAt[String(planned)];
    // Round 128 (Tom: "Finished mixing just now · 7:50am", then "Mixed at 7:45am" and, for 7:32, "Shaped at 7:30am"): a mix
    // finished at a time the baker gave is that time, and no later part is said to be done before it.
    const mixedTo = mixDoneAt && mixDoneStated ? mixDoneAt + schedule.mixingDurationH * 3600000 : undefined;
    if (mixedTo !== undefined && Number.isFinite(mixedTo) && planned < mixedTo) return formatClock(new Date(isMix(titleOfStep(s)) ? mixedTo : Math.max(mixedTo, ticked ?? 0)), l);
    // Round 127 (Linh, Mei: "Shaped at 6:03pm", then "In fridge at 6:00pm"): never before the part recorded just before it.
    const before = Object.entries(tickedAt).some(([at, tick]) => planned - Number(at) > 0 && planned - Number(at) <= 30 * 60000 && tick - Number(at) > RECORDED_ON_PLAN_MS && tick > planned);
    return ticked !== undefined && (before || Math.abs(ticked - planned) > RECORDED_ON_PLAN_MS) ? formatClock(new Date(ticked), l) : formatPlanClock(new Date(planned), l); };
  /** Round 82: what the direct guide passes to card `s`: the page it belongs to, its part, its named control. */
  const directFor = (s: number, shownInList: boolean): DirectInfo | undefined => {
    if (!directOn || !shownInList) return undefined;
    const onAllSteps = (opener: HTMLElement) => { setSheetOpener(opener); setSheetOpen(true); };
    if (!readPage || !readSteps.includes(s)) return { status: directStatus(pageKeyOf(s) || s), onAllSteps };
    const photo = pagePhoto(readStep), look = { photo, strip, bakeName, back: s === readSteps[0] ? <>{shapedLate()}{lateBalls ? ballsQuestion(readStep) /* one question: the later one */ : fridgeQuestion()}{phase === 'preparation' && shapingLine}{missedFolds(readStep)}{mixAsideLine(readStep)}{handAsideLine(readStep)}{backToNow(readStep)}{phase === 'preparation' && (lateOut() /* round 136 (Ben, Sofia): as soon as the late step is ticked, not only at the preheat */)}{phase === 'preparation' && headNote}{phase === 'cooking' && backNote}{phase === 'cooking' && sectionLink}</> : undefined, control: controlFor(s) };
    const status = directStatus(readStep);
    const last = readSteps[readSteps.length - 1];
    const after = readPage.fold && s === last ? foldControl(readPage.fold.id, true) : undefined;
    // A fold page: the rise's card, named by its fold.
    if (readPage.fold) return { status, onAllSteps, after, ...look, control: undefined, head: { title: pageTitleOf(readStep), time: new Date(pageAt(readStep)), exact: batchTimes } };
    const adding = addHere(readStep) && mixAdd ? { title: mixAdd.title, time: new Date(mixAdd.at) } : undefined;
    if (!compoundPage) return { status, onAllSteps, after: adding ? addControl() : after, ...look, before: readyBefore(s), ...(adding ? { head: adding } : {}) };
    const acts = readPage.actions;
    const span = acts.length ? (Math.max(...acts.map(n => Number(stepRefs.current[n]?.dataset.guideEnd) || timeOfStep(n))) - timeOfStep(acts[0])) / 3600000 : 0;
    const isAction = acts.includes(s);
    return { status, onAllSteps, after: adding && s === mixAdd?.step ? addControl() : after, ...look, before: readyBefore(s), footer: pageFooter, chips: s === last,
      head: s === readSteps[0] ? adding ?? { title: pageTitleOf(readStep), time: acts.length ? new Date(rowTime(acts[0]) ?? timeOfStep(acts[0])) : undefined, exact: rowTime(acts[0]) !== null || undefined, duration: span > 0 ? span : null } : false,
      part: isAction ? 'action' : 'wait', ...(rowTime(s) !== null ? { partTime: new Date(rowTime(s)!), partExact: movedFridgeIn(s) === null } : {}), saidHeading: s !== readSteps[0] ? t('sectionTitles.whatToDo') : undefined,
      // Named controls only where the page holds several actions (a mix with the rise's set-up keeps "Step done"). The time
      // is the recorded one: a tap within 15 minutes is the plan's time (owner's rule), a tap further off its own clock.
      doneLabel: isAction && acts.length > 1 ? actionDoneLabel(panGuide ? titleOfStep(s).replace('Shaped dough into', 'Dough into').replace('les pâtons au', 'la pâte au') : titleOfStep(s), l === 'fr', recordedClock(s)) : undefined };
  };
  /** The sheet's rows: one per page, the whole day in order (the oven's last, round 81), a page's actions and times on
   *  its row when it has several, the waits after it. */
  /** Round 118 (1): a shaping or fridge step's row time: the recorded one when it is off the plan (the step's own label). */
  const rowTime = (n: number) => { const planned = timeOfStep(n); if (takenOutLate && planned === +(schedule.coldRetard2End ?? schedule.divideBallTime)) return takenOutLate;
    const moved = movedFridgeIn(n) ?? (planned ? chilledOff.get(planned) : undefined); if (moved) return moved;
    const at = schedule.recorded && [+schedule.divideBallTime, +(schedule.coldRetard2Start ?? 0)].includes(planned) ? tickedAt[String(planned)] : undefined;
    return at !== undefined && Math.abs(at - planned) > RECORDED_ON_PLAN_MS ? at : null; };
  const sheetRows = (): SheetRow[] => {
    // The waits in words ("Fridge · 18 h 30") and a busy time named once ("Asleep 11pm–7am · nothing to do until 5:15pm").
    const gaps = new Map<number, { text: string; busy: boolean }[]>();
    if (prepLine) prepLine.model.rows.forEach((row, i) => { const n = prepLine.stepOf(row.key); const g = prepLine.model.gaps[i];
      if (n && g) gaps.set(n, g.parts.flatMap(p => [...(p.spellLabel ? [{ text: p.spellLabel, busy: false }] : []), ...(p.busyLabel ? [{ text: p.busyNote ? `${p.busyLabel} · ${p.busyNote}` : p.busyLabel, busy: true }] : [])])); });
    const rows: SheetRow[] = dayOrder.map(k => { const acts = pageActions(k);
      const real = acts.length ? rowTime(acts[0]) : null;
      return { n: k, at: real ?? pageAt(k), title: pageTitleOf(k), done: pageDone(k), waits: [], oven: pageByKey.get(k)?.phase === 'cooking', exact: real !== null || !!foldOfPage(k) && batchTimes,
        folds: acts.length > 1 ? acts.map(n => `${rowTime(n) !== null ? formatClock(new Date(rowTime(n)!), _fmtLocale) : onClock(timeOfStep(n))} ${barStepTitle(titleOfStep(n))}`).join(' · ') : null }; });
    // A step's spell follows its page's row; a wait's (no row of its own) follows the last row before it in time.
    for (const [n, w] of gaps) {
      const own = pageActions(pageKeyOf(n)).includes(n) ? rows.findIndex(r => r.n === pageKeyOf(n)) : -1;
      let at = -1; rows.forEach((r, i) => { if (r.at && r.at <= timeOfStep(n)) at = i; });
      const row = rows[own >= 0 ? own : at >= 0 ? at : 0];
      if (row) row.waits.push(...w);
    }
    return rows;
  };
  const sheetSubtitle = guidePreview && previewStartAt !== null && Number.isFinite(previewStartAt)
    ? <span data-sheet-state="preview">{l === 'fr' ? `Aperçu · début ${startDayClock(new Date(Math.round(previewStartAt / 900000) * 900000), l)}` : `Preview · starts ${startDayClock(new Date(Math.round(previewStartAt / 900000) * 900000), l)}`}</span>
    : <span data-prep-range>{prepRangeText}</span>;
  /** Round 81: every Baking & serving step done (the rating is then the bake's last thing to do, round 61 item 4). */
  const cookingAllDone = (() => { const cooking = clockSteps().filter(st => st.phase === 'cooking'); return cooking.length > 0 && cooking.every(st => st.done || stepIsDone(st.step)); })();
  /** Round 81: the bake order (round 60's "Start baking the pizzas" on the Bake step) is the last oven page's way on. */
  const bakeOrderOnBar = phase === 'cooking' && !isBread && !!pizzasChosen && !!onNavigateToPizzaParty && !(cookingAllDone && onRate);
  /** Round 101 (7): a pizza bake is also over once its bake time has passed, ticks or not (never block on ticks). With
   *  pizzas chosen the last page still leads to "My pizzas", whose bar carries the rating. */
  const pizzaBakePassed = !isBread && phase === 'cooking' && (() => { const at = clockSteps().filter(st => st.phase === 'cooking').map(st => st.at); return at.length > 0 && Date.now() >= Math.max(...at); })();
  const directBar = () => {
    const fr = l === 'fr';
    const { prev, next } = directNeighbours(pageOrder, readStep);
    const colon = fr ? '\u00a0: ' : ': ';
    const named = (n: number) => { const at = pageAt(n); return `${pageTitleOf(n)}${at ? `, ${foldOfPage(n) && batchTimes ? formatTime(new Date(at), l) : formatPlanTime(new Date(at), l)}` : ''}`; };
    // Left: the previous step, or on the first step the section the baker came from (‹ Recipe / ‹ Shopping, round 76;
    // Baking & serving: ‹ Preparation).
    // The starter-and-salt moment opened early goes back to the flour and water it follows.
    const back = addOpen && mixAdd && !mixAdd.now && pageActions(readStep).includes(mixAdd.step) ? <button type="button" className="bh-back-action" data-step-prev={String(readStep)} aria-label={`${fr ? 'Étape précédente' : 'Previous step'}${colon}${named(readStep)}`} onClick={() => goDirect(readStep)}>
        <span aria-hidden="true" style={{ whiteSpace: 'nowrap' }}>{fr ? '‹ Précédente' : '‹ Previous step'}</span></button>
      : prev ? <button type="button" className="bh-back-action" data-step-prev={String(prev)} aria-label={`${fr ? 'Étape précédente' : 'Previous step'}${colon}${named(prev)}`} onClick={() => goDirect(prev)}>
        <span aria-hidden="true" style={{ whiteSpace: 'nowrap' }}>{fr ? '‹ Précédente' : '‹ Previous step'}</span></button>
      : backSection ? <button type="button" className="bh-back-action" data-step-source onClick={backSection.onClick}><BackLabel text={backSection.label}/></button>
      : onBackToRecipe ? <button type="button" className="bh-back-action" data-step-source onClick={onBackToRecipe}><BackLabel text={fr ? 'Retour à la recette' : 'Back to Recipe'}/></button> : <span />;
    // Right: "Step done" for the step due on this page (its card puts it here), else the next step with its time, the oven's
    // first one after Preparation's last. Brown when that step is due, or before the plan has begun. A due step of
    // another bake takes the place while this bake has nothing to do (rule B: only with two bakes).
    const undo = <div ref={setUndoHost} className="bh-undo-host"/>;
    // Round 120 (C2): the flour and water resting, the starter (or yeast) and salt come next, as the bar and Home say, not the fold.
    if (mixAdd && !mixAdding && !guidePreview && pageActions(readStep).includes(mixAdd.step)) return <>{undo}{back}<div ref={setDoneHost} className="bh-done-host"/>
      <StepCta step data={{ 'data-step-mix-add': '' }} name={mixAdd.title} line={onDay(mixAdd.at, Date.now())} brown={false} label={`${fr ? 'Étape suivante' : 'Next step'}${colon}${mixAdd.title}, ${formatPlanTime(new Date(mixAdd.at), l)}`} onClick={() => { goDirect(readStep); setAddOpen(true); }}/></>;
    let nextPage = next || (phase === 'preparation' ? dayOrder[dayOrder.indexOf(readStep) + 1] ?? 0 : 0);
    // Round 121 (p1: the mix answered hours late, the button said "Fold 1 · Now" under a bar saying "Fold 2" or "Shape"): when
    // the page due now is further on, and what lies between are folds already past, the button goes there.
    const between = directDue && nextPage ? dayOrder.slice(dayOrder.indexOf(readStep) + 1, dayOrder.indexOf(directDue)) : [];
    if (!guidePreview && nextPage && directDue && directDue !== nextPage && between.length && pageDone(readStep) && between.every(k => !pageDone(k) && pageAt(k) < Date.now()) /* round 125: whatever lies between, once past ("Fold 1 · Now" the next day) */) nextPage = directDue;
    if (nextPage) { const at = pageAt(nextPage), exact = !!foldOfPage(nextPage) && batchTimes, asked = pageActions(readStep).some(n => !stepIsDone(n) && !!timeOfStep(n) && dueNowAt(timeOfStep(n))),
      // A step still asking about itself leads: the one after it is never the brown one.
      dueNext = !guidePreview && !asked && !!at && dueNowAt(at, exact) && !pageDone(nextPage);
      const elsewhere = otherBakeDue && !duePageNow && !dueNext && (!directDue || dayOrder.indexOf(readStep) <= dayOrder.indexOf(directDue)) ? otherBakeDue : null;
      return <>{undo}{back}<div ref={setDoneHost} className="bh-done-host"/>{elsewhere
        ? <StepCta data={{ 'data-other-bake': '' }} name={elsewhere.name} line={elsewhere.line} brown label={`${elsewhere.name} · ${elsewhere.line}`} onClick={elsewhere.onOpen}/>
        : <StepCta step data={next ? { 'data-step-next': String(nextPage) } : { 'data-direct-oven': '' }} name={barStepTitle(pageActions(nextPage).length > 1 ? titleOfStep(pageActions(nextPage)[0]) : pageTitleOf(nextPage))} line={dueNext ? (fr ? 'Maintenant' : 'Now') : at ? onDay(at, Date.now(), exact) : undefined} brown={guidePreview || dueNext}
          label={`${fr ? 'Étape suivante' : 'Next step'}${colon}${named(nextPage)}`} onClick={() => next ? goDirect(nextPage) : goToSectionStep(nextPage)}/>}</>; }
    // Baking & serving's last page: what the section's end does (round 60/61): the rating once every step is done, else
    // the pizzas' bake order ("Which pizza goes in next?") for a party with pizzas chosen, else nothing.
    if ((cookingAllDone || pizzaBakePassed && !bakeOrderOnBar) && onRate) { const rate = oneLineCta(fr ? 'Noter cette fournée' : 'Rate this bake');
      return <>{undo}{back}<div ref={setDoneHost} className="bh-done-host"/><button type="button" data-guide-next data-guide-rate className={rate.className} aria-label={rate['aria-label']} onClick={onRate} style={{ ...NEXT_CTA, minHeight: 48 }}>{rate.children}</button></>; }
    // Round 95: the forward button names its destination, the cards page "My pizzas" (it read "Bake order").
    if (bakeOrderOnBar) { const order = oneLineCta(fr ? 'Mes pizzas' : 'My pizzas');
      return <>{undo}{back}<div ref={setDoneHost} className="bh-done-host"/><button type="button" data-cook-pizzas className={order.className} aria-label={order['aria-label']} onClick={onNavigateToPizzaParty} style={{ ...NEXT_CTA, minHeight: 48 }}>{order.children}</button></>; }
    return <>{undo}{back}<div ref={setDoneHost} className="bh-done-host"/><span /></>;
  };
  const allStepsSheet = directOn && active && sheetOpen ? <AllStepsSheet fr={l === 'fr'} locale={l} rows={sheetRows()} reading={readStep} due={duePage} dueNow={duePageNow}
    subtitle={sheetSubtitle} summary={sheetSummary} toppings={toppingsRow && { ...toppingsRow, onPick: () => { setSheetOpen(false); toppingsRow.onPick(); } }} openedBy={sheetOpener} onClose={() => setSheetOpen(false)}
    // Round 81: a row of the other section (the oven's, from Preparation) opens that section on that step.
    onPick={n => { setSheetOpen(false); if (inList(n)) goDirect(n); else goToSectionStep(n); }} /> : null;

  /** Round 82: the rise's folds are pages of their own (the direct guide); the fold page on screen; the rise's readiness
   *  sign moved to the page of the action that ends it. */
  const riseFoldPages = directOn && guidePages.some(p => !!p.fold);
  const readFold = readPage?.fold ?? null;
  const riseReadyMoved = riseFoldPages && guidePages.some(p => p.ready.length > 0);
  /** Round 82: the final proof starts with a fridge exit (it is named by the take-out, an action); else it is a pure wait. */
  /** Round 134: an enriched loaf shaped before the fridge comes out of it: its own step (the brioche shaped before bed had its
   *  morning take-out inside the evening's page). */
  const tinTakesOut = ['brioche', 'pain_mie', 'pain_viennois'].includes(styleKey) && hasCold && isTwoPhase;
  const proofTakesOut = tinTakesOut || (styleKey === 'focaccia' && hasCold && isTwoPhase) || shapedOutAtPreheat || (isBread && isTwoPhase && !breadProtocol) || (!isBread && isTwoPhase); // round 148 (Paolo: trays in the fridge all day and, at 6pm, "Let the shaped dough rise"): a tray pizza's take-out is a step too
  /** Round 82 (coordinator, 20 Dec): the rise's set-up (the container, the level mark) is done right after mixing: in the
   *  direct guide it is on the page of the action that starts the rise (the mix), not on its first fold. */
  const riseSetupItems: StepItem[] = breadProtocol
    ? [{bold:l === 'fr' ? 'Gardez la pâte couverte pendant le pointage prévu. Observez son gonflement : la chaleur accélère la pousse.' : 'Keep the dough covered during the planned bulk (first rise). Watch its expansion; a warmer kitchen speeds the rise.',note:''},
      // Round 127 (Omar, Lena): the fold is said where the rise begins; it was on the tray's page, an hour too late.
      ...(['ciabatta','focaccia'].includes(styleKey) ? [(() => { // Round 129 (Somchai, 32 °C: folds asked 30 and 60 min into a 30-minute rise): the folds the rise has room for.
        const first = schedule.bulkFermHours < 0.9 ? 15 : 30, again = schedule.bulkFermHours >= 1.4;
        return { bold: l === 'fr' ? `Si la pâte s’étale, faites un rabat environ ${first} min après le pétrissage : mains humides, étirez chaque côté et repliez-le sur le centre. ${again ? 'Encore un 30 min plus tard si besoin, puis laissez' : 'Laissez ensuite'} les bulles.` : `If the dough spreads, fold it about ${first} min after mixing: with wet hands, stretch each side up and over the middle. ${again ? 'Once more 30 min later if needed, then leave' : 'Then leave'} the bubbles.`, note: '' }; })()] : [])]
    : isRye ? (l === 'fr' ? [
      { bold: 'Laissez la pâte couverte dans son récipient, sans y toucher', note: 'pas de rabats : le seigle a peu de gluten à renforcer' },
      { bold: 'Lissez la surface d’une main mouillée', note: 'de fines fissures y apparaîtront quand la pâte aura levé' },
    ] : [
      { bold: 'Leave the dough covered in its bowl and do not handle it', note: 'no folds: rye has little gluten to strengthen' },
      { bold: 'Smooth the surface with a wet hand', note: 'fine cracks will show on it once the dough has risen' },
    ])
    // Levain doughs follow the recipe card's own rise target; the generic percentage does not apply.
    // One readiness cue per step: a short rise that goes straight to the fridge is ready when smooth (its
    // "Ready when"), so no "grown by half to three quarters" under it (20 Nov 2026 round 6, Wei Ling).
    : (t.raw('bulk.stepsBase') as { bold: string; note: string }[]).map((step, index) => index === 1 && shortColdBulk ? { ...step, note: '' } : isSourdough && /50[-–]75/.test(step.note) ? { ...step, note: l === 'fr' ? 'pour suivre la pousse' : 'to follow the rise' } : step);
  const riseSetupOnMix = directOn && !briefBulk && !!schedule.bulkFermStart;
  const riseSetupBlock = riseSetupOnMix ? <div data-rise-setup><Section icon="" title={`${formatClock(waitFrom(schedule.bulkFermStart), _fmtLocale)} · ${simpleMode ? (l==='fr'?'Pointage':'Let the dough rise') : t('stepTitles.bulkFerm')}`}><Steps items={riseSetupItems} /></Section></div> : null;
  /** Round 82: a page holds the shaping and the fridge (the shaping's own "cover and refrigerate" is then the fridge's
   *  part), or the shaping and the proof after it (its "cover and leave at room temperature" is the proof's part). */
  const fridgeOnShapePage = compoundPage && !!readPage && readPage.actions.slice(1).some(n => isFridgeIn(titleOfStep(n)));
  const proofOnShapePage = compoundPage && !!readPage && readPage.waits.some(n => n > readPage.actions[0]);
  const shapeCover = (cold: boolean): StepItem[] => cold ? (fridgeOnShapePage ? [] : [t.raw('divide.coverCold') as StepItem]) : (proofOnShapePage ? [] : [t.raw('divide.coverRT') as StepItem]);
  /** Round 82: the proof before the oven (no take-out) is a wait: its readiness sign (the poke test, the protocol's own
   *  "ready" sentence) moves to the page of the action that ends it, the bake; its set-up stays on the shaping's page. */
  const proofSplit = directOn && !proofTakesOut && !isRye && !bakesFromFridge && !shapedOutAtPreheat;
  // Round 141 (Ruth: four hours of last rise with no word but the take-out): cover it, and what it is waiting for. The bake's page
  // keeps the check itself and what to do when it is not there yet.
  const riseCover: StepItem[] = !breadProtocol ? [] : profileSteps(breadProtocol.proof[l].map(p => p.split(/ (?:Not there yet\?|Pas encore ?\?)/)[0]));
  // Round 148 (Helen): the rise a shaped dough takes on the counter before its fridge was in the plan and said nowhere.
  const shapedAt = schedule.divideBallTime ? +schedule.divideBallTime + divideMin * 60000 : NaN, chilledAt = schedule.coldRetard2Start ? +schedule.coldRetard2Start : NaN;
  const counterWait: StepItem[] = isTwoPhase && chilledAt - shapedAt >= 14 * 60000 ? [{ bold: l === 'fr' ? `Couvrez et laissez hors du frigo jusqu’à ${formatClock(new Date(chilledAt), _fmtLocale)}.` : `Cover and leave it out of the fridge until ${formatClock(new Date(chilledAt), _fmtLocale)}.`, note: '' }] : [];
  const proofReadyItems: StepItem[] = !proofSplit || straightBake ? [] : breadProtocol ? profileSteps(breadProtocol.proof[l].map(atTheOven)) : [finalRisePoke, ...readyEarly];
  /** Round 114: what ready balls look like, small beside the sign they are judged by (several balls in the photo). */
  const ballsReadyPhoto = !isBread && !panGuide && stepPhoto('fridgeBalls', photoFacts) ? <img data-balls-ready className="bh-ready-photo" src="/step-photos/balls-ready-v1.webp" loading="lazy" decoding="async" width={132} height={132}
    alt={l === 'fr' ? 'Pâtons prêts : larges, lisses et bombés, presque collés.' : 'Balls ready to use: wide, smooth and domed, almost touching.'}/> : null;
  const proofReady = proofReadyItems.length > 0 ? <div data-ready-before data-proof-ready><p style={{ margin: '0 0 6px', fontSize: 15, fontWeight: 700, color: D.char }}>{hasPoachStep ? (l === 'fr' ? 'Avant de pocher\u00a0:' : 'Before poaching:') : l === 'fr' ? 'Avant d’enfourner\u00a0:' : 'Before baking:'}</p><Steps plain items={proofReadyItems} />{ballsReadyPhoto}</div> : null;
  let stepNum = 0;
  // Round 125 (Mei): the oven due at the same minute as the rest of the balls was named nowhere on that page.
  const ovenNow = !!ballsRest && !!schedule.preheatStart && Math.abs(+schedule.preheatStart - ballsRest.at) < 8 * 60000 && !(String(+schedule.preheatStart) in tickedAt);
  // Rounds 125 and 128 (Mei, Dan): the oven on late. Before its tick, on the preheat's page, what turning it on now gives; after
  // a late tick, on the bake's. Its own time is offered in one tap once the mix is recorded; nothing moves by itself.
  const lateOven = (atBake: boolean, onPreheat = false): ReactNode => {
    const ovenStep = lastStep, from = schedule?.preheatStart ? +schedule.preheatStart : NaN, bake = +(schedule?.bakeStart ?? NaN), ticked = tickedAt[String(from)], full = ovenHeatMin ? Math.min(bake - from, ovenHeatMin * 60000) : bake - from, now = Math.floor(Date.now() / 60000) * 60000; // round 129 (Mei): the oven's own heating, never the longer wait of a moved bake
    if (!(full >= 20 * 60000) || guidePreview || (atBake ? !Number.isFinite(ticked) || !onPreheat && stepIsDone(lastStep) : ticked !== undefined || now >= bake + 3600000)) return null;
    const on = atBake ? ticked : now;
    // Round 148 (Helen): an oven ticked 35 min late lost its warning at the tick, and the loaf was sent into a cold oven.
    if (on - from < 10 * 60000 || on + full <= bake + 300000 /* round 155 (Jonas): "Bake at 11:45am" accepted, then "hot enough at 12:00pm" for one minute */ || atBake && now > on + full) return null;
    const five = (t: number) => formatClock(new Date(Math.ceil(t / 300000) * 300000), _fmtLocale), exit = +(schedule?.coldRetard2End ?? NaN),
      // Round 142 (Manon: "Bake at 8:30am", then 8:45, then 9:15 for one loaf): a loaf still to come out waits its own time too.
      rest = !atBake && isBread && exit <= now && !(String(exit) in tickedAt) ? tickedAt[`outfor:${exit}`] ?? bake - exit : 0, ready = Math.ceil((on + full - 300000 /* round 156 (Marco): 7:31 is 7:30, as above */) / 900000) * 900000, next = ready > on + rest - 450000 ? ready : Math.round((on + rest) / 900000) * 900000, fr = l === 'fr';
    // Round 150 (Camille: "hot enough at about 11:35", a button for 11:45, then "better baked at about 12:15"): one time, the button's.
    const offer = !!onMoveBake && next > bake && (!canMoveBake || canMoveBake(new Date(next))), hot = offer && !rest ? next : on + full;
    return <div data-late-oven role="status" style={{ margin: '0 0 12px', fontSize: 15, color: D.char }}><p style={{ margin: 0 }}>{atBake
      ? fr ? `Four allumé seulement vers ${five(on - 299999)} ? Il sera assez chaud vers ${five(hot)} : enfournez à ce moment-là.` : `Oven only on since about ${five(on - 299999)}? It is hot enough at about ${five(hot)}: bake then.`
      : fr ? `Vous l’allumez seulement maintenant ? Il sera assez chaud pour cuire vers ${five(hot)}.` : `Only turning it on now? It is hot enough to bake at about ${five(hot)}.`}</p>
      {offer && <button type="button" data-late-oven-move className="bh-act" onClick={() => { keepTicks({ ...tickedAt, ...(rest ? { [`outfor:${exit}`]: rest } : {}), ...(Number.isFinite(exit) ? { [`late:${exit}`]: next } : {}) }); if (!atBake) ovenJustOn.current = { step: ovenStep, at: now, bake }; onMoveBake!(new Date(next)); }}>{fr ? `Cuire à ${formatClock(new Date(next), _fmtLocale)}` : `Bake at ${formatClock(new Date(next), _fmtLocale)}`}</button>}
      {/* Round 152 (Oliver): a late tick may be only a late tick, as for the dough out of the fridge. */}
      {atBake && <button type="button" data-late-oven-on-time className="bh-act" style={offer ? { marginLeft: 20 } : undefined} onClick={() => keepTicks({ ...tickedAt, [String(from)]: from })}>{fr ? 'C’était à l’heure' : 'It was on time'}</button>}</div>;
  };
  // Round 128 (Hanna, four bakes: out at 8:30am for 7:15am, "2 h 15" and the 9:30am bake kept, nothing said): a dough out of
  // the fridge late gets its warm-up in full when the bake can wait, in one tap; nothing moves by itself.
  const lateOut = (): ReactNode => {
    // Round 140 (Sofia: a loaf shaped 1 h 35 late, and the page still read "1:30–6:30pm Let the shaped dough rise"): dough shaped
    // late needs its last rise too. Shaped before a night in the fridge, the fridge absorbs it: only the take-out counts.
    const out = +(schedule?.coldRetard2End ?? schedule?.coldRetardEnd ?? NaN), shape = +(schedule?.divideBallTime ?? NaN);
    const byShape = isBread && !schedule?.coldRetard2Start && shape !== out && (!Number.isFinite(out) || shape > out) && Number.isFinite(tickedAt[String(shape)]);
    const exit = byShape ? shape : out, bake = +(schedule?.bakeStart ?? NaN), ticked = tickedAt[String(exit)], now = Date.now(), fr = l === 'fr';
    if (guidePreview || shapedAfterOut || !Number.isFinite(ticked) || !Number.isFinite(bake) || ticked - exit < 30 * 60000 || now >= bake + 1800000 || clockSteps().filter(st => st.phase === 'cooking').sort((a, b) => a.at - b.at || a.step - b.step).at(-1)?.done) return null;
    // The latest bake up to the full delay that the plan can take: a plan with more time out than the dough needs loses none.
    // Round 136 (Ben: 12:15pm accepted, then 1:45pm, 2:30pm, 3:00pm; Pierre 10h30, then 11h00): the time out is the dough's own
    // full rise after the fridge at most, never the longer one a moved bake now shows, so an accepted time is the last one asked.
    const fullH = styleMaxFinalProofHours(styleKey, kitchenTemp, true, isSourdough) + 1;
    if (`late:${exit}` in tickedAt) return null; // answered: kept with the ticks, so a reload never asks again
    let next = Math.round((ticked + Math.min(bake - exit, tickedAt[`outfor:${exit}`] ?? Infinity, fullH * 3600000)) / 900000) * 900000;
    // Round 155 (Jonas, out and on half an hour late: "Bake at 11:45am" accepted, then "hot enough at 12:00pm"): one time for both, the
    // dough's and the oven's (`lateOven`: 5 minutes over the quarter are the quarter's).
    const heat = +(schedule?.preheatStart ?? NaN), full = Math.min(bake - heat, (ovenHeatMin ?? Infinity) * 60000), onAt = tickedAt[String(heat)] ?? (now > heat ? now : NaN);
    if (full >= 20 * 60000 && onAt - heat >= 10 * 60000) next = Math.max(next, Math.ceil((onAt + full - 300000) / 900000) * 900000);
    if (canMoveBake) while (next - bake >= 1800000 && !canMoveBake(new Date(next))) next -= 900000;
    if (next - bake < 1800000) return null;
    const at = formatClock(new Date(next), _fmtLocale);
    // Round 150 (Oliver: shaped at 6:15, ticked at 7:40, "It came out of the fridge later than planned", the bake moved by
    // 1 h 30): a late tick may be only a late tick; it is asked, with both answers beside it.
    const real = formatClock(new Date(ticked), _fmtLocale);
    return <div data-late-out role="status" style={{ margin: '0 0 12px', fontSize: 15, color: D.char }}><p style={{ margin: 0 }}>{fr ? `${byShape ? 'Façonnée' : 'Sortie du réfrigérateur'} seulement à ${real}\u00a0? La pâte sera meilleure cuite vers ${at}.` : `${byShape ? 'Shaped' : 'Out of the fridge'} only at ${real}? It will be better baked at about ${at}.`}</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', columnGap: 20 }}>{onMoveBake && <button type="button" data-late-out-move className="bh-act" onClick={() => { keepTicks({ ...tickedAt, [`late:${exit}`]: next }); onMoveBake(new Date(next)); }}>{fr ? `Cuire à ${at}` : `Bake at ${at}`}</button>}
        <button type="button" data-late-out-on-time className="bh-act" onClick={() => keepTicks({ ...tickedAt, [String(exit)]: exit })}>{fr ? 'C’était à l’heure' : 'It was on time'}</button></div></div>;
  };
  let lastStep = 0;
  let cookingStepNumber = 0;
  const cookingStepTotal = breadProtocol?.method === 'unleavened' ? 2 : isBread ? 3 + (hasPoachStep ? 1 : 0) : 2;
  /** Round 145: shaped dough back in the fridge for a later bake comes out as a step: its page, its tick, its row, Home. Before
   *  the rise it ends, unless that rise began with a take-out of its own, done since. */
  const chillOut = () => schedule.chill && schedule.chill.to < +schedule.bakeStart && <StepCard number={n()} {...sc()} icon={<IconProof />} title={chillOutTitle(l === 'fr')} passive action time={new Date(schedule.chill.to)} accent="#7A8C6E">
        <div data-chill-out><Section icon="" title={t('sectionTitles.whatToDo')}><Steps items={[l === 'fr' ? { bold: 'Sortez la pâte du réfrigérateur et gardez-la couverte.', note: 'elle finit de lever à température ambiante' } : { bold: 'Take the dough out of the fridge and keep it covered.', note: 'it finishes rising at room temperature' }]} /></Section></div>
      </StepCard>;
  const proofFrom = schedule.chill && !proofTakesOut ? schedule.chill.to : null;
  const n = () => { stepNum++; lastStep = stepNum; return stepNum; };
  // Round 53: a feed's own record (its time, or the planned time a tick records).
  const feedRecordOf = (event?: StarterEvent) => event ? starterFeedRecords?.find(r => r.actualAt === +event.time || r.plannedAt === +event.time) : undefined;
  const sc = (mixing = false, stepPhase: 'preparation' | 'cooking' = 'preparation', preferment=false,starterFeed?:StarterEvent) => {
    const firstAction=!!onPreparationComplete&&preferment;
    const s = lastStep;
    stepKinds.current.set(s,{mixing,firstAction,feed:starterFeed?+starterFeed.time:undefined,
      // Round 77 (B): the steps the plan depends on, asked about first when missed (`missedKeyStep`).
      asks:firstAction?(prefermentType==='biga'?'biga':'poolish'):starterFeed?.kind==='pre_mix'?'feed':undefined});
    const actionDone=stepIsDone(s);
    if (!firstPendingPreparation && stepPhase === 'preparation' && !actionDone) firstPendingPreparation = s;
    if (!firstPendingCooking && stepPhase === 'cooking' && !actionDone) firstPendingCooking = s;
    // Round 81: each step is a page of its own section only (the oven's are Baking & serving's).
    const shownInList = !!phase && phase === stepPhase;
    if (stepPhase === 'cooking') cookingStepNumber++;
    return {
      externalProgress: !!progressTarget,
      displayNumber: phase === 'cooking' && stepPhase === 'cooking' ? cookingStepNumber : s,
      stepPhase,
      hidden: !!phase && !shownInList,
      previousLabel: s === 1 ? (l === 'fr' ? 'Retour à la vue d’ensemble' : 'Back to Overview') : phase && stepRefs.current[s - 1]?.dataset.guidePhase === 'preparation' && stepPhase === 'cooking' ? (l === 'fr' ? 'Retour à la préparation' : 'Back to Preparation') : undefined,
      nextLabel: phase && stepRefs.current[s + 1]?.dataset.guidePhase === 'cooking' && stepPhase === 'preparation' ? (onPrepareFillings?(l === 'fr' ? 'Préparer les garnitures' : isBread ? 'Prepare the fillings' : 'Prepare the toppings'):(l === 'fr' ? 'Cuisson & service' : 'Baking & serving')) : stepRefs.current[s+1]?.dataset.guideTitle ? stepRefs.current[s+1]?.dataset.guideTitle : undefined,
      mark: guideMark?.step === s ? guideMark.kind : undefined,
      // Round 111: the mix whose question is still open (`missedMixStep`), for the phone specs' shared answer.
      mixUnanswered: mixing && !!guideMark?.mixAsked,
      held: guideMark?.step === s && guideMark.held,
      doneAt: (mixing && onMixComplete ? mixDoneAt : firstAction ? prefDoneAt : feedRecordOf(starterFeed)?.actualAt) ?? undefined,
      doneStated: mixing && onMixComplete ? !!mixDoneStated : firstAction ? !!prefDoneStated : !!feedRecordOf(starterFeed)?.stated,
      doneReplacesTime: !mixing && !firstAction && !!feedRecordOf(starterFeed)?.stated,
      finishLeadH: mixing && onMixComplete ? schedule.mixingDurationH ?? undefined : undefined,
      started: (mixing && !!onMixComplete && mixStarted) || (firstAction && !mixing && prefStarted),
      // Round 110 (2.3): at its time, the mix of a poolish or biga dough asks about a preferment never recorded ("Yes" is
      // the plan's time, as a tick; "Not yet" opens the rescue card). The mix's own late question waits for the answer.
      prefAsk: mixing && onMixComplete && onPreparationComplete && onNotYet && (prefermentType === 'poolish' || prefermentType === 'biga') && !preparationMade && !prefStarted && !mixingMade && !lateAnswering && !guidePreview
        && (stepTimesCtx?.times.get(s) ?? Infinity) <= Date.now() + 60000
        ? { question: missedStepQuestion(prefermentType, l === 'fr'), yes: () => onPreparationComplete(true), notYet: () => onNotYet({ kind: 'preferment' }) } : undefined,
      lateMixAfterH: mixing && onMixComplete ? lateMixAfterGuideH : undefined,
      onDoneTimeChange: mixing && onMixComplete ? onMixTimeChange : firstAction ? onPrefTimeChange : undefined,
      anchor: mixing || preferment,
      overview: currentStep === 0, totalSteps: phase === 'cooking' ? cookingStepTotal : phase === 'preparation' ? Math.max(0,totalSteps-cookingStepTotal) : totalSteps,
      // The first step goes back to the overview, so step-by-step always has a way back (16 Nov 2026 review).
      onPrevious: s > 1 ? () => navigateGuideStep(s - 1) : () => { setCurrentStep(0); window.scrollTo({top:0,behavior:'instant'}); },
      onNext: () => { const next = stepRefs.current.findIndex((el, i) => i > s && el !== null); if (next > s) {if(phase==='preparation'&&stepRefs.current[next]?.dataset.guidePhase==='cooking'&&onPrepareFillings)onPrepareFillings();else navigateGuideStep(next);} },
      batchCompletion: false,
      completeLabel: undefined,
      // The overview is a summary: every step closed until the baker starts or opens
      // one, except a first step due within 30 minutes, whose instructions are needed now.
      // That step is the one the bar names when it is a Preparation step (17 Nov 2026 retention round 2).
      // Round 82: every card of the page on screen is open (one kitchen visit can hold several steps).
      open: directOn ? readSteps.includes(s) && shownInList : currentStep === s || (currentStep === 0 && shownInList && overviewOpens(s)),
      direct: directFor(s, shownInList),
      done: actionDone,
      // Round 47 (5): a closed row done or behind the clock folds to one line; only the current step is open.
      lateQuestion: phase === 'preparation' && !lateAnswering ? (starterFeed ? (l === 'fr' ? 'Avez-vous rafraîchi le levain ?' : 'Have you fed the starter?') : mixing && onMixComplete ? (l === 'fr' ? 'Avez-vous pétri la pâte ?' : 'Have you mixed the dough?') : firstAction ? (prefermentType === 'biga' ? (l === 'fr' ? 'Avez-vous préparé la biga ?' : 'Have you made the biga?') : (l === 'fr' ? 'Avez-vous préparé le poolish ?' : 'Have you made the poolish?')) : undefined) : undefined,
      folded: phase === 'preparation' && stepPhase === 'preparation' && currentStep === 0 && (actionDone || (!!guideMark && s !== guideMark.step && (stepTimesCtx?.times.get(s) ?? Infinity) < markAt)),
      // Round 46 (B): a row opens in place; tapping the open row closes it.
      onToggle: () => { if (shownInList && currentStep === 0 && overviewOpens(s)) { pinnedOpen.current = 0; setOpenRow(-1); } else navigateGuideStep(s); },
      // A timed action tapped late asks which it was (round 26, B1.2); the time the baker gives is recorded as stated.
      previewStart: s === previewFirstStep,
      // Round 72 (1): "I'm starting now" asks the page first: a plan that still holds is kept and the start recorded; a plan
      // that must change is shown first; a start too early for this bake keeps the plan unless the baker asks for another.
      onStartNow: s === previewFirstStep && onStartNow ? () => onStartNow({ kind: starterFeed ? 'feed' : firstAction ? 'preferment' : mixing && onMixComplete ? 'mix' : 'other', plannedAt: previewFirstAt, event: starterFeed, done: () => { const at = Date.now(); if (starterFeed && onStarterFedAt) onStarterFedAt(starterFeed, at); else if (!doneSteps.has(s)) { const next = new Set(doneSteps); next.add(s); setDoneSteps(next); saveProgress(next); } } }) : undefined,
      onDoneAt: (() => {
        const record = actionDone ? undefined
          : starterFeed && onStarterFedAt ? (at: number) => onStarterFedAt(starterFeed, at)
          : firstAction && onPrefTimeChange ? onPrefTimeChange
          : mixing && onMixComplete && onMixDoneAt ? (at: number) => { onMixDoneAt(at); setActiveBatch(0); try { localStorage.setItem(progressKey + ':batch', '0'); } catch {} }
          : undefined;
        return record && ((at: number) => {
          if (shownInList && currentStep === 0 && overviewOpens(s)) setOpenRow(s);
          if (pinnedOpen.current === s) pinnedOpen.current = 0;
          record(at);
          if (!doneSteps.has(s)) { const next = new Set(doneSteps); next.add(s); setDoneSteps(next); saveProgress(next); }
        });
      })(),
      // Round 92 (2): "Not yet" beside the late Done choices, for the step the Recipe's "Not yet · Update plan" covers.
      // Round 136 (Claire, ripe starter at 8:31am: "Not yet" opened the bake-time editor and a mix at 6:00pm): a levain mix waits
      // for its jar, not for a new plan; the times follow when it starts. Six hours late, the plan is asked again.
      onNotYet: actionDone || !onNotYet ? undefined
        : mixing && isSourdough && onMixComplete && Date.now() < +bgMixStart + 6 * 3600000 ? waitForStarter
        : starterFeed ? () => onNotYet({ kind: 'feed', event: starterFeed })
        : firstAction ? () => onNotYet({ kind: 'preferment' })
        : mixing && onMixComplete ? () => onNotYet({ kind: 'mix' })
        : undefined,
      // Round 136: the record is the moment the starter and salt go in; a start with flour and water comes the rest before it
      // ("I'm starting now" at 8:31 read "Levain et sel, 8h30").
      onLateStarted: mixing && onMixComplete ? onMixStarted && ((at?: number) => onMixStarted(at === undefined ? undefined : startWithRest(at, autolyseLeadMs))) : undefined,
      waitingStarter: mixing && !actionDone && starterWaits(),
      ...(mixing && !actionDone && starterWaits() ? { mixNowClash: mixNowClash?.() ?? null, onOtherBake } : {}),
      onDone: () => {
        // The step the baker ticks is the step whose panel it is in; ticking it releases the open panel (round 26, B1.1).
        // Round 46 (B): on the Preparation list the ticked step stays open where it is; "Next step" moves on.
        if (shownInList && currentStep === 0 && overviewOpens(s)) setOpenRow(s);
        if (pinnedOpen.current === s) pinnedOpen.current = 0;
        if(starterFeed)(actionDone?onStarterUnfed:onStarterFed)?.(starterFeed);
        if(firstAction)onPreparationComplete?.(!actionDone);
        if(mixing&&onMixComplete)onMixComplete(!actionDone);
        // A tick marks only the step tapped (20 Nov 2026 round 6, owner's decision D2: ticking the shaping also ticked
        // "Start Dough" and the folds, which read as "says I folded when I didn't"). Earlier unticked steps stay plain.
        const next = (mixing&&onMixComplete||starterFeed)&&actionDone?new Set([...doneSteps].filter(step=>step!==s)):toggleStepCompletion(s, doneSteps);
        if (doneSteps.has(s) && mixing) {
          setActiveBatch(0);
          try { localStorage.setItem(progressKey + ':batch', '0'); } catch {}
        }
        if(s===totalSteps&&completionEnabled&&!onNavigateToFillings)onBakedChange?.(next.has(s));
        setDoneSteps(next);
        saveProgress(next);
        { const planned = stepTimesCtx?.times.get(s);
          if (planned !== undefined) { const map = { ...tickedAt }; if (next.has(s)) map[String(planned)] = Date.now(); else delete map[String(planned)];
            if (schedule.coldRetard2End && planned === +schedule.coldRetard2End) { const key = ballsRestKey(planned); if (next.has(s)) map[key] = ballsWait?.staggerMin ?? 0; else delete map[key]; }
            setTickedAt(map); try { localStorage.setItem(progressKey + ':at', JSON.stringify(map)); } catch {} } }
      },
      divRef: (el: HTMLDivElement | null) => { stepRefs.current[s] = el; },
    };
  };

  // Round 46 (B) drew Preparation (and, round 60, Baking & serving) as a list on a rail; since rounds 78 and 81 both are
  // direct guides (one step per page), so no step card sits on a rail.
  const prepLineMap: Map<number, PrepLineInfo> | null = null;
  // Round 60 (a): the oven's rows that close Preparation's list are their own step cards now (they open in place, the
  // same content as in Baking & serving); the rows that led out "· in Baking & serving" are gone.
  const overviewLabel = phase === 'preparation'
    ? (l === 'fr' ? 'Étapes de préparation' : 'Preparation steps')
    : phase === 'cooking'
      ? (l === 'fr' ? 'Étapes de cuisson' : 'Cooking steps')
      : (l === 'fr' ? 'Toutes les étapes' : 'All steps');

  const progressControl = active && progressTarget ? createPortal(
    currentStep===0 ? null :
    <div style={{display:'flex',alignItems:'center',gap:16,flexWrap:'wrap'}}>
      {/* No step numbers (CLAUDE.md): the step's title and time say where the baker is (17 Nov 2026 retention round 2). */}
      <button type="button" className="bh-step-trigger" onClick={()=>{setCurrentStep(0);window.scrollTo({top:0,behavior:'instant'});}}>{l==='fr'?'Vue d’ensemble':'Overview'}</button>
    </div>, progressTarget) : null;
  const showsOverviewBar = active && currentStep===0 && !!phase;

  if (recipe?.protocolIssue) return <section role="alert"><h2>{l === 'fr' ? 'Ajustez ce pain avant de commencer' : 'Adjust this bread before starting'}</h2><p>{recipe.protocolIssue === 'equipment' ? (l === 'fr' ? 'Choisissez un matériel de cuisson compatible dans les réglages.' : 'Choose compatible cooking equipment in setup.') : recipe.protocolIssue === 'timing' ? (l === 'fr' ? 'Laissez assez de temps pour mélanger, reposer et abaisser la pâte avant cuisson.' : 'Allow enough time to mix, rest and roll the dough before cooking.') : (l === 'fr' ? 'Choisissez la méthode de levée prise en charge dans les réglages.' : 'Choose the supported leavening method in setup.')}</p></section>;

  if (recipe?.enrichment?.unsupportedMethod) return <p role="alert">{l === 'fr' ? 'Modifiez le choix de levure dans les réglages et recalculez cette formule enrichie avant de suivre les étapes.' : 'Update the leavening choice in setup and recalculate this enriched formula before following the steps.'}</p>;

  if (breadProtocol?.method === 'unleavened') return <MaestroCtx.Provider value={maestroBase}><PrepLineCtx.Provider value={prepLineMap}><StepTimesCtx.Provider value={stepTimesCtx}><UnitsCtx.Provider value={u}><PlanHasFridgeCtx.Provider value={hasCold}><SimpleModeCtx.Provider value={!!simpleMode}><GuidePreviewCtx.Provider value={guidePreview}>
    <div style={{display:'flex',flexDirection:'column',gap:currentStep===0?4:16}}>
      {progressControl}
      {!progressTarget&&<button type="button" onClick={() => setCurrentStep(0)} style={{minHeight:44,padding:'8px 16px',border:`1px solid ${D.border}`,borderRadius:10,background:D.warm}}>{overviewLabel}</button>}
      <StepCard photo={stepPhoto('mix', photoFacts)} number={n()} {...sc(true)} icon={<IconMix />} title={t('stepTitles.mixDough')} time={displayedMixTime} duration={displayedMixDuration} overviewNote={mixingOverviewNote}>
        {serialMixNote}
        <Section icon="" title={l === 'fr' ? 'À incorporer' : 'Use now'}>
          {batch && Object.entries(batch.portion).filter(([,grams]) => grams > 0).map(([key,grams]) => <p key={key}>{({flour:l === 'fr' ? 'Farine' : 'Flour',water:l === 'fr' ? 'Eau' : 'Water',salt:l === 'fr' ? 'Sel' : 'Salt',oil:l === 'fr' ? 'Huile' : 'Oil',sugar:l === 'fr' ? 'Sucre' : 'Sugar'} as Record<string,string>)[key] ?? key} · {key === 'salt' ? displaySaltWeight(grams,u,l) : displayWeight(grams,u,l)}</p>)}
          <Steps items={[{bold:l === 'fr' ? 'Réunissez la farine, le sel, l’eau et la matière grasse pesés. Pétrissez jusqu’à obtenir une pâte lisse et souple.' : 'Combine the measured flour, salt, water and fat. Knead until smooth and pliable.',note:''}]} />
        </Section>
      </StepCard>
      <StepCard number={n()} {...sc()} icon={<IconProof />} title={l === 'fr' ? 'Laisser reposer, couvert' : 'Rest, covered'} passive wait time={schedule.bulkFermStart} duration={schedule.restRtHours}>
        <Steps items={profileSteps(breadProtocol.proof[l])} />
        <p>{l === 'fr' ? 'Cette pâte sans levure se détend ; elle n’a pas besoin de lever.' : 'This unleavened dough relaxes; it does not need to rise.'}</p>
      </StepCard>
      <StepCard number={n()} {...sc()} icon={<IconDivide />} title={numItems===1?(l==='fr'?'Abaisser la pâte':'Roll out the dough'):(l === 'fr' ? 'Diviser et abaisser' : 'Divide and roll')} time={schedule.rollStart ?? schedule.divideBallTime ?? undefined} duration={(schedule.divisionMinutes ?? 10) / 60}>
        <Steps items={profileSteps(numItems===1 && breadProtocol.singleShape ? [breadProtocol.singleShape[l]] : breadProtocol.shaping[l])} />
      </StepCard>
<StepCard photo={stepPhoto('preheat', photoFacts)} number={n()} {...sc(false, 'cooking')} quick icon={<IconPreheat />} title={l === 'fr' ? 'Chauffer la poêle' : 'Heat the griddle'} time={schedule.preheatStart}>
        {lastTimeLine}
        <Steps items={profileSteps(breadProtocol.preheat[l])} />
      </StepCard>
      <StepCard final number={n()} {...sc(false, 'cooking')} icon={<IconBake />} title={l === 'fr' ? 'Cuire et garnir' : 'Cook and fill'} time={schedule.bakeStart} duration={schedule.activeCookMinutes ? schedule.activeCookMinutes / 60 : undefined}>
        <Steps items={profileSteps(breadProtocol.cookingSteps[l])} />
        <Steps items={profileSteps(breadProtocol.cooling[l])} />
        {fillingsAction}
        {onBackToRecipe && <button type="button" className="bh-back-action" onClick={onBackToRecipe} style={{minHeight:48,paddingLeft:0}}><BackLabel text={l==='fr'?'Retour à la recette':'Back to Recipe'}/></button>}
      </StepCard>
      {active&&currentStep===0&&afterSteps}
      {showsOverviewBar&&directOn&&<BottomActions className="bh-direct-bar">{directBar()}</BottomActions>}
      {allStepsSheet}
      {completionEnabled&&(!phase||phase==='cooking')&&!onNavigateToFillings&&doneSteps.has(totalSteps)&&<JourneyCompletion isFr={l==='fr'} onSave={onSave} onShare={onShare} onRepeat={onRepeat} resultNotes={resultNotes} onResultNotesChange={onResultNotesChange} sessionSaved={sessionSaved}/>}
    </div>
  </GuidePreviewCtx.Provider></SimpleModeCtx.Provider></PlanHasFridgeCtx.Provider></UnitsCtx.Provider></StepTimesCtx.Provider></PrepLineCtx.Provider></MaestroCtx.Provider>;

  return (
    <MaestroCtx.Provider value={maestroBase}>
    <PrepLineCtx.Provider value={prepLineMap}>
    <StepTimesCtx.Provider value={stepTimesCtx}>
    <UnitsCtx.Provider value={u}>
    <PlanHasFridgeCtx.Provider value={hasCold}>
    <SimpleModeCtx.Provider value={!!simpleMode}><GuidePreviewCtx.Provider value={guidePreview}>
    <div style={{ display: 'flex', flexDirection: 'column', gap: currentStep === 0 ? '4px' : '16px' }}>
      {progressControl}

      {/* ── Header ──────────────────────────────────── */}
      <div style={{ marginBottom: '4px', display: currentStep === 0 && !phase ? undefined : 'none' }}>
        <div style={{ fontFamily: 'var(--font-ui)', fontSize: '20px', fontWeight: 700, color: D.char }}>
          {_isFr ? 'Guide de cuisson pas à pas' : 'Step-by-step bake guide'}
        </div>
        <div style={{ fontSize: '12px', color: D.smoke, fontFamily: 'var(--font-ui)', marginTop: '.2rem' }}>
          {(() => {
            const rangeStart = hasPref && prefStartTime && prefStartTime < bgMixStart ? prefStartTime : bgMixStart;
            return <>{formatPlanTime(rangeStart, _fmtLocale)} → {formatPlanTime(schedule.bakeStart, _fmtLocale)} · {formatDuration((schedule.bakeStart.getTime() - rangeStart.getTime()) / 3600000,l)} {_isFr ? 'au total' : 'total'}</>;
          })()}
        </div>
      </div>

      {!progressTarget&&<div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" onClick={() => setCurrentStep(0)} style={{ minHeight: 44, padding: '8px 16px', border: `1px solid ${D.border}`, borderRadius: 10, background: D.warm }}>
          {overviewLabel}
        </button>
        <button type="button" onClick={() => {
          let next = 1;
          while (doneSteps.has(next) && stepRefs.current[next + 1]) next++;
          if (phase) {
            const candidates = stepRefs.current.flatMap((el, index) => el?.dataset.guidePhase === phase ? [index] : []);
            next = candidates.find(index => !doneSteps.has(index)) ?? candidates[0] ?? next;
          }
          setCurrentStep(next);
        }} style={{ minHeight: 44, padding: '8px 16px', border: `1px solid ${D.border}`, borderRadius: 10, background: D.warm }}>
          {_isFr ? 'Reprendre' : 'Current step'}
        </button>
      </div>}
            {/* Executive summary — phase strip from the old protocole */}
      {currentStep === 0 && !phase && <PhaseSummary schedule={schedule} numItems={numItems} />}

      {/* ── STEP: Make Poolish / Biga ───────────────── */}
      {hasPref && prefStartTime && (
        <StepCard photo={stepPhoto(isPoolish ? 'poolish' : 'biga', photoFacts)} number={n()} {...sc(false,'preparation',true)} icon={<IconPreferment />}
          title={isPoolish ? t('stepTitles.makePoolish') : t('stepTitles.makeBiga')}
          time={prefStartTime} accent={D.gold}>

          {recipe?.preferment && (() => {
            const { prefFlour, prefWater, prefYeastGrams } = recipe.preferment!;
            const prefSpoon = measure === 'noScale' && prefYeastGrams > 0 ? noScaleYeastSpoon(prefYeastGrams, recipe.preferment!.prefYeastType ?? 'instant') : '';
            // Round 52 (A): each flour that goes in, named, the strongest first. Round 114: as amounts, like the mix.
            const blend = recipe.flourParts && recipe.flourParts.length > 1
              ? prefermentFlourByPart(recipe).map((g, i) => ({ g, part: recipe.flourParts![i] })).filter(x => x.g > 0).sort((x, y) => y.g - x.g) : null;
            return <Amounts rows={[
              ...(blend ? blend.map((x, i) => ({ key: `flour${i}`, value: withCups(Math.round(x.g),'flour'), name: flourProductName(l === 'fr' ? x.part.nameFr : x.part.name, l) }))
                : [{ key: 'flour', value: withCups(Math.round(prefFlour),'flour'), name: l === 'fr' ? 'Farine' : 'Flour' }]),
              { key: 'water', value: withCups(Math.round(prefWater),'water'), name: l === 'fr' ? 'Eau' : 'Water' },
              ...(prefYeastGrams > 0 ? [{ key: 'yeast', value: formatPrefermentDose(prefYeastGrams,l), name: l === 'fr' ? 'Levure' : 'Yeast', detail: prefSpoon || null }] : []),
            ]}/>;
          })()}

        <Section icon="" title={t('sectionTitles.whatToDo')}>
            <Steps items={[
              // The yeast amount and what to do with it are the instruction itself, not a grey note.
              {bold:(()=>{const pf=recipe?.preferment;if(!pf)return measure === 'noScale' ? (l === 'fr' ? 'Mesurez la farine et l’eau.' : 'Measure the flour and water.') : l === 'fr' ? 'Pesez la farine et l’eau.' : 'Weigh the flour and water.';const dose=formatPrefermentDose(pf.prefYeastGrams,l);const yeast=rootT(`recipe.yeastNames.${pf.prefYeastType ?? 'instant'}`);
                // Round 48 (3): with Cups on, measured: the spoon, else the dilution in spoons.
                if(measure==='noScale'){const sp=noScaleYeastSpoon(pf.prefYeastGrams,pf.prefYeastType ?? 'instant');const dil=sp?null:yeastSpoonDilution(pf.prefYeastGrams,pf.prefYeastType ?? 'instant',u,l);
                  return l==='fr'?`Mesurez la farine, l’eau et ${dose} de ${yeast.toLowerCase()}${sp?` (${sp})`:''}.${dil?` ${dil}`:''}`:`Measure the flour, water and ${dose} ${yeast.toLowerCase()}${sp?` (${sp})`:''}.${dil?` ${dil}`:''}`;}
                // Round 60 (i, audit): the dilution here, in the step that uses it (it pointed back to the Recipe).
                const dil=needsScaleHelp(pf.prefYeastGrams)?prefermentDilution(pf.prefYeastGrams,pf.prefWater,SCALE_HELP_BELOW_G):null;const g1=(g:number)=>formatPrefermentDose(g,l);
                if(dil)return l==='fr'?`Pesez la farine. Mélangez ${DILUTION_BASE_YEAST_G} g de ${yeast.toLowerCase()} dans ${DILUTION_BASE_YEAST_G*99} g d’eau, remuez, prélevez ${g1(dil.solutionGrams)} de ce mélange (${dose} de levure), puis ajoutez ${g1(dil.remainingWaterGrams)} d’eau.`:`Weigh the flour. Stir ${DILUTION_BASE_YEAST_G} g ${yeast.toLowerCase()} into ${DILUTION_BASE_YEAST_G*99} g water, take ${g1(dil.solutionGrams)} of this mix (${dose} yeast), then add ${g1(dil.remainingWaterGrams)} water.`;
                return needsScaleHelp(pf.prefYeastGrams)?(l==='fr'?`Pesez la farine et l’eau. ${dose} de ${yeast.toLowerCase()} : pesez-la sur une balance au 0,1 g.`:`Weigh flour and water. ${dose} ${yeast.toLowerCase()}: weigh it on a 0.1 g scale.`):(l==='fr'?`Pesez la farine, l’eau et ${dose} de ${yeast.toLowerCase()}${pf.prefYeastType==='fresh'?', émiettée dans l’eau':''}.`:`Weigh the flour, water and ${dose} ${yeast.toLowerCase()}${pf.prefYeastType==='fresh'?', crumbled into the water':''}.`);})(),note:''},
              {bold:isPoolish ? (l === 'fr' ? 'Mélangez jusqu’à disparition de la farine sèche.' : 'Stir until no dry flour remains.') : (l === 'fr' ? 'Mélangez pour humidifier toute la farine ; gardez une texture grumeleuse.' : 'Mix to moisten all the flour; keep a rough, lumpy texture.'),note:''},
              {bold:l === 'fr' ? 'Couvrez le récipient et laissez de la place pour la levée.' : 'Cover the container and leave room for expansion.',note:''},
              {bold:recipe?.preferment?.cold ? (l === 'fr' ? `Placez au réfrigérateur jusqu’à ${formatPlanTime(bgMixStart, _fmtLocale)}.` : `Refrigerate until ${formatPlanTime(bgMixStart, _fmtLocale)}.`) : chillPoolishAt ? (l==='fr'?`Laissez mûrir à température ambiante jusqu’à ${formatPlanTime(chillPoolishAt,l)}, puis placez le poolish au réfrigérateur.`:`Let the poolish ripen at room temperature until ${formatPlanTime(chillPoolishAt,l)}, then refrigerate it.`) : !isPoolish ? (l === 'fr' ? `Laissez mûrir dans un endroit frais (16–18 °C) jusqu’à ${formatPlanTime(bgMixStart, _fmtLocale)}.` : `Let it ripen in a cool spot (16–18 °C) until ${formatPlanTime(bgMixStart, _fmtLocale)}.`) : (l === 'fr' ? 'Laissez à température ambiante selon ce planning.' : 'Leave at room temperature according to this plan.'),
                // The cool-spot biga's line already ends at the mix: said once (round 20).
                note:recipe?.preferment?.cold || (!chillPoolishAt && !isPoolish) ? '' : (l === 'fr' ? `Pétrissage prévu : ${formatPlanTime(bgMixStart, _fmtLocale)}.` : `Main mix planned: ${formatPlanTime(bgMixStart, _fmtLocale)}.`)},
            ]} />
          </Section>

          <p style={{fontSize:17,lineHeight:1.4}}><strong>{l==='fr'?'Prêt quand : ':'Ready when: '}</strong>{isPoolish ? (l==='fr'?'La surface est bulleuse et commence à s’aplanir après la levée.':'The surface is bubbly and beginning to flatten after rising.') : (l==='fr'?'La biga a gonflé ; un morceau ouvert montre des alvéoles à l’intérieur.':'The biga has expanded; a broken-open piece shows aeration inside.')}</p>
          {/* Round 84 (D5, owner): the photo stays (its caption repeated "Ready when"), with the preferment guide one link away and
              the approved collapse answer one tap away (GUIDE_FAQ.poolish/biga, never shown before this round). */}
          <StepExtras visuals={<StepVisual kind={isPoolish ? 'poolish' : 'biga'} locale={l} caption={false} />}
            tips={null}
            faqOverride={isPoolish ? [GUIDE_FAQ.poolish[0]] : [GUIDE_FAQ.biga[4]]}
            links={<a data-preferment-guide href={l === 'fr' ? '/fr/biga-and-poolish' : '/biga-and-poolish'} onClick={() => markPageBack()} style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, color: D.terra, textDecoration: 'underline', fontSize: 15 }}>{l === 'fr' ? 'Biga et poolish, le guide ›' : 'Biga and poolish guide ›'}</a>}
            coachStepId={isPoolish ? 'poolish' : 'biga'}
            coachTitle={isPoolish ? t('stepTitles.makePoolish') : t('stepTitles.makeBiga')}
            recipeContext={maestroRecipeContext}
            styleKey={styleKey} kitchenTemp={kitchenTemp} prefermentType={prefermentType} locale={locale ?? 'en'} ovenType={ovenType}
          />
        </StepCard>
      )}
      {isPoolish && chillPoolishAt && <StepCard number={n()} {...sc()} icon={<IconCold />}
        time={chillPoolishAt} title={l==='fr'?'Réfrigérer le poolish':'Chill the poolish'}>
        <p>{l==='fr'?'Couvrez le poolish mûr et placez-le au frigo. Utilisez-le froid au pétrissage.':'Cover the ripe poolish and refrigerate it. Use it cold at mixing.'}</p>
      </StepCard>}


      {isSourdough && (() => {
        const shownStarter = starterEvents?.filter(event => !['last_fed', 'known_peak'].includes(event.kind)&&(!event.isPast||['refresh','intermediate_refresh','pre_mix'].includes(event.kind))) ?? [];
        // Round 84 (D10): the full starter advice once, on the first feed shown; every other starter step (later feeds, the
        // fridge removal) keeps an inline "Starter advice" that opens the same advice in place.
        const firstFeed = shownStarter.findIndex(event => ['refresh', 'intermediate_refresh', 'pre_mix'].includes(event.kind));
        const onlyFeed = singleFridgeFeed(starterEvents, starterLocation);
        return shownStarter.map((event, index) => {
        const feeding = ['refresh', 'intermediate_refresh', 'pre_mix'].includes(event.kind);
        // The feed shared with another live bake: one feed of both builds, at its ratio (round 7 B5; any feed of the jar at
        // the other bake's pre-mix time since round 11).
        const shared = feeding && sharedStarterFeed && +event.time === sharedStarterFeed.at ? sharedStarterFeed : null;
        const eventRatio=shared?.ratio??event.feedingRatio??feedR;
        // One jar (round 66): a jar feed before the shared one has the leading bake's amounts, on both bakes.
        const jarNeed = feeding && !shared && sharedStarterFeed?.jarNeed && +event.time < sharedStarterFeed.at ? sharedStarterFeed.jarNeed
          : feeding && jarSteps && +event.time < jarSteps.before ? jarSteps.need : null;
        const own = jarNeed ? starterBuild(jarNeed.mid, jarNeed.max, eventRatio) : feedGrams?.(+event.time) ?? starterBuild(bgSdMid, feedMaximum, eventRatio);
        // Round 53: a done feed keeps the amounts it was done with (the recipe's levain may move after it).
        const record = feeding ? feedRecordOf(event) : undefined;
        const eventSeed = shared?.seed ?? record?.seed ?? own.seed, eventPart = shared?.flour ?? record?.flour ?? own.flour;
        // Round 107: this bake's take-out while the other bake's plan already has the jar on the counter.
        const outFor = event.kind === 'fridge_out' && !(event as { jar?: boolean }).jar ? jarOut?.find(span => +event.time > span.from && +event.time <= span.until) : undefined;
        const title = feeding ? starterFeedLabelFor(event, starterEvents ?? [], l === 'fr')! : event.kind === 'fridge_in' ? (l === 'fr' ? 'Réfrigérer le levain' : 'Refrigerate your starter') : (l === 'fr' ? 'Sortir le levain du réfrigérateur' : 'Take starter out of the fridge');
        return <StepCard key={`${event.kind}-${index}`} photo={feeding ? stepPhoto('feed', photoFacts) : null} number={n()} {...sc(false,'preparation',false,feeding?event:undefined)} icon={<IconStarter />} title={title} time={starterStepShownTime(event)} accent="#6A7FA8">
          {/* Round 53: a feed done at another time that moved nothing else says once that the mix stays. */}
          {record?.mixKept !== undefined && <p data-mix-stays style={{ margin: '0 0 8px', fontSize: 15, color: D.char }}>{l === 'fr' ? `Pétrissage toujours à ${formatPlanClock(new Date(record.mixKept), _fmtLocale)}` : `Mix stays at ${formatPlanClock(new Date(record.mixKept), _fmtLocale)}`}</p>}
          {/* Round 124 (p2: "I've just fed it again", then a feed 3 h later, no reason): why this one, after a feed the same half day. */}
          {event.kind === 'pre_mix' && !record && starterEvents?.some(e => e.kind === 'last_fed' && +event.time - +e.time > 0 && +event.time - +e.time < 12 * 3600000) && <p data-feed-again style={{ margin: '0 0 8px', fontSize: 15, color: D.char }}>{l === 'fr' ? `Déjà rafraîchi aujourd’hui\u00a0? Celui-ci est calé pour culminer au pétrissage, ${formatPlanTime(displayedMixTime, _fmtLocale)}.` : `Fed it already today? This one is timed to peak when you mix, ${formatPlanTime(displayedMixTime, _fmtLocale)}.`}</p>}
          <Section icon="" title={t('sectionTitles.whatToDo')}>
            <Steps items={feeding ? [
              {bold: l === 'fr' ? `Délayez ${displayWeight(eventSeed,u,l)} de levain dans ${displayWeight(eventPart,u,l)} d’eau, puis incorporez ${displayWeight(eventPart,u,l)} de farine.` : `Mix ${displayWeight(eventSeed,u,l)} starter, ${displayWeight(eventPart,u,l)} flour and ${displayWeight(eventPart,u,l)} water.`, note: `1:${eventRatio}:${eventRatio}`+(measure === 'noScale' ? feedCups(eventSeed, eventPart) : '')},
              {bold: l === 'fr' ? 'Couvrez le récipient et marquez le niveau.' : 'Cover the container and mark the level.', note: l === 'fr' ? `Laissez à ${displayTemp(kitchenTemp, u, l)}.` : `Keep at ${displayTemp(kitchenTemp, u, l)}.`},
              // Round 63 (item 9): on the last feed before mixing, once its time has come, the three choices below replace
              // the note "The next time is a guide: check the starter."
              // Round 106 (B): the weekly baker's single feed of a fridge starter states its readiness sign; the sign decides.
              event === onlyFeed && !shared && !jarNeed ? {bold: singleFeedSign(l === 'fr'), note: ''} :
              event.kind === 'pre_mix' ? {bold: l === 'fr' ? 'Le levain a-t-il monté et fait des bulles ? Vérifiez s’il monte encore, s’il est à son pic ou s’il commence à redescendre.' : 'Has the starter risen and filled with bubbles? Check whether it is still rising, at its peak or already falling.', note: ''} :
              {bold: l === 'fr' ? 'Attendez une nette montée, des bulles et un dessus encore bombé avant utilisation.' : 'Wait for a clear rise, bubbles and a still-domed top before use.', note: starterCheckHere(event) ? '' : (l === 'fr' ? 'Le créneau suivant reste indicatif : vérifiez le levain.' : 'The next time is a guide: check the starter.')},
            ] : [{bold: event.kind === 'fridge_in' ? (l === 'fr' ? 'Couvrez le récipient et placez le levain au réfrigérateur.' : 'Cover the container and put the starter in the fridge.') : outFor ? (l === 'fr' ? `Votre bocal est déjà sorti pour ${outFor.name} : laissez-le couvert à température ambiante.` : `Your jar is already out for ${outFor.name}: leave it covered at room temperature.`) : (l === 'fr' ? 'Sortez le récipient et laissez-le couvert à température ambiante.' : 'Take the container out and leave covered at room temperature.'), note: event.kind === 'fridge_in' ? displayTemp(fridgeTemp, u, l) : displayTemp(kitchenTemp, u, l)}]} />
            {/* Round 72 (2): where this shared feed goes, the Recipe's own list (it read "408 g: 204 g for the loaves …" here). */}
            {shared?.dests && <StarterDestinations dests={shared.dests} amount={g => `${g} g`}/>}
          </Section>

          {/* Round 150 (Sven, Ken): when it will be ready was on the Recipe only. */}
          {event.kind === 'pre_mix' && starterReady && <p data-feed-ready style={{ margin: '0 0 8px', fontSize: 17, lineHeight: 1.4, color: D.char }}><strong>{starterReady}</strong></p>}
          {event.kind === 'pre_mix' && <StarterStates fr={l === 'fr'} />}
          {starterCheckHere(event) && <StarterCheck onRising={waitForStarter} fr={l === 'fr'} onFedAgain={onStarterCheck!} feed={refeedWords} late={Date.now() > +bgMixStart} />}
          <StepExtras visuals={<StepVisual kind="starter" locale={l} caption={false} />} tips={null} faqKey="starter" coachStepId="starter" coachTitle={title} recipeContext={maestroRecipeContext} styleKey={styleKey} kitchenTemp={kitchenTemp} prefermentType={prefermentType} locale={locale ?? 'en'} ovenType={ovenType}
            inline={index === firstFeed ? undefined : { label: l === 'fr' ? 'Conseils pour le levain' : 'Starter advice' }} />
        </StepCard>;
        });
      })()}

      {/* ── STEP: Feed Starter (sourdough) ──────────── */}
      {isSourdough && !starterEvents?.length && feedTime && (
        <>
          {/* Feed 1 */}
          <StepCard photo={stepPhoto('feed', photoFacts)}
            number={n()} {...sc()} icon={<IconStarter />}
            title={l === 'fr' ? (usingPeak2 ? 'Rafraîchir le levain — premier rafraîchi' : 'Rafraîchir le levain') : (usingPeak2 ? 'Feed your starter — first feed' : 'Feed your starter')}
            time={feedTime}
            accent="#6A7FA8"
          >
            <Section icon={null} title={t('sectionTitles.whatToDo')}>
              <Steps items={[
                { bold: feedR === 1
                    ? (l === 'fr' ? 'Levain, farine et eau à parts égales (au poids)' : 'Equal parts starter, flour, water by weight')
                    : (l === 'fr' ? `Rafraîchissez au ratio recommandé 1:${feedR}:${feedR}` : `Feed at the recommended 1:${feedR}:${feedR} ratio`),
                  note: (l === 'fr'
                    ? `ratio 1:${feedR}:${feedR} — ${feedSeed}g de levain + ${feedPart}g de farine + ${feedPart}g d’eau (≈${feedTotal}g${bgSdMid > 0 ? `, la recette en demande ${bgSdMid}g` : ''})`
                    : `1:${feedR}:${feedR} ratio — ${feedSeed}g starter + ${feedPart}g flour + ${feedPart}g water (≈${feedTotal}g${bgSdMid > 0 ? `, the recipe calls for ${bgSdMid}g` : ''})`) },
                { bold: (l === 'fr' ? 'Mélangez jusqu’à ce qu’il ne reste plus de farine sèche' : 'Mix until no dry flour remains'),
                  note: (l === 'fr' ? 'couvrez sans fermer — le levain a besoin d’air' : 'cover loosely — starter needs airflow') },
                ...(starterState === 'fridge_fed'
                  ? [{ bold: (l === 'fr' ? 'Remettez au frigo une fois mélangé' : 'Return to fridge once mixed'),
                       note: (l === 'fr' ? 'ralentit le pic — vous contrôlez le moment où il sera prêt' : 'slows the peak — gives you control over when it is ready') }]
                  : []),
              ]} />
            </Section>
            <StepExtras
              tips={<>
                <Section icon={null} title={t('sectionTitles.readyWhen')}>
                  <Bullets items={[
                    `${l==='fr'?'À':'At'} ${displayTemp(kitchenTemp, u, l)} · ${l==='fr'?'pic estimé dans':'estimated peak in'} ${(() => {
                      const peakH = getPrefPeakH_RT(
                        'sourdough', kitchenTemp, styleKey ?? 'neapolitan'
                      );
                      const ratioMult = 1 + 0.5 * Math.log(feedRatio);
                      const adj = peakH
                        * (starterMature ? 1.0 : 1.2)
                        * (starterHasRye ? 0.8 : 1.0)
                        * ratioMult;
                      return `${Math.round(adj * 0.8)}–${Math.round(adj * 1.2)}h`;
                    })()}`,
                    ...(t.raw('starter.readyWhen') as string[]),
                  ]} />
                </Section>
                <Section icon={null} title={t('sectionTitles.pitfalls')}>
                  <Bullets items={t.raw('starter.pitfalls') as string[]} />
                </Section>
                <div style={{ marginTop: '8px' }}>
                  <LearnLink
                    term="preferment_ready"
                    label={l === 'fr' ? 'Est-il prêt ?' : 'Is it ready?'}
                    onOpen={setLearnTerm}
                    showSparkle={true}
                  />
                </div>
              </>}
              faqKey="starter"
              coachStepId="starter"
              coachTitle={l==='fr' ? (usingPeak2?'Premier rafraîchi du levain':'Rafraîchir le levain') : (usingPeak2 ? 'Feed your starter — first feed' : 'Feed your starter')}
              recipeContext={maestroRecipeContext}
              styleKey={styleKey} kitchenTemp={kitchenTemp} prefermentType={prefermentType} locale={locale ?? 'en'} ovenType={ovenType}
            />
          </StepCard>

          {/* Put starter in fridge — fridge_fed state only */}
          {starterState === 'fridge_fed' && (
            <StepCard
              number={n()} {...sc()} icon={<IconCold />}
              title={l === 'fr' ? 'Mettre le levain au frigo' : 'Put starter in fridge'}
              time={feedTime}
              accent="#6A7FA8"
            >
              <Section icon={null} title={t('sectionTitles.whatToDo')}>
                <Steps items={[
                  { bold: (l === 'fr' ? 'Placez le levain rafraîchi au frigo immédiatement' : 'Place fed starter in fridge straight away'),
                    note: (l === 'fr' ? 'le froid ralentit la fermentation et prolonge le pic' : 'cold slows fermentation and holds the peak for longer') },
                  { bold: fridgeOutTime
                      ? `${l==='fr'?'Sortez le levain à':'Take out at'} ${formatPlanClock(fridgeOutTime,l)}`
                      : (l==='fr'?'Sortez le levain avant le pétrissage.':'Take out when ready to mix'),
                    note: (l === 'fr' ? 'laissez-le revenir à température ambiante avant le pétrissage' : 'allow time to come to room temperature before mixing') },
                ]} />
              </Section>
            </StepCard>
          )}

          {/* Remove from fridge — fridge_fed state with fridgeOutTime */}
          {starterState === 'fridge_fed' && fridgeOutTime && (
            <StepCard
              number={n()} {...sc()} icon={<IconStarter />}
              title={l === 'fr' ? 'Sortir le levain du frigo' : 'Remove starter from fridge'}
              time={fridgeOutTime}
              accent="#6A7FA8"
            >
              <Section icon={null} title={t('sectionTitles.whatToDo')}>
                <Steps items={[
                  { bold: (l === 'fr' ? 'Sortez du frigo et laissez à température ambiante' : 'Take out of fridge and leave at room temperature'),
                    note: l === 'fr'
                      ? `à ${displayTemp(kitchenTemp, u, l)}, comptez environ ${Math.round(getStarterFridgeWarmupH(kitchenTemp) * 60)} min pour retrouver son activité maximale`
                      : `at ${displayTemp(kitchenTemp, u, l)} allow around ${Math.round(getStarterFridgeWarmupH(kitchenTemp) * 60)} min to reach peak activity` },
                  { bold: (l === 'fr' ? 'Cherchez le dôme et des bulles actives sur les côtés' : 'Look for dome and active bubbles at the sides'),
                    note: (l === 'fr' ? 'pétrissez quand le levain est à son point le plus haut' : 'mix when the starter is at its highest point') },
                ]} />
              </Section>
            </StepCard>
          )}

          {/* Feed 2 — Peak 2 scenario only */}
          {usingPeak2 && feed2Time && (
            <StepCard photo={stepPhoto('feed', photoFacts)}
              number={n()} {...sc()} icon={<IconStarter />}
              title={l === 'fr' ? 'Rafraîchir le levain — deuxième rafraîchi' : 'Feed your starter — second feed'}
              time={feed2Time}
              accent="#6A7FA8"
            >
              <Section icon={null} title={t('sectionTitles.whatToDo')}>
                <Steps items={[
                  { bold: (l === 'fr' ? 'Le levain semblera retombé et sentira assez acide' : 'Starter will look deflated and smell quite sour'),
                    note: (l === 'fr' ? 'c’est exactement ça — il est épuisé et prêt pour son second rafraîchi' : 'this is exactly right — it is depleted and ready for its second feed') },
                  { bold: feedR === 1
                    ? (l === 'fr' ? 'Levain, farine et eau à parts égales (au poids)' : 'Equal parts starter, flour, water by weight')
                    : (l === 'fr' ? `Rafraîchissez au ratio recommandé 1:${feedR}:${feedR}` : `Feed at the recommended 1:${feedR}:${feedR} ratio`),
                    note: (l === 'fr' ? `même ratio 1:${feedR}:${feedR} que le premier rafraîchi — mêmes quantités` : `same 1:${feedR}:${feedR} ratio as the first feed — same amounts`) },
                  { bold: (l === 'fr' ? 'Mélangez bien et couvrez sans fermer' : 'Mix thoroughly and cover loosely'),
                    note: (l === 'fr' ? 'le second pic développe plus d’acidité — goût plus marqué et complexe' : 'the second peak builds more acidity — expect a stronger, more complex flavour') },
                ]} />
              </Section>
              <StepExtras
                tips={
                  <Section icon={null} title={t('sectionTitles.readyWhen')}>
                    <Bullets items={[
                      l === 'fr' ? 'Mêmes signes qu’au premier rafraîchi : dôme, volume doublé, bulles sur les côtés' : 'Same signs as the first feed — dome, doubled, bubbles at the sides',
                      l === 'fr' ? 'Le goût sera légèrement plus acide qu’au premier pic' : 'Flavour will be slightly more sour than the first peak',
                      l === 'fr' ? 'Mélangez au dôme — n’attendez pas qu’il retombe' : 'Mix at the dome — do not wait for it to collapse',
                    ]} />
                  </Section>
                }
                faqKey="starter"
                coachStepId="starter"
                coachTitle={l==='fr'?'Deuxième rafraîchi du levain':'Feed your starter — second feed'}
                recipeContext={maestroRecipeContext}
                styleKey={styleKey} kitchenTemp={kitchenTemp} prefermentType={prefermentType} locale={locale ?? 'en'} ovenType={ovenType}
              />
            </StepCard>
          )}
        </>
      )}

      {/* ── STEP: Soak the seeds (pain aux graines only) ── */}
      {addSeeds && (
      <StepCard number={n()} {...sc()} icon={<IconPreferment />}
        title={l === 'fr' ? 'Tremper les graines' : 'Soak the seeds'}
        time={new Date(bgMixStart.getTime() - 8 * 3600000)} duration={null} accent={D.gold}>
        <Section icon="" title={t('sectionTitles.whatToDo')}>
          <Steps items={[
            { bold: l === 'fr'
                ? `${measure === 'noScale' ? 'Mesurez' : 'Pesez'} ${recipe ? displayWeight(Math.round((recipe.preferment ? recipe.preferment.finalFlour : recipe.flour) * 0.18),u,l) : '15–20\u00a0% du poids de farine'} de graines (lin, tournesol, sésame, courge…)`
                : `${measure === 'noScale' ? 'Measure' : 'Weigh'} ${recipe ? displayWeight(Math.round((recipe.preferment ? recipe.preferment.finalFlour : recipe.flour) * 0.18),u,l) : '15–20% of flour weight'} of seeds (flax, sunflower, sesame, pumpkin seed…)`,
              note: l === 'fr' ? 'toastez-les légèrement à sec pour plus de goût (facultatif)' : 'lightly dry-toast for more flavour (optional)' },
            { bold: l === 'fr'
                ? 'Couvrez-les d’eau à poids égal — le trempage'
                : 'Cover with an equal weight of water — the soaker',
              note: l === 'fr'
                ? 'des graines sèches boiraient l’eau de la pâte et donneraient une mie sèche — trempées, elles arrivent déjà gorgées'
                : 'dry seeds would drink water out of the dough and dry the crumb — soaked, they arrive already saturated' },
            { bold: l === 'fr' ? 'Laissez tremper 2h minimum — idéalement la veille' : 'Soak 2h minimum — ideally overnight',
              note: l === 'fr' ? 'couvert, à température ambiante' : 'covered, at room temperature' },
            { bold: l === 'fr' ? 'Égouttez l’excédent avant le pétrissage' : 'Drain any excess before mixing',
              note: l === 'fr' ? 'les graines doivent être humides, pas ruisselantes' : 'seeds should be moist, not dripping' },
          ]} />
          <div style={{ fontSize: '12px', color: D.smoke, fontFamily: 'var(--font-ui)', lineHeight: 1.55, marginTop: '8px', paddingTop: '8px', borderTop: `1px solid ${D.border}` }}>
            {l === 'fr'
              ? 'Au pétrissage : incorporez les graines égouttées en toute fin, à petite vitesse ou à la main, juste assez pour les répartir.'
              : 'At mix time: fold the drained seeds in at the very end, low speed or by hand, just enough to distribute them.'}
          </div>
        </Section>
      </StepCard>
      )}

      {/* ── STEP: Mix Dough ─────────────────────────── */}
      <StepCard photo={stepPhoto(showAutolyseStart ? 'autolyse' : 'mix', photoFacts)} number={n()} {...sc(true)} icon={<IconMix />} title={showAutolyseStart?(simpleMode?(l==='fr'?'Mélangez farine et eau, repos 30 min':'Mix flour and water, rest 30 min'):(l==='fr'?'Autolyse puis pétrissage':'Autolyse, then mixing')):t('stepTitles.mixDough')}
        time={showAutolyseStart?(autolyseAction?.at??new Date(+displayedMixTime-(preMixAutolyse+2*(schedule.mixingBatches??1))*60000)):displayedMixTime} duration={showAutolyseStart?autolyseCardHours:displayedMixDuration} exactTime={batchTimes&&!showAutolyseStart} overviewNote={preMixAutolyse?<span>{recipe?.sourdough?(l==='fr'?'Levain et sel à ':'Starter and salt at '):(l==='fr'?'Levure et sel à ':'Yeast and salt at ')}{clockFor(displayedMixTime, mixCardStart)}</span>:mixingOverviewNote} accent={D.ash}>

        {serialMixNote}
        {preMixAutolyse>0&&!addingNow&&(schedule.mixingBatches??1)>1&&<p>{l==='fr'?'Avant la première pétrissée, préparez la farine et l’eau de chaque pétrissée dans un récipient séparé : comptez 2 min par pétrissée, puis couvrez au moins 30 min. Les pétrissées suivantes restent couvertes en attendant leur pétrissage. N’ajoutez leur levure ou levain et leur sel qu’à leur tour.':'Before the first mix, combine each batch’s flour and water in a separate container: allow 2 minutes per batch, then cover for at least 30 minutes. Later batches stay covered until their mixing turn. Add their yeast or starter and salt only at that turn.'}</p>}
        {/* Round 125 (Diego: a flat starter at mixing time had no answer on the page that uses it). */}
        {isSourdough && !addingNow && !!onStarterCheck && !mixingMade && !mixStarted && !guidePreview && +bgMixStart - Date.now() <= 3600000 && Date.now() < +bgMixStart + 6 * 3600000 && <div data-starter-ready-ask><p style={{ margin: '0 0 4px', fontSize: 17, lineHeight: 1.4, color: D.char }}><strong>{l === 'fr' ? 'Votre levain est prêt\u00a0?' : 'Is your starter ready?'}</strong>{l === 'fr' ? ' Il a doublé et bulle.' : ' It has doubled and is bubbly.'}</p><StarterCheck onRising={waitForStarter} fr={l === 'fr'} onFedAgain={onStarterCheck} feed={refeedWords} late={Date.now() > +bgMixStart}/></div>}
        {batch && (() => {
          const portions = batchPortions ?? [batch.portion];
          const fermentedFlour = recipe?.preferment?.prefFlour ?? bgSdHalf;
          const flourSplit = (flour:number) => {
            if (!recipe?.flourParts?.length) return [];
            const addedFlour = recipe.flour - fermentedFlour;
            let remainder = flour;
            // Round 52 (A): each flour less what went into the poolish or biga (the strongest first).
            const inPref = recipe.preferment ? prefermentFlourByPart(recipe) : recipe.flourParts.map((_, i) => i === 0 ? fermentedFlour : 0);
            return recipe.flourParts.map((part,index) => {
              const partAdded = part.grams - inPref[index];
              const grams = index === recipe.flourParts!.length - 1 ? remainder : Math.round(flour * partAdded / addedFlour);
              remainder -= grams;
              return grams;
            });
          };
          const names = {milk:l==='fr'?'Lait':'Milk',eggs:l==='fr'?'Œufs sans coquille':'Eggs, without shells',butter:l==='fr'?'Beurre mou':'Soft butter',flour:l==='fr'?'Farine':'Flour',water:l==='fr'?'Eau':'Water',salt:l==='fr'?'Sel':'Salt',oil:l==='fr'?'Huile':'Oil',sugar:l==='fr'?'Sucre':'Sugar',yeast:l==='fr'?'Levure':'Yeast',starter:l==='fr'?'Levain':'Starter',preferment:isBiga?'Biga':isPoolish?'Poolish':(l==='fr'?'Préferment':'Preferment')} as Record<string,string>;
          // Salt under an ounce stays in grams, as everywhere (round 29 H1, owner).
          const fmt = (key:string, grams:number) => key==='yeast' ? formatYeastDose(grams,l) : key==='salt' ? displaySaltWeight(grams,u,l) : displayWeight(grams,u,l);
          // In the order they go into the bowl.
          const keys = Object.keys(batch.portion).filter(key => portions.some(p => (p as Record<string,number>)[key] > 0) && !(key === 'flour' && recipe?.flourParts?.length)).sort((a,b) => BATCH_ORDER.indexOf(a) - BATCH_ORDER.indexOf(b));
          // Round 32 (7, 8): the recipe's own volume lines (ml for water, spoons for salt, oil and sugar, the yeast's spoon;
          // without a scale cups for flour and the volume as the amount), one batch at a time (a list, not the table).
          const mctx = { simple: !!simpleMode, measure: measure ?? 'scale', units: u };
          const noScale = !!simpleMode && measure === 'noScale';
          const volumeOf = (key:string, grams:number):string|null => {
            if (!(grams > 0)) return null;
            if (key === 'yeast') return (simpleMode || measure === 'noScale') && recipe?.yeast ? noScaleYeastSpoon(grams, recipe.yeast.yeastType ?? 'instant') || null : null;
            const kind = (['water','milk','salt','oil','sugar','butter','flour','starter'] as const).find(k => k === key);
            // Round 48 (3): with Cups on, the bulk rows read in cups as on the Recipe ("≈ 1 ¼ cups"), water included.
            if (measure === 'noScale' && (kind === 'water' || kind === 'milk')) return cupsLine(kind, grams, u, l);
            return kind && volumeShown(kind, mctx) ? volumeText(kind, grams, u, l) : null;
          };
          const lineOf = (key:string, grams:number, weight:string) => {
            const vol = volumeOf(key, grams);
            // Round 37 (5): an ml line that says the grams again ("404 g" / "404 ml") is shown once.
            const same = !!vol && key === 'water' && /ml$/.test(vol) && /g$/.test(weight) && vol.replace(/\D/g, '') === weight.replace(/\D/g, '');
            // Round 42 (9): weight first with Cups on too; the volume is the sub-line.
            if (same) return { value: weight, sub: null };
            return { value: weight, sub: vol };
          };
          const rows: {key:string; label:string; values:string[]; grams:number; sub?:string|null}[] = [
            // Round 84 (owner): a flour that went whole into the poolish or biga has no row at the mix ("Caputo Manitoba Oro 0 g"
            // on the biga's Start Dough: all of it is in the biga). Any other 0 g row would be a real fault and stays visible.
            ...(recipe?.flourParts ?? []).flatMap((part,index) => { const g = flourSplit(batch.portion.flour)[index]; const one = lineOf('flour', g, displayWeight(g,u,l));
              const allInPref = !!recipe?.preferment && prefermentFlourByPart(recipe)[index] >= part.grams - 0.5 && portions.every(p => flourSplit(p.flour)[index] === 0);
              if (allInPref) return [];
              return [{key:`${part.key}-${index}`, label:flourProductName(l === 'fr' ? part.nameFr : part.name,l), values:portions.map(p => portions.length > 1 ? displayWeight(flourSplit(p.flour)[index],u,l) : one.value), grams:0, sub:portions.length > 1 ? null : one.sub}]; }),
            ...keys.map(key => { const g = (batch.portion as Record<string,number>)[key] ?? 0; const one = lineOf(key, g, fmt(key, g));
              return {key, label:names[key], values:portions.map(p => portions.length > 1 ? fmt(key,(p as Record<string,number>)[key] ?? 0) : one.value), grams:g, sub:portions.length > 1 ? null : one.sub}; }),
          ];
          // Equal portions read as one list; uneven ones as a small table, one column per batch.
          const table = portions.length > 1 && rows.some(row => row.values.some(v => v !== row.values[0]));
          // Round 72 (8): uneven batches give each batch's own split, adding up to that batch's water. Round 85: the Recipe's
          // labels, "Start with" / "Hold back".
          if (table && unevenBatchWater) { const w = rows.findIndex(row => row.key === 'water');
            if (w >= 0) rows.splice(w, 1, ...[0, 1].map(part => ({ key: `water${part + 1}`, label: part ? (l === 'fr' ? 'Eau gardée de côté' : 'Water held back') : (l === 'fr' ? 'Eau pour commencer' : 'Water to start'), grams: 0,
              values: portions.map(p => { const kept = batchReserveOf(p.water); return displayWeight(part ? kept : p.water - kept, u, l); }) }))); }
          if (addingNow) { const added = kneadingNow ? (oilFirst ? [] : ['oil']) : ['starter', 'yeast', 'salt', ...(oilFirst ? [] : ['oil']), ...(poolishFirst ? [] : ['preferment'])]; rows.splice(0, rows.length, ...rows.filter(row => added.includes(row.key))); if (!rows.length) return null; }
          const title = portions.length < 2 ? (l === 'fr' ? 'À incorporer' : 'Use now')
            : table ? (l === 'fr' ? `Par pétrissée · ${portions.length} pétrissées` : `Per batch · ${portions.length} batches`)
            : (l === 'fr' ? `Pour chaque pétrissée · ${portions.length} pétrissées` : `For each batch · ${portions.length} batches`);
          const cell = {minWidth:'4.6em',textAlign:'right' as const,fontVariantNumeric:'tabular-nums' as const};
          return <Section icon="" title={title}>
          <div data-batch-amounts={table ? 'table' : 'list'} style={{overflowX:'auto'}}>
          {table && <div style={{display:'flex',justifyContent:'space-between',gap:12,fontSize:13,color:D.smoke}}><span>{l === 'fr' ? 'Pétrissée' : 'Batch'}</span><span style={{display:'flex',gap:8}}>{portions.map((_,i) => <span key={i} style={cell}>{i + 1}</span>)}</span></div>}
          {!table ? <Amounts rows={rows.map(row => { const help = row.key==='water' ? waterHelp : row.key==='yeast' ? yeastHelp(row.grams, !row.sub && !noScale) : null;
            return { key: row.key, value: row.values[0], name: row.label, wide: row.key === 'water' && iceInMix,
              detail: row.sub || help ? <>{row.sub && <span data-use-now-vol style={{display:'block'}}>{row.sub}</span>}{help}</> : null }; })}/>
          : rows.map(row => <Fragment key={row.key}><div style={{display:'flex',justifyContent:'space-between',gap:12}}><span>{row.label}</span><span style={{display:'flex',gap:8}}>{row.values.map((v,i) => <strong key={i} style={cell}>{v}</strong>)}</span></div>{(row.key==='water1' || row.key==='water') /* round 155 (Sam: "Add the ice", and no amount on the step) */ && waterHelp}{row.key==='yeast' && yeastHelp(row.grams, !row.sub && !noScale)}</Fragment>)}
          </div>
          {recipe && largeManualDough(recipe.totalDough, mixerType, batch.count, mixerCapacityG) && <p data-large-dough-note>{l === 'fr'
            ? 'Trop pour votre saladier ? Pétrissez-la en deux moitiés, l’une après l’autre.'
            : 'Too much for your bowl? Mix it in two halves, one after the other.'}</p>}
          {batch.overCapacity && <p role="alert">{l === 'fr' ? 'Cette quantité dépasse la capacité indiquée du pétrin. Augmentez le nombre de pétrissées dans les réglages du matériel.' : 'This batch exceeds the stated mixer capacity. Increase batches in equipment settings.'}</p>}
          {batch.count > 1 && hasPref && <p>{l === 'fr' ? 'Préparez le préferment une seule fois ; chaque pétrissée en prend sa part.' : 'Make the preferment once; each batch takes its share.'}</p>}
        </Section>;
        })()}

        {/* Round 84 (D5, owner): one visible sign for the poolish at mixing. The biga has no sourced sign yet (flagged). */}
        {isPoolish && <p data-pref-ready style={{ margin: '8px 0 0', fontSize: 17, lineHeight: 1.4, color: D.char }}><strong>{l === 'fr' ? 'Avant d’ajouter le poolish\u00a0:' : 'Before adding the poolish:'}</strong>{l === 'fr' ? ' de petites bulles sur toute sa surface.' : ' small bubbles across its surface.'}</p>}
        <Section icon="" title={t('sectionTitles.whatToDo')}>
          <Steps items={enriched ? [
            {bold:measure==='noScale'?(l==='fr'?'Mesurez tous les ingrédients indiqués.':'Measure all the listed ingredients.'):(l==='fr'?'Pesez tous les ingrédients indiqués.':'Weigh all the listed ingredients.'),note:(recipe?.enrichment?.eggs ?? 0) > 0 && measure!=='noScale' ? (l==='fr'?'Pesez les œufs sans coquille.':'Weigh eggs without shells.') : ''},
            // Round 136 (Yuki): active dry yeast went into the brioche dry, while the yeast sheet and the pizza steps wake it first.
            ...(recipe?.yeast?.yeastType==='active_dry' ? [{bold:l==='fr'?'Réactivez la levure selon le sachet dans l’eau ou le lait mesuré, tiède.':'Activate the yeast as its packet says, in the measured water or milk, lukewarm.',note:''}] : []),
            {bold:l==='fr'?'Réunissez la farine, les liquides, la levure, le sel et le sucre, sans le beurre.':'Combine flour, liquids, yeast, salt and sugar, without the butter.',note:l==='fr'?`Pétrissez jusqu’à ce que la pâte gagne en tenue. Comptez environ ${kneadMinFor(mixerType, styleKey)} min en tout, beurre compris.`:`Knead until the dough begins to gain strength. Allow about ${kneadMinFor(mixerType, styleKey)} min in all, butter included.`},
            {bold:l==='fr'?'Ajoutez le beurre souple progressivement ; laissez chaque ajout s’incorporer.':'Add softened butter gradually; let each addition incorporate.',note:l==='fr'?'Arrêtez quand la pâte est homogène et élastique. Si elle devient grasse ou trop chaude, faites une pause au frais.':'Stop when smooth and elastic. If the dough becomes greasy or too warm, pause and cool it.'},
          ] : [
            /* Round 135 (Yuki, Ben: long steps): one batch on a scale has its amounts right above, so no "Weigh the ingredients above." */
            ...(addingNow || !(batch&&batch.count>1) && measure!=='noScale' && !(finalDoughYeast && recipe?.yeast?.yeastType==='active_dry') ? [] : [{bold:batch&&batch.count>1?(measure==='noScale'?(l==='fr'?'Mesurez les ingrédients de chaque pétrissée ci-dessus.':'Measure each batch’s ingredients shown above.'):(l==='fr'?'Pesez les ingrédients de chaque pétrissée ci-dessus.':'Weigh each batch’s ingredients shown above.')):measure==='noScale'?(l==='fr'?'Mesurez les ingrédients ci-dessus.':'Measure the ingredients above.'):(l==='fr'?'Pesez les ingrédients ci-dessus.':'Weigh the ingredients above.'),note:finalDoughYeast&&recipe?.yeast?.yeastType==='active_dry'?(l==='fr'?'Réactivez la levure selon le sachet avec une partie de l’eau mesurée.':'Activate the yeast as directed on its packet using part of the measured water.'):''}]),
            // The dry yeast is woken just before it goes in.
            ...(addingNow&&!kneadingNow&&finalDoughYeast&&recipe?.yeast?.yeastType==='active_dry'?[{bold:l==='fr'?'Réactivez la levure selon le sachet avec une partie de l’eau gardée de côté.':'Activate the yeast as directed on its packet using part of the water kept aside.',note:''}]:[]),
            ...(kneadingNow ? [] : addingNow ? mixSequence.slice(mixAddFrom + (preMixAutolyse > 0 ? 0 : 1)) : mixSequence),
            {bold:dryRolledDough(styleKey, hydration)&&mixerType!=='no_knead'?(l==='fr'?'Pétrissez 10 à 12 min, en rassemblant la pâte à la main au besoin.':'Knead 10–12 min, pressing the dough together by hand when needed.'):mixerType==='no_knead'?(l==='fr'?'Arrêtez une fois homogène. Couvrez ; les repos et rabats prévus développeront la pâte.':'Stop once combined. Cover; scheduled rests and folds develop the dough.'):styleKey==='pain_seigle'?(l==='fr'?'Mélangez jusqu’à homogénéité ; le seigle reste collant.':'Mix until evenly combined; rye dough remains sticky.'):mixerType==='hand'?(l==='fr'?`Pétrissez à la main jusqu’à une pâte ${kneadGoal}, environ ${kneadMinFor('hand',styleKey)} min.`:`Knead by hand until ${kneadGoal}, about ${kneadMinFor('hand',styleKey)} min.`):mixerType==='stand'?(l==='fr'?`Pétrissez à vitesse lente (vitesse 2 sur un KitchenAid) jusqu’à une pâte ${kneadGoal}, environ ${kneadMinFor('stand',styleKey)} min.`:`Knead on a low speed (speed 2 on a KitchenAid) until ${kneadGoal}, about ${kneadMinFor('stand',styleKey)} min.`):(l==='fr'?`Pétrissez jusqu’à une pâte ${kneadGoal}, à une vitesse « pâte » de votre pétrin, environ ${kneadMinFor(mixerType ?? 'spiral',styleKey)} min.`:`Knead until ${kneadGoal}, at a dough speed your mixer allows, about ${kneadMinFor(mixerType ?? 'spiral',styleKey)} min.`),note:mixerType!=='hand'||styleKey==='pain_seigle'||dryRolledDough(styleKey, hydration)?'':stickyDough?(l==='fr'?'soulevez un bord, étirez-le et rabattez-le, en tournant le saladier':'lift one side, stretch it and fold it over, turning the bowl'):(l==='fr'?'poussez-la avec la paume, repliez-la, tournez d’un quart, et recommencez':'push it away with your palm, fold it back, turn it a quarter, and repeat')},
            // Round 57 (1): Water 2 once the dough has some strength (The Perfect Loaf: after the gluten has begun to
            // develop, slowly; leave it out if the dough is wet, slack and sloppy).
            ...(reserveWater&&keptWater!=null&&keptWater>0?[{bold:unevenBatchWater?(l==='fr'?'Eau gardée de côté':'Water held back'):stirYeast?(l==='fr'?'Eau gardée de côté · le reste':'Water held back · the rest'):l==='fr'?`Eau gardée de côté · ${waterAmount(keptWater)}`:`Water held back · ${waterAmount(keptWater)}`,note:'',ask:(l==='fr'?[[stickyDough?'Elle se tient quand vous la soulevez ?':'Lisse et elle se tient ?','Incorporez-la petit à petit en pétrissant, chaque ajout absorbé avant le suivant.'],[stickyDough?'Elle s’étale ?':'Molle et collante ?','N’ajoutez pas la réserve.']]:[[stickyDough?'Holds together when you lift it?':'Smooth and holds its shape?','Knead it in a little at a time, letting each addition absorb first.'],[stickyDough?'Runs flat?':'Slack and sticky?','Leave the reserve out.']]) as [string,string][]}]:[]),
            ...(oil>0&&!oilFirst?[{bold:l==='fr'?'Ajoutez l’huile mesurée en dernier et pétrissez jusqu’à absorption.':'Add the measured oil last and mix until absorbed.',note:''}]:[]),
          ]}/>
        </Section>
        <p style={{fontSize:17,lineHeight:1.4,margin:'16px 0'}}><strong>{l==='fr'?'Prêt quand : ':'Ready when: '}</strong>{dryRolledDough(styleKey, hydration)?(l==='fr'?'Elle se tient quand on la presse ; une surface rugueuse est normale.':'It holds together when you press it; a rough surface is fine.'):mixerType==='no_knead'?(l==='fr'?'Il ne reste aucune farine sèche ; couvrez et poursuivez le repos prévu.':'No dry flour remains; cover and continue the planned rest.'):styleKey==='pain_seigle'?(l==='fr'?'La pâte est homogène, sans farine sèche ; elle peut rester collante.':'Evenly combined, without dry flour; it may stay sticky.'):styleKey==='pain_au_seigle'?(l==='fr'?'La pâte est homogène et souple ; le seigle la garde un peu collante et elle se déchire plus vite qu’une pâte de blé.':'Even and supple; the rye keeps it a little sticky and it tears sooner than an all-wheat dough.'):hydration>=74&&!isSourdough?(l==='fr'?'La pâte est souple et collante, et s’étire sans se déchirer ; n’ajoutez pas de farine.':'Soft and sticky, and it stretches without tearing; add no flour.'):(l==='fr'?'La pâte est lisse, à peine collante, et s’étire sans se déchirer.':'Smooth, slightly tacky, and it stretches without tearing.')}</p>
        {/* Round 84: "weigh each flour" only when more than one flour goes in here (one may be all in the biga). */}
        {recipe?.blendProfile?.displayName?.includes(' + ') && (recipe.flourParts ?? []).filter((part, i) => !(recipe.preferment && prefermentFlourByPart(recipe)[i] >= part.grams - 0.5)).length > 1 && <p style={{fontSize:17,lineHeight:1.4}}>{l === 'fr'
          ? (measure === 'noScale' ? 'Mesurez chaque farine selon les quantités indiquées et mélangez-les pour bien les répartir.' : 'Pesez chaque farine selon les quantités indiquées et mélangez-les pour bien les répartir.')
          : (measure === 'noScale' ? 'Measure each flour according to the listed amounts, then mix them to distribute evenly.' : 'Weigh each flour according to the listed amounts, then mix them to distribute evenly.')}</p>}

        <StepExtras
          tips={simpleMode && mixerType==='no_knead' ? <p>{l==='fr'?'Couvrez la pâte. Les repos et les rabats prévus lui donneront de la tenue.':'Cover the dough. The scheduled rests and folds will develop its strength.'}</p> : simpleMode && mixerType==='hand' ? null /* Round 84: "Knead by hand until smooth and stretchy" is the instruction. */ : simpleMode ? <p>{l==='fr'?(mixerType==='hand'?'Repliez et étirez doucement la pâte à la main. Vérifiez sa texture avant de prolonger le pétrissage.':'Utilisez une vitesse prévue pour la pâte par le fabricant du robot. Vérifiez la texture avant de prolonger le pétrissage.'):(mixerType==='hand'?'Gently stretch and fold the dough by hand. Check its texture before kneading longer.':'Use a dough speed allowed by the mixer manufacturer. Check the texture before kneading longer.')}</p> : <>

            {/* Round 84: the blend's amounts are the instruction ("Weigh each flour…"); changing a flour is a choice, not a mixing tip. */}
            {!simpleMode && (
            <Section icon="" title={t('sectionTitles.waterTemp')}>
              <Bullets items={[
                // Round 84: the water line on the page gives the temperature and how to reach it.
                recipe?.thermal?.targetDoughTemp != null
                  ? (l === 'fr' ? `Vérifiez la température de pâte en fin de pétrissage avec un thermomètre : cette recette vise ${displayTemp(recipe.thermal.targetDoughTemp, u, l)}` : `Check the final dough temperature with a thermometer right after mixing: this recipe aims for ${displayTemp(recipe.thermal.targetDoughTemp, u, l)}`)
                  : (l === 'fr' ? 'Vérifiez la température de pâte en fin de pétrissage avec un thermomètre' : 'Check the final dough temperature with a thermometer right after mixing'),
                (l === 'fr' ? 'Comparez la température mesurée à la cible de cette recette et réévaluez le planning si la pâte est plus chaude ; un bref passage au froid ne refroidit pas immédiatement son centre.' : 'Compare measured dough temperature with this recipe’s target and reassess timing if warmer; a brief chill does not immediately cool its centre.'),
              ]} />
              <div style={{ marginTop: '8px' }}>
                <LearnLink term="fdt" label={l === 'fr' ? 'Qu’est-ce que la température de pâte en fin de pétrissage ?' : 'What is final dough temperature?'} onOpen={setLearnTerm} />
              </div>
            </Section>
            )}
            <Section icon="" title={t('sectionTitles.watchFor')}>
              <Bullets items={[
                // Round 84: "smooth, slightly tacky" is the step's own "Ready when"; the windowpane says how to check it.
                ...(mixerType === 'spiral' ? [t('mix.watchForPumpkin')] : []),
                ...(noFolds ? [] : [(t.raw('mix.watchForAll') as string[])[0]]),
              ]} />
              <div style={{ marginTop: '8px', display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                {!noFolds && <LearnLink term="windowpane" label={l === 'fr' ? 'Test de la membrane' : 'Windowpane test'} onOpen={setLearnTerm} showSparkle={true} />}
                {!enriched && mixerType === 'hand' && !isSourdough && <LearnLink term="autolyse" label="Autolyse" onOpen={setLearnTerm} />}
                {isSpiral && <LearnLink term="pumpkin" label={l === 'fr' ? 'Forme citrouille' : 'Pumpkin shape'} onOpen={setLearnTerm} />}
                {hydration > 70 && <LearnLink term="bassinage" label="Bassinage" onOpen={setLearnTerm} />}
              </div>
            </Section>
            <Section icon={null} title={t('sectionTitles.pitfalls')}>
              <Bullets items={[
                // Round 84: yeast and salt only for a yeasted dough (a levain loaf has no commercial yeast).
                isSourdough ? '' : (t.raw('mix.pitfalls') as string[])[0],
                // Kneading advice follows the method in use; oil advice needs oil in the formula.
                mixerType === 'hand' ? t('mix.pitfallHand') : mixerType === 'no_knead' ? '' : t('mix.pitfallMixer'),
                isSpiral ? (l === 'fr' ? `Température de pâte en fin de pétrissage ignorée — les pétrins à spirale chauffent, la pâte peut dépasser ${tempC(28, u, 'fr')} sans qu’on s’en aperçoive` : `Ignoring the final dough temperature — spiral mixers generate heat, dough can exceed ${tempC(28, u)} without noticing`) : '',
                oil > 0 && !oilFirst ? (t.raw('mix.pitfalls') as string[])[1] : '',
              ].filter(Boolean)} />
            </Section>
          </>}
          visuals={styleKey !== 'pain_seigle' && mixerType !== 'no_knead' ? <StepVisual kind="mix" includeSpiral={mixerType === 'spiral'} locale={l} /> : undefined}
          faqKey="mix"
          faqOverride={enriched ? [{ q:{en:"Why add butter after the dough gains strength?",fr:"Pourquoi ajouter le beurre après le début du pétrissage ?"}, a:{en:"First mix flour, liquids, yeast, salt and sugar until the dough gains strength. Then add softened butter gradually. If the dough becomes greasy or too warm, pause and cool it before continuing.",fr:"Mélangez d’abord farine, liquides, levure, sel et sucre jusqu’à donner de la tenue à la pâte. Ajoutez ensuite le beurre souple progressivement. Si la pâte devient grasse ou trop chaude, faites une pause au frais avant de reprendre."} }] : undefined}
          coachStepId="mix"
          coachTitle={t('stepTitles.mixDough')}
          recipeContext={maestroRecipeContext}
          styleKey={styleKey} kitchenTemp={kitchenTemp} prefermentType={prefermentType} locale={locale ?? 'en'} ovenType={ovenType}
        />
        {riseSetupBlock}

      </StepCard>

      {/* ── STEP: Bulk Fermentation ──────────────────── */}
      {/* Round 13 (item 7): a rise of a few minutes before dividing (a fast dough, B3's 0.5 %) is not its own step. */}
      {!briefBulk && <StepCard number={n()} {...sc()} icon={<IconBulk />} title={simpleMode ? (l==='fr'?'Pointage':'Let the dough rise') : t('stepTitles.bulkFerm')}
        passive wait time={schedule.bulkFermStart} duration={schedule.bulkFermHours} exactTime={batchTimes} noteClosedOnly overviewNote={<>{schedule.availabilityActions?.filter(a=>a.id.startsWith('fold-')).slice().sort((a,b)=>+a.at-+b.at).map(a=><span key={a.id} style={{display:'block'}}>{foldActionLabel(a.id, l, schedule.mixingBatches)} · {batchTimes ? formatTime(a.at,_fmtLocale) : formatPlanTime(a.at,_fmtLocale)}{doneFolds.has(a.id) ? (l==='fr'?' · fait':' · done') : ''}</span>)}
          {/* Round 56 (owner, Bangkok at 29 °C): while the rise is under way its readiness cue is in front of the baker on the
              closed row (the open card keeps it in its place); before and after the rise it stays inside the card. */}
          {riseUnderWay && <span data-rise-ready style={{display:'block',color:D.char,marginTop:4}}>{riseReadyCue}</span>}</>} accent={D.terra}>
        {/* Round 52 (1): each fold is ticked on its own, at the top of the open rise card (as "Step done" on an action). */}
        {/* Round 65 (review 25): the folds are one timed checklist, a row each, with the cue that is that fold's own; the
            technique is said once under "What to do". Ticks stay per fold (independent completion). */}
        {/* Round 82: in the direct guide each fold is a page of its own (this card, named by the fold): its one control,
            "Fold done" / « Rabat fait », and its cue; the rise's instructions on the first fold page only. */}
        {foldTicks.length > 0 && (!riseFoldPages ? <div data-fold-ticks role="group" aria-label={l==='fr'?'Rabats':'Folds'} style={{display:'flex',flexDirection:'column',gap:8,margin:'-4px 0 12px'}}>
          {foldTicks.map(f => { const done = doneFolds.has(f.id);
            return <label key={f.id} data-fold-tick={f.id} data-fold-done={done || undefined} className="bh-step-done" style={{display:'inline-flex',alignItems:'center',gap:10,fontSize:15,fontWeight:600,minHeight:44,padding:'0 14px',border:`1.5px solid ${done ? D.sage : D.border}`,borderRadius:12,background:'var(--card, #fff)',color:D.char,cursor:'pointer',scrollMarginTop:140}}>
              {!guidePreview && <input type="checkbox" checked={done} onChange={() => toggleFold(f.id)} style={{width:22,height:22,margin:0,accentColor:D.terra}}/>}
              <span><span style={{color:D.terra,fontVariantNumeric:'tabular-nums'}}>{formatClock(new Date(batchTimes ? f.at : Math.round(f.at / 900000) * 900000), _fmtLocale)}</span> · {f.title}{foldCue(f.id) && <span data-fold-cue style={{display:'block',fontSize:14,fontWeight:400,color:D.ash}}>{foldCue(f.id)}</span>}</span>
            </label>; })}
        </div> : readFold && (() => { const f = foldTicks.find(x => x.id === readFold.id); if (!f) return null; const done = doneFolds.has(f.id);
          return <div data-fold-ticks style={{margin:'-4px 0 12px'}}>
            {/* Round 110 (2.8): a fold page after the first says how to fold, then its cue, as sentences (it showed the cue alone, a
                lowercase fragment: "dough should feel more cohesive and resist tearing"). The first fold page carries the rise's own how-to. */}
            {/* Round 160 (Priyanka: batch 1's page gave only the batches' timing, batch 2's nothing): every fold page says how to fold. */}
            {!foldCue(f.id) && !readFold.first && <p data-fold-how className="bh-guide-text" style={{margin:'0 0 10px',color:D.char}}>{(v => v.charAt(0).toUpperCase() + v.slice(1) + (/[.!?]$/.test(v) ? '' : '.'))(usEnglish((t.raw('bulk.set1') as { note: string }).note.trim(), l))}</p>}
            {foldCue(f.id) && <p data-fold-cue className="bh-guide-text" style={{margin:'0 0 10px',color:D.char}}>{readFold.first ? foldCue(f.id) : [(t.raw('bulk.set1') as { note: string }).note, foldCue(f.id)!].map(x => { const v = usEnglish(x.trim(), l); return v.charAt(0).toUpperCase() + v.slice(1) + (/[.!?]$/.test(v) ? '' : '.'); }).join(' ')}</p>}
            {/* Round 104: a fold forgotten (more than 15 minutes late, the rise still under way) gets one line. */}
            {!done && !guidePreview && riseUnderWay && clockNow() - f.at > RECORDED_ON_PLAN_MS && foldActions.some(x => x.id === f.id) && <p data-fold-late style={{margin:'0 0 10px',fontSize:17,lineHeight:1.4,color:D.ash}}>{l === 'fr' ? 'Sautez-le, ou faites-le maintenant.' : 'Skip it, or do it now.'}</p>}
            {foldControl(f.id, false)}
          </div>; })())}
        {(!riseFoldPages || readFold?.first) && <>

        <Section icon="" title={t('sectionTitles.whatToDo')}>
          {breadProtocol ? <Steps items={[
            ...(riseSetupOnMix ? [] : riseSetupItems),
          ]} /> : isRye ? (riseSetupOnMix ? null : <Steps items={riseSetupItems} />) : <Steps items={[
            // Round 82: the set-up (container, level mark) is on the mix's page in the direct guide (`riseSetupItems`).
            ...(riseSetupOnMix ? [] : riseSetupItems),
            // Several batches: the first fold waits until the last batch is mixed.
            ...(batchFirstFoldShown && !riseFoldPages
              ? [{ bold: l === 'fr' ? `Premier rabat ${firstBatchFoldMinutes(schedule)[0]} min après la fin de la première pétrissée` : `First fold ${firstBatchFoldMinutes(schedule)[0]} min after the first batch is mixed`, note: l === 'fr' ? 'une fois toutes les pétrissées faites ; suivez les horaires du planning' : 'once every batch is mixed; follow the times in the plan' }]
              : []),
            // With the batch line above, its first fold replaces the generic first set.
            ...(noFolds ? [{ bold: l === 'fr' ? 'Couvrez bien, sans rabats' : 'Cover tightly, no folds', note: l === 'fr' ? 'cette pâte ferme se détend toute seule' : 'this firm dough relaxes on its own' }] : (foldsAsChecklist && !batchFirstFoldShown) || (riseFoldPages && batchFirstFoldShown)
              // Round 82: on a fold's own page there is no list of times above: "One set of stretch & folds".
              ? [{ bold: riseFoldPages ? (l === 'fr' ? 'Une série de rabats' : 'One set of stretch & folds') : l === 'fr' ? 'À chaque heure de la liste : une série de rabats' : 'At each time above: one set of stretch & folds', note: (t.raw('bulk.set1') as { note: string }).note }]
              : scheduledFoldMinutes(schedule.bulkFermHours, styleKey).length
              ? scheduledFoldMinutes(schedule.bulkFermHours, styleKey).filter((_, index) => !(index === 0 && batchFirstFoldShown)).map(minutes =>
                  (minutes === 15
                    // The one set of a short rise reads as its clock time and says how to do it, in one line
                    // (20 Nov 2026 round 6, Wei Ling: "After 15 min" from when, and how do I fold?).
                    ? { bold: l === 'fr' ? `${formatPlanClock(new Date(+schedule.bulkFermStart + 15 * 60000), _fmtLocale)} — une série de rabats` : `${formatPlanClock(new Date(+schedule.bulkFermStart + 15 * 60000), _fmtLocale)} — one set of stretch & folds`,
                      note: l === 'fr'
                        ? `main mouillée, soulevez un côté de la pâte, étirez-le et rabattez-le sur le centre ; tournez le bol et répétez sur les quatre côtés, puis couvrez${schedule.coldRetardStart ? '' : ' jusqu’au façonnage'}`
                        : `with a wet hand, lift one side of the dough, stretch it up and fold it over the middle; turn the bowl and repeat on all four sides, then cover${schedule.coldRetardStart ? '' : ' until shaping'}` }
                    : (() => {
                      const set = t.raw(minutes === 15 ? 'bulk.setShort' : `bulk.set${minutes / 30}`) as { bold: string; note: string };
                      // A planned fold reads as its clock time, as on the summary.
                      const at = minutes === 15 ? undefined : schedule.availabilityActions?.find(a => a.id === `fold-${minutes / 30}`)?.at;
                      if (!at) return set;
                      const final = minutes / 30 === 4;
                      return { ...set, bold: `${formatPlanClock(new Date(at), l)} — ${l === 'fr' ? (final ? 'pli final' : 'rabat') : (final ? 'final fold' : 'stretch & fold')}` };
                    })()))
              // "Straight into the fridge" only when the plan has a cold stage.
              : schedule.coldRetardStart ? [t.raw('bulk.setVeryShort') as { bold: string; note: string }] : []),
          ]} />}
        </Section>

        {/* Round 82: with fold pages the readiness sign moves to the page of the action that ends the rise. */}
        {!riseReadyMoved && <><p style={{fontSize:17,lineHeight:1.4}}>{/* Round 26 (H6): the short room-temperature rise before the fridge is judged by what it looks like now
          ("Smooth; it rises in the fridge" was shown on the room-temperature rise). */}
          {riseReadyCue}</p>
        {confNote('warm') ?? confNote('cool')}</>}

        {!breadProtocol && <StepExtras
          tips={<>
            {/* Round 84 (D3, owner): the end of the rise has one cue, on the action that ends it; no volume target here. The
                flour-strength line stays for a weak or strong flour (flour round, 21 Nov 2026). */}
            {isSourdough && !shortColdBulk && (recipe?.blendProfile?.fermToleranceMultiplier ?? 1) < 0.85 && <p style={{ margin: '8px 0' }}>{(rootT.raw('recipeOutput.bulkCues.weak') as string[])[4]}</p>}
            <Section icon={null} title={t('sectionTitles.pitfalls')}>
              <Bullets items={isRye ? [
                l === 'fr' ? 'Pétrir ou rabattre une pâte de seigle la rend plus collante, pas plus forte : laissez-la reposer.' : 'Kneading or folding rye dough makes it stickier, not stronger: leave it to rest.',
                l === 'fr' ? 'Attendre qu’elle double : une pâte de seigle s’affaisse avant d’y arriver. Fiez-vous aux fissures.' : 'Waiting for it to double: rye dough sags before it gets there. Go by the cracks.',
                ...(kitchenTemp < 26 ? [l === 'fr' ? `Au-dessus de ${tempC(26, u, 'fr')}, le pointage accélère. Gardez la pâte à la température de la cuisine, loin d’une source de chaleur.` : `A spot warmer than ${tempC(26, u)} speeds the rise: keep the dough at kitchen temperature, away from heat`] : []),
              ] : [
                // Round 84 (D4): the fold instruction says "with a wet hand" for every dough, oiled pan doughs included (their
                // pan step presses with oiled fingertips): no hands tip that contradicts it. A wet dough's line names its
                // hydration only when the dough is the recipe's (no reserve water the baker may leave out).
                ...(hydration >= 75 && oil === 0 ? [
                  hydNumber
                    ? (l === 'fr' ? `${hydFr}, une pâte collante est normale. Mouillez vos mains avant chaque rabat et travaillez rapidement, sans ajouter de farine.` : `${hydEn}, sticky is expected. Wet your hands before every fold and work quickly, without adding flour.`)
                    : (l === 'fr' ? 'Avec autant d’eau dans la pâte, une pâte collante est normale. Mouillez vos mains avant chaque rabat et travaillez rapidement, sans ajouter de farine.' : 'With a dough this wet, sticky is expected. Wet your hands before every fold and work quickly, without adding flour.'),
                ] : []),
                // Advice to find a cooler spot only helps when the kitchen itself is cooler.
                ...(kitchenTemp < 26 ? [l === 'fr' ? `Au-dessus de ${tempC(26, u, 'fr')}, le pointage accélère. Gardez la pâte à la température de la cuisine, loin d’une source de chaleur.` : `A spot warmer than ${tempC(26, u)} speeds the rise and flattens the flavour: keep the dough at kitchen temperature, away from heat`] : []),
                // Round 84 (D3): no diagnosis from the rise alone (the "over 75 %" and "under 30 %" lines), and no "skip the folds"
                // on a fold's own page.
              ]} />
            </Section>
          </>}
          visuals={styleKey !== 'pain_seigle' && (hydration > 70 || mixerType === 'no_knead') ? <StepVisual kind="fold" locale={l} /> : undefined}
          faqKey="bulk"
          coachStepId="bulk"
          coachTitle={t('stepTitles.bulkFerm')}
          recipeContext={maestroRecipeContext}
          styleKey={styleKey} kitchenTemp={kitchenTemp} prefermentType={prefermentType} locale={locale ?? 'en'} ovenType={ovenType}
        />}
        {breadProtocol && styleKey !== 'pain_seigle' && (hydration > 70 || mixerType === 'no_knead') && <StepExtras tips={null} visuals={<StepVisual kind="fold" locale={l} />} coachTitle={t('stepTitles.bulkFerm')} coachStepId="bulk" styleKey={styleKey} kitchenTemp={kitchenTemp} locale={l} recipeContext={maestroRecipeContext} />}
        </>}
      </StepCard>}

      {/* ── STEP: Cold Retard 1 ──────────────────────── */}
      {hasCold && schedule.coldRetard1Start && schedule.coldRetard1End && (
        <StepCard number={n()} {...sc()} icon={<IconCold />}
          title={isTwoPhase ? t('stepTitles.coldRetardWhole') : t('stepTitles.coldRetard')}
          passive action time={schedule.coldRetard1Start}
          duration={(schedule.coldRetard1End.getTime() - schedule.coldRetard1Start.getTime()) / 3600000}
          accent="#6A7FA8">

          <Section icon="" title={t('sectionTitles.whatToDo')}>
            {breadProtocol ? <Steps items={[
              {bold:l === 'fr' ? 'Couvrez le récipient en laissant de la place à la pâte pour gonfler, puis placez-le au réfrigérateur.' : 'Cover the container, leaving room for expansion, then refrigerate.',note:''},
              {bold:l === 'fr' ? 'Suivez l’horaire prévu et vérifiez la pâte avant de la façonner.' : 'Follow the planned time and check the dough before shaping.',note: l==='fr'?'Le froid ralentit la fermentation et raffermit la pâte avant le façonnage.':'Chilling slows the rise and firms the dough for shaping.'},
            ]} /> : <Steps items={[
              ...(t.raw('coldRetard.steps') as { bold: string; note: string }[]).slice(0, 2),
              { bold: `${_isFr ? 'Alarme à régler : ' : 'Set an alarm: '}${formatPlanTime(schedule.divideBallTime ?? schedule.coldRetard1End, _fmtLocale)} — ${isBread
                  ? (_isFr ? 'division et façonnage' : 'divide and shape')
                  : panGuide ? (_isFr ? 'division et façonnage' : 'divide and shape') : (_isFr ? 'division et boulage' : 'divide into balls')}`,
                note: '' },
              (t.raw('coldRetard.steps') as { bold: string; note: string }[])[2],
            ]} />}
          </Section>

          {!breadProtocol && <StepExtras
            tips={<>
              {/* Round 84: "domed, with bubbles" is the readiness line above; "stiff from the fridge" goes to the shaping page;
                  covering is instruction 1; the cold time is the plan's. */}
              <Section icon="" title={t('sectionTitles.whatToExpect')}>
                <Bullets items={[(t.raw('coldRetard.watchFor') as string[])[0]]} />
              </Section>
              <Section icon={null} title={t('sectionTitles.pitfalls')}>
                <Bullets items={[
                  l === 'fr'
                    ? `Frigo au-dessus de ${tempC(8, u, 'fr')} : la pâte fermente trop pendant le repos — vérifiez sa température`
                    : `Fridge temperature above ${tempC(8, u)}: dough over-ferments during the fridge rest — check your fridge`,
                ]} />
              </Section>
            </>}
            links={changingPlanLink}
            coachTitle={isTwoPhase ? t('stepTitles.coldRetardWhole') : t('stepTitles.coldRetard')}
            recipeContext={maestroRecipeContext}
            styleKey={styleKey} kitchenTemp={kitchenTemp} prefermentType={prefermentType} locale={locale ?? 'en'} ovenType={ovenType}
          />}
        </StepCard>
      )}

      {/* ── STEP: Divide & Shape (bread) / Divide & Ball (pizza) ── */}
      {schedule.divideBallTime && (
        <StepCard photo={stepPhoto('shape', photoFacts)} number={n()} {...sc()} icon={<IconDivide />}
          title={panGuide ? panGuide.title[l] : trayShapeTitle(styleKey, numItems, l === 'fr') ?? (ROLL_LATE_BREADS.has(styleKey) ? (l === 'fr' ? 'Diviser et bouler' : 'Divide and round') : isBread ? (numItems===1 ? (l==='fr'?`Façonner ${breadNoun}`:(styleKey === 'brioche' ? 'Shape the brioche' : 'Shape the loaf')) : t('stepTitles.divideShape')) : bulkExit && +schedule.divideBallTime - +bulkExit <= 5 * 60000 ? (l === 'fr' ? 'Sortir la pâte et façonner les pâtons' : 'Take the dough out and shape the balls') /* round 55 (Bangkok): named by its take-out (A5) */ : t('stepTitles.divideBall'))}
          time={schedule.divideBallTime} duration={divideMin / 60} accent="#8A6A4A">
          {styleKey === 'focaccia' && recipe?.totalDough ? (() => { const tray = focacciaTray(recipe.totalDough / Math.max(1, numItems), recipe.oil ?? 0, l === 'fr');
            return <p data-tray-size style={{ margin: '0 0 8px', fontSize: 15, color: 'var(--char)' }}>{tray}</p>; })() : null}

          <StepsLeadCtx.Provider value={shapeAfterFridgeLead}>
          <Section icon="" title={t('sectionTitles.whatToDo')}>
            {breadProtocol ? <Steps items={[...(styleKey === 'focaccia' && numItems > 1 && recipe?.totalDough ? [{ bold: l === 'fr' ? `Divisez la pâte en ${numItems}, ${displayWeight(Math.round(pieceWeight / 5) * 5, u, l)} par plaque.` : `Divide the dough in ${numItems}, ${displayWeight(Math.round(pieceWeight / 5) * 5, u, l)} for each tray.`, note: '' }] : []), ...profileSteps(numItems===1 && breadProtocol.singleShape ? [breadProtocol.singleShape[l]] : breadProtocol.shaping[l]), ...counterWait]} /> : isBread ? (
              <Steps items={isFougasse ? [
                ...(numItems>1 ? [{ bold: l === 'fr' ? `Divisez la pâte en ${numItems} pâtons de même poids${recipe?.totalDough ? `, ${displayWeight(Math.round(pieceWeight / 5) * 5, u, l)} chacun` : ''}.` : `Divide the dough into ${numItems} equal pieces${recipe?.totalDough ? `, ${displayWeight(Math.round(pieceWeight / 5) * 5, u, l)} each` : ''}.`, note: (t.raw('divide.fougasse.steps') as { bold: string; note: string }[])[0].note }] : []),
                ...(t.raw('divide.fougasse.steps') as { bold: string; note: string }[]).slice(1),
              ] : isBaguette ? [
                ...(numItems>1 ? [{ bold: l === 'fr' ? `Divisez la pâte en ${numItems} pâtons de même poids${recipe?.totalDough ? `, ${displayWeight(Math.round(pieceWeight / 5) * 5, u, l)} chacun` : ''}.` : `Divide the dough into ${numItems} equal pieces${recipe?.totalDough ? `, ${displayWeight(Math.round(pieceWeight / 5) * 5, u, l)} each` : ''}.`, note: (t.raw('divide.baguette.steps') as { bold: string; note: string }[])[0].note }] : []),
                // Round 113: the 30-minute step holds a 15-minute rest (King Arthur's shortest); a plan kept at 15 says when only.
                ...(t.raw('divide.baguette.steps') as { bold: string; note: string }[]).slice(1).map((step, i) =>
                  i === 1 && divideMin >= 30 ? { ...step, bold: l === 'fr' ? 'Couvrez et laissez reposer 15\u00a0min, jusqu’à ce que les pâtons ne se rétractent plus' : 'Cover and rest 15 min, until the pieces no longer spring back' } : step),
                ...shapeCover(isTwoPhase),
              ] : isRye ? [
                ...(numItems>1 ? [{ bold: l === 'fr' ? `Divisez la pâte en ${numItems} pâtons de même poids${recipe?.totalDough ? `, ${displayWeight(Math.round(pieceWeight / 5) * 5, u, l)} chacun` : ''}.` : `Divide the dough into ${numItems} equal pieces${recipe?.totalDough ? `, ${displayWeight(Math.round(pieceWeight / 5) * 5, u, l)} each` : ''}.`, note: (t.raw('divide.loafTin.steps') as { bold: string; note: string }[])[0].note }] : []),
                l === 'fr'
                  ? { bold: 'Mouillez vos mains et le plan de travail, puis formez un boudin', note: 'travaillez la pâte peu : le seigle n’a pas besoin de tension' }
                  : { bold: 'Wet your hands and the bench, then form the dough into a log', note: 'handle it briefly: rye needs no surface tension' },
                l === 'fr'
                  ? { bold: 'Posez-le dans un moule graissé et lissez le dessus d’une main mouillée', note: loafTin(styleKey, pieceWeight) ? `environ ${loafTin(styleKey, pieceWeight)}, rempli aux deux tiers` : 'le moule rempli aux deux tiers environ' }
                  : { bold: 'Lay it in a greased tin and smooth the top with a wet hand', note: loafTin(styleKey, pieceWeight, weightUnits(u) === 'imperial') ? `about ${loafTin(styleKey, pieceWeight, weightUnits(u) === 'imperial')}, about two-thirds full` : 'the tin about two-thirds full' },
                t.raw('divide.coverRT') as { bold: string; note: string },
              ] : isLoafTin ? [
                ...(numItems>1 ? [{ bold: l === 'fr' ? `Divisez la pâte en ${numItems} pâtons de même poids${recipe?.totalDough ? `, ${displayWeight(Math.round(pieceWeight / 5) * 5, u, l)} chacun` : ''}.` : `Divide the dough into ${numItems} equal pieces${recipe?.totalDough ? `, ${displayWeight(Math.round(pieceWeight / 5) * 5, u, l)} each` : ''}.`, note: (t.raw('divide.loafTin.steps') as { bold: string; note: string }[])[0].note }] : []),
                ...(t.raw('divide.loafTin.steps') as { bold: string; note: string }[]).slice(1),
                ...shapeCover(isTwoPhase),
              ] : [
                // Boule / pain campagne / pain levain / sourdough
                ...(numItems>1 ? [{ bold: l === 'fr' ? `Divisez la pâte en ${numItems} pâtons de même poids${recipe?.totalDough ? `, ${displayWeight(Math.round(pieceWeight / 5) * 5, u, l)} chacun` : ''}.` : `Divide the dough into ${numItems} equal pieces${recipe?.totalDough ? `, ${displayWeight(Math.round(pieceWeight / 5) * 5, u, l)} each` : ''}.`, note: (t.raw('divide.boule.steps') as { bold: string; note: string }[])[0].note }] : []),
                // Round 145: the country loaves' 30-minute step holds a 20-minute rest (Modernist Bread); a plan kept at 15 says when only.
                ...(t.raw('divide.boule.steps') as { bold: string; note: string }[]).slice(1).map((step, i) =>
                  i === 0 && divideMin >= 30 ? { ...step, note: l === 'fr' ? 'le pli en dessous, puis laissez reposer 20\u00a0min à couvert' : 'fold the edges to the centre, flip it seam down, then rest 20 min, covered' } : step),
                ...shapeCover(isTwoPhase),
              ]} />
            ) : panGuide ? <Steps items={panGuide.shaping[l]} /> : (
              <>
                <Steps items={[
                  { bold: l === 'fr' ? `${measure === 'noScale' ? 'Divisez la pâte' : 'Pesez la pâte puis divisez-la'} en ${numItems} pâtons de même poids${recipe?.totalDough ? ` (${displayWeight(Math.round(pieceWeightG(recipe.totalDough, numItems, recipe.wastePct)),u,l)} chacun ; le reste est pour le bol)` : ''}` : `${measure === 'noScale' ? 'Divide the dough' : 'Weigh dough and divide'} into ${numItems} equal pieces${recipe?.totalDough ? ` (${displayWeight(Math.round(pieceWeightG(recipe.totalDough, numItems, recipe.wastePct)),u,l)} each; the rest is for the bowl)` : ''}`, note: measure === 'noScale' ? '' : (t.raw('divide.pizza.steps') as { bold: string; note: string }[])[0].note },
                  // Round 117 (Sofia, 10 balls): half the balls come out first, so they go to the fridge in two boxes.
                  ...(t.raw('divide.pizza.steps') as { bold: string; note: string }[]).slice(1).map((step, i, all) => i === all.length - 1 && ballsWait?.staggerMin != null
                    ? { ...step, bold: l === 'fr' ? 'Répartissez les boules dans deux boîtes fermées ou sur deux plaques farinées' : 'Split the balls between two covered containers or floured trays', note: l === 'fr' ? 'vous en sortirez la moitié d’abord' : 'half come out first' } : step),
                  ...shapeCover(isTwoPhase),
                ]} />
              </>
            )}
          </Section>
          </StepsLeadCtx.Provider>
          {riseLater && !riseWait && !guidePreview && !(String(+schedule.divideBallTime) in tickedAt) && Date.now() >= +schedule.divideBallTime - 15 * 60000 && Date.now() < riseLater - 15 * 60000 && <button type="button" data-rise-wait className="bh-act"
            onClick={() => keepTicks({ ...tickedAt, [riseWaitKey(+schedule.divideBallTime)]: Date.now() })}>{l === 'fr' ? `La laisser lever jusqu’à ${formatPlanClock(new Date(riseLater), _fmtLocale)}` : `Leave it out until ${formatPlanClock(new Date(riseLater), _fmtLocale)}`}</button>}

          {!breadProtocol && <StepExtras
            tips={<>
              {/* Round 84: moved from the fridge page, where the dough comes out. */}
              {bulkExit && !breadProtocol && <p data-cold-stiff style={{ margin: '4px 0 8px' }}>{(t.raw('coldRetard.watchFor') as string[])[2]}</p>}
              <Section icon="" title={isBread || panGuide ? t('sectionTitles.watchFor') : t('sectionTitles.watchForBall')}>
                <Bullets items={panGuide ? panGuide.shapingWatchFor[l] : isFougasse
                  ? (t.raw('divide.fougasse.watchFor') as string[])
                  : isBaguette
                  // Round 84: the poke sign is the Bake page's "Before baking".
                  ? (t.raw('divide.baguette.watchFor') as string[]).slice(0, 2)
                  : isRye
                  ? (l === 'fr' ? ['Une surface lisse et humide ; elle se fissurera pendant l’apprêt', 'La pâte remplit environ les deux tiers du moule'] : ['A smooth, damp surface; it will crack as the loaf proofs', 'The dough fills about two-thirds of the tin'])
                  : isLoafTin
                  ? (t.raw('divide.loafTin.watchFor') as string[])
                  : isBread
                  ? (t.raw('divide.boule.watchFor') as string[])
                  : [
                    ...(t.raw('divide.pizza.watchFor') as string[]),
                    ...(kitchenTemp >= 26 ? [l === 'fr'
                      ? `À ${displayTemp(kitchenTemp, u, l)}, façonnez sans attendre : la pâte continue de lever pendant que vous travaillez`
                      : `At ${displayTemp(kitchenTemp, u, l)}, shape without pausing: the dough keeps rising while you work`] : []),
                  ]
                } />
              </Section>
              <Section icon={null} title={t('sectionTitles.pitfalls')}>
                <Bullets items={panGuide ? panGuide.shapingPitfalls[l] : isFougasse
                  ? (t.raw('divide.fougasse.pitfalls') as string[])
                  : isBaguette
                  // Round 84: "do not degas" and the bench rest are the instructions.
                  ? [(t.raw('divide.baguette.pitfalls') as string[])[0]]
                  : isRye
                  ? (l === 'fr' ? ['De la farine sur le plan de travail marque la mie de seigle : utilisez de l’eau', 'Graissez bien le moule : le seigle colle'] : ['Flour on the bench streaks a rye crumb: use water instead', 'Grease the tin well: rye sticks'])
                  : isLoafTin
                  ? (t.raw('divide.loafTin.pitfalls') as string[])
                  : isBread ? [
                    ...(hydration >= 70 ? [
                      oil > 0
                        ? (l === 'fr' ? `${hydFr}, huilez légèrement vos mains pour façonner cette pâte enrichie.` : `${oilEn}: use lightly oiled hands for shaping — fat in the dough means oil is a better barrier than water`)
                        : hydration >= 75
                        ? (l === 'fr' ? `${hydNumber ? hydFr : 'Avec autant d’eau dans la pâte'}, une pâte collante est normale. Mouillez vos mains et utilisez une corne pour soulever les pâtons. Travaillez rapidement sans ajouter de farine.` : `${hydNumber ? hydEn : 'With a dough this wet'}, sticky is normal. Wet your hands and use a bench scraper to lift the dough. Work quickly, without adding flour.`)
                        : (l === 'fr' ? `À cette hydratation, mouillez vos mains avant de toucher la pâte pour limiter l’adhérence. Évitez d’ajouter de la farine.` : `Wet hands prevent sticking at this hydration. Keep a small bowl of water nearby and dip your hands before each touch. Avoid bench flour — it hydrates instantly and makes things worse.`),
                    ] : []),
                    // Round 84: bench flour and the bench rest are the shaping instructions.
                    (t.raw('divide.boule.pitfalls') as string[])[2],
                  ] : [
                    // Round 84: "unfloured surface" is instruction 3 and tearing is the answer below.
                    ...(kitchenTemp >= 30 ? [l === 'fr'
                      ? `Dans une cuisine à ${displayTemp(kitchenTemp, u, l)}, mettez vite les pâtons en bac : ils lèvent très rapidement`
                      : `In a kitchen at ${displayTemp(kitchenTemp, u, l)}, get the balls into their boxes quickly: they rise very fast`] : []),
                  ]
                } />
              </Section>
              <div style={{ marginTop: '8px' }}>
                <LearnLink term="shape_check" label={l === 'fr' ? 'Vérifier ma forme' : 'Check your shape'} onOpen={setLearnTerm} showSparkle={true} />
              </div>
            </>}
            faqKey="divide"
            // Round 84 (D2): the weight answer from this bake's piece weight; none for a single loaf; the skin answer where the
            // dough comes out of a fridge rest to be shaped.
            faqOverride={[
              GUIDE_FAQ.divide[0],
              ...(numItems > 1 && recipe?.totalDough ? [pieceWeightAnswer(GUIDE_FAQ.divide[1].q, pieceWeightG(recipe.totalDough, numItems, recipe.wastePct), !isBread && !panGuide, u !== 'imperial', (g, fr) => displayWeight(g, u, fr ? 'fr' : 'en'))] : []),
              GUIDE_FAQ.divide[2],
              ...(bulkExit ? [GUIDE_FAQ.cold[0]] : []),
            ]}
            coachStepId="shape"
            coachTitle={panGuide ? panGuide.title[l] : trayShapeTitle(styleKey, numItems, l === 'fr') ?? (isBread ? (numItems===1 ? (l==='fr'?`Façonner ${breadNoun}`:(styleKey === 'brioche' ? 'Shape the brioche' : 'Shape the loaf')) : t('stepTitles.divideShape')) : t('stepTitles.divideBall'))}
            recipeContext={maestroRecipeContext}
            styleKey={styleKey} kitchenTemp={kitchenTemp} prefermentType={prefermentType} locale={locale ?? 'en'} ovenType={ovenType}
          />}
        </StepCard>
      )}

      {/* ── STEP: Cold Retard 2 (two-phase) ─────────── */}
      {isTwoPhase && schedule.coldRetard2Start && schedule.coldRetard2End &&
        (schedule.coldRetard2End.getTime() - schedule.coldRetard2Start.getTime()) > 0 && (
        <StepCard photo={stepPhoto('fridgeBalls', photoFacts)} number={n()} {...sc()} icon={<IconCold />}
          title={isBread ? t('stepTitles.coldProof') : t('stepTitles.coldRetardBalls')}
          passive action time={schedule.coldRetard2Start}
          duration={(schedule.coldRetard2End.getTime() - +(schedule.recorded?.chilledAt ?? schedule.coldRetard2Start)) / 3600000}
          accent="#6A7FA8">

          <Section icon="" title={t('sectionTitles.whatToDo')}>
            <Steps items={[
              // Round 55 (Sydney): a focaccia is a tray, never a loaf "on its support".
              ...(styleKey === 'focaccia' ? [{bold:l === 'fr' ? 'Couvrez la plaque et placez-la au réfrigérateur.' : 'Cover the tray and put it in the fridge.',note:''}]
                : isBread ? [{bold:l === 'fr' ? 'Couvrez la pâte façonnée sans l’écraser et placez-la au réfrigérateur sur son support.' : 'Cover the shaped dough without pressing it down and refrigerate on its support.',note:''}] : panGuide ? [{ bold: l === 'fr' ? `Couvrez ${styleKey === 'pan' ? (numItems === 1 ? 'le moule et mettez-le' : 'les moules et mettez-les') : (numItems === 1 ? 'la plaque et mettez-la' : 'les plaques et mettez-les')} au frigo.` : `Cover the ${styleKey === 'pan' ? 'pan' : 'tray'}${numItems === 1 ? ' and put it' : 's and put them'} in the fridge.`, note: '' }] : t.raw('coldBalls.steps') as { bold: string; note: string }[]),
              // The alarm with its time and what it is for, in one line (20 Nov 2026 round 6, Priya: "Set your alarm
              // for warmup time — see schedule"). A take-out at the preheat says both.
              ...(() => {
                const outAt = schedule.rtWarmupStart ?? schedule.coldRetard2End;
                if (!outAt) return [];
                const withPreheat = !!schedule.preheatStart && +outAt >= +schedule.preheatStart - 60000;
                const thing = styleKey === 'focaccia' ? (_isFr ? 'la plaque' : 'the tray') : _isFr ? (isBread && numItems === 1 ? 'le pâton' : 'les pâtons') : (isBread && numItems === 1 ? 'the loaf' : 'the dough');
                const what = _isFr
                  ? (withPreheat ? `sortez ${thing} et préchauffez le four` : `sortez ${thing} du réfrigérateur`)
                  : (withPreheat ? `take out ${thing} and preheat` : `take ${thing} out of the fridge`);
                return [{ bold: `${_isFr ? 'Alarme à régler : ' : 'Set an alarm: '}${formatPlanTime(outAt, _fmtLocale)} — ${what}`, note: '' }];
              })(),
            ]} />
          </Section>

          {/* Round 84: what the balls do in the fridge is judged at take-out (moved there); the planning questions are on How
              it works, one link away. */}
          {!isBread && <StepExtras
            tips={null}
            links={changingPlanLink}
            coachTitle={isBread ? t('stepTitles.coldProof') : t('stepTitles.coldRetardBalls')}
            recipeContext={maestroRecipeContext}
            styleKey={styleKey} kitchenTemp={kitchenTemp} prefermentType={prefermentType} locale={locale ?? 'en'} ovenType={ovenType}
          />}
        </StepCard>
      )}

      {!proofTakesOut && chillOut()}
      {/* ── STEP: Final Proof (merged warmup + proof for cold-retard styles) */}
      {(schedule.finalProofHours > 0 || schedule.restRtHours > 0 || schedule.rtWarmupStart) && (
        <StepCard photo={hasCold && isTwoPhase ? stepPhoto('takeOut', photoFacts) : null} number={n()} {...sc()} icon={<IconProof />} title={ROLL_LATE_BREADS.has(styleKey) ? (l === 'fr' ? 'Détendre les pâtons, couverts' : 'Relax the portions, covered') : styleKey === 'focaccia' && hasCold && isTwoPhase ? (l === 'fr' ? 'Sortir la plaque du réfrigérateur' : 'Take the tray out of the fridge') : shapedOutAtPreheat || (isBread && isTwoPhase && (!breadProtocol || tinTakesOut)) ? (numItems === 1 ? (l === 'fr' ? 'Sortir le pâton du réfrigérateur' : 'Take the shaped loaf out of the fridge') : (l === 'fr' ? 'Sortir les pâtons du réfrigérateur' : 'Take the shaped dough out of the fridge'))
            // A step that starts with a fridge exit is named by that action, in the bar, the list and the home rows
            // (20 Nov 2026 round 6, Maya and Thomas: "Next: Let the shaped dough rise" / "Apprêt 7h00" hid the take-out).
            : !isBread && isTwoPhase ? (panGuide ? (l === 'fr' ? `Sortir ${styleKey === 'pan' ? (numItems === 1 ? 'le moule' : 'les moules') : (numItems === 1 ? 'la plaque' : 'les plaques')} du réfrigérateur` : `Take the ${styleKey === 'pan' ? 'pan' : 'tray'}${numItems === 1 ? '' : 's'} out of the fridge`) : l === 'fr' ? 'Sortir les pâtons' : 'Take the dough out of the fridge') : t('stepTitles.finalProof')}
          passive action={hasCold && (proofTakesOut || isTwoPhase)} wait={!proofTakesOut} time={proofFrom ? new Date(proofFrom) : finalProofWindow(schedule, numItems).start}
          duration={proofFrom ? (+schedule.bakeStart - proofFrom) / 3600000 : finalProofWindow(schedule, numItems).hours}
          accent="#7A8C6E">

          {takeOutNote && hasCold && Date.now() <= +(schedule.coldRetard2End ?? schedule.coldRetardEnd ?? Infinity) + 15 * 60000 /* round 144: "it has 1 h 45" for a loaf taken out late */ && !(schedule.divideBallTime && schedule.coldRetardEnd && !schedule.coldRetard2End && +schedule.divideBallTime >= +schedule.coldRetardEnd) /* round 141: out and shaped already, on this very page */ && <p data-short-out style={{margin:'0 0 12px',fontSize:15,color:D.char}}>{takeOutNote}</p>}
          {/* Round 106 (D): until when the balls stay good to stretch; a bake that runs past it staggers the take-out. */}
          {ballsWait && !shapedAfterOut?.now && <p data-balls-wait={ballsWait.staggerMin != null ? 'stagger' : 'use-by'} style={{margin:'0 0 12px',fontSize:15,color:D.char}}>{waitingBallsLine(ballsWait, bakeEnd ? +bakeEnd : null, d => formatClock(d, _fmtLocale), h => formatPlanDuration(h, l === 'fr' ? 'fr' : 'en'), l === 'fr', +schedule.coldRetard2End!)}</p>}
          {/* Round 127 (Grace: 8 balls shaped, 6 pizzas chosen, all 8 on the counter). */}
          {!isBread && bakeCount !== undefined && bakeCount < numItems && <p data-spare-balls style={{margin:'0 0 12px',fontSize:15,color:D.char}}>{l === 'fr' ? `${bakeCount} pizzas choisies\u00a0: laissez ${numItems - bakeCount === 1 ? 'le pâton de trop' : `les ${numItems - bakeCount} pâtons de trop`} au réfrigérateur.` : `${bakeCount} pizzas chosen: leave the ${numItems - bakeCount === 1 ? 'spare ball' : `${numItems - bakeCount} spare balls`} in the fridge.`}</p>}
          {/* Round 52 (2, Edinburgh): a take-out ticked well before its time says when to start checking, one line. */}
          {hasCold && (() => { const planned = +finalProofWindow(schedule, numItems).start, ticked = tickedAt[String(planned)];
            if (!ticked || planned - ticked < 30 * 60000) return null;
            const early = Math.round((planned - ticked) / 900000) * 900000;
            const check = Math.round((pokeAt - early) / 900000) * 900000;
            return <p data-out-early style={{margin:'0 0 12px',fontSize:15,color:D.char}}>{l === 'fr' ? `Sortie ${formatPlanDuration(early / 3600000, 'fr')} plus tôt : vérifiez dès ${formatClock(new Date(check), _fmtLocale)}.` : `Out ${formatPlanDuration(early / 3600000, 'en')} early: start checking from ${formatClock(new Date(check), _fmtLocale)}.`}</p>; })()}
          {schedule.fridgeRemovalArranged && schedule.coldRetard2End && <p style={{fontSize:14,color:D.smoke}}>{formatPlanTime(schedule.coldRetard2End, _fmtLocale)} · {l === 'fr' ? 'Sortie du réfrigérateur prévue' : 'Fridge removal arranged'}</p>}

          <Section icon="" title={t('sectionTitles.whatToDo')}>
            {breadProtocol ? <Steps items={[...(styleKey === 'focaccia' && hasCold && isTwoPhase ? [{ bold: l === 'fr' ? 'Sortez la plaque du réfrigérateur.' : 'Take the tray out of the fridge.', note: '' }] : tinTakesOut ? [{ bold: l === 'fr' ? 'Sortez la pâte façonnée du réfrigérateur.' : 'Take the shaped dough out of the fridge.', note: '' }] : []), ...(proofSplit ? riseCover : profileSteps(breadProtocol.proof[l]))]} /> : isRye ? <Steps items={[
              l === 'fr'
                ? { bold: 'Laissez le pain dans son moule, couvert, à température ambiante', note: 'prêt quand la surface se couvre de fines fissures et que la pâte approche du bord du moule' }
                : { bold: 'Leave the loaf in its tin, covered, at room temperature', note: 'ready when fine cracks cover the surface and the dough nears the rim of the tin' },
              finalRisePreheat,
            ]} /> : bakesFromFridge ? <Steps items={l === 'fr' ? [
              { bold: numItems === 1 ? 'Sortez le pâton du réfrigérateur quand le four commence à chauffer' : oneLoafFirst ? 'Sortez le premier pâton du réfrigérateur quand le four commence à chauffer' : 'Sortez les pâtons du réfrigérateur quand le four commence à chauffer', note: 'ils restent froids : pas d’apprêt à température ambiante' },
              { bold: 'Gardez-les couverts pendant la chauffe', note: 'pas de test du doigt : l’apprêt s’est fait au froid. Grignez-les froids, juste avant d’enfourner' },
            ] : [
              { bold: numItems === 1 ? 'Take the loaf out of the fridge as the oven starts heating' : oneLoafFirst ? 'Take the first loaf out of the fridge as the oven starts heating' : 'Take the loaves out of the fridge as the oven starts heating', note: 'they stay cold: no proof at room temperature' },
              { bold: 'Keep them covered while the oven heats', note: 'no poke test: the cold proof did the work. Score them cold, just before baking' },
            ]} /> : shapedOutAtPreheat && schedule.coldRetard2End ? <Steps items={[
              // Out of the fridge as the oven heats, baked straight after: the plan's own line, not the poke test of a
              // long room-temperature rise (18 Nov 2026 retention round 4, Priya).
              { bold: l === 'fr'
                ? `${formatPlanClock(schedule.coldRetard2End,_fmtLocale)} — sortez ${numItems === 1 ? 'le pâton' : oneLoafFirst ? 'le premier pâton' : 'les pâtons'} du réfrigérateur · préchauffez le four${preheatTo}${ovenType === 'dutch_oven' ? ', cocotte et couvercle dedans' : ''} · enfournez à ${formatPlanClock(schedule.bakeStart,_fmtLocale)}`
                : `${formatPlanClock(schedule.coldRetard2End,_fmtLocale)} — take ${numItems === 1 ? 'the loaf' : oneLoafFirst ? 'the first loaf' : numItems === 2 ? 'both loaves' : 'the loaves'} out of the fridge · preheat the oven${preheatTo}${ovenType === 'dutch_oven' ? ' with the Dutch oven and its lid inside' : ''} · bake at ${formatPlanClock(schedule.bakeStart,_fmtLocale)}`,
                note: l === 'fr' ? 'la pâte reste couverte pendant la chauffe · étape suivante : Cuisson & service' : 'keep the dough covered while the oven heats · next: Baking & serving' },
            ]} /> : <Steps items={[
              /* Round 124 (p5, p7): after "No" to "Balls in the fridge?" there is nothing to take out. */
              ...(isTwoPhase && !(missedFridge?.spell === 2 && notChilled) ? [isBread ? {bold:l==='fr'?'Sortez la pâte façonnée du réfrigérateur.':'Take the shaped dough out of the fridge.',note:laterRoundMin?(l==='fr'?`Tout ne tient pas au four ? Sortez la deuxième fournée ${formatPlanDuration(laterRoundMin/60,_fmtLocale)} plus tard.`:`Won’t all fit in the oven? Take the second round out ${formatPlanDuration(laterRoundMin/60,_fmtLocale)} later.`):''} : panGuide ? { bold: l === 'fr' ? `Sortez ${styleKey === 'pan' ? (numItems === 1 ? 'le moule' : 'les moules') : (numItems === 1 ? 'la plaque' : 'les plaques')} du réfrigérateur.` : `Take the ${styleKey === 'pan' ? 'pan' : 'tray'}${numItems === 1 ? '' : 's'} out of the fridge.`, note: '' } : ballsWait?.staggerMin != null ? { ...(t.raw('finalProof.removeFridge') as { bold: string; note: string }), bold: l === 'fr' ? 'Sortez la moitié des pâtons du frigo' : 'Take half the balls out of the fridge' } /* round 117: as the line above */ : t.raw('finalProof.removeFridge') as { bold: string; note: string }] : []),
              { bold: l === 'fr' ? (isBread && numItems===1 ? 'Laissez le pâton se détendre, couvert' : 'Laissez les pâtons se détendre, couverts') : 'Let the shaped dough relax, covered',
                note: l === 'fr' ? 'à température ambiante, jusqu’à ce que la pâte soit souple et aérée' : 'at room temperature, until relaxed and airy' },
              // "After warmup" only when this step really follows a fridge exit.
              // Round 82: in the direct guide the poke test is the bake's readiness sign, on the bake's page.
              ...(proofSplit ? [] : [finalRisePoke, ...readyEarly]),
              finalRisePreheat,
            ]} />}
          </Section>
          {!proofSplit && ballsReadyPhoto}

          {!breadProtocol && isRye && <StepExtras
            tips={<>
              <Section icon="" title={l === 'fr' ? 'Juger l’apprêt d’un pain de seigle' : 'Judging a rye loaf’s proof'}>
                <Bullets items={l === 'fr' ? [
                  'Peu ou pas de fissures : laissez-lui encore du temps',
                  'Un réseau de fines fissures : enfournez',
                  'Des fissures larges et profondes, un dessus qui s’affaisse : enfournez sans attendre, l’apprêt est dépassé',
                ] : [
                  'Few or no cracks: give it more time',
                  'A network of fine cracks: bake now',
                  'Wide, deep cracks and a sinking top: bake at once, it is past its best',
                ]} />
              </Section>
              <Section icon={null} title={t('sectionTitles.pitfalls')}>
                <Bullets items={[
                  l === 'fr' ? 'Le test du doigt trompe sur une pâte de seigle : elle ne revient pas, même à point. Regardez la surface.' : 'The poke test misleads on rye dough: it does not spring back, even when ready. Watch the surface.',
                  ...(kitchenTemp >= 26 ? [l === 'fr'
                    ? `Dans une cuisine à ${displayTemp(kitchenTemp, u, l)}, l’apprêt avance vite : vérifiez la pâte avant la fin de la durée prévue`
                    : `In a kitchen at ${displayTemp(kitchenTemp, u, l)}, the proof moves quickly: check the dough before the planned time is up`] : []),
                  (t.raw('finalProof.pitfalls') as string[])[2],
                ]} />
              </Section>
            </>}
            faqKey="proof"
            coachStepId="proof"
            coachTitle={t('stepTitles.finalProof')}
            recipeContext={maestroRecipeContext}
            styleKey={styleKey} kitchenTemp={kitchenTemp} prefermentType={prefermentType} locale={locale ?? 'en'} ovenType={ovenType}
          />}
          {/* Out of the fridge straight to the oven: no poke-test tips beside the plan's line (round 4). */}
          {!breadProtocol && !isRye && !shapedOutAtPreheat && <StepExtras
            tips={<>
              {/* Round 84: balls out of the fridge: the reason for the covered rest leads (it was the Why chip), then what to
                  expect from the fridge (moved from the shaping page). */}
              {isTwoPhase && !isBread && <>
                <p data-takeout-reason style={{ margin: '4px 0 8px' }}>{l === 'fr' ? 'Le repos détend le gluten ; une pâte longuement fermentée et souple peut toutefois s’étirer encore fraîche.' : 'Resting relaxes the gluten; a long-fermented, supple dough can still be stretched while cool.'}</p>
                {/* No heading of its own: two lines under the reason (round 84, rendered height). */}
                <Bullets items={[(t.raw('coldBalls.watchFor') as string[])[0], (t.raw('coldBalls.pitfalls') as string[])[0]]} />
              </>}
              {/* Round 84: for bread the proof ends on the Bake page ("Before baking"): its three responses are there. */}
              {!isBread && <Section icon="" title={t('sectionTitles.pokeTest')}>
                <Bullets items={t.raw('finalProof.pokeResponses') as string[]} />
                <div style={{ marginTop: '8px' }}>
                  <LearnLink term="poke_test" label={l === 'fr' ? 'Guide du test du doigt' : 'Full poke test guide'} onOpen={setLearnTerm} showSparkle={true} />
                </div>
              </Section>}
              <Section icon={null} title={t('sectionTitles.pitfalls')}>
                <Bullets items={[
                  // Round 84: forcing a springy dough only for round pizzas (bread is not stretched; the pan step says it);
                  // "go by feel" is the poke instruction; over-proofing is the third response and its answer.
                  ...(!isBread && !panGuide ? [(t.raw('finalProof.pitfalls') as string[])[0]] : []),
                  // No minute figures here: the only proof duration shown is the planned one. Round 112: a hot kitchen's
                  // bread has its own line in the step (`readyEarly`).
                  ...(kitchenTemp >= 26 && !readyEarly.length ? [l === 'fr'
                    ? `Dans une cuisine à ${displayTemp(kitchenTemp, u, l)}, l’apprêt avance vite : vérifiez la pâte avant la fin de la durée prévue`
                    : `In a kitchen at ${displayTemp(kitchenTemp, u, l)}, the proof moves quickly: check the dough before the planned time is up`] : []),
                ]} />
              </Section>
            </>}
            faqKey="proof"
            faqOverride={[...(isTwoPhase && !isBread && !bulkExit ? [GUIDE_FAQ.cold[0]] : []), ...GUIDE_FAQ.proof]}
            coachStepId="proof"
            coachTitle={t('stepTitles.finalProof')}
            recipeContext={maestroRecipeContext}
            styleKey={styleKey} kitchenTemp={kitchenTemp} prefermentType={prefermentType} locale={locale ?? 'en'} ovenType={ovenType}
          />}
        </StepCard>
      )}

      {/* Round 113 (p4 F1, p6 F2): the second half of the balls (`waitingBalls`) is a step of its own: its page, its tick, its
          row in "All steps" and on Home. It was a line of the first take-out, which opened as "Done". */}
      {ballsRest && <StepCard number={n()} {...sc()} icon={<IconProof />} title={ballsRest.title} passive action time={new Date(ballsRest.at)} accent="#7A8C6E">
        <div data-balls-rest><Section icon="" title={t('sectionTitles.whatToDo')}><Steps items={l === 'fr' ? [
          { bold: 'Sortez le reste des pâtons du réfrigérateur.', note: 'couverts, à température ambiante' },
          ...(ovenNow ? [{ bold: 'Allumez aussi le four maintenant.', note: '' }] : []),
          { bold: 'Enfournez d’abord les pâtons sortis en premier.', note: '' },
        ] : [
          { bold: 'Take the rest of the balls out of the fridge.', note: 'covered, at room temperature' },
          ...(ovenNow ? [{ bold: 'Turn the oven on now too.', note: '' }] : []),
          { bold: 'Bake the balls that came out first, first.', note: '' },
        ]} /></Section></div>
      </StepCard>}

      {proofTakesOut && chillOut()}

      {/* ── STEP: Preheat Oven ───────────────────────── */}
      {ROLL_LATE_BREADS.has(styleKey) && schedule.rollStart && <StepCard number={n()} {...sc()} icon={<IconDivide />} title={rollTitle(styleKey, l === 'fr')} time={schedule.rollStart} duration={(+schedule.bakeStart - +schedule.rollStart) / 3600000}>
        <Steps items={[{bold:styleKey === 'pita' ? (l === 'fr' ? 'Étalez les pâtons détendus en disques réguliers de 3 à 4 mm, sans les déchirer ni les piquer : c’est ce qui les fait gonfler.' : 'Roll the relaxed portions evenly to 3–4 mm, without tearing or pricking them: that is what makes them puff.')
          : styleKey === 'laffa' ? (l === 'fr' ? 'Étalez chaque pâton en un grand disque très fin, un à la fois.' : 'Roll each portion into a large, very thin round, one at a time.')
          : l === 'fr'
          ? `Étalez les pâtons détendus en disques d’environ 5 mm d’épaisseur (environ 18 cm pour 140 g). Piquez avec une fourchette pour éviter une grande poche.`
          : `Roll the relaxed portions into rounds about 5 mm thick (about 18 cm for 140 g). Dock with a fork to prevent a large pocket.`,note:l === 'fr'
          ? 'Gardez les disques couverts pendant la chauffe. Si un pâton se rétracte, couvrez-le quelques minutes de plus avant de reprendre.'
          : 'Keep the rounds covered while the heat builds. If a portion springs back, cover it for a few more minutes before continuing.'}]} />
      </StepCard>}

      <StepCard photo={stepPhoto('preheat', photoFacts)} number={n()} {...sc(false, 'cooking')} quick icon={<IconPreheat />} title={breadProtocol?.cooking === 'griddle' ? (l === 'fr' ? 'Chauffer la poêle' : 'Heat the griddle') : ovenBack ? ovenBackTitle(l === 'fr', ovenBack.after, { celsius: leanBake?.tempStaticC, max: !isBread && (ovenType ?? '').startsWith('home_oven') }, u) : t('stepTitles.preheatOven')}
        overviewNote={preheatReason ?? undefined}
        time={ovenBack ? new Date(ovenBack.at) : schedule.preheatStart} duration={ovenBack ? (+schedule.bakeStart > ovenBack.at ? (+schedule.bakeStart - ovenBack.at) / 3600000 : undefined) : schedule.preheatStart && +schedule.bakeStart > +schedule.preheatStart ? (+schedule.bakeStart - +schedule.preheatStart) / 3600000 : undefined} accent={D.gold}>
        {lateOut() ?? (!ovenBack && lateOven(String(+(schedule?.preheatStart ?? NaN)) in tickedAt, true))}
        {lastTimeLine}
        {/* Round 48 (9): a cold-proofed loaf comes out of the fridge with the preheat: the step says it first. */}
        {(() => { const exit = schedule.coldRetard2End ?? schedule.coldRetardEnd; const pre = ovenBack ? new Date(ovenBack.at) : schedule.preheatStart;
          if (!isBread || !exit || !pre || Math.abs(+exit - +pre) > 20 * 60000) return null;
          if (clockSteps().some(st => st.done && st.phase === 'preparation' && Math.abs(st.at - +exit) <= 60000)) return null; // round 124: already ticked out
          const one = numItems === 1;
          // Round 70 (8): before its time the step says when ("At 8:30am, take out both loaves"), "now" only once due.
          const later = +exit - Date.now() > 15 * 60000;
          const whenFr = later ? `À ${formatPlanClock(exit, _fmtLocale)}, sortez` : 'Sortez', whenEn = later ? `At ${formatPlanClock(exit, _fmtLocale)}, take` : 'Take';
          const whatFr = one ? 'le pain' : oneLoafFirst ? 'le premier pain' : numItems === 2 ? 'les deux pains' : 'les pains';
          const whatEn = one ? 'the loaf' : oneLoafFirst ? 'the first loaf' : numItems === 2 ? 'both loaves' : 'the loaves';
          return <p data-preheat-take-out style={{ margin: '0 0 8px', fontSize: 16, fontWeight: 600, color: 'var(--char)' }}>{l === 'fr'
            ? `${whenFr} ${whatFr} du réfrigérateur${later ? '' : ' maintenant'}, puis préchauffez.`
            : `${whenEn} ${whatEn} out of the fridge${later ? '' : ' now'}, then preheat.`}</p>; })()}

        <Section icon="" title={t('sectionTitles.whatToDo')}>
          {ovenBack ? <Steps items={l === 'fr' ? [
            { bold: `${formatPlanClock(new Date(ovenBack.at), _fmtLocale)} — sortez ${ovenBack.after} et réglez le four pour cette cuisson`, note: 'le four et la surface de cuisson sont déjà chauds : pas de second préchauffage complet' },
            { bold: `Enfournez à ${formatPlanClock(schedule.bakeStart, _fmtLocale)}, une fois le four revenu à température`, note: '' },
          ] : [
            { bold: `${formatPlanClock(new Date(ovenBack.at), _fmtLocale)} — take ${ovenBack.after} out and set the oven for this bake`, note: 'the oven and the baking surface are already hot: no second full preheat' },
            { bold: `Bake at ${formatPlanClock(schedule.bakeStart, _fmtLocale)}, once the oven is back at temperature`, note: '' },
          ]} /> : breadProtocol ? <Steps items={profileSteps(breadProtocol.preheat[l])} /> : leanBake ? <Steps items={ovenSteps(schedule.hotPreheatExtraMin ? leanBake.preheat[l].map(withoutPreheatMinutes) : leanBake.preheat[l])} /> : isBread ? (
            // Round 81: the steam oven's "Allow full preheat — 20–30 min" goes when the time line gives the duration.
            <Steps items={ovenSteps((t.raw(
              ovenType === 'dutch_oven' ? 'preheat.dutch.steps' :
              ovenType === 'home_oven_stone_bread' ? 'preheat.stoneBread.steps' :
              ovenType === 'steam_oven' ? 'preheat.steam.steps' :
              ovenType === 'wood_fired' ? 'preheat.woodBread.steps' :
              'preheat.standardBread.steps'
            ) as { bold: string; note: string }[]).filter((_, index) => !(ovenType === 'steam_oven' && index === 1 && preheatTimed)))} />
          ) : panGuide ? <Steps items={ovenSteps(panGuide.preheat[l]).filter(step => !(preheatTimed && /^(Allow 45 min|Comptez 45 min)/.test(step.bold))) /* round 144: the time line gives it */} /> : ovenType === 'pizza_oven' ? (
            // Round 81 (owner: one sentence per fact): the floor check is said once, as the Bake step's launch condition
            // (the masonry oven's "let it recover between pizzas" goes with it); "Allow 30–45 min" goes when the time line
            // gives the duration, its reason then under that line (`preheatReason`).
            <Steps items={ovenConstruction === 'masonry' ? [
              { bold: l === 'fr' ? 'Chauffez la sole et la voûte à cœur.' : 'Heat the floor and dome thoroughly.', note: l === 'fr' ? 'Allumez le feu environ 1 h 30 avant la première pizza : la sole et la voûte doivent garder leur chaleur.' : 'Light the fire about 1 h 30 before the first pizza: the floor and dome need it to hold their heat.' },
            ] : ovenConstruction === 'tabletop' ? ovenSteps((l === 'fr' ? [
              { bold: 'Allumez le four à fond', note: 'gaz ou bois : flamme haute, sole visée 400–450 °C' },
              { bold: 'Comptez 30–45 min de chauffe', note: 'la pierre doit chauffer à cœur, pas seulement en surface' },
              { bold: 'Baissez la flamme seulement si le dessus colore trop vite', note: '10 à 20 s en fin de cuisson, puis remontez-la pour la pizza suivante' },
            ] : [
              { bold: 'Light the oven on full', note: 'gas or wood: high flame, floor target 400–450°C' },
              { bold: 'Allow 30–45 min to preheat', note: 'the stone must heat through, not just its surface' },
              { bold: 'Lower the flame only if the top browns too fast', note: '10–20 s at the end of the bake, then turn it back up for the next pizza' },
            ]).filter((_, index) => !(index === 1 && preheatTimed))) : ovenSteps((t.raw('preheat.pizzaOven.steps') as { bold: string; note: string }[]).filter((_, index) => !(index === 2 && preheatTimed)))} />
          ) : ovenType === 'electric_pizza' ? (
            <Steps items={ovenSteps(t.raw('preheat.electricPizza.steps') as { bold: string; note: string }[])} />
          ) : ovenType === 'home_oven_steel' ? (
            <Steps items={t.raw('preheat.homeSteel.steps') as StepItem[]} />
          ) : (
            // The duration line ("Allow 45 min") is said only when the plan does not already give the preheat a
            // time of at least that long: beside a planned 1 h it read as a contradiction (18 Nov 2026 retention
            // round 4), and the plan's own 45 min default says it (20 Nov 2026 round 5). Round 81: its reason stays,
            // under the time line (`preheatReason`).
            <Steps items={(t.raw('preheat.homeStandard.steps') as { bold: string; note: string }[]).filter((_, index) => index !== 2 || !homeStandardTimed)} />
          )}
        </Section>

        {/* Round 146 (Wei, 30 °C: the finger test due with the oven, and only the page before said it): here too, while the dough waits. */}
        {!proofSplit && !breadProtocol && !straightBake && styleKey !== 'pain_seigle' && isTwoPhase && pokeFrom && schedule.coldRetard2End && +schedule.bakeStart - +schedule.coldRetard2End > 90 * 60000 && <p data-preheat-poke style={{ margin: '18px 0 12px', fontSize: 17, lineHeight: 1.4, color: D.char }}>{[finalRisePoke, ...readyEarly].map(item => item.bold).join(' ')}</p>}
        {/* The steps above already say how long to preheat ("Allow 45 min"): no second "Ready when: 30 min at
            full heat" (18 Nov 2026 retention round 3). Without a planned preheat, the plain cue stays. */}
        {!breadProtocol && !(schedule.preheatStart && +schedule.bakeStart > +schedule.preheatStart) && <p style={{fontSize:17,lineHeight:1.4}}><strong>{l==='fr'?'Prêt quand : ':'Ready when: '}</strong>{l==='fr'?'Le four et la surface de cuisson sont chauds.':'The oven and baking surface are hot.'}</p>}

        {!breadProtocol && <StepExtras
          tips={panGuide || (leanBake && (!leanBake.scored || (ovenType === 'dutch_oven' && isBaguette))) ? null :
            <Section icon={null} title={t('sectionTitles.pitfalls')}>
              {/* Round 84: no pitfall that repeats this step's or the Bake step's instruction (the hot pot and lid, the steam
                  tray, the steel's rack, grill and 60 min, the floor check, the flame, turning). The thin tray takes the Bake
                  page's "step up" (one place: where the tray is chosen). */}
              <Bullets items={isBread
                ? (ovenType === 'dutch_oven' ? [] : (t.raw(
                    ovenType === 'home_oven_stone_bread' ? 'preheat.stoneBread.pitfalls' :
                    ovenType === 'steam_oven' ? 'preheat.steam.pitfalls' :
                    ovenType === 'wood_fired' ? 'preheat.woodBread.pitfalls' :
                    'preheat.standardBread.pitfalls'
                  ) as string[]).slice(leanBake && ovenType !== 'home_oven_stone_bread' && ovenType !== 'steam_oven' && ovenType !== 'wood_fired' ? 1 : 0))
                : ovenType === 'pizza_oven' || ovenType === 'home_oven_steel' ? []
                : ovenType === 'electric_pizza' ? (t.raw('preheat.electricPizza.pitfalls') as string[])
                : [l === 'fr' ? 'Tôle trop fine : elle perd sa chaleur dès l’enfournement. Prenez votre plaque la plus épaisse, ou une plaque retournée ; un acier à pizza chauffé 45 à 60 min en haut du four fait mieux.' : 'Thin baking tray: loses heat at once when the pizza goes in. Use your heaviest tray, or one turned upside down; a baking steel heated 45–60 min near the top does more.']
              } />
            </Section>
          }
          faqKey="preheat"
          faqOverride={!isBread && ovenType==='pizza_oven' ? [GUIDE_FAQ.preheat[0]] : undefined}
          links={!isBread && ovenType==='pizza_oven' ? woodFireLink : undefined}
          coachTitle={t('stepTitles.preheatOven')}
          recipeContext={maestroRecipeContext}
          styleKey={styleKey} kitchenTemp={kitchenTemp} prefermentType={prefermentType} locale={locale ?? 'en'} ovenType={ovenType}
        />}
      </StepCard>

      {hasPoachStep && <StepCard number={n()} {...sc(false, 'cooking')} icon={<IconPreheat />} title={l === 'fr' ? 'Pocher les bagels' : 'Poach the bagels'} time={schedule.poachStart} duration={(schedule.poachMinutes ?? 0) / 60}>
        {proofReady}
        <Steps items={profileSteps(breadProtocol!.cookingSteps[l].slice(0,1))} />
        <p>{l === 'fr' ? 'Ce créneau comprend le pochage et la manipulation de toute la fournée. Gardez la plaque prête pour l’enfournement prévu.' : 'This window includes poaching and handling the whole batch. Have the tray ready for the planned oven time.'}</p>
      </StepCard>}

      {/* ── STEP: Bake & Eat ─────────────────────────── */}
      <StepCard photo={stepPhoto('bake', photoFacts)} final={!isBread || servedWarm} number={n()} {...sc(false, 'cooking')} icon={<IconBake />} title={breadProtocol?.cooking === 'boil-bake' ? (hasPoachStep ? (l === 'fr' ? 'Cuire les bagels au four' : 'Bake the bagels') : (l === 'fr' ? 'Pocher puis cuire au four' : 'Poach, then bake')) : breadProtocol?.cooking === 'griddle' ? (l === 'fr' ? 'Cuire à la poêle' : 'Cook on the griddle') : isBread ? (l === 'fr' ? `Cuire ${breadNoun}` : `Bake ${breadNoun}`) : (l === 'fr' ? 'Cuire les pizzas' : 'Bake the pizzas')} time={schedule.bakeStart} until={isBread ? undefined : bakeEnd} duration={schedule.activeCookMinutes ? schedule.activeCookMinutes / 60 : undefined} accent="#5A9A50">
        {lastTimeLine}
        {/* Round 82: the proof's readiness sign, on the page of the action that ends the proof ("Before baking: …"); the
            bagels' proof ends at their poach, so theirs is on the poach. */}
        {!hasPoachStep && proofReady}
        {/* Round 125 (Élise): the oven's heat was only on the preheat page. */}
        {breadProtocol?.cooking === 'oven' && breadProtocol.ovenTempC && <p data-bake-heat style={{margin:'0 0 8px',fontSize:17,color:D.char}}>{l === 'fr' ? 'Four à ' : 'Oven at '}{guideUnitText(`${breadProtocol.ovenTempC}${l === 'fr' ? '\u00a0' : ''}°C`, u, l)}{(() => { /* Round 142 (Inès, a fan oven): the fan figure the preheat gave. */
            const fan = breadProtocol.preheat[l].join(' ').match(/(\d{3})\s?°C (?:fan|en chaleur tournante)/)?.[1];
            return fan ? ` · ${guideUnitText(`${fan}${l === 'fr' ? '\u00a0' : ''}°C`, u, l)} ${l === 'fr' ? 'en chaleur tournante' : 'fan'}` : ''; })()}</p>}
        {/* Round 125 (Mei: the oven on at 6:22pm for a 7:00pm bake, "Full 60 min preheat" beside "in 40 min"). */}
        {lateOut() ?? lateOven(true)}
        {/* Round 122 (p7): said while the pizzas bake too, when it is needed. Round 156 (Giulia): with four pizzas as with a party, which alone has a pace line. */}
        {!isBread && ballsWait && ballsWait.staggerMin == null && bakeEnd && !stepIsDone(lastStep) && +bakeEnd > ballsWait.useBy + 300000 && <p data-balls-hold style={{margin:'0 0 8px',fontSize:15,color:D.ash}}>{l === 'fr' ? 'Remettez les derniers pâtons au frigo en attendant leur tour.' : 'Put the last balls back in the fridge until their turn.'}</p>}
        {/* Round 37 (D.md): a party's pace on the bake step itself, before any topping is picked ("Bake in waves of 6, about 12 min each"). */}
        {/* Round 65 (review 12): the pace line ends on when the last pizza comes out (from the bake time, or now once begun). */}
        {!isBread && (() => { const p = partyPacing([], ovenType, new Set(), bakeCount ?? numItems); if (!p) return null; const bakeAt = schedule?.bakeStart; /* Round 110 (1.7): not once the bake is ticked (it read now + 10 min for hours after the last pizza). */ const last = bakeAt && !stepIsDone(lastStep) && Date.now() < +bakeAt /* round 110 (3.3): once the bake has begun, My pizzas gives the one end time (it knows how many are baked; this line counted all of them from now) */ ? formatClock(lastPizzaOut(p, bakeAt, Date.now()), l) : null;
          return <p data-bake-pacing style={{margin:'0 0 8px',fontSize:15,color:D.ash}}>{pacingLine(p, l === 'fr', ovenType)}{last ? <span data-bake-last-out>{l === 'fr' ? ` · dernière pizza vers ${last}` : ` · last pizza out about ${last}`}</span> : null}</p>; })()}
        <Section icon="" title={t('sectionTitles.whatToDo')}>
          {/* Only genuinely smaller pieces: 4 × 200 g is the reference itself. */}
          {styleKey === 'pain_viennois' && recipe && recipe.totalDough / Math.max(1, numItems) < 180 && <p>{l === 'fr'
            ? `Vos pièces font environ ${displayWeight(Math.round(recipe.totalDough / Math.max(1, numItems)),u,l)} : elles sont plus petites que les baguettes de référence de ${displayWeight(200,u,l)}. Contrôlez-les avant 15 min, puis régulièrement : croûte dorée et centre pris. Le poids seul ne détermine pas la cuisson ; la forme et le four comptent aussi.`
            : `Your pieces weigh about ${displayWeight(Math.round(recipe.totalDough / Math.max(1, numItems)),u,l)}: they are smaller than the reference ${displayWeight(200,u,l)} baguettes. Check before 15 minutes, then regularly: golden crust and a set centre. Weight alone does not determine baking time; shape and oven matter too.`}</p>}
          {breadProtocol ? <Steps items={profileSteps(hasPoachStep ? breadProtocol.cookingSteps[l].slice(1) : breadProtocol.cookingSteps[l])} /> : leanBake ? <Steps items={[...(bakesFromFridge ? [{ bold: l === 'fr' ? 'Enfournez les pâtons à la sortie du frigo' : 'Bake the loaves straight from the fridge', note: l === 'fr' ? 'sans les remettre à température : la cuisson est la même' : 'no warming up needed: the bake is the same' }] : []), ...ovenSteps(leanBake.bake[l]).map(item => { // round 150 (Ken: "20 min with the lid on", and the clock to work out with a hot pot in hand)
            const min = /^(?:Bake|Cuisez) (\d+) min/.exec(item.bold)?.[1];
            return min && Date.now() < +schedule.bakeStart + 20 * 60000 ? { ...item, bold: `${item.bold} ${l === 'fr' ? `(jusqu’à ${formatClock(new Date(+schedule.bakeStart + Number(min) * 60000), _fmtLocale)})` : `(until ${formatClock(new Date(+schedule.bakeStart + Number(min) * 60000), _fmtLocale)})`}` } : item; })]} /> : isBread ? (
            <Steps items={ovenSteps(t.raw(
              ovenType === 'dutch_oven' ? 'bake.dutch.steps' :
              ovenType === 'home_oven_stone_bread' ? 'bake.stoneBread.steps' :
              ovenType === 'steam_oven' ? 'bake.steam.steps' :
              ovenType === 'wood_fired' ? 'bake.woodBread.steps' :
              'bake.standardBread.steps'
            ) as { bold: string; note: string }[])} />
          ) : panGuide ? <Steps items={ovenSteps(panGuide.bake[l])} /> : (
            <Steps items={roundPizzaBake(ovenType === 'pizza_oven'
              // Round 81: the launch condition is the one floor check; a masonry oven's floor recovers between pizzas.
              ? ovenSteps((t.raw('bake.pizzaOven.steps') as { bold: string; note: string }[]).map((item, index) => index === 2 && ovenConstruction === 'masonry' ? { ...item, note: `${item.note}${l === 'fr' ? '\u202f; laissez-la remonter entre deux pizzas' : '; let it recover between pizzas'}` } : item))
              // Round 57 (6): the grill/broiler named for the reader (ovenTopWord), as in the FAQ.
              : (t.raw(ovenType === 'electric_pizza' ? 'bake.electricPizza.steps' : ovenType === 'home_oven_steel' ? 'bake.homeSteel.steps' : ovenType === 'home_oven_standard' ? 'bake.homeStandard.steps' : 'bake.default.steps') as StepItem[]).map(item => l === 'en' ? { ...item, bold: ovenTopWord(item.bold), note: ovenTopWord(item.note), ...(item.ask ? { ask: item.ask.map(([q, a]) => [q, ovenTopWord(a)] as [string, string]) } : {}) } : item))} />
          )}
        </Section>

        {isBread && !breadProtocol && !leanBake && <p style={{fontSize:17,lineHeight:1.4}}><strong>{l==='fr'?'Prêt quand : ':'Ready when: '}</strong>{l==='fr'?'Le pain est cuit à cœur ; posez-le sur la grille de refroidissement.':'The bread is baked through; move it to the cooling rack.'}</p>}
        {!breadProtocol && <StepExtras
          tips={<>
            <Section icon="" title={t('sectionTitles.watchFor')}>
              {/* Round 84: no sign that the bake's own steps already give (colour and hollow base of a loaf, the base under
                  the spatula, the leoparding and char of a wood-fired pizza). */}
              {leanBake?.watchFor[l].length ? (
                <Bullets items={leanBake.watchFor[l].map(line => guideUnitText(line, u, l))} />
              ) : isBread ? (
                <Bullets items={(t.raw('bake.dutch.watchFor') as string[]).slice(0, 2)} />
              ) : panGuide ? (
                <Bullets items={panGuide.bakeWatchFor[l]} />
              ) : ovenType === 'pizza_oven' ? (
                <Bullets items={(t.raw('bake.pizzaOven.watchFor') as string[]).filter((_, i) => i === 1 || i === 3)} />
              ) : ovenType === 'electric_pizza' ? (
                <Bullets items={t.raw('bake.electricPizza.watchFor') as string[]} />
              ) : ovenType === 'home_oven_steel' ? (
                <Bullets items={(t.raw('bake.homeSteel.watchFor') as string[]).filter((_, i) => i !== 1)} />
              ) : (
                <Bullets items={(t.raw('bake.homeStandard.watchFor') as string[]).slice(1)} />
              )}
            </Section>
            <Section icon={null} title={t('sectionTitles.pitfalls')}>
              {/* Round 84: cutting hot is said once, on Cool; the lid's 20 min is instruction 3; the steel's grill, rack and
                  preheat are its Preheat step; the floor check and turning are the launch and turning lines; the thin tray is
                  on Preheat; toppings are instruction 2. */}
              <Bullets items={panGuide ? panGuide.bakePitfalls[l] : leanBake?.pitfalls[l].length ? leanBake.pitfalls[l] : isBread
                ? (ovenType === 'dutch_oven' ? [(t.raw('bake.dutch.pitfalls') as string[])[0]] : (t.raw(
                    ovenType === 'home_oven_stone_bread' ? 'bake.stoneBread.pitfalls' :
                    ovenType === 'steam_oven' ? 'bake.steam.pitfalls' :
                    ovenType === 'wood_fired' ? 'bake.woodBread.pitfalls' :
                    'bake.standardBread.pitfalls'
                  ) as string[]).filter(line => !/^(Cutting bread hot|Couper le pain chaud)/.test(line)))
                : ovenType === 'pizza_oven' ? [(t.raw('bake.pizzaOven.pitfalls') as string[])[1]]
                : ovenType === 'electric_pizza' ? (t.raw('bake.electricPizza.pitfalls') as string[])
                : []
              } />
            </Section>
            {/* Round 84: a loaf's proof ends here ("Before baking"): its three poke responses are beside it. */}
            {isBread && !isRye && !breadProtocol && proofReady && <Section icon="" title={t('sectionTitles.pokeTest')}>
              <Bullets items={t.raw('finalProof.pokeResponses') as string[]} />
              <div style={{ marginTop: '8px' }}>
                <LearnLink term="poke_test" label={l === 'fr' ? 'Guide du test du doigt' : 'Full poke test guide'} onOpen={setLearnTerm} showSparkle={true} />
              </div>
            </Section>}
            {isBread && leanBake?.scored !== false && (
              <Section icon="" title={t('sectionTitles.learnMore')}>
                <ExtLink href="https://www.theperfectloaf.com/guides/how-to-score-bread-dough/" label={t('bake.learnMoreScoring')} />
                <div style={{ marginTop: '8px' }}>
                  <LearnLink term="score_technique" label={l === 'fr' ? 'Technique de la grigne' : 'Scoring technique'} onOpen={setLearnTerm} showSparkle={true} />
                </div>
              </Section>
            )}
            {!isBread && !panGuide && (
              <div style={{ marginTop: '8px' }}>
                <LearnLink term="stretch_bake" label={l === 'fr' ? 'Étirer et cuire' : 'Stretch & bake tips'} onOpen={setLearnTerm} showSparkle={true} />
              </div>
            )}
          </>}
          faqKey="bake"
          faqOverride={!isBread && ovenType==='pizza_oven' ? WOOD_OVEN_FAQ.bake.filter(entry => !WOOD_FIRE_GUIDE.includes(entry)) : undefined}
          links={!isBread && ovenType==='pizza_oven' ? woodFireLink : undefined}
          coachStepId={isBread ? 'bake' : 'pizza_maestro'}
          coachTitle={t('stepTitles.bakeEat')}
          recipeContext={maestroRecipeContext}
          styleKey={styleKey} kitchenTemp={kitchenTemp} prefermentType={prefermentType} locale={locale ?? 'en'} ovenType={ovenType}
        />}
        {servedWarm && fillingsAction}
        {(servedWarm || !isBread) && !onNavigateToPizzaParty && onBackToRecipe && <button type="button" className="bh-back-action" onClick={onBackToRecipe} style={{minHeight:48,paddingLeft:0}}><BackLabel text={l==='fr'?'Retour à la recette':'Back to Recipe'}/></button>}
        {/* With pizzas chosen, cooking them one by one is the next step; without, picking
            pizzas is only an option at the oven, so it is a quiet link. */}
        {!isBread && onNavigateToPizzaParty && (pizzasChosen
          // Round 60 (a): on a list the section's bar holds the one brown button; this row's way to the pizzas is outlined.
          // Round 81: the bar's forward on this last oven page is the bake order itself; the row stays only beside the rating.
          // Round 114: while the bar holds this step's "Step done", the way to the cards stays on the page.
          ? bakeOrderOnBar ? [...pageControls.values()].some(c => c.place === 'done') ? <button type="button" data-cook-pizzas className="bh-act" onClick={onNavigateToPizzaParty}>{l === 'fr' ? 'Mes pizzas' : 'My pizzas'}<Arrow/></button> : null : <button type="button" data-cook-pizzas onClick={onNavigateToPizzaParty} style={phase ? {...SECONDARY_CTA,width:'100%',minHeight:48,margin:'14px 0',color:'var(--char)',fontWeight:600} : {width:'100%',minHeight:48,margin:'14px 0',border:0,borderRadius:10,background:D.terra,color:'white'}}>{pizzaActionLabel ?? (l === 'fr' ? 'Commencer la cuisson des pizzas' : 'Start baking the pizzas')} →</button>
          // Round 28: no "pick pizzas" once the bake time has passed.
          : Date.now() >= +schedule.bakeStart ? null : <button type="button" className="bh-back-action" data-pizza-link onClick={onNavigateToPizzaParty} style={{minHeight:44,marginTop:12,textAlign:'left',paddingLeft:0,paddingRight:0}}><BackLabel text={l === 'fr' ? 'Pas de garnitures prévues ? Choisir des pizzas' : 'No toppings planned? Pick pizzas'}/></button>)}
      </StepCard>

      {isBread && !servedWarm && <StepCard photo={stepPhoto('cool', photoFacts)} final number={n()} {...sc(false, 'cooking')} icon={<IconBake />} title={breadProtocol?.cooking === 'griddle' ? (l === 'fr' ? 'Garder les pains souples' : 'Keep the breads soft') : (l === 'fr' ? `Laisser refroidir ${breadNoun}` : `Cool ${breadNoun}`)}>
        {breadProtocol ? <Steps items={profileSteps(breadProtocol.cooling[l])} /> : (() => {
          const range = breadCoolingRange(styleKey, pieceWeight, l === 'fr');
          // Round 112 (A2): a loaf up to 1 kg has a low end (thick warm slices) and a clean-slice time.
          const clean = breadCooling(styleKey, pieceWeight)?.clean ?? null;
          return <><Section icon="" title={t('sectionTitles.whatToDo')}><Steps items={[
            {bold:styleKey === 'pain_seigle'
              ? (l === 'fr' ? 'Démoulez le pain s’il est encore dans son moule et posez-le à découvert sur une grille.' : 'Unmould the loaf if it is still in its tin and place it uncovered on a rack.')
              : ovenType === 'dutch_oven' && isBoule
              ? (l === 'fr' ? 'Sortez le pain de la cocotte et posez-le à découvert sur une grille.' : 'Lift the loaf out of the Dutch oven and place it uncovered on a rack.')
              : (l === 'fr' ? 'Laissez refroidir à découvert sur une grille, sans rien poser dessus.' : 'Leave to cool uncovered on a rack, with nothing on top.'),note:''},
            {bold:isFougasse
              ? (l === 'fr' ? `Comptez environ ${range} avant de servir : la fougasse se mange tiède.` : `Allow about ${range} before serving: fougasse is best warm.`)
              : clean ? (l === 'fr' ? `Tranches tièdes après 1\u00a0h, plus nettes après ${clean / 60}\u00a0h.` : `Warm slices after 1 h, cleanest after ${clean / 60} h.`)
              : (l === 'fr' ? `Comptez environ ${range} avant de trancher.` : `Allow about ${range} before slicing.`),note:''},
          ]}/></Section><p style={{marginTop:16,fontSize:17,lineHeight:1.4}}><strong>{l === 'fr' ? 'Prêt quand : ' : 'Ready when: '}</strong>{styleKey === 'pain_seigle' ? (l === 'fr' ? 'Attendez le lendemain pour trancher ; une fois refroidi, emballez-le pour éviter qu’il sèche.' : 'Wait until tomorrow to slice; once cool, wrap it to keep it from drying out.') : isFougasse ? (l === 'fr' ? 'Elle est encore tiède et se détache facilement à la main ; servez-la le jour même.' : 'Still warm and easy to tear by hand; serve it the same day.') : clean ? (l === 'fr' ? 'Pour des tranches nettes, le dessous du pain n’est plus chaud au toucher.' : 'For clean slices, the loaf no longer feels warm underneath.') : (l === 'fr' ? 'Le dessous du pain n’est plus chaud au toucher. Encore chaud ? Vérifiez dans 30 min.' : 'The loaf no longer feels warm underneath. Still warm? Check again in 30 min.')}</p></>;
        })()}
        {/* Round 144 (Greg: two loaves, one Dutch oven, and nothing after the first): the loaves still to bake. */}
        {nextLoadMin && Date.now() < +schedule.bakeStart + ((numItems - 1) * nextLoadMin + nextLoadMin - LOAF_RECOVERY_MIN) * 60000 && (() => {
          const k = Math.min(numItems - 1, Math.max(1, Math.ceil((Date.now() - +schedule.bakeStart) / (nextLoadMin * 60000) - (nextLoadMin - LOAF_RECOVERY_MIN) / nextLoadMin)));
          const at = roundToQuarter(new Date(+schedule.bakeStart + k * nextLoadMin * 60000)), out = roundsTakeOut && 'takeOutMin' in roundsTakeOut ? new Date(+at - roundsTakeOut.takeOutMin * 60000) : null;
          return <p data-next-load style={{ margin: '12px 0 0', fontSize: 17, lineHeight: 1.4, color: D.char }}><strong>{l === 'fr' ? `Pain ${k + 1}\u00a0: au four vers ${formatClock(at, _fmtLocale)}.` : `Loaf ${k + 1}: into the oven at about ${formatClock(at, _fmtLocale)}.`}</strong>{out && Date.now() < +at ? (l === 'fr' ? ` Sortez-le du frigo à ${formatClock(out, _fmtLocale)}.` : ` Take it out of the fridge at ${formatClock(out, _fmtLocale)}.`) : ''}</p>;
        })()}
        {!breadProtocol && <StepExtras tips={null} faqKey="cool" coachStepId="cool" coachTitle={l === 'fr' ? 'Refroidissement' : 'Cooling'} recipeContext={maestroRecipeContext} styleKey={styleKey} kitchenTemp={kitchenTemp} locale={l} ovenType={ovenType} />}
        {fillingsAction}
        {onBackToRecipe && <button type="button" className="bh-back-action" onClick={onBackToRecipe} style={{minHeight:48,paddingLeft:0}}><BackLabel text={l==='fr'?'Retour à la recette':'Back to Recipe'}/></button>}
      </StepCard>}
      {active&&currentStep===0&&afterSteps}
      {showsOverviewBar&&directOn&&<BottomActions className="bh-direct-bar">{directBar()}</BottomActions>}
      {allStepsSheet}
      {completionEnabled&&(!phase||phase==='cooking')&&!onNavigateToFillings&&doneSteps.has(totalSteps)&&<JourneyCompletion isFr={l==='fr'} onSave={onSave} onShare={onShare} onRepeat={onRepeat} resultNotes={resultNotes} onResultNotesChange={onResultNotesChange} sessionSaved={sessionSaved}/>}

      {learnTerm && (
        <LearnModal
          term={learnTerm}
          onClose={() => setLearnTerm(null)}
        />
      )}
    </div>
    </GuidePreviewCtx.Provider></SimpleModeCtx.Provider>
    </PlanHasFridgeCtx.Provider>
    </UnitsCtx.Provider>
    </StepTimesCtx.Provider>
    </PrepLineCtx.Provider>
    </MaestroCtx.Provider>
  );
}

'use client';
import { coolKitchenLine, overnightRiseLine } from '../utils/readinessSigns';
import { busyRowTag, busyKind, busyWhen } from '../utils/busyWords';
import { nextRebakeAt, rebakeLeadMs } from '../utils/rebakeDate';
import { minutesPerPizza, finishMinutesPerPizza, trayBakeMinutes } from '../utils/partyPacing';
import { flourWaterBasis } from '../utils/flourWaterLine';
import { barStepTitle } from '../utils/barStepTitle';
import { useState, useMemo, useEffect, useRef, useCallback, useSyncExternalStore } from 'react';
import { BLOCKER_SHAPED } from '../utils/planShapes';
import {usePageTop,pageBarsBottom,type PageAnchor} from '../hooks/usePageTop';
import {rememberPlace,findPlace,type AnchorMemo} from '../utils/pageAnchor';
import * as React from 'react';
import { IngredientShoppingHelp, ingredientHelpData } from '../components/ToppingSelector';
import { useTranslations, useLocale } from 'next-intl';
import type { User } from '@supabase/supabase-js';
import StarterFeedStatus from '../components/StarterFeedStatus';
import { statusTime } from '../components/BakeStartStatus';
import {FEED_PLAN_FIELDS,shiftStarterPlanAfterSecondFeed,startedOnly, normalizeMixExecution, type MixExecution, type AcceptedPlan, normalizeAcceptedPlan, acceptedPlanMove, promptedPreparationAt, normalizeBakeExecution, normalizeStarterFeedRecords, overdueStarterFeed, shiftStarterPlanAfterFeed, recordedOnPlan, RECORDED_ON_PLAN_MS, lateAnswer, recordedYeastFits, type StarterFeedRecord, type BakeExecution} from '../utils/bakeExecution';
import { YEAST_DOSE_B } from '../utils/yeastModel';
import Header, { KeepInAccount, markPageBack } from '../components/Header';
import { recipeWhyRows, neapolitanAdaptations } from '../utils/recipeWhy';
import { confidenceLines } from '../utils/confidenceAdvice';
import { homeOvenBakeMinutes } from '../utils/partyPacing';
import { levainPlannedPct } from '../utils/recipeStages';
import dynamic from 'next/dynamic';
const ProfileSheet = dynamic(() => import('../components/ProfileSheet'), { ssr: false });
import { recentFlours } from '../utils/recentFlours';
import { DEFAULT_BLOCKERS, loadProfile, setProfileListener, loadLastEquipment, rememberLastEquipment, loadCustomBusy } from '../lib/profile';
import { useBottomNavHeight } from '../hooks/useBottomNavHeight';
import { pushProfile, pullAndMergeProfile } from '../lib/supabase/profileSync';
import OpeningChoices from '../components/OpeningChoices';
import StylePicker, { StylePhotoPreload } from '../components/StylePicker';
import Chevron, { Arrow, MoreDots } from '../components/Chevron';
import { restPhoto, servingPhoto, stepPhoto } from '../utils/stepPhotos';
import { createPortal } from 'react-dom';
import BakeNavigator, {type BakeStepLink, type BarLine} from '../components/BakeNavigator';
import StepCta from '../components/StepCta';
import { bakeHeadline, recipeSummaryLine, bakeCount } from '../utils/bakeHeadline';
import BakeTypeChooser from '../components/BakeTypeChooser';
import {getServingTimeEstimate, fiveUp, breadCoolingRange, SERVED_WARM_BREADS, breadTimes, breadOutAt, breadLine, sliceWords, type SliceKind} from '../utils/servingTime';
import FitLine from '../components/FitLine';
import { handsOnSummary, handsOnLine } from '../utils/handsOn';
import { bakeOutcome, bakeAgainOffer, lastTimeParts, repeatExactly, offerWhy, fixedYeastAdvice } from '../utils/bakeAgain';
import {getPizzaById} from '../lib/toppingDatabase';
import { BackLabel } from '../components/BackLabel';
import BottomActions from '../components/BottomActions';
import FillingsInvitation from '../components/FillingsInvitation';
import {destinationForRoute,routeForDestination,restoredBakeRoute,normalizeNavigation,type BakeRoute,type BakeDestination,type BatchView,type BakeNavigationMemory} from '../lib/bakeNavigation';
import { useMobileKeyboard } from '../hooks/useMobileKeyboard';
import { NEXT_CTA, BACK_CTA, SECONDARY_CTA, oneLineCta } from '../lib/navButtons';
import { getSetupBlocker, type SetupBlocker } from '../lib/setupBlocker';
import OvenPicker from '../components/OvenPicker';
import PrototypeQuantityPicker from '../components/PrototypeQuantityPicker';
import MixerPicker from '../components/MixerPicker';
import MixingBatchControl from '../components/MixingBatchControl';
const SchedulePicker = dynamic(() => import('../components/SchedulePicker'), { ssr: false });
import { starterFeedToMixHours } from '../lib/starterTiming';
import { mixerDoughCapacity, suggestedMixingBatchCount } from '../utils/mixingBatches';
import { doughShoppingItems as buildDoughShoppingItems, yeastShoppingName, yeastBuyingHint, breadFinishShopping, flourPartIds, trayOilGrams, trayOilHint, type TrayOil } from '../lib/doughShopping';
import { trayOilTbsp, traySizeInUse } from '../utils/panPizza';
import { isPanPizzaStyle, countForStyle, countChangeWords } from '../utils/panPizza';
import { softRiseCut, softRiseWords } from '../utils/softRise';
import { buildPlanCalendar, calendarBakeId, downloadPlanCalendar, exportedSteps, hasExportedPlan, keyPlanEvents, readExportedSteps, writeExportedSteps, type PlanCalendarEvent } from '../utils/planCalendar';
import { loafTin } from '../utils/loafTin';
import { LEAN_BREAD_STYLES, leanBreadPreheatMin, leanBreadBake, nextLoadMinutes, breadOvenLoads } from '../utils/leanBreadBake';
import { sharedOvenFor, ovenBackTitle } from '../utils/sharedOven';
import { sharedStarterFeedFor, unpairedStarterUses, jarFeedsAhead, jarClashWith, jarHandoverFor, jarOutSpans, starterEventsWithHandover, type JarFeed, sharedFeedDestinations, starterEventsWithSharedFeed, savedStarterUse, carriedJarRecords, starterStepShownTime, withStarterTakeOut, type StarterUse } from '../utils/sharedStarter';
import { scalePicks, allPicksBaked, BAKED_COUNTS_FROM_MS } from '../utils/pizzaPicks';
import { bakeTitleName } from '../utils/bakeTitle';
import { setPercent } from '../utils/yeastMeasure';
import { planChanges, PLAN_CHANGES_SHOWN, type PlanChange, type PlanSnapshot } from '../utils/planChanges';
import { journalTitle, RemovedUndo } from '../components/BakeJournal';
import { useReloadOnNewDeployment } from '../hooks/useReloadOnNewDeployment';
import { noteJournalNavigation, pendingJournalRemoval, subscribeJournalRemoval, undoJournalRemoval, removeJournalBake, finalizeJournalRemoval } from '../lib/journalRemoval';
import StartNowSheet from '../components/StartNowSheet';
import { findBakeStartingNow as findBakeStartingNowAt, proposedBakeStartingNow } from '../utils/startNow';
import { actionsAsTicked, leftOutShare, ownFridgeTimes, shapingFacts, shapingNoteLine, withRecordedShaping } from '../utils/lateShaping';
import { bakeMoveChoices, doughAdvice, exitMove, firstRiseKept, moveBake, normalizeRemainingPlan, onTimeMs, pastBroken, remainingPlan, remainingShape, startedAt, type BakeMoveChoice, type PlanPoint, type RemainingAnswer, type RemainingPlan } from '../utils/remainingPlan';
import { chillBack, chillOutTitle, overFermented, withChillActions } from '../utils/chillBack';
import SwitchBakeDialog, { switchSubject } from '../components/SwitchBakeDialog';
import { YeastChoiceCtx, YeastTypeSheet, type CommercialYeast } from '../components/YeastChoice';
import {commercialPrefermentWindow, commercialPrefermentPlanValid, commercialReadinessWindow, automaticCommercialPlan, laterBedtime, earliestPrefermentBake, validateConfirmedBake, STYLE_FERM_DEFAULTS, type StarterEvent } from '../components/SchedulePicker';
import { prefermentConditioningAction } from '../utils/scheduleEdit';
import { busyHit, foldActionLabel, findAvailabilityConflicts, stepCovered, planActions, isTimeBlocked, normalizeCoveredActions, normalizeFridgeRemoval, selectedAvailabilityCount, personBlocksForBake, otherBakeHandsOnBlocks, otherBakeBusyBlocks, starterBusyBlocks, nightHandsOn, newNightHandsOn, isDeepNight, blocksForLaterBake, customBlocksForBake, isOtherBakeBlock, busyWindowStart } from '../utils/scheduleAvailability';
import { retainCurrentFridgeRemoval } from '../utils/fridgeRemovalSession';
import { normalizeTimingOverrides, type TimingOverrides } from '../utils/timingOverrides';
import ClimatePicker from '../components/ClimatePicker';
import SimpleMixerPicker from '../components/SimpleMixerPicker';
// The ingredients load as their own chunk. A placeholder of their height keeps the plan
// below them from showing first and jumping down once they arrive.
const loadRecipeOutput = () => import('../components/RecipeOutput');
const RecipeOutput = dynamic(loadRecipeOutput, { ssr: false, loading: () => <div aria-hidden="true" style={{ minHeight: '70vh' }} /> });
const BakeGuide = dynamic(() => import('../components/BakeGuide'), { ssr: false });
import { getPrefPeakH_RT, getPrefOptH, getStarterFridgeWarmupH } from '../components/FermentChart';
import { starterStripModel } from '../components/StarterStrip';
import { readyLabel } from '../utils/peakTime';
import { peakClock } from '../utils/peakTime';
import { buildBakeLine, nowState, lineRows } from '../utils/bakeLine';
import { planSpansDays, keyRowLabelVariants, batchFoldName } from '../utils/planKeySteps';
import OnboardingPointers from '../components/OnboardingPointers';
import { BakeLineStrip, stripShown } from '../components/BakeLine';
import PageCover from '../components/PageCover';
import YeastHelper from '../components/YeastHelper';
const PizzaParty = dynamic(() => import('../components/PizzaParty'), { ssr: false });
const SandwichParty = dynamic(() => import('../components/SandwichParty'), { ssr: false });
import { createSandwichSnapshot, normalizeSandwichSnapshot, switchSandwichFamily, bakeSandwichFamily, breadListBought, type SandwichSnapshot } from '../lib/sandwich';
import { SHOP_TICKS_EVENT, boughtWords, isBought, shoppingSignature } from '../utils/shoppingBought';
import FlourPicker from '../components/FlourPicker';
import { withCatalogueRules } from '../components/FlourCatalogueBrowser';
import { bigaLightFlour, bigaLightFlourLine } from '../utils/bigaFlour';
import PrefermentPicker from '../components/PrefermentPicker';
import { createClient } from '../lib/supabase/client';
import type { SavedRecipe } from '../lib/supabase/fetchRecipes';
import { archivedBlendSelections } from '../lib/flourRecovery';
import { flourShoppingName, recommendedFlourName } from '../lib/flourGuidance';
import { prefersBroiler } from '../utils/ovenWords';
import { clockMark, startedUntil, mixClosesAt, missedStepQuestion } from '../utils/guideProgress';
import type { GuideArrival } from '../utils/guideArrival';
import { ovenBusyMinutes, bakeEndAt, ovenClash, nextFreeOvenShift, ovenBusyClause, ovenUseEnd, ovenFreeAt, ovenTakenAt, type OvenUse } from '../utils/ovenWindow';
import { guideTickTimes, listJournal, bakeOverAt, breadCoolingNow, ratingClosed, homeQuestion, recordGeneratedBake, refreshCurrentJournalSnapshot, forgetCurrentJournalBake, setCurrentJournalId, currentJournalId, getJournalEntry, liveJournalBakes, liveBakeRows, mergeSharedJarRows, homeLayout, journalBakeOver, sessionJournalEntry, guidePlanSnapshot, journalBakeFinished, type JournalEntry, type LiveJournalBake, type HomeLayout, guideDoneTimes } from '../lib/localJournal';
import { deleteJournalPhotos } from '../lib/journalPhotos';
import { archiveLocalBake, keptDraft, dropKeptDraft, type LocalBake, preservePreviousBake, acceptCurrentSessionStorage, clearSession, loadSession, saveSession, serializeStarterEvents, restoreStarterEvents, normalizeMixingBatches, normalizeFlourTarget, stashAuthIntent, readAuthIntent, clearAuthIntent, type SessionData } from '../lib/session';
import { upsertBakeEvent } from '../lib/supabase/saveBakeEvent';
import { bakeEventTitle, type BakeEvent } from '../lib/supabase/fetchBakeEvents';
import { useSessionSave, hasSessionWork } from '../hooks/useSessionSave';
import { formatYeastDose, recipeYeastTotal } from '../utils/prefermentDose';
import { stageYeastDoses } from '../utils/recipeStages';
import { soonStartLabel, dayClock } from '../utils/startNotice';
import { nightStepsLine } from '../utils/nightSteps';
import type { PlanShape } from '../utils';
import { waitingBalls, ballsRestAt, ballsRestKey, ballsRestTitle, BALLS_REST_ID } from '../utils/readinessSigns';
import { type AcceptedEntry, acceptedEntryKey, normalizeAcceptedEntry, resolveEntryShape, sameShape } from '../utils/acceptedEntry';
import { checkYeastEntry, entryPlan, entryTiming, type EntryPlan, entryPlanShape, entryPlanSearch, isNightBlock, nearestFittingShownPct, bakerHours, bakerPct, parseDecimal, formatDecimal, normalizeEntryNightKept, nightFreeShownPct, uncovered, type YeastEntryCheck, type YeastEntryInput, type PrefermentPlanOption } from '../utils/yeastEntry';
import { REFEED_SHARE, feedBuild, feedLeft, jarHolds, starterActionLabelFor, starterBuild } from '../utils/starterBuild';
import { levainSplit } from '../utils/recipeStages';
import { bakedCountLabel } from '../utils/bakeCards';
import { waterSplit } from '../components/WaterPreparation';
import { type UnitSystem, cToDisplay, displayTemp, inputTempToC, tempUnit, formatClock, formatPlanClock, browserLanguage, clockRange, roundToQuarter, formatBakeDateTime, dayMonth, displayWeight, formatPercent, defaultUnits, enDateTag, gramsShown, setGramsShown, unitText, usEnglish, shoppingPlace, tempC } from '../utils/units';
import { localIngredientName, flourKindFor, yeastItemFor } from '../lib/countryIngredients';
import { formatCountdown, formatDuration } from '../utils/duration';
import {
  ALL_STYLES, OVEN_TYPES, BREAD_OVEN_TYPES, MIXER_TYPES, YEAST_TYPES, PREFERMENT_TYPES,
  PIZZA_STYLES, BREAD_STYLES, FLOUR_DATA, prefermentFlourPctFor, maxPrefermentPct,
  isLevainStyle, STYLE_DEFAULT_BLENDS, isStyleDefaultBlend, recipeFlourStrength, recipeFlourBlend, bigaCoolOffered, BIGA_WINDOWS, type BigaStorage,
  type BakeType, type StyleKey, type OvenType, type BreadOvenType, type AnyOvenType, type MixerType, type YeastType, type FlourBlend, type PrefermentType, poolishPeakHours, poolishPastPeakToleranceH,
  withMadeYeast,
} from '../data';
import {
  buildSchedule, setBriocheFridge, bedShape, fixedYeastDough, ballTimeOut, doughThermalPath, TARGET_FDT, type PlanLadder, calculateRecipe, recommendedHydration, FRIDGE_TIME_CHOICES, fridgeTimeOffered, fridgeTimeTiming, longestFittingFridgeTime, formatTime, formatPlanTime, requiredPrefWarmupH, requiredPrefCooldownH,
  type AvailabilityBlock, type EnteredYeastTiming, type ScheduleResult,
  starterBulkFactor, coolBulkStretch, COOL_BULK_FROM_C, raisedLevainFits, referenceStarterPct, prefTempAfterWarmup, sourdoughBulkH, sameDayLevainWindowH, hasCoherentScheduleShape, withLongerPreheat,
} from '../utils';
import { exitLeadFor, normalizeExitLead, planExitLead, type ExitLead } from '../utils/exitLead';
import { DEFAULT_WASTE_PCT, effectiveWastePct, restoredWastePct } from '../utils/doughAllowance';
import { getBreadProtocol } from '../utils/breadProfiles';
import { mergeNotes } from '../utils/bakeNotes';
import { simpleUsualOvenFor, usualOvenLine, assumedOvenLine, mixerLine, isStandardOven, rebakeUsualOven } from '../utils/usualOven';
import { carryNote, customizeLabel, customizeRowSub, customizeRowTitle, pizzaMenuName } from '../utils/setupCopy';
import { menuStatus, shoppingStatus, shoppingCoverage, shoppingDeadline, type ErrandPick } from '../utils/errandStatus';
import { breadNoun, bakeSubject, jarBakeName, focacciaTraySize } from '../utils/breadNames';
import { twinOrderWord, twinBakeWhen, jarRowName } from '../utils/twinBakes';
import { buildItems } from '@/app/components/Timeline';
import UnitInput from '@/app/components/UnitInput';
import { yeastRowLabel, autoPctPlaceholder, roundShownPct } from '../utils/yeastRow';
import { choosePrefermentYeastTiming, prefermentYeastTiming, prefermentWindowMiss, normalizePrefYeastOverride, prefermentYeastStorages, prefermentMassG, prefermentYeastBounds, PREF_YEAST_MIN_PCT, PREF_YEAST_MAX_PCT, type FlourPreferment } from '../utils/prefermentYeast';
import { buildMaestroContext, maestroBakerFacts, maestroPhases } from '../utils/maestroContext';
import { STYLE_HYDRATION_ZONES, FALLBACK_ZONE, dryRolledDough, DRY_DOUGH_OIL_FROM, DRY_DOUGH_OIL, ROLLED_OIL_MAX } from '../utils/hydrationZones';
import { hydrationWhySentence, hydrationWhyRows } from '../utils/hydrationWhy';
import { volumeText, measureOf, readRecipeView, writeRecipeView, type MeasureMode, type RecipeView } from '../utils/kitchenMeasures';
import { shortestHours } from '../utils/styleSpeed';
import { yeastSpoonMeasure } from '../utils/yeastMeasure';
import { isTraditionalOven, traditionalPreheatExtraMin, withHotProofPreheat } from '../utils/ovenPreheat';
import { applyEnabled, runApply, remainingBakeCheck, warnRefusedApply, STALE_DRAFT_REASON } from '../utils/applyGate';


// ── Constants ────────────────────────────────

const PIZZA_WEIGHT_TABLE: Record<string, [number, number, number, number][]> = {
  neapolitan: [
    [22, 195, 205, 215], [24, 205, 215, 225], [26, 220, 230, 240],
    [28, 235, 245, 255], [30, 250, 260, 270], [32, 260, 268, 276],
    [33, 264, 272, 280], [35, 270, 278, 280],
  ],
  // Round 59: contemporary Neapolitan, 250–270 g at 30–32 cm (Campionato Mondiale 2019 contemporanea; canotto
  // manifesto 260–270 g, ≤ 31 cm); the same table as the classic up to 32 cm.
  contemporary: [
    [24, 205, 215, 225], [26, 220, 230, 240], [28, 235, 245, 255],
    [30, 250, 260, 270], [32, 260, 270, 280],
  ],
  newyork: [
    [30, 240, 260, 280], [33, 275, 295, 315], [35, 300, 320, 340],
    [38, 335, 355, 375], [40, 360, 385, 405],
  ],
  sourdough: [
    [22, 200, 210, 220], [24, 210, 220, 230], [26, 225, 235, 248],
    [28, 240, 252, 264], [30, 255, 265, 278], [33, 268, 278, 288],
    [35, 278, 288, 295],
  ],
  pizza_romana: [
    // Round 125 (Tom, Chicago: a small "thin" came out thicker than a large "generous"): the same thickness at every size,
    // about 0.23 g/cm²: 200 g at 33 cm (Modernist Cuisine, thin crust), 166 g at 30 cm (King Arthur, tavern style), 150 g
    // at 28–30 cm (Baking Steel, thin crust); thin 10 % under, generous 15 % over.
    [24, 95, 105, 120],
    [26, 110, 125, 145],
    [28, 130, 145, 165],
    [30, 150, 165, 190],
    [32, 170, 190, 215],
    [33, 180, 200, 230],
    [35, 200, 225, 260],
  ],
};
const STYLE_HAS_DIAMETER = ['neapolitan', 'contemporary', 'newyork', 'sourdough', 'pizza_romana'];
const STYLE_DEFAULT_DIAMETER: Record<string, number> = { neapolitan: 30, contemporary: 30, newyork: 35, sourdough: 30, pizza_romana: 30 };
// Size choices under Adjust on Quantity.
// Pizza (cm): AVPN allows 22–35 cm for Neapolitan, with 280 g balls at 28–35 cm; home
// Neapolitan is usually 30–33 cm, so Large is 33. New York is 14–16 in at home (35–40 cm).
const PIZZA_SIZE_CHOICES: Record<string, number[]> = {
  neapolitan: [26, 30, 33], contemporary: [26, 30, 32], sourdough: [26, 30, 33], pizza_romana: [26, 30, 35], newyork: [30, 35, 40],
};
// Bread (dough per piece). The middle choice is the style's default weight. A baguette
// bakes to about 250 g (France.fr), from about 320 g of dough; a ficelle is about half.
// A 9 × 4 × 4 in Pullman tin takes about 800 g (The Perfect Loaf, pain de mie).
const BREAD_SIZE_CHOICES: Record<string, { grams: number; en: string; fr: string }[]> = {
  baguette: [{grams:160,en:'Ficelle',fr:'Ficelle'},{grams:320,en:'Baguette',fr:'Baguette'},{grams:450,en:'Bâtard',fr:'Bâtard'}],
  pain_campagne: [{grams:500,en:'Small loaf',fr:'Petit pain'},{grams:800,en:'Family loaf',fr:'Pain familial'},{grams:1200,en:'Large loaf',fr:'Grosse miche'}],
  pain_levain: [{grams:500,en:'Small loaf',fr:'Petit pain'},{grams:900,en:'Family loaf',fr:'Pain familial'},{grams:1200,en:'Large loaf',fr:'Grosse miche'}],
  pain_complet: [{grams:500,en:'Small loaf',fr:'Petit pain'},{grams:750,en:'Family loaf',fr:'Pain familial'},{grams:1200,en:'Large loaf',fr:'Grosse miche'}],
  pain_seigle: [{grams:500,en:'Small loaf',fr:'Petit pain'},{grams:700,en:'Family loaf',fr:'Pain familial'},{grams:1000,en:'Large loaf',fr:'Grand pain'}],
  pain_au_seigle: [{grams:500,en:'Small loaf',fr:'Petit pain'},{grams:800,en:'Family loaf',fr:'Pain familial'},{grams:1200,en:'Large loaf',fr:'Grosse miche'}],
  brioche: [{grams:300,en:'Small loaf',fr:'Petite brioche'},{grams:500,en:'Loaf tin',fr:'Brioche moule'},{grams:800,en:'Large loaf',fr:'Grande brioche'}],
  pain_mie: [{grams:450,en:'Small tin',fr:'Petit moule'},{grams:600,en:'Loaf tin',fr:'Moule à cake'},{grams:800,en:'Pullman 9×4×4 in',fr:'Pullman 23 cm'}],
  pain_viennois: [{grams:80,en:'Rolls',fr:'Petits pains'},{grams:200,en:'Viennoise',fr:'Baguette viennoise'},{grams:300,en:'Large',fr:'Grande'}],
  fougasse: [{grams:250,en:'Small',fr:'Petite'},{grams:400,en:'Classic',fr:'Classique'},{grams:600,en:'Large',fr:'Grande'}],
};
const STYLE_BALL_DEFAULTS: Record<string, number> = {
  neapolitan: 4, contemporary: 4, newyork: 4, pizza_romana: 4, roman: 2, pan: 2, sourdough: 4,
  pain_campagne: 1, pain_levain: 1, baguette: 4, pain_complet: 1,
  pain_seigle: 1, pain_au_seigle: 1, fougasse: 2, brioche: 6, pain_mie: 1, pain_viennois: 4,
};
const CORN_LABELS = ['Thin', 'Classic', 'Generous'];
const CORN_LABELS_FR = ['Fine', 'Classique', 'Généreuse'];

// ── Percentage stepper — salt · oil · sugar ─────────────────
// One definition. These were three near-copies that drifted apart: salt had
// no info dot and its own header layout, sugar's "+" had a 8px radius against
// everyone else's 12px, and only salt showed an inline note.
//
// No info dot, and no paragraph either. The guidance is a zone word in the
// same blue/sage/gold/coral semantics the sliders above already use, so the
// steppers read the way the rest of the screen does. A full sentence appears
// only where the value earns one — sugar past 2%, oil in a pizza oven. Both
// rows keep a reserved height so one column cannot shove its neighbours.
function PctStepper({
  label, display, onDec, onInc, reset, zone, note, children,
}: {
  label: string;
  display: string;
  onDec: () => void;
  onInc: () => void;
  reset?: { onReset: () => void; label: string };
  /** One or two words naming where this value sits, in the same colour
   *  semantics as the sliders above. Always shown. */
  zone?: { word: string; color: string };
  /** The exception, not the rule: a sentence only where the value earns one. */
  note?: string;
  children?: React.ReactNode;
}) {
  const btn: React.CSSProperties = {
    width: '28px', height: '28px', borderRadius: '14px', flexShrink: 0,
    border: '1.5px solid var(--border)', background: 'var(--cream)',
    fontSize: '15px', cursor: 'pointer', color: 'var(--char)',
    fontFamily: 'var(--font-ui)', lineHeight: 1, padding: 0,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  };
  return (
    <div style={{ minWidth: 0 }}>
      <div style={{
        position: 'relative', display: 'flex', alignItems: 'center', gap: '4px',
        minHeight: '20px', marginBottom: '8px',
      }}>
        <span style={{
          fontSize: '12px', color: 'var(--smoke)', textTransform: 'uppercase',
          letterSpacing: '.06em', fontFamily: 'var(--font-ui)', whiteSpace: 'nowrap',
        }}>{label}</span>
        {reset && (
          <button
            onClick={reset.onReset}
            style={{
              marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer',
              fontSize: '11px', color: 'var(--smoke)', fontFamily: 'var(--font-ui)',
              textDecoration: 'underline', padding: 0, whiteSpace: 'nowrap',
            }}
          >{reset.label}</button>
        )}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
        <button onClick={onDec} style={btn} aria-label="−">−</button>
        <span style={{
          flex: 1, textAlign: 'center', fontFamily: 'var(--font-ui)',
          fontSize: '13px', color: 'var(--char)', fontVariantNumeric: 'tabular-nums',
        }}>{display}</span>
        <button onClick={onInc} style={btn} aria-label="+">+</button>
      </div>
      <div style={{
        fontSize: '11px', lineHeight: 1.3, marginTop: '5px', minHeight: '15px',
        color: zone?.color ?? 'var(--smoke)', fontFamily: 'var(--font-ui)',
        textAlign: 'center',
      }}>{zone?.word ?? ''}</div>
      {note && (
        <div style={{
          fontSize: '12px', color: 'var(--smoke)', fontStyle: 'italic',
          lineHeight: 1.4, marginTop: '3px',
        }}>{note}</div>
      )}
      {children}
    </div>
  );
}

function pizzaWeightFromTable(sk: string, d: number, corn: number): number {
  const table = PIZZA_WEIGHT_TABLE[sk];
  if (!table) return 270;
  d = Math.max(table[0][0], Math.min(table[table.length - 1][0], d));
  for (let i = 0; i < table.length - 1; i++) {
    if (d >= table[i][0] && d <= table[i + 1][0]) {
      const r = (d - table[i][0]) / (table[i + 1][0] - table[i][0]);
      const w = table[i][corn + 1] + r * (table[i + 1][corn + 1] - table[i][corn + 1]);
      return Math.round(w / 5) * 5;
    }
  }
  return Math.round(table[table.length - 1][corn + 1] / 5) * 5;
}

// Diameter, crust and weight are three controls over two degrees of freedom:
// weight is what the table gives for a diameter and a crust. So editing weight
// has to move one of the other two, and which one is a real decision.
//
// It used to move the DIAMETER: asking for 270g at 30cm quietly made the pizza
// 33cm. But diameter is an intent — "I want 30cm pizzas" — and it should not
// drift because the baker wanted more dough. Crust is a description of how much
// dough sits on that area, which is exactly what weight expresses.
function cornFromWeight(sk: string, d: number, w: number): number {
  let best = 1, bestDiff = Infinity;
  for (let c = 0; c <= 2; c++) {
    const diff = Math.abs(pizzaWeightFromTable(sk, d, c) - w);
    if (diff < bestDiff) { bestDiff = diff; best = c; }
  }
  return best;
}

// True when the weight is exactly what the chosen crust gives at this
// diameter. When it is not, no crust segment is highlighted — the label would
// otherwise claim a precision the number does not have.
function crustMatchesWeight(sk: string, d: number, corn: number, w: number): boolean {
  return pizzaWeightFromTable(sk, d, corn) === w;
}

function getWeightBounds(sk: string | null, bt: string | null): { min: number; max: number; step: number } {
  // Round 65 (P1, Wei: 2 × 600 g pans read 2 × 500 g after a reload): a tray or pan pizza's piece is sized by its pan
  // (round 63, by area), often above a round pizza's 500 g; the restore clamped it to 500.
  if (bt !== 'bread' && sk && isPanPizzaStyle(sk)) return { min: 150, max: 4000, step: 5 };
  if (bt !== 'bread' || !sk) return { min: 150, max: 500, step: 5 };
  const profile = getBreadProtocol(sk);
  if (profile) return {min: Math.max(40, Math.floor(profile.portions.weight / 2 / 5) * 5), max: Math.max(400, profile.portions.weight * 3), step: 5};
  switch (sk) {
    case 'baguette':      return { min: 150, max: 450,  step: 10 };
    case 'pain_viennois': return { min: 50,  max: 300,  step: 10 };
    case 'brioche':       return { min: 150, max: 900,  step: 25 };
    case 'pain_mie':      return { min: 300, max: 1200, step: 25 };
    case 'pain_levain':
    case 'pain_campagne':
    case 'pain_complet':
    case 'pain_seigle':
    case 'pain_au_seigle': return { min: 300, max: 1500, step: 25 };
    default:              return { min: 200, max: 1200, step: 25 };
  }
}

// The styles' hydration zones live in app/utils/hydrationZones.ts (round 61: Maestro reads the same range).

// ── Step flow model ──────────────────────────
// One derived list per mode is the single source of truth for: the chip
// carousel, the "Étape N sur X" counter, Prev/Next targets and the
// missing-field CTA. Step `id`s stay the historical numbers so the existing
// advance()/restore/skip logic keeps working; the displayed position is the
// index in this list, so merging or hiding a step never means renumbering.
type StepDef = {
  id: number;
  chip: string;          // short label carried by the chip
  title: string;         // page title
  value: string | null;  // summary, null when the step has no answer
  // Short form for the summary bar when the full values no longer fit one
  // line. Only steps whose value is long need one; the rest fall back.
  short?: string | null;
  prefilled?: boolean;   // value is a code default, not a baker's decision
  /** Round 34: preselected from last time (Custom's Equipment and Flour): shown and passed like any step, never answered
   *  until the baker passes its page. */
  check?: boolean;
  gap: string;           // sentence used by the missing-field CTA
  // Which of the review page's four questions this step answers. Display
  // only — the flow, the ids and their order are untouched by it.
  group?: 'making' | 'kitchen' | 'dough' | 'plan';
};

type StepFlow = {
  steps: StepDef[];
  activeId: number;
  highestStep: number;
  locale: string;
  onJump: (id: number) => void;
  onGapJump: (id: number) => void;
  onPrev: (id: number) => void;
  onNext: (id: number) => void;
  nextIdFor: (id: number) => number;
  onGenerate: () => void;
  onReview?: () => void;
  /** Round 110 (2.5): where that way back leads when it is not the choices (after a recorded step: the Recipe). */
  reviewLabel?: string;
  editReturn?: { label: string; onReturn: () => void };
  showGenerate: boolean;
  generationBlocker?: SetupBlocker;
  generateLabel: string;
  onSeePlan: () => void;
  recipeGenerated: boolean;
  gapReturn: boolean;
  onGapReturn: () => void;
};

// ── Swipe between step pages ──────────────────
// Secondary to the buttons, never the only way anywhere: iOS Safari owns the
// first ~24px of the left edge for its own back gesture, so a swipe-back
// started there never reaches us.
function useStepSwipe(flow: StepFlow, enabled: boolean) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  React.useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    let sx = 0, sy = 0, live = false;
    const start = (e: TouchEvent) => {
      const t = e.touches[0];
      const target = e.target as HTMLElement | null;
      // Anything that drags or scrolls horizontally keeps its gesture:
      // range inputs, the chart's draggable diamonds, chip rows, carousels.
      // Any control keeps its own gesture. A tap that drifts sideways on a
      // button — the filter toggle, a chip, a stepper — could turn the page
      // under the baker's finger.
      if (target?.closest('button, a, input, select, textarea, svg, [role="button"], [data-noswipe]')) { live = false; return; }
      let n: HTMLElement | null = target;
      while (n && n !== el) {
        const ox = getComputedStyle(n).overflowX;
        if ((ox === 'auto' || ox === 'scroll') && n.scrollWidth > n.clientWidth) { live = false; return; }
        n = n.parentElement;
      }
      if (t.clientX < 24 || t.clientX > window.innerWidth - 8) { live = false; return; }
      live = true; sx = t.clientX; sy = t.clientY;
    };
    const end = (e: TouchEvent) => {
      if (!live) return;
      live = false;
      const t = e.changedTouches[0];
      const dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) < 60 || Math.abs(dy) > Math.abs(dx) * 0.58) return;
      const i = flow.steps.findIndex(x => x.id === flow.activeId);
      if (i < 0) return;
      if (dx < 0) { if (i < flow.steps.length - 1) flow.onNext(flow.activeId); }
      else        { if (i > 0) flow.onPrev(flow.activeId); }
    };
    el.addEventListener('touchstart', start, { passive: true });
    el.addEventListener('touchend', end, { passive: true });
    return () => {
      el.removeEventListener('touchstart', start);
      el.removeEventListener('touchend', end);
    };
  }, [flow, enabled]);
  return ref;
}

// A code default is a suggestion until the baker has moved past its page:
// passing through with Suivant counts as adopting it, which is exactly what
// highestStep already records.
function stepAnswered(s: StepDef, highest: number, list?: StepDef[]): boolean {
  if (s.value == null || s.check) return false;
  if (!s.prefilled) return true;
  // A default counts as adopted once the baker has moved past its page — but
  // there is no past the last page. Without this the final step's own CTA read
  // "Dough not confirmed" forever and jumped to the page it was already on.
  const isLast = list != null && list.length > 0 && list[list.length - 1].id === s.id;
  return isLast ? highest >= s.id : highest > s.id;
}

// ── My bake's answers, as the "Your bake" sheet lists them (BakeNavigator) ──
type BakeLink = {label:string; value?:string|null; disabled?:boolean; group?:'basics'|'custom'; onChoose:()=>void};
const sheetHeadStyle: React.CSSProperties = {
  fontFamily: 'var(--font-ui)', fontSize: '12px', letterSpacing: '.06em',
  textTransform: 'uppercase', color: 'var(--smoke)', padding: '14px 2px 4px',
};

// A populated step summary does not imply a valid baking protocol.
// Keep an actionable correction at the end of setup and on its review.
function SetupBlockerAction({flow,onJump}: {flow:StepFlow;onJump?:(id:number)=>void}) {
  const fr=flow.locale==='fr';
  const gap=flow.steps.find(step=>!stepAnswered(step,flow.highestStep,flow.steps));
  const blocker=flow.generationBlocker;
  // Style and quantity live outside the compact Organisation step list.
  // Keep the blocker's route even when its step is not displayed in this list.
  const targetId=gap?.id ?? blocker?.stepId ?? flow.steps.find(step=>step.group==='plan')?.id ?? flow.steps[0]?.id;
  if(targetId===undefined) return null;
  const reason=gap?.gap ?? blocker?.reason ?? (fr?'Vérifiez le planning avant de créer la recette.':'Review the schedule before creating the recipe.');
  const action=gap?.chip ?? blocker?.action ?? (fr?'Revoir le plan':'Review the plan');
  return <div style={{width:'100%'}}>
    <p role="status" style={{fontSize:13,color:'var(--ash)',margin:'0 0 8px'}}>{reason}</p>
    <button type="button" onClick={()=> (onJump??flow.onJump)(targetId)} style={{...NEXT_CTA,background:'var(--warm)',color:'#6B4423',border:'1.5px solid #6B4423',boxShadow:'none'}}>{action} →</button>
  </div>;
}

// ── Setup review ──────────────────────────────
function SetupReview({ flow, modeChip, onJump, onBackToRecipe, forward, busyRow, nameField, stale = false, reviewValues = {}, returnLabel, kitchenRow, starterRow, suggestedRows = {}, hideSuggested = false, fineTuneRow, reviewLabels = {}, checkIsLast = true }: {
  /** Round 55 (Bangkok: "As last time" on a first-ever bake): the steps to check came from last time, else defaults. */
  checkIsLast?: boolean;
  /** Round 41 (3): a Simple bake fine-tuned through Adjust lists its dough values ("60% water · 2.8% salt"). */
  fineTuneRow?: { value: string; onClick: () => void };
  /** A row's label in place of its step's (Simple's equipment row reads "Oven"). */
  reviewLabels?: Record<number, string>;
  /** Simple: rows the baker never chose stay out of the summary. */
  hideSuggested?: boolean;
  /** The busy times the plan avoids, under the bake time; only when there are some. */
  busyRow?: { value: string; onClick: () => void };
  /** With a current recipe: back to it on the left, on to the next section on the right. */
  forward?: { label: string; onClick: () => void };
  /** Once there is a recipe, My bake opens on the plan. */
  returnLabel?: string;
  /** One sentence naming the values Baker Hub proposed and the baker has not chosen. */
  /** Rows whose value the baker has not chosen yet: a small "suggested" tag on the row. */
  suggestedRows?: Record<string, boolean>;
  /** The kitchen temperature has its own screen; the review lists it as its own row. */
  kitchenRow?: { value: string; onClick: () => void };
  /** Simple sourdough: the "Your starter" answer, listed after the kitchen. */
  starterRow?: { value: string; onClick: () => void };
  nameField?: React.ReactNode;
  flow: StepFlow;
  modeChip?: { value: string; onClick: () => void; label?: string };
  onJump: (id: number) => void;
  onBackToRecipe: () => void;
  stale?: boolean;
  reviewValues?: Record<number, string | null | undefined>;
}) {
  const fr = flow.locale === 'fr';
  // Rows in the order the baker answered them: what, how much, the kitchen, when (and the busy
  // times), then what Custom adds (14 Nov 2026 audit).
  const steps = [...flow.steps.filter(s => s.group === 'making'), ...flow.steps.filter(s => s.group === 'plan'), ...flow.steps.filter(s => s.group !== 'making' && s.group !== 'plan')];
  const rows = [
    ...steps.flatMap(step => [
      ...(kitchenRow && step.group === 'plan' ? [{ key: 'kitchen-temperature', label: fr ? 'Température de la cuisine' : 'Kitchen temperature', value: kitchenRow.value, onClick: kitchenRow.onClick }] : []),
      ...(starterRow && step.group === 'plan' ? [{ key: 'starter', label: fr ? 'Votre levain' : 'Your starter', value: starterRow.value, onClick: starterRow.onClick }] : []),
      { key: String(step.id), label: reviewLabels[step.id] ?? (step.id===3 ? step.title : step.id===10 ? (fr ? 'Peaufiner la pâte' : 'Fine-tune the dough') : step.chip), value: reviewValues[step.id] ?? step.value ?? step.gap, check: !!step.check, onClick: () => onJump(step.id) },
      ...(busyRow && step.group === 'plan' ? [{ key: 'busy', label: fr ? 'Moments occupés' : 'Busy times', value: busyRow.value, onClick: busyRow.onClick }] : []),
    ]),
    ...(fineTuneRow ? [{ key: 'fine-tune', label: fr ? 'Peaufiner la pâte' : 'Fine-tune the dough', value: fineTuneRow.value, onClick: fineTuneRow.onClick }] : []),
  // Only what the baker chose: assumed values are not listed in Simple.
  ].filter(row => !(hideSuggested && flow.recipeGenerated && suggestedRows[row.key]));
  return (
    <div>
      {/* Round 76 (owner): once there is a recipe the screen asks what to change; before it, the walk's own review. */}
      <h1 className="bh-page-title">{flow.recipeGenerated ? (fr ? 'Que souhaitez-vous modifier\u00a0?' : 'What would you like to change?') : (fr ? 'Revoir mes choix' : 'Review my choices')}</h1>
      {nameField}
      <div>
        {rows.map(row => (
          <div key={row.key} className="bh-choice-row">
            <div style={{ flex: 1, minWidth: 0 }}>
              <span className="bh-choice-label">{row.label}</span>
              <strong className="bh-choice-value">{row.value}</strong>
              {'check' in row && row.check && <span data-review-check style={{ display: 'block', fontSize: '13px', color: 'var(--smoke)', marginTop: 2 }}>{checkIsLast ? (fr ? 'Comme la dernière fois — à vérifier' : 'As last time — to check') : (fr ? 'Par défaut — à vérifier' : 'Default — to check')}</span>}
            </div>
            <button onClick={row.onClick} aria-label={fr ? `Modifier : ${row.label}` : `Edit: ${row.label}`} className="bh-act">{fr ? 'Modifier' : 'Edit'}</button>
          </div>
        ))}
      </div>
      {/* Customizing is the optional next step, not a mode to review: one quiet link. */}
      {modeChip && <button type="button" data-mode-switch className="bh-back-action" style={{ minHeight: 44, marginTop: 12, paddingLeft: 0 }} onClick={modeChip.onClick}>{modeChip.value === 'simple' ? (modeChip.label ?? (fr ? 'Personnaliser ma recette' : 'Customize my bake')) : (fr ? 'Revenir aux réglages conseillés' : 'Use the recommended settings')}</button>}
      <BottomActions>{flow.steps.some(step => step.check) ? <div style={{marginTop:22}}><SetupBlockerAction flow={flow} onJump={onJump} /></div> : forward && flow.recipeGenerated && !stale ? <>
        <button type="button" className="bh-back-action" onClick={onBackToRecipe}>{fr ? 'Retour à la recette' : 'Back to Recipe'}</button>
        <button type="button" data-review-forward style={NEXT_CTA} onClick={forward.onClick}>{forward.label}</button>
      </> : (flow.recipeGenerated || flow.showGenerate) ? (
        <button onClick={onBackToRecipe} style={NEXT_CTA}>
          {returnLabel && flow.recipeGenerated ? returnLabel : !flow.recipeGenerated ? (fr ? 'Créer ma recette' : 'Create my recipe') : stale ? (fr ? 'Mettre à jour la recette' : 'Update recipe') : (fr ? 'Retour à la recette' : 'Back to Recipe')}
        </button>
      ) : <div style={{marginTop:22}}><SetupBlockerAction flow={flow} onJump={onJump} /></div>}</BottomActions>
    </div>
  );
}

// Compact row for the progress sheet.
function SetupRow({ step, ok, onClick, inset, last }: {
  step: StepDef; ok: boolean; onClick: () => void;
  inset?: boolean; last?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      style={{
        display: 'flex', alignItems: 'center', gap: '12px', width: '100%',
        padding: inset ? '13px 15px' : '14px 2px',
        background: 'none', border: 'none',
        borderBottom: last ? 'none' : '1px solid var(--border)',

        cursor: 'pointer', fontFamily: 'var(--font-ui)', minHeight: '44px',
        textAlign: 'left',
      }}
    >
      <span style={{ ...sheetKeyStyle, width: inset ? '84px' : '96px' }}>{step.chip}</span>
      <span style={{ flex: 1, fontSize: '14.5px', textAlign: 'left', lineHeight: 1.35 }}>
        {ok ? (
          <span style={{ fontWeight: 600, color: 'var(--char)' }}>
            {step.value}
          </span>
        ) : (
          <span style={{ color: '#9C8248', fontWeight: 400 }}>
            <span style={{
              display: 'inline-block', width: '6px', height: '6px',
              borderRadius: '50%', background: 'var(--gold)',
              marginRight: '6px', verticalAlign: '1px',
            }} />
            {step.gap}
          </span>
        )}
      </span>
      <SheetChevron />
    </button>
  );
}

const sheetRowStyle: React.CSSProperties = {
  display: 'flex', alignItems: 'center', gap: '12px', width: '100%',
  padding: '14px 2px', background: 'none', border: 0, borderBottom: '1px solid var(--border)',
  cursor: 'pointer', fontFamily: 'var(--font-ui)', minHeight: '44px',
};
const sheetKeyStyle: React.CSSProperties = {
  fontSize: '12px', letterSpacing: '.06em', textTransform: 'uppercase',
  color: 'var(--smoke)', width: '104px', flexShrink: 0, textAlign: 'left',
};
function SheetChevron() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#B0A69B"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }} aria-hidden="true">
      <polyline points="9 6 15 12 9 18" />
    </svg>
  );
}

// Every forward move in the journey wears the same button: Suivant between
// step pages, Generer ma recette at the end of setup, Planifier ma Pizza Party
// at the end of the protocol. They were three different shapes for one idea.
// NEXT_CTA and BACK_CTA now live in app/lib/navButtons so Pizza Party can
// use the same objects. #6B4423 became var(--terra), which is that exact
// value — the token was already the crust brown.

// ── One step = one page ───────────────────────

// ── Style is not an optional input ───────────────────────────
// It IS the fermentation biology: Neapolitan is 24h cold + 2h room, Roman is
// 6h at room temperature and never sees a fridge. Without it there is no
// dough to schedule, so a plan is not a degraded answer, it is a fabricated
// one — and it silently rewrites itself the moment a style is picked.
//
// Three engines used to disagree about an unset style. The recommender fell
// back to no cold retard at all, buildSchedule fell back to Neapolitan, and
// the recipe refused outright. That is how a 4-hour plan appeared under a
// 26-hour curve. All three now agree: no style, no plan.
//
// This is not a new gate. Style is already step 1; the only way to reach the
// plan without it is jumping backwards. This just makes the plan step honour
// an order the flow already asserts.
function NeedsStyleFirst({ fr, onChoose }: { fr: boolean; onChoose: () => void }) {
  return (
    <div style={{ padding: '8px 0 4px' }}>
      <p style={{
        fontSize: '13px', color: 'var(--smoke)', fontFamily: 'var(--font-ui)',
        lineHeight: 1.55, margin: '0 0 16px',
      }}>
        {fr
          ? 'Choisissez un style pour adapter les ingrédients et le planning.'
          : 'Choose a style to tailor the ingredients and schedule.'}
      </p>
      <button
        onClick={onChoose}
        style={{
          ...NEXT_CTA,
          background: 'var(--warm)', color: '#6B4423',
          border: '1.5px solid #6B4423', boxShadow: 'none',
          fontFamily: 'var(--font-ui)', fontSize: '14px', fontWeight: 600,
        }}
      >
        {fr ? 'Choisir le style →' : 'Choose your style →'}
      </button>
    </div>
  );
}

function SessionReplacementNotice({ fr, localOnly }: { fr: boolean; localOnly: boolean }) {
  return <>
    <p style={{ margin: 0, fontSize: '17px', fontWeight: 600, color: 'var(--char)', fontFamily: 'var(--font-ui)' }}>
      {localOnly ? (fr ? 'Cette fournée est conservée sur cet appareil' : 'This bake is saved on this device') : (fr ? 'Conserver cette version avant de recommencer ?' : 'Keep this version before starting again?')}
    </p>
    <p style={{ margin: '0 0 6px', fontSize: '14px', color: 'var(--smoke)', fontFamily: 'var(--font-ui)', lineHeight: 1.5 }}>
      {fr ? 'Une nouvelle fournée remplacera la reprise sur cet appareil. Pour conserver cette version dans votre historique, enregistrez-la dans votre compte.' : 'A new bake will replace the resume saved on this device. Save this version to your account to keep it in your history.'}
    </p>
  </>;
}

function eggShoppingLabel(grams: number, fr: boolean): string {
  const count = Math.ceil(grams / 50);
  return fr ? `Œufs sans coquille — environ ${count} œuf${count > 1 ? 's' : ''} de 50 g sans coquille ; peser, les tailles varient` : `Eggs without shells — about ${count} egg${count > 1 ? 's' : ''} at 50 g without shell each; weigh, sizes vary`;
}

function bakeQuantityLabel(count: number, bakeType: string | null, styleKey: string | null, fr: boolean): string {
  const noun = bakeType === 'bread'
    ? styleKey === 'piadina' ? (count === 1 ? 'piadina' : 'piadinas')
      : breadNoun(styleKey, count, fr)
    : count === 1 ? 'pizza' : 'pizzas';
  return `${count} ${noun}`;
}

/** The bake's title until the baker names it: what is made, when it is eaten, the day.
 *  "Pizza night · Sun 15 Nov", "Pizza lunch · Sat 14 Nov", "Baguettes · Sat 14 Nov". */
function autoBakeTitle(bakeType: string | null, styleKey: string | null, count: number, bakeAt: Date | null, fr: boolean, styleName: string, bakeHour?: number): string {
  const what = bakeTitleName(bakeType, styleKey, count, bakeHour ?? (bakeAt ? bakeAt.getHours() : undefined), fr, styleName);
  if (!bakeAt || !Number.isFinite(+bakeAt)) return what;
  const day = new Intl.DateTimeFormat(fr ? 'fr-FR' : enDateTag(), { weekday: 'short', day: 'numeric', month: 'short' }).format(bakeAt);
  return `${what} · ${day}`;
}

/** The title on the recipe, renamed in place. Until the baker types a name it shows the
 *  automatic one; clearing it, or leaving it unchanged, keeps the automatic one. */
function BakeTitleField({ value, auto, fr, onCommit }: { value: string; auto: string; fr: boolean; onCommit: (name: string) => void }) {
  // The bake's name is the Recipe's heading; tapping it (or the pencil) renames it in place.
  const [draft, setDraft] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const editing = draft !== null;
  useEffect(() => { if (editing) { input.current?.focus(); input.current?.select(); } }, [editing]);
  const start = () => setDraft(value || auto);
  const commit = () => { const name = (draft ?? '').trim(); onCommit(name && name !== auto ? name : ''); setDraft(null); };
  // The page-title style used across the site (.bh-page-title), so the input matches the heading.
  const font = { fontFamily: 'var(--font-display, Georgia, serif)', fontWeight: 700, letterSpacing: '-.015em', color: 'var(--char)' } as const;
  return <div data-bake-title-field style={{ display: 'flex', alignItems: 'center', gap: 4, minHeight: 44 }}>
    {editing
      ? <input ref={input} data-bake-title-input className="bh-page-title" aria-label={fr ? 'Nom de la fournée' : 'Bake name'} value={draft} maxLength={100} enterKeyHint="done"
          onChange={e => setDraft(e.target.value)} onBlur={commit}
          onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') setDraft(null); }}
          style={{ ...font, flex: 1, minWidth: 0, border: 0, borderRadius: 6, padding: '4px 6px', margin: '0 -6px', background: 'var(--warm)' }} />
      // Round 114: the title itself renames (no pencil, no dashed line); "Name" in My choices says so in words.
      : <h1 className="bh-page-title" data-bake-title style={{ margin: 0, minWidth: 0 }}><button type="button" data-bake-rename aria-label={`${value || auto} · ${fr ? 'Renommer la fournée' : 'Rename this bake'}`} onClick={start}
          style={{ minHeight: 44, padding: 0, border: 0, background: 'transparent', font: 'inherit', letterSpacing: 'inherit', lineHeight: 'inherit', color: 'inherit', textAlign: 'left', cursor: 'text' }}>{value || auto}</button></h1>}
  </div>;
}

/** Round 114: the bake's name among My choices, renamed in place as on the Recipe. */
function BakeNameRow({ value, auto, fr, onCommit }: { value: string; auto: string; fr: boolean; onCommit: (name: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => { const name = (draft ?? '').trim(); onCommit(name && name !== auto ? name : ''); setDraft(null); };
  return <div className="bh-choice-row" data-name-row>
    <div style={{ flex: 1, minWidth: 0 }}>
      <span className="bh-choice-label">{fr ? 'Nom' : 'Name'}</span>
      {draft !== null
        ? <input autoFocus aria-label={fr ? 'Nom de la fournée' : 'Bake name'} value={draft} maxLength={100} enterKeyHint="done" onChange={e => setDraft(e.target.value)} onFocus={e => e.currentTarget.select()} onBlur={commit}
            onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') setDraft(null); }} style={{ width: '100%', minHeight: 44, padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 8, background: 'var(--paper)', color: 'var(--char)', font: 'inherit', fontSize: 16 }} />
        : <strong className="bh-choice-value">{value || auto}</strong>}
    </div>
    {draft === null && <button type="button" className="bh-act" aria-label={fr ? 'Modifier : Nom' : 'Edit: Name'} onClick={() => setDraft(value || auto)}>{fr ? 'Modifier' : 'Edit'}</button>}
  </div>;
}

function StepActions({ children }: { children: React.ReactNode }) {
  return <BottomActions>{children}</BottomActions>;
}

function StepPage({ flow, id, children, nextOverride, backOverride }: { flow: StepFlow; id: number; children: React.ReactNode; nextOverride?: React.ReactNode; backOverride?: React.ReactNode }) {
  if (flow.activeId !== id) return null;
  const idx  = flow.steps.findIndex(s => s.id === id);
  const step = flow.steps[idx];
  if (!step) return null;
  const fr     = flow.locale === 'fr';
  const isLast = idx === flow.steps.length - 1;
  const gap    = flow.steps.find(s => !stepAnswered(s, flow.highestStep, flow.steps));

  const nextStyle = NEXT_CTA;  // A dead button is a dead end: the CTA stays live and names what's missing.
  const missingStyle: React.CSSProperties = {
    ...nextStyle,
    background: 'var(--warm)', color: '#6B4423',
    border: '1.5px solid #6B4423', boxShadow: 'none',
    fontFamily: 'var(--font-ui)', fontSize: '14px', fontWeight: 600,
  };

  let next: React.ReactNode = null;
  if (id === 1 && !step.value) {
    next = <div style={{ width: '100%' }}>
      <p className="bh-visually-hidden">{fr ? 'Sélectionnez un style pour continuer.' : 'Select a style to continue.'}</p>
      <button disabled style={{ ...nextStyle, opacity: 0.5, cursor: 'not-allowed' }}>{fr ? 'Continuer' : 'Continue'}</button>
    </div>;
  } else if (flow.gapReturn && !isLast) {
    // Filling one gap should hand the baker straight to the next one. Bouncing
    // back to the last step to be told what is still missing makes them walk
    // the same loop once per gap. This step counts as settled the moment they
    // leave it, so it is excluded when looking for what is next.
    // FORWARD ONLY. Searching for any unanswered step and merely excluding
    // this one lets two genuinely-empty steps hand the baker back and forth
    // for ever — Style → Yeast → Style. Only ever looking at steps after this
    // one makes the chain monotonic, so it has to end at the plan.
    const lastId = flow.steps[flow.steps.length - 1].id;
    const found = flow.steps.slice(idx + 1).find(s => !stepAnswered(s, flow.highestStep, flow.steps));
    const nextGap = found && found.id !== lastId ? found : undefined;
    // Name where the button GOES, never what is absent. A step that is not
    // set yet is the normal state of almost every step for almost all of the
    // journey; saying so on every screen turns a guided flow into a list of
    // failures. The gap sentences still exist on the review page and in the
    // sheet, where they describe a state rather than block a baker who is
    // simply walking forward.
    next = nextGap
      ? <button onClick={flow.onGapReturn} style={nextStyle}>
          {nextGap.chip} →
        </button>
      : <button onClick={flow.onGapReturn} style={nextStyle}>
          {flow.steps.at(-1)?.chip} →
        </button>;
  } else if (isLast) {
    if (gap?.id === id) {
      // The missing field is already on this page: never link back to itself.
      next = <div style={{ width: '100%' }}>
        <p style={{ fontSize: '14px', color: 'var(--smoke)', margin: '0 0 8px' }}>{step.group === 'plan' ? (fr ? 'Choisissez un horaire de cuisson ci-dessus.' : 'Choose a cooking time above.') : step.gap}</p>
        <button disabled style={{ ...nextStyle, opacity: 0.5, cursor: 'not-allowed' }}>{fr ? 'Continuer' : 'Continue'}</button>
      </div>;
    } else if (gap) {
      // Outlined here, because on the final step an unfilled one really is
      // what stands between the baker and a recipe — but named, not accused.
      next = <button onClick={() => flow.onGapJump(gap.id)} style={missingStyle}>
        {gap.chip} →
      </button>;
    } else if (flow.showGenerate) {
      next = <button onClick={flow.onGenerate} style={nextStyle}>{flow.generateLabel}</button>;
    } else if (flow.recipeGenerated) {
      next = <button onClick={flow.onSeePlan} style={nextStyle}>{fr ? 'Voir les ingrédients →' : 'View ingredients →'}</button>;
    } else {
      next = <SetupBlockerAction flow={flow} />;
    }
  } else {
    // Label the step Suivant actually reaches, not the one that happens to sit
    // next in the list: with profile-answered steps skipped, "Suivant :
    // Équipement" was landing on Climat.
    const destination = flow.steps.find(s => s.id === flow.nextIdFor(id));
    next = <button data-bh-forward type="button" onClick={() => flow.onNext(id)} style={nextStyle}>
      {destination?.chip ?? (fr ? 'Mes choix' : 'My choices')} →
    </button>;
  }

  // Both pages move together — only the incoming one animating reads as a
  // swap rather than a displacement, which is what loses the eye.
  return (
    <div id={`step-${id}`} key={id} className="bh-step-page">
      {/* No step counter here: the summary bar above carries it, and two
          "3 of 9" forty pixels apart is just noise. */}
      {/* Round 67 (06): the bake-time screen's title at 24 px, so the plan summary under it reads as its one subject. */}
      {/* Round 114: the bake-time screen is headed by its question; the step's own title stays for screen readers. */}
      <h1 className={step.group === 'plan' ? 'bh-visually-hidden' : 'bh-page-title'}>{step.title}</h1>

      {children}

      {isLast && !flow.editReturn && nextOverride === undefined && flow.onReview && <button type="button" className="bh-back-action" onClick={flow.onReview}>{fr ? 'Revoir mes choix' : 'Review my choices'}</button>}

      {nextOverride !== null && <StepActions>
        {backOverride ?? <button type="button" className="bh-back-action" onClick={()=>flow.editReturn ? flow.onReview?.() : flow.onPrev(id)}><BackLabel text={flow.editReturn ? (flow.reviewLabel ?? (fr?'Retour à mes choix':'Back to my choices')) : (fr?'Étape précédente':'Previous step')}/></button>}
        {nextOverride !== undefined ? nextOverride : flow.editReturn ? <button type="button" style={nextStyle} onClick={flow.editReturn.onReturn}>{flow.editReturn.label}</button> : next}
      </StepActions>}
    </div>
  );
}

// ── Preparation timing summary ────────────────
// Timing lives in Preparation, not on the recipe: the first action, the bake,
// and — in Simple, where it was assumed rather than asked — the kitchen
// temperature the times depend on.
/** Adjust timing once the dough is mixed (round 26, owner B1.4): the dough exists, so only the steps still to come
 *  move, from the recorded mix. One question, the bake time; never setup, never "Start Dough would be … passed",
 *  never a preferment. */
/** Round 46 (B): "Sat 9:45am → Sun 11:30am"; on one day "Sat 9:30am → 3:00pm" (FR « sam. 9h45 → dim. 11h30 »). */
function prepRange(from:Date,to:Date,locale:string){
  const fr=locale==='fr', day=(d:Date)=>d.toLocaleDateString(fr?'fr-FR':enDateTag(),{weekday:'short'});
  const a=`${day(from)} ${formatClock(from,locale)}`;
  return from.toDateString()===to.toDateString()?`${a} → ${formatClock(to,locale)}`:`${a} → ${day(to)} ${formatClock(to,locale)}`;
}
function RemainingTimingEditor({fr,mixAt,notMixed=false,onMore,bakeAt,onApply,onClose,describe}:{/** The planner, for a change the ready starter's mix cannot hold. */onMore?:()=>void;fr:boolean;mixAt:number;/** The mix still to come, kept at its time (round 128). */notMixed?:boolean;bakeAt:Date;onApply:(bake:Date)=>boolean;onClose:()=>void;
  /** Round 104: what this bake time really changes, from the plan; `blocked` when it would move a step already done. */
  describe?:(bake:Date)=>{text:string;blocked:boolean;near?:Date|null}|null}){
  const local=(d:Date)=>{const x=new Date(d);x.setMinutes(x.getMinutes()-x.getTimezoneOffset());return x.toISOString().slice(0,16);};
  const [value,setValue]=React.useState(local(bakeAt));
  // Round 99: the button and its handler ask one check (`remainingBakeCheck`); a tap it refuses (the clock passed the
  // time since it was shown) keeps the editor open and says why, under the time.
  const [refused,setRefused]=React.useState<{value:string;reason:string|null}|null>(null);
  // The clock the shown check reads: when the editor opened or the time was last typed (the tap reads its own).
  const [shownAt,setShownAt]=React.useState(()=>Date.now());
  const check=remainingBakeCheck(value,mixAt,shownAt,fr);
  const refusal=refused?.value===value?refused:null;
  const told=check.valid&&check.value&&describe?describe(check.value):null;
  const valid=applyEnabled(true,check,!!refusal)&&!told?.blocked;
  const reason=refusal?(refusal.reason??STALE_DRAFT_REASON[fr?'fr':'en']):(!check.valid&&value?check.reason:null);
  const locale=fr?'fr':'en';
  return <div data-remaining-timing style={{display:'flex',flexDirection:'column',gap:8,padding:'4px 0 10px'}}>
    <p data-remaining-line={told?(told.blocked?'blocked':'change'):'plain'} role="status" style={{margin:0,fontSize:15,lineHeight:1.45,color:'var(--char)'}}>{told?told.text:/* Round 110 (2.1): no time here (the mix's one time is on its step). */notMixed?(fr?`Pétrissage toujours à ${formatClock(new Date(mixAt),'fr')}, avec le levain prêt\u00a0: seule la suite bouge.`:`The mix stays at ${formatClock(new Date(mixAt),'en')}, with the starter ready: only what follows moves.`):fr?'Pâte pétrie\u00a0: seules les étapes à venir bougent.':'Dough mixed: only the steps still to come move.'}</p>
    <label style={{display:'flex',flexDirection:'column',gap:4,fontSize:15}}>{fr?'Heure de cuisson':'Bake time'}
      <input type="datetime-local" step={900} value={value} onChange={e=>{setValue(e.target.value);setShownAt(Date.now());}}
        onBlur={()=>{/* Round 127 (Dan: 6:20pm typed, 6:15 on Home): the plan is on the quarter hour, so the time is too, never earlier. */const t=+new Date(value);if(Number.isFinite(t)&&t%900000)setValue(local(new Date(Math.ceil(t/900000)*900000)));}} style={{minHeight:44,padding:'0 8px',border:'1px solid var(--border)',borderRadius:8,maxWidth:260}}/></label>
    {reason&&<p data-remaining-reason role="status" style={{margin:0,fontSize:15,lineHeight:1.45,color:'var(--char)'}}>{reason}</p>}
    {/* Round 144 (Luca, Nok: "Nearest time: 3:45pm" could not be tapped). */}
    {told?.blocked&&told.near&&<button type="button" className="bh-act" data-remaining-near style={{justifyContent:'flex-start'}} onClick={()=>{setValue(local(told.near!));setShownAt(Date.now());}}>{fr?`Prendre ${formatClock(told.near,'fr')}`:`Use ${formatClock(told.near,'en')}`}</button>}
    <span style={{display:'flex',flexWrap:'wrap',gap:8}}>
      <button type="button" data-remaining-apply disabled={!valid} style={{...SECONDARY_CTA,width:'auto',minHeight:44,padding:'8px 14px',...(valid?{}:{opacity:.5,cursor:'default'})}} onClick={()=>{
        runApply('remaining-timing',true,()=>remainingBakeCheck(value,mixAt,Date.now(),fr),checked=>{if(!onApply(checked.value!))setRefused({value,reason:null});},
          reason=>setRefused({value,reason}));}}>{fr?'Mettre à jour les horaires':'Update times'}</button>
      <button type="button" className="bh-section-back" style={{minHeight:44}} onClick={onClose}>{fr?'Annuler':'Cancel'}</button>
      {onMore&&<button type="button" className="bh-section-back" data-remaining-more style={{minHeight:44}} onClick={onMore}>{fr?'Changer aussi le pétrissage':'Change the mix too'}</button>}
    </span>
  </div>;
}

/** Round 125 (Tom, Mei: guests join or cancel once the dough is mixed, and no screen could say so): the dough made is
 *  divided differently; its weight, and so its plan and recipe, stay. Shaped balls keep their number. */
function RedivideEditor({fr,pizza,count,eachG,bounds,shaped,canReshape,quantity,weight,onApply,onClose}:{/** Shaped balls with time to relax again before the bake. */canReshape:boolean;fr:boolean;pizza:boolean;count:number;eachG:number;bounds:{min:number;max:number};shaped:boolean;quantity:(n:number)=>string;weight:(g:number)=>string;onApply:(n:number)=>void;onClose:()=>void}){
  const [n,setN]=React.useState(count);
  const each=count*eachG/n,fits=(k:number)=>k>=1&&count*eachG/k>=bounds.min&&count*eachG/k<=bounds.max;
  const step=(k:number,label:string,sign:string)=><button type="button" aria-label={label} disabled={!fits(k)} style={{...SECONDARY_CTA,width:44,minHeight:44,padding:0,...(fits(k)?{}:{opacity:.4,cursor:'default'})}} onClick={()=>setN(k)}>{sign}</button>;
  return <div data-redivide style={{display:'flex',flexDirection:'column',gap:8,padding:'4px 0 10px',fontSize:15,lineHeight:1.45,color:'var(--char)'}}>
    <p style={{margin:0}}>{shaped?(fr?`Déjà façonné\u00a0: ${quantity(count)}.`:`Already shaped: ${quantity(count)}.`)+(pizza?(fr?' Vous en cuisez moins\u00a0? Ne choisissez que celles-là dans vos pizzas.':' Baking fewer? Choose only those in your pizzas.')+/* round 130 (Omar: "press the balls together", one pan, two hours left) */(canReshape?fr?' Une de plus\u00a0? Réunissez les pâtons, divisez et boulez de nouveau, puis laissez-les se détendre au moins 4 h.':' One more? Press the balls together, divide and round them again, then let them relax for at least 4 h.':''):'')
      :fr?'La pâte est pétrie\u00a0: divisez-la autrement.':'The dough is mixed: divide it differently.'}</p>
    {(!shaped||canReshape)&&<span style={{display:'flex',alignItems:'center',gap:12}}>{step(n-1,fr?'Une de moins':'One fewer','−')}<strong data-redivide-count aria-live="polite">{quantity(n)} · {weight(each)}</strong>{step(n+1,fr?'Une de plus':'One more','+')}</span>}
    <span style={{display:'flex',flexWrap:'wrap',gap:8}}>
      {(!shaped||canReshape)&&<button type="button" data-redivide-apply disabled={n===count} style={{...SECONDARY_CTA,width:'auto',minHeight:44,padding:'8px 14px',...(n===count?{opacity:.5,cursor:'default'}:{})}} onClick={()=>onApply(n)}>{shaped?(fr?'Je les façonne à nouveau maintenant':'I’m reshaping them now'):fr?'Diviser ainsi':'Divide it this way'}</button>}
      <button type="button" className="bh-section-back" style={{minHeight:44}} onClick={onClose}>{shaped&&!canReshape?(fr?'Fermer':'Close'):(fr?'Annuler':'Cancel')}</button>
    </span>
  </div>;
}

function PreparationTimingSummary({fr,locale,startAt,startLabel,bakeAt,helperAt,assumedKitchen,calendarOutdated,clash,clashText,nightLine,onAdjustTiming,onAddToCalendar,afterMix}:{calendarOutdated?:boolean;clash?:boolean;clashText?:string;nightLine?:React.ReactNode;fr:boolean;locale:string;startAt:Date;startLabel?:string;bakeAt:Date;helperAt?:Date;assumedKitchen?:React.ReactNode;onAdjustTiming:()=>void;onAddToCalendar?:()=>void;
  /** The mix is recorded: Adjust timing edits the bake time here and moves only the remaining steps (round 26). */
  afterMix?:{mixAt:number;onApply:(bake:Date)=>boolean;describe?:(bake:Date)=>{text:string;blocked:boolean}|null}}){
  // The start and bake times are the page's line under its title; this keeps what acts on them.
  void startLabel; void startAt;
  const [editing,setEditing]=React.useState(false);
  return <section data-preparation-timing aria-label={fr?'Horaires':'Timing'} style={{margin:'0 0 8px'}}>
    {helperAt&&<p data-helper-step style={{margin:'0 0 4px',fontSize:15,color:'var(--char)'}}>{fr?'Vous, ou quelqu’un d’autre, sortez la pâte du réfrigérateur':'You or someone else takes the dough out of the fridge'} · {formatBakeDateTime(helperAt,locale)}</p>}
    {assumedKitchen}
    {/* A recorded step (mixed early, poolish late) that leaves the rest of the plan unworkable: said here, where
        the baker is, with Adjust timing beside it; the bake-day guide stays open (17 Nov 2026 retention round 2). */}
    {clash && <p data-plan-clash role="status" style={{margin:'0 0 4px',fontSize:15,color:'var(--char)'}}>{clashText}</p>}
    {nightLine}
    {calendarOutdated && <p data-calendar-outdated style={{margin:'8px 0 0',fontSize:14,lineHeight:1.45,color:'var(--ash)'}}>{fr?'Les étapes ont changé depuis votre ajout à l’agenda. Ajoutez le plan à nouveau pour le mettre à jour.':'The steps have changed since you added this plan to your calendar. Add it again to update it.'}</p>}
    <span style={{display:'flex',flexWrap:'wrap',gap:'0 18px'}}>
      <button type="button" className="bh-section-back" style={{minHeight:44}} aria-expanded={afterMix?editing:undefined} onClick={afterMix?()=>setEditing(!editing):onAdjustTiming}>{fr?'Ajuster les horaires':'Adjust timing'}</button>
      {onAddToCalendar&&<button type="button" data-add-calendar className="bh-section-back" style={{minHeight:44}} onClick={onAddToCalendar}>{calendarOutdated?(fr?'Mettre à jour mon agenda':'Update my calendar'):(fr?'Ajouter à mon agenda':'Add to my calendar')}</button>}
    </span>
    {afterMix&&editing&&<RemainingTimingEditor fr={fr} mixAt={afterMix.mixAt} bakeAt={bakeAt} describe={afterMix.describe} onApply={bake=>{const applied=afterMix.onApply(bake);if(applied)setEditing(false);return applied;}} onClose={()=>setEditing(false)}/>}
  </section>;
}

// The Preheat time on the plan, earlier only (a longer preheat); applied with the plan's own "Update recipe".
function PreheatTimeEditor({fr,at,bakeAt,baseMin,onApply}:{fr:boolean;at:Date;bakeAt:Date;baseMin:number;onApply:(minutes:number)=>void}){
  const hm=(d:Date)=>`${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
  const [value,setValue]=React.useState(hm(at));
  const [h,m]=value.split(':').map(Number);
  const chosen=new Date(bakeAt);chosen.setHours(h||0,m||0,0,0);if(+chosen>=+bakeAt)chosen.setDate(chosen.getDate()-1);
  const minutes=Math.round((+bakeAt-+chosen)/60000);
  const valid=Number.isFinite(minutes)&&minutes>=baseMin&&minutes<=baseMin+120;
  return <div style={{display:'flex',flexWrap:'wrap',gap:8,alignItems:'center',padding:'4px 0 10px'}}>
    <input type="time" step={900} aria-label={fr?'Préchauffer le four':'Preheat the oven'} value={value} onChange={e=>setValue(e.target.value)} style={{minHeight:44,padding:'0 8px',border:'1px solid var(--border)',borderRadius:8}}/>
    <button type="button" disabled={!valid} style={{...SECONDARY_CTA,width:'auto',minHeight:44,padding:'8px 14px'}} onClick={()=>onApply(minutes)}>{fr?'Mettre à jour la recette':'Update recipe'}</button>
  </div>;
}

/** Round 47 (3): what changed, each with before → after; three at most, then "and 2 more ▾". */
function PlanChangesText({changes,fr}:{changes:PlanChange[];fr:boolean}){
  const [all,setAll]=useState(false);
  const shown=all?changes:changes.slice(0,PLAN_CHANGES_SHOWN);
  const more=changes.length-shown.length;
  return <span data-plan-changes>{shown.map((c,i)=><span key={c.kind+c.key+i} data-plan-change={c.kind}>{i?' · ':''}{c.text}</span>)}
    {more>0&&<>{' '}<button type="button" data-plan-changes-more aria-expanded={false} onClick={()=>setAll(true)} className="bh-act" style={{margin:'-12px 0',fontSize:'inherit'}}>{fr?`et ${more} de plus`:`and ${more} more`}<Chevron/></button></>}
  </span>;
}

// Several pizzas baked one at a time: the bake row reads from the first in to the last out ("7:30–9:00pm").

// The recipe opens on the answer to "when do I start?"; the steps and the
// calendar file are one tap away.
// The recipe says what goes in; below it, the plan says when: the key steps with
// their times only. How to do each step lives in Preparation.
/** Round 60 (c): the Custom pages the Customize walk passes through after a Simple recipe, in order. */
const CUSTOM_WALK = [3, 6, 8, 7, 10];

/** The first row's "in 2 h" (round 31), read against the clock at render. */
function soonNow(startAt:Date,locale:string){return soonStartLabel(startAt,Date.now(),locale);}
function RecipePlanCard({fr,locale,startAt,startLabel,startKey,startBusy=false,bakeAt,bakeEnd,steps,editable=[],editing=null,onEditTime,editor,notice,notes,moreLabel,onMore,cue=null,errands=null,readyAt=null,readyKind,starterReady=null,takeOutWarm=null,busyLabelOf,foldTimes=[],foldBatches=1,eatAt=null,lastAt=null,eatPlural=false}:{cue?:React.ReactNode;errands?:React.ReactNode;
  /** Round 76: several pizzas ("Prêtes vers …"). */
  eatPlural?:boolean;fr:boolean;locale:string;startAt:Date;startLabel?:string;startKey?:string|null;startBusy?:boolean;bakeAt:Date;bakeEnd?:Date|null;steps:{key:string;at:Date;label:string;busy?:boolean}[];editable?:string[];editing?:string|null;onEditTime?:(key:string)=>void;editor?:React.ReactNode;notice?:{key:string;node:React.ReactNode}|null;notes?:Record<string,string>;
  moreLabel?:string|null;onMore?:()=>void;
  /** A bread's "ready to slice about …" time (round 63's estimate), under Bake. */
  readyAt?:Date|null;readyKind?:SliceKind;
  /** Round 64 (owner, 15 Dec): sourdough's "Starter ready 4–7pm", under Start Dough. */
  starterReady?:string|null;
  /** Round 65 (R02): the take-out's warm-up ("4 h 30 to warm up before baking"), under the last fridge take-out. */
  takeOutWarm?:string|null;
  /** Round 65: the busy time a row's step falls in, named on the row ("· during work"). */
  busyLabelOf?:(key:string,at:Date)=>string|null;
  /** Round 65 (review 03): each fold's time, for the workload line opened in place. Round 75 (1): with its id, and on
   *  the engine's own minute when the dough is mixed in several batches (each batch folds at its own time). */
  foldTimes?:{id:string;at:Date}[];
  /** Round 75 (1): the number of mixing batches (`schedule.mixingBatches`). */
  foldBatches?:number;
  /** Round 65 (style pilot): a pizza bake's "Eat about …" (the first pizza out). */
  eatAt?:Date|null;
  /** Round 70 (3): several pizzas from one oven: the last one out (the guide's pace), read beside the first. */
  lastAt?:Date|null}){
  // The times the baker chooses (Start Dough; the preferment in Custom; a Preheat after a preheat note) are changed
  // here, in place: the time is a button, its editor opens under the row, and applying it updates the recipe.
  // (the button's 44px reach overflows the row by negative margins, so the row keeps its height)
  const timeButton=(key:string,label:string,text:string)=><button type="button" data-plan-edit={key} aria-expanded={editing===key} aria-label={(fr?'Modifier l’heure : ':'Change time: ')+label}
    onClick={()=>onEditTime?.(key)} style={{font:'inherit',color:'var(--terra)',background:'none',border:0,padding:'12px 8px',margin:'-12px -8px',textDecoration:'underline',textUnderlineOffset:3,cursor:'pointer',whiteSpace:'nowrap'}}>{text}<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{display:'inline-block',marginLeft:5,verticalAlign:'-1px'}}><path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg></button>;
  // Round 65 (owner, 15 Dec, supersedes the grouping below): every hands-on step is its own row, folds one row with their
  // span ("7:15–8:45pm  4 folds ▾", the times open in place); `keyTimeRows`/`workloadLine` stay for other readers.
  // Round 64 (owner, 15 Dec): Key times. The Recipe shows the plan's key times only (`keyTimeRows`: the starter's first
  // step and the pre-mix feed, Make Poolish/Biga, Start Dough, the fridge take-out, Bake), the hands-on steps between
  // two of them as one quiet line under the first (`workloadLine`), and one link to Preparation, the full timeline.
  // No rail, spells, busy shading, day headers or row taps (the Bake Line of round 43 is gone from the Recipe); a clash
  // is the Recipe's one clash line. Rows come from the plan's own events and time grid (`lineRows`).
  const rows=lineRows({locale,start:startAt,startKey,startLabel:startLabel??(fr?'Commencer':'Start'),startBusy,steps,bakeAt,bakeEnd,bakeLabel:fr?(lastAt?'Cuisson':'Enfourner'):'Bake',actions:[],editable});
  const shown=rows;
  const [openWork,setOpenWork]=React.useState<string|null>(null);
  const spans=planSpansDays(rows);
  const lastOut=[...shown].reverse().find(r=>r.keys.some(k=>k==='cold-out'||k==='cold-out-2'));
  const day=(d:Date)=>d.toLocaleDateString(fr?'fr-FR':enDateTag(),{weekday:'short'});
  // Round 65 (style pilot): times 16 px semibold in the brand brown, step names 16 px, hairline rows.
  const time={gridColumn:1,color:'var(--terra)',fontWeight:600,fontSize:17,fontVariantNumeric:'tabular-nums',whiteSpace:'nowrap'} as const;
  // Round 76 (owner, 18 Dec): the serving time is a quiet sub-line under Bake, in the sage text colour (the green box is
  // gone): "Pizzas out ~7:35–7:50pm" / « Pizzas prêtes vers 19h35–19h50 », "Ready ~7:40pm" / « Prête(s) vers 19h40 », "Ready to
  // slice ~12:45pm" / « À trancher vers 12h45 »; loaves baked in separate loads keep both times.
  const dayOr=(d:Date,t:string)=>d.toDateString()===bakeAt.toDateString()?t:`${day(d)} ${t}`;
  // Each is its fullest wording first, then a shorter one where the column is narrow (one line at 320 px).
  const eatText:string[]|null=!readyAt&&eatAt?(()=>{const shown=dayOr(eatAt,formatClock(eatAt,locale));if(lastAt&&+lastAt>+eatAt){const range=dayOr(eatAt,clockRange(eatAt,lastAt,locale));return fr?[`Pizzas prêtes vers ${range}`,`Prêtes vers ${range}`,`Prêtes ${range}`]:[`Pizzas out ~${range}`,`Out ~${range}`];}return [fr?`${eatPlural?'Prêtes':'Prête'} vers ${shown}`:`Ready ~${shown}`];})():null;
  // Round 112 (A2): a loaf good warm says so ("Warm slices from ~8:50pm"); rye waits for the next day; a bread with no
  // sourced time says it is cut cold.
  const readyText:string[]|null=readyKind&&(readyKind==='nextDay'||!readyAt)?[(w=>w[0].toUpperCase()+w.slice(1))(sliceWords(readyKind,null,fr))]:readyAt?(()=>{const shown=dayOr(readyAt,formatClock(readyAt,locale));const warm=readyKind==='warm';if(lastAt&&+lastAt>+readyAt){const l=formatClock(lastAt,locale);return warm?(fr?[`Tranches tièdes vers ${shown} et ${l}`,`Tranches vers ${shown} et ${l}`,`Tranches ${shown} et ${l}`]:[`Warm slices from ~${shown} · last loaf ~${l}`,`Warm slices ~${shown} · last ~${l}`,`Slice ~${shown} · last ~${l}`]):fr?[`À trancher vers ${shown} et ${l}`,`À trancher ${shown} et ${l}`]:[`Ready to slice ~${shown} · last loaf ~${l}`,`Slice ~${shown} · last ~${l}`];}return warm?(fr?[`Tranches tièdes vers ${shown}`,`Tranches vers ${shown}`]:[`Warm slices from ~${shown}`,`Slice ~${shown}`]):[fr?`À trancher vers ${shown}`:`Ready to slice ~${shown}`];})():null;
  const answer=readyText??eatText;
  return <section data-recipe-plan aria-labelledby="bh-recipe-plan-title" style={{margin:'0 0 4px'}}>
    {/* Round 83: the errands (Pizza menu, Shopping list) come before the times, in the navigator's order. */}
    {errands}
    <div data-plan-header style={{display:'flex',flexWrap:'wrap',alignItems:'center',justifyContent:'space-between',gap:'4px 8px',margin:'0 0 4px'}}>
      {/* Round 65 (style pilot): the section title in the page titles' serif. */}
      <h2 id="bh-recipe-plan-title" className="bh-section-title" style={{margin:0,fontFamily:'var(--font-display, Georgia, serif)',fontSize:22,fontWeight:700}}>{fr?'Horaires clés':'Key times'}</h2>
      {moreLabel&&onMore&&<div data-plan-chips style={{display:'flex',flexWrap:'wrap',gap:6,marginLeft:'auto'}}>
        <button type="button" data-change-times onClick={onMore} style={{minHeight:44,minWidth:44,padding:'0 14px',borderRadius:20,border:'1px solid var(--border)',background:'transparent',color:'var(--char)',font:'inherit',fontSize:14,fontWeight:500,whiteSpace:'nowrap',cursor:'pointer'}}>{moreLabel}</button>
      </div>}
    </div>
    {cue}
    {/* Round 64 (owner polish): one grid, the time column as wide as the widest time (subgrid), so every step name, the
      workload line and the slicing time start on the same column, under the step they belong to. */}
    <ol data-recipe-plan-steps data-key-times style={{listStyle:'none',margin:0,padding:0,display:'grid',gridTemplateColumns:'max-content minmax(0,1fr)',columnGap:14}}>{shown.map((r,i)=>{
      // Round 65 (owner, 15 Dec): one line = one hands-on thing with its time; the day only when it changes from the row
      // above; at most one grey line under a row (its busy time, the starter's ready window, the warm-up, a note, "in 2 h").
      const prevDay=i?shown[i-1].at.toDateString():null;
      const dayNew=spans&&r.at.toDateString()!==prevDay;
      const when=(d:Date,text=formatClock(d,locale))=>dayNew?`${day(d)} ${text}`:text;
      // Round 75 (1): batches fold at the engine's own minutes (4:53pm, 5:06pm): the row reads that span, never the
      // quarter hour the row sits on ("5:00pm · 1 fold" sent a baker to set one alarm).
      const batchName=r.keys.includes('folds')?batchFoldName(foldTimes,foldBatches,fr):null;
      const folds=r.keys.includes('folds')?foldTimes.filter(f=>+f.at>=+r.at-(batchName?15*60000:60000)&&+f.at<=+r.at+12*3600000):[];
      const foldCount=folds.length||Number(/\((\d+)/.exec(r.labels[r.keys.indexOf('folds')]??'')?.[1]??1);
      const timeText=r.keys.includes('folds')&&folds.length>1?when(folds[0].at,clockRange(folds[0].at,folds[folds.length-1].at,locale)):r.bake&&bakeEnd?when(r.at,clockRange(r.at,bakeEnd,locale)):when(r.at);
      const busyName=r.busy?busyRowTag(r.keys.map(k=>busyLabelOf?.(k,r.at)).find(x=>x!=null)??'',fr):null;
      const soon=r.own?soonNow(startAt,locale)?.split(' · ').pop()??null:null;
      const grey:{node:React.ReactNode;attr:Record<string,string>}|null=busyName?{node:busyName,attr:{'data-plan-busy':''}}
        :starterReady&&(r.keys.includes('mix')||r.own&&!shown.some(x=>x.keys.includes('mix')))?{node:starterReady,attr:{'data-starter-ready':''}}
        :takeOutWarm&&r===lastOut?{node:takeOutWarm,attr:{'data-take-out-warm':''}}
        :notes?.[r.key]?{node:notes[r.key],attr:{'data-plan-row-note':''}}
        :soon?{node:soon,attr:{'data-plan-soon':''}}:null;
      const foldWord=batchName??(fr?`${foldCount} ${foldCount>1?'rabats':'rabat'}`:`${foldCount} ${foldCount>1?'folds':'fold'}`);
      const nameNode=r.keys.includes('folds')&&r.keys.length===1
        ?<button type="button" data-key-folds className="bh-fold-chevron" aria-expanded={openWork===r.key} onClick={()=>setOpenWork(v=>v===r.key?null:r.key)} style={{display:'inline-flex',alignItems:'center',gap:4,whiteSpace:batchName?'normal':'nowrap',textAlign:'left',minHeight:44,margin:'-12px 0',padding:0,border:0,background:'transparent',font:'inherit',color:'inherit',cursor:'pointer'}}>{foldWord}{/* Round 67 (09): a chevron opens detail in place (an arrow navigates, a pencil edits); drawn by CSS (.bh-fold-chevron). */}</button>
        :<FitLine as="span" wrapLast data-key-name="" variants={keyRowLabelVariants(r.keys,r.labels,fr)} spoken={r.labels.join(' · ')} style={{display:'block',minWidth:0}}/>;
      return <React.Fragment key={r.key}>
        <li data-key-time={r.key} data-plan-bake={r.bake||undefined} data-plan-start={r.own||undefined} style={{listStyle:'none',padding:'10px 0',borderTop:'1px solid var(--border)',gridColumn:'1 / -1',display:'grid',gridTemplateColumns:'subgrid',alignItems:'baseline',fontSize:16,lineHeight:1.4,color:'var(--char)',fontWeight:r.bake?600:400}}>
          <span data-plan-time style={time}>{editable.includes(r.key)?timeButton(r.key,r.labels[0],timeText):timeText}</span>
          <span style={{gridColumn:2,minWidth:0}}>{nameNode}</span>
          {grey&&<span {...grey.attr} style={{gridColumn:2,margin:'2px 0 0',fontSize:14,fontWeight:400,color:busyName?'var(--gold-text)':'var(--ash)'}}>{grey.node}</span>}
          {r.bake&&answer&&<FitLine as="span" data-plan-answer="" data-bread-ready={readyText?'':undefined} variants={answer} spoken={answer[0]} style={{gridColumn:2,minWidth:0,margin:'2px 0 0',fontSize:14,fontWeight:400,color:'var(--sage-text)'}}/>}
          {folds.length>0&&openWork===r.key&&<ul data-key-workload-list style={{gridColumn:2,listStyle:'none',margin:'4px 0 0',padding:0,display:'grid',gridTemplateColumns:'max-content 1fr',columnGap:10,fontSize:15,fontWeight:400,color:'var(--ash)'}}>
            {folds.map((f,k)=><li key={f.id} style={{display:'contents'}}><span style={{fontVariantNumeric:'tabular-nums'}}>{formatClock(f.at,locale)}</span><span>{batchName?foldActionLabel(f.id,locale,foldBatches):fr?`Rabat ${k+1}`:`Fold ${k+1}`}</span></li>)}
          </ul>}
        </li>
        {editing===r.key&&<li data-plan-editor style={{listStyle:'none',gridColumn:'1 / -1',minWidth:0}}>{editor}</li>}
        {editing!==r.key&&notice?.key===r.key&&<li style={{listStyle:'none',gridColumn:'1 / -1',minWidth:0}}>{notice.node}</li>}
      </React.Fragment>;})}</ol>
  </section>;
}

// ── Mono label ────────────────────────────────
// Asked once per bake, on its own screen before the bake time, for Simple and
// Custom alike: kitchens change with the season, so nothing is remembered.
// Zones follow the slider colour semantics (blue slow → coral challenging).
const KITCHEN_ZONES=[
  {id:'cool',from:15,to:19,en:'Cool',fr:'Frais',color:'#A8B8D0'},
  {id:'mild',from:20,to:24,en:'Mild',fr:'Tempéré',color:'#8BA888'},
  {id:'warm',from:25,to:29,en:'Warm',fr:'Assez chaud',color:'#D4A853'},
  // Coral is kept for hydration; heat deepens the gold (14 Nov 2026 audit).
  {id:'hot',from:30,to:32,en:'Hot',fr:'Chaud',color:'#C49A45'},
  {id:'veryhot',from:33,to:38,en:'Very hot',fr:'Très chaud',color:'#A88038',
    hint:'A tropical kitchen without air conditioning',hintFr:'Cuisine tropicale sans climatisation'},
] as const;
const KITCHEN_MIN=15,KITCHEN_MAX=38;
function kitchenZone(t:number){return KITCHEN_ZONES.find(z=>t<=z.to)??KITCHEN_ZONES[KITCHEN_ZONES.length-1];}
function KitchenSlider({value,units,fr,onChange}:{value:number;units:UnitSystem;fr:boolean;onChange:(c:number)=>void}){
  const t=Math.round(Math.min(KITCHEN_MAX,Math.max(KITCHEN_MIN,value)));
  const zone=kitchenZone(t);
  const span=KITCHEN_MAX-KITCHEN_MIN;
  const pct=(c:number)=>((c-KITCHEN_MIN)/span)*100;
  const stops=KITCHEN_ZONES.map(z=>`${z.color} ${pct(z.from-0.5)}% ${pct(z.to+0.5)}%`).join(',');
  const hint='hint' in zone?(fr?zone.hintFr:zone.hint):null;
  return <div data-kitchen-slider data-kitchen-zone={zone.id}>
    <p style={{margin:'0 0 4px',fontSize:40,fontWeight:700,lineHeight:1.1,color:'var(--char)'}} aria-hidden="true">{displayTemp(t,units,fr?'fr':'en')}</p>
    {/* The zone is named once, here (its names under the slider ran into each other at 320 px in French). */}
    <p style={{margin:'0 0 8px',fontSize:17,color:'var(--ash)'}} aria-live="polite">{fr?zone.fr:zone.en}{hint?` · ${hint}`:''}</p>
    <div style={{position:'relative',height:44,margin:'8px 0'}}>
    <div aria-hidden="true" style={{position:'absolute',left:0,right:0,top:16,height:12,borderRadius:6,background:`linear-gradient(to right,${stops})`}}/>
    <input type="range" min={KITCHEN_MIN} max={KITCHEN_MAX} step={1} value={t}
      aria-label={fr?'Température là où la pâte repose':'Temperature where the dough rests'}
      aria-valuetext={`${displayTemp(t,units,fr?'fr':'en')} · ${fr?zone.fr:zone.en}`}
      onChange={e=>onChange(Number(e.currentTarget.value))}
      className="bh-kitchen-range" style={{position:'absolute',inset:0,width:'100%',height:44,margin:0,background:'transparent'}}/>
    </div>
  </div>;
}

function KitchenReading({value,units,fr,confirmed,onConfirm}:{value:number;units:UnitSystem;fr:boolean;confirmed:boolean;onConfirm:(v:number)=>void}){
  const [draft,setDraft]=useState<string|null>(null);
  const commit=()=>{
    if(draft===null)return;
    if(draft.trim()!==''&&Number.isFinite(Number(draft)))onConfirm(Math.min(38,Math.max(15,inputTempToC(Number(draft),units))));
    setDraft(null);
  };
  return <div style={{display:'flex',alignItems:'center',gap:8,flexWrap:'wrap',marginBottom:14}}>
    <label style={{display:'inline-flex',alignItems:'center',gap:8}}>{fr?'Température de la cuisine':'Kitchen temperature'}
      <input aria-label={fr?'Température de la cuisine':'Kitchen temperature'} type="number" inputMode="decimal" min={cToDisplay(15,units)} max={cToDisplay(38,units)} step="any" style={{width:70,minHeight:44}} value={draft??cToDisplay(value,units)} onChange={e=>setDraft(e.target.value)} onBlur={commit} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}/>{tempUnit(units)}
    </label>
    {!confirmed && <button type="button" className="bh-section-back" onClick={()=>onConfirm(value)}>{fr?'Confirmer cette valeur proposée':'Confirm this suggested value'}</button>}
  </div>;
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      fontSize: '12px', color: 'var(--smoke)', textTransform: 'uppercase',
      letterSpacing: '.06em', fontFamily: 'var(--font-ui)', marginBottom: '8px',
    }}>
      {children}
    </div>
  );
}

// ── Oil / Sugar style defaults ────────────────
function oilDefault(sk: string): number {
  return (ALL_STYLES as Record<string, { oil?: number }>)[sk]?.oil ?? 0;
}
function sugarDefault(sk: string): number {
  return (ALL_STYLES as Record<string, { sugar?: number }>)[sk]?.sugar ?? 0;
}

// ── Oil guidance ──────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function oilGuidance(oil: number, ovenType: string, styleKey: string, tr: (k: string, v?: any) => string): string {
  const tFn: typeof tr = (k, v) => usEnglish(tr(k, v)); // a no-op but for an American reader's English (round 113)
  const isHighTemp = ovenType === 'pizza_oven' || ovenType === 'electric_pizza';
  const styleName = styleKey === 'neapolitan' || styleKey === 'contemporary' ? 'Neapolitan' : 'style';
  if (oil === 0 && isHighTemp) return tFn('dialIn.oil.traditionalHighTemp');
  if (oil === 0 && !isHighTemp) return tFn('dialIn.oil.traditionalHome', { style: styleName });
  if (oil > 0 && isHighTemp) return tFn('dialIn.oil.highTempNote');
  if (oil > 0 && oil <= 2) return tFn('dialIn.oil.home1');
  // Round 37 (D.md): a bread (focaccia) is not told about Detroit and pan pizza.
  if (oil > 2 && oil <= 5) return tFn(['pan','roman','neapolitan','contemporary','newyork','pizza_romana'].includes(styleKey) ? 'dialIn.oil.home2' : 'dialIn.oil.home2Bread');
  if (oil > 5) return tFn('dialIn.oil.high');
  return '';
}

// ── Sugar guidance ────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function sugarGuidance(sugar: number, ovenType: string, tr: (k: string, v?: any) => string): { note: string; warn: boolean } {
  const tFn: typeof tr = (k, v) => usEnglish(tr(k, v));
  const isHighTemp = ovenType === 'pizza_oven' || ovenType === 'electric_pizza';
  if (sugar === 0 && isHighTemp) return { note: tFn('dialIn.sugar.traditionalHighTemp'), warn: false };
  if (sugar === 0 && !isHighTemp) return { note: tFn('dialIn.sugar.traditionalHome'), warn: false };
  if (sugar > 0 && sugar <= 1) return { note: tFn('dialIn.sugar.subtle'), warn: false };
  if (sugar > 1 && sugar <= 2) return { note: tFn('dialIn.sugar.noticeable'), warn: false };
  if (sugar > 2 && sugar <= 4) return { note: tFn('dialIn.sugar.osmotic'), warn: true };
  if (sugar > 4) return { note: tFn('dialIn.sugar.high'), warn: true };
  return { note: '', warn: false };
}

// ══════════════════════════════════════════════
// PAGE
// ══════════════════════════════════════════════
/** Faster styles of the same family offered when the requested bake is too close (round 37, item 13). */
const FASTER_PIZZA = ['pizza_romana', 'roman', 'pan'];
const FASTER_BREAD = ['ciabatta', 'fougasse', 'focaccia'];

/** Round 66: no other sourdough bake's feed to share (rule B). */
const NO_JAR_FEEDS: JarFeed[] = [];

/** Round 94: home's id for a draft's generated recipe that has no journal entry. */
const DRAFT_SESSION_ID = 'draft-session';
// Round 113 (p8, F4): away for longer than this, the app comes back on the bake whose step is due (a quick look at another app keeps the page).
const DUE_ELSEWHERE_AWAY_MS = 5 * 60000;

export default function Home() {
  const t = useTranslations();
  const locale = useLocale();
  const HUMIDITY_LABEL: Record<string, string> = {
    dry:          t('climate.humidityDry'),
    normal:       t('climate.humidityNormal'),
    humid:        t('climate.humidityHumid'),
    'very-humid': t('climate.humidityVeryHumid'),
  };
  const [tab, setTab] = useState<'simple' | 'custom'>('simple');
  const [activeStep, setActiveStep] = useState(1);
  const [highestStep, setHighestStep] = useState(1);
  const [advancedStep, setAdvancedStep] = useState(1);
  const [advancedHighestStep, setAdvancedHighestStep] = useState(1);
  const [flourBlend, setFlourBlend] = useState<FlourBlend>({ flour1: 'pizza00', flour2: null, ratio1: 100 });

  // Step 1 — bake type
  const [showBakeTypeChooser,setShowBakeTypeChooser]=useState(false);
  const [bakeType, setBakeType] = useState<BakeType | null>(null);

  // Step 2 — style + quantity
  const [styleKey, setStyleKey] = useState<StyleKey | null>(null);
  const breadProtocol = styleKey ? getBreadProtocol(styleKey) : undefined;
  const isUnleavened = breadProtocol?.method === 'unleavened';
  const compactPiadina = styleKey === 'piadina' && tab === 'simple';
  // Published (or owner-set) enriched formulas: milk, eggs and butter are fixed.
  const enrichedDirectOnly = styleKey === 'brioche' || styleKey === 'pain_viennois' || styleKey === 'pain_mie';
  const directMethodOnly = enrichedDirectOnly || !!(breadProtocol && breadProtocol.supportedPreferments.length === 1 && breadProtocol.supportedPreferments[0] === 'none');
  const breadSupportsStarter = !breadProtocol || breadProtocol.supportedPreferments.includes('levain');
  const [numItems, setNumItems] = useState(2);
  const [itemWeight, setItemWeight] = useState(270);
  const [totalFlourTarget, setTotalFlourTarget] = useState<number | undefined>();
  const [pizzaDiameter, setPizzaDiameter] = useState(30);
  // Round 63 (item 5): the tray's inside size (cm) a tray or pan pizza is sized from; null = none given.
  const [trayCm, setTrayCm] = useState<[number, number] | null>(null);
  const [pizzaCorn, setPizzaCorn] = useState(1);

  // ── Settled, not merely defaulted ─────────────
  // Quantity, Flour and Preferment each hold a hard-coded starting value (2 x
  // 270 g, pizza00, 'none'), and until now the flow adopted it the moment the
  // baker walked past the page: Preferment read "Direct" for someone who never
  // chose Direct, recorded identically to a style they did choose.
  //
  // The rule is: the profile answers the step, or the baker does. Nothing else
  // counts. The state below keeps its default so the engine always has a
  // number to work with, but the step reports no value until one of those two
  // settles it, and Generate waits for all three.
  //
  // Deliberately three booleans rather than a general mechanism. Climate and
  // Fine-tune are NOT in this set and should not be added lightly: Fine-tune's
  // values are derived from the style the baker chose, so they are a
  // recommendation rather than an assumption, and kitchen temperature is a
  // slider with no honest blank state — its provenance belongs with the
  // weather prefill, which can show a source line instead.
  //
  // Only Preferment renders UNSELECTED while unsettled, because a chip list
  // has an honest blank state. A flour blend and a numeric stepper do not:
  // an empty blend is not a thing you can draw, and a stepper showing nothing
  // is a broken control, not an unanswered question. For those two the page
  // keeps showing a working value while the STEP reports none — the door goes
  // gold and names it, and Generate waits. Same reasoning as Climate.
  const [qtyChosen, setQtyChosen] = useState(false);
  const [flourChosen, setFlourChosen] = useState(false);
  // Round 47 (5): the flour step's page (the baker's flours, the catalogue, the blend), kept with the bake.
  const [flourView, setFlourView] = useState<'list'|'catalogue'|'blend'|null>(null);
  const [manualFlourEntry, setManualFlourEntry] = useState(false);
  // Round 86 (B): the flour selection a replacement took off the card, offered back until the baker commits.
  const [flourRestore, setFlourRestore] = useState<FlourBlend | null>(null);
  const [prefermentChosen, setPrefermentChosen] = useState(false);

  // Wrappers for the quantity controls only. Choosing a style also sets a
  // default ball count and weight, and that must not count as the baker
  // answering the question — so those call sites keep the plain setters.
  const chooseNumItems = (v: number | ((n: number) => number)) => {
    setQtyChosen(true);
    // Round 125 (Tom: "add 2 balls" to a mixed dough planned a second batch): the dough made is divided into that many.
    if (typeof v === 'number' && v >= 1 && v !== numItems && (mixExecution || execution?.method === 'none')) {
      try{confirmationAt.current=Date.now();}catch{}
      setItemWeight(itemWeight * numItems / v);
    }
    setNumItems(v as number);
  };
  const chooseItemWeight = (v: number) => {
    setQtyChosen(true);
    setItemWeight(v);
  };
  const [avpnOpen, setAvpnOpen] = useState(false);

  // Step 3 — oven
  const [ovenType, setOvenType] = useState<AnyOvenType | null>(null);
  const [bakeName, setBakeName] = useState('');
  // Round 47 (3): the bake hour the automatic name ("Pizza lunch") was first shown with; it never changes on its own.
  const [nameHour, setNameHour] = useState<number|undefined>(undefined);
  const [ovenConstruction, setOvenConstruction] = useState<'tabletop'|'masonry'|'home'|'micro'>('tabletop');

  // Step 4 — mixer
  const [mixerType, setMixerType] = useState<MixerType | null>(null);

  // Step 5 — schedule + yeast
  const [startTime, setStartTime] = useState<Date>(() => {
    const d = new Date(); d.setMinutes(0, 0, 0); return d;
  });
  const [eatTime, setEatTime] = useState<Date | null>(null);
  const [acceptedScheduleRepair, setAcceptedScheduleRepair] = useState<string | null>(null);
  const [starterFeedRecords,setStarterFeedRecords]=useState<StarterFeedRecord[]>([]);
  const [starterRecoveryPending,setStarterRecoveryPending]=useState(false);
  const [mixExecution,setMixExecution]=useState<MixExecution|undefined>();
  const [execution,setExecution]=useState<BakeExecution|undefined>();
  const [replanRequested,setReplanRequested]=useState(false);
  /** Bumped by "Start now": Preparation opens the Start Dough step (round 26, B1.2). */
  /** Round 102 (owner, 23 Dec 2026: "always arrive at the right step"): the one arrival (`app/utils/guideArrival.ts`).
   *  Every way into Preparation or Baking & serving the page knows issues it: Home's card and rows and a resumed bake
   *  (the resume effect below), a section opened (`openDestination`), a step picked ("Start now", a row of the other
   *  section). It names the section and the step (the named one, else the due step); the guide showing that section
   *  consumes it once and says so (`onArrived`). It replaced `openMixRequest` (round 26), `guideOpenAt` (rounds 43, 69,
   *  96: on a slow phone a home row's request, still unserved, was served in the section opened next) and `prepEntry`
   *  (round 78). Opening never ticks (rule A). */
  const [guideArrival,setGuideArrival]=useState<GuideArrival|null>(null);
  const arrivalSeq=useRef(0);
  const arrive=(way:GuideArrival['way'],section:'protocol'|'service',target:{at?:number;label?:string;step?:number;mix?:boolean;pref?:boolean;cool?:boolean}={})=>
    setGuideArrival({n:++arrivalSeq.current,way,section:section==='service'?'cooking':'preparation',...target});
  const arrived=useCallback((n:number)=>setGuideArrival(current=>current?.n===n?null:current),[]);
  const [executionClock,setExecutionClock]=useState(()=>Date.now());
  useEffect(()=>{const refresh=()=>setExecutionClock(Date.now());const visible=()=>{if(document.visibilityState==='visible')refresh();};const timer=setInterval(refresh,30000);window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',visible);return()=>{clearInterval(timer);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',visible);};},[]);
  const [timingOverrides, setTimingOverrides] = useState<TimingOverrides>({});
  const [blocks, setBlocks] = useState<AvailabilityBlock[]>([]);
  const [yeastType, setYeastType] = useState<YeastType | null>(null);
  const [yeastSheetOpen, setYeastSheetOpen] = useState(false);

  // Step 6 — climate
  const [waterSource, setWaterSource] = useState<'room' | 'fridge' | 'tap' | 'measured'>('room');
  const [measuredWaterTemp, setMeasuredWaterTemp] = useState<number | undefined>(undefined);
  const [waterMethod, setWaterMethod] = useState<'premelt' | 'direct'>('premelt');
  const [spiralIceConfirmed, setSpiralIceConfirmed] = useState(false);
  const [mixingBatches, setMixingBatches] = useState<number | undefined>(undefined);
  const [customMixerCapacityG, setCustomMixerCapacityG] = useState<number | undefined>(undefined);
  const [resultNotes, setResultNotes] = useState('');
  const [containerCapacityLitres, setContainerCapacityLitres] = useState<number | undefined>(3);
  const [equipmentPanel, setEquipmentPanel] = useState<'oven'|'mixer'>('oven');
  useEffect(() => { if (!isRestoringRef.current) setMixingBatches(undefined); }, [numItems, itemWeight, mixerType, styleKey]);
  const [kitchenTemp, setKitchenTemp] = useState(22);
  const [customKitchenConfirmed, setCustomKitchenConfirmed] = useState(false);
  // Round 34 (owner, option C): last time's kitchen temperature presets the Kitchen page ("Last time: 24 °C"), never
  // answers it; last time's oven, mixer and flour wait for Custom (Simple keeps its own defaults) and are preselected
  // there, not answered (`presetSteps`: Custom step ids still to pass).
  const [lastKitchenTemp, setLastKitchenTemp] = useState<number | null>(null);
  // Round 35 (owner): last time's commercial yeast type waits for Custom too (Simple always plans in instant); the
  // Custom carry also holds last time's fridge °C (Simple keeps 6 °C unless the profile sets one).
  const lastCustomCarryRef = useRef<{ oven: AnyOvenType | null; mixer: MixerType | null; flour: FlourBlend | null; yeast: YeastType | null; fridge: number | null; profileOven: boolean; preferment?: PrefermentType | null; prefermentUsed?: PrefermentType | null } | null>(null);
  // Round 37 (10): why the Preferment step is preselected: as last time, or the one that fits this bake's timing.
  const [prefPresetWhy, setPrefPresetWhy] = useState<'last'|'fits'|null>(null);
  // Round 45 (4): the preferment the baker tapped for this bake (the step, or a sheet option). Only a tapped choice is
  // remembered as "last time"; a preselection walked past ("Fits your timing", the recipe's own) never is.
  const [prefTapped, setPrefTapped] = useState<PrefermentType|null>(null);
  const [presetSteps, setPresetSteps] = useState<number[]>([]);
  // Round 60 (c, owner 9 Dec): "Customize my bake" after a Simple recipe walks every Custom page in order (Equipment →
  // Flour → Preferment → Yeast → Fine-tune), each showing what the recipe used; the way back to the recipe ("Update
  // recipe") is on Fine-tune only. Leaving the walk (My choices, another section) ends it. Round 88 (owner): the walk's
  // line under each page title (one StepPage line for all five pages) is gone.
  const [customizeWalk, setCustomizeWalk] = useState(false);
  // Round 55: whether the steps to check were preselected from last time (else the recipe's defaults).
  const [presetFromLast, setPresetFromLast] = useState(true);
  // The yeast type Custom preselected from last time (its "As last time" line, while it stays chosen).
  const [lastYeastShown, setLastYeastShown] = useState<YeastType | null>(null);
  // Round 35 (owner): the profile's "Usual oven" for this family when it is not a standard home oven: Simple bakes in it
  // and says so on the bake-time screen ("Baking in your pizza oven · Change"); Change picks another for this bake only.
  const [simpleUsualOven, setSimpleUsualOven] = useState<AnyOvenType | null>(null);
  const [simpleOvenChanged, setSimpleOvenChanged] = useState(false);
  const [simpleOvenChoiceOpen, setSimpleOvenChoiceOpen] = useState(false);
  const [humidity, setHumidity] = useState('normal');
  const [fridgeTemp, setFridgeTemp] = useState(6);
  // Round 159: before any schedule of this render is built (an evening-shaped brioche rises in the baker's own fridge).
  setBriocheFridge(fridgeTemp);
  const [units, setUnits] = useState<UnitSystem>(() => {
    if (typeof window !== 'undefined') {
      // Round 27 (H5): before a choice, en-US starts in imperial.
      return (localStorage.getItem('bh_units') as UnitSystem) ?? defaultUnits(browserLanguage());
    }
    return 'metric';
  });
  // Round 37 (B.md 2): Bake again of a sourdough bake preselects last time's starter answer on its screen.
  const [lastStarterAnswer, setLastStarterAnswer] = useState<'counter'|'fridge'|'unknown'|null>(null);
  // Round 41 (1): the Recipe's view chips, "+ %" and "+ Cups", remembered per device (bh_recipe_view_v1). The Cups
  // chip is the no-scale setting of rounds 31–37 (Language & units' "Cups & spoons" sets it too): the shopping list and
  // Preparation's "Use now" read it as `measure`. A stored "Baker's %" or no-scale value is migrated on first read.
  const [recipeView, setRecipeView] = useState<RecipeView>(() => {
    if (typeof window === 'undefined') return { pct: false, cups: false };
    try { return readRecipeView(key => localStorage.getItem(key)); } catch { return { pct: false, cups: false }; }
  });
  const measure: MeasureMode = measureOf(recipeView);
  function setRecipeViewAndPersist(view: RecipeView) {
    setRecipeView(view);
    try { writeRecipeView((key, value) => localStorage.setItem(key, value), view); localStorage.removeItem('bh_bakers_pct'); localStorage.removeItem('bh_measure'); } catch {}
  }
  // Round 41 (2): "Adjust %" opens Fine-tune for the recipe on screen. While it is open the bake is shown in Custom's
  // Fine-tune step but planned by Simple's rules (planLadder 'all'); it never changes the recipe by itself.
  const [adjustOpen, setAdjustOpen] = useState(false);
  /** A Simple bake fine-tuned through Adjust: its entered amounts and fridge time apply as Custom's do. */
  const [fineTunedSimple, setFineTunedSimple] = useState(false);
  /** The bake before the last adjustment: "Adjusted · Undo" restores it. Not saved. */
  const [adjustUndo, setAdjustUndo] = useState<SessionData | null>(null);
  const adjustRef = useRef<{ snapshot: SessionData; key: string; confirmed: string[]; prefermentChosen: boolean; finishing: boolean } | null>(null);
  useEffect(() => { if (!adjustOpen) adjustRef.current = null; }, [adjustOpen]);
  function setMeasureAndPersist(m: MeasureMode) { setRecipeViewAndPersist({ ...recipeView, cups: m === 'noScale' }); }
  // Round 63 (item 4): the setting is the reader's temperatures and lengths; an imperial reader's weights alone can be
  // grams (`bh_weights` = 'g': the Recipe's "Show grams", the Menu's "Grams and °F"). The Menu's choice sets both.
  const [gramsWeights, setGramsWeights] = useState<boolean>(() => typeof window !== 'undefined' && gramsShown());
  setGramsShown(units === 'imperial' && gramsWeights);
  function setGramsAndPersist(on: boolean) {
    setGramsWeights(on);
    try { if (on) localStorage.setItem('bh_weights', 'g'); else localStorage.removeItem('bh_weights'); } catch {}
  }
  function setUnitsAndPersist(u: UnitSystem, grams = false) {
    setUnits(u);
    if (typeof window !== 'undefined') localStorage.setItem('bh_units', u);
    setGramsAndPersist(u === 'imperial' && grams);
  }
  const [priorityOverride, setPriorityOverride] = useState<string | null | undefined>(undefined);

  // Modals & results
  const [showResults, setShowResults]         = useState(false);


  // Sourdough feed time + constraint solver outputs
  const [starterEvents, setStarterEvents] = useState<StarterEvent[]>([]);
  const [starterPlanResetKey, setStarterPlanResetKey] = useState(0);
  const [feedTime, setFeedTime]             = useState<Date | null>(null);
  const [feed2Time, setFeed2Time]           = useState<Date | null>(null);
  const [fridgeOutTime, setFridgeOutTime]   = useState<Date | null>(null);
  const [starterFridgeInTime, setStarterFridgeInTime] = useState<Date | null>(null);
  const [starterState, setStarterState]     = useState<'rt_fed' | 'fridge_unfed' | 'fridge_fed'>('rt_fed');
  const [starterLocation, setStarterLocation] = useState<'rt' | 'fridge'>('rt');
  const [planningMode, setPlanningMode]     = useState<'last_fed' | 'know_peak'>('last_fed');
  const [lastFedTime, setLastFedTime]       = useState<Date | null>(null);
  const [knownPeakTime, setKnownPeakTime]   = useState<Date | null>(null);
  const [hasNotFedYet, setHasNotFedYet]     = useState<boolean | null>(null);
  const [lastFedAge, setLastFedAge]         = useState<'today'|'yesterday'|'days23'|'days45'|'week'|null>(null);
  // Simple sourdough asks one question on its own screen; the answer belongs to this bake.
  const [simpleStarterAnswer, setSimpleStarterAnswer] = useState<'counter'|'fridge'|'ready'|'unknown'|null>(null);
  const [lastFeedRatio, setLastFeedRatio]   = useState<1 | 2 | 4 | 5 | 10>(1);
  const [nextFeedRatio, setNextFeedRatio]   = useState<1 | 2 | 4 | 5 | 10>(1);
  const [nextFeedRatioOverride, setNextFeedRatioOverride] = useState<1 | 2 | 4 | 5 | 10 | null>(null);
  const [ratioMode, setRatioMode] = useState<'recommend' | 'keep'>('recommend');
  const [starterPeakTime, setStarterPeakTime] = useState<Date | null>(null);
  const [starterTimingValid, setStarterTimingValid] = useState(true);
  const [scheduleEditing, setScheduleEditing] = useState(false);
  const [scheduleCandidateValid, setScheduleCandidateValid] = useState(true);
  // Round 56: a sourdough plan search running in slices (the page stays responsive meanwhile). A recipe asked for during
  // it is made once its plan is applied (generateQueued), never from the plan it replaces.
  const [planSearching, setPlanSearching] = useState(false);
  const planSearchingRef = useRef(false);
  /** Round 123: the planner section whose search is running (the starter page's goes on when the baker moves on). */
  const searchingSection = useRef<'all'|'starter'|'plan'>('all');
  planSearchingRef.current = planSearching;
  const generateQueued = useRef<boolean | null>(null);
  // Simple's timing step: a single decision card is waiting for the baker.
  const [simpleDecisionPending, setSimpleDecisionPending] = useState(false);
  const [simpleClashCount, setSimpleClashCount] = useState(0);
  const [simpleClashWords, setSimpleClashWords] = useState<string | null>(null);
  const [simpleEarliest, setSimpleEarliest] = useState<number|null>(null);
  // Custom: the clash card is waiting for a choice (same card as Simple's).
  const [customDecisionPending, setCustomDecisionPending] = useState(false);
  const [starterMature, setStarterMature]   = useState(true);
  const [starterHasRye, setStarterHasRye]   = useState(false);
  const [tang, setTang] = useState<'mild' | 'balanced' | 'tangy'>('balanced');
  const [usingPeak2, setUsingPeak2]         = useState(false);

  // Advanced mode manual overrides
  const [prefermentType, setPrefermentType] = useState<PrefermentType>('none');
  const [prefermentValidity, setPrefermentValidity] = useState<{type: PrefermentType; valid: boolean}>({type:'none',valid:false});
  const onPrefermentValidityChange = React.useCallback((valid: boolean) => {
    setPrefermentValidity(previous => previous.type === prefermentType && previous.valid === valid ? previous : {type:prefermentType,valid});
  }, [prefermentType]);
  const commercialPrefermentPlanReady = yeastType === 'sourdough' || !['poolish','biga'].includes(prefermentType)
    || (prefermentValidity.type === prefermentType && prefermentValidity.valid);

  const [chosenFlourPct, setPrefermentFlourPct] = useState<number | undefined>(undefined);
  const [prefOffsetH, setPrefOffsetH] = useState<number>(0);
  // Driven by SchedulePicker algo result — single source of truth for fridge/RT decision
  const [prefGoesInFridgeState, setPrefGoesInFridgeState] = useState<boolean>(true);
  const [poolishStorage, setPoolishStorage] = useState<'auto'|'fridge'|'room'>('auto');
  // Biga storage (D1, 21 Nov 2026): 'auto' keeps the fridge, a cool spot only when no fridge plan fits (kitchen ≤ 20 °C).
  const [bigaStorage, setBigaStorage] = useState<BigaStorage>('auto');

  const [manualHydration, setManualHydration] = useState<number | undefined>(undefined);
  // Round 59: the style's own default share (the contemporary Neapolitan's poolish 30 %, else 20 %). Round 159: never so much
  // that the final mix is left without water, whatever was chosen before the dough's water changed.
  const styleShare = prefermentFlourPctFor(styleKey, prefermentType), shareCap = prefermentType === 'poolish' || prefermentType === 'biga' ? maxPrefermentPct(prefermentType, manualHydration ?? (styleKey ? recommendedHydration(styleKey, ovenType as OvenType, kitchenTemp, humidity, recipeFlourBlend(styleKey, 'custom', flourChosen ? flourBlend : undefined), mixerType ?? 'hand').total : 65)) : 100;
  const prefPctRange = { suggested: Math.min(styleShare.suggested, shareCap), min: Math.min(styleShare.min, shareCap), max: Math.min(styleShare.max, shareCap) }, prefPctDefault = prefPctRange.suggested;
  const prefermentFlourPct = chosenFlourPct === undefined ? undefined : Math.min(chosenFlourPct, shareCap);
  const [manualOil, setManualOil]             = useState<number | undefined>(undefined);
  const [manualSugar, setManualSugar]         = useState<number | undefined>(undefined);
  const [manualSalt, setManualSalt]           = useState<number | undefined>(undefined);
  // Custom, direct dough: the baker's yeast amount as IDY % of flour. The plan is re-timed to it.
  const [yeastPctOverride, setYeastPctOverride] = useState<number | undefined>(undefined);
  // Round 27 (H2): Custom's fridge time (24/48/72 h), Auto when undefined; an entered amount and a fridge time exclude each other.
  const [fridgeTimeH, setFridgeTimeH] = useState<number | undefined>(undefined);
  const [fridgeTimeNote, setFridgeTimeNote] = useState<'yeastCleared' | 'fridgeCleared' | null>(null);
  // Round 9 (bug B): a preferment amount the baker entered and that no longer applies (another storage, or a
  // change that leaves it no window) is cleared, and said once where the baker sees the field.
  const [prefYeastCleared, setPrefYeastCleared] = useState<{type:FlourPreferment;idyPct:number} | null>(null);
  // Round 9 (owner, 22 Nov 2026): the amounts whose night steps the baker chose to keep (the line is not shown again).
  const [entryNightKept, setEntryNightKept] = useState<{yeast?:number;pref?:{type:FlourPreferment;pct:number}} | undefined>(undefined);
  // Round 103: the shape and knead the plan of an entered amount was accepted with (app/utils/acceptedEntry.ts).
  const [acceptedEntry, setAcceptedEntry] = useState<AcceptedEntry | null>(null);
  // Round 113: the plan after a recorded step (app/utils/remainingPlan.ts): what undo, a changed time and a moved bake start from.
  const [remaining, setRemaining] = useState<RemainingPlan | null>(null);
  // Fine-tune: a typed yeast amount too slow for the time before the bake. It is not applied.
  // The plan in the last generated recipe: when its dough starts and its first preparation begins.
  // "Have you mixed?" is asked about this plan, never about an unaccepted edit.
  const [acceptedPlan, setAcceptedPlan] = useState<AcceptedPlan | undefined>(undefined);
  const [yeastEntryIssue, setYeastEntryIssue] = useState<{shownPct:number;bakeAt:number;check:YeastEntryCheck;clampedFrom?:number} | null>(null);
  // Custom, poolish/biga (round 7): the baker's preferment yeast, IDY % of the preferment flour, for that preferment only.
  const [prefYeastOverride, setPrefYeastOverride] = useState<{type:FlourPreferment;pct:number} | undefined>(undefined);
  // A typed preferment amount whose window does not fit: kept unapplied, said once (shown in the baker's yeast).
  const [prefYeastIssue, setPrefYeastIssue] = useState<{type:FlourPreferment;shownPct:number;reason:'fast'|'slow'|'time'|'busy'|'plan'|'max';hours:number;inFridge:boolean;suggestedShownPct:number|null;clampedFrom?:number} | null>(null);
  // Custom, levain: the baker's starter % of flour; the levain bulk is re-timed to it.
  const [starterPctOverride, setStarterPctOverride] = useState<number | undefined>(undefined);
  // Levain without a baker-entered %: the % the planner raised the inoculation to so the
  // warm bulk fits the baker's free time (SchedulePicker); undefined is the default amount.
  const [autoStarterPct, setAutoStarterPct] = useState<number | undefined>(undefined);
  // Round 115: this plan has the longer warm bulk of a cool kitchen (coolBulkStretch; the picker's coolBulkPreferenceG).
  const [longBulk, setLongBulk] = useState(false);
  // The picker states the bulk with every plan: only a change renders the page (a warm kitchen never has one).
  const longBulkNow = useRef(longBulk); longBulkNow.current = longBulk;
  const stateLongBulk = React.useCallback((long: boolean) => { if (longBulkNow.current !== long) { longBulkNow.current = long; setLongBulk(long); } }, []);
  // Set by explicit plan-input edits (yeast amount, starter %, poolish storage); the scheduler clears it after replanning.
  const [planReplanPending, setPlanReplanPending] = useState(false);
  // A plan-input edit made after generation: the plan step mounts the scheduler, it replans,
  // then the recipe is regenerated and the baker is told what moved.
  const [replanReturn, setReplanReturn] = useState<{from:number;settled:boolean}|null>(null);
  // Times are changed from the plan: "Change times" on the Recipe (or Adjust timing in
  // Preparation) opens the full plan editor. The Bake time row in My bake asks only
  // for the bake time and busy times.
  const [bakeTimeQuestion, setBakeTimeQuestion] = useState(false);
  // Custom's bake-time step asks the same single question as Simple before the recipe;
  // "See the plan" opens the full editor only when the question alone cannot settle it.
  const [planDetail, setPlanDetail] = useState(false);
  const [customBakeQuestion, setCustomBakeQuestion] = useState(false);
  // Bake again of a Customized bake: the bake time (and a sourdough starter's state), then the recipe (round 6).
  const [quickRebake, setQuickRebake] = useState(false);
  /** Round 143: this unfinished plan is a "Bake again": tapping it once more on Home continues it. */
  const rebakeDraft = useRef(false);
  // A clash is asked once: in a sheet when the baker creates the recipe (or returns from an
  // edit of the bake time), never inline on the bake-time question and never twice.
  const [decisionSheet, setDecisionSheet] = useState<null|'generate'|'return'>(null);
  // Round 49 (2): "Weekday daytimes free? · No" on the Recipe replans in place. The planner is mounted on the Recipe
  // showing only its "Before your recipe" sheet (`weekdaySheetHost`) while the replan settles; a clash opens the sheet
  // there, a plan that fits updates the recipe. The baker never leaves the Recipe.
  const [weekdayHost, setWeekdayHost] = useState<{from:number;settled:boolean}|null>(null);
  // Two bakes needing the oven at once: offered once, at generate, in the "Before your recipe" sheet.
  const [ovenOffer, setOvenOffer] = useState<{other:OvenUse;shift:number}|null>(null);
  const ovenKept = useRef<number|null>(null);
  const ovenSlotPending = useRef<number|null>(null);
  // A step moved from the Recipe's plan: Start Dough ('mix') or the preferment ('pref').
  const [planEdit, setPlanEdit] = useState<null|'mix'|'pref'>(null);
  // Round 47 (3): the plan the baker had when a change began (frozen), compared with the plan on screen.
  const [changeBase, setChangeBase] = useState<PlanSnapshot|null>(null);
  const acceptedSnapRef = useRef<PlanSnapshot|null>(null);
  const [planMoved, setPlanMoved] = useState<{from:number;to:number;bakeFrom?:number;prepFrom?:number;prepTo?:number;yeastFrom?:number;yeastTo?:number;yeastTypeChanged?:boolean;flourFrom?:number;flourTo?:number;qtyTo?:number}|null>(null);
  // The amounts of the last generated recipe, so an update can say what changed.
  const acceptedAmountsRef = useRef<{yeast?:number;flour?:number;yeastType?:string|null;numItems?:number}|null>(null);
  // "Update my recipe" from a section's stale card brings the baker back to that section.
  const stayAfterUpdateRef = useRef<BakeDestination|null>(null);
  const [journalRequest, setJournalRequest] = useState(0);
  const [journalEntryRequest, setJournalEntryRequest] = useState<{ id: string; n: number } | null>(null);
  // Bumped after a calendar export so the plan card re-reads what was exported.
  const [calendarExports, setCalendarExports] = useState(0);
  // The timing card belongs to Preparation's summary; inside a step it repeats.
  const [prepOverview, setPrepOverview] = useState(true);
  const [targetDoughTemp, setTargetDoughTemp] = useState<number | undefined>(undefined);
  const [measuredFlourTemp, setMeasuredFlourTemp] = useState<number | undefined>(undefined);
  const [measuredPrefermentTemp, setMeasuredPrefermentTemp] = useState<number | undefined>(undefined);
  const [flourInFridge, setFlourInFridge]     = useState<boolean>(false);
  const [wastePct, setWastePct]               = useState<number | undefined>(undefined);
  // Round 42 (7): Fine-tune's rarer rows open from chips ([+ Oil] [+ Sugar] [+ Water] [+ Temperatures]).
  const [ftOpen, setFtOpen] = useState<{oil?:boolean;sugar?:boolean;water?:boolean;temps?:boolean}>({});
  // Extra for bowl loss: the baker's value, else 1.5 % for every bake (20 Nov 2026 round 7).
  const wasteAllowance = effectiveWastePct(wastePct);

  // Dial In tooltip visibility

  // BakeType card hover state

  // Auth
  const [user, setUser] = useState<User | null>(null);
  const [reviewMode, setReviewMode] = useState(false);
  // Distinct from reviewMode. reviewMode means "any step may be edited" and
  // is switched on by session restore and by the scheduler jump too; hanging
  // the overview screen off it would have hidden the step those paths scroll
  // to. This flag means only: show the overview instead of the step pages.
  const [setupOverview, setSetupOverview] = useState(false);
  // Set when the baker taps the "X isn't set" CTA on the last page, so the
  // page they land on can offer the way back instead of stranding them.
  const [gapReturnTo, setGapReturnTo] = useState<number | null>(null);
  const [sessionSaved, setSessionSaved] = useState(false);
  const [sessionRestored, setSessionRestored] = useState(false);
  const [showSignInForSave, setShowSignInForSave] = useState(false);
  // Le listener d'auth est monté une seule fois : sans refs il fermerait sur
  // le tout premier rendu et rejouerait une session vide.
  const saveCurrentSessionRef = useRef<(() => Promise<boolean>) | null>(null);
  const shareCurrentSessionRef = useRef<(() => Promise<void>) | null>(null);
  const [savedToCloudName, setSavedToCloudName] = useState<string | null>(null);
  const cloudSaveInFlight = useRef(false);
  const savedCloudIdRef = useRef<string | null>(null);
  const latestSessionPayloadRef = useRef('');
  const [cloudSaveState, setCloudSaveState] = useState<'idle' | 'saving' | 'failed'>('idle');
  // Vrai dès qu'on sait où on en est : session locale réappliquée, ou rien à
  // réappliquer. Un ref, parce que l'effet de rejeu doit le lire avant le
  // prochain rendu ; authTick le réveille, un ref seul ne rend pas.
  const restoreSettledRef = useRef(false);
  const entryStyleRef = useRef<StyleKey|null>(null);
  const [authTick, setAuthTick] = useState(0);
  // Incremente a chaque restauration : dit au selecteur de pizzas de relire
  // les quantites, que son etat interne ne peut pas deviner tout seul.
  const [partyRestoreToken, setPartyRestoreToken] = useState(0);
  // La liste des 150 pizzas est chargee paresseusement, donc les quantites
  // d'une session reprise arrivent APRES la restauration, souvent bien apres
  // la fenetre de 200 ms. Pendant ce trou, pizzaPartyQtys vaut {} et
  // buildPizzaPartySnapshot renvoie null : l'autosave ecrasait la soiree
  // enregistree — pizzas, courses et preparation — par un null, et seules les
  // quantites revenaient ensuite. C'est ce qui faisait disparaitre les coches.
  const partyHydratingRef = useRef(false);
  const [showWelcomeBack, setShowWelcomeBack] = useState(false);
  const [bakeEventId, setBakeEventId] = useState<string | null>(null);
  const [pizzaPartyQtys, setPizzaPartyQtys] = useState<Record<string, number>>({});
  const [sandwichParty, setSandwichParty] = useState<SandwichSnapshot>(() => createSandwichSnapshot());
  // Pain au levain option: seeds with a soaker step (adds a Trempage step to the protocole)
  const [addSeeds, setAddSeeds] = useState(false);
  const [bakedPartyQtys, setBakedPartyQtys] = useState<Record<string, number>>({});
  // Picks carried by Bake again, until the new recipe exists: a smaller quantity scales them (scalePicks).
  const [carriedPicks, setCarriedPicks] = useState(false);
  useEffect(() => {
    if (isRestoringRef.current) return;
    setSessionSaved(false);
  }, [
    styleKey, ovenType, mixerType, yeastType, resultNotes,
    numItems, itemWeight, totalFlourTarget, kitchenTemp, waterSource, measuredWaterTemp, waterMethod, spiralIceConfirmed, mixingBatches, customMixerCapacityG, humidity,
    fridgeTemp, manualHydration, prefermentType,
    prefermentFlourPct, eatTime, pizzaPartyQtys, bakedPartyQtys, sandwichParty,
  ]);
  const [bakePhotoUrl, setBakePhotoUrl] = useState<string | null>(null);
  const [bakedDone, setBakedDone] = useState(false);
  const [guideClock, setGuideClock] = useState<{kind:'now'|'next';title:string;at:number;cooking?:boolean;done?:number[];action?:boolean;nextAction?:{title:string;at:number;exact?:boolean;cooking?:boolean}|null;tickedAt?:Record<string,number>;read?:{title:string;at:number;cooking:boolean;done:boolean};preview?:boolean}|null>(null);
  // Round 64: the Recipe keeps the scroll it had when its link opened Preparation; Back to Recipe returns there.
  const recipeScrollRef = useRef<number|null>(null);
  const pageScrollRestore = useRef<number|null>(null);
  /** Round 69 (01): a landing asked by a named task (a home row, Start now), taken by the first page it matches. */
  const pendingLanding = useRef<{match:(key:string)=>boolean;anchor:PageAnchor;at:number}|null>(null);
  /** Round 69 (02): per bake, where the baker left the Recipe (the row tapped, else the first row under the bars). */
  const recipePlaces = useRef(new Map<string,AnchorMemo>());
  const shownPageKey = useRef('');
  // Round 61 (item 15, Julien: a step opened from the Recipe's plan read "‹ Courses"): Preparation opened from Your plan
  // goes back to the Recipe; any other way in keeps the section order (Shopping list).
  const [prepFromRecipe, setPrepFromRecipe] = useState(false);
  // Round 60 (b): how many steps Preparation's list shows (the guide counts them); round 76 removed the Recipe's link
  // that read it ("Follow step by step →"), the guide still reports it.
  const [, setPrepStepCount] = useState(0);
  // Round 60 (j): the one-time pointers to the bar and the Menu ('wait' until read; 'show' this visit; 'done').
  // The journal entry the bake on screen belongs to, set in the same update as the bake's own state, so
  // its guide ticks and snapshot never land on another bake while switching (17 Nov 2026 retention round 2).
  const [journalId, setJournalId] = useState<string | null>(null);
  // A recorded mix or preferment left the rest of the plan without workable times (see markMixMade).
  const [executionClash, setExecutionClash] = useState(false);
  // Resume mid-bake opens the guide, where the due step is, not the page last viewed (16 Nov retention review).
  const resumeToNow = useRef(false);
  /** The time of the step a home row names (round 68 (02); round 69 (01): any step, not only the mix), or false. */
  const rowOpensStep = useRef<{at:number;label?:string;cool?:boolean}|false>(false);
  /** Round 102: the bake a home row is opening (its journal id), so the arrival is issued for that bake once it is the
   *  one in the page (another bake's entry is restored asynchronously), and a count that runs the arrival when the bake
   *  was already in the page (nothing else changes then). */
  const resumeFor = useRef<string|null>(null);
  const [resumeTick,setResumeTick]=useState(0);
  /** Round 69 (01): entered from a named task (a home row, "Start now"), Preparation lands on the step it opens: its
   *  card under the bake bar, its name, time, Step done and first detail in view; the schedule above by scrolling up.
   *  Opening never ticks. The navigator sheet's entry keeps the overview. */
  const landOnOpenStep = () => {
    pendingLanding.current = {at: Date.now(), match: key => key.startsWith('protocol:') || key.startsWith('service:'), anchor: {fallback: 0, find: () => {
      // Round 122 (p1, p6): a guide page has its own title and photo above its first half: it opens at its top.
      if (Array.from(document.querySelectorAll('[data-direct-title]')).some(el => el.getClientRects().length > 0)) return null;
      const open = Array.from(document.querySelectorAll<HTMLElement>('[id^="bake-step-"]')).find(el => el.getClientRects().length > 0);
      // The step's own title (its name and time) under the bar, so its first detail shows above the bottom bar too.
      const title = open?.previousElementSibling instanceof HTMLElement ? open.previousElementSibling : open?.closest<HTMLElement>('section[data-guide-step]');
      return title ? {el: title, offset: 4} : null;
    }}};
  };
  const toppingsAfterOpen = useRef<false|'menu'|'prep'>(false);
  // Bake again: what the baker wrote last time, shown once on the new recipe (16 Nov retention review).
  const [previousNote, setPreviousNote] = useState('');
  // Round 101 (8): one note per bake. A bake with a journal entry keeps it in its rating sheet ("Notes for next time");
  // the end of the bake no longer shows a second box for the same text. The sheet's save reaches the bake on screen here.
  const pageNotesChange = journalId ? undefined : setResultNotes;
  useEffect(() => {
    const onNote = (event: Event) => { const d = (event as CustomEvent<{id?: string; note?: string}>).detail; if (d?.id && d.id === journalId && typeof d.note === 'string') setResultNotes(d.note); };
    window.addEventListener('bh-journal-note', onNote);
    return () => window.removeEventListener('bh-journal-note', onNote);
  }, [journalId]);
  // Round 63 (item 3): last time's rating beside its note, and the one change applied from it (with what it replaced).
  const [previousRating, setPreviousRating] = useState<number | null>(null);
  const [rebakeApplied, setRebakeApplied] = useState<{ kitchenTemp?: number; hydration?: number | null } | null>(null);
  const pendingPreviousRating = useRef<number | null>(null);
  const [preheatExtraMin, setPreheatExtraMin] = useState(0);
  // Bake again keeps the time the dough spent out of the fridge last time (exitLead.ts).
  const [exitLead, setExitLead] = useState<ExitLead | undefined>(undefined);
  const [preheatEdit, setPreheatEdit] = useState(false);
  const pendingPreviousNote = useRef('');
  useEffect(() => {
    if (!isRestoringRef.current) setSessionSaved(false);
  }, [bakedDone]);
  const [shareSessionId, setShareSessionId] = useState<string | null>(null);

  const resultsRef           = useRef<HTMLDivElement>(null);
  const modeSelectorRef      = useRef<HTMLDivElement>(null);
  const suppressNextScrollRef = useRef(false);
  const isRestoringRef = useRef(false);
  /** Round 122: the restore asked for and the one on screen (its render committed; `endRestore`). */
  const restoreAsked = useRef(0), restoreShown = useRef(0);
  const [restoreSeq, setRestoreSeq] = useState(0);
  const [scheduleRestoreRevision, setScheduleRestoreRevision] = useState(0);
  const pizzaPartyGetQtysRef = useRef<() => Record<string, number>>(() => ({}));

  // P5 — Stale protocol indicator
  const [protocolStale, setProtocolStale] = useState(false);

  // P5/P6 — Recipe generated flag
  const [recipeGenerated, setRecipeGenerated] = useState(false);

  // One persisted destination plus independent remembered local views.
  const [activeTab, setActiveTab] = useState<BakeRoute>('batch');
  const [batchView,setBatchView]=useState<BatchView>('style');
  const [protocolView,setProtocolView]=useState<'dough'|'fillings'>('dough');
  const [serviceView,setServiceView]=useState<'dough'|'fillings'>('dough');
  const [fillingsProgress,setFillingsProgress]=useState({done:0,total:0});
  const [shoppingReturnToFillings,setShoppingReturnToFillings]=useState(false);
  const [prepReturnToService,setPrepReturnToService]=useState<BakeNavigationMemory['prepReturnToService']>(null);
  const [fillingsReturn,setFillingsReturn]=useState<BakeNavigationMemory['returnTo']>(null);
  const [pizzaPartyTab, setPizzaPartyTab] = useState<'pick' | 'shop' | 'prep' | 'bake'>('pick');
  const destination=destinationForRoute(activeTab,pizzaPartyTab,sandwichParty.tab);
  const browsingFillings=destination==='batch'&&(batchView==='fillings'||activeTab==='pizzaparty'||activeTab==='sandwiches');
  const hasPizzaFillings=Object.values(pizzaPartyQtys).some(q=>q>0);
  const hasBreadFillings=!!styleKey&&!!bakeSandwichFamily(styleKey)&&(sandwichParty.familyId===bakeSandwichFamily(styleKey)||(styleKey==='pain_mie'&&sandwichParty.familyId==='tartine'))&&Object.values(sandwichParty.qtys).some(q=>q>0);
  const hasFillings=bakeType==='pizza'?hasPizzaFillings:hasBreadFillings;
  const firstSelectedPizza=Object.entries(pizzaPartyQtys).find(([,qty])=>qty>0)?.[0];
  const readyTimeEstimate=getServingTimeEstimate({bakeType:bakeType??'pizza',styleKey:styleKey??'',numItems,itemWeight,ovenType:ovenType??'',hasFillings,pizzaOvenTemp:firstSelectedPizza?getPizzaById(firstSelectedPizza)?.ovenTemp:undefined});
  const companionVisible=browsingFillings||destination==='shopping'||destination==='protocol'&&protocolView==='fillings'||destination==='service'&&serviceView==='fillings';
  const companionPhase=destination==='shopping'?'shop':destination==='protocol'?'prep':destination==='service'?'bake':'pick';
  const prepContinueLabel=prepReturnToService==null?undefined:prepReturnToService==='fillings'&&bakeType==='bread'?(locale==='fr'?'Revenir à l’assemblage':'Return to assembly'):(locale==='fr'?'Retour à Cuisson & service':'Back to Baking & serving');
  // Nothing chosen on the way through: the forward button says so (16 Nov 2026 review).
  // Pizzas/Fillings are optional (round 20, owner): the Recipe goes on to shopping and offers them as one row;
  // the selection screen has no top "Dough only? Skip" link, its bottom button says it.
  const fillingsSkipLabel:string|undefined=undefined;
  // Round 23 (item 11): once something is picked it reads as the Recipe's own forward button, "Shopping list →" (round 64).
  const fillingsDoneLabel=fillingsReturn?.forward?(hasFillings?(locale==='fr'?'Liste de courses →':'Shopping list →'):(locale==='fr'?'Sans garniture →':bakeType==='pizza'?'Skip toppings →':'Skip fillings →')):fillingsReturn?(fillingsReturn.destination==='recipe'?(locale==='fr'?'Retour à la recette':'Back to Recipe'):fillingsReturn.destination==='shopping'?(locale==='fr'?'Retour aux courses':'Back to Shopping list'):fillingsReturn.destination==='service'?(locale==='fr'?'Retour à Cuisson & service':'Back to Baking & serving'):(locale==='fr'?'Retour à la préparation':'Back to Preparation')):(locale==='fr'?'Définir ma recette':'Set up my recipe');
  // Late toppings from Preparation or Baking & serving: the normal pair, the return on the left
  // ("‹ Preparation") and the shopping list on the right (16 Nov 2026 design review).
  const fillingsForward=recipeGenerated&&fillingsReturn&&!fillingsReturn.forward&&(fillingsReturn.destination==='protocol'||fillingsReturn.destination==='service')?{
    // Round 79 (owner): the destination alone, "Shopping list →" / « Liste de courses → » (« Liste de courses · pâte seule »
    // clipped at 390 px); the count is in the bar's tally ("Pizzas · 3 of 4 chosen").
    label:locale==='fr'?'Liste de courses →':'Shopping list →',
    onClick:()=>{setFillingsReturn(null);openDestination('shopping');}}:undefined;
  // A pending plan-input edit (an entered amount, a storage) is an update too (round 21: on a slow phone its replan lands
  // later, and the button read "Back to Recipe" meanwhile though tapping it updates).
  // A typed quantity not yet committed counts as a change (round 28, H2: the party's 12 → 10 read "Back to Baking & serving").
  const [qtyDraft,setQtyDraft]=useState(false);
  // Round 37 (9): Update recipe on Quantity runs once the typed number is committed (the field's blur), with the
  // render that holds it, so the first tap updates the recipe.
  const [qtyUpdatePending,setQtyUpdatePending]=useState(false);
  const setupReturnLabel=protocolStale||planReplanPending||qtyDraft&&recipeGenerated?(locale==='fr'?'Mettre à jour la recette':'Update recipe'):fillingsReturn?fillingsDoneLabel:(locale==='fr'?'Retour à la recette':'Back to Recipe');
  const bottomNavCollapsed = false;
  const pizzaPartyEnabled = bakeType === 'pizza';
  const sandwichEnabled = bakeType === 'bread' && !!styleKey && !!bakeSandwichFamily(styleKey);
  useEffect(() => { if (activeTab === 'sandwiches' && !sandwichEnabled) setActiveTab('setup'); }, [activeTab, sandwichEnabled]);
  const [pizzasConfirmed, setPizzasConfirmed] = useState(false);

  // M2 — Mode chosen: false on page load, true after baker selects a mode
  const [modeChosen, setModeChosen] = useState(false);
  const [awaitingRecipeChoice, setAwaitingRecipeChoice] = useState(true);

  // Mode cards — per-card "+ details" expander (visual-first redesign)
  const [modeInfoOpen, setModeInfoOpen] = useState(false);

  // Baker profile — Mon profil sheet + new-session prefill
  const bottomNavH = useBottomNavHeight();
  const keyboardOpen = useMobileKeyboard();
  const [guideProgressTarget,setGuideProgressTarget] = useState<HTMLDivElement|null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  // Simple begins with a compact equipment confirmation.
  const [profilePrefilled, setProfilePrefilled] = useState(false);
  // Which steps carry a value the profile supplied rather than one the baker
  // chose in this session. They are marked `prefilled`, which means the page
  // still appears with the value already in place — the baker presses Suivant
  // and moves on — and the summary only fills in once they have passed it.
  const [confirmedSettings,setConfirmedSettings]=useState<string[]>([]);
  function confirmSetting(field:string,value:string|number){
    const key=field+'='+value;
    setConfirmedSettings(previous=>previous.includes(key)?previous:[...previous.filter(item=>!item.startsWith(field+'=')),key]);
  }
  function confirmed(field:string,value:string|number|null){return confirmedSettings.includes(field+'='+value);}
  const [profileFields, setProfileFields] = useState<Set<string>>(new Set());
  const markProfile = (k: string) => setProfileFields(p => p.has(k) ? p : new Set(p).add(k));
  // Round 51 (1): the oven and kneading values preselected for this bake and why, so the tag sits on that card only
  // while it is the one ticked ("Your usual oven", "As last time").
  const [carriedEquip, setCarriedEquip] = useState<{oven?: string | null; ovenWhy?: 'usual' | 'last'; mixer?: string | null}>({});
  // Bumped when a cloud profile pull settles — lets a late-arriving profile
  // prefill a bake type the baker already tapped (fresh-device login race).
  const [profilePullTick, setProfilePullTick] = useState(0);
  useEffect(() => { setSimpleUsualOven(simpleUsualOvenFor(loadProfile(), bakeType) as AnyOvenType | null); }, [bakeType, profilePullTick]);
  // Latest cloud session offered as « Reprendre » on a device with no
  // localStorage session (fresh device / cleared storage). Freshness must be
  // captured AT MOUNT: the autosave effect recreates bh_session_v1 within
  // milliseconds, so a later loadSession() check always sees a session.
  const [cloudResume, setCloudResume] = useState<BakeEvent | null>(null);
  const freshDeviceRef = useRef(false);
  const profileBlockersAppliedRef = useRef(false);

  // Custom mode — fermentation plan recommended
  const [scheduleReady, setScheduleReady] = useState(false);

  // Scroll to top on page load
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Auth state
  useEffect(() => {
    const supabase = createClient();
    let syncTimer: ReturnType<typeof setTimeout> | null = null;
    let uid: string | null = null;
    let dirty = false;
    // 10s debounce lets a baker set every preference in one sitting → one
    // write; the visibility/pagehide flush below guarantees nothing is lost
    // when the app is backgrounded or closed before the timer fires.
    const armPush = () => {
      if (!uid) return;
      dirty = true;
      if (syncTimer) clearTimeout(syncTimer);
      syncTimer = setTimeout(() => { if (uid) { dirty = false; void pushProfile(uid); } }, 10000);
    };
    const flush = () => {
      if (!uid || !dirty) return;
      if (syncTimer) clearTimeout(syncTimer);
      dirty = false;
      void pushProfile(uid);
    };
    const onVis = () => { if (document.visibilityState === 'hidden') flush(); };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pagehide', flush);
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
      uid = data.user?.id ?? null;
      if (uid) void pullAndMergeProfile(uid).then(() => setProfilePullTick(t => t + 1));
    });
    setProfileListener(armPush);
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      const newUid = session?.user?.id ?? null;
      if (newUid && newUid !== uid) void pullAndMergeProfile(newUid).then(() => setProfilePullTick(t => t + 1));
      uid = newUid;
    });
    return () => {
      subscription.unsubscribe(); setProfileListener(null);
      if (syncTimer) clearTimeout(syncTimer);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pagehide', flush);
    };
  }, []);

  // Late profile prefill — on a fresh device the cloud profile can land
  // AFTER the baker already tapped a bake type (selectBakeType read an empty
  // loadProfile() at tap time). Fill only still-missing fields; never
  // overwrite something the baker has since chosen.
  useEffect(() => {
    if (profilePullTick === 0) return;
    if (!modeChosen || !bakeType || profilePrefilled || sessionRestored) return;
    const prof = loadProfile();
    if (!prof) return;
    let applied = false;
    const ovenPool = bakeType === 'bread' ? BREAD_OVEN_TYPES : OVEN_TYPES;
    const prefOven = (bakeType === 'bread' ? prof.ovenTypeBread : prof.ovenTypePizza) ?? prof.ovenType;
    if (!ovenType && prefOven && prefOven in ovenPool) {
      setOvenType(prefOven as AnyOvenType); confirmSetting('oven',prefOven); markProfile('oven'); setCarriedEquip(c => ({...c, oven: prefOven, ovenWhy: 'usual'})); applied = true;
      // Round 35: in Custom the usual oven is preselected, never answered.
      if (tab === 'custom') setPresetSteps(previous => previous.includes(3) ? previous : [...previous, 3]);
    }
    const stylePool = bakeType === 'bread' ? BREAD_STYLES : PIZZA_STYLES;
    const prefStyle = (bakeType === 'bread' ? prof.styleKeyBread : prof.styleKeyPizza) ?? prof.styleKey;
    const sdAllowed = tab === 'custom';
    if (!styleKey && prefStyle && prefStyle in stylePool
        && (sdAllowed || !isLevainStyle(prefStyle))) {
      setStyleKey(prefStyle as StyleKey); applied = true;
    }
    // Round 35 (owner): kneading is not a profile setting (a stored one is never read).
    // Sourdough-native styles override the yeast preference (same rule as
    // the tap-time prefill in selectBakeType).
    const effStyle = styleKey ?? ((prefStyle && prefStyle in stylePool) ? prefStyle : null);
    const lateWantsSourdough = isLevainStyle(effStyle as string | null);
    if (!yeastType && lateWantsSourdough && sdAllowed) {
      // A sourdough-native style IS its leavening — not a stored preference,
      // a consequence of the style just chosen. It counts as answered.
      setYeastType('sourdough'); applied = true;
    }
    // Round 35 (owner): the yeast type is not a profile setting (a stored one is never read).
    if (applied) setProfilePrefilled(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profilePullTick]);

  // Cloud « Reprendre » — a fresh device has no localStorage session, but a
  // signed-in baker may have one in the cloud. Offer the latest generated
  // snapshot; hydrate only on tap (never surprise-restore mid-setup).
  useEffect(() => {
    if (!user) { setCloudResume(null); return; }
    if (!freshDeviceRef.current || sessionRestored || modeChosen || bakeType) return;
    let wbDismissed = false;
    try { wbDismissed = sessionStorage.getItem('bh_wb_answered') === '1'; } catch {}
    if (wbDismissed) return;
    let cancelled = false;
    void (async () => {
      try {
        const { fetchBakeEvents } = await import('../lib/supabase/fetchBakeEvents');
        const events = await fetchBakeEvents();
        const latest = events.find(e => e.dough_snapshot?.recipeGenerated);
        if (!cancelled && freshDeviceRef.current && latest) setCloudResume(latest);
      } catch { /* offline — no banner, observation only */ }
    })();
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, bakeType, modeChosen, sessionRestored]);

  // A saved session is OFFERED on mount, never applied silently.
  //
  // It used to rehydrate everything the moment the app opened. Nothing was
  // wrong with the values — ovenType, mixerType and yeastType all start as
  // null, so nothing is pre-set by code — but restored state that appears
  // without explanation is indistinguishable from the app having chosen for
  // you, and that is exactly how it was read on a device: a signed-out baker
  // finding an oven, a mixer and a ticked yeast they had never picked.
  //
  // Hold the session until the baker resumes it or starts a recoverable new bake.
  const [pendingSession, setPendingSession] = useState<SessionData | null>(null);
  // Home: one row per bake under way, the most pressing first (17 Nov 2026 retention round 2).
  const [liveBakes, setLiveBakes] = useState<LiveJournalBake[]>([]);
  // Round 94 (owner design "A clear way back into the bake"): home, top to bottom (`homeLayout`).
  const [homePlan, setHomePlan] = useState<HomeLayout | null>(null);
  // Round 113 (3): an unfinished plan set aside when another bake was opened, still offered on Home.
  const [homeKeptDraft, setHomeKeptDraft] = useState<LocalBake | null>(null);
  // Round 113: a tick on the shopping list (kept on this device) re-reads "Everything is bought".
  const [shopTicksRev, setShopTicksRev] = useState(0);
  useEffect(() => { const on = () => setShopTicksRev(n => n + 1); window.addEventListener(SHOP_TICKS_EVENT, on); return () => window.removeEventListener(SHOP_TICKS_EVENT, on); }, []);
  const [journalChanged, setJournalChanged] = useState(0);
  useEffect(() => { const on = () => setJournalChanged(n => n + 1); window.addEventListener('bh-journal-changed', on); return () => window.removeEventListener('bh-journal-changed', on); }, []);
  const [libraryRequest, setLibraryRequest] = useState(0);
  // A bake removed from its sheet: "Removed · Undo" where its row was, until the next navigation (round 18, H3).
  const journalRemoval = useSyncExternalStore(subscribeJournalRemoval, pendingJournalRemoval, () => null);
  const [removedRowIndex, setRemovedRowIndex] = useState(0);
  // Round 94: one bake or several, home leads with the most urgent step (the single Resume card is gone); anything
  // above the family cards turns their heading into "Start a new bake".
  const homeHasBake = !!homePlan && (!!homePlan.primary || !!homePlan.again || homePlan.draft || homePlan.more > 0);
  // A bake that is over (baked, or three hours past its time) is offered again, not resumed.
  // Round 61 (item 4): the bake's journal entry rated, or every step ticked, is over too (home read "Now: Bake the pizzas"
  // after the rating); its rating shows on the card.
  const pendingJournal = (() => { if (!pendingSession?.recipeGenerated) return null; try { const id = currentJournalId(); return id ? getJournalEntry(id) : null; } catch { return null; } })();
  const pendingOver = !!pendingSession?.recipeGenerated && (!!pendingSession.bakedDone || (!!pendingSession.eatTime && +new Date(pendingSession.eatTime) + 3 * 3600000 < Date.now()) || (!!pendingJournal && journalBakeFinished(pendingJournal)));
  const [localSaveConflict, setLocalSaveConflict] = useState(false);
  useEffect(() => {
    const conflict = () => setLocalSaveConflict(true);
    window.addEventListener('bh-session-conflict', conflict);
    return () => window.removeEventListener('bh-session-conflict', conflict);
  }, []);


  useEffect(() => {
    const session = loadSession();
    const entryUrl = new URL(location.href);
    // Round 74: the public guides link into a family's style page (`make=pizza|bread`), and may name the style to
    // preselect (`style=neapolitan`, `style=pain_levain`): it is selected on that page, the baker still continues.
    const make=entryUrl.searchParams.get('make');
    if(make==='pizza'||make==='bread'){
      const wanted=entryUrl.searchParams.get('style');
      entryUrl.searchParams.delete('make');entryUrl.searchParams.delete('style');
      history.replaceState(history.state,'',entryUrl);
      const style=wanted&&wanted in ALL_STYLES&&(make==='pizza')===(wanted in PIZZA_STYLES)?wanted as StyleKey:null;
      if(!style&&session?.bakeType===make && !session.recipeGenerated && !session.execution && !session.mixExecution){
        applySession(session);
        setActiveTab('batch');setBatchView('style');
      }else{
        entryStyleRef.current=style;
        void selectBakeType(make);
      }
      restoreSettledRef.current=true;
      setAuthTick(t=>t+1);
      return;
    }
    if (!session) {
      // Nothing local at mount — this is the one reliable "fresh device"
      // moment.
      //
      // The old note here said autosave would "write a default session right
      // after". It does not, and has not: useSessionSave returns early until
      // BOTH bakeType and styleKey are set (or a recipe has been generated),
      // so nothing is persisted until the baker has actually chosen something.
      // Checked rather than trusted — that stale claim is what led to reading
      // an absent chosen-flag as settled in the restore below.
      freshDeviceRef.current = true;
      restoreSettledRef.current = true;   // rien à restaurer : c'est réglé
      setAuthTick(t => t + 1);
      return;
    }
    setPendingSession(session);
    // After the bake: reopening within the evening goes straight to "How did it turn out?"; once the bake
    // is half a day past it is over, and home offers it again rather than reopening its last screen.
    const now = Date.now(), eatAt = session.eatTime ? +new Date(session.eatTime) : null;
    const ownEntry = (() => { try { const id = currentJournalId(); return id ? getJournalEntry(id) : null; } catch { return null; } })();
    const bakeOver = !!session.recipeGenerated && eatAt != null && (eatAt + 12 * 3600000 <= now || (!!ownEntry && ratingClosed(ownEntry) && eatAt <= now));
    // Round 113: not while the bread is still on its rack (Home and the guide say when it can be cut).
    const rateNow = !bakeOver && !(ownEntry && breadCoolingNow(ownEntry, now)) && !!session.recipeGenerated && eatAt != null && !!ownEntry && bakeOverAt({ ...ownEntry, session }) <= now && !ratingClosed(ownEntry);
    // A reload in the middle of a generated bake is not "coming back later"
    // either. The offer-on-mount rule (above) exists so values never appear
    // that the baker did not see being chosen; here they were on screen a
    // second ago. The history entry still carries the destination the reload
    // happened on (it survives a reload; a new visit or a tap on the home
    // screen has none, or marks it as home), so the bake reopens there and
    // Back keeps replaying the earlier entries. Arrivals at the landing keep
    // the Resume card.
    const reloadedOn = (history.state as {bakerNavigation?: {home?: boolean; family?: string | null; route?: string; view?: string; simpleStep?: number; customStep?: number; overview?: boolean}} | null)?.bakerNavigation;
    const reloadedMidBake = !bakeOver && !!session.recipeGenerated && !!reloadedOn && !reloadedOn.home && reloadedOn.family === session.bakeType;
    // Round 113: the wordmark goes Home even then (it reopened the rating, and Home's other bakes were out of reach).
    if (rateNow && !reloadedOn?.home && !readAuthIntent()) {
      acceptCurrentSessionStorage(); answerWelcomeBack();
      applySession(session);
      setServiceView('dough'); openDestination('service');
      setJournalRequest(v => v + 1);
      restoreSettledRef.current = true;
      setAuthTick(t => t + 1);
      return;
    }
    // Round 113 (p8, F4): the app opened on the bake touched last while another bake's step was due now.
    if (reloadedMidBake && !readAuthIntent() && !sessionStorage.getItem('bh_locale_resume') && now - (session.savedAt ?? now) > DUE_ELSEWHERE_AWAY_MS) {
      const due = bakeDueElsewhere(currentJournalId(), now);
      if (due) { restoreSettledRef.current = true; setAuthTick(t => t + 1); openHomeBake(due); return; }
    }
    // Revenir d'une connexion n'est pas « revenir plus tard ». Le baker était
    // au milieu de quelque chose il y a dix secondes : on le remet où il
    // était au lieu de lui proposer de reprendre ce qu'il n'a jamais quitté.
    if (readAuthIntent() || sessionStorage.getItem('bh_locale_resume') || reloadedMidBake) {
      if (reloadedMidBake) { acceptCurrentSessionStorage(); answerWelcomeBack(); }
      applySession(session);
      if (reloadedMidBake && reloadedOn) {
        if (reloadedOn.route) setActiveTab(reloadedOn.route as typeof activeTab);
        if (reloadedOn.view) setBatchView(reloadedOn.view as typeof batchView);
        if (typeof reloadedOn.simpleStep === 'number') setActiveStep(reloadedOn.simpleStep);
        if (typeof reloadedOn.customStep === 'number') setAdvancedStep(reloadedOn.customStep);
        setSetupOverview(!!reloadedOn.overview);
        // A tab reopened the next day keeps its history entry and reads as a reload: once the session is more than
        // 30 minutes old it is a return, and the bake opens at its due step as Resume does (20 Nov 2026 retention
        // round 5, Maya: Friday's mix time reopened on Thursday's Shopping list under a "Time to mix" card).
        if (now - (session.savedAt ?? now) > 30 * 60000) resumeToNow.current = true;
      }
      restoreSettledRef.current = true;
      setAuthTick(t => t + 1);
    }
    else setShowWelcomeBack(true);
  }, []);

  // La restauration ne se termine que quand la soiree pizza est arrivee.
  // Rendre la main avant, c'est laisser l'autosave photographier un etat
  // a moitie restaure et l'ecrire par-dessus la vraie session.
  function endRestore() {
    if (partyHydratingRef.current) return;
    if (!isRestoringRef.current) return;
    // Round 122: on a slow phone the 200 ms (or a first tap) came before the reopened bake was on screen: its own choices
    // then read as "You changed your choices", the page dimmed and every tap dead. The window ends once they are shown.
    if (restoreShown.current !== restoreAsked.current) { setTimeout(endRestore, 50); return; }
    isRestoringRef.current = false;
    if (restoredInputsPending.current) { restoredInputsPending.current = false; generatedRecipeInputKey.current = previousRecipeInputKey.current; }
    setScheduleRestoreRevision(value => value + 1);
  }

  // Round 21 (F1, cause of the round8/round9-yeast flakes): the restore window ends 200 ms after the session is applied
  // (a timer a busy phone runs late, after the planner's first render); an edit typed inside it was taken as part of
  // the restored bake (no "Update recipe", the replanned start not marked as a change). A baker's own input ends the
  // window first: what is on screen is the restored bake, and the edit is compared with it.
  useEffect(() => {
    const onBakerInput = (event: Event) => {
      if (!isRestoringRef.current || partyHydratingRef.current) return;
      if (event.type === 'focusin' && !/^(INPUT|TEXTAREA|SELECT)$/.test((event.target as HTMLElement | null)?.tagName ?? '')) return;
      endRestore();
    };
    const types = ['pointerdown', 'keydown', 'focusin', 'input'];
    for (const type of types) window.addEventListener(type, onBakerInput, true);
    return () => { for (const type of types) window.removeEventListener(type, onBakerInput, true); };
  }, []);

  /** Last time's equipment for a family: what Simple plans with and Customize preselects (rounds 34, 35, 72). */
  function lastCarryFor(bt: BakeType) {
    const last = loadLastEquipment();
    const lastOven = bt === 'bread' ? last.ovenBread : last.ovenPizza;
    // No oven of this family yet: the other family's oven maps across (18 Nov 2026 retention round 3: bread → pizza lost it).
    const crossOven = bt === 'bread'
      ? ({home_oven_steel:'home_oven_stone_bread',home_oven_standard:'standard_bread'/* round 148 (Claire: a brick oven for her focaccia): a pizza oven says nothing of the bread's */} as Record<string,string>)[last.ovenPizza ?? '']
      : ({home_oven_stone_bread:'home_oven_steel',dutch_oven:'home_oven_standard',standard_bread:'home_oven_standard',steam_oven:'home_oven_standard',wood_fired:'pizza_oven'} as Record<string,string>)[last.ovenBread ?? ''];
    const ovenChoice = lastOven ?? crossOven;
    const keptOven = ovenChoice && ovenChoice in (bt === 'bread' ? BREAD_OVEN_TYPES : OVEN_TYPES) ? ovenChoice as AnyOvenType : null;
    const keptMixer = last.mixer && last.mixer in MIXER_TYPES ? last.mixer as MixerType : null;
    const keptYeast = last.yeast && last.yeast in YEAST_TYPES && last.yeast !== 'sourdough' ? last.yeast as YeastType : null;
    // Round 34 (owner): last time's oven, mixer and chosen flour are Custom's only, preselected when the baker
    // customizes (applyLastCustomCarry); Simple uses its own defaults. Round 35: the yeast type too (Simple plans in instant).
    // Round 46 (A): the flour is remembered per STYLE, from the journal (recentFlours), read when the baker customizes;
    // the per-family `flourPizza`/`flourBread` (a New York bake inherited the Neapolitan blend) is no longer read.
    const keptFlour: FlourBlend | null = null;
    const keptFridge = typeof last.fridgeTemp === 'number' && last.fridgeTemp >= 0 && last.fridgeTemp <= 12 ? last.fridgeTemp : null;
    // Round 45 (4): only a preferment the baker tapped (stored since round 45); the round-37 keys also held walked-past presets.
    const lastPref = bt === 'bread' ? last.prefChosenBread : last.prefChosenPizza;
    const keptPref = lastPref === 'none' || lastPref === 'poolish' || lastPref === 'biga' ? lastPref as PrefermentType : null;
    const usedPref = bt === 'bread' ? last.prefUsedBread : last.prefUsedPizza;
    return { oven: keptOven, mixer: keptMixer, flour: keptFlour, yeast: keptYeast, fridge: keptFridge, profileOven: false, preferment: keptPref,
      prefermentUsed: usedPref === 'none' || usedPref === 'poolish' || usedPref === 'biga' ? usedPref as PrefermentType : null };
  }
  function applySession(session: SessionData) {
    // Round 150 (Camille, twice: an evening out added, no plan, home; her bake came back as "feed 5:30pm, mix 5:30pm, shape
    // 12:45am"): an edit that left no plan that works is not the bake. The plan the recipe was made with comes back.
    if (session.recipeGenerated && (session as { planUnfit?: boolean }).planUnfit) {
      const id = currentJournalId(), kept = id ? getJournalEntry(id)?.session : null;
      if (kept?.recipeGenerated && !kept.protocolStale) session = { ...kept, activeTab: session.activeTab };
    }
    isRestoringRef.current = true;
    setPlanMoved(null); setChangeBase(null); acceptedSnapRef.current = null; acceptedAmountsRef.current = null;
    // A restored bake carries its own answers (round 34): no carry from the last bake, no preset steps to pass.
    // Round 146 (Wei: a plan stopped at Kitchen and reopened kneaded by hand on a tray): a draft not yet planned keeps it.
    lastCustomCarryRef.current = !session.recipeGenerated && session.tab === 'simple' && !session.ovenType && session.bakeType ? lastCarryFor(session.bakeType as BakeType) : null; setPresetSteps([]); setLastKitchenTemp(null); setLastYeastShown(null);setPrefPresetWhy(null);setLastStarterAnswer(null);
    setPrefTapped(session.prefermentTapped === 'none' || session.prefermentTapped === 'poolish' || session.prefermentTapped === 'biga' ? session.prefermentTapped : null);
    // Round 41 (2): a restored bake has no Adjust open and no Undo; it says whether it was fine-tuned through Adjust.
    setAdjustOpen(false); setAdjustUndo(null); setFineTunedSimple(session.tab === 'simple' && session.fineTunedSimple === true);
    // The restored bake is what is shown (round 28: Reload › Back kept the home screen, and Resume then showed it bare).
    setShowProductHome(false);
    try { setJournalId(session.recipeGenerated ? currentJournalId() : null); } catch {}
    // The restored bake's own inputs are its generated recipe: a later edit is compared with them, never
    // with the bake that was on screen before (a confirmation read as "You changed your choices").
    generatedRecipeInputKey.current = null; restoredInputsPending.current = true; setRestoreSeq(++restoreAsked.current);
    setScheduleCandidateValid(true);
    // Round 122 (p3, 3 of 3: after a reload the first new quantity went to the bake time, not the recipe): a poolish or
    // biga recipe already made comes back with its plan accepted, as it was before the reload.
    if (session.recipeGenerated && !session.protocolStale && (session.prefermentType === 'poolish' || session.prefermentType === 'biga'))
      setPrefermentValidity({ type: session.prefermentType, valid: true });

    const restoredEatTimeIsPast = session.eatTime
      ? new Date(session.eatTime) < new Date()
      : false;
    if (restoredEatTimeIsPast && !session.recipeGenerated) {
      // Not a generated session — wipe schedule times, keep all other settings
      session.eatTime = null;
      session.startTime = null;
      session.timingOverrides = {};
      session.blocks = [];
    }
    // Generated sessions with past bake times are kept as historical record

    setConfirmedSettings((session.confirmedSettings ?? []).filter(item=>typeof item==='string'));
    setTab(session.tab as 'simple' | 'custom');
    setBakeType(session.bakeType as BakeType | null);
    setBakeName(session.bakeName ?? ''); setNameHour(typeof session.nameHour === 'number' ? session.nameHour : undefined);
    setSandwichParty(normalizeSandwichSnapshot(session.sandwichParty));
    setStyleKey(session.styleKey as StyleKey | null);
    setNumItems(session.numItems);
    const wb = getWeightBounds(session.styleKey as string | null, session.bakeType as string | null);
    setItemWeight(session.bakeType==='bread'&&normalizeFlourTarget(session.totalFlourTarget)!==undefined ? session.itemWeight : session.mixExecution||session.execution/* round 125: a mixed dough divided again */ ? session.itemWeight : Math.max(wb.min, Math.min(wb.max, session.itemWeight)));
    setTotalFlourTarget(session.bakeType==='bread' ? normalizeFlourTarget(session.totalFlourTarget) : undefined);
    setPizzaDiameter(session.pizzaDiameter); setTrayCm(Array.isArray(session.trayCm) && session.trayCm.length === 2 ? [Number(session.trayCm[0]), Number(session.trayCm[1])] : null);
    setOvenType(session.ovenType as AnyOvenType | null); setSimpleOvenChanged(session.simpleOvenChanged === true);
    setOvenConstruction(session.ovenConstruction ?? 'tabletop');
    setMixerType(session.mixerType as MixerType | null);
    setYeastType(session.yeastType as YeastType | null);
    setKitchenTemp(session.kitchenTemp);
    setCustomKitchenConfirmed(session.customKitchenConfirmed ?? true);
    setHumidity(session.humidity);
    setFridgeTemp(session.fridgeTemp); setWaterSource(['room','fridge','tap','measured'].includes(session.waterSource ?? '') ? session.waterSource! : 'room'); setMeasuredWaterTemp(session.measuredWaterTemp); setWaterMethod(session.waterMethod ?? (session.mixerType==='spiral'?'direct':'premelt')); setSpiralIceConfirmed(session.spiralIceConfirmed ?? false); setMixingBatches(normalizeMixingBatches(session.mixingBatches)); setCustomMixerCapacityG(session.mixerCapacityG); setResultNotes((session.recipeGenerated ? (() => { try { const id = currentJournalId(); return id ? getJournalEntry(id)?.note : undefined; } catch { return undefined; } })() : undefined) ?? session.resultNotes ?? ''); setPreviousNote(session.previousNote ?? ''); setPreviousRating(typeof session.previousRating === 'number' ? session.previousRating : null); setPreheatExtraMin(Math.max(0, Math.min(120, session.preheatExtraMin ?? 0))); setExitLead(normalizeExitLead(session.exitLead)); setContainerCapacityLitres(session.containerCapacityLitres);
    if (session.flourBlend) setFlourBlend(withCatalogueRules(session.flourBlend as FlourBlend));
    setPrefermentType(session.prefermentType as PrefermentType);
    // Absent means UNSETTLED, not settled. The `?? true` this replaces was
    // written for sessions saved before these flags existed. A session is only
    // ever written once a bake type and style are chosen, so it is a real
    // session — but it carries the untouched code defaults for Quantity,
    // Flour and Preferment alongside them, and the backfill turned those into
    // "the baker chose this" on the next launch. A signed-out baker restarted the app and found Quantity,
    // Flour and Preferment already in the rail reading 4/10 SET, none of which
    // they had ever touched. That is exactly the fabricated history the flags
    // exist to prevent.
    //
    // A preset comes from the profile of a signed-in baker, or from the baker's
    // own tap. Never from storage. Sessions written since the flags landed
    // carry the real value; older ones correct themselves on first touch.
    setQtyChosen(session.qtyChosen ?? false);
    setFlourRestore(null); setFlourChosen(session.flourChosen ?? false); setFlourView(session.flourView === 'list' || session.flourView === 'catalogue' || session.flourView === 'blend' ? session.flourView : null);
    setPrefermentChosen(session.prefermentChosen ?? false);
    setPrefermentFlourPct(session.prefermentFlourPct);
    setPrefOffsetH(session.prefOffsetH);
    setPrefGoesInFridgeState(session.prefGoesInFridge ?? true);
    setPoolishStorage(session.poolishStorage ?? 'auto');
    setBigaStorage(session.bigaStorage ?? 'auto');
    setTimingOverrides(normalizeTimingOverrides(session.timingOverrides));
    setStarterRecoveryPending(session.starterRecoveryPending===true);setStarterFeedRecords(normalizeStarterFeedRecords(session.starterFeedRecords));setExecution(normalizeBakeExecution(session.execution));setMixExecution(normalizeMixExecution(session.mixExecution));setReplanRequested(false);
    setManualHydration(session.manualHydration);
    setManualOil(session.manualOil);
    setManualSugar(session.manualSugar);
    setManualSalt(session.manualSalt);
    setYeastPctOverride(session.yeastPctOverride);
    setFridgeTimeH(session.yeastPctOverride===undefined&&typeof session.fridgeTimeH==='number'&&(FRIDGE_TIME_CHOICES as readonly number[]).includes(session.fridgeTimeH)?session.fridgeTimeH:undefined);setFridgeTimeNote(null);
    setPrefYeastOverride(normalizePrefYeastOverride(session.prefYeastOverride));setPrefYeastIssue(null);
    setEntryNightKept(normalizeEntryNightKept(session.entryNightKept));
    setAcceptedEntry(normalizeAcceptedEntry(session.acceptedEntry));setRemaining(normalizeRemainingPlan(session.remaining));
    setAcceptedPlan(normalizeAcceptedPlan(session.acceptedStartTime, session.acceptedPreparationAt, session.acceptedEatTime));
    setStarterPctOverride(session.starterPctOverride);
    setAutoStarterPct(session.autoStarterPct);setLongBulk(session.longBulk===true);
    setTargetDoughTemp(session.targetDoughTemp);
    setFlourInFridge(session.flourInFridge);
    setMeasuredFlourTemp(session.measuredFlourTemp); setMeasuredPrefermentTemp(session.measuredPrefermentTemp);
    setAddSeeds(session.addSeeds ?? false);
    setWastePct(restoredWastePct(session.wastePct));
    setPriorityOverride(session.priorityOverride);
    if (session.eatTime) setEatTime(new Date(session.eatTime));
    if (session.startTime) setStartTime(new Date(session.startTime));
    if (session.blocks && session.blocks.length > 0) {
      setBlocks(session.blocks.map((b: unknown) => {
        const block = b as { label: string; from: number; to: number; fridgeRemoval?: unknown; coveredActions?: unknown; bakeFromFridge?: unknown; shortWarmup?: unknown };
        return { label: block.label, from: new Date(block.from), to: new Date(block.to), coveredActions:normalizeCoveredActions(block.coveredActions), fridgeRemoval: normalizeFridgeRemoval(block.fridgeRemoval), ...(typeof block.bakeFromFridge==='number'&&Number.isFinite(block.bakeFromFridge)?{bakeFromFridge:block.bakeFromFridge}:{}), ...(typeof block.shortWarmup==='number'&&Number.isFinite(block.shortWarmup)?{shortWarmup:block.shortWarmup}:{}) };
      }));
    }
    setStarterEvents(restoreStarterEvents(session.starterEvents));
    setRecipeGenerated(session.recipeGenerated);
    setProtocolStale(session.protocolStale === true);
    setExecutionClash(session.executionClash === true);
    setModeChosen(session.modeChosen);
    setAwaitingRecipeChoice(session.awaitingRecipeChoice ?? !session.modeChosen);
    setCustomBakeQuestion(session.customBakeQuestion === true);
    setQuickRebake(session.quickRebake === true && !session.recipeGenerated); rebakeDraft.current = session.rebakeDraft === true;

    // Prefer what was stored; fall back to the end for older snapshots that
    // predate the field, because a generated recipe is itself proof that every
    // input had a value — you cannot reach one otherwise.
    const restoredHighest = typeof session.highestStep === 'number'
      ? session.highestStep : (session.recipeGenerated ? 99 : 1);
    const restoredAdvHighest = typeof session.advancedHighestStep === 'number'
      ? session.advancedHighestStep : (session.recipeGenerated ? 99 : 1);
    setHighestStep(restoredHighest);
    setAdvancedHighestStep(restoredAdvHighest);

    if (session.pizzaPartyTab && ['pick', 'shop', 'prep', 'bake'].includes(session.pizzaPartyTab))
      setPizzaPartyTab(session.pizzaPartyTab as 'pick' | 'shop' | 'prep' | 'bake');
    if (session.recipeGenerated) {
      setActiveTab(session.activeTab as 'setup' | 'plan' | 'guide' | 'pizzaparty' | 'sandwiches');
      if (session.tab === 'custom') {
        setAdvancedStep(99);
      } else {
        setActiveStep(99);
      }
      setShowResults(true);
    } else {
      const companionTab = session.bakeType === 'pizza' ? 'pizzaparty' : 'sandwiches';
      setActiveTab(session.activeTab === companionTab && (session.bakeType === 'pizza' || !!session.styleKey && !!bakeSandwichFamily(session.styleKey)) ? companionTab : 'setup');
      if (session.tab === 'custom') {
        setAdvancedStep(session.styleKey ? (session.ovenType ? 3 : 2) : 1);
      } else {
        setActiveStep(session.styleKey ? (session.ovenType ? 3 : 2) : 1);
      }
    }

    if (session.pizzaParty?.shopTicks) {
      try { localStorage.setItem('bh_shop_ticks_v1', JSON.stringify(session.pizzaParty.shopTicks)); } catch {}
      // Round 83: the amounts the ticks were made at travel with them (or go, so another bake's amounts never apply).
      try { if (session.pizzaParty.shopTickAmounts) localStorage.setItem('bh_shop_tick_amounts_v1', JSON.stringify(session.pizzaParty.shopTickAmounts)); else localStorage.removeItem('bh_shop_tick_amounts_v1'); } catch {}
    }
    if (session.pizzaParty?.prepTicks) {
      try { localStorage.setItem('bh_prep_ticks_v1', JSON.stringify(session.pizzaParty.prepTicks)); } catch {}
    }
    // Round 101 (1): the baked counts come back with the picks (a reload, Home and back, a reopened tab read "0 of 4 baked").
    setBakedPartyQtys(session.pizzaParty?.bakedQtys ?? {});
    if (session.pizzaParty?.qtys) {
      partyHydratingRef.current = true;
      const rawQtys = session.pizzaParty.qtys;
      // Lazy — keeps the 150-pizza database out of the first-load bundle
      void import('../lib/toppingDatabase').then(({ getPizzaById }) => {
        const validQtys: Record<string, number> = {};
        Object.entries(rawQtys).forEach(([id, qty]) => {
          if (getPizzaById(id)) validQtys[id] = qty as number;
        });
        setPizzaPartyQtys(validQtys);
        setPartyRestoreToken(v => v + 1);
        partyHydratingRef.current = false;
        endRestore();
      }).catch(() => { partyHydratingRef.current = false; endRestore(); });
    }
    if (session.bakedDone) setBakedDone(true);
    if (session.starterState) setStarterState(session.starterState as 'rt_fed' | 'fridge_unfed' | 'fridge_fed');
    if (session.starterLocation) setStarterLocation(session.starterLocation as 'rt' | 'fridge');
    setStarterTimingValid(session.starterTimingValid !== false);
    if (session.planningMode) setPlanningMode(session.planningMode as 'last_fed' | 'know_peak');
    if (session.lastFedTime) setLastFedTime(new Date(session.lastFedTime));
    if (session.knownPeakTime) setKnownPeakTime(new Date(session.knownPeakTime));
    if (session.hasNotFedYet !== undefined) setHasNotFedYet(session.hasNotFedYet ?? null);
    if (session.simpleStarterAnswer !== undefined) setSimpleStarterAnswer(session.simpleStarterAnswer ?? null);
    if (session.lastFedAge !== undefined) setLastFedAge((session.lastFedAge as 'today'|'yesterday'|'days23'|'days45'|'week'|null) ?? null);
    // Stage 1: support both new and legacy key names
    const _lfr = session.lastFeedRatio ?? session.feedRatio;
    if (_lfr) setLastFeedRatio(_lfr as 1 | 2 | 4 | 5 | 10);
    const _nfr = session.nextFeedRatio ?? session.lastFeedRatio ?? session.feedRatio;
    if (_nfr) setNextFeedRatio(_nfr as 1 | 2 | 4 | 5 | 10);
    if (session.nextFeedRatioOverride !== undefined) {
      setNextFeedRatioOverride(session.nextFeedRatioOverride as 1 | 2 | 4 | 5 | 10 | null);
    }
    if (session.ratioMode === 'keep' || session.ratioMode === 'recommend') {
      setRatioMode(session.ratioMode);
    }
    if (session.starterMature !== undefined) setStarterMature(Boolean(session.starterMature));
    if (session.starterHasRye !== undefined) setStarterHasRye(Boolean(session.starterHasRye));
    if (session.tang) setTang(session.tang as 'mild' | 'balanced' | 'tangy');
    if (session.fridgeOutTime) setFridgeOutTime(new Date(session.fridgeOutTime));
    if (session.usingPeak2 !== undefined) setUsingPeak2(Boolean(session.usingPeak2));
    if (session.feed2Time) setFeed2Time(new Date(session.feed2Time));
    if (session.starterFridgeInTime) setStarterFridgeInTime(new Date(session.starterFridgeInTime));
    setSessionRestored(true);
    // Round 133 (Ben: setup closed and reopened between two steps, "The earliest you can start is Fri 4:00pm … too late" for a
    // biga that fits): a setup without its recipe yet keeps the answers, never the plan an earlier answer gave; the planner
    // reads them again, as it does when nothing is closed. Only where Customize never shows the plan before the recipe (entered
    // from the bake time): times the baker saw or set on the plan step are kept. A levain's own plan and anything recorded stay.
    setPlanReplanPending(!session.recipeGenerated && !!session.customBakeQuestion && session.tab === 'custom' && !!session.eatTime && session.yeastType !== 'sourdough' && !session.execution && !session.mixExecution);
    setReviewMode(true);
    setActiveStep(session.activeStep ?? 99);
    setAdvancedStep(session.advancedStep ?? 99);
    setSetupOverview(session.setupOverview ?? false);
    if (session.activeTab === 'pizzaparty') {
      setActiveTab('pizzaparty');
      if (session.pizzaPartyTab) setPizzaPartyTab(session.pizzaPartyTab as 'pick'|'shop'|'prep'|'bake');
    }
    restoreNavigation(session);
    try {
      const resume = JSON.parse(sessionStorage.getItem('bh_locale_resume') || 'null');
      if (resume) {
        setActiveStep(resume.activeStep);
        setAdvancedStep(resume.advancedStep);
        setSetupOverview(!!resume.setupOverview);
        if (resume.activeTab) {const route=restoredBakeRoute({...session,...resume},session.bakeType==='pizza'||!!session.styleKey&&!!bakeSandwichFamily(session.styleKey));setActiveTab(route.route);setBatchView(route.memory.batchView??'style');setProtocolView(route.memory.protocolView??'dough');setServiceView(route.memory.serviceView??'dough');setFillingsReturn(route.memory.returnTo??null);setPrepReturnToService(route.memory.prepReturnToService??null);setShoppingReturnToFillings(route.memory.shoppingReturnToFillings??false);}
        if (resume.pizzaPartyTab) setPizzaPartyTab(resume.pizzaPartyTab);
        setReviewMode(!!resume.reviewMode);
        sessionStorage.removeItem('bh_locale_resume');
      }
    } catch {}
    // Toast respawned on every reload/locale switch until acted on —
    // once dismissed/answered in this browser session, stay quiet.
    setShowWelcomeBack(false);
    setPendingSession(null);
    setTimeout(endRestore, 200);
  }

  // Bake again with fewer pizzas: the carried picks follow the new quantity (20 Nov 2026 round 6, Maya).
  useEffect(() => {
    if (isRestoringRef.current || !carriedPicks || recipeGenerated || bakeType !== 'pizza') return;
    const scaled = scalePicks(pizzaPartyQtys, numItems);
    if (scaled !== pizzaPartyQtys) { setPizzaPartyQtys(scaled); setPartyRestoreToken(v => v + 1); }
  }, [numItems, recipeGenerated, carriedPicks]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (recipeGenerated) setCarriedPicks(false); }, [recipeGenerated]);
  useEffect(() => { if (recipeGenerated) setQuickRebake(false); }, [recipeGenerated]); // eslint-disable-line react-hooks/exhaustive-deps
  // Every chosen pizza baked is the bake done: the bar leaves "Now: Bake the pizzas" (20 Nov 2026 round 6, Wei Ling).
  useEffect(() => {
    if (isRestoringRef.current || bakedDone || !recipeGenerated) return;
    // Round 70 (9): pizzas counted hours before the bake time do not end the bake ("All selected pizzas baked" beside
    // "Next: Start Dough"); the baker's own "Finish bake" does.
    if (eatTime && Date.now() < +eatTime - BAKED_COUNTS_FROM_MS) return;
    // Round 158: one pizza chosen of four is not the whole bake: the other balls are still to come (the clock or the baker ends it).
    if (Object.values(pizzaPartyQtys).reduce((n, q) => n + Math.max(0, q), 0) < numItems) return;
    if (allPicksBaked(pizzaPartyQtys, bakedPartyQtys)) setBakedDone(true);
  }, [bakedPartyQtys]); // eslint-disable-line react-hooks/exhaustive-deps
  // Past bake: home offers it again rather than resuming a finished night (retention review).
  function bakePendingAgain() {
    const s = loadSession();
    acceptCurrentSessionStorage();
    answerWelcomeBack();
    if (!s) return;
    try { const id = currentJournalId(); pendingPreviousNote.current = (id && getJournalEntry(id)?.note.trim()) || ''; pendingPreviousRating.current = (id && getJournalEntry(id)?.rating) || null; } catch {}
    void restoreFromBakeEvent({ id: '', dough_snapshot: s, pizza_party_id: null }, { rebake: true }).then(ok => { if (ok) { try { forgetCurrentJournalBake(); } catch {} } });
  }
  // Resume closes the offer and silences account suggestions for this visit.
  function answerWelcomeBack() {
    try { sessionStorage.setItem('bh_wb_answered', '1'); } catch {}
    setShowWelcomeBack(false);
    setPendingSession(null);
  }

  // Set protocolStale when config changes after recipe generated.
  // Skip the first mount invocation — initial state is not a user change.
  // Starter choices below come from user controls. Do not include solver outputs
  // (nextFeedRatio, events, peak or validity): planner initialization can refresh
  // those without changing a restored, already validated recipe.
  // Round 117 (W2): Custom writes a sourdough's method as 'levain' where Simple leaves 'none': the same dough, so the same key.
  // Round 120 (A3): nor does its preferment share count (a levain has its own %): making the recipe fills it in, which left the
  // recipe just updated "changed", with a second "Update my recipe" to tap.
  const recipeInputKey = JSON.stringify([bakeType,styleKey,numItems,itemWeight,totalFlourTarget,ovenType,ovenConstruction,mixerType,customMixerCapacityG,mixingBatches,yeastType,kitchenTemp,humidity,fridgeTemp,manualHydration,manualOil,manualSugar,manualSalt,flourChosen?flourBlend:null,yeastType==='sourdough'?'levain':prefermentType,yeastType==='sourdough'?null:prefermentType!=='none'?(prefermentFlourPct??prefPctDefault):prefermentFlourPct,targetDoughTemp,flourInFridge,measuredFlourTemp,measuredPrefermentTemp,wasteAllowance,addSeeds,priorityOverride,yeastPctOverride,fridgeTimeH,prefYeastOverride,starterPctOverride,autoStarterPct,...(longBulk?['longBulk']:[]),starterState,starterLocation,planningMode,lastFedTime?.getTime()??null,knownPeakTime?.getTime()??null,hasNotFedYet,lastFedAge,lastFeedRatio,nextFeedRatioOverride,ratioMode,tang,
    // Round 9 (bug B): where the poolish or biga ripens changes the recipe; appended so the stale card's indices hold.
    prefermentType==='poolish'?poolishStorage:null,prefermentType==='biga'?bigaStorage:null]);
  const previousRecipeInputKey = useRef(recipeInputKey);
  const generatedRecipeInputKey = useRef<string | null>(null);
  const confirmationAt = useRef(0);
  const restoredInputsPending = useRef(false);
  // Round 120 (C1), one rule: a recipe just made is never "changed". Whatever the app itself writes after it (a share filled in,
  // the planner's %) belongs to that recipe, until the baker touches the page.
  const justMade = useRef(false);
  useEffect(() => {
    const touched = () => { justMade.current = false; };
    window.addEventListener('pointerdown', touched, true); window.addEventListener('keydown', touched, true);
    return () => { window.removeEventListener('pointerdown', touched, true); window.removeEventListener('keydown', touched, true); };
  }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const changed = previousRecipeInputKey.current !== recipeInputKey;
    previousRecipeInputKey.current = recipeInputKey;
    if (isRestoringRef.current) return;
    if (recipeGenerated && generatedRecipeInputKey.current === null) generatedRecipeInputKey.current = previousRecipeInputKey.current;
    // Confirming what happened (mixed, fed, made the poolish) is not a change of choices:
    // the recipe follows it without a "You changed your choices" card (17 Nov retention review).
    if (changed && recipeGenerated && (justMade.current || (()=>{try{return Date.now()-confirmationAt.current<3000;}catch{return false;}})())) { generatedRecipeInputKey.current = recipeInputKey; return; }
    if (changed && recipeGenerated) {
      // Round 122 (p2): a restored bake whose bake time was moved and never applied stays "changed".
      setProtocolStale(generatedRecipeInputKey.current !== recipeInputKey || pendingBakeTime && !mixExecution && !execution);
    }
  }, [recipeInputKey, recipeGenerated]);
  // After the key's own effect: the restored choices are now the ones it remembers.
  useEffect(() => { restoreShown.current = restoreSeq; }, [restoreSeq]);

  // Pain au levain: sourdough is the only sensible yeast — auto-confirm after
  // a beat instead of demanding a tap; the step summary's Edit is the undo.
  useEffect(() => {
    if (reviewMode || isRestoringRef.current) return;
    if ((styleKey === 'pain_levain' || styleKey === 'pain_seigle') && yeastType === 'sourdough' && advancedStep === 7 && prefermentType !== 'levain') {
      // Sourdough forces levain and hides the preferment step; advanceAdv now
      // skips it, so Suivant reaches the plan by itself. The page no longer
      // flips on its own — only the state it depends on is set.
      const tmr = setTimeout(() => setPrefermentType('levain'), 400);
      return () => clearTimeout(tmr);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [styleKey, yeastType, advancedStep, prefermentType, reviewMode]);

  // Perceived-speed: once a pizza session is underway, warm the party chunk
  // (and its 150-pizza database) during browser idle time — downloaded in the
  // background, instant when the baker opens Ma Pizza Party. Not on boot
  // (too early), not on tab tap (too late).
  useEffect(() => {
    if (bakeType !== 'pizza' || !modeChosen) return;
    const w = window as unknown as { requestIdleCallback?: (cb: () => void) => number; cancelIdleCallback?: (id: number) => void };
    let timer: ReturnType<typeof setTimeout> | null = null;
    let idleId: number | null = null;
    const warm = () => {
      // Optional preload may be interrupted by navigation/reload. The real
      // screen loader still owns reporting errors when it is opened.
      void import('../components/PizzaParty').catch(() => {});
    };
    if (w.requestIdleCallback) idleId = w.requestIdleCallback(warm);
    else timer = setTimeout(warm, 1500);
    return () => { if (idleId !== null && w.cancelIdleCallback) w.cancelIdleCallback(idleId); if (timer) clearTimeout(timer); };
  }, [bakeType, modeChosen]);

  // Baker profile — standard blockers (sleep / work) applied once per fresh
  // session as soon as a bake time exists. Restored sessions keep their own.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (isRestoringRef.current || sessionRestored) return;
    if (!eatTime || profileBlockersAppliedRef.current) return;
    if (blocks.length > 0) { profileBlockersAppliedRef.current = true; return; }
    const bl = loadProfile()?.blockers ?? DEFAULT_BLOCKERS;
    // Round 27 (H4): the baker's own busy times and other live bakes' hands-on times come with the presets.
    const custom = loadCustomBusy(), others = otherBakeBlocks();
    if (!bl || (!bl.sleep.enabled && !bl.work.enabled && !custom.length && !others.length)) return;
    profileBlockersAppliedRef.current = true;
    const out = personBlocksForBake(new Date(),eatTime,bl,custom,others);
    if (out.length) setBlocks(out);
  }, [eatTime]);

  // Nav #1 — after an upstream edit (single-tap choices) with a plan already
  // Changing a setting keeps the baker on the current step.
  useEffect(() => {
    setScheduleReady(false);
  }, [bakeType, styleKey]);

  // Auto-select sourdough for pain au levain when no yeast type is set yet.
  // Do NOT advance advancedHighestStep here — baker must still navigate
  // through climate, oven, mixer, flour steps. The Max(s, 9) call fires
  // correctly in the YeastHelper onSelect handler after all steps are done.
  useEffect(() => {
    if (tab !== 'custom' || !isLevainStyle(styleKey) || execution || mixExecution) return;
    if (yeastType !== 'sourdough') setYeastType('sourdough');
    if (prefermentType !== 'levain') setPrefermentType('levain');
    if (!prefermentChosen) setPrefermentChosen(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [styleKey, tab]);

  useEffect(() => {
    // Only correct the untouched DEFAULT flour when the baker switches bake
    // type — never overwrite a deliberate selection. The saved chosen flag
    // also covers unbranded flour types; brandProduct protects older saves.
    // Without this guard,
    // any remount that restores a bread session where the user had picked
    // T80 (whose internal base key is 'pizza00', same as the pizza default)
    // looked identical to the untouched default and got reset to T65.
    if (flourChosen || flourBlend.brandProduct) return;
    if (bakeType === 'bread' && flourBlend.flour1 === 'pizza00') {
      setFlourBlend({ flour1: 'bread', flour2: null, ratio1: 100 });
    }
    if (bakeType === 'pizza' && flourBlend.flour1 === 'bread') {
      setFlourBlend({ flour1: 'pizza00', flour2: null, ratio1: 100 });
    }
  }, [bakeType]);

  useEffect(() => {
    if (!breadProtocol) { if (bakeType === 'bread' && styleKey && ovenType === 'griddle') setOvenType(null); return; }
    if (ovenType && !breadProtocol.equipment.includes(ovenType)) setOvenType(null);
    if (mixerType && !breadProtocol.supportedMixers.includes(mixerType)) setMixerType(null);
    if (isUnleavened) {
      if (yeastType !== 'instant') setYeastType('instant');
      if (prefermentType !== 'none') setPrefermentType('none');
      setPrefermentChosen(true);
      if (activeStep === 6) setActiveStep(7);
      if (advancedStep === 7 || advancedStep === 8) setAdvancedStep(9);
    }
  }, [styleKey, ovenType, mixerType, isUnleavened, yeastType, prefermentType, activeStep, advancedStep]);

  useEffect(() => {
    // Old saved climate/yeast pages now belong to the compact kitchen page.
    if (tab === 'simple' && (activeStep === 4 || activeStep === 6)) setActiveStep(3);
  }, [tab, activeStep]);

  // A fixed direct method is part of the formula, not a question for the baker.
  // Also normalise restored sessions and upstream style changes so a hidden
  // preferment cannot keep an old poolish/biga or block recipe generation.
  useEffect(() => {
    if (!directMethodOnly) return;
    if (prefermentType !== 'none') setPrefermentType('none');
    if (!prefermentChosen) setPrefermentChosen(true);
    if (prefOffsetH !== 0) setPrefOffsetH(0);
    if (advancedStep === 8) setAdvancedStep(9);
  }, [directMethodOnly, prefermentType, prefermentChosen, prefOffsetH, advancedStep]);

  // The recipe was made with this preferment and this yeast, defaulted or chosen: after Customize in place
  // the Preferment and Yeast steps show them selected, and their buttons are never disabled for a choice the
  // recipe already has (22 Nov 2026 round 9 E, owner decision 5). Unanswered, Update recipe walked the bake
  // time and then "Which preferment?" with nothing selected. A bake restored in that state heals here.
  function adoptRecipeMethod(keepYeast = false) {
    if (!recipeGenerated) return;
    if (!prefermentChosen) setPrefermentChosen(true);
    // keepYeast: last time's yeast type was just preselected (round 35); the recipe's must not replace it.
    if (!keepYeast && yeastType && yeastType !== 'sourdough') confirmSetting('yeast', yeastType);
  }
  useEffect(() => {
    if (tab !== 'custom' || !recipeGenerated || execution || mixExecution) return;
    if (!prefermentChosen || (yeastType && yeastType !== 'sourdough' && !confirmedSettings.some(item => item.startsWith('yeast=')))) adoptRecipeMethod();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, recipeGenerated, prefermentChosen, yeastType, confirmedSettings]);

  const weightBounds = getWeightBounds(styleKey, bakeType);
  const doughIsMixed=!!mixExecution||execution?.method==='none';
  // Round 125 (Mei: 8 cut to 6 pizzas, "last pizza around 8:35pm" for 8): on the bake's day the pizzas chosen are the service.
  const pizzasBaked=(()=>{const chosen=Object.values(pizzaPartyQtys).reduce((sum,q)=>sum+Math.max(0,q),0);let soon=false;try{soon=!!eatTime&&+eatTime-Date.now()<12*3600000;}catch{}
    return bakeType==='pizza'&&doughIsMixed&&soon&&chosen>0?Math.min(chosen,numItems):numItems;})();
  // Round 63 (item 5): the tray size the dough is still sized from (the baker's, never the reference's estimate).
  const trayGiven = styleKey && trayCm && isPanPizzaStyle(styleKey) && traySizeInUse(styleKey, itemWeight, trayCm) === trayCm ? trayCm : null;

  // ── Computed ──────────────────────────────
  const ovenData = ovenType
    ? bakeType === 'bread'
      ? BREAD_OVEN_TYPES[ovenType as BreadOvenType]
      : OVEN_TYPES[ovenType as OvenType]
    : undefined;
  const basePreheatMin = bakeType === 'bread' ? leanBreadPreheatMin(styleKey ?? undefined, ovenType ?? undefined, ovenData?.preheatMin ?? 30) : ovenData?.preheatMin ?? 30;
  // A longer preheat the baker chose on the plan (after "more preheat" last time): only ever longer.
  // It moves the Preheat step alone: the dough's times are planned with the oven's own preheat
  // (planPreheatMin), so a longer preheat never lengthens the final rise (18 Nov 2026 retention
  // round 4, Maya: preheat 7:00 → 6:30 moved the take-out 5:30 → 5:00 at 30 °C).
  // One preheat value (round 29 H2): every planned time is shown on the quarter-hour grid, so a 20 min oven read
  // "12:45" in the plan beside "20 min" on its step. An oven preheat is put on that grid by starting it earlier
  // (20 → 30 min); the dough is still planned with the oven's own figure, so only the Preheat step moves (as a
  // longer preheat chosen on the plan does). A griddle's few minutes are left as they are.
  // A traditional (masonry or wood-fired) oven's fire takes about 90 min (round 31, item 7, `traditionalPreheatExtraMin`):
  // like a longer preheat, it moves the Preheat step only, never into a busy time or an undeclared night.
  const preheatMinFor = (bake: Date | null, chosenMin: number) => {
    const traditionalExtraMin = isTraditionalOven(ovenType, ovenConstruction) && bake ? traditionalPreheatExtraMin(bake, blocks, basePreheatMin) : 0;
    return basePreheatMin >= 15 ? Math.ceil((basePreheatMin + Math.max(chosenMin, traditionalExtraMin)) / 15) * 15 : basePreheatMin + chosenMin;
  };
  const preheatMin = preheatMinFor(eatTime, preheatExtraMin);
  const planPreheatMin = basePreheatMin;
  const shownPreheatExtraMin = preheatMin - planPreheatMin;
  // Bake again's fridge-exit lead; `exitLeadMin` below is what every schedule is built with (an entered yeast's fit wins).
  const exitLeadOnly = exitLeadFor(exitLead, kitchenTemp, styleKey);
  // One trip to the fridge (buildSchedule planLadder): every kitchen in Simple, and in Custom for a direct dough or a
  // levain (round 122, p5: the same choices gave one trip after "Generate" and a 10:15pm shaping after "Customize" first);
  // with a poolish or biga in Custom, hot kitchens only (owner, 21 Nov 2026). Every planner gets the same.
  const planLadder: PlanLadder = tab === 'simple' || adjustOpen || !prefermentType || prefermentType === 'none' || prefermentType === 'levain' ? 'all' : 'hot';
  /** Round 41 (2): Custom's entered amounts and fridge time, also in a Simple bake fine-tuned through Adjust. */
  const customRules = tab === 'custom' || fineTunedSimple;

  const hasNightBlocker = blocks.some(b =>
    b.label.toLowerCase().includes('night') || b.from.getHours() >= 22 || b.to.getHours() <= 7
  );

  const feedToMixH = useMemo(() => {
    if (yeastType !== 'sourdough' || !startTime) return undefined;
    return starterFeedToMixHours(starterEvents, startTime, feedTime ?? lastFedTime);
  }, [yeastType, feedTime, lastFedTime, startTime, starterEvents]);

  // Starter temperature at mixing, for the water calculation. A starter that comes out of
  // the fridge and goes into the dough without another feed has only warmed for the time
  // between its removal and mixing; a fed starter is at room temperature. A temperature
  // the baker measured always wins (Fine-tune).
  const prefTempForBalance = useMemo(() => {
    if (typeof measuredPrefermentTemp === 'number' && Number.isFinite(measuredPrefermentTemp)) return measuredPrefermentTemp;
    if (yeastType !== 'sourdough' || starterLocation !== 'fridge') return undefined;
    const mix = +startTime;
    const last = [...starterEvents].filter(e => +new Date(e.time) <= mix + 60000)
      .sort((a, b) => +new Date(a.time) - +new Date(b.time))
      .filter(e => ['fridge_out','fridge_in','refresh','intermediate_refresh','pre_mix','last_fed'].includes(e.kind)).at(-1);
    if (last?.kind !== 'fridge_out') return undefined;
    const outH = Math.max(0, (mix - +new Date(last.time)) / 3600000);
    // About a fifth of the dough's flour as starter; the warm-up curve is not sensitive to the exact mass.
    const starterMassG = Math.max(50, numItems * itemWeight * 0.11);
    return Math.round(prefTempAfterWarmup(starterMassG, 100, fridgeTemp, kitchenTemp, outH) * 10) / 10;
  }, [measuredPrefermentTemp, yeastType, starterLocation, startTime, starterEvents, numItems, itemWeight, fridgeTemp, kitchenTemp]);

  // One recipe for both views: the override applies wherever the recipe is shown.
  // With a poolish or biga it is the final dough's own yeast (round 7).
  const yeastEntryMethod = prefermentType === 'none' || prefermentType === 'poolish' || prefermentType === 'biga';
  const effectiveYeastOverride = !!yeastType && yeastType !== 'sourdough' && yeastEntryMethod ? yeastPctOverride : undefined;
  // The preferment's own yeast (round 7): the entered amount for this preferment, applied only while a
  // window holds it (prefermentYeast.ts), so no plan is ever timed for another amount than the one shown.
  const prefYeastCtx = (type: FlourPreferment, inFridge: boolean) => {
    const thermal = { prefermentType: type, prefInFridge: inFridge, styleKey: styleKey ?? 'neapolitan', kitchenTemp, fridgeTemp, mixerType: (mixerType ?? 'hand') as MixerType, targetDoughTemp,
      prefermentFlourPct: prefermentFlourPct ?? prefPctDefault, doughMassG: numItems * itemWeight, hydrationPct: manualHydration ?? (styleKey ? ALL_STYLES[styleKey].hydration : undefined),
      flourTempC: measuredFlourTemp ?? (flourInFridge ? fridgeTemp : kitchenTemp) };
    return { kitchenTemp, fridgeTemp, planMinH: type === 'poolish' ? commercialPrefermentWindow(type, inFridge, kitchenTemp, styleKey ?? 'neapolitan', fridgeTemp)?.min : undefined, massG: prefermentMassG(type, thermal.doughMassG, thermal.hydrationPct, thermal.prefermentFlourPct),
      warmupH: requiredPrefWarmupH(thermal), cooldownH: requiredPrefCooldownH(thermal) };
  };
  const prefYeastFit = (type: FlourPreferment, pct: number, availableH = Infinity) => {
    // prefGoesInFridge is declared further down (a TDZ here): its own rule, from the same state.
    const storages = prefermentYeastStorages(type, type === 'poolish' ? poolishStorage : bigaStorage === 'cool' ? 'room' : bigaStorage, type === 'biga' || prefGoesInFridgeState, bigaCoolOffered(bigaStorage, kitchenTemp));
    // Each storage reads its own path (warm-up after the fridge, or a chill before the mix).
    for (const inFridge of storages) { const fit = choosePrefermentYeastTiming(type, pct, [inFridge], prefYeastCtx(type, inFridge), availableH); if (fit.fits) return fit; }
    return choosePrefermentYeastTiming(type, pct, storages, prefYeastCtx(type, storages[0]), availableH);
  };
  const enteredPrefYeast = !!yeastType && yeastType !== 'sourdough' && prefYeastOverride && prefYeastOverride.type === prefermentType ? prefYeastOverride : undefined;
  const effectivePrefYeastOverride = enteredPrefYeast && prefYeastFit(enteredPrefYeast.type, enteredPrefYeast.pct).fits ? enteredPrefYeast.pct : undefined;
  // Never an entered amount shown beside a recipe that uses another (round 9, bug B): one that no longer has a window
  // is cleared, visibly. A made preferment keeps what was weighed.
  const prefYeastStale = !!enteredPrefYeast && effectivePrefYeastOverride === undefined && !execution && !mixExecution;
  useEffect(() => {
    if (!prefYeastStale || isRestoringRef.current || !enteredPrefYeast) return;
    setPrefYeastCleared({type: enteredPrefYeast.type, idyPct: enteredPrefYeast.pct});setPrefYeastOverride(undefined);setPrefYeastIssue(null);setPlanReplanPending(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefYeastStale]);
  // A typed amount that was not applied keeps Fine-tune from moving on as if it had been.
  const yeastEntryBlocked = (!!yeastEntryIssue && !!eatTime && yeastEntryIssue.bakeAt === +eatTime && !!yeastType && yeastType !== 'sourdough' && yeastEntryMethod)
    || (!!prefYeastIssue && prefYeastIssue.type === prefermentType);
  // The levain % every consumer uses: the baker's, else the planner's raise, else the default.
  const effectiveStarterOverride = yeastType === 'sourdough' ? starterPctOverride ?? autoStarterPct : undefined;
  // One multiplier, used by every schedule build and the sourdough solver alike.
  // The blend the recipe uses (a blend style's own flours until the baker chooses one).
  // Customize after a Simple recipe keeps the flour that recipe was made with (the style's
  // default, unnamed) as the answer: Update recipe does not send the baker to Flour, and the
  // recipe keeps its numbers (18 Nov 2026 retention round 4: 77 % → 78 % water, starter
  // 110 → 100 g once a flour was asked for). Choosing a flour still changes them, by choice.
  const flourAnswered = flourChosen || confirmed('flour','recipe');
  // Round 46 (A): the baker's own flours for this style (the bake on screen excluded), read when the Flour step shows.
  const recentFlourList = useMemo(() => tab === 'custom' && advancedStep === 6 ? recentFlours(listJournal(), styleKey, journalId, b => archivedBlendSelections(b).length > 0) : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tab, advancedStep, styleKey, journalId]);
  const flourStrength = recipeFlourStrength(styleKey ?? '', 'custom', flourChosen ? flourBlend : undefined);
  const plainLevainFactor = starterBulkFactor(effectiveStarterOverride, kitchenTemp);
  // Round 115: one bulk everywhere. The longer bulk multiplies the factor every plan, guide, line and record already reads.
  const levainBulkFactor = longBulk && yeastType === 'sourdough' ? plainLevainFactor * coolBulkStretch(kitchenTemp) : plainLevainFactor;
  const handleAutoStarterPct = React.useCallback((pct: number | null) => setAutoStarterPct(pct ?? undefined), []);
  /** `auto`: the calculated recipe for that plan (no entered amount; the preferment's hours given), round 15 (O2). */
  const recipeForSchedule = (schedule: ReturnType<typeof buildSchedule>, auto?: {prefHours: number}) => {
    if(!styleKey || !yeastType)throw new Error("Recipe setup incomplete");
    return calculateRecipe(
        styleKey, ovenType as OvenType, numItems, itemWeight,
        kitchenTemp, humidity, schedule, fridgeTemp, yeastType, 'custom',
        mixerType as MixerType,
        manualHydration, manualOil, manualSugar, flourChosen ? flourBlend : undefined, prefermentType, priorityOverride,
        prefermentFlourPct ?? (
          prefermentType === 'levain'
            // Levain/sourdough has its own sane range (15-30%, data.ts) —
            // the poolish/biga timing-based schedule below doesn't apply to
            // it and was pushing short-window plans up to 45% starter.
            ? undefined
            : prefPctDefault
        ),
        manualSalt,
        targetDoughTemp,
        flourInFridge,
        wasteAllowance,
        prefGoesInFridge,
        feedToMixH,
        prefermentType !== 'none' && prefermentType !== 'levain' && (auto ? auto.prefHours : prefOffsetH) > 0 ? (auto ? auto.prefHours : prefOffsetH) : undefined,
        measuredFlourTemp, prefTempForBalance, totalFlourTarget, auto ? undefined : effectiveYeastOverride, effectiveStarterOverride, auto ? undefined : effectivePrefYeastOverride,
      );
  };
  // The planner's poolish levers judge a candidate by the recipe it would show: true when that
  // recipe's poolish is near its peak at the mix (data.ts poolishPeakAtMix, `pastPeak` unset).
  const poolishPeakAtMix = React.useMemo(() => prefermentType === 'poolish' && yeastType && yeastType !== 'sourdough' && styleKey && ovenType && mixerType
    ? (plan: ReturnType<typeof buildSchedule>, prefHours: number, inFridge: boolean) => {
      try {
        const r = calculateRecipe(styleKey, ovenType as OvenType, numItems, itemWeight, kitchenTemp, humidity, plan, fridgeTemp, yeastType, 'custom',
          mixerType as MixerType, manualHydration, manualOil, manualSugar, flourChosen ? flourBlend : undefined, 'poolish', priorityOverride,
          prefermentFlourPct ?? prefPctDefault, manualSalt, targetDoughTemp, flourInFridge, wasteAllowance, inFridge, feedToMixH, prefHours > 0 ? prefHours : undefined,
          measuredFlourTemp, prefTempForBalance, totalFlourTarget);
        return !r.preferment?.pastPeak;
      } catch { return true; }
    } : undefined,
  [prefermentType, yeastType, styleKey, ovenType, mixerType, numItems, itemWeight, kitchenTemp, humidity, fridgeTemp, manualHydration, manualOil, manualSugar, flourChosen, flourBlend, priorityOverride, prefermentFlourPct, manualSalt, targetDoughTemp, flourInFridge, wasteAllowance, feedToMixH, measuredFlourTemp, prefTempForBalance, totalFlourTarget]);
  const mixerCapacityG = mixerDoughCapacity(mixerType ?? 'hand', customMixerCapacityG);
  const plannedDoughG = (() => {
    // Flour-target recipes need the same formula mass as the generated recipe.
    if(totalFlourTarget!==undefined && styleKey && ovenType && yeastType && mixerType && eatTime && startTime<eatTime){
      try { return recipeForSchedule(buildSchedule(startTime,eatTime,blocks,kitchenTemp,planPreheatMin,mixerType,styleKey,numItems,1,yeastType==='sourdough',levainBulkFactor,exitLeadOnly,planLadder)).totalDough; } catch { /* Quantity estimate until setup is complete. */ }
    }
    return Math.round(numItems * itemWeight * (totalFlourTarget === undefined && wasteAllowance > 0 ? 1 + wasteAllowance / 100 : 1));
  })();
  const suggestedMixingBatches = suggestedMixingBatchCount(plannedDoughG, mixerType ?? 'hand', customMixerCapacityG);
  const selectedMixingBatches = mixingBatches ?? suggestedMixingBatches;

  const poolishInputs = {
    prefermentFlourPct: prefermentFlourPct ?? prefPctDefault,
    doughMassG: numItems * itemWeight,
    hydrationPct: manualHydration ?? (styleKey ? ALL_STYLES[styleKey].hydration : undefined),
    flourTempC: measuredFlourTemp ?? (flourInFridge ? fridgeTemp : kitchenTemp),
    targetDoughTemp,
  };
  // Round 8 (owner D2): a baker-entered dough yeast keeps the knead near the calculated plan's and the fridge absorbs
  // the difference: its fit (PlanShape) is solved once here and every schedule of the plan is built with it, the
  // picker's included (exitLeadMin prop).
  // Round 15 (owner O2): the calculated plan is the one for the CURRENT inputs, derived each time (`autoPlan`: the
  // picker's automatic plan with no entered amount), never remembered: same inputs, same plan, whatever the route.
  /** The planner's storages for a poolish or biga, each with the window it may take: an entered amount's readiness
   * band (the planner's prefWindow), else the planner's own window (commercialCandidateInput), aimed at the storage's
   * target hours (stable: the plan on screen never seeds the next one). */
  const prefPlanOptions = (type: FlourPreferment, enteredPct: number | undefined): PrefermentPlanOption[] => {
    // The storages the planner may give it, a cool-spot biga included (round 8 biga, as prefYeastFit reads them).
    const storages = prefermentYeastStorages(type, type === 'poolish' ? poolishStorage : bigaStorage === 'cool' ? 'room' : bigaStorage, type === 'biga' || prefGoesInFridgeState, bigaCoolOffered(bigaStorage, kitchenTemp));
    return storages.flatMap(inFridge => {
      const ctx = prefYeastCtx(type, inFridge);
      const entered = enteredPct !== undefined ? prefermentYeastTiming(type, enteredPct, inFridge, ctx) : null;
      if (enteredPct !== undefined && !entered) return [];
      const window = entered ? { min: entered.min, max: entered.max } : commercialPrefermentWindow(type, inFridge, kitchenTemp, styleKey ?? 'neapolitan', fridgeTemp);
      if (!window) return [];
      return [{ inFridge, prefWindow: window, prefHours: entered?.hours ?? getPrefOptH(type, kitchenTemp, inFridge, styleKey ?? 'neapolitan', fridgeTemp), warmupH: ctx.warmupH ?? 0, cooldownH: ctx.cooldownH ?? 0 }];
    });
  };
  const entryPref = (prefermentType === 'poolish' || prefermentType === 'biga') ? prefermentType as FlourPreferment : null;
  const entryStyle = styleKey ? STYLE_FERM_DEFAULTS[styleKey] : undefined;
  const entryDefaultWindow = entryStyle ? (bake: Date) => commercialReadinessWindow({ ...entryStyle, flourStrength, kitchenTemp, preheatMin: planPreheatMin, totalWindowH: (+bake - Date.now()) / 3600000 }) : undefined;
  const entryPrefOptions = (prefPct: number | undefined, planBlocks: AvailabilityBlock[]) => entryPref ? { options: prefPlanOptions(entryPref, prefPct),
    valid: (times: {start: Date; bake: Date; prefHours: number}, inFridge: boolean) => commercialPrefermentPlanValid({ type: entryPref, inFridge, mixTime: times.start, bakeTime: times.bake, offsetHours: times.prefHours, blocks: planBlocks, now: new Date() }) } : undefined;
  const yeastEntryRaw = useMemo(() => eatTime && styleKey && mixerType ? {
    bake: eatTime, now: 0, blocks, kitchenTemp, preheatMin: planPreheatMin, exitLeadMin: exitLeadOnly, planLadder, mixerType: mixerType as MixerType, styleKey,
    numItems, itemWeight, mixingBatches: selectedMixingBatches, fridgeTemp, hydration: poolishInputs.hydrationPct ?? 65, doughTempC: targetDoughTemp,
    conversion: 1,
    // The storage's target hours (stable while the plan moves, so the shape the page builds is the one the plan was found with).
    prefStartH: prefermentType === 'poolish' || prefermentType === 'biga' ? getPrefOptH(prefermentType, kitchenTemp, prefGoesInFridgeState, styleKey, fridgeTemp) : undefined,
  } : null,
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [eatTime ? +eatTime : null, styleKey, mixerType, blocks, kitchenTemp, planPreheatMin, exitLeadOnly, planLadder, numItems, itemWeight, selectedMixingBatches, fridgeTemp, poolishInputs.hydrationPct, targetDoughTemp, prefermentType, prefGoesInFridgeState]);
  const entryInForce = yeastPctOverride !== undefined || !!prefYeastOverride;
  // Round 113: the mix the plan runs from: the recorded one, or the plan's own when a time given later could not move the
  // steps already done (`planAt`). Every planner reads the records through these.
  const planExecution = useMemo(() => execution?.planAt !== undefined ? { ...execution, actualAt: execution.planAt } : execution, [execution]);
  const recordedMixAt = mixExecution ? mixExecution.planAt ?? mixExecution.actualAt : planExecution?.method === 'none' ? planExecution.actualAt : undefined;
  // The calculated plan for the current inputs (O2), in Custom with a commercial yeast (where amounts are entered): the
  // anchor of an entered amount's plan and what suggestions move towards. Round 15: the picker's own automatic plan
  // (`automaticCommercialPlan`, the one function the picker applies), never a reconstruction and never remembered;
  // when it finds no plan, the knead it falls back to. Busy times without an earlier plan's covers.
  const automaticAnchor = (busy: AvailabilityBlock[], bake: Date | null, strength = flourStrength) => {
    if (!customRules || !yeastEntryRaw || !yeastType || yeastType === 'sourdough' || !bake || !styleKey || !mixerType) return null;
    const now = Date.now(), planBlocks = uncovered(busy), eatTime = bake;
    try {
      const plan = automaticCommercialPlan({ now, styleKey, kitchenTemp, fridgeTemp, flourStrength: strength, tang, preheatMin: planPreheatMin, preheatExtraMin: shownPreheatExtraMin, exitLeadMin: exitLeadOnly, planLadder,
        mixerType: mixerType as MixerType, numItems, mixingBatches: selectedMixingBatches, prefermentType: prefermentType ?? 'none',
        poolishStorage: prefermentType === 'poolish' ? poolishStorage : 'auto', bigaStorage, prefOffsetH: 0, prefInFridge: prefGoesInFridgeState, poolishPeakAtMix,
        execution: planExecution, completedMixAt: mixExecution ? recordedMixAt : undefined, formulaValid: (candidate, times) => !execution || madeFormulaMatches(execution, candidate, times), ...poolishInputs },
        planBlocks, eatTime, timingOverrides);
      if (!plan.times) return null;
      const times = { start: plan.times.start, bake: eatTime, prefHours: plan.times.prefHours };
      return { times, anchorH: (+eatTime - +times.start) / 3600000 };
    } catch { return null; }
  };
  const autoPlan = useMemo(() => automaticAnchor(blocks, eatTime),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [tab, yeastEntryRaw, yeastType, flourStrength, poolishStorage, bigaStorage, tang, shownPreheatExtraMin, prefGoesInFridgeState, poolishPeakAtMix, execution, mixExecution, poolishInputs.prefermentFlourPct, poolishInputs.doughMassG, poolishInputs.flourTempC, timingOverrides]);
  const entryAnchor = autoPlan?.anchorH;
  // Round 120 (C3): a flour that holds less shortens a yeast plan when the recipe is updated (its tolerance): the hours in the
  // fridge that plan will have, from the planner itself, so the flour's card and "to suit your flour" say one thing. Null when
  // the flour does not shorten it or the baker's own amount, fridge time or recorded step sets the plan.
  const flourFridgeCache = useRef(new Map<string, number | null>());
  const fridgeHoursWith = (blend: FlourBlend): number | null => {
    const strength = recipeFlourStrength(styleKey ?? '', 'custom', blend);
    if (!recipeGenerated || !eatTime || !mixerType || !styleKey || (strength === flourStrength && !planReplanPending) || entryInForce || fridgeTimeH !== undefined || execution || mixExecution) return null;
    const key = JSON.stringify([strength, +eatTime, +startTime, Math.floor(Date.now() / 900000), styleKey, kitchenTemp, fridgeTemp, prefermentType, blocks.map(b => [+b.from, +b.to])]);
    const cache = flourFridgeCache.current;
    if (!cache.has(key)) { const found = automaticAnchor(blocks, eatTime, strength); cache.set(key, found ? buildPlan(found.times.start, eatTime, exitLeadOnly).totalColdHours : null); }
    return cache.get(key) ?? null;
  };
  const yeastEntryBase = useMemo(() => yeastEntryRaw ? { ...yeastEntryRaw, anchorH: entryAnchor } : null, [yeastEntryRaw, entryAnchor]);
  // Round 17 (finding 1): the shape every schedule is built with is the shape of the plan `entryPlan` builds for these
  // inputs (the picker applies that plan), so the page's schedule, the line and the editor are one plan.
  const entryPlanCache = useRef(new Map<string, EntryPlan | null>());
  const cachedEntryPlan = (idy: number | undefined, o: YeastEntryInput): EntryPlan | null => {
    const key = JSON.stringify([idy, { ...o, now: Math.floor(o.now / 900000), defaultWindow: undefined, preferment: o.preferment?.options }, flourStrength]);
    const cache = entryPlanCache.current;
    if (!cache.has(key)) {
      let plan: EntryPlan | null = null;
      try { plan = entryPlan(idy, o); } catch { plan = null; }
      if (cache.size > 40) cache.delete(cache.keys().next().value as string);
      cache.set(key, plan);
    }
    return cache.get(key) ?? null;
  };
  // Round 103: an accepted plan stays put. The shape is the one the plan was accepted with while its inputs and its
  // knead are those it was saved for (the clock is not an input); a changed input, or a time recorded off plan, derives
  // it afresh with the one builder. This deliberately saves something beside round 15's anchor: the accepted plan of
  // an entered amount, and only that. A room-temperature shape is never applied beyond ROOM_PLAN_MAX_H.
  const acceptedEntryKeyNow = useMemo(() => effectiveYeastOverride === undefined || !yeastEntryRaw ? null : acceptedEntryKey({
    yeast: effectiveYeastOverride, pref: prefYeastOverride ? [prefYeastOverride.type, prefYeastOverride.pct] : null, bake: +yeastEntryRaw.bake, blocks: yeastEntryRaw.blocks,
    kitchenTemp, fridgeTemp, styleKey, mixerType, numItems, itemWeight, batches: selectedMixingBatches, preheat: planPreheatMin, planLadder, lead: exitLeadOnly ?? null,
    prefermentType: prefermentType ?? 'none', poolishStorage, bigaStorage, prefInFridge: prefGoesInFridgeState, flourStrength, hydration: yeastEntryRaw.hydration, doughTemp: targetDoughTemp ?? null }),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [effectiveYeastOverride, prefYeastOverride, yeastEntryRaw, flourStrength, poolishStorage, bigaStorage]);
  const recordedMixForEntry = recordedMixAt;
  // The plan inputs a remaining plan was made for (never the clock, the bake or a busy time's covers).
  const remainingKeyNow = JSON.stringify([styleKey, kitchenTemp, fridgeTemp, mixerType, numItems, itemWeight, selectedMixingBatches, planPreheatMin, planLadder, prefermentType ?? 'none', yeastType === 'sourdough', effectiveYeastOverride ?? null, plainLevainFactor,
    blocks.map(b => [+b.from, +b.to, b.label])]);
  const remainingNow = eatTime ? remainingShape(remaining, remainingKeyNow, +startTime, +eatTime) : null;
  const entryShapeNow = useMemo(() => {
    if (remainingNow) return { shape: remainingNow.shape, kept: true };
    if (effectiveYeastOverride === undefined || !yeastEntryBase) return { shape: exitLeadOnly, kept: false };
    return resolveEntryShape(acceptedEntry, acceptedEntryKeyNow, +startTime, +yeastEntryBase.bake, () => {
      const o: YeastEntryInput = { ...yeastEntryBase, now: Date.now(), defaultWindow: entryDefaultWindow, preferment: entryPrefOptions(effectivePrefYeastOverride, blocks) };
      const plan = cachedEntryPlan(effectiveYeastOverride, o);
      return plan ? plan.shape : entryPlanShape(effectiveYeastOverride, o);
    }, { recordedMixAt: recordedMixForEntry, fallback: exitLeadOnly });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveYeastOverride, effectivePrefYeastOverride, yeastEntryBase, exitLeadOnly, poolishStorage, bigaStorage, acceptedEntry, acceptedEntryKeyNow, +startTime, recordedMixForEntry, !!remainingNow, JSON.stringify(remainingNow?.shape)]);
  const exitLeadMin = entryShapeNow.shape;
  // Round 113: the one builder of a plan on screen and of every plan a late step or a moved bake proposes, so what is
  // shown, checked and applied is the same plan.
  // Round 118 (1): the balls' shaping and fridge times the guide recorded off the plan (lateShaping.ts). A commercial dough
  // whose recipe is made; without such a tick every plan is the object it was.
  const shapingTicks = useMemo(() => { if (!recipeGenerated || !yeastType || (yeastType === 'sourdough' && bakeType !== 'bread')) return null;
    const id = journalId ?? currentJournalId(); return guideClock?.tickedAt ?? (id ? guideTickTimes(id) : null); }, [recipeGenerated, yeastType, journalId, guideClock?.tickedAt]);
  const doughHeq = (p: ScheduleResult) => !styleKey ? NaN : doughThermalPath(p, numItems, itemWeight, manualHydration ?? ALL_STYLES[styleKey].hydration, kitchenTemp, fridgeTemp, targetDoughTemp ?? TARGET_FDT[styleKey] ?? 24).heq;
  const withShaping = (plan: ScheduleResult) => { const facts = shapingFacts(plan, shapingTicks);
    if (!facts || !styleKey) return { plan, note: null };
    const out = bakeType === 'pizza' ? ballTimeOut(styleKey, kitchenTemp) : null, warmH = plan.rtWarmupStart && plan.rtWarmupEnd ? (+plan.rtWarmupEnd - +plan.rtWarmupStart) / 3600000 : 0.75;
    return withRecordedShaping(plan, facts, { minOutH: out?.minH ?? warmH + 1, maxOutH: out?.maxH ?? 0, busy: at => blocks.some(b => busyHit({ id: 'cold-out-2', at: new Date(at) }, +b.from, +b.to)),
      heq: doughHeq, keepOut: yeastType === 'sourdough' }); };
  const buildPlan = (mix: Date, bake: Date, shape: PlanShape | undefined, chosenPreheatMin = preheatExtraMin, bulkFactor = levainBulkFactor): ScheduleResult =>
    withShaping(withHotProofPreheat(withLongerPreheat(buildSchedule(mix, bake, blocks, kitchenTemp, planPreheatMin, mixerType ?? 'hand', styleKey ?? '', numItems, selectedMixingBatches, (yeastType==='sourdough'||prefermentType==='levain'), bulkFactor, shape, planLadder),
      bake, preheatMinFor(bake, chosenPreheatMin) - planPreheatMin, blocks), styleKey ?? '', kitchenTemp, blocks)).plan;
  /** The plan as made: what the recipe is dosed for. `schedule` below adds what the baker recorded off it. */
  const plannedSchedule = useMemo(() => {
    if (!eatTime || startTime >= eatTime) return null;
    if (!mixerType) return null;
    // No style, no schedule. This used to fall back to Neapolitan, which built
    // a 26-hour curve underneath a recommender that had fallen back to no cold
    // retard at all — two different doughs on one screen, neither of them the
    // baker's. The recipe already refused without a style; now everything does.
    if (!styleKey) return null;
    const plan = buildSchedule(startTime, eatTime, blocks, kitchenTemp, planPreheatMin, mixerType, styleKey, numItems, selectedMixingBatches, (yeastType==='sourdough'||prefermentType==='levain'), levainBulkFactor, exitLeadMin, planLadder);
    const cooldown = requiredPrefCooldownH({...poolishInputs, prefermentType:prefermentType ?? 'none',
      prefInFridge:prefGoesInFridgeState, styleKey, kitchenTemp, fridgeTemp, mixerType});
    const action = prefermentConditioningAction({prefWarmupHours:0, prefCooldownHours:cooldown},startTime);
    if (action && cooldown <= prefOffsetH && +action.at >= Date.now() && !findAvailabilityConflicts([action],blocks).length) {
      plan.prefermentCooldownHours = cooldown;
      plan.availabilityActions = [...(plan.availabilityActions ?? []), action].sort((a,b)=>+a.at-+b.at);
    }
    // Round 112 (B2): in a hot kitchen a shaped bread's oven goes on an hour before the bake (the Preheat step alone).
    return withHotProofPreheat(withLongerPreheat(plan, eatTime, shownPreheatExtraMin, blocks), styleKey, kitchenTemp, blocks);
  }, [startTime, eatTime, blocks, kitchenTemp, planPreheatMin, shownPreheatExtraMin, exitLeadMin, planLadder, mixerType, styleKey, numItems, selectedMixingBatches, yeastType, prefermentType, prefermentFlourPct, itemWeight, manualHydration, measuredFlourTemp, flourInFridge, targetDoughTemp, fridgeTemp, prefGoesInFridgeState, prefOffsetH, levainBulkFactor]);

  const shapingPlan = useMemo(() => plannedSchedule ? withShaping(plannedSchedule) : null,
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [plannedSchedule, shapingTicks]);
  // Round 125: a dry rolled dough gets no stretch and folds (`dryRolledDough`): it would tear, and it is rolled out anyway.
  const dryRolled = dryRolledDough(styleKey, manualHydration ?? 100);
  const schedule = React.useMemo(() => { const plan = shapingPlan?.plan ?? null; return plan && dryRolled ? { ...plan, availabilityActions: (plan.availabilityActions ?? []).filter(a => !a.id.startsWith('fold-')) } : plan; }, [shapingPlan, dryRolled]), shapingNote = shapingPlan?.note ?? null;

  // Round 79 (owner): the pizza cards' lead-time badge is shown only for a topping whose prep starts before the preheat
  // visit; the plan's own preheat lead (bake time minus preheat start), else the oven's shown preheat.
  const pizzaPreheatLeadMin=schedule&&eatTime&&schedule.preheatStart&&Number.isFinite(+schedule.preheatStart)?Math.round((+eatTime-+schedule.preheatStart)/60000):preheatMin;

  // Confirmation belongs to this exact committed action, never to a work preset.
  useEffect(() => {
    if (isRestoringRef.current) return;
    setBlocks(current => retainCurrentFridgeRemoval(current, schedule?.availabilityActions ?? []));
  }, [schedule, scheduleRestoreRevision]);

  // Preferment start time for Timeline step 0 (poolish/biga only)
  const prefStartTime = useMemo(() => {
    if (!prefermentType || prefermentType === 'none' || prefermentType === 'levain') return null;
    if (prefOffsetH <= 0) return null;
    return new Date(startTime.getTime() - prefOffsetH * 3600000);
  }, [startTime, prefOffsetH, prefermentType]);

  // prefGoesInFridge is the algo's decision reported via onPrefGoesInFridgeChange.
  // This planner uses refrigerated biga; poolish supports either storage method.
  // Poolish: algo decides fridge or RT based on dual search result.
  // This single value flows to Timeline, RecipeOutput, and buildComputedRecipe.
  const prefGoesInFridge = !prefermentType || prefermentType === 'none' || prefermentType === 'levain'
    ? false
    : prefermentType === 'biga'
      // The fridge unless the baker chose the cool spot or the plan put it there (D1).
      ? bigaStorage === 'cool' ? false : bigaStorage === 'fridge' ? true : prefGoesInFridgeState
      : prefGoesInFridgeState;

  // Explicitly accepted proposals must survive the scheduler's bake-key remount.
  // Any changed recipe input, timestamp or availability invalidates this marker.
  const repairKey = (st: Date, et: Date | null, bl: AvailabilityBlock[], offset = prefOffsetH, storage = prefGoesInFridge, resetKey = starterPlanResetKey) =>
    // Round 71: the commercial yeast's type changes amounts only (the engine doses instant-equivalent), so a type picked on
    // the Recipe keeps an accepted plan; only sourdough against commercial yeast is part of the key.
    JSON.stringify([[kitchenTemp, fridgeTemp, planPreheatMin, exitLeadMin, planLadder, mixerType, styleKey,
      yeastType==='sourdough', prefermentType, offset, storage, tang, resetKey],
      +st, et ? +et : null, bl.map(b => [+b.from, +b.to, b.label, b.fridgeRemoval,b.coveredActions,b.bakeFromFridge,b.shortWarmup])]);
  const confirmedSchedulePlan = acceptedScheduleRepair === repairKey(startTime, eatTime, blocks);
  const handleScheduleChange = (st: Date, et: Date, bl: AvailabilityBlock[], options?: {preservePlan: boolean; timingOverrides?: TimingOverrides; prefOffsetHours?: number; prefInFridge?: boolean; starterRecoveryResolved?:boolean; starterPlan?: {events:StarterEvent[];fridgeOutTime:Date|null;usingPeak2:boolean;feed2Time:Date|null;starterFridgeInTime:Date|null}}) => {
    if(mixExecution&&+st!==recordedMixAt)return;
    if(planExecution){const execution=planExecution;
      if(options?.prefInFridge!==undefined&&options.prefInFridge!==execution.inFridge)return;
      const offset=options?.prefOffsetHours??prefOffsetH;
      if(execution.method==='none'?+st!==execution.actualAt:Math.abs(+st-offset*3600000-execution.actualAt)>1)return;
      if((+st!==+startTime||+et!==+(eatTime??0)||offset!==prefOffsetH)&&!madeFormulaMatches(execution,buildSchedule(st,et,bl,kitchenTemp,planPreheatMin,mixerType??'hand',styleKey??'',numItems,selectedMixingBatches,yeastType==='sourdough',levainBulkFactor,exitLeadMin,planLadder),{prefHours:offset}))return;
    }
    if (eatTime && +et!==+eatTime && bl.some(block=>block.coveredActions?.length)) {
      bl=bl.map(({coveredActions,...block})=>block);
    }
    // Round 150 (Camille, twice: the evening out removed again, and 11:00am still had no plan): busy times put back as they were
    // for the plan the recipe was made with give that plan back, as it was.
    if (recipeGenerated && protocolStale && eatTime && !mixExecution && !planExecution && !starterRecoveryPending && !isRestoringRef.current && destination === 'organisation') {
      const sig = (list: unknown) => JSON.stringify((Array.isArray(list) ? list : []).map(b => [+new Date(b.from), +new Date(b.to), b.label ?? '']).sort());
      const kept = sig(bl) !== sig(blocks) ? acceptedSession() : null;
      if (kept && sig(kept.blocks) === sig(bl) && +new Date(kept.eatTime as unknown as number) === +et && kept.styleKey === styleKey && kept.numItems === numItems && kept.itemWeight === itemWeight && kept.kitchenTemp === kitchenTemp) {
        setDecisionSheet(null); applySession({ ...kept, activeTab }); saveSession({ ...kept, activeTab });
        setStarterPlanResetKey(k => k + 1); setReplanReturn(null); setPlanReplanPending(false);
        return;
      }
    }
    const changedPlan = recipeGenerated && destination==='organisation' && !isRestoringRef.current && (+st !== +startTime || +et !== (eatTime ? +eatTime : null) || JSON.stringify(bl) !== JSON.stringify(blocks) || (options?.prefInFridge !== undefined && options.prefInFridge !== prefGoesInFridge) || (options?.prefOffsetHours !== undefined && options.prefOffsetHours !== prefOffsetH));
    if (changedPlan) setProtocolStale(true);
    setAcceptedScheduleRepair(options?.preservePlan ? repairKey(st, et, bl, options.prefOffsetHours, options.prefInFridge) : null);
    if (sessionRestored && +et !== (eatTime ? +eatTime : null)) setSessionRestored(false);
    setStartTime(st); setEatTime(et); setBlocks(bl);
    if (options?.prefOffsetHours !== undefined) setPrefOffsetH(options.prefOffsetHours);
    if (options?.prefInFridge !== undefined) setPrefGoesInFridgeState(options.prefInFridge);
    if (options?.timingOverrides !== undefined) setTimingOverrides(normalizeTimingOverrides(options.timingOverrides));
    if(options?.starterRecoveryResolved&&options.starterPlan)setStarterRecoveryPending(false);
    if(options?.starterPlan){setStarterEvents(options.starterPlan.events);setFridgeOutTime(options.starterPlan.fridgeOutTime);setUsingPeak2(options.starterPlan.usingPeak2);setFeed2Time(options.starterPlan.feed2Time);setStarterFridgeInTime(options.starterPlan.starterFridgeInTime);}
    // Applying is durable immediately; the general autosave is deliberately debounced.
    if(options?.preservePlan || options?.timingOverrides !== undefined)saveSession(buildSessionPayload({...(options?.starterRecoveryResolved&&options.starterPlan?{starterRecoveryPending:false}:{}),protocolStale:protocolStale||changedPlan,...(options?.prefInFridge!==undefined?{prefGoesInFridge:options.prefInFridge}:{}),...(options?.timingOverrides !== undefined ? {timingOverrides:normalizeTimingOverrides(options.timingOverrides)} : {}),...(options.starterPlan?{starterEvents:serializeStarterEvents(options.starterPlan.events),fridgeOutTime:options.starterPlan.fridgeOutTime?.getTime()??null,usingPeak2:options.starterPlan.usingPeak2,feed2Time:options.starterPlan.feed2Time?.getTime()??null,starterFridgeInTime:options.starterPlan.starterFridgeInTime?.getTime()??null}:{}),...(options.prefOffsetHours!==undefined?{prefOffsetH:options.prefOffsetHours}:{}),startTime:+st,eatTime:+et,blocks:bl.map(b=>({label:b.label,from:+b.from,to:+b.to,...(b.coveredActions?.length?{coveredActions:b.coveredActions}:{}),...(b.fridgeRemoval?{fridgeRemoval:b.fridgeRemoval}:{})}))}));
  };


  const prefRemoveFromFridgeTime = useMemo(() => {
    if (!prefGoesInFridge || !eatTime) return null;
    // Same single source of truth the scheduler uses. Returns 0 for biga and for
    // any fridge poolish whose target dough temperature is reachable on water
    // alone — in that case removal lands exactly at mix time and the Timeline
    // drops the step entirely (the preferment goes into the mix cold).
    const rtWarmupH = requiredPrefWarmupH({
      prefermentType: prefermentType ?? 'none',
      prefInFridge: prefGoesInFridge,
      prefermentFlourPct: prefermentFlourPct ?? prefPctDefault, doughMassG:numItems*itemWeight,
      hydrationPct:manualHydration ?? (styleKey ? ALL_STYLES[styleKey].hydration : undefined),
      flourTempC:measuredFlourTemp ?? (flourInFridge ? fridgeTemp : kitchenTemp),
      styleKey: styleKey ?? '',
      kitchenTemp, fridgeTemp,
      mixerType: (mixerType ?? 'hand') as MixerType,
      targetDoughTemp,
    });
    return new Date(startTime.getTime() - rtWarmupH * 3600000);
  }, [prefGoesInFridge, prefermentType, styleKey, kitchenTemp, fridgeTemp, mixerType, targetDoughTemp, eatTime, startTime, prefermentFlourPct, numItems, itemWeight, manualHydration, measuredFlourTemp, flourInFridge]);



  const effPref: PrefermentType = (prefermentType ?? 'none') as PrefermentType;

  // Both views edit one persisted recipe. The custom-capable engine respects
  // explicit choices; absent overrides retain the recommended baseline.
  const recipe = useMemo(() => {
    if(mixExecution)return mixExecution.recipe;
    if(execution?.method==='none')return execution.recipe;
    if(remainingNow&&remaining?.weighed)return remaining.weighed as NonNullable<typeof execution>['recipe'];
    if (!styleKey || !plannedSchedule || !ovenType || !yeastType) return null;
    try {
      const calculated=calculateRecipe(
        styleKey, ovenType as OvenType, numItems, itemWeight,
        kitchenTemp, humidity, plannedSchedule, fridgeTemp, yeastType, 'custom',
        mixerType as MixerType,
        manualHydration, manualOil, manualSugar, flourChosen ? flourBlend : undefined, prefermentType, priorityOverride,
        prefermentFlourPct ?? (
          prefermentType === 'levain'
            // Levain/sourdough has its own sane range (15-30%, data.ts) —
            // the poolish/biga timing-based schedule below doesn't apply to
            // it and was pushing short-window plans up to 45% starter.
            ? undefined
            : prefPctDefault
        ),
        manualSalt,
        targetDoughTemp,
        flourInFridge,
        wasteAllowance,
        prefGoesInFridge,
        feedToMixH,
        prefermentType !== 'none' && prefermentType !== 'levain' && prefOffsetH > 0 ? prefOffsetH : undefined,
        measuredFlourTemp, prefTempForBalance, totalFlourTarget,
        effectiveYeastOverride,
        effectiveStarterOverride,
        effectivePrefYeastOverride,
      );
      if(execution){
        const used=execution.recipe.preferment,next=calculated.preferment;
        // Preserve what was weighed; only the unmade final dough can update.
        if(!used||!next||used.prefFlour!==next.prefFlour||used.prefWater!==next.prefWater)return execution.recipe;
        // Round 113: a poolish made late keeps the yeast it was made with; the final dough's follows the plan (it kept the
        // whole earlier recipe, so the final dough was dosed for a mix that had moved).
        if(Math.abs(used.prefYeastGrams-next.prefYeastGrams)>=0.0005)return {...calculated,preferment:withMadeYeast(next,used,calculated.yeast)};
      }
      return calculated;
    } catch {
      return null;
    }
  }, [mixExecution, execution, remaining, remainingNow, styleKey, ovenType, numItems, itemWeight, totalFlourTarget, kitchenTemp, waterSource, measuredWaterTemp, waterMethod, spiralIceConfirmed, mixingBatches, customMixerCapacityG, humidity, plannedSchedule, fridgeTemp, yeastType, mixerType, priorityOverride, manualHydration, manualOil, manualSugar, flourChosen, flourBlend, prefermentType, prefermentFlourPct, prefOffsetH, manualSalt, targetDoughTemp, flourInFridge, measuredFlourTemp, prefTempForBalance, wasteAllowance, addSeeds, prefGoesInFridge, feedToMixH, yeastPctOverride, effectiveYeastOverride, effectivePrefYeastOverride, effectiveStarterOverride]);

  // ── Baker-entered yeast, checked on the plan's own paths (round 8: bugs 3, 6, 7; M2) ──────────────
  // The calculated dough yeast (IDY %) of the plan before the baker typed: what a suggestion moves towards.
  // Round 15 (O2): derived from the current inputs, never remembered: the recipe on screen while it is the calculated
  // one (no amount entered, no replan waiting), else the recipe of the calculated plan (`autoPlan`) for these inputs.
  const calcYeast = useMemo((): {idyPct?: number; pref?: {type: string; pct: number}} | null => {
    const read = (r: ReturnType<typeof recipeForSchedule> | null | undefined) => r ? {
      idyPct: r.yeast && Number.isFinite(r.yeast.pct) ? r.yeast.pct : undefined,
      pref: r.preferment && r.preferment.prefFlour > 0 && (prefermentType === 'poolish' || prefermentType === 'biga') ? { type: prefermentType, pct: r.preferment.prefYeastGramsIDY / r.preferment.prefFlour * 100 } : undefined } : null;
    if (!entryInForce && !planReplanPending) return read(recipe);
    if (!autoPlan || !eatTime || !styleKey || !mixerType) return null;
    try {
      return read(recipeForSchedule(buildSchedule(autoPlan.times.start, eatTime, uncovered(blocks), kitchenTemp, planPreheatMin, mixerType, styleKey, numItems, selectedMixingBatches, false, 1, exitLeadOnly, planLadder), { prefHours: autoPlan.times.prefHours }));
    } catch { return null; }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entryInForce, planReplanPending, recipe, autoPlan, eatTime ? +eatTime : null, blocks, exitLeadOnly, planLadder]);
  /** Everything the entry checks need, in the planner's terms. `prefPct` replaces the preferment's entered amount. */
  const yeastEntryInput = (conversion: number, prefPct: number | undefined = effectivePrefYeastOverride, at?: {blocks: AvailabilityBlock[]; bake: Date}): YeastEntryInput | null => {
    if (!yeastEntryBase || !styleKey) return null;
    const planBlocks = at?.blocks ?? blocks;
    // O2: the night rule reads the hands-on steps between 22:00 and 07:00 not declared free beyond the calculated plan's
    // (derived for these inputs).
    // Other busy times or another bake (the picker's replan): the calculated plan for those inputs, derived afresh.
    const busyKey = (list: AvailabilityBlock[]) => JSON.stringify(uncovered(list).map(b => [+b.from, +b.to, b.label ?? '']));
    const fresh = at && (+at.bake !== +(eatTime ?? 0) || busyKey(at.blocks) !== busyKey(blocks)) ? automaticAnchor(at.blocks, at.bake) : autoPlan;
    return { ...yeastEntryBase, ...(at ?? {}), anchorH: fresh?.anchorH, now: Date.now(), conversion, calculatedIdyPct: calcYeast?.idyPct,
      defaultWindow: entryDefaultWindow, preferment: entryPrefOptions(prefPct, planBlocks) };
  };
  /** Round 11: the entered dough yeast's timing for the picker, the one `entryPlan` searches in (time left first). */
  const entryTimingFor = (planBlocks: AvailabilityBlock[], bake: Date): EnteredYeastTiming | null => {
    if (effectiveYeastOverride === undefined || !yeastType || yeastType === 'sourdough') return null;
    const o = yeastEntryInput(YEAST_TYPES[yeastType]?.conversion ?? 1, effectivePrefYeastOverride, {blocks: planBlocks, bake});
    if (!o) return null;
    // The timing of the plan the picker applies (entryPlan), else the amount's own.
    try { return cachedEntryPlan(effectiveYeastOverride, o)?.timing ?? entryTiming(effectiveYeastOverride, o, Math.max(0, (+bake - o.now) / 3600000)) ?? entryTiming(effectiveYeastOverride, o); } catch { return null; }
  };
  /** Round 11: the plan an entered amount gets, for the picker (one builder with the night line: yeastEntry `entryPlan`). */
  const planEntryFor = (planBlocks: AvailabilityBlock[], bake: Date): EntryPlan | null => {
    if (!entryInForce || !yeastType || yeastType === 'sourdough') return null;
    const o = yeastEntryInput(YEAST_TYPES[yeastType]?.conversion ?? 1, effectivePrefYeastOverride, {blocks: planBlocks, bake});
    return o ? cachedEntryPlan(effectiveYeastOverride, o) : null;
  };

  // The planner may raise the levain % only without a baker-entered one, and only when
  // every planned feed can build the larger amount (raisedLevainFits).
  const levainFlourG = recipe?.flour;
  const canRaiseStarterPct = React.useMemo(() => yeastType === 'sourdough' && starterPctOverride === undefined && levainFlourG
    ? (pct: number, feedRatios: number[]) => raisedLevainFits(levainFlourG, kitchenTemp, feedToMixH, pct, feedRatios)
    : undefined, [yeastType, starterPctOverride, levainFlourG, kitchenTemp, feedToMixH]);
  // A restored, up-to-date recipe is the baseline the next update compares amounts with.
  useEffect(() => {
    if (!recipeGenerated || protocolStale || acceptedAmountsRef.current || !recipe) return;
    acceptedAmountsRef.current = {yeast: recipeYeastTotal(recipe), flour: recipe.flour, yeastType, numItems};
  }, [recipeGenerated, protocolStale, recipe]);


  const displayRecipe = recipe;
  const advancedRecipe = recipe;
  const advancedDisplayRecipe = advancedRecipe;
  // One jar, two bakes (20 Nov 2026 round 7, B5, Priya): when another live sourdough bake feeds the jar for its levain
  // close enough that one feed is ready for both mixes, both build their levain from that feed, said once with both
  // amounts; the later bake's starter steps follow the earlier one's (sharedStarterFeedFor). Nothing with one bake
  // (owner's rule B: no other bake, no other use; the events below are then the plan's own array).
  // Round 8 (S6): computed before the recipe's starter card, the shopping list and the feed question, which all
  // read it; the bake that follows shows the jar's own steps (its fridge dates, its feeds) up to the shared feed, and
  // a feed recorded in either bake is done in both. `fr` is declared further down: the locale is read here.
  // This bake's levain build as the jar reads it (sharedStarterFeedFor), or null.
  function ownStarterUse():StarterUse|null{
    if(!recipeGenerated||yeastType!=='sourdough'||!eatTime)return null;
    const need=currentLevainNeed();
    const isFr=locale==='fr';
    const feeds=starterEvents.filter(e=>e.kind==='pre_mix'&&e.bellPeakTime&&+e.time<+startTime).sort((a,b)=>+a.time-+b.time);
    const feed=feeds.find(e=>+e.time>Date.now())??feeds.at(-1);
    if(!need||!feed)return null;
    const name=jarBakeName(styleKey,numItems,isFr,bakeType,bakeName)||jarStyleName(styleKey);
    const ownId=journalId??currentJournalId()??'current';
    const createdAt=(()=>{try{return getJournalEntry(ownId)?.createdAt;}catch{return undefined;}})();
    const feedList=starterEvents.filter(e=>['refresh','intermediate_refresh','pre_mix'].includes(e.kind)&&+e.time<+startTime).map(e=>({at:+e.time,ratio:e.feedingRatio??nextFeedRatio}));
    return {id:ownId,name,feedAt:+feed.time,peakAt:+feed.bellPeakTime!,mixAt:+startTime,ratio:feed.feedingRatio??nextFeedRatio,need,createdAt,bakeAt:+eatTime,feeds:feedList,count:bakeType?bakeCount(bakeType,styleKey,numItems,isFr):undefined};
  }
  const sharedStarterPair = (()=>{
    if(!recipeGenerated||yeastType!=='sourdough'||!eatTime)return null;
    const others=otherStarterUses();if(!others.length)return null;
    const own=ownStarterUse();
    if(!own)return null;
    const shared=sharedStarterFeedFor(own,others,Date.now());
    return shared?{shared,other:others.find(o=>o.id===shared.otherId)}:null;
  })();
  const sharedStarter = sharedStarterPair?.shared ?? null;
  // Round 66 (T2): no shared feed. When this plan's own levain feeds come after another live sourdough bake's mix and its
  // feeds before it match that bake's (jarHandoverFor), the jar follows that bake until its mix and this plan after it:
  // one set of jar steps, no text. Else, when the other bake uses the jar while this plan feeds it, the bake planned
  // second says so in one quiet line on its starter card (jarClashWith). Nothing with one bake (rule B).
  const jarOthers = !sharedStarter&&recipeGenerated&&yeastType==='sourdough'&&eatTime&&startTime ? otherStarterUses() : [];
  const jarOwn = (()=>{
    if(!jarOthers.length)return null;
    const ownId=journalId??currentJournalId()??'current';
    const createdAt=(()=>{try{return getJournalEntry(ownId)?.createdAt;}catch{return undefined;}})();
    const feeds=starterEvents.filter(e=>['refresh','intermediate_refresh','pre_mix'].includes(e.kind)&&!e.historicalStorage).map(e=>({at:+e.time,ratio:e.feedingRatio??nextFeedRatio}));
    return {feeds,mixAt:+startTime,createdAt};
  })();
  const jarHandover = jarOwn ? jarHandoverFor(jarOwn,jarOthers,Date.now()) : null;
  const jarHandoverOther = jarHandover ? jarOthers.find(o=>o.id===jarHandover.otherId) : undefined;
  const jarStepsNote = jarHandover&&jarHandoverOther ? {before:jarHandover.until,need:jarHandoverOther.need} : null;
  const jarClashLine = (()=>{
    if(!jarOwn||jarHandover)return null;
    const clash=jarClashWith({feeds:jarOwn.feeds.map(f=>f.at),mixAt:jarOwn.mixAt,createdAt:jarOwn.createdAt},jarOthers,Date.now());
    if(!clash)return null;
    const isFr=locale==='fr',name=clash.name.charAt(0).toUpperCase()+clash.name.slice(1);
    const until=formatBakeDateTime(new Date(clash.until),locale),at=formatBakeDateTime(new Date(clash.feedAt),locale);
    return isFr?`${name} utilise ce bocal jusqu’à ${until} ; ce planning le rafraîchit ${at}.`:`${name} uses this jar until ${until}; this plan feeds it ${at}.`;
  })();
  // Round 107: this bake's take-out while another live sourdough bake's plan has the jar out says so (jarOutSpans).
  const jarOut = jarOthers.length && !jarHandover ? jarOutSpans(jarOthers, Date.now()) : null;
  // A starter in the fridge always shows its take-out step before its first feed (round 11, withStarterTakeOut).
  // Round 149: a levain fed a second time and planned afresh is the plan's last feed: its amounts and ready hours stay (Erik).
  const fedTwice = starterFeedRecords.find(record => record.peakAt !== undefined && lastFedTime && record.actualAt === +lastFedTime);
  const shownStarterEvents = withStarterTakeOut(fedTwice?.seed && fedTwice.flour ? starterEvents.map(e => e.kind === 'last_fed' && +e.time === fedTwice.actualAt ? { ...e, made: { seed: fedTwice.seed!, flour: fedTwice.flour! } } : e) : starterEvents, yeastType==='sourdough'&&starterLocation==='fridge', getStarterFridgeWarmupH(kitchenTemp), Date.now(), locale==='fr');
  const guideStarterEvents = jarHandover ? starterEventsWithHandover(shownStarterEvents, jarHandover, jarHandoverOther?.events as StarterEvent[]|undefined)
    : starterEventsWithSharedFeed(shownStarterEvents, sharedStarter, Date.now(), sharedStarterPair?.other?.events as StarterEvent[]|undefined);
  // Round 64 (owner, 15 Dec): Key times carry the starter's ready window under Start Dough, as the strip did: the
  // solver's green band around the pre-mix feed's peak, rounded inward to whole hours (readyBand/readyHours), only while
  // the mix is ahead and the plan has a pre-mix feed with a peak. "Starter ready 4–7pm" / « Levain prêt 16h–19h ».
  const starterReadyLine = (() => {
    if (yeastType !== 'sourdough' || !startTime || +startTime <= Date.now()) return null;
    const again = fedTwice && !guideStarterEvents.some(e => e.kind === 'pre_mix' && +e.time >= fedTwice.actualAt) ? [{ kind: 'pre_mix', time: new Date(fedTwice.actualAt), bellPeakTime: new Date(fedTwice.peakAt!) }] : [];
    const hours = starterStripModel([...guideStarterEvents, ...again], startTime)?.hours;
    if (!hours) return null;
    const label = readyLabel(hours, locale === 'fr');
    return locale === 'fr' ? `Levain ${label}` : `Starter ${label}`;
  })();
  // The other bake's recorded feeds of the jar's steps count here too (a tick in one bake is done in the other).
  const jarRecords = carriedJarRecords(sharedStarter, sharedStarterPair?.other) as StarterFeedRecord[];
  // Round 66: the shared line in grams, as the feed rows beside it (Dana read "10.8 oz: 6 oz …" over "27 g starter + 54 g
  // flour"); the jar's feeds before it with the leading bake's amounts on both bakes; and where this dough's levain goes.
  const sharedFeedNote = sharedStarter ? {jarNeed:sharedStarter.leaderNeed,dough:bakeType==='pizza'?(locale==='fr'?'la pâte à pizza':'the pizza dough'):(locale==='fr'?'la pâte à pain':'the bread dough'),at:sharedStarter.at,seed:sharedStarter.build.seed,flour:sharedStarter.build.flour,water:sharedStarter.build.water,ratio:sharedStarter.ratio,keep:sharedStarter.keep,otherName:sharedStarter.leads?sharedStarter.second.name:sharedStarter.first.name,
    // Round 69 (04): where the final feed goes, by oven time ("9:00am loaf 140 g", "Keep in the jar 128 g").
    dests:sharedFeedDestinations(sharedStarter,locale==='fr',(own,other)=>{if(own==null)return '';const d=new Date(own);const same=other!=null&&new Date(other).toDateString()===d.toDateString();
      return same?formatClock(d,locale):`${d.toLocaleDateString(locale==='fr'?'fr-FR':enDateTag(),{weekday:'short'})} ${formatClock(d,locale)}`;})} : null;
  // Flour is authoritative in this mode. Keep equipment and portion displays
  // aligned with the canonical formula, including enriched ingredients/yeast.
  const flourModeRecipe = tab==='custom' ? advancedRecipe : recipe;
  useEffect(() => {
    if (bakeType!=='bread'||totalFlourTarget===undefined||!flourModeRecipe||isRestoringRef.current) return;
    const weight=flourModeRecipe.totalDough/Math.max(1,numItems);
    if(Math.abs(weight-itemWeight)>0.01)setItemWeight(weight);
  }, [bakeType,totalFlourTarget,flourModeRecipe?.totalDough,numItems,tab,wastePct,itemWeight]);

  // The flour the plan's starter feeds take, as each feed card measures it (starterBuild at the feed's ratio): the
  // list buys it too (20 Nov 2026 round 6, Priya: the feeds' flour was missing from the shopping list).
  /** Round 157 (owner): each feed of this bake's own chain in grams (feedBuild): an earlier feed makes only what the next one
   *  takes and a little to keep. Two bakes on one jar keep their full feeds. */
  const feedGrams = useCallback((at: number) => {
    const sd = (tab === 'custom' ? advancedRecipe : recipe)?.sourdough;
    if (!sd || sharedStarter || jarHandover) return undefined;
    const done = starterFeedRecords.filter(r => r.seed && r.flour && r.actualAt < at).sort((a, b) => a.actualAt - b.actualAt).at(-1);
    return feedBuild(guideStarterEvents, at, startTime, sd.starterGramsMid, sd.starterGramsMax ?? sd.starterGramsMid, nextFeedRatio, done ? feedLeft({ seed: done.seed!, flour: done.flour! }) : undefined);
  }, [tab, advancedRecipe, recipe, sharedStarter, jarHandover, starterFeedRecords, guideStarterEvents, startTime, nextFeedRatio]);
  const starterFeedFlour = useMemo(() => {
    const cr = tab === 'custom' ? advancedRecipe : recipe;
    if (yeastType !== 'sourdough' || !cr?.sourdough) return 0;
    const mid = cr.sourdough.starterGramsMid, max = cr.sourdough.starterGramsMax ?? mid;
    // One jar, two bakes (round 8, S6): the feeds this bake shows. The jar's earlier steps, which the bake that leads
    // plans and buys for, are not counted again; the shared feed is this dough's share of it, at the shared ratio.
    return guideStarterEvents.filter(event => !event.isPast && !(event as {jar?:boolean}).jar && ['refresh','intermediate_refresh','pre_mix'].includes(event.kind))
      .reduce((sum, event) => sum + (feedGrams(+event.time) ?? starterBuild(mid, max, (sharedStarter&&+event.time===sharedStarter.at?sharedStarter.ratio:undefined) ?? event.feedingRatio ?? nextFeedRatio)).flour, 0);
  }, [tab, advancedRecipe, recipe, yeastType, guideStarterEvents, sharedStarter, nextFeedRatio, feedGrams]);
  /** Round 146 (Erik: 114 g asked of the jar at feeding time, never before): what the first feed takes from the baker's jar. */
  const jarSeed = useMemo(() => {
    const cr = tab === 'custom' ? advancedRecipe : recipe, first = guideStarterEvents.find(event => !event.isPast && ['refresh','intermediate_refresh','pre_mix'].includes(event.kind)) as {time: Date; kind: string; feedingRatio?: number; jar?: boolean} | undefined;
    if (yeastType !== 'sourdough' || !cr?.sourdough || !first || first.jar || sharedStarter) return 0;
    return (feedGrams(+first.time) ?? starterBuild(cr.sourdough.starterGramsMid, cr.sourdough.starterGramsMax ?? cr.sourdough.starterGramsMid, first.feedingRatio ?? nextFeedRatio)).seed;
  }, [tab, advancedRecipe, recipe, yeastType, guideStarterEvents, sharedStarter, nextFeedRatio, feedGrams]);
  const jarSeedHint = jarSeed > 0 ? (locale === 'fr' ? `plus ${displayWeight(Math.round(jarSeed), units, locale)} de levain de votre bocal` : `plus ${displayWeight(Math.round(jarSeed), units, locale)} of starter from your jar`) : null;
  const sharedFeedFlourKey = sharedStarter ? `${sharedStarter.ratio}:${sharedStarter.build.flour}` : '';
  const sharedFeedFlour = useMemo(() => sharedFeedFlourKey ? { ratio: Number(sharedFeedFlourKey.split(':')[0]), flour: Number(sharedFeedFlourKey.split(':')[1]) } : null, [sharedFeedFlourKey]);
  /** Round 150 (Sven: 279 g of rye to buy for a recipe of 236 g): the levain's flour is already in the starter just fed. */
  const starterFedAlready = yeastType === 'sourdough' && starterFeedRecords.length > 0;
  const starterFeedFlourName = locale === 'fr' ? 'Farine pour les rafraîchis du levain' : 'Flour for the starter feeds';
  // Round 49 (3): the oil the steps put in the trays or pans (focaccia, pan pizza, Roman tray), one figure per piece.
  const trayOilFor = (cr: {totalDough?: number} | null | undefined): TrayOil | undefined => {
    const n = Math.max(1, numItems || 1), tbsp = cr?.totalDough ? trayOilTbsp(styleKey ?? '', cr.totalDough / n) : null;
    return tbsp ? {tbsp: tbsp * n, vessel: styleKey === 'pan' ? 'pan' : 'tray', count: n} : undefined;
  };
  // Dough ingredients for the Pizza Party shopping list — the host shops once.
  // Round 96: the shopping country (menu or the list's own control) renames the dough's flour and yeast; the lists below
  // re-read it when it changes.
  const [shopPlace, setShopPlace] = useState('international');
  useEffect(() => { const sync = () => setShopPlace(shoppingPlace()); sync(); window.addEventListener('bh-shopping-location', sync); return () => window.removeEventListener('bh-shopping-location', sync); }, []);
  // Round 121 (p6, twice: 60 g of ice in the water line, none on the list): the ice the water line asks for.
  const doughIceG = (cr: typeof recipe): number => { if (!cr || cr.waterTemp == null || /* round 130 (Mei, Linh): a rich dough's recipe chills its eggs and milk, never with ice */ cr.enrichment) return 0;
    const grams = cr.preferment?.finalWater ?? (cr.sourdough ? cr.water - levainSplit(cr.sourdough.starterGramsMid).water : cr.water);
    return Math.round(waterSplit({ waterGrams: grams, targetTemp: cr.waterTemp, kitchenTemp, fridgeTemp, source: waterSource, measuredWaterTemp, waterMethod, idealWaterTemp: cr.thermal?.idealWaterTemp,
      directIceSupported: mixerType === 'spiral' && !cr.oil && !cr.sugar && !!styleKey && !['brioche','pain_mie','pain_viennois'].includes(styleKey) })?.ice ?? 0); };
  const doughShoppingItems = useMemo(() => {
    const cr = tab === 'custom' ? advancedRecipe : recipe;
    if (!cr) return undefined;
    // Yeast named by type, sugar and oil listed, quantities in the selected units.
    const items = buildDoughShoppingItems({ recipe: cr, yeastType: yeastType ?? 'instant', locale, units, flourName: flourShoppingName(styleKey ?? '', locale, flourChosen ? 'custom' : 'simple', flourBlend, !cr.preferment && !cr.sourdough, prefersBroiler()), feedsListed: starterFeedFlour > 0 || starterFedAlready, simple: tab === 'simple', measure, trayOil: trayOilFor(cr) });
    // Round 47 (4): with Cups on, the feeds' flour carries its cups too, weight first.
    if (starterFeedFlour > 0) { const vol = measure === 'noScale' ? volumeText('flour', Math.round(starterFeedFlour), units, locale) : null;
      // Round 69 (04): with one final feed for two bakes, each list buys its part of that feed's flour and says so.
      const share = sharedFeedFlour && cr.sourdough ? (() => { const own = starterBuild(cr.sourdough.starterGramsMid, cr.sourdough.starterGramsMax ?? cr.sourdough.starterGramsMid, sharedFeedFlour.ratio).flour;
        // Round 72 (2): the combined feed named, both bakes' flour and this list's part.
        return locale === 'fr' ? `rafraîchi final commun · ${sharedFeedFlour.flour} g de farine pour les deux fournées, ${own} g sur cette liste` : `shared final feed · ${sharedFeedFlour.flour} g flour for both bakes, ${own} g on this list`; })() : null;
      const hint = [vol ? vol.charAt(0).toLowerCase() + vol.slice(1) : null, share, jarSeedHint].filter(Boolean).join(' · ');
      items.push({ tickKey: 'dough_starter_feeds', name: starterFeedFlourName, amount: displayWeight(Math.round(starterFeedFlour), units, locale), ...(hint ? { hint } : {}) }); }
    const iceG = doughIceG(cr);
    if (iceG > 0) items.push({ tickKey: 'dough_ice', name: locale === 'fr' ? 'Glaçons' : 'Ice cubes', amount: displayWeight(iceG, units, locale) });
    // Round 121 (p4): the peel's semolina, where the bake step launches from a peel.
    if (bakeType === 'pizza' && (ovenType === 'home_oven_steel' || ovenType === 'pizza_oven') && styleKey !== 'pan' && styleKey !== 'roman')
      items.push({ tickKey: 'dough_peel_semolina', name: locale === 'fr' ? 'Semoule fine' : 'Fine semolina', amount: locale === 'fr' ? `${Math.max(2, Math.ceil((numItems || 1) / 2))} c. à soupe` : `${Math.max(2, Math.ceil((numItems || 1) / 2))} tbsp`, hint: locale === 'fr' ? 'pour la pelle ; de la farine convient aussi' : 'for the peel; flour works too' });
    // Round 121 (p1, twice): the tray's bake step lays each round pizza on baking paper; the list says so before the shop.
    if (bakeType === 'pizza' && (!ovenType || ovenType === 'home_oven_standard') && styleKey !== 'pan' && styleKey !== 'roman') { const n = Math.max(1, numItems || 1), heat = tempC(250, units, locale);
      items.push({ tickKey: 'dough_baking_paper', name: locale === 'fr' ? 'Papier cuisson' : usEnglish('Baking paper', locale), amount: locale === 'fr' ? `${n} feuille${n > 1 ? 's' : ''}` : `${n} sheet${n > 1 ? 's' : ''}`,
        hint: locale === 'fr' ? `prévu pour ${heat} ; sinon, une planche bien farinée suffit` : `rated for ${heat}; if not, a well-floured board does it` }); }
    // Round 96: the flour and yeast rows open the country sheet; the yeast reads as the country's shelf names it.
    return items.map(item => {
      const flour = item.tickKey === 'dough_0' ? flourKindFor(undefined, styleKey) : item.tickKey?.startsWith('dough_flour_') ? flourKindFor(item.tickKey.slice('dough_flour_'.length), styleKey) : null;
      if (flour) return { ...item, helpId: `dough:${flour}` };
      if (item.kind !== 'yeast') return item;
      const id = `dough:${yeastItemFor(cr.preferment?.prefYeastType ?? cr.yeast?.yeastType ?? yeastType)}`;
      return { ...item, helpId: id, name: localIngredientName(id, shopPlace, locale) ?? item.name };
    });
  }, [tab, advancedRecipe, recipe, yeastType, locale, units, styleKey, flourChosen, flourBlend, starterFeedFlour, starterFedAlready, starterFeedFlourName, measure, numItems, sharedFeedFlour, shopPlace, bakeType, ovenType, kitchenTemp, fridgeTemp, waterSource, measuredWaterTemp, waterMethod, mixerType]); // eslint-disable-line react-hooks/exhaustive-deps

  // Round 107: the bread list's flour and yeast rows open the pizza list's country page.
  const breadDoughHelp = useMemo(() => ({
    label: (helpId: string, place: string) => { const help = ingredientHelpData({ id: helpId }, place, locale); return help.available ? help.label : null; },
    page: (helpId: string, name: string, place: string, onPlace: (place: string) => void, onBack: () => void) =>
      <IngredientShoppingHelp item={{ id: helpId, name: { en: name, fr: name }, category: 'base', forPizzas: [] } as Parameters<typeof IngredientShoppingHelp>[0]['item']} location={place} locale={locale} onLocationChange={onPlace} onBack={onBack} />,
  }), [locale]);
  const sandwichDoughIngredients = useMemo(() => {
    const cr = tab === 'custom' ? advancedRecipe : recipe;
    if (!cr) return undefined;
    const fr = locale === 'fr';
    const rows = [
      ...(cr.flourParts?.length ? cr.flourParts.map((part,index)=>({id:`flour_${flourPartIds(cr.flourParts!)[index]}`,name:fr?part.nameFr:part.name,grams:part.grams})) : [{id:'flour', name:flourShoppingName(styleKey ?? '', locale, flourChosen ? 'custom' : 'simple', flourBlend, !cr.preferment && !cr.sourdough, prefersBroiler()), grams:cr.flour}]),
      {id:'water', name:fr?'Eau':'Water', grams:cr.water},
      {id:'ice', name:fr?'Glaçons':'Ice cubes', grams:doughIceG(cr)},
      {id:'salt', name:fr?'Sel':'Salt', grams:cr.salt},
      // Round 49 (3): a focaccia's tray oil on the same line, said as the estimate it is.
      (()=>{const tray=trayOilFor(cr),note=trayOilHint(cr.oil ?? 0,tray,locale,g=>displayWeight(g,units,locale));return {id:'olive_oil', name:fr?'Huile d’olive':'Olive oil', grams:(cr.oil ?? 0)+trayOilGrams(tray), ...(note?{note}:{})};})(),
      {id:'sugar', name:fr?'Sucre':'Sugar', grams:cr.sugar},
      {id:'yeast', name:(()=>{const grams=recipeYeastTotal(cr) ?? 0, hint=yeastBuyingHint(grams, yeastType ?? 'instant', locale, units);return (localIngredientName(`dough:${yeastItemFor(yeastType ?? 'instant')}`, shopPlace, locale) ?? yeastShoppingName(yeastType ?? 'instant', locale))+(hint?` · ${hint}`:'');})(), grams:recipeYeastTotal(cr) ?? 0},
      ...(['milk','eggs','butter'] as const).map(id=>({id,name:({milk:fr?'Lait':'Milk',eggs:eggShoppingLabel(cr.enrichment?.eggs ?? 0,fr),butter:fr?'Beurre':'Butter'})[id],grams:cr.enrichment?.[id] ?? 0,...(id==='butter'?{note:fr?'Mou : hors du frigo 1 h avant, ou en petits dés':'Soft: out of the fridge 1 h before, or in small cubes'}:{})})),
    ];
    if (starterFedAlready && !(starterFeedFlour > 0) && cr.sourdough && !cr.preferment && rows[0]) rows[0] = {...rows[0], grams: Math.max(0, rows[0].grams - Math.round((Number(cr.sourdough.starterGramsMid) || 0) / 2))};
    if (starterFeedFlour > 0) {
      // The levain's flour comes from the feeds, which have their own line: the dough's first flour line leaves it out,
      // as the pizza list does (round 26, H6: "507 g + 100 g for the feeds" for 531 g of flour in all).
      const levainFlour = cr.sourdough && !cr.preferment ? Math.round((Number(cr.sourdough.starterGramsMid) || 0) / 2) : 0;
      if (levainFlour > 0 && rows[0]) rows[0] = {...rows[0], grams: Math.max(0, rows[0].grams - levainFlour)};
      rows.splice(cr.flourParts?.length ?? 1, 0, {id:'starter_feed_flour', name:starterFeedFlourName, grams:Math.round(starterFeedFlour), ...(jarSeedHint?{note:jarSeedHint}:{})});
    }
    // What the steps ask for besides the dough (finish, dusting, egg wash).
    rows.push(...breadFinishShopping(styleKey ?? '', numItems, locale));
    // Round 136 (Aisha, Yuki, Claire, Sofia: the tin first named with cold dough in hand): what the bread needs besides food. The
    // paper (round 128) and tin (round 130) rows had been put in the pizza list, which a bread never shows.
    const n = Math.max(1, numItems || 1), imperial = units === 'imperial', tin = loafTin(styleKey, itemWeight, imperial), kit: {id:string;name:string;grams:number;buy:string;note?:string}[] = [];
    if (!tin && (LEAN_BREAD_STYLES as readonly string[]).includes(styleKey ?? '')) { const k = Math.max(1, breadOvenLoads(styleKey, ovenType, n));
      kit.push({ id: 'kit_paper', name: fr ? 'Papier cuisson' : usEnglish('Baking paper', locale), grams: k, buy: fr ? `${k} feuille${k > 1 ? 's' : ''}` : `${k} sheet${k > 1 ? 's' : ''}`,
        ...(!ovenType || ovenType === 'standard_bread' || ovenType === 'home_oven_standard' ? { note: fr ? 'et deux plaques\u00a0: une pour le pain, une pour la vapeur' : 'and two trays: one for the bread, one for steam' } : {}) }); }
    else if (styleKey === 'pain_viennois' || styleKey === 'bagel') kit.push({ id: 'kit_paper', name: fr ? 'Papier cuisson' : usEnglish('Baking paper', locale), grams: 1, buy: fr ? '1 feuille' : '1 sheet' });
    if (tin) kit.push({ id: 'kit_tin', name: fr ? 'Moule à cake' : units === 'imperial' ? 'Loaf pan' : 'Loaf tin', grams: n, buy: `${n}`, note: fr ? `environ ${tin}` : `about ${tin}` });
    if (styleKey === 'focaccia') kit.push({ id: 'kit_tray', name: fr ? 'Plaque à bord' : 'Rimmed tray', grams: n, buy: `${n}`, note: `${fr ? 'environ' : 'about'} ${focacciaTraySize(itemWeight, imperial)}` },
      { id: 'kit_topping', name: fr ? 'Romarin et fleur de sel (facultatif)' : 'Rosemary and flaky salt (optional)', grams: 1, buy: fr ? 'un peu' : 'a little' });
    // Without a scale, the cups or spoons beside the grams (round 37, item 5), as the pizza list.
    const volFor = (row:{id:string;grams:number}):string|undefined => {
      if (measure !== 'noScale') return undefined;
      if (row.id === 'yeast') return yeastSpoonMeasure(row.grams, yeastType ?? 'instant', locale) || undefined;
      // Round 47 (4): the feeds' flour in cups too, and the salt's spoons in imperial (this list gives salt in grams).
      const kind = row.id.startsWith('flour') || row.id === 'starter_feed_flour' ? 'flour' : row.id === 'salt' ? 'salt' : row.id === 'olive_oil' ? 'oil' : row.id === 'sugar' ? 'sugar' : row.id === 'milk' ? 'milk' : row.id === 'butter' ? 'butter' : null;
      const v = kind ? volumeText(kind, row.grams, units, locale) : null;
      return v ? (kind === 'flour' ? v.charAt(0).toLowerCase() + v.slice(1) : v) : undefined;
    };
    // Round 107: the flour and yeast rows open the country page, as the pizza list's (round 96).
    const helpFor = (id:string):string|undefined => id==='flour' ? `dough:${flourKindFor(undefined, styleKey)}` : id.startsWith('flour_') ? `dough:${flourKindFor(id.slice('flour_'.length), styleKey)}`
      : id==='yeast' ? `dough:${yeastItemFor(cr.preferment?.prefYeastType ?? cr.yeast?.yeastType ?? yeastType)}` : undefined;
    return [...rows,...kit].filter(row=>Number.isFinite(row.grams)&&row.grams>0).map(row=>{const vol=volFor(row),helpId=helpFor(row.id);return {...row,...(vol?{vol}:{}),...(helpId?{helpId}:{})};});
  }, [tab, advancedRecipe, recipe, locale, styleKey, flourChosen, flourBlend, numItems, units, yeastType, starterFeedFlour, starterFedAlready, starterFeedFlourName, measure, shopPlace, kitchenTemp, fridgeTemp, waterSource, measuredWaterTemp, waterMethod, mixerType, ovenType, itemWeight]); // eslint-disable-line react-hooks/exhaustive-deps

  // Builds the computedRecipe payload from the live recipe object — single source of truth
  function buildComputedRecipe(): SessionData['computedRecipe'] {
    const cr = tab === 'custom' ? advancedRecipe : recipe;
    if (!cr) return null;

    // Serialize timeline steps at generation time — single source of truth.
    // SessionViewer reads these directly; no reconstruction needed.
    const timelineSteps: Array<{ id: string; time: number; label: string }> = [];
    if (schedule && startTime && eatTime) {
      try {
        const steps = buildItems(
          schedule,
          blocks,
          startTime,
          eatTime,
          preheatMin + (schedule.hotPreheatExtraMin ?? 0),
          (mixerType ?? 'hand') as import('@/app/data').MixerType,
          numItems,
          feedTime ?? null,
          kitchenTemp,
          yeastType === 'sourdough',
          prefStartTime ?? null,
          prefermentType ?? 'none',
          prefGoesInFridge,
          prefRemoveFromFridgeTime ?? null,
          cr.hydration ?? undefined,
          cr.oil ?? undefined,
          // CRITICAL: without the translator, buildItems falls back to (k) => k
          // and raw i18n keys (timeline.steps.mixing…) get serialized into the
          // session — they then appear verbatim on the share card + caption.
          (key, params) => t(key, params),
          bakeType ?? undefined,
          styleKey ?? undefined,
        );
        for (const step of steps) {
          if (step.kind === 'step') {
            timelineSteps.push({
              id: step.id,
              time: step.time.getTime(),
              label: step.label,
            });
          }
        }
      } catch { /* leave timelineSteps empty */ }
    }

    return {
      flour: cr.flour,
      flourParts: cr.flourParts,
      ...(cr.prefFlourParts ? { prefFlourParts: cr.prefFlourParts } : {}),
      water: cr.water,
      salt: cr.salt,
      oil: cr.oil ?? 0,
      sugar: cr.sugar ?? 0,
      hydration: cr.hydration ?? Math.round((cr.water / cr.flour) * 100),
      yeastGrams: recipeYeastTotal(cr) ?? null,
      coldH: schedule?.totalColdHours ?? 0,
      rtH: schedule?.totalRTHours ?? 0,
      enrichment: cr.enrichment,
      hasPreferment: !!(cr.preferment?.prefYeastGrams),
      totalIngredients: {
        yeast: recipeYeastTotal(cr),
      },
      timelineSteps,
      // Round 66: the dough's hands-on steps with their own minutes, for another sourdough bake's busy times.
      ...(schedule?.availabilityActions?.length ? {handsOn:schedule.availabilityActions.map(a=>({id:a.id,at:+a.at,...(a.end!=null?{end:+a.end}:{})}))} : {}),
      ...(schedule ? (()=>{const phases=maestroPhases(schedule);return phases?{phases}:{};})() : {}),
    };
  }

  // Single source of truth for the session snapshot.
  // Used by autosave, the Save button AND handleGenerate — keeping these
  // three in sync is what preserves startTime / schedule / sourdough state
  // when the baker resumes a session (localStorage or DB).
  // This bake's oven time, from the preheat to the last piece out (18 Nov 2026 retention round 3).
  function currentOvenUse(){
    if(!eatTime||!schedule)return null;
    // Round 112 (B2): the hot kitchen's earlier preheat never takes the oven from another bake: the window is the oven's own.
    const from=ovenTakenAt(Math.min(+(schedule.preheatStart??eatTime)+(schedule.hotPreheatExtraMin??0)*60000,+eatTime));
    return {from,to:ovenUseEnd(+eatTime,ovenBusyMinutes(bakeType,styleKey,pizzasBaked,ovenType,itemWeight)),ovenType:ovenType??null};
  }
  // The levain this dough takes, saved with the bake for another live bake sharing the jar (round 7, B5).
  function currentLevainNeed(){
    const cr=tab==='custom'?advancedRecipe:recipe;
    if(yeastType!=='sourdough'||!cr?.sourdough)return undefined;
    return {mid:cr.sourdough.starterGramsMid,max:cr.sourdough.starterGramsMax??cr.sourdough.starterGramsMid};
  }
  // Other sourdough bakes under way on this device with a levain build still to feed: compared only when there are
  // any, as the oven is (owner's rule B).
  // The style's name, as styleDisplayName (declared further down) gives it: read before it during the render.
  function jarStyleName(sk:string|null|undefined):string{
    if(!sk)return '';
    const st=(ALL_STYLES as Record<string,{name?:string;nameFr?:string}>)[sk];
    return (locale==='fr'?st?.nameFr:undefined)??st?.name??sk;
  }
  function otherStarterUses():StarterUse[]{
    const own=journalId??currentJournalId();
    const isFr=locale==='fr';
    const uses:StarterUse[]=[];
    try{for(const row of liveJournalBakes()){
      const other=row.entry;if(row.rate||other.id===own||other.eatTime==null)continue;
      const name=jarBakeName(other.styleKey,other.numItems,isFr,other.bakeType,other.bakeName)||jarStyleName(other.styleKey);
      const use=savedStarterUse(other,name,isFr);
      if(use)uses.push({...use,count:other.bakeType?bakeCount(other.bakeType,other.styleKey,other.numItems,isFr):undefined});
    }}catch{}
    return uses;
  }
  // Other bakes under way on this device that use the oven: compared only when there are any, so a baker with one
  // bake never sees anything of it (owner's rule B).
  function otherOvenUses():OvenUse[]{
    const own=journalId??currentJournalId();
    const uses:OvenUse[]=[];
    try{for(const row of liveJournalBakes()){
      const other=row.entry;if(row.rate||other.id===own||other.eatTime==null)continue;
      const ses=other.session;
      const to=ses.ovenTo!=null?ovenFreeAt(ses.ovenTo):ovenUseEnd(other.eatTime,ovenBusyMinutes(other.bakeType,other.styleKey,other.numItems,ses.ovenType));
      const subject=other.bakeName?null:bakeSubject(other.styleKey,other.numItems,fr,other.bakeType);
      uses.push({id:other.id,from:ovenTakenAt(ses.ovenFrom??other.eatTime-30*60000),to,ovenType:ses.ovenType??null,name:other.bakeName||styleDisplayName(other.styleKey),...(subject?{subject:subject.text,plural:subject.plural}:{})});
    }}catch{}
    return uses;
  }
  // Other bakes under way: their hands-on times are busy for a new bake (round 27, H4: a levain's mix and folds sat on
  // the baker's own pizza night). None with one bake (owner's rule B).
  function otherBakeBlocks():AvailabilityBlock[]{
    const own=journalId??currentJournalId();
    const out:AvailabilityBlock[]=[];
    try{for(const row of liveJournalBakes()){
      const other=row.entry;if(row.rate||other.id===own||other.eatTime==null)continue;
      const ses=other.session;
      const end=ses.ovenTo!=null?ses.ovenTo:ovenUseEnd(other.eatTime,ovenBusyMinutes(other.bakeType,other.styleKey,other.numItems,ses.ovenType));
      // The other bake by its Recipe title, as home names it ("Pizza night", round 28 B1).
      const label=`${journalTitle(other,locale)} · ${fr?'autre fournée':'other bake'}`;
      const blocksOf=otherBakeBusyBlocks(ses.computedRecipe?.timelineSteps??[],other.eatTime,end,label,Date.now());
      out.push(...blocksOf);
    }}catch{}
    // Round 28 (B1): for a sourdough bake the other bake's short touches (≤ 15 min: a fold, into or out of the fridge,
    // the preheat) are not busy times: the levain's own plan is never blocked on them.
    return yeastType==='sourdough'?out.filter(block=>+block.to-+block.from>15*60000):out;
  }
  // Round 66 (T2, one jar): the other live sourdough bakes' pre-mix feeds still ahead, each with that bake's busy times
  // by its own steps' minutes (otherBakeHandsOnBlocks, from the hands-on steps it saved) and their label, so the planner
  // can mix this dough the same evening when it shares that feed. A bake saved before round 66 has no steps saved: its
  // feed is offered with the busy times as they are.
  function jarFeedsWithBusy():JarFeed[]{
    const own=journalId??currentJournalId();
    // Round 77 (C): a feed two other bakes already share is not offered (at most two bakes to a feed).
    const others=otherStarterUses();
    const feeds=jarFeedsAhead(others.length>1?unpairedStarterUses(others,Date.now(),ownStarterUse()):others,Date.now());
    if(!feeds.length)return feeds;
    try{for(const row of liveJournalBakes()){
      const other=row.entry;if(row.rate||other.id===own||other.eatTime==null)continue;
      const ses=other.session,handsOn=ses.computedRecipe?.handsOn;
      const feed=feeds.find(f=>f.id===other.id);
      if(!feed||!handsOn?.length)continue;
      const end=ses.ovenTo!=null?ses.ovenTo:ovenUseEnd(other.eatTime,ovenBusyMinutes(other.bakeType,other.styleKey,other.numItems,ses.ovenType));
      const label=`${journalTitle(other,locale)} · ${fr?'autre fournée':'other bake'}`;
      feed.label=label;feed.busy=otherBakeHandsOnBlocks(handsOn,other.eatTime,end,label,Date.now());
    }}catch{}
    return feeds;
  }
  // A function, so it reads the render's values when called (declared above them).
  function renderOvenOfferSheet(){
          if(!ovenOffer||!eatTime)return null;
          // The same "Before your recipe" sheet as a clash (SchedulePicker's), here for the one fact the planner
          // cannot see: another bake under way in the same oven (18 Nov 2026 retention round 3, item 13).
          const optionCard:React.CSSProperties={display:'block',width:'100%',minHeight:56,marginTop:8,padding:'12px 14px',border:'1.5px solid var(--border)',borderRadius:12,background:'var(--card, #fff)',color:'var(--char)',textAlign:'left',whiteSpace:'normal',fontSize:15,lineHeight:1.4,cursor:'pointer'};
          const at=(ms:number)=>new Date(ms).toDateString()===eatTime.toDateString()?formatClock(new Date(ms),locale):formatBakeDateTime(new Date(ms),locale);
          const slot=+eatTime+ovenOffer.shift, other=ovenOffer.other;
          const close=()=>setOvenOffer(null);
          return <div className="bh-decision-sheet" data-decision-sheet data-oven-sheet style={{position:'fixed',inset:0,zIndex:1000,background:'rgba(43,36,32,0.42)',display:'flex',alignItems:'flex-end',justifyContent:'center'}} onClick={event=>{if(event.target===event.currentTarget)close();}}>
            <div role="dialog" aria-modal="true" aria-labelledby="bh-oven-sheet-title" style={{width:'100%',maxWidth:560,maxHeight:'85vh',overflowY:'auto',background:'var(--cream)',borderRadius:'18px 18px 0 0',padding:'18px 16px calc(18px + env(safe-area-inset-bottom, 0px))',boxShadow:'0 -4px 24px rgba(43,36,32,0.18)'}}>
              <h2 id="bh-oven-sheet-title" style={{margin:'0 0 4px',fontSize:19,fontWeight:700,color:'var(--char)'}}>{fr?'Avant votre recette':'Before your recipe'}</h2>
              <div className="bh-simple-decision" role="status" style={{border:'1px solid var(--border)',borderRadius:12,padding:'14px 16px',margin:'12px 0',background:'var(--warm)'}}>
                <p style={{margin:'0 0 12px',fontSize:15,lineHeight:1.5,color:'var(--char)'}}>{ovenBusyClause(other,fr,at)}.</p>
                {ovenOffer.shift>0&&<button type="button" className="bh-plan-option" data-oven-slot style={optionCard} onClick={()=>{ovenSlotPending.current=slot;setOvenOffer(null);setEatTime(new Date(slot));}}>
                  {/* Round 72 (9): the option says when it is eaten ("Bake 10:15am · Slice ~2:00pm"), before the choice. */}
                  <strong style={{display:'block'}} data-oven-served={servedAtFor(slot)??undefined}>{servedAtFor(slot)?`${fr?'Cuire':'Bake'} ${at(slot)} · ${servedAtFor(slot)}`:fr?`Enfourner à ${at(slot)}`:`Bake at ${at(slot)}`}</strong>
                </button>}
                <button type="button" className="bh-plan-option" data-oven-keep style={optionCard} onClick={()=>{ovenKept.current=+eatTime;setOvenOffer(null);handleGenerate();}}>
                  <strong style={{display:'block'}}>{fr?`Garder ${at(+eatTime)}`:`Keep ${at(+eatTime)}`}</strong>
                </button>
              </div>
              <button type="button" className="bh-back-action" style={{minHeight:44}} onClick={backToBakeTime}>{fr?'Retour à l’heure de cuisson':'Back to the bake time'}</button>
            </div>
          </div>;
  }
  function buildSessionPayload(overrides?: Partial<Omit<SessionData, 'version' | 'savedAt'>>): Omit<SessionData, 'version' | 'savedAt'> {
    // Round 42 (10): while Adjust is open and nothing is applied, the bake saved is the one before Adjust, so a reload
    // restores the recipe as it was (an edit typed in Fine-tune survived a reload and changed the recipe).
    const adjusting = adjustOpen ? adjustRef.current : null;
    if (adjusting && !adjusting.finishing) { const { version: _v, savedAt: _s, ...before } = adjusting.snapshot; void _v; void _s; return { ...before, ...overrides }; }
    return {
      // Round 41 (2): an open Adjust is saved as the Simple bake it is (a reload never finds it in Custom's rules).
      tab: adjustOpen ? 'simple' : tab, bakeType, bakeName, nameHour, flourView, styleKey, numItems, itemWeight, totalFlourTarget, pizzaDiameter, ...(trayGiven ? { trayCm: trayGiven } : {}),
      ovenType, ovenConstruction, mixerType, yeastType, ...(simpleOvenChanged ? {simpleOvenChanged: true} : {}),
      kitchenTemp, waterSource, measuredWaterTemp, waterMethod, spiralIceConfirmed, mixingBatches, mixerCapacityG: customMixerCapacityG, resultNotes, previousNote, previousRating, rebakeApplied, preheatExtraMin, exitLead, planExitLead: remainingNow ? exitLead/* round 125 (Somchai): a dinner moved with the balls already out is not this dough's way */ : planExitLead(schedule, kitchenTemp, styleKey), containerCapacityLitres, humidity, fridgeTemp,
      flourBlend, prefermentType, prefermentFlourPct, prefOffsetH, timingOverrides, execution, mixExecution, starterFeedRecords, starterRecoveryPending,
      qtyChosen, flourChosen, prefermentChosen, customKitchenConfirmed, confirmedSettings: adjustOpen && adjustRef.current ? adjustRef.current.confirmed : confirmedSettings, ...(fineTunedSimple ? {fineTunedSimple: true} : {}), ...(prefTapped ? {prefermentTapped: prefTapped} : {}),
      manualHydration, manualOil, manualSugar, manualSalt, yeastPctOverride, ...(fridgeTimeH!==undefined&&yeastPctOverride===undefined?{fridgeTimeH}:{}), prefYeastOverride, entryNightKept: yeastPctOverride !== undefined || prefYeastOverride ? entryNightKept : undefined, ...(yeastPctOverride !== undefined && acceptedEntry ? {acceptedEntry} : {}), ...(remaining ? {remaining} : {}), starterPctOverride, autoStarterPct, ...(longBulk ? {longBulk} : {}),
      targetDoughTemp, flourInFridge, measuredFlourTemp, measuredPrefermentTemp, wastePct: wasteAllowance, addSeeds, priorityOverride,
      prefGoesInFridge, poolishStorage, bigaStorage,
      startTime: startTime?.getTime() ?? null,
      eatTime: eatTime?.getTime() ?? null,
      blocks: blocks.map(b => ({ label: b.label, from: b.from.getTime(), to: b.to.getTime(), ...(b.coveredActions?.length?{coveredActions:b.coveredActions}:{}), ...(b.fridgeRemoval ? {fridgeRemoval:b.fridgeRemoval} : {}), ...(b.bakeFromFridge ? {bakeFromFridge:b.bakeFromFridge} : {}), ...(b.shortWarmup ? {shortWarmup:b.shortWarmup} : {}) })),
      recipeGenerated, protocolStale, executionClash, activeTab, pizzaPartyTab, modeChosen, awaitingRecipeChoice, customBakeQuestion, quickRebake, rebakeDraft: rebakeDraft.current && !recipeGenerated,
      acceptedStartTime: acceptedPlan?.startTime, acceptedPreparationAt: acceptedPlan?.preparationAt, acceptedEatTime: acceptedPlan?.bakeAt,
      ovenFrom: currentOvenUse()?.from, ovenTo: currentOvenUse()?.to,
      levainNeed: currentLevainNeed(),
      navigation:{batchView,protocolView,serviceView,returnTo:fillingsReturn,prepReturnToService,shoppingReturnToFillings},
      // How far the baker got. Without it a resumed session reopened at
      // highestStep 1, so every step carrying a default read as unset —
      // "Quantity not confirmed" beside a finished recipe.
      highestStep, advancedHighestStep, activeStep, advancedStep, setupOverview,
      pizzaParty: buildPizzaPartySnapshot(),
      sandwichParty: bakeType === 'bread' ? sandwichParty : null,
      bakedDone,
      computedRecipe: buildComputedRecipe(),
      starterEvents: serializeStarterEvents(starterEvents),
      starterState, starterLocation, planningMode,
      lastFedTime: lastFedTime?.getTime() ?? null,
      knownPeakTime: knownPeakTime?.getTime() ?? null,
      hasNotFedYet: hasNotFedYet ?? undefined,
      lastFedAge: lastFedAge ?? null,
      simpleStarterAnswer,
      lastFeedRatio,
      nextFeedRatio,
      nextFeedRatioOverride,
      ratioMode,
      ...(recipeGenerated && protocolStale && !scheduleCandidateValid && !planSearching && !starterRecoveryPending && !execution && !mixExecution ? { planUnfit: true } : {}),
      starterTimingValid, starterMature, starterHasRye, tang,
      fridgeOutTime: fridgeOutTime?.getTime() ?? null,
      usingPeak2,
      feed2Time: feed2Time?.getTime() ?? null,
      starterFridgeInTime: starterFridgeInTime?.getTime() ?? null,
      ...overrides,
    };
  }

  useEffect(() => { latestSessionPayloadRef.current = JSON.stringify(buildSessionPayload()); });

  // Auto-save session to localStorage — placed after computed values to avoid TDZ.
  // isRestoringRef passed as a guard: a save armed while hydration is still in
  // flight must never persist a payload mixing defaults with restored state
  // (observed symptom: tab flipped back to 'simple' on a generated custom session).
  useSessionSave(
    buildSessionPayload(),
    () => {},
    1200,
    isRestoringRef,
  );

  // Round 47 (5, Lyon: "Reprendre" returned to an earlier step, a flour or preferment picked was lost): where the
  // baker is in setup and what they picked is saved at once, not after the 1.2 s debounce (which a closed tab or a
  // phone that kills it in the background can miss).
  useEffect(() => {
    if (isRestoringRef.current || recipeGenerated) return;
    const payload = buildSessionPayload();
    if (hasSessionWork(payload)) saveSession(payload);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeStep, advancedStep, setupOverview, flourChosen, flourBlend, flourView, prefermentType, prefermentChosen, yeastType]);

  // Round 101 (4): while the choices are edited and the recipe is not yet updated (the stale card), the bake's journal
  // entry and the guide's plan snapshot keep the last accepted plan: Home read the half-edited one and asked "Did you
  // mix the dough?" for a start time nobody had accepted. A starter recovery after a recorded feed is not such an edit.
  const planUnaccepted = recipeGenerated && (protocolStale || !!acceptedPlan?.bakeAt && !!eatTime && +eatTime !== acceptedPlan.bakeAt && !mixExecution && !execution) && !starterRecoveryPending;
  const refreshAcceptedJournal = () => planUnaccepted ? false : refreshCurrentJournalSnapshot(buildSessionPayload());
  // Keep the journal entry of the current bake in step with its progress.
  useEffect(() => {
    if (!recipeGenerated || isRestoringRef.current) return;
    const id = journalId;
    const timer = window.setTimeout(() => { try { if (id && id === currentJournalId()) refreshAcceptedJournal(); } catch {} }, 1500);
    return () => window.clearTimeout(timer);
  });

  const bakeTimeIsPast = useMemo(() => {
    if (!eatTime) return false;
    return new Date(eatTime) < new Date();
  }, [eatTime]);

  const startTimeInPast = !!mixExecution || !!execution && execution.method==='none';
  // A feed of the shared jar recorded in the other bake counts here too (round 8, S6); with one bake, none.
  const shownFeedRecords=jarRecords.length?[...starterFeedRecords,...jarRecords]:starterFeedRecords;
  const starterFedTimes=useMemo(()=>shownFeedRecords.flatMap(record=>[record.plannedAt,record.actualAt]),[shownFeedRecords]);
  // Feeds recorded on the generated plan: the plan is kept as recorded and every re-plan keeps the levain %
  // it was built for (18 Nov 2026 retention, Priya's late feed).
  /** Round 149: the peak of the last feed, when it was the levain fed a second time (`secondFeedPeak`); undefined otherwise. */
  const secondFeedPeakAt=yeastType==='sourdough'&&lastFedTime?starterFeedRecords.find(record=>record.peakAt!==undefined&&record.actualAt===+lastFedTime)?.peakAt:undefined;
  // Round 157: after a feed that only fed the next one, a new plan never builds the dough's levain straight from it.
  const jarLeft=yeastType==='sourdough'&&lastFedTime?starterFeedRecords.filter(r=>r.seed&&r.flour&&r.actualAt===+lastFedTime).map(r=>feedLeft({seed:r.seed!,flour:r.flour!})).at(-1):undefined;
  const jarHoldsPlan=jarLeft!==undefined&&recipe?.sourdough?(events:StarterEvent[],mix:Date)=>jarHolds(events,+lastFedTime!,mix,recipe.sourdough!.starterGramsMid,recipe.sourdough!.starterGramsMax??recipe.sourdough!.starterGramsMid,nextFeedRatio,jarLeft):undefined;
  const starterFactsKept=yeastType==='sourdough'&&!!recipeGenerated&&starterFeedRecords.length>0&&!starterRecoveryPending&&!mixExecution;
  const missedStarterFeed=yeastType==='sourdough'&&recipeGenerated&&!mixExecution&&!starterRecoveryPending?overdueStarterFeed(guideStarterEvents,shownFeedRecords,executionClock,+startTime):undefined;
  // A replan after recorded feeds starts from the latest one (the plan itself is kept while feeds are
  // confirmed, so the starter answers still describe the starter before the first of them). Where the
  // kept plan has put it in the fridge since, it is planned from the fridge.
  function recordedFeedAnchor(records:StarterFeedRecord[]) {
    // A feed ticked ahead of its time is not a fed starter yet.
    const latest=[...records].filter(record=>record.actualAt<=Date.now()).sort((a,b)=>a.actualAt-b.actualAt).at(-1);
    if(!latest||lastFedTime&&+lastFedTime>=latest.actualAt)return null;
    const now=Date.now(),passed=starterEvents.filter(e=>+e.time>latest.actualAt&&+e.time<=now&&(e.kind==='fridge_in'||e.kind==='fridge_out')).sort((a,b)=>+a.time-+b.time);
    const fridge=passed.at(-1)?.kind==='fridge_in';
    const ageH=(now-latest.actualAt)/3600000;
    const age:'today'|'yesterday'|'days23'|'days45'|'week'=ageH<24?'today':ageH<48?'yesterday':ageH<96?'days23':ageH<144?'days45':'week';
    return {lastFedTime:latest.actualAt,lastFeedRatio:latest.ratio as 1|2|4|5|10,planningMode:'last_fed' as const,lastFedAge:age,knownPeakTime:null,hasNotFedYet:false,
      starterLocation:(fridge?'fridge':'rt') as 'rt'|'fridge',starterState:(fridge?'fridge_fed':'rt_fed') as 'rt_fed'|'fridge_fed'};
  }
  function applyFeedAnchor(a:NonNullable<ReturnType<typeof recordedFeedAnchor>>) {
    setSimpleStarterAnswer(null);setLastFedTime(new Date(a.lastFedTime));setLastFeedRatio(a.lastFeedRatio);setPlanningMode('last_fed');setLastFedAge(a.lastFedAge);setKnownPeakTime(null);setHasNotFedYet(false);setStarterLocation(a.starterLocation);setStarterState(a.starterState);
  }
  function requestSourdoughMixReplan() {
    // A planned mixing time passing says nothing about whether dough exists.
    // Preserve observed feeds; regenerate only the unconfirmed future chain.
    const anchor=recordedFeedAnchor(starterFeedRecords);if(anchor)applyFeedAnchor(anchor);
    const history=anchor?[]:starterEvents.filter(event=>event.kind==='last_fed'||event.kind==='known_peak');
    setStarterRecoveryPending(true);setStarterEvents(history);setTimingOverrides({});
    setFeedTime(null);setFeed2Time(null);setUsingPeak2(false);setFridgeOutTime(null);setStarterFridgeInTime(null);
    setAcceptedScheduleRepair(null);setSessionRestored(false);setProtocolStale(true);setStarterTimingValid(false);setStarterPlanResetKey(k=>k+1);
    setSetupOverview(false);setActiveStep(7);setAdvancedStep(9);openDestination('organisation');
    saveSession(buildSessionPayload({starterRecoveryPending:true,starterEvents:serializeStarterEvents(history),timingOverrides:{},protocolStale:true,starterTimingValid:false,feed2Time:null,usingPeak2:false,fridgeOutTime:null,starterFridgeInTime:null,...(anchor?{...anchor,simpleStarterAnswer:null}:{})}));
  }
  // A levain dough already mixed: whether its remaining steps still fit before the fixed bake.
  function sourdoughDoughFitsFrom(mix:Date) {
    if(!eatTime||!styleKey||!mixerType||+mix>=+eatTime)return false;
    const plan=buildSchedule(mix,eatTime,blocks,kitchenTemp,planPreheatMin,mixerType,styleKey,numItems,selectedMixingBatches,true,levainBulkFactor,exitLeadMin,planLadder);
    // Its hands-on steps from now on must stay out of the busy times (a midnight shaping is a clash).
    return +plan.bakeStart===+eatTime&&hasCoherentScheduleShape(plan,mix)&&!plan.bulkConflict
      &&!findAvailabilityConflicts(planActions(plan.availabilityActions??[],[],+mix),blocks,Date.now()).length;
  }
  // Whether the dough still fits before the fixed bake when a late or early feed moves the mix.
  function sourdoughMixFits(mix:Date) {
    if(!eatTime||!styleKey||!mixerType||+mix<=Date.now()||+mix>=+eatTime)return false;
    // Round 53: a same-day room plan keeps its own (shorter) window.
    const sameDayW=schedule?.sameDayRoom?sameDayLevainWindowH(styleKey,kitchenTemp,levainBulkFactor,planPreheatMin,mixerType,numItems,selectedMixingBatches):null;
    const minH=sameDayW?sameDayW.min:Math.max(1,(STYLE_FERM_DEFAULTS[styleKey]?.minTotalFermH??4)+sourdoughBulkH(styleKey,kitchenTemp)*(levainBulkFactor-1));
    if(+eatTime-+mix<minH*3600000)return false;
    const plan=buildSchedule(mix,eatTime,blocks,kitchenTemp,planPreheatMin,mixerType,styleKey,numItems,selectedMixingBatches,true,levainBulkFactor,exitLeadMin,planLadder);
    return +plan.bakeStart===+eatTime&&hasCoherentScheduleShape(plan,mix)&&!plan.preparationInvalid&&!plan.bulkConflict;
  }
  // "Step done" on a feed: the plan's own time, nothing re-timed, no time shown; the plan assumes the feed was done
  // as planned (18 Nov 2026 retention round 4, owner's design). Only a typed time ("Different time?") moves the plan.
  function tickStarterFeed(feedEvent:StarterEvent,done:boolean) {
    if(!done&&undoStartNow('feed'))return;
    const plannedAt=+feedEvent.time;
    // Round 120 (A1): Undo of a feed done at another time ("Done just now", "Different time?") did nothing. It gives back
    // the plan the feed had moved; once a later feed or the mix is recorded, the plan stays and only the fact goes.
    const timed=!done?starterFeedRecords.filter(record=>record.stated&&(record.actualAt===plannedAt||record.plannedAt===plannedAt)).at(-1):undefined;
    if(timed){
      const records=starterFeedRecords.filter(record=>record!==timed),latest=!mixExecution&&!records.some(record=>record.recordedAt>timed.recordedAt);
      try{confirmationAt.current=Date.now();}catch{}
      if(timed.before&&latest){
        const session={...buildSessionPayload(),...timed.before,starterFeedRecords:records,version:1,savedAt:Date.now()} as SessionData;
        // The hidden planner is remounted frozen on the plan given back, as after the feed: it re-solved it.
        applySession(session);setSessionRestored(true);setStarterPlanResetKey(starterPlanResetKey+1);saveSession(session);return;
      }
      setStarterFeedRecords(records);saveSession(buildSessionPayload({starterFeedRecords:records}));return;
    }
    if(!['refresh','intermediate_refresh','pre_mix'].includes(feedEvent.kind))return;
    const grams=done?feedGrams(plannedAt):undefined; // round 157: as done, so the feed after it knows what the jar holds
    const records=done
      ?(starterFeedRecords.some(record=>record.plannedAt===plannedAt||record.actualAt===plannedAt)?starterFeedRecords:[...starterFeedRecords,{kind:feedEvent.kind as StarterFeedRecord['kind'],plannedAt,actualAt:plannedAt,recordedAt:Math.max(Date.now(),plannedAt),ratio:feedEvent.feedingRatio??nextFeedRatio,stated:false,...(grams?{seed:grams.seed,flour:grams.flour}:{})}])
      :starterFeedRecords.filter(record=>record.stated||record.plannedAt!==plannedAt);
    if(records===starterFeedRecords||records.length===starterFeedRecords.length&&!done)return;
    setStarterFeedRecords(records);
    saveSession(buildSessionPayload({starterFeedRecords:records}));
  }
  function updateStarterAfterMissedFeed(actualAt?:number,feedEvent:StarterEvent|undefined=missedStarterFeed,again=false) {
    if(actualAt!==undefined)try{confirmationAt.current=Date.now();}catch{}
    if(!feedEvent||!['refresh','intermediate_refresh','pre_mix'].includes(feedEvent.kind)||actualAt!==undefined&&(!Number.isFinite(actualAt)||actualAt>Date.now()))return;
    // A feed of the jar the other bake plans (one jar, two bakes; round 8, S6): recorded here as a fact, so both
    // bakes show it done; the plan that owns it is the other bake's, so nothing is re-planned from this one.
    if(!starterEvents.includes(feedEvent)){
      if(actualAt===undefined)return;
      const records=[...starterFeedRecords,{kind:feedEvent.kind as StarterFeedRecord['kind'],plannedAt:+feedEvent.time,actualAt,recordedAt:Date.now(),ratio:feedEvent.feedingRatio??nextFeedRatio,stated:actualAt!==+feedEvent.time}];
      setStarterFeedRecords(records);saveSession(buildSessionPayload({starterFeedRecords:records}));
      return;
    }
    const observations=starterEvents.filter(event=>event.kind==='last_fed'||event.kind==='known_peak');
    const usedRatio=feedEvent.feedingRatio??nextFeedRatio;
    // Round 53: the feed's amounts as done (the levain build at its ratio), shown on the done step as they were.
    const share=again?REFEED_SHARE:1,doneBuild=recipe?.sourdough?(!again&&feedGrams(+feedEvent.time))||starterBuild(recipe.sourdough.starterGramsMid*share,(recipe.sourdough.starterGramsMax??recipe.sourdough.starterGramsMid)*share,usedRatio):null; // round 148 (Erik): fed again, the grams its step asked for
    // Round 149: a levain fed a second time keeps the peak its step shows, so the planner puts it in the dough by that peak.
    const peakOf=(events:StarterEvent[])=>again&&actualAt!==undefined?events.find(e=>e.kind==='pre_mix'&&+e.time===actualAt)?.bellPeakTime:undefined;
    let records=actualAt===undefined?starterFeedRecords:[...starterFeedRecords,{kind:feedEvent.kind as StarterFeedRecord['kind'],plannedAt:+feedEvent.time,actualAt,recordedAt:Date.now(),ratio:usedRatio,stated:actualAt!==+feedEvent.time,previousFedAt:lastFedTime?+lastFedTime:undefined,previousPeakAt:knownPeakTime?+knownPeakTime:undefined,before:(payload=>Object.fromEntries(FEED_PLAN_FIELDS.map(key=>[key,payload[key]??null])))(buildSessionPayload() as Record<string,unknown>),...(doneBuild?{seed:doneBuild.seed,flour:doneBuild.flour}:{})}];
    // A generated plan keeps its times: a feed done records the fact and moves only the steps that
    // depend on it (shiftStarterPlanAfterFeed). The baker stays where she is; nothing is re-solved
    // unless the dough no longer fits before the bake (17 Nov 2026 retention review).
    if(actualAt!==undefined&&recipeGenerated&&!starterRecoveryPending&&eatTime){
      // Only what the feed's rise affects moves, into free time where there is some (shiftStarterPlanAfterFeed).
      const mixFits=(ms:number)=>!sourdoughMixFits(new Date(ms))?false:sourdoughDoughFitsFrom(new Date(ms))?'free':'busy';
      // The levain fed a second time rises by its own rest since the first (round 147).
      const shifted=(again?shiftStarterPlanAfterSecondFeed(starterEvents,feedEvent,actualAt,+startTime,d=>peakClock(d,fr),mixFits,doneBuild?{seed:doneBuild.seed,flour:doneBuild.flour}:undefined):null)
        ??shiftStarterPlanAfterFeed(starterEvents,feedEvent,actualAt,+startTime,d=>peakClock(d,fr),{now:Date.now(),busy:ms=>isTimeBlocked(ms,starterBusyBlocks(blocks)),mixFits});
      const nextStart=new Date(+startTime+shifted.mixShiftMs),secondPeak=peakOf(shifted.events);
      if(secondPeak)records=records.map((record,i)=>i===records.length-1?{...record,peakAt:+secondPeak}:record);
      // Round 53: a feed done at another time that moves nothing else keeps the mix: its step says so once.
      if(shifted.fits&&!shifted.mixShiftMs&&actualAt!==+feedEvent.time&&[...shifted.moved.keys()].every(at=>at===+feedEvent.time))
        records=records.map((record,i)=>i===records.length-1?{...record,mixKept:+startTime}:record);
      if(shifted.fits){
        const remap=(d:Date|null)=>d&&shifted.moved.has(+d)?new Date(shifted.moved.get(+d)!):d;
        const overrides:TimingOverrides={...timingOverrides};
        for(const key of ['feed','refresh'] as const){const at=overrides[key];if(at!==undefined&&shifted.moved.has(at))overrides[key]=shifted.moved.get(at);}
        if(overrides.mix!==undefined)overrides.mix+=shifted.mixShiftMs;
        const nextKey=starterPlanResetKey+1;
        const fridgeOut=remap(fridgeOutTime),fridgeIn=remap(starterFridgeInTime),feed2=remap(feed2Time);
        // The fed starter is the planner's starting point from now on: a later re-plan (Find compatible
        // times, Fine-tune, a reload) starts from this feed, never from the starter answers before it.
        setSimpleStarterAnswer(null);setLastFedTime(new Date(actualAt));setLastFeedRatio(usedRatio);setPlanningMode('last_fed');setLastFedAge('today');setKnownPeakTime(null);setHasNotFedYet(false);setStarterLocation('rt');setStarterState('rt_fed');
        setStarterFeedRecords(records);setStarterEvents(shifted.events);setTimingOverrides(overrides);
        setFeedTime(remap(feedTime));setFeed2Time(feed2);setFridgeOutTime(fridgeOut);setStarterFridgeInTime(fridgeIn);
        // Remount the hidden planner frozen on the kept plan, so it shows it rather than re-solving it.
        setSessionRestored(true);setStarterPlanResetKey(nextKey);
        setAcceptedScheduleRepair(confirmedSchedulePlan?repairKey(nextStart,eatTime,blocks,prefOffsetH,prefGoesInFridge,nextKey):null);
        const accepted=acceptedPlan&&shifted.mixShiftMs?{...acceptedPlan,startTime:+nextStart,preparationAt:+nextStart}:acceptedPlan;
        if(shifted.mixShiftMs){setStartTime(nextStart);setAcceptedPlan(accepted);setPlanMoved({from:+startTime,to:+nextStart});}
        // No free option: the plan keeps the fed chain and Preparation says once that the rest needs new times.
        setExecutionClash(shifted.busy);
        saveSession(buildSessionPayload({starterFeedRecords:records,starterEvents:serializeStarterEvents(shifted.events),timingOverrides:overrides,startTime:+nextStart,executionClash:shifted.busy,
          simpleStarterAnswer:null,lastFedTime:actualAt,lastFeedRatio:usedRatio,planningMode:'last_fed',lastFedAge:'today',knownPeakTime:null,hasNotFedYet:false,starterLocation:'rt',starterState:'rt_fed',
          fridgeOutTime:fridgeOut?+fridgeOut:null,feed2Time:feed2?+feed2:null,starterFridgeInTime:fridgeIn?+fridgeIn:null,
          acceptedStartTime:accepted?.startTime,acceptedPreparationAt:accepted?.preparationAt}));
        return;
      }
    }
    // Earlier observations stay archived in the feed record; only the latest
    // observed feed is the active solver anchor after a new feeding.
    const anchor=actualAt===undefined?recordedFeedAnchor(records):null;if(anchor)applyFeedAnchor(anchor);
    const history=actualAt===undefined&&!anchor?observations:[];
    setStarterRecoveryPending(true);setStarterFeedRecords(records);setStarterEvents(history);setTimingOverrides({});
    if(actualAt!==undefined){setSimpleStarterAnswer(null);setLastFedTime(new Date(actualAt));setLastFeedRatio(usedRatio);setPlanningMode('last_fed');setLastFedAge('today');setKnownPeakTime(null);setHasNotFedYet(false);setStarterLocation('rt');setStarterState('rt_fed');}
    setFeedTime(null);setFeed2Time(null);setUsingPeak2(false);setFridgeOutTime(null);setStarterFridgeInTime(null);
    setAcceptedScheduleRepair(null);setSessionRestored(false);setProtocolStale(true);setStarterTimingValid(false);setStarterPlanResetKey(k=>k+1);
    setSetupOverview(false);setActiveStep(7);setAdvancedStep(9);openDestination('organisation');
    saveSession(buildSessionPayload({starterRecoveryPending:true,starterFeedRecords:records,starterEvents:serializeStarterEvents(history),timingOverrides:{},protocolStale:true,starterTimingValid:false,feed2Time:null,usingPeak2:false,fridgeOutTime:null,starterFridgeInTime:null,...(anchor?{...anchor,simpleStarterAnswer:null}:{}),...(actualAt!==undefined?{lastFedTime:actualAt,lastFeedRatio:usedRatio,planningMode:'last_fed',lastFedAge:'today',knownPeakTime:null,hasNotFedYet:false,starterLocation:'rt',starterState:'rt_fed'}:{})}));
  }
  /** Round 120 (A2): "Already falling", then fed again: the last feed is the one just done, so the plan follows it (the mix
   *  moves with its peak, or the bake-time page offers the bakes that fit). */
  function fedAgain(){const feed=[...starterEvents].filter(event=>event.kind==='pre_mix'&&+event.time<=Date.now()).at(-1);if(feed)updateStarterAfterMissedFeed(Date.now(),feed,true);}
  const commercialMethod=prefermentType==='none'||prefermentType==='poolish'||prefermentType==='biga'?prefermentType:null;
  const plannedPreparationAt=+startTime-(commercialMethod&&commercialMethod!=='none'?prefOffsetH*3600000:0);
  // What the "made?" questions ask about: the accepted plan while an edit is pending.
  const promptedPrepAt=promptedPreparationAt(plannedPreparationAt,acceptedPlan?.preparationAt,protocolStale);
  const promptedMixAt=promptedPreparationAt(+startTime,execution?undefined:acceptedPlan?.startTime,protocolStale);
  /** The recipe a plan calls for with the preferment as made (`madeFormulaMatches`; round 110: the clash line reads its yeast). */
  function formulaRecipeFor(fact:BakeExecution,candidateSchedule:ScheduleResult,prefHours:number) {
    if(!styleKey||!ovenType||!yeastType)return null;
    return calculateRecipe(styleKey,ovenType as OvenType,numItems,itemWeight,kitchenTemp,humidity,candidateSchedule,fridgeTemp,yeastType,'custom',mixerType??'hand',manualHydration,manualOil,manualSugar,flourChosen?flourBlend:undefined,fact.method,priorityOverride,prefermentFlourPct??prefermentFlourPctFor(styleKey,fact.method).suggested,manualSalt,targetDoughTemp,flourInFridge,wasteAllowance,fact.inFridge,feedToMixH,fact.method!=='none'?prefHours:undefined,measuredFlourTemp,prefTempForBalance,totalFlourTarget);
  }
  function madeFormulaMatches(fact:BakeExecution,candidateSchedule:ScheduleResult,times:{prefHours:number},mixedRecipe?:NonNullable<typeof recipe>) {
    if(!styleKey||!ovenType||!yeastType)return false;
    const calculated=calculateRecipe(styleKey,ovenType as OvenType,numItems,itemWeight,kitchenTemp,humidity,candidateSchedule,fridgeTemp,yeastType,'custom',mixerType??'hand',manualHydration,manualOil,manualSugar,flourChosen?flourBlend:undefined,fact.method,priorityOverride,prefermentFlourPct??prefermentFlourPctFor(styleKey,fact.method).suggested,manualSalt,targetDoughTemp,flourInFridge,wasteAllowance,fact.inFridge,feedToMixH,fact.method!=='none'?times.prefHours:undefined,measuredFlourTemp,prefTempForBalance,totalFlourTarget);
    if(calculated.protocolIssue)return false;
    const same=(a:number|undefined,b:number|undefined)=>a!==undefined&&b!==undefined&&Math.abs(a-b)<0.0005;
    if(fact.method!=='none'&&!mixExecution&&!mixedRecipe)return !!calculated.preferment&&!!fact.recipe.preferment
      // Round 113: its yeast is in it, dosed for the hours it was planned for. Whether the hours it now gets suit it is its own
      // window's question (`prefWindow`, the planner's), as when it is started now: judging the dose to 0.5 mg refused
      // every plan after a late "Done just now".
      &&same(calculated.preferment.prefFlour,fact.recipe.preferment.prefFlour)
      &&same(calculated.preferment.prefWater,fact.recipe.preferment.prefWater);
    const used=mixedRecipe??mixExecution?.recipe??fact.recipe;
    // The dough is mixed: its yeast is in the bowl. A plan fits when that yeast is within the readiness band of
    // what the plan would call for (round 20, `recordedYeastFits`); the weighed ingredients stay exact.
    // Round 57: weighed to the gram, as a kitchen scale reads them. The dough's total is fixed and the flour settles with
    // the yeast (calculateRecipe), so a plan whose yeast differs by a few hundredths of a gram can round the flour,
    // water or salt 1 g apart (a 66 % Neapolitan at 31 °C mixed 20 min early: 624 g vs 625 g of flour), never a change
    // of formula.
    const weighed=(a:number|undefined,b:number|undefined)=>a!==undefined&&b!==undefined&&Math.abs(a-b)<=1+1e-9;
    return ['flour','water','salt','oil','sugar'].every(key=>weighed(calculated[key as 'flour'],used[key as 'flour']))
      &&(mixExecution||fact.method==='none'||mixedRecipe
        ?recordedYeastFits(used.yeast?.convertedGrams,calculated.yeast?.convertedGrams,YEAST_DOSE_B)
        :same(calculated.yeast?.convertedGrams,used.yeast?.convertedGrams));
  }
  // ── Round 113: one rule for a late step and a moved bake (app/utils/remainingPlan.ts) ─────────────────────────────
  // The rule is pure; the page gives it the plan (`buildPlan`), the readiness band (`doughVerdict`) and the night rule.
  // Every record of a preferment or a mix, whatever the button, goes through `markPreparationMade`, `markMixMade` or
  // `recordStartNow`, and every bake moved after the mix through `bakeMoveFor`.
  const planPoint=():PlanPoint=>({mix:+startTime,bake:eatTime?+eatTime:+startTime,prefH:prefOffsetH,extra:preheatExtraMin,...(exitLeadMin!==undefined?{shape:exitLeadMin}:{})});
  /** The plan before this record: kept from the first record on, so a time changed later never starts from a moved plan. */
  const beforeRecord=(which:'pref'|'mix'):PlanPoint=>{const kept=remaining?.before?.[which],recorded=which==='mix'?recordedMixAt!==undefined:!!execution&&execution.method!=='none';
    return recorded&&kept?{...kept,bake:bakeWanted(kept)}:planPoint();};
  /** The bake time the baker wants: the one they chose since the record (here, or in the time editor), else the plan's. */
  const bakeWanted=(point:PlanPoint)=>remaining&&eatTime&&+eatTime!==remaining.bake?+eatTime:remaining?.asked??point.bake;
  /** Steps ticked after the mix: from then on no other mix time may move them (R2). */
  const doneAfterMix=()=>doneStepTimes().some(t=>t>+startTime+60000);
  /** What a dough already mixed makes of a plan: it works, is ready before the bake, needs more time, or has no plan. */
  const doughVerdict=(plan:ScheduleResult,mix:Date,used:NonNullable<typeof recipe>|undefined,fact:BakeExecution|undefined=planExecution):'ok'|'early'|'late'|'none'=>{
    if(!hasCoherentScheduleShape(plan,mix)||plan.bulkConflict||plan.preparationInvalid)return 'none';
    if(yeastType==='sourdough'||!fact)return 'ok';
    const prefHours=fact.method==='none'?0:(+mix-fact.actualAt)/3600000;
    const need=formulaRecipeFor(fact,plan,prefHours);
    if(!need||need.protocolIssue||!used)return 'none';
    const u=used.yeast?.convertedGrams,n=need.yeast?.convertedGrams;
    if(recordedYeastFits(u,n,YEAST_DOSE_B))return 'ok';
    return (u??0)>(n??0)?'early':'late';
  };
  /** Round 149: the sourdough plan whose first rise a late mix is judged against; null for a yeast dough. */
  const plannedRise=(from:PlanPoint|undefined):{bulkFermHours:number}|null=>{if(yeastType!=='sourdough'||!from)return null;try{const plan=buildPlan(new Date(from.mix),new Date(from.bake),from.shape);
    // A day's plan may give the rise more than it needs: what it needs is the measure then.
    return {bulkFermHours:Math.min(plan.bulkFermHours,sourdoughBulkH(styleKey??'pain_levain',kitchenTemp)*levainBulkFactor)};}catch{return null;}};
  const nightCount=(actions:{id:string;at:Date}[])=>{const n=newNightHandsOn(actions,blocks);return {steps:n.length,wakeUps:n.filter(step=>isDeepNight(step)).length};};
  const actionsOf=(mix:number,bake:number,shape:PlanShape|undefined)=>{try{return buildPlan(new Date(mix),new Date(bake),shape).availabilityActions??[];}catch{return [];}};
  /** The shape an entered yeast amount takes for this mix and bake (the one builder, `entryPlan`); undefined without one. */
  const enteredShapeFor=(bake:number):PlanShape|undefined=>{
    if(effectiveYeastOverride===undefined||!yeastEntryBase)return undefined;
    try{const o:YeastEntryInput={...yeastEntryBase,bake:new Date(bake),now:Date.now(),defaultWindow:entryDefaultWindow,preferment:entryPrefOptions(effectivePrefYeastOverride,blocks)};
      const plan=cachedEntryPlan(effectiveYeastOverride,o);return plan?plan.shape:entryPlanShape(effectiveYeastOverride,o);}catch{return undefined;}
  };
  /** A preferment done, or started, at `at`: the planned mix, else the nearest one its window allows, dinner unchanged. */
  const prefermentRule=(at:number,from:PlanPoint,lastResort=false):RemainingAnswer|null=>{
    if(!commercialMethod||commercialMethod==='none')return null;
    const was=actionsOf(from.mix,from.bake,from.shape);
    const ask=(last:boolean,allowed=nightCount(was))=>remainingPlan({step:'preferment',at,planned:{mix:from.mix,bake:from.bake},doughMs:from.bake-from.mix,
      prefWindow:commercialPrefermentWindow(commercialMethod,prefGoesInFridge,kitchenTemp,styleKey??'',fridgeTemp)??null,
      check:(mix,bake)=>{const r=startNowPlan(at,mix,bake,from.shape);return r?{ok:r.valid,actions:r.schedule?.availabilityActions??[]}:null;},
      nights:nightCount,allowedNights:allowed,lastResort:last});
    // TRIAL: a dough shaped by the busy times alone keeps its bake for a step a little after 22:00 (never one more in 23:00–06:00).
    return ask(lastResort)??(BLOCKER_SHAPED.has(styleKey??'')&&!lastResort?ask(false,{...nightCount(was),steps:Infinity}):null);
  };
  /** Round 117 (F1): the recipe of a dough not mixed yet, its poolish or biga as made: only the final dough is dosed anew
   *  (the rule `recipe` follows before the mix). */
  const freshDoughFor=(fact:BakeExecution,plan:ScheduleResult,mix:number):NonNullable<typeof recipe>|null=>{
    const next=formulaRecipeFor(fact,plan,fact.method==='none'?0:(mix-fact.actualAt)/3600000),made=fact.recipe.preferment;
    return next&&!next.protocolIssue?{...next,...(next.preferment&&made?{preferment:withMadeYeast(next.preferment,made,next.yeast)}:{})}:null;
  };
  /** A dough mixed at `at`, with what is in the bowl. The shapes tried: the plan's own, then an entered amount's for this
   *  time. Steps ticked since keep their times (R2). */
  const mixedRule=(at:number,from:PlanPoint,used:NonNullable<typeof recipe>|'fresh',fact:BakeExecution|undefined):RemainingAnswer&{shape?:PlanShape;moves:boolean}=>{
    const mix=new Date(at),done=doneStepTimes().filter(t=>t>+startTime+60000),old=(schedule?.availabilityActions??[]).filter(a=>+a.at>+startTime+60000);
    const early=(actions:{id:string;at:Date}[])=>actions.filter(a=>!/^(mix|autolyse)/.test(a.id));
    const holds=(plan:ScheduleResult)=>!done.length||pastBroken(early(old),early(plan.availabilityActions??[]),done,-Infinity)===null;
    // Round 149: a sourdough keeps its bake only while its first rise keeps most of the planned one (`firstRiseKept`).
    const rise=plannedRise(from);
    const bestOf=(bake:number)=>{
      let first:{shape?:PlanShape;plan:ScheduleResult;verdict:ReturnType<typeof doughVerdict>}|null=null;
      const entered=effectiveYeastOverride!==undefined;
      for(const shape of [()=>from.shape,...(done.length?[()=>exitLeadMin]:[]),...(entered?[()=>enteredShapeFor(bake)]:[])]){
        const s=shape();
        try{const plan=buildPlan(mix,new Date(bake),s);if(!holds(plan))continue;
          const judged=doughVerdict(plan,mix,used==='fresh'?fact&&freshDoughFor(fact,plan,+mix)||undefined:used,fact),verdict=judged==='ok'&&!firstRiseKept(rise,plan)?'late':judged,found={shape:s,plan,verdict};if(verdict==='ok')return found;first??=found;}catch{/* not buildable */}
      }
      return first;
    };
    // Round 151: the plan kept runs a step into a busy time the plan before it was clear of: the same bake with the first rise
    // ended in the fridge as the busy time starts (`bedShape`), when that clears it and the dough still holds the plan.
    const clashesOf=(actions:{id:string;at:Date}[])=>findAvailabilityConflicts(actions.filter(a=>!/^(mix|autolyse)/.test(a.id)),blocks).length;
    const best=(bake:number)=>{
      const kept=bestOf(bake);if(!kept||done.length||effectiveYeastOverride!==undefined)return kept;
      const now=clashesOf(kept.plan.availabilityActions??[]),had=clashesOf(actionsOf(from.mix,from.bake,from.shape));
      if(now<=had)return kept;
      const shape=bedShape(from.shape);
      try{const plan=buildPlan(mix,new Date(bake),shape);if(clashesOf(plan.availabilityActions??[])>had||!holds(plan))return kept;// never a shorter rise for a night step fewer
        const judged=doughVerdict(plan,mix,used==='fresh'?fact&&freshDoughFor(fact,plan,+mix)||undefined:used,fact);
        return judged==='ok'&&firstRiseKept(rise,plan)?{shape,plan,verdict:judged}:kept;}catch{return kept;}
    };
    const planned=best(from.bake);
    // No plan from this time keeps the steps already done: the time is recorded, the plan stays (R2).
    if(!planned&&done.length)return {mix:+startTime,bake:+eatTime!,sameBake:true,ok:!executionClash,shape:exitLeadMin,moves:false};
    const answer=remainingPlan({step:'mix',at,planned:{mix:from.mix,bake:from.bake},doughMs:from.bake-from.mix,prefWindow:null,
      check:(_mix,bake)=>{const b=+bake===from.bake?planned:best(+bake);return b?{ok:b.verdict==='ok',early:b.verdict==='early',actions:b.plan.availabilityActions??[]}:null;},
      nights:nightCount,allowedNights:nightCount(planned?.plan.availabilityActions??[]),lastResort:used==='fresh'});
    const bake=answer?.bake??from.bake;
    return {...(answer??{mix:at,bake,sameBake:true,ok:false}),shape:(bake===from.bake?planned:best(bake))?.shape??from.shape,moves:true};
  };
  /** Round 155 (Priyanka, 20:45, asleep from 10:00pm: "the times will follow", and the folds ran to 1:15am with nothing offered): what
   *  a levain dough mixed now puts in the busy times the plan was clear of. Reads plans, changes none. */
  function mixNowClash():string|null{
    if(!recipe||!eatTime||!schedule)return null;
    try{
      const fr=locale==='fr',from=planPoint(),p=mixedRule(Date.now(),from,recipe,undefined),hits=(acts:{id:string;at:Date}[])=>findAvailabilityConflicts(acts.filter(a=>!/^(mix|autolyse)/.test(a.id)),blocks);
      const now=hits(actionsOf(p.mix,p.bake,p.shape)),had=hits(actionsOf(from.mix,from.bake,from.shape)).length;
      if(now.length<=had)return null;
      const asleep=now.some(c=>c.action.at&&blocks.some(b=>b.label?.endsWith(' night')&&+c.action.at>=+b.from&&+c.action.at<+b.to)),last=formatClock(roundToQuarter(new Date(Math.max(...now.map(c=>+c.action.at)))),locale),n=now.length;
      return fr?`En commençant maintenant, ${n===1?'une étape tombe':`${n} étapes tombent`} ${asleep?'pendant la nuit':'pendant vos indisponibilités'}, la dernière à ${last}.`:`Starting now puts ${n===1?'one step':`${n} steps`} ${asleep?'in your night':'in your busy times'}, the last at ${last}.`;
    }catch{return null;}
  }
  /** Applies a record's plan: the times, what undo gives back, the one line that says what moved. */
  function applyRecord(o:{execution?:BakeExecution;mixExecution?:MixExecution;mix:number;bake:number;prefH:number;ok:boolean;remaining:RemainingPlan;say:boolean}){
    if(o.say&&recipeGenerated){setChangeBase(acceptedSnapRef.current);setPlanMoved({from:+startTime,to:o.mix,...(eatTime&&o.bake!==+eatTime?{bakeFrom:+eatTime}:{})});}
    const accepted=acceptedPlan&&eatTime&&o.bake!==+eatTime?{...acceptedPlan,bakeAt:o.bake}:acceptedPlan;
    setExecution(o.execution);if(o.mixExecution)setMixExecution(o.mixExecution);
    setReplanRequested(false);setStarterRecoveryPending(false);setStartTime(new Date(o.mix));if(eatTime&&o.bake!==+eatTime)setEatTime(new Date(o.bake));setPrefOffsetH(o.prefH);setTimingOverrides({});setSessionRestored(true);
    setScheduleCandidateValid(o.ok);setExecutionClash(!o.ok);setRemaining(o.remaining);setAcceptedPlan(accepted);
    saveSession(buildSessionPayload({execution:o.execution,...(o.mixExecution?{mixExecution:o.mixExecution}:{}),starterRecoveryPending:false,startTime:o.mix,eatTime:o.bake,prefOffsetH:o.prefH,timingOverrides:{},executionClash:!o.ok,remaining:o.remaining,acceptedEatTime:accepted?.bakeAt}));
    if(destination!=='protocol'&&destination!=='service')openDestination('recipe');
  }
  /** Undo of a record: the plan as it was before it (R1: no fact, no change). */
  function undoRecord(which:'pref'|'mix'){
    const point=remaining?.before?.[which],direct=which==='mix'&&!mixExecution;
    const cleared={...(which==='pref'||direct?{execution:undefined}:{}),...(which==='mix'?{mixExecution:undefined}:{}),executionClash:false};
    if(which==='pref'||direct)setExecution(undefined);
    if(which==='mix')setMixExecution(undefined);
    setExecutionClash(false);
    // Later steps are done: the plan they were done on stays (R2).
    if(!point||which==='mix'&&doneAfterMix()){saveSession(buildSessionPayload(cleared));return;}
    const bake=bakeWanted(point),next=which==='mix'&&remaining?.before?.pref?{key:remainingKeyNow,mix:point.mix,bake,before:{pref:remaining.before.pref}}:null;
    setStartTime(new Date(point.mix));setEatTime(new Date(bake));setPrefOffsetH(point.prefH);setPreheatExtraMin(point.extra);setRemaining(next);setPlanMoved(null);setChangeBase(null);
    const accepted=acceptedPlan?{...acceptedPlan,bakeAt:bake}:acceptedPlan;setAcceptedPlan(accepted);
    saveSession(buildSessionPayload({...cleared,startTime:point.mix,eatTime:bake,prefOffsetH:point.prefH,preheatExtraMin:point.extra,remaining:next??undefined,acceptedEatTime:accepted?.bakeAt}));
  }
  // A tap ("Step done", "Yes, at …", "Already done") records the plan's time and states none; only a time the
  // baker gives ("Different time?") is shown and moves the plan (18 Nov 2026 retention round 4, owner's design).
  function markPreparationMade(at:number,tap=false,started=false) {
    try{confirmationAt.current=Date.now();}catch{}
    if(tap)at=plannedPreparationAt;
    if(!recipe||!commercialMethod||!eatTime||!Number.isFinite(at)||(!tap&&at>Date.now()))return;
    const direct=commercialMethod==='none',from=beforeRecord(direct?'mix':'pref');
    const planned=direct?from.mix:from.mix-from.prefH*3600000;
    const recordedAt=Math.max(Date.now(),at),stated=!tap&&at!==planned;
    const actual:BakeExecution=execution?{...execution,actualAt:at,recordedAt,stated,started:undefined,planAt:undefined}:{method:commercialMethod,actualAt:at,recordedAt,stated,...(started?{started:true}:{}),...lateAnswer(null,planned,Date.now(),false,direct?mixOnTimeMs:undefined),inFridge:prefGoesInFridge,prefHours:prefOffsetH,prefWindow:commercialPrefermentWindow(commercialMethod,prefGoesInFridge,kitchenTemp,styleKey??'',fridgeTemp),recipe};
    // Recorded within the plan's 15 minutes (round 11, Maya: mixed 1 min early): the dough in the bowl is the plan's.
    const onPlan=recordedOnPlan(at,planned),before={...remaining?.before,[direct?'mix':'pref']:from};
    if(direct){
      const plan=onPlan&&!doneAfterMix()?{mix:at,bake:from.bake,ok:true,shape:from.shape,moves:true}:mixedRule(at,from,actual.recipe,actual);
      applyRecord({execution:plan.moves?actual:{...actual,planAt:plan.mix},mix:plan.mix,bake:plan.bake,prefH:0,ok:plan.ok,say:!tap&&!onPlan,
        remaining:{key:remainingKeyNow,mixed:true,mix:plan.mix,bake:plan.bake,...(plan.shape!==undefined?{shape:plan.shape}:{}),before}});
      return;
    }
    // The dough it went into is mixed: the time is a fact on its step, the plan runs from the mix.
    if(mixExecution){const next={...actual,planAt:planExecution?.actualAt??at};setExecution(next);saveSession(buildSessionPayload({execution:next}));return;}
    const plan:RemainingAnswer=onPlan?{mix:from.mix,bake:from.bake,sameBake:true,ok:true}:prefermentRule(at,from)??{mix:from.mix,bake:from.bake,sameBake:true,ok:false};
    applyRecord({execution:actual,mix:plan.mix,bake:plan.bake,prefH:(plan.mix-at)/3600000,ok:plan.ok,say:!tap&&!onPlan,remaining:{key:remainingKeyNow,mix:plan.mix,bake:plan.bake,before}});
  }
  function markMixMade(at:number,prepared=execution,tap=false,started=false,rescued?:RescuePlan) {
    try{confirmationAt.current=Date.now();}catch{}
    if(tap)at=recordedMixAt===undefined?+startTime:beforeRecord('mix').mix;
    if(!recipe||!eatTime||!Number.isFinite(at)||(!tap&&!started&&at>Date.now()))return;
    // The dough cannot be mixed before its preferment: a preferment recorded later than the planned mix (it was
    // confirmed late) moves the mix to it rather than leaving "Yes, at …" without effect (17 Nov 2026 retention round 2).
    if(prepared&&at<prepared.actualAt){if(prepared.actualAt>Date.now())return;at=prepared.actualAt;}
    const from=beforeRecord('mix'),used=mixExecution?.recipe??rescued?.recipe??recipe,onPlan=!rescued&&recordedOnPlan(at,from.mix);
    const plan=rescued?{...rescued,ok:true,moves:true}:onPlan&&!doneAfterMix()?{mix:at,bake:from.bake,ok:true,shape:from.shape,moves:true}:mixedRule(at,from,used,prepared);
    const actual:MixExecution={actualAt:at,recordedAt:Math.max(Date.now(),at),recipe:used,stated:!tap&&at!==from.mix,...(started?{started:true}:{}),...(plan.moves?{}:{planAt:plan.mix}),...lateAnswer(mixExecution,from.mix,Date.now(),started,mixOnTimeMs)};
    // Recording the mix never routes into setup and never gates the guide: the dough exists, the steps that
    // follow are what the baker needs. A plan that no longer fits is said in Preparation (17 Nov 2026 retention round 2).
    applyRecord({execution:prepared,mixExecution:actual,mix:plan.mix,bake:plan.bake,prefH:prepared?(plan.mix-(prepared.planAt??prepared.actualAt))/3600000:prefOffsetH,ok:plan.ok,say:!tap&&!onPlan,
      remaining:{key:remainingKeyNow,mixed:true,mix:plan.mix,bake:plan.bake,...(plan.shape!==undefined?{shape:plan.shape}:{}),before:{...remaining?.before,mix:from}}});
  }
  // ── Round 72 (1): "I'm starting now" on the preview's first step ─────────────────────────────────────────────────
  // Pressed 14 days early it marked the poolish made and showed "Poolish · 326 h 30", and Undo left the moved plan. Now the
  // start is judged first: (a) a plan that still holds with the step at now (a preferment within its own window, a direct
  // dough within half an hour) is recorded and said in the "Plan updated" line; (b) a plan that needs other times (a new mix
  // for the preferment, a new timing for the dough) is shown in a sheet before anything is recorded; (c) a start too early
  // for this bake keeps the plan, or finds a bake time starting now. Undo restores the bake as it was (session snapshot).
  type StartNowAsk={kind:'revised'|'early';step:'preferment'|'mix'|'feed'|'other';at:number;plannedAt:number;mix?:number;bake?:number;yeastFrom?:number;yeastTo?:number;done?:()=>void;find?:{mix:number;bake:number;sameHour?:boolean}|null};
  const [startNowAsk,setStartNowAsk]=useState<StartNowAsk|null>(null);
  // Round 77 (A): the bake "Find a bake time starting now" proposed, said in one line on the bake-time question while it is the bake shown.
  const [startNowProposal,setStartNowProposal]=useState<number|null>(null);
  useEffect(()=>{if(activeTab!=='setup')setStartNowProposal(null);},[activeTab]);
  const START_NOW_UNDO_KEY='bh_start_now_undo_v1';
  const startNowExec=(at:number,mix:Date,fresh?:NonNullable<typeof recipe>):BakeExecution|null=>{
    if(!recipe||!commercialMethod)return null;
    const prefHours=commercialMethod==='none'?0:(+mix-at)/3600000;
    return {method:commercialMethod,actualAt:at,recordedAt:Math.max(Date.now(),at),stated:true,inFridge:prefGoesInFridge,prefHours,prefWindow:commercialPrefermentWindow(commercialMethod,prefGoesInFridge,kitchenTemp,styleKey??'',fridgeTemp),recipe:fresh??recipe};
  };
  // The plan with the start at `at`, the mix and the bake given; judged as a recorded start is (busy times, the preferment's
  // window, the dough's readiness), the amounts being the plan's own (nothing is in the bowl yet).
  const startNowPlan=(at:number,mix:Date,bake:Date,shape:PlanShape|undefined=exitLeadMin)=>{
    const exec=startNowExec(at,mix);
    if(!exec||+mix<at-60000)return null;
    try{return validateConfirmedBake({...poolishInputs,fridgeTimeH:customRules&&yeastPctOverride===undefined?fridgeTimeH:undefined,execution:exec,start:commercialMethod==='none'?new Date(at):mix,bake,blocks,kitchenTemp,fridgeTemp,styleKey:styleKey??'',flourStrength,preheatMin:planPreheatMin,exitLeadMin:shape,planLadder,mixerType:mixerType??'hand',numItems,mixingBatches:selectedMixingBatches});}catch{return null;}
  };
  const startNowValid=(at:number,mix:Date,bake:Date)=>!!eatTime&&!!startNowPlan(at,mix,bake)?.valid;
  const startNowRecipe=(at:number,mix:Date,bake:Date,shape:PlanShape|undefined=exitLeadMin)=>{
    if(!styleKey||!ovenType||!yeastType||!commercialMethod)return null;
    try{
      const plan=buildSchedule(mix,bake,blocks,kitchenTemp,planPreheatMin,mixerType??'hand',styleKey,numItems,selectedMixingBatches,false,levainBulkFactor,shape,planLadder);
      const prefHours=commercialMethod==='none'?undefined:(+mix-at)/3600000;
      return calculateRecipe(styleKey,ovenType as OvenType,numItems,itemWeight,kitchenTemp,humidity,plan,fridgeTemp,yeastType,tab==='custom'?'custom':'simple',mixerType??'hand',manualHydration,manualOil,manualSugar,flourChosen?flourBlend:undefined,commercialMethod,priorityOverride,prefermentFlourPct??prefermentFlourPctFor(styleKey,commercialMethod).suggested,manualSalt,targetDoughTemp,flourInFridge,wasteAllowance,prefGoesInFridge,feedToMixH,prefHours,measuredFlourTemp,prefTempForBalance,totalFlourTarget);
    }catch{return null;}
  };
  // A bake time starting now (the bake-time search's rules: a bake between 7:00am and 11:00pm, no hands-on step in the night the
  // plan on screen did not already have): the requested clock time on the nearest day that plans, else the nearest bake on
  // the quarter hour within two days; the preferment starts now, its mix anywhere in its own window (nearest the plan's
  // own dough length).
  const findBakeStartingNow=(at:number):{mix:number;bake:number;sameHour:boolean}|null=>{
    if(!eatTime||!commercialMethod)return null;
    const nights=nightCount;
    return findBakeStartingNowAt({at,requestedBake:+eatTime,doughMs:+eatTime-+startTime,
      prefWindow:commercialMethod==='none'?null:commercialPrefermentWindow(commercialMethod,prefGoesInFridge,kitchenTemp,styleKey??'',fridgeTemp)??null,
      check:(mix,bake)=>{const r=startNowPlan(at,mix,bake);return r?{valid:r.valid,actions:r.schedule?.availabilityActions??[]}:null;},
      nights,allowedNights:nights(schedule?.availabilityActions??[])});
  };
  // Round 75 (5): no bake time starting now passes the night rule (the reviewer's 11:30pm tap, a poolish planned 6 days
  // ahead): "Find a bake time starting now" still answers. It opens the bake-time question on a proposed date (the
  // earliest day whose plan at the requested time is valid from now, else tomorrow at that time); nothing is recorded,
  // the question's own sheet says what the plan asks, and Back to Recipe restores the plan.
  // Round 77 (A): every "Find a bake time starting now" of a commercial dough lands here (it recorded the start with the
  // found bake when the night rule passed; nothing is recorded now until the baker applies the bake time). The proposal is
  // the found bake at the requested clock time, else the earliest day whose plan at that time is valid from now. The
  // picker is remounted on it: a Simple picker already mounted kept its own pending bake (the reviewer's Thu 24 Dec).
  function openProposedBakeTime(at:number,found?:{bake:number;sameHour?:boolean}|null){
    if(!eatTime)return;
    const prefWindow=commercialMethod&&commercialMethod!=='none'?commercialPrefermentWindow(commercialMethod,prefGoesInFridge,kitchenTemp,styleKey??'',fridgeTemp)??null:null;
    const proposal=found?.sameHour?{bake:found.bake,feasible:true}:proposedBakeStartingNow({at,requestedBake:+eatTime,doughMs:+eatTime-+startTime,prefWindow,
      check:(mix,bake)=>{if(!commercialMethod||yeastType==='sourdough')return null;const r=startNowPlan(at,mix,bake);return r?{valid:r.valid,actions:r.schedule?.availabilityActions??[]}:null;}});
    rememberGoodPlan();setSessionRestored(false);setEatTime(new Date(proposal.bake));setStarterPlanResetKey(k=>k+1);
    setStartNowProposal(proposal.feasible?proposal.bake:null);backToBakeTime();
  }
  function snapshotStartNow(kind:'preferment'|'mix'|'feed'|'other'){
    try{localStorage.setItem(START_NOW_UNDO_KEY,JSON.stringify({id:journalId??currentJournalId(),kind,session:buildSessionPayload()}));}catch{}
  }
  // Undo of a start recorded by "I'm starting now": the whole bake as it was before the tap (plan, records, preview).
  function undoStartNow(kind:'preferment'|'mix'|'feed'|'other'):boolean{
    try{
      const raw=localStorage.getItem(START_NOW_UNDO_KEY);if(!raw)return false;
      const kept=JSON.parse(raw) as {id:string|null;kind:string;session:SessionData};
      if(kept.id!==(journalId??currentJournalId())||kept.kind!==kind)return false;
      localStorage.removeItem(START_NOW_UNDO_KEY);
      applySession(kept.session);saveSession(kept.session);
      return true;
    }catch{return false;}
  }
  function recordStartNow(at:number,mix:Date,bake:Date,prefBegun=false,shape:PlanShape|undefined=exitLeadMin,valid=true){
    if(!eatTime||!commercialMethod)return;
    const before={...remaining?.before,[commercialMethod==='none'?'mix':'pref']:planPoint()};
    snapshotStartNow(commercialMethod==='none'?'mix':'preferment');
    const fresh=commercialMethod==='none'&&effectiveYeastOverride!==undefined?recipe!:startNowRecipe(at,mix,bake,shape)??recipe!;
    // Round 104: starting the dough now is a start, not a finished mix (the mix step stays Now for its own length).
    // Round 110 (1.2): the rescue card's "Start now" for a poolish or biga is a start too (`prefStarted`).
    // Round 113: the dough starts on the quarter hour the plan is shown on (`startedAt`).
    const exec={...startNowExec(at,mix,fresh)!,...(commercialMethod==='none'||prefBegun?{started:true}:{})};
    const start=commercialMethod==='none'?new Date(at):mix;
    setChangeBase(acceptedSnapRef.current);setPlanMoved({from:+startTime,to:+start,...(+bake!==+eatTime?{bakeFrom:+eatTime}:{})});
    const accepted=acceptedPlan?{...acceptedPlan,startTime:+start,preparationAt:at,bakeAt:+bake}:acceptedPlan;
    setExecution(exec);setReplanRequested(false);setStartTime(start);setEatTime(bake);setPrefOffsetH(exec.prefHours);setTimingOverrides({});setSessionRestored(true);setScheduleCandidateValid(valid);setExecutionClash(!valid);setAcceptedPlan(accepted);
    const next:RemainingPlan={key:remainingKeyNow,...(commercialMethod==='none'?{mixed:true as const,...(shape!==undefined?{shape}:{})}:{}),mix:+start,bake:+bake,before};
    setRemaining(next);
    saveSession(buildSessionPayload({execution:exec,remaining:next,startTime:+start,eatTime:+bake,prefOffsetH:exec.prefHours,timingOverrides:{},executionClash:!valid,acceptedStartTime:accepted?.startTime,acceptedPreparationAt:accepted?.preparationAt,acceptedEatTime:accepted?.bakeAt}));
  }
  function startNow(request:{kind:'preferment'|'mix'|'feed'|'other';plannedAt:number;event?:StarterEvent;done:()=>void}){
    const at=Date.now();
    if(!eatTime||!recipe){request.done();return;}
    const commercial=!!commercialMethod&&yeastType!=='sourdough'&&(request.kind==='preferment'||request.kind==='mix');
    // Round 141 (Ruth: tapped at 7:58pm for 8:00pm, forgotten; at 8:33pm "Have you started the dough?"): a start on plan is recorded.
    if(request.kind==='mix'&&recordedOnPlan(at,+startTime)){snapshotStartNow('mix');recordMixAt(at,true);return;}
    if(!commercial){
      // A starter step (or any other first step) the plan can take: as before. Further off: keep the plan, or plan from now.
      if(Math.abs(at-request.plannedAt)<=2*3600000){snapshotStartNow(request.kind);request.done();return;}
      setStartNowAsk({kind:'early',step:request.kind,at,plannedAt:request.plannedAt,done:request.done});return;
    }
    if(request.kind==='preferment'&&commercialMethod!=='none'){
      // (a) the preferment longer or shorter, the mix as planned, within its window.
      if(startNowValid(at,startTime,eatTime)){recordStartNow(at,startTime,eatTime);return;}
      // (b) another mix within the preferment's window, the bake kept: the one nearest the planned mix.
      const kept=prefermentRule(at,planPoint()),best=kept?.sameBake?kept.mix:null;
      if(best!==null){setStartNowAsk({kind:'revised',step:'preferment',at,plannedAt:request.plannedAt,mix:best,bake:+eatTime});return;}
    }else if(request.kind==='mix'){
      if(recordedOnPlan(at,+startTime)){snapshotStartNow('mix');request.done();return;}
      if(startNowValid(at,new Date(at),eatTime)){
        if(Math.abs(at-+startTime)<=30*60000){recordStartNow(at,new Date(at),eatTime);return;}
        const was=recipe.yeast?.convertedGrams,now=startNowRecipe(at,new Date(at),eatTime)?.yeast?.convertedGrams;
        setStartNowAsk({kind:'revised',step:'mix',at,plannedAt:request.plannedAt,mix:at,bake:+eatTime,yeastFrom:was,yeastTo:now});return;
      }
    }
    // (c) too early (or too late) for this bake.
    setStartNowAsk({kind:'early',step:request.kind,at,plannedAt:request.plannedAt,find:findBakeStartingNow(at)});
  }
  // A new bake time after the mix (round 26, B1.4): the recorded mix stays the plan's start, the remaining steps are
  // rebuilt to the new bake and judged as a recorded mix is (busy times, the yeast in the bowl).
  const doneStepTimes=():number[]=>{try{const id=journalId??currentJournalId();return id?guideDoneTimes(id):[];}catch{return [];}};
  // Round 113 (R2, R3): the plan for a bake moved after the mix, built from the plan the mix was recorded on (never from
  // the last move): the editor describes it, checks it and applies it, one object. A take-out or a preheat already done
  // keeps its time (the proof, or a longer preheat, takes the difference). A step ticked in the guide, and every step
  // planned before it, stays as it is; a bake time that would move one is not applied, and the editor names the nearest.
  // Round 115: the longer bulk the plan was made with stays, unless the new bake no longer fits it: then today's bulk. The
  // base remembers it, so a bake moved back has its longer bulk again (R3).
  // Round 122 (p7, three runs: the balls out, dinner later still, refused with nothing to do): the balls go back in the
  // fridge now and come out again their shortest time before the new bake, when they have not been out too long for it.
  // The plan is the engine's own, its take-out kept at that lead; the take-out's tick goes with it.
  // Round 124: the hours out before they went back count towards their one limit out of the fridge.
  const ballsUsedH=remainingNow?remaining?.backUsedH??0:0,ballsMaxH=()=>{const max=ballTimeOut(styleKey??'',kitchenTemp,yeastType==='sourdough')?.maxH;return max===undefined?undefined:Math.max(0,max-ballsUsedH);};
  const ballsBackFor=(bake:Date,done:number[],now=Date.now())=>{
    const exit=schedule?.coldRetard2End?+schedule.coldRetard2End:null,time=bakeType==='pizza'&&styleKey?ballTimeOut(styleKey,kitchenTemp,yeastType==='sourdough'):null;
    if(exit===null||!time||(!done.includes(exit)&&exit>now)||done.some(t=>t>exit+60000&&t!==+(schedule?.preheatStart??NaN)/* round 148 (Paolo): an oven already on is no reason to refuse the fridge */)||now>=+bake)return null;
    const again=Math.round((+bake-time.minH*3600000)/900000)*900000,out=Math.max(0,now-(guideClock?.tickedAt?.[String(exit)]??exit))+ballsUsedH*3600000;
    if(again<now+30*60000||out+(+bake-again)>time.maxH*3600000+60000)return null;
    const found=bakeMoveAt(bake,done.filter(t=>t!==exit),plainLevainFactor,Math.round((+bake-again)/60000));
    return found?.move.ok&&(found.move.plan.availabilityActions??[]).some(a=>a.id.startsWith('cold-out-2')&&+a.at===again)?{...found,long:false,exit,again,lead:Math.round((+bake-again)/60000),usedH:out/3600000}:null;
  };
  /** Round 152 (Ken: dinner moved at noon, the tray then taken out 45 minutes later with it, and at 6:00pm a quarter hour more read
   *  "put the dough back in the fridge now"): how far the take-out already stands from the plan the mix was recorded on. A later
   *  move read only a held plan's own `out`, so an earlier one made by the engine counted as dough left out. */
  const outMovedBy=(base:NonNullable<RemainingPlan['base']>):number=>{
    if(!remainingNow||moveMixAt===undefined||!schedule?.coldRetardEnd)return 0;
    if(typeof remainingNow.shape==='object'&&remainingNow.shape.held)return remainingNow.shape.held.out??0;
    const outOf=(p:ScheduleResult)=>+(p.recorded?.plannedOut??p.coldRetardEnd??NaN);
    try{const by=outOf(schedule)-outOf(buildPlan(new Date(moveMixAt),new Date(base.bake),base.shape,base.extra,yeastType==='sourdough'&&base.long?plainLevainFactor*coolBulkStretch(kitchenTemp):plainLevainFactor));return Number.isFinite(by)?by:0;}catch{return 0;}
  };
  // Round 145 (owner, 1 Jan 2027: "a filled tray whose dinner moves far later is refused"): a shaped loaf or tray goes back in
  // the fridge now, out again in time to finish rising, while its whole fermentation, from the mix, stays under 115 % of the one
  // it was weighed for (round 154: the same limit as on the counter; chillBack.ts).
  // Already in there for this, it stays in longer; once out, it does not go back.
  const doughBackFor=(bake:Date,done:number[],now=Date.now())=>{
    if(moveMixAt===undefined||!schedule||!eatTime||!recipe||!styleKey||isUnleavened||bakeType==='pizza'&&ballTimeOut(styleKey,kitchenTemp,yeastType==='sourdough'))return null;
    const held=remainingNow&&typeof remainingNow.shape==='object'?remainingNow.shape:undefined,cur=held?.chill;
    if(cur&&now>=cur.to)return null;
    const shaped=+(schedule.recorded?.shapedAt??+schedule.divideBallTime+(schedule.divisionMinutes??15)*60000);
    if(!(shaped<=now))return null;
    const base=remainingNow&&remaining?.base?remaining.base:{bake:+eatTime,extra:preheatExtraMin,...(exitLeadMin!==undefined?{shape:exitLeadMin}:{})};
    const at2=schedule.coldRetard2Start,end2=schedule.coldRetard2End,out2=end2?guideClock?.tickedAt?.[String(+end2)]??+end2:0;
    const planned=at2&&end2&&out2>+at2&&!cur?[{from:+(schedule.recorded?.chilledAt??at2),to:out2}]:at2&&end2?[{from:+at2,to:+end2}]:[];
    const cold=!!schedule.coldRetard1End&&Math.abs(+schedule.divideBallTime-+schedule.coldRetard1End)<=30*60000;
    const before=doughHeq({...schedule,chill:undefined,bakeStart:new Date(shaped)});
    const back=chillBack({beforeHeq:Number.isFinite(before)?before:0,now:cur?.from??Math.round(now/300000)*300000,from:shaped,startC:cold?fridgeTemp:kitchenTemp,plannedBake:base.bake+outMovedBy(base),planned,bake:+bake,...(cur?{earliestOut:now+60000}:{}),busy:at=>blocks.some(b=>busyHit({id:'cold-out-2',at:new Date(at)},+b.from,+b.to)),kitchenTemp,fridgeTemp,massG:recipe.totalDough/Math.max(1,numItems),hydrationPct:recipe.hydration});
    if(!back)return null;
    const from={...(typeof base.shape==='object'&&base.shape?.held?base.shape.held:{bake:base.bake,...(base.shape!==undefined?{shape:base.shape}:{})}),...(outMovedBy(base)?{out:outMovedBy(base)}:{})};
    const long=yeastType==='sourdough'&&(remainingNow&&remaining?.base?!!remaining.base.long:longBulk),factor=long?plainLevainFactor*coolBulkStretch(kitchenTemp):plainLevainFactor;
    const shape:PlanShape={rtScale:1,held:from,chill:back.chill};
    try{const plan=buildPlan(new Date(moveMixAt),bake,shape,base.extra,factor);
      if(+plan.preheatStart<now&&!done.includes(+plan.preheatStart))return null;
      return {move:{ok:true as const,plan,fine:true,shape,extra:base.extra},base:{...base,...(long?{long:true as const}:{})},long,chill:back.chill};}catch{return null;}
  };
  /** Dough back in the fridge for this plan, or null. */
  const chillNow=remainingNow&&typeof remainingNow.shape==='object'?remainingNow.shape.chill??null:null;
  const bakeMoveFor=(bake:Date,done=doneStepTimes())=>{
    // Round 123 (p7): balls already put back once keep their shortest time out for any later move, until they are out again.
    if(remainingNow&&remaining?.backLead!==undefined&&schedule?.coldRetard2End&&!done.includes(+schedule.coldRetard2End)){
      const again=bakeMoveAt(bake,done,plainLevainFactor,remaining.backLead);
      if(again?.move.ok)return {...again,long:false};
    }
    const long=yeastType==='sourdough'&&(remainingNow&&remaining?.base?!!remaining.base.long:longBulk);
    const factor=long?plainLevainFactor*coolBulkStretch(kitchenTemp):plainLevainFactor;
    const kept=<T extends NonNullable<ReturnType<typeof bakeMoveAt>>|null>(m:T):T=>m&&m.move.ok&&overRisen(m.move.plan,bake,m.base,factor)?{...m,move:{ok:false as const,why:'past' as const}}:m;
    let own=kept(bakeMoveAt(bake,done,factor));
    if(!own)return null;
    // Round 130 (Omar: his focaccia in the tray since 3:30, nothing ticked, 9:00pm refused with "a step would fall in the
    // past"): when no plan has the steps gone by still to come, they were done as planned.
    if(!own.move.ok&&own.move.why==='past'){const gone=(schedule?.availabilityActions??[]).filter(a=>a.id!=='bake'&&a.id!=='preheat'&&+a.at<Date.now()).map(a=>+a.at),lived=gone.length?kept(bakeMoveAt(bake,[...done,...gone],factor)):null;if(lived?.move.ok)own=lived;}
    const plain=long&&!(own.move.ok&&own.move.fine)?kept(bakeMoveAt(bake,done,plainLevainFactor)):null;
    const short=!!plain&&plain.move.ok&&(plain.move.fine||!own.move.ok);
    if(!own.move.ok&&!short){const held=heldMove(bake,done,factor);if(held)return {...held,base:{...held.base,...(long?{long:true as const}:{})},long};}
    return {...(short?plain!:own),base:{...own.base,...(long?{long:true as const}:{})},long:long&&!short};
  };
  /** Round 154 (owner, 2 Jan 2027, "Yes. Go ahead"): one limit for a shaped dough whose bake moves later, on the counter as in
   *  the fridge: its whole fermentation, from the mix, stays within MOVE_MAX_SHARE of the plan it was weighed for. Balls out of
   *  the fridge keep their own rule (`ballTimeOut`). The take-out counts at the time it was really done. */
  const overRisen=(plan:ScheduleResult,bake:Date,base:NonNullable<RemainingPlan['base']>,factor:number):boolean=>{
    if(moveMixAt===undefined||!schedule||!eatTime||+bake<=+eatTime||!shapedNow())return false;
    if(ballsOwnRule())return false;
    const exit=schedule.coldRetardEnd?+schedule.coldRetardEnd:null,at=exit===null?undefined:guideClock?.tickedAt?.[String(exit)];
    const real=exit!==null&&at!==undefined&&Math.abs(at-exit)>=900000&&+(plan.coldRetardEnd??0)===exit?new Date(at):null,was=(d?:Date|null)=>real&&d&&+d===exit?real:d;
    const lived:ScheduleResult={...plan,...(schedule.recorded&&!plan.recorded?{recorded:schedule.recorded}:{}),
      ...(real?{coldRetard1End:was(plan.coldRetard1End)??null,coldRetard2End:was(plan.coldRetard2End)??null,
        ...(plan.coldRetard1End&&+plan.coldRetard1End===exit&&+plan.divideBallTime-exit!<=30*60000?{divideBallTime:new Date(+plan.divideBallTime+(+real-exit!))}:{})}:{})};
    try{return overFermented(doughHeq(lived),doughHeq(buildPlan(new Date(moveMixAt),new Date(base.bake),base.shape,base.extra,factor)));}catch{return false;}
  };
  const shapedNow=():boolean=>!!schedule&&(schedule.recorded?.shapedAt!==undefined||+schedule.divideBallTime<=Date.now()||doneStepTimes().includes(+schedule.divideBallTime));
  /** Round balls with a fridge keep the limit of their time out; a tray, a pan, a loaf and balls never chilled do not. */
  const ballsOwnRule=():boolean=>bakeType==='pizza'&&!!schedule?.coldRetard2End&&styleKey!=='roman'&&styleKey!=='pan';
  /** Round 131: no plan the engine makes leaves the steps gone by where they are: the plan on screen keeps them, and its last
   *  rise takes the difference, up to half the dough's room time (an hour at least) later or 45 minutes earlier. */
  const heldMove=(bake:Date,done:number[],bulkFactor:number)=>{
    if(moveMixAt===undefined||!schedule||!eatTime||!mixerType||!styleKey||isUnleavened)return null;
    const now=Date.now(),old=schedule.availabilityActions??[],exit=schedule.coldRetard2End,exit0=schedule.coldRetardEnd;
    // The take-out, and the shaping done as it comes out, clear of the busy times, and never a new step in an undeclared night.
    const outSteps=exit0?old.filter(a=>+a.at>=+exit0&&!['preheat','poach','roll','bake'].includes(a.id)):[],stepsAt=(at:number)=>outSteps.map(a=>({...a,at:new Date(+a.at+at-+exit0!),...(a.end?{end:new Date(+a.end+at-+exit0!)}:{})}));
    const busyAt=(at:number)=>{const next=stepsAt(at);return next.some(a=>blocks.some(b=>busyHit(a,+b.from,+b.to)))||newNightHandsOn(next,blocks).length>newNightHandsOn(outSteps,blocks).length;};
    // Pizza balls out of the fridge keep their own limit (`ballTimeOut`), read at the first pizza; beyond it they go back in.
    // Sourdough balls have none in the engine: an hour more at most, half an hour in a hot kitchen (the sweep: a sourdough
    // pizza with guests 30 min late had no way to move).
    if(ballsOwnRule()&&exit&&(done.includes(+exit)||+exit<=now)){
      const maxH=ballsMaxH(),out=guideClock?.tickedAt?.[String(+exit)]??+exit;
      if(maxH!==undefined?+bake>out+maxH*3600000:+bake-+eatTime>(kitchenTemp>=28?30:60)*60000)return null;
    }
    const base=remainingNow&&remaining?.base?remaining.base:{bake:+eatTime,extra:preheatExtraMin,...(exitLeadMin!==undefined?{shape:exitLeadMin}:{})};
    const from=typeof base.shape==='object'&&base.shape?.held?base.shape.held:{bake:base.bake,...(base.shape!==undefined?{shape:base.shape}:{})},by=+bake-from.bake;
    // Round 149: a take-out still to come moves with the bake, to the nearest free quarter hour up to it: the dough keeps the
    // rise it was weighed for, the fridge takes the difference. One done, or gone by, stays where it is.
    const now0=outMovedBy(base),ahead=exit0&&!done.includes(+exit0)&&+exit0>now;
    const out=ahead?exitMove({exit:+exit0!-now0,by,bake:+bake,now,busy:busyAt}):now0;
    // A dough not shaped yet, and balls, keep the hours of round 131; a shaped one has its share (`overRisen`).
    const limit=shapedNow()&&!ballsOwnRule()?Infinity:Math.max(1,schedule.totalRTHours/2)*3600000;
    if(by-out<-45*60000||by-out>limit)return null;
    const gone=old.filter(a=>!['preheat','poach','roll','bake'].includes(a.id)&&+a.at<now).map(a=>+a.at),used=mixExecution?.recipe??planExecution?.recipe,mix=new Date(moveMixAt);
    const found=moveBake({old,done:[...done,...gone],now,choices:bakeMoveChoices({base,bake:+bake,now,done,old,preheatMin:planPreheatMin}).map(c=>({extra:c.extra,shape:{rtScale:1,held:{...from,...(out?{out}:{})}}})),
      build:c=>{try{return buildPlan(mix,bake,c.shape,c.extra,bulkFactor);}catch{return null;}},
      fine:plan=>doughVerdict(plan,mix,used)==='ok'&&(yeastType!=='sourdough'||Math.abs(by-out)<=45*60000)});
    // Further than the last rise alone could take: only while the yeast in the bowl still fits.
    return found.ok&&!overRisen(found.plan,bake,base,bulkFactor)&&(by<=limit||found.fine&&yeastType!=='sourdough')?{move:found,base}:null;
  };
  const bakeMoveAt=(bake:Date,done:number[],bulkFactor:number,lead?:number)=>{
    if(moveMixAt===undefined||!schedule||!eatTime||!mixerType||!styleKey)return null;
    const mix=new Date(moveMixAt),base=remainingNow&&remaining?.base?remaining.base:{bake:+eatTime,extra:preheatExtraMin,...(exitLeadMin!==undefined?{shape:exitLeadMin}:{})};
    let old=schedule.availabilityActions??[];const now=Date.now(),used=mixExecution?.recipe??planExecution?.recipe;
    // Round 128 (Hanna): a dough taken out half an hour late or more was in the fridge until then: the plan keeps the real time.
    const exit=old.filter(a=>a.id.startsWith('cold-out')).pop(),out=exit&&done.includes(+exit.at)?guideClock?.tickedAt?.[String(+exit.at)]:undefined;
    if(exit&&out!==undefined&&out<=now+60000&&out-+exit.at>=1800000){const real=Math.round(out/900000)*900000,planned=+exit.at;
      // Round 130 (Nadia: "Bake at 11:45am" did nothing): the shaping done as it comes out moves with it.
      const shift=(t:number)=>t>=planned&&t<=planned+30*60000?t+real-planned:t;
      old=old.map(a=>a.id.startsWith('cold-out')||a.id.startsWith('divide')?{...a,at:new Date(shift(+a.at)),...(a.end?{end:new Date(shift(+a.at)+(+a.end-+a.at))}:{})}:a);done=done.map(shift);}
    const build=(c:BakeMoveChoice)=>{try{return buildPlan(mix,bake,c.shape,c.extra,bulkFactor);}catch{return null;}};
    const fine=(plan:ScheduleResult)=>doughVerdict(plan,mix,used)==='ok';
    const choices=bakeMoveChoices({base,bake:+bake,now,done,old,preheatMin:planPreheatMin}).map(c=>lead===undefined?c:{...c,shape:lead});
    const found=moveBake({old,done,now,choices,build,fine});
    // An entered amount may share the hours another way for this bake, if the past allows it.
    const move=(!found.ok||!found.fine)&&effectiveYeastOverride!==undefined?(()=>{const other=moveBake({old,done,now,choices:bakeMoveChoices({base:{...base,shape:enteredShapeFor(+bake)},bake:+bake,now,done,old,preheatMin:planPreheatMin}),build,fine});
      return other.ok&&(other.fine||!found.ok)?other:found;})():found;
    return {move,base};
  };
  /** What moving the bake to `bake` really changes, read from the plan on screen and the plan it would give. */
  function describeBakeMove(bake:Date):{text:string;blocked:boolean;near?:Date|null}|null{
    if(moveMixAt===undefined||!schedule||!eatTime||+bake===+eatTime||!Number.isFinite(+bake))return null;
    const fr=locale==='fr',done=doneStepTimes(),kept=chillNow?doughBackFor(bake,done):null,found=(kept??bakeMoveFor(bake,done))?.move;
    const clock=(d:Date)=>statusTime(+d,Date.now(),fr);
    if(!found)return null;
    const back=found.ok?null:ballsBackFor(bake,done);
    const dough=kept??(found.ok||back?null:doughBackFor(bake,done));
    if(dough){const to=clock(new Date(dough.chill.to)),straight=dough.chill.to>=+bake;
      const go=kept?(fr?'laissez la pâte au frigo':'keep the dough in the fridge'):(fr?'remettez la pâte au frigo maintenant':'put the dough back in the fridge now');
      return {blocked:false,text:fr?`Cuisson à ${clock(bake)}\u00a0: ${go}, ${straight?'et enfournez-la dès la sortie.':`et sortez-la à ${to}.`}`:`Bake at ${clock(bake)}: ${go}, ${straight?'and bake it straight from there.':`and take it out at ${to}.`}`};}
    if(back)return {blocked:false,text:fr?`Cuisson à ${clock(bake)}\u00a0: remettez les pâtons au frigo maintenant, et ressortez-les à ${clock(new Date(back.again))}.`:`Bake at ${clock(bake)}: put the balls back in the fridge now, and take them out again at ${clock(new Date(back.again))}.`};
    if(!found.ok){
      // The nearest bake, towards the one planned, that keeps the steps done.
      const dir=+bake>+eatTime?-1:1;let near:Date|null=null;
      for(let t=Math.round(+bake/900000)*900000+dir*900000,n=0;n<96&&(dir<0?t>+eatTime:t<+eatTime);t+=dir*900000,n++){if(bakeMoveFor(new Date(t),done)?.move.ok){near=new Date(t);break;}}
      // Round 145: too late even for the fridge: never a dead end.
      if(+bake>+eatTime&&+eatTime>Date.now()-30*60000&&(schedule.availabilityActions??[]).some(a=>a.id.startsWith('divide')&&+a.at<Date.now()))return {blocked:true,near,text:fr?'Trop tard pour cette pâte, même au frigo. Cuisez à l’heure prévue et réchauffez au moment du repas.':'Too late for this dough, even in the fridge. Bake as planned and warm it for the meal.'};
      if(found.why==='past')return {blocked:true,near,text:fr?`${+bake<+eatTime?'Trop tôt maintenant.':'Trop loin de l’heure prévue pour cette pâte.'}${near?` L’heure la plus proche qui convient : ${clock(near)}.`:''}`:`${+bake<+eatTime?'Too soon now.':'Too far from the planned time for this dough.'}${near?` Nearest time that works: ${clock(near)}.`:''}`};
      return {blocked:true,near,text:near?(fr?`Des étapes déjà faites bougeraient. L’heure la plus proche qui les garde : ${clock(near)}.`:`Steps you have done would move. Nearest time that keeps them: ${clock(near)}.`)
        :(fr?'Des étapes déjà faites bougeraient avec cette heure.':'Steps you have done would move with this time.')};
    }
    const outOf=(plan:typeof schedule,at:Date)=>{const e=(plan.availabilityActions??[]).filter(a=>a.id.startsWith('cold-out')).pop();return e?(+at-+e.at)/3600000:null;};
    const more=(h:number,where:{en:string;fr:string})=>{const d=formatDuration(Math.round(Math.abs(h)*4)/4,locale);return fr?`${d} de ${h>0?'plus':'moins'} ${where.fr}`:`${d} ${h>0?'more':'less'} ${where.en}`;};
    // Round 131: a take-out gone by and never ticked, still to come in the new plan: right whether the dough is out or not.
    const outOld=(schedule.availabilityActions??[]).filter(a=>a.id.startsWith('cold-out')).pop(),outNew=(found.plan.availabilityActions??[]).filter(a=>a.id.startsWith('cold-out')).pop();
    if(outOld&&outNew&&+outOld.at<Date.now()-15*60000&&!done.includes(+outOld.at)&&+outNew.at>Date.now())
      return {blocked:false,text:fr?`Cuisson à ${clock(bake)}\u00a0: gardez la pâte au frigo jusqu’à ${clock(outNew.at)}, ou remettez-la si elle est sortie.`:`Bake at ${clock(bake)}: keep the dough in the fridge until ${clock(outNew.at)}, or put it back if it is out.`};
    const parts:string[]=[];
    const cold=found.plan.totalColdHours-schedule.totalColdHours;
    if(Math.abs(cold)>=0.25)parts.push(more(cold,{en:'in the fridge',fr:'au frigo'}));
    const a=outOf(schedule,eatTime),b=outOf(found.plan,bake);
    if(a!==null&&b!==null&&Math.abs(b-a)>=0.25)parts.push(more(b-a,{en:'out of the fridge',fr:'hors du frigo'}));
    if(!parts.length){const shift=(+bake-+eatTime)/3600000;if(Math.abs(shift)>=0.25&&!(found.plan.totalColdHours>0))parts.push(more(shift,{en:'rising',fr:'de pousse'}));}
    if(!parts.length)return null;
    // Round 117 (F3): balls out of the fridge have the take-out page's own limit (`waitingBalls`), read at the last pizza,
    // not the first: the dough is not "fine" when some of them bake after it. Balls still to come out are staggered there.
    const exit=(found.plan.availabilityActions??[]).filter(a=>a.id.startsWith('cold-out')).pop(),restLater=exit?guideClock?.tickedAt?.[ballsRestKey(+exit.at)]:undefined;
    const last=bakeType==='pizza'&&styleKey?bakeEndAt(+bake,ovenBusyMinutes(bakeType,styleKey,pizzasBaked,ovenType)):null;
    const wait=exit&&+exit.at<=Date.now()&&bakeType==='pizza'&&found.plan.coldRetard2Start?waitingBalls({exit:+exit.at+(restLater??0)*60000,bake:+bake,bakeEnd:last??null,maxH:ballsMaxH()}):null;
    const tooLong=wait&&(wait.staggerMin!==null||+bake>wait.useBy);
    if(tooLong)parts.push(fr?`bons à étaler jusqu’à ${formatClock(new Date(wait.useBy),locale)}, dernière pizza vers ${formatClock(new Date(last??+bake),locale)}`:`good to stretch until ${formatClock(new Date(wait.useBy),locale)}, last pizza around ${formatClock(new Date(last??+bake),locale)}`);
    // Round 118 (Lucas): what to do about it, as the staggered take-out does: the cold holds the last balls.
    const hold=tooLong&&+bake<=wait.useBy?(fr?' ; remettez les derniers au frigo en attendant.':'; put the last ones back in the fridge meanwhile.'):null;
    // Round 144 (Nok, 31 °C: a shaped loaf left out one more hour, "the dough is fine"): in a hot kitchen a longer wait out of the
    // fridge, or a longer rise, is one to watch. Words only: the plan is the same.
    const watch=kitchenTemp>=28&&+bake>+eatTime&&(a!==null&&b!==null?b-a>=0.5:+bake-+eatTime>=1800000);
    const fine=found.fine&&!tooLong&&!watch&&firstRiseKept(plannedRise(remaining?.before?.mix),found.plan);
    return {blocked:false,text:`${fr?'Cuisson':'Bake'} ${new Date(+bake).toDateString()===new Date().toDateString()?(fr?'à ':'at '):''}${clock(bake)}${fr?' : ':': '}${parts.join(', ')}${fine?(fr?' ; la pâte va bien.':'; the dough is fine.'):hold??(watch||typeof found.shape==='object'&&found.shape.held&&+bake-+eatTime>(found.shape.held.out??0)?(fr?' ; surveillez-la, elle peut être prête avant.':'; watch it, it may be ready sooner.'):'.')}`};
  }
  function moveBakeAfterMix(bake:Date):boolean {
    if(moveMixAt===undefined||!recipe||!remainingBakeCheck(bake,moveMixAt,Date.now(),locale==='fr').valid){warnRefusedApply('remaining-timing',moveMixAt===undefined?'no recorded mix':!recipe?'no recipe':'bake time');return false;}
    const direct=bakeMoveFor(bake),back=direct&&!direct.move.ok?ballsBackFor(bake,doneStepTimes()):null,found=(chillNow?doughBackFor(bake,doneStepTimes()):null)??back??(direct&&!direct.move.ok?doughBackFor(bake,doneStepTimes()):null)??direct;
    if(!found||!found.move.ok){warnRefusedApply('remaining-timing','steps done would move');return false;}
    const {move,base}=found;if(found.long!==longBulk&&yeastType==='sourdough')setLongBulk(found.long);
    const next:RemainingPlan={key:remainingKeyNow,mixed:true,mix:moveMixAt,bake:+bake,...(move.shape!==undefined?{shape:move.shape}:{}),base,...(remaining?.before?{before:remaining.before}:{}),...(back?{backLead:back.lead,backUsedH:back.usedH}:remainingNow&&remaining?.backLead!==undefined?{backLead:remaining.backLead,...(remaining.backUsedH!==undefined?{backUsedH:remaining.backUsedH}:{})}:{}),...(!mixExecution&&execution?.method!=='none'&&(mixedByLater||mixAssumed)?{weighed:recipe}:{}),asked:+bake};
    const accepted=acceptedPlan?{...acceptedPlan,bakeAt:+bake}:acceptedPlan;
    setRemaining(next);setPreheatExtraMin(move.extra);setAcceptedPlan(accepted);
    try{confirmationAt.current=Date.now();}catch{}
    setEatTime(bake);setStartTime(new Date(moveMixAt));setTimingOverrides({});setScheduleCandidateValid(move.fine);setExecutionClash(!move.fine);setReplanRequested(false);
    saveSession(buildSessionPayload({eatTime:+bake,startTime:moveMixAt,timingOverrides:{},executionClash:!move.fine,remaining:next,preheatExtraMin:move.extra,acceptedEatTime:accepted?.bakeAt,longBulk:yeastType==='sourdough'&&found.long||undefined}));
    if(back)window.dispatchEvent(new CustomEvent('bh-untick',{detail:back.exit}));
    return true;
  }
  // ── Round 104: "Not yet", one calm answer in place ───────────────────────────────────────────────────────────────
  // "Not yet" opened the bake-time setup page (the answer below the fold, Biga/Poolish offered in Simple). It now shows
  // one card where the question was: one sentence and one button, "Start now · dinner unchanged" when the plan still
  // fits from now, else the new bake time. Judged by round 72's start-now checks (`startNowValid`, `findBakeStartingNow`);
  // nothing is recorded until the button. With no plan from now, the card leads to the bake time as before.
  const [rescue,setRescue]=useState<{kind:RescueKind}|null>(null);
  type RescuePlan={mix:number;bake:number;sameBake:boolean;shape?:PlanShape;yeastFrom?:number;yeastTo?:number;recipe?:NonNullable<typeof recipe>};
  type RescueKind='mix'|'preferment'|'mix-after';
  // A direct dough started a little late keeps its bake: the plan from now to the planned bake holds when it builds, the
  // yeast of the recipe the baker has stays in the readiness band on it (`recordedYeastFits`, 0.9–1.1: the same dough,
  // a little late), and it brings no clash and no night step the accepted plan did not already have (by step; the start
  // itself is the baker's own act). The start-now check alone judged the plan against the style's readiness window
  // afresh, so a plan accepted outside it (the round-92 reviewer's 36 h 30, window 12–35 h) could not be started 20
  // minutes late: "No plan starts now for this bake."
  const lateStartKeepsBake=(at:number,shape:PlanShape|undefined=exitLeadMin):boolean=>{
    if(!eatTime||!schedule||!recipe||!styleKey||!mixerType||commercialMethod!=='none'||yeastType==='sourdough')return false;
    try{
      const mix=new Date(at);
      const plan=buildSchedule(mix,eatTime,blocks,kitchenTemp,planPreheatMin,mixerType,styleKey,numItems,selectedMixingBatches,false,levainBulkFactor,shape,planLadder);
      if(+plan.bakeStart!==+eatTime||!hasCoherentScheduleShape(plan,mix)||plan.bulkConflict)return false;
      const acts=plan.availabilityActions??[],was=schedule.availabilityActions??[];
      const clashWas=new Set(findAvailabilityConflicts(was,blocks).map(c=>c.action.id));
      if(findAvailabilityConflicts(planActions(acts,[],at),blocks,at).some(c=>!clashWas.has(c.action.id)))return false;
      const nightWas=new Set(newNightHandsOn(was,blocks).map(a=>a.id));
      const startStep=(a:{id:string;at:Date})=>Math.abs(+a.at-at)<=60000&&(a.id==='mix'||a.id==='autolyse');
      if(newNightHandsOn(acts,blocks).some(a=>!nightWas.has(a.id)&&!startStep(a)))return false;
      const fresh=startNowRecipe(at,mix,eatTime,shape);
      return !!fresh&&!fresh.protocolIssue&&recordedYeastFits(recipe.yeast?.convertedGrams,fresh.yeast?.convertedGrams,YEAST_DOSE_B);
    }catch{return false;}
  };
  /** The poolish or biga a late dough goes on: as recorded, else as planned (the rule a recorded mix follows). */
  const madePreferment=():BakeExecution|undefined=>execution&&execution.method!=='none'?execution
    :!execution&&commercialMethod&&commercialMethod!=='none'&&recipe?{method:commercialMethod,actualAt:plannedPreparationAt,recordedAt:Math.max(Date.now(),plannedPreparationAt),stated:false,inFridge:prefGoesInFridge,prefHours:prefOffsetH,prefWindow:commercialPrefermentWindow(commercialMethod,prefGoesInFridge,kitchenTemp,styleKey??'',fridgeTemp),recipe}:undefined;
  /** Round 117 (F2): until when the poolish made is usable: its peak for the yeast it holds, plus the tolerance the planner
   *  gives (data.ts `poolishPastPeakToleranceH`, with its sources). Null for a biga or a direct dough. */
  const poolishGoodUntil=():number|null=>{
    const fact=madePreferment(),made=fact?.method==='poolish'?fact.recipe.preferment:undefined;
    if(!fact||!made||!(made.prefFlour>0))return null;
    const peak=poolishPeakHours(made.prefYeastGramsIDY/made.prefFlour*100,!!fact.inFridge,kitchenTemp,fridgeTemp,prefYeastCtx('poolish',!!fact.inFridge));
    return Number.isFinite(peak)?fact.actualAt+(peak+poolishPastPeakToleranceH(!!fact.inFridge,kitchenTemp,peak))*3600000:null;
  };
  const rescuePlanAt=(kind:RescueKind,at:number):RescuePlan|null=>{
    if(!eatTime||!recipe||!commercialMethod||yeastType==='sourdough')return null;
    const from=planPoint(),yeastOf=(mix:number,bake:number,shape?:PlanShape)=>({yeastFrom:recipe.yeast?.convertedGrams,yeastTo:startNowRecipe(at,new Date(mix),new Date(bake),...(shape!==undefined?[shape]:[]))?.yeast?.convertedGrams});
    if(kind==='mix-after'){
      const fact=madePreferment();
      if(!fact)return null;
      // Round 117 (F1): "Not yet" judged the recipe's yeast as if it were in the bowl, so a mix a little too late for it had
      // no plan at all while "Finished just now" had one. The bowl's plan when it keeps the bake; else, nothing being
      // weighed yet, the final dough takes the yeast its new time calls for, and dinner stays first (R4).
      const kept=mixedRule(at,from,recipe,fact);
      if(kept.ok&&kept.moves&&kept.sameBake)return {mix:kept.mix,bake:kept.bake,sameBake:true,...(kept.shape!==undefined?{shape:kept.shape}:{}),recipe};
      const fresh=effectiveYeastOverride===undefined?mixedRule(at,from,'fresh',fact):null;
      if(fresh?.ok&&fresh.moves&&(fresh.sameBake||!kept.ok)){
        const dose=freshDoughFor(fact,buildPlan(new Date(at),new Date(fresh.bake),fresh.shape),at);
        if(dose)return {mix:fresh.mix,bake:fresh.bake,sameBake:fresh.sameBake,...(fresh.shape!==undefined?{shape:fresh.shape}:{}),recipe:dose,yeastFrom:recipe.yeast?.convertedGrams,yeastTo:dose.yeast?.convertedGrams};
      }
      return kept.ok&&kept.moves?{mix:kept.mix,bake:kept.bake,sameBake:kept.sameBake,...(kept.shape!==undefined?{shape:kept.shape}:{}),recipe}:null;
    }
    if(kind==='preferment')return commercialMethod==='none'?null:prefermentRule(at,from,true);
    if(commercialMethod!=='none')return null;
    // An entered amount stays the baker's: the plan is the one a dough mixed now with it gets.
    if(effectiveYeastOverride!==undefined){const plan=mixedRule(at,from,recipe,startNowExec(at,new Date(at))??undefined);return plan.ok&&plan.moves?plan:null;}
    // A dough started now takes the yeast its new time calls for: nothing is in the bowl yet.
    // Round 151: the bake is kept too when the first rise can end in the fridge as the busy time starts (`bedShape`).
    if(!startNowPlan(at,new Date(at),eatTime)?.valid&&!lateStartKeepsBake(at)){
      const shape=bedShape(exitLeadMin);
      if(lateStartKeepsBake(at,shape))return {mix:at,bake:+eatTime,sameBake:true,shape,...yeastOf(at,+eatTime,shape)};
    }
    const plan=remainingPlan({step:'mix',at,planned:{mix:from.mix,bake:from.bake},doughMs:from.bake-from.mix,prefWindow:null,
      check:(mix,bake)=>{const r=startNowPlan(at,mix,bake);return r||+bake===+eatTime?{ok:!!r?.valid||+bake===+eatTime&&lateStartKeepsBake(at),actions:r?.schedule?.availabilityActions??[]}:null;},
      nights:nightCount,allowedNights:nightCount(schedule?.availabilityActions??[]),lastResort:true});
    return plan?{...plan,...(exitLeadMin!==undefined?{shape:exitLeadMin}:{}),...yeastOf(plan.mix,plan.bake)}:null;
  };
  const rescueStart=(kind:RescueKind)=>startedAt(Date.now(),kind==='preferment'?'preferment':'mix');
  const rescuePlan=useMemo(()=>{try{return rescue?rescuePlanAt(rescue.kind,rescueStart(rescue.kind)):null;}catch{return null;}},
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [rescue,Math.floor(executionClock/60000),eatTime?+eatTime:0,+startTime,execution,mixExecution]);
  /** Round 117 (F2): the poolish is past its use: said, with a new one offered beside the dough on the old one. A new one
   *  that keeps the bake leads; else dinner first (R4), and the new one's bake is the next at the same hour. */
  const remakePlanAt=(at:number):RescuePlan|null=>{
    const kept=prefermentRule(at,planPoint());if(kept?.sameBake)return kept;
    const next=findBakeStartingNow(at);return next?{mix:next.mix,bake:next.bake,sameBake:false}:kept;
  };
  const rescueRemake=useMemo(():{until:number;plan:RescuePlan|null}|null=>{
    if(rescue?.kind!=='mix-after')return null;
    try{const until=poolishGoodUntil();return until!==null&&rescueStart('mix')>until?{until,plan:remakePlanAt(rescueStart('preferment'))}:null;}catch{return null;}},
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [rescue,Math.floor(executionClock/60000),eatTime?+eatTime:0,+startTime,execution,mixExecution]);
  function openRescue(kind:RescueKind){
    setRescue({kind});
    requestAnimationFrame(()=>document.querySelector('[data-rescue]')?.scrollIntoView({block:'nearest',behavior:'instant'}));
  }
  function acceptRescue(kind:RescueKind,shown:RescuePlan|null,remake=false){
    if(!rescue||!eatTime)return;
    const at=rescueStart(kind);
    let plan:RescuePlan|null=null;try{plan=remake?remakePlanAt(at):rescuePlanAt(kind,at);}catch{plan=null;}
    // The minute moved under the card and its plan no longer holds: the card shows the plan of this minute.
    if(!plan||!shown||plan.sameBake!==shown.sameBake||Math.abs(plan.bake-shown.bake)>60000){setRescue({kind:rescue.kind});return;}
    setRescue(null);
    if(kind==='mix-after')markMixMade(at,madePreferment(),false,true,plan);
    else recordStartNow(at,new Date(kind==='mix'?at:plan.mix),new Date(plan.bake),kind==='preferment',plan.shape);
    // Round 110 (1.2): "Start now" opens the step it starts. For a poolish or biga that is the preferment's own step, at
    // the tap's minute, with the amounts of the plan from now (it opened the due step, the mix hours away, and the
    // preferment read "Done" with the re-dosed yeast one step back).
    landOnOpenStep();
    setProtocolView('dough');openDestination('protocol',kind==='preferment'?{pref:true}:{mix:true});
  }
  function rescueToBakeTime(){setRescue(null);setReplanRequested(true);editRecipeTiming(true);}
  function requestRemainingMixPlan() {
    if(mixExecution)return;
    if(yeastType==='sourdough'){requestSourdoughMixReplan();return;}
    openRescue(madePreferment()?'mix-after':'mix');
  }
  function recordGuideMix(done:boolean,started=false) {
    if(!done){
      if(undoStartNow('mix'))return;
      if(mixExecution||execution?.method==='none')undoRecord('mix');
    }else if(mixExecution?.started){
      // Round 104: the tick on a mix the baker started finishes it; its time stays the start they gave. Round 113: that start
      // is not when it was finished, so the step reads "Done" with no time.
      const next={...mixExecution,started:undefined,stated:false};setMixExecution(next);saveSession(buildSessionPayload({mixExecution:next}));
    }else if(execution?.method==='none'&&execution.started){
      const next={...execution,started:undefined,stated:false};setExecution(next);saveSession(buildSessionPayload({execution:next}));
    }else if(!mixExecution&&execution?.method!=='none'){
      // A tick is the plan's time, never the minute of the tap (18 Nov 2026 retention round 4).
      const at=+startTime;
      if(yeastType==='sourdough'||execution)markMixMade(at,execution,true,started);
      else if(commercialMethod&&commercialMethod!=='none'&&recipe){
        // Done confirms the planned sequence when the preferment checkbox was
        // skipped; never mistake the mixing time for preferment preparation.
        if(plannedPreparationAt>Math.max(at,Date.now()))return;
        markMixMade(at,{method:commercialMethod,actualAt:plannedPreparationAt,recordedAt:Math.max(Date.now(),plannedPreparationAt),stated:false,inFridge:prefGoesInFridge,prefHours:prefOffsetH,prefWindow:commercialPrefermentWindow(commercialMethod,prefGoesInFridge,kitchenTemp,styleKey??'',fridgeTemp),recipe},true,started);
      }else markPreparationMade(at,true,started);
    }
  }
  // Round 28 (H3): a fridge exit pushed later by busy times leaves the dough less time out than the free plan: said in
  // one line on the Recipe ("Out of the fridge at 4:00pm, after your busy time: 2 h to warm up and rise (5 h without
  // it)."). The time out still meets the engine's warm-up and shortest final proof (rtWarmupH + 1 h).
  // Round 53: a levain plan mixed and baked the same day at room temperature (hot kitchen, buildSchedule's same-day plan)
  // says so in one line on the Recipe's plan.
  const sameDayLine = schedule?.sameDayRoom
    ? (locale === 'fr' ? 'Le jour même, sans frigo : votre cuisine chaude fait le travail.' : 'Same day, no fridge: your warm kitchen does the work.') : null;
  const shortOutFor = (forRecipe: boolean) => {
    try {
      if (!schedule || schedule.recorded || !eatTime || !blocks.length || !schedule.wasAutoAdjusted || yeastType === 'sourdough' || !styleKey || !mixerType) return null;
      const exitOf = (plan: typeof schedule) => plan?.coldRetard2End ?? (plan && plan.coldRetardHours > 0 ? plan.coldRetardEnd : null);
      const exit = exitOf(schedule);
      if (!exit) return null;
      const free = buildSchedule(startTime, eatTime, [], kitchenTemp, planPreheatMin, mixerType, styleKey, numItems, selectedMixingBatches, prefermentType === 'levain', levainBulkFactor, exitLeadMin, planLadder);
      const freeExit = exitOf(free);
      if (!freeExit) return null;
      const outH = Math.round((+eatTime - +exit) / 900000) / 4, freeH = Math.round((+eatTime - +freeExit) / 900000) / 4;
      if (outH >= freeH - 0.25) return null;
      // Round 32 (3): only when the baker is free then, by the plan row's own rule (busyHit, rule E1): an exit the
      // plan marks "during a busy time" is never called "when you're free".
      const exitId = schedule.availabilityActions?.find(a => +a.at === +exit && /^cold-out/.test(a.id))?.id ?? 'cold-out';
      if (blocks.some(block => busyHit({ id: exitId, at: new Date(exit) }, +block.from, +block.to))) return null;
      // Round 31, item 3 (blind review: nobody could parse the comparison with the free plan): what to do, no comparison with a
      // plan the baker never saw. Shown on the Recipe and on the take-out step.
      const isFr = locale === 'fr', at = formatClock(exit, locale);
      if (forRecipe) return isFr ? `${bakerHours(outH)} pour se réchauffer avant la cuisson` : `${bakerHours(outH)} to warm up before baking`;
      return isFr ? `Sortez la pâte à ${at}, quand vous êtes libre. Elle a ${bakerHours(outH)} pour se réchauffer avant la cuisson.`
        : `Take the dough out at ${at}, when you're free. It has ${bakerHours(outH)} to warm up before baking.`;
    } catch { return null; }
  };
  // Round 65 (R02): on the Recipe the take-out is its own key time; its warm-up is the row's second line (the sentence
  // above Key times is gone). The guide's take-out step keeps the sentence.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  // Round 115: one honest line where a cool kitchen's plan kept the shorter rise.
  const coolNote = yeastType === 'sourdough' && kitchenTemp < COOL_BULK_FROM_C - 2 && !longBulk && schedule ? coolKitchenLine(bakeType === 'pizza', locale === 'fr') : undefined;
  // Round 120: a levain % below the kitchen's own is the planner's, for the rise through the night.
  const levainLowered = yeastType === 'sourdough' && starterPctOverride === undefined && autoStarterPct !== undefined && autoStarterPct < referenceStarterPct(kitchenTemp);
  const overnightNote = levainLowered && schedule ? overnightRiseLine(locale === 'fr') : undefined;
  /** Round 131 (Élise, Camille, Paul, Nadia: a brioche out at 7:00am for 9:00am, the hour lost never said): a soft dough
   *  whose rise after the fridge a busy time cuts by more than a quarter says so on the bake time, with the bake that gives it
   *  in full, one tap, never a gate. Modernist Bread's brioche: shaped cold, 2–3 h at 27 °C, 3–4 h at 21 °C; King Arthur 2½–3 h. */
  const eveningOutH = schedule?.eveningShaped && schedule.coldRetard2End && eatTime && !mixExecution ? Math.round((+eatTime - +schedule.coldRetard2End) / 900000) / 4 : null;
  const shortRise = useMemo(() => {
    try {
      if (!schedule || schedule.eveningShaped || mixExecution || execution || !eatTime || !startTime || !mixerType || !styleKey || yeastType === 'sourdough') return null;
      const exit = schedule.coldRetard2End ?? (schedule.coldRetardHours > 0 ? schedule.coldRetardEnd : null);
      const cut = softRiseCut({ exit, start: startTime, bake: eatTime, styleKey, kitchenTemp, preheatMin: planPreheatMin, mixerType, numItems, mixingBatches: selectedMixingBatches, planLadder });
      if (!exit || !cut) return null;
      const { outH, freeH } = cut;
      const bake = new Date(Math.round((+exit + freeH * 3600000) / 900000) * 900000);
      const planner = { now: Date.now(), styleKey, kitchenTemp, fridgeTemp, flourStrength, tang, preheatMin: planPreheatMin, preheatExtraMin: shownPreheatExtraMin, planLadder, mixerType: mixerType as MixerType, numItems,
        mixingBatches: selectedMixingBatches, prefermentType: 'none' as const, poolishStorage: 'auto' as const, bigaStorage: 'auto' as const, prefOffsetH: 0, prefInFridge: false, targetDoughTemp: poolishInputs.targetDoughTemp };
      const said = { outH: Math.round(outH * 4) / 4, freeH: Math.round(freeH * 4) / 4 };
      // Round 157 (owner): the same bake with its whole rise, for a bedtime up to an hour later that night.
      const bed = laterBedtime(planner, uncovered(blocks), eatTime)?.bed ?? null;
      // Round 133 (Sofia: "5 h is ideal. Bake at 1:00pm" put the fridge at midnight, in the sleep she had entered): only a bake
      // whose own plan is clear of her busy times and gives the rise more time; the nearest to the ideal one, else nothing.
      for (let at = +bake; at - +eatTime >= 1800000; at -= 900000) {
        const planned = automaticCommercialPlan(planner, uncovered(blocks), new Date(at), {});
        if (!planned.times) continue;
        const s = buildSchedule(planned.times.start, new Date(at), blocks, kitchenTemp, planPreheatMin, mixerType, styleKey, numItems, selectedMixingBatches, false, 1, undefined, planLadder), out = s.coldRetard2End ?? s.coldRetardEnd;
        if (!s.availabilityConflicts?.length && !s.preparationInvalid && out && (at - +out) / 3600000 >= outH + .5) return { ...said, bake: new Date(at) as Date | null, bed };
      }
      return bed ? { ...said, bake: null, bed } : null;
    } catch { return null; }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schedule, eatTime, startTime, yeastType, styleKey, mixerType, kitchenTemp, planPreheatMin, numItems, selectedMixingBatches, planLadder, !!mixExecution, !!execution, blocks]);
  /** Round 159 (owner): a bread must come out of the oven: when that minute falls in a busy time the bake time says so, with the
   *  nearest earlier bake that is out before it and whose plan is clear. Said, never a gate; no plan is changed by it. */
  const breadOutBusy = useMemo(() => {
    try {
      if (!eatTime || bakeType !== 'bread' || !styleKey || mixExecution || execution) return null;
      const loads = (breadOvenLoads(styleKey, ovenType, numItems) - 1) * (nextLoadMinutes(styleKey, itemWeight, ovenType, numItems) ?? 0) * 60000;
      const outAt = (bake: Date) => { const out = breadOutAt(styleKey, itemWeight, bake); return out && new Date(+out + loads); };
      const out = outAt(eatTime);
      if (!out) return null;
      // The busy times up to the bake, and those that start while it bakes.
      const nowAt = new Date(), ahead = [...blocksForLaterBake(blocks, nowAt, out, loadProfile()?.blockers ?? DEFAULT_BLOCKERS), ...customBlocksForBake(nowAt, out, loadCustomBusy()).filter(b => +b.from >= +eatTime)];
      const hit = ahead.find(b => busyHit({ id: 'cold-out', at: out }, +b.from, +b.to));
      if (!hit) return null;
      let bake: Date | null = null;
      if (yeastType !== 'sourdough' && mixerType && (prefermentType === 'none' || !prefermentType)) {
        const planner = { now: +nowAt, styleKey, kitchenTemp, fridgeTemp, flourStrength, tang, preheatMin: planPreheatMin, preheatExtraMin: shownPreheatExtraMin, planLadder, mixerType: mixerType as MixerType, numItems,
          mixingBatches: selectedMixingBatches, prefermentType: 'none' as const, poolishStorage: 'auto' as const, bigaStorage: 'auto' as const, prefOffsetH: 0, prefInFridge: false, targetDoughTemp: poolishInputs.targetDoughTemp };
        for (let at = +eatTime - 900000; at >= +eatTime - 3 * 3600000 && !bake; at -= 900000) {
          const o = outAt(new Date(at));
          if (!o || ahead.some(b => busyHit({ id: 'cold-out', at: o }, +b.from, +b.to))) continue;
          const planned = automaticCommercialPlan(planner, uncovered(blocks), new Date(at), {});
          if (!planned.times) continue;
          const s = buildSchedule(planned.times.start, new Date(at), blocks, kitchenTemp, planPreheatMin, mixerType, styleKey, numItems, selectedMixingBatches, false, 1, undefined, planLadder);
          if (!s.availabilityConflicts?.length && !s.preparationInvalid) bake = new Date(at);
        }
      }
      return { out, labels: [hit.label ?? ''], bake };
    } catch { return null; }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eatTime, bakeType, styleKey, itemWeight, numItems, ovenType, mixerType, yeastType, prefermentType, kitchenTemp, fridgeTemp, flourStrength, planPreheatMin, planLadder, selectedMixingBatches, blocks, !!mixExecution, !!execution]);
  const shortOutLine = useMemo(() => shortOutFor(false), [schedule, eatTime, blocks, yeastType, styleKey, mixerType, startTime, kitchenTemp, planPreheatMin, numItems, selectedMixingBatches, prefermentType, levainBulkFactor, exitLeadMin, planLadder, locale]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const takeOutWarm = useMemo(() => shortOutLine ? shortOutFor(true) : null, [shortOutLine]);
  // Round 113 (R6): a mix is on time until its planned end, plus the plan's 15 minutes.
  const mixOnTimeMs=onTimeMs(schedule?.mixingDurationH??0);
  /** What a moved bake is built from: the mix recorded, or (round 128, Diego: his starter ready at 7pm, Saturday's bake moved
   *  from 1pm to 7pm, only Sunday offered) a levain dough's planned mix once its last feed is behind: the starter sets the mix,
   *  the fridge takes the hours. */
  // Round 129 (Somchai: his balls shaped and out of the fridge, "Did you mix the dough?" before the bake could move): a later
  // step ticked says the dough was mixed; the plan's own mix is what moves with it, and nothing is recorded.
  const mixedByLater=recordedMixAt===undefined&&recipeGenerated&&!protocolStale&&!!startTime&&doneStepTimes().some(t=>t>+startTime+RECORDED_ON_PLAN_MS);
  // Round 144 (Manon: nothing ticked, the oven forgotten, and no other bake offered): once the mix's question has closed (the
  // take-out or the oven, `mixClosesAt`) the plan's own mix moves with the bake the oven's page offers. The bake time itself
  // still asks "Did you mix the dough?" first (`movesAlone`).
  const mixAssumed=recordedMixAt===undefined&&!mixedByLater&&recipeGenerated&&!protocolStale&&!!startTime&&executionClock>=(mixClosesAt(schedule?.availabilityActions)??Infinity);
  const moveMixAt=recordedMixAt??(mixedByLater||mixAssumed?+startTime:undefined)??(()=>{if(yeastType!=='sourdough'||!recipeGenerated||protocolStale||starterRecoveryPending||mixExecution)return undefined;
    const now=executionClock,feed=starterEvents.filter(event=>event.kind==='pre_mix').at(-1);
    return feed&&+feed.time<=now&&now<=+startTime+mixOnTimeMs+RECORDED_ON_PLAN_MS?+startTime:undefined;})();
  const movesAlone=moveMixAt!==undefined&&!mixAssumed;
  // The mix's own length (round 28, H1): "Finished mixing just now" ends the mix at the tap.
  const mixLeadMs=Math.round((schedule?.mixingDurationH??0)*3600000);
  // Round 104: the mix the baker said they are starting: under way, not done.
  const mixStarted=startedOnly(mixExecution??(execution?.method==='none'?execution:undefined));
  // Round 110 (1.2): a poolish or biga the baker said they are starting (the rescue card): under way, not done, until its tick.
  const prefStarted=!mixExecution&&startedOnly(execution&&execution.method!=='none'?execution:undefined);
  // A mix the baker times (round 26, B1.2: a late tap's "Done just now", or "Start now" more than 15 minutes late):
  // recorded as stated, through the same path as "Different time?".
  function recordMixAt(at:number,started=false) {
    if(mixExecution||!Number.isFinite(at)||at>Date.now()+(started?3600000:0))return; // a start with flour and water: the starter goes in after the rest
    if(yeastType==='sourdough'||execution&&execution.method!=='none')markMixMade(at,execution,false,started);
    else if(commercialMethod&&commercialMethod!=='none'&&recipe){
      if(plannedPreparationAt>at)return;
      markMixMade(at,{method:commercialMethod,actualAt:plannedPreparationAt,recordedAt:Math.max(Date.now(),plannedPreparationAt),stated:false,inFridge:prefGoesInFridge,prefHours:prefOffsetH,prefWindow:commercialPrefermentWindow(commercialMethod,prefGoesInFridge,kitchenTemp,styleKey??'',fridgeTemp),recipe},false,started);
    }else markPreparationMade(at,false,started);
  }
  function requestFreshPlan() {
    if(execution||mixExecution)return;
    if(commercialMethod&&yeastType!=='sourdough'){openRescue(commercialMethod==='none'?'mix':'preferment');return;}
    setReplanRequested(true);editRecipeTiming(true);
  }
  // Round 92 (2): the updated plan's "Back" returns where Adjust timing was opened: Preparation (its "Not yet", All steps)
  // goes back to Preparation, everything else to the Recipe as before. Nothing is changed or recorded.
  function cancelFreshPlan() {
    setReplanRequested(false);
    if(fillingsReturn?.destination==='protocol'&&!fillingsReturn.forward)finishFillings();else openDestination('recipe');
  }
  // Round 92 (2): Preparation's "Not yet" on an overdue step is the Recipe's "Not yet · Update plan" for that step.
  function notYetFromPreparation(request:{kind:'preferment'|'mix'|'feed';event?:StarterEvent}) {
    if(request.kind==='feed')updateStarterAfterMissedFeed(undefined,request.event);
    else if(request.kind==='mix')requestRemainingMixPlan();
    else requestFreshPlan();
  }
  useEffect(()=>{if(destination!=='organisation')setReplanRequested(false);},[destination]);
  useEffect(()=>{if(!recipeGenerated)setGuideClock(null);},[recipeGenerated]);
  // A resumed bake opens on the section of the step the bar names (header and page agree: a take-out at the
  // preheat is a Preparation step), once the guide has said which step that is (18 Nov 2026 retention round 4).
  const resumeSectionPending=useRef(false);
  // Round 96, kept as the second guard (round 102): an arrival belongs to the section it opened; leaving that section
  // voids it. The guide itself drops an arrival for another section where it would consume it.
  useEffect(()=>{if(guideArrival&&destination!==(guideArrival.section==='cooking'?'service':'protocol'))setGuideArrival(null);},[destination]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(()=>{
    if(!resumeSectionPending.current||!guideClock||guideClock.kind!=='now')return;
    resumeSectionPending.current=false;
    if(destination==='service'&&!guideClock.cooking){setProtocolView('dough');openDestination('protocol',{way:'resume'});}
    else if(destination==='protocol'&&guideClock.cooking){setServiceView('dough');openDestination('service',{way:'resume'});}
  },[guideClock]); // eslint-disable-line react-hooks/exhaustive-deps
  // Round 102: Home's card and rows, My bakes, a bake switched to, a tab reopened long after its last save: one arrival.
  // It names the section and the step the control named (its time and label, `homeTarget`), or only the section of the
  // due step when the control says "resume"; the guide opens the due step then. It always opens the dough view (never
  // the Fillings tab the bake was left on) and always issues the arrival, whatever section the bake was left in.
  useEffect(()=>{
    if(!resumeToNow.current||!recipeGenerated)return;
    // Another bake's entry is still being restored: wait until it is the bake in the page.
    if(resumeFor.current&&resumeFor.current!==DRAFT_SESSION_ID&&resumeFor.current!==(journalId??currentJournalId()))return;
    resumeToNow.current=false;resumeFor.current=null;
    // Round 68 (02): a home row opens the step it names, whatever page the bake was left on (it reopened "Which
    // pizzas?"); nothing is ticked. Its ⋯ sheet keeps the way back to the toppings.
    const namedRow=rowOpensStep.current;rowOpensStep.current=false;const named=namedRow!==false;
    if(toppingsAfterOpen.current==='prep'){toppingsAfterOpen.current=false;openToppingsPrep();toppingsFrom.current='recipe';setProtocolView('fillings')/* the picks load after the bake */;return;}
    if(toppingsAfterOpen.current){toppingsAfterOpen.current=false;openDestination('batch');openToppingsStep();return;}
    const now=Date.now();
    // Under way once anything of the plan is due: a preferment or a starter feed counts, not only the mix.
    const firstDue=Math.min(+startTime,plannedPreparationAt,...starterEvents.filter(event=>event.kind!=='last_fed'&&event.kind!=='known_peak').map(event=>+event.time));
    // Within half a day of the first step, the bake reopens where its Now/Next step is, not on the section it
    // was left on while planning (18 Nov 2026 retention round 4: Baking & serving while "Next: Start Dough").
    const cool=namedRow!==false&&!!namedRow.cool;
    if(bakedDone&&!cool||(!named&&!(execution||mixExecution||firstDue<=now+12*3600_000)))return;
    // The section of the step the bar names (the guide's own snapshot), so header and page agree (a take-out at
    // the preheat is a Preparation step); without one, the oven from 90 minutes before the bake.
    const plan=(()=>{try{const id=journalId??currentJournalId();return id?guidePlanSnapshot(id):null;}catch{return null;}})();
    const mark=plan?clockMark(plan.steps,now):null;
    const markedPhase=mark?plan!.steps.find(step=>step.step===mark.step)?.phase:undefined;
    const oven=markedPhase?markedPhase==='cooking':!!eatTime&&+eatTime-90*60_000<=now;
    // Without a saved snapshot the guide's first report settles it (above); a named step settles its own section (the
    // guide opens the section the step lives in).
    if(!markedPhase&&!named){resumeSectionPending.current=true;window.setTimeout(()=>{resumeSectionPending.current=false;},4000);}
    // Round 69 (01): the row's own step opens (the step planned nearest its time, in its section), whatever it is.
    const rowStepPhase=named&&plan?[...plan.steps].sort((a,b)=>Math.abs(a.at-namedRow.at)-Math.abs(b.at-namedRow.at))[0]?.phase:undefined;
    const section=cool?'service':rowStepPhase?(rowStepPhase==='cooking'?'service':'protocol'):oven?'service':'protocol';
    // Round 122 (p4, twice): "5 of 10 baked" on Home opens the pizzas being baked, not the guide's bake step.
    // Round 123: read where they are stored (the picks load after the bake: Home still opened the guide).
    const party=(()=>{try{const id=journalId??currentJournalId();return (id?getJournalEntry(id)?.session.pizzaParty:null)??loadSession()?.pizzaParty??null;}catch{return null;}})();
    const sumQ=(q?:Record<string,number>|null)=>Object.values(q??{}).reduce((n,v)=>n+Math.max(0,Number(v)||0),0),bakedN=sumQ(party?.bakedQtys);
    const midService=section==='service'&&!cool&&bakeType==='pizza'&&!!eatTime&&+eatTime<=now&&bakedN>0&&bakedN<sumQ(party?.qtys);
    if(section==='service')setServiceView(midService?'fillings':'dough');else setProtocolView('dough');
    openDestination(section,{way:named?'home':'resume',...(cool?{cool}:named?{at:namedRow.at,label:namedRow.label}:{})});
    if(midService){setServiceView('fillings');setPizzaPartyTab('bake');}
  },[recipeGenerated,destination,journalId,resumeTick]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(()=>{if(!execution&&!mixExecution)return;if(destination==='organisation'){setActiveStep(7);setAdvancedStep(9);setSetupOverview(false);}else if(destination==='batch'&&batchView!=='fillings')openDestination('recipe');},[execution,mixExecution,destination,batchView,activeStep,advancedStep,setupOverview]);
  function acceptFreshPlan(method:'none'|'poolish'|'biga',mix:Date,bake:Date,hours:number,inFridge:boolean,newBlocks:AvailabilityBlock[]) {
    if(execution||mixExecution)return;
    setPrefermentType(method);setPrefermentChosen(true);setPrefTapped(method);setPrefOffsetH(hours);setPrefGoesInFridgeState(inFridge);
    // A preferment plan replaces a direct-dough yeast amount; the offer said so before this tap.
    const replacesYeast=method!=='none'&&yeastPctOverride!==undefined;
    if(replacesYeast)setYeastPctOverride(undefined);
    setStartTime(mix);setEatTime(bake);setBlocks(newBlocks);setTimingOverrides({});setReplanRequested(false);
    setSessionRestored(true);setProtocolStale(false);setScheduleCandidateValid(true);setPrefermentValidity({type:method,valid:true});
    setAcceptedScheduleRepair(null);setStarterPlanResetKey(k=>k+1);
    const accepted={startTime:+mix,preparationAt:+mix-(method!=='none'?hours*3600000:0),bakeAt:+bake};setAcceptedPlan(accepted);
    saveSession(buildSessionPayload({...(replacesYeast?{yeastPctOverride:undefined}:{}),acceptedStartTime:accepted.startTime,acceptedPreparationAt:accepted.preparationAt,acceptedEatTime:accepted.bakeAt,prefermentType:method,prefermentChosen:true,prefOffsetH:hours,prefGoesInFridge:inFridge,startTime:+mix,eatTime:+bake,timingOverrides:{},protocolStale:false,computedRecipe:null,blocks:newBlocks.map(b=>({...b,from:+b.from,to:+b.to}))}));
    openDestination('recipe');
  }

  // Round 94 (owner design "A clear way back into the bake", 21 Dec 2026): home leads with the next timed step. One brown
  // card (the most urgent bake: a late key step asked first), a plain row for each other bake due now or within 12 h,
  // "My bakes · N more scheduled", "Continue planning" for the draft; after the bake, "Bake again" and "Rate your last
  // bake". No mini timeline (it lives in Preparation), no Rate rows (ratings live in My bakes).
  /** Round 113 (p8, F4): the other live bake to open instead of `ownId`: one whose step is due now, while `ownId` has none
   *  (Home's own rows and order). Null with one bake (rule B), or when the bake on screen has a step due too. */
  function bakeDueElsewhere(ownId: string | null, now = Date.now()): LiveJournalBake | null {
    try {
      const rows = mergeSharedJarRows(liveBakeRows(listJournal(), now, locale).filter(row => !row.rate), now, locale);
      const due = (row: LiveJournalBake) => !row.cooling && (!!row.ask || row.current) && row.at <= now;
      if (rows.length < 2 || rows.some(row => due(row) && (row.entry.id === ownId || !!row.jarWith?.some(entry => entry.id === ownId)))) return null;
      return homeLayout({ rows: rows.filter(due), over: [], draft: false, now }).primary;
    } catch { return null; }
  }
  // The same when the app comes back to the foreground without a load; never over an open sheet or a field being typed in.
  const hiddenAt = useRef<number | null>(null);
  const openDueElsewhere = useRef<() => void>(() => {});
  openDueElsewhere.current = () => {
    if (!bakeType || !recipeGenerated || protocolStale || homeShown || planEdit || decisionSheet || localSaveConflict) return;
    if (document.querySelector('[role="dialog"]') || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName ?? '')) return;
    const due = bakeDueElsewhere(journalId ?? currentJournalId());
    if (due) openHomeBake(due);
  };
  useEffect(() => {
    const on = () => {
      if (document.visibilityState === 'hidden') { hiddenAt.current = Date.now(); return; }
      const away = hiddenAt.current === null ? 0 : Date.now() - hiddenAt.current; hiddenAt.current = null;
      if (away > DUE_ELSEWHERE_AWAY_MS) openDueElsewhere.current();
    };
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);
  function openHomeBake(row: LiveJournalBake) {
    // The step the card names (round 94: the card's label and its target are one answer, `homeTarget`). A step due now is
    // the guide's own Now (its due or held action, a due fold, a late key step), which the guide opens by its clock; a
    // step ahead is opened at its time (round 69's row rule).
    // Round 102: the card's step is named to the guide whether it is ahead or due now (its time and its label), so the
    // label and the landing are one step by construction, a display-only step such as the starter's take-out included.
    answerWelcomeBack(); resumeToNow.current = true; rowOpensStep.current = row.resume ? false : row.label ? {at: row.at, label: row.label, ...(row.cooling ? {cool: true} : {})} : row.current ? false : {at: row.at}; landOnOpenStep();
    resumeFor.current = row.entry.id; setResumeTick(n => n + 1);
    // The bake already in this browser's draft resumes from it (it may be a second ahead of its entry).
    if ((row.entry.id === currentJournalId() || row.entry.id === DRAFT_SESSION_ID) && pendingSession?.recipeGenerated) { const own = loadSession(); acceptCurrentSessionStorage(); if (own) { applySession(own); return; } }
    void openJournalEntry(row.entry, false);
  }
  function continueDraft() {
    // A plan set aside when another bake was opened comes back as the draft (that bake stays in My bakes).
    if (homeKeptDraft) {
      const kept = homeKeptDraft, passed = bakeTimePassed(kept.session); setHomeKeptDraft(null); answerWelcomeBack();
      void openLocalBake(kept.session).then(ok => { if (ok) reopenDraft(kept.session, passed); });
      return;
    }
    const own = loadSession(); acceptCurrentSessionStorage(); answerWelcomeBack();
    if (!own) return;
    const passed = bakeTimePassed(own); // before the session is applied, which clears a passed bake time
    applySession(own); reopenDraft(own, passed);
  }
  /** Round 114: the draft goes at once; what it returns puts it back (My bakes' "Undo", until My bakes is left). */
  function deleteDraft(): (() => void) | null {
    if (homeKeptDraft) {
      const kept = homeKeptDraft; dropKeptDraft(kept.session); setHomeKeptDraft(null);
      return () => { archiveLocalBake(kept.session, true); setHomeKeptDraft(keptDraft()); };
    }
    const own = loadSession();
    if (!own || own.recipeGenerated || !pendingSession) return null;
    acceptCurrentSessionStorage();
    if (!clearSession()) return null;
    setPendingSession(null);
    return () => { if (saveSession(own)) setPendingSession(own); };
  }
  function bakeTimePassed(own: SessionData) { return !!own.eatTime && +new Date(own.eatTime) < Date.now(); }
  function reopenDraft(own: SessionData, passed: boolean) {
    // The draft as it was left; a bake time that has passed is asked again, every other choice kept (round 94).
    if (passed) { const custom = own.tab === 'custom'; setBakeTimeQuestion(true); openSetupStep(custom ? 9 : 7, custom); }
    else scrollToStepTop();
  }
  function againHome(entry: JournalEntry) {
    // Round 143 (Luca, twice: "Bake again" replaced the same bake he had half planned): its open plan is continued.
    const open = homeKeptDraft?.session ?? (pendingSession && !pendingSession.recipeGenerated ? pendingSession : null);
    if (open?.rebakeDraft && open.styleKey === entry.styleKey) { continueDraft(); return; }
    if (entry.id === DRAFT_SESSION_ID || (pendingSession?.recipeGenerated && entry.id === currentJournalId())) { bakePendingAgain(); return; }
    answerWelcomeBack();
    void openJournalEntry(entry, true);
  }
  const draftNameOf = (s: SessionData | null) => !s ? '' : s.bakeName?.trim() || (s.styleKey ? styleDisplayName(s.styleKey as StyleKey) : s.bakeType === 'pizza' ? 'Pizza' : (fr ? 'Pain et repas' : 'Bread & meals'));
  function renderHome() {
    const plan = homePlan;
    if (!plan || !homeHasBake) return journalRemoval ? <div style={{margin:'0 0 14px'}}><RemovedUndo entry={journalRemoval.entry} onUndo={undoRemovedBake}/></div> : null;
    const now = Date.now();
    const nameOf = (entry: JournalEntry) => journalTitle(entry, locale);
    const shown = [plan.primary, ...plan.soon].filter((row): row is LiveJournalBake => !!row);
    const homeEntries = shown.flatMap(other => [other.entry, ...(other.jarWith ?? [])]);
    // One name per bake (round 6, A6); a jar row names both bakes (round 8, S6), the same name once (round 9, N).
    const parts = (row: LiveJournalBake) => {
      const jarEntries = [row.entry, ...(row.jarWith ?? [])];
      const name = jarRowName(jarEntries.map(nameOf), locale);
      // Two bakes of the same name: the bake day tells them apart (round 9, S7), then their order (round 77, C).
      const day = jarEntries.length > 1 ? '' : twinBakeWhen(row.entry.eatTime, homeEntries.filter(other => other.id !== row.entry.id && nameOf(other) === nameOf(row.entry)).map(other => other.eatTime), locale);
      let count = jarEntries.length > 1 ? '' : bakeCount(row.entry.bakeType, row.entry.styleKey, row.entry.numItems, fr);
      const twin = (() => {
        if (jarEntries.length > 1 || row.entry.eatTime == null) return '';
        const group = homeEntries.filter(other => (other.id === row.entry.id || nameOf(other) === nameOf(row.entry) && other.eatTime === row.entry.eatTime && bakeCount(other.bakeType, other.styleKey, other.numItems, fr) === count))
          .filter((other, i, all) => all.findIndex(o => o.id === other.id) === i)
          .sort((a, b) => (a.createdAt ?? Infinity) - (b.createdAt ?? Infinity) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
        return group.length > 1 ? twinOrderWord(group.findIndex(other => other.id === row.entry.id), group.length, fr) : '';
      })();
      // Round 121 (p4: 5 of 10 baked, Home said "10 pizzas"): during the service the count is what is baked.
      const sum = (q?: Record<string, number> | null) => Object.values(q ?? {}).reduce((n, v) => n + Math.max(0, Number(v) || 0), 0);
      const party = row.entry.bakeType === 'pizza' ? row.entry.session.pizzaParty : null, baked = sum(party?.bakedQtys), of = Math.max(sum(party?.qtys), baked);
      if (baked > 0 && baked < of && row.entry.eatTime != null && row.entry.eatTime <= now) count = bakedCountLabel(baked, of, fr);
      return { name: [day && day[0].toUpperCase() + day.slice(1), name].filter(Boolean).join(' · '), tail: [count, twin].filter(Boolean).join(' · '), twin };
    };
    // The time first: today's clock alone, another day with its weekday ("Wed 8:00am" / « mer. 8h00 »), a week on its date.
    const whenOf = (ms: number, exact = false) => {
      const at = new Date(exact ? ms : roundToQuarter(new Date(ms)));
      return +at - now > 6 * 86400000 ? formatTime(at, locale) : at.toDateString() === new Date(now).toDateString() ? formatClock(at, locale) : dayClock(at, locale);
    };
    // A bake saved without its steps is named by the plan's own moment: the preferment, the mix or the bake.
    const stepOf = (row: LiveJournalBake) => {
      // The title of the page the tap opens (round 94), never shortened: card and page read the same words.
      if (row.label) return row.label;
      const s = row.entry.session as { startTime?: unknown; prefermentType?: unknown };
      const start = s.startTime == null ? null : +new Date(s.startTime as number);
      if (row.at === row.entry.eatTime) return fr ? 'Cuisson' : 'Bake';
      if (start != null && row.at < start) return s.prefermentType === 'biga' ? (fr ? 'Préparer la biga' : 'Make Biga') : (fr ? 'Préparer le poolish' : 'Make Poolish');
      return fr ? 'Pétrir' : 'Start Dough';
    };
    // Round 113: a bread on its rack: when it can be cut, in the bake-time screen's words.
    const coolingLead = (c: NonNullable<LiveJournalBake['cooling']>, label: string | null) =>
      `${label ?? ''} · ${sliceWords(c.kind, c.slice === null ? null : whenOf(c.slice, true), fr)}`;
    const lead = (row: LiveJournalBake, short = false) => row.ask ? missedStepQuestion(row.ask, fr, short) : row.cooling ? coolingLead(row.cooling, row.label)
      : `${row.current && row.at <= now + 60000 ? (fr ? 'Maintenant' : 'Now') : whenOf(row.at, row.exact)} · ${stepOf(row)}`;
    const dueLine = (row: LiveJournalBake) => {
      const at = new Date(roundToQuarter(new Date(row.at)));
      const today = at.toDateString() === new Date(now).toDateString();
      return fr ? `${row.ask === 'biga' ? 'prévue' : 'prévu'} ${today ? `à ${formatClock(at, locale)}` : dayClock(at, locale)}` : `due ${today ? `at ${formatClock(at, locale)}` : dayClock(at, locale)}`;
    };
    const p = plan.primary;
    const pp = p ? parts(p) : null;
    const removal = journalRemoval ? <RemovedUndo key="removed" entry={journalRemoval.entry} onUndo={undoRemovedBake}/> : null;
    // Round 114: a step's photo, as the guide saved it with its plan (`photo`); a cooling loaf on its rack; else the dish.
    const dishOf = (entry: JournalEntry) => entry.styleKey ? (ALL_STYLES as Record<string, { image?: string }>)[entry.styleKey]?.image ?? null : null;
    const facts = (entry: JournalEntry) => ({ styleKey: entry.styleKey ?? '', mixer: entry.session.mixerType, oven: entry.session.ovenType, items: entry.numItems, weight: entry.itemWeight });
    // The dish stands in when the step has no photo of its own, and for a plan not begun whose first step is over a day away.
    const photoOf = (row: LiveJournalBake) => {
      if (!row.started && !row.current && row.at - now > 24 * 3600000) return dishOf(row.entry);
      if (row.cooling) return stepPhoto('cool', facts(row.entry)) ?? dishOf(row.entry);
      const saved = guidePlanSnapshot(row.entry.id);
      if (saved?.folds?.some(fold => fold.at === row.at && fold.until === undefined)) return stepPhoto('fold', facts(row.entry));
      const step = saved?.steps.find(one => one.at === row.at);
      return step?.photo ?? (step?.mix ? stepPhoto('mix', facts(row.entry)) : null) ?? dishOf(row.entry);
    };
    const due = (row: LiveJournalBake) => !!row.ask || row.current && Math.round(row.at / 900000) * 900000 <= now + 60000 || startedAt(row) !== null;
    /** A mix or preferment the baker said they started: its own time ("Started 6:15pm"). */
    const startedAt = (row: LiveJournalBake) => {
      if (row.ask || !guidePlanSnapshot(row.entry.id)?.steps.some(step => step.at === row.at && step.started)) return null;
      const s = row.entry.session, made = s.mixExecution ?? s.execution;
      return made && startedOnly(made) ? made.actualAt - row.at > 20 * 60000 ? row.at : made.actualAt : null; // round 136: flour and water, before the starter
    };
    const word = (row: LiveJournalBake) => due(row) ? (fr ? 'Maintenant\u00a0: ' : 'Now: ') : (fr ? 'Ensuite\u00a0: ' : 'Next: ');
    /** The bake's day and what it makes ("Fri 25 Dec · 1 loaf"). */
    const rowFacts = (row: LiveJournalBake) => [row.entry.eatTime == null ? '' : formatBakeDateTime(new Date(row.entry.eatTime), locale).split(' · ')[0], bakeCount(row.entry.bakeType, row.entry.styleKey, row.entry.numItems, fr)].filter(Boolean).join(' · ');
    const more = (entry: JournalEntry) => entry.id !== DRAFT_SESSION_ID && <button type="button" className="bh-more" data-live-more={entry.id} aria-label={fr ? `Options pour ${nameOf(entry)}` : `Options for ${nameOf(entry)}`} onClick={() => setJournalEntryRequest({ id: entry.id, n: Date.now() })}><MoreDots/></button>;
    const myBakes = fr ? 'Mes fournées' : 'My bakes';
    // The last bake to rate leads Home when nothing is under way: the rating is then the thing to do.
    const rateLead = !p && plan.rateLast ? plan.rate : null;
    const links: { key: string; words: string; onClick: () => void; attrs?: Record<string, string | undefined> }[] = [];
    if (plan.rateLast && plan.rate && p) { const id = plan.rate.id; links.push({ key: 'rate', words: `${fr ? 'Notez la dernière' : 'Rate your last bake'} · ${nameOf(plan.rate)}`, onClick: () => setJournalEntryRequest({ id, n: Date.now() }) }); }
    // Round 143 (Luca, Hana, Greg: draining and cooking the toppings was never on Home): the last three hours before the bake,
    // while none of them is ticked.
    if (p && p.entry.bakeType === 'pizza' && p.entry.eatTime != null && now < p.entry.eatTime && p.entry.eatTime - now <= 3 * 3600000) {
      const party = p.entry.session.pizzaParty, some = (q?: Record<string, number>) => Object.values(q ?? {}).some(n => n > 0);
      if (some(party?.qtys) && !some(party?.bakedQtys) && !(party?.prepTicks?.length)) links.push({ key: 'toppings', words: fr ? 'Préparer les garnitures' : 'Prepare the toppings', onClick: () => { toppingsAfterOpen.current = 'prep'; openHomeBake(p); } });
    }
    // Round 146 (four of eight bakers: an unfinished plan was only "My bakes · 1 draft", under an empty page): with no bake
    // under way, it is opened from Home itself.
    const unfinished = !p && plan.draft ? pendingSession && !pendingSession.recipeGenerated && pendingSession.bakeType ? pendingSession : homeKeptDraft?.session ?? null : null;
    if (unfinished) links.push({ key: 'draft', words: `${fr ? 'Continuer' : 'Continue'} · ${draftNameOf(unfinished)}`, onClick: continueDraft });
    if (plan.again) links.push({ key: 'again', words: `${fr ? 'Refaire' : 'Bake again'} · ${nameOf(plan.again)}`, onClick: () => againHome(plan.again!), attrs: { 'data-live-again': '' } });
    // Later plans and an unfinished one wait in My bakes; the row says how many.
    const waiting = [plan.more > 0 ? (fr ? `${plan.more} ${plan.more > 1 ? 'prévues' : 'prévue'}` : `${plan.more} planned`) : '', plan.draft && !unfinished ? (fr ? '1 brouillon' : '1 draft') : ''].filter(Boolean).join(', ');
    links.push({ key: 'more', words: [myBakes, waiting].filter(Boolean).join(' · '), onClick: () => setLibraryRequest(n => n + 1), attrs: { 'data-home-more': '', 'data-live-setup': plan.draft ? '' : undefined } });
    return <nav data-home-bakes data-live-bakes={p ? '' : undefined} aria-label={fr ? 'Vos fournées' : 'Your bakes'} className="bh-home-bakes">
      {removal && removedRowIndex === 0 && removal}
      {p && pp && (() => { const photo = photoOf(p), began = startedAt(p); return <div className="bh-home-card" data-due={due(p) || undefined}>
        <button type="button" data-home-primary data-live-bake={p.entry.id} data-live-jar={p.jarWith?.length ? p.jarWith.map(entry => entry.id).join(' ') : undefined} data-live-ask={p.ask}
          aria-label={[lead(p), ...(p.aside ? [missedStepQuestion(p.aside, fr)] : p.open ? [p.open] : []), pp.name, ...(p.ask ? [dueLine(p)] : pp.tail ? [pp.tail] : [])].join(' · ')} onClick={() => openHomeBake(p)}>
          {photo && <span className="bh-photo bh-home-photo" data-home-photo><img src={photo} alt="" decoding="async" fetchPriority="high"/></span>}
          <span className="bh-home-panel">
            {p.ask || p.cooling ? <><span data-home-step className="bh-home-question">{p.ask ? lead(p) : p.label}</span>
              <span data-home-time className="bh-home-line">{p.ask ? (line => line[0].toUpperCase() + line.slice(1))(dueLine(p)) : sliceWords(p.cooling!.kind, p.cooling!.slice === null ? null : whenOf(p.cooling!.slice, true), fr)}</span></>
            : <><span data-home-time className={began ? 'bh-home-question' : 'bh-home-time'}>{began ? `${fr ? 'Début ' : 'Started '}${whenOf(began)}` : whenOf(p.at)}</span>
              <span data-home-step className="bh-home-line">{`${began ? '' : word(p)}${stepOf(p)}`}</span></>}
            {(p.aside || p.open) && <span data-home-aside style={{ display: 'block', fontSize: 15, lineHeight: 1.4 }}>{p.aside ? missedStepQuestion(p.aside, fr) : p.open}</span>}
            <span data-home-name className="bh-home-name">{[pp.name, pp.tail.replace(/(\d) /g, '$1\u00a0')].filter(Boolean).join(' · ')}</span>
          </span>
        </button>
        {more(p.entry)}
      </div>; })()}
      {rateLead && (() => { const entry = rateLead, open = () => setJournalEntryRequest({ id: entry.id, n: Date.now() });
        const picks = Object.entries(entry.session.pizzaParty?.qtys ?? {}).filter(([, n]) => n > 0).map(([id]) => id);
        const photo = servingPhoto(entry.styleKey ?? '', picks) ?? dishOf(entry);
        return <div className="bh-home-card" data-due="true">
          <button type="button" data-home-row="rate" onClick={open}>
            {photo && <span className="bh-photo bh-home-photo" data-home-photo><img src={photo} alt="" decoding="async" fetchPriority="high"/></span>}
            <span className="bh-home-panel"><span className="bh-home-question">{fr ? 'Comment s’est passée votre cuisson\u00a0?' : 'How did it turn out?'}</span>
              <span className="bh-home-name">{[nameOf(entry), bakeCount(entry.bakeType, entry.styleKey, entry.numItems, fr)].filter(Boolean).join(' · ')}</span></span>
          </button>{more(entry)}</div>; })()}
      {removal && removedRowIndex !== 0 && removal}
      {plan.soon.length > 0 && <div className="bh-home-rows" data-home-rows>
        {plan.soon.map(row => { const n = parts(row), dish = dishOf(row.entry); return <div key={row.entry.id} className="bh-bake-row">
          <button type="button" data-home-row="soon" data-live-bake={row.entry.id} data-live-jar={row.jarWith?.length ? row.jarWith.map(entry => entry.id).join(' ') : undefined} data-live-ask={row.ask}
            aria-label={[lead(row, true), n.name, n.twin].filter(Boolean).join(' · ')} onClick={() => openHomeBake(row)}>
            {dish && <img src={dish} alt="" width={60} height={60} loading="lazy" decoding="async"/>}
            <span className="bh-bake-row-text"><span data-row-name className="bh-bake-row-name">{[n.name, n.twin].filter(Boolean).join(' · ')}</span>
              <span className="bh-bake-row-facts">{rowFacts(row)}</span>
              <span data-row-lead className="bh-bake-row-step" data-due={due(row) || undefined}>{row.ask || row.cooling ? lead(row, true) : `${word(row)}${barStepTitle(stepOf(row))} ${whenOf(row.at)}`}</span></span>
          </button>
          {more(row.entry)}
        </div>; })}
      </div>}
      <div className="bh-home-links">{links.map(link => <button key={link.key} type="button" className="bh-act" data-home-row={link.key} {...link.attrs} onClick={link.onClick}><span className="bh-home-link-words">{link.words}</span><Arrow/></button>)}</div>
    </nav>;
  }
  useEffect(()=>{ if(destination!=='protocol') setPrepFromRecipe(false); },[destination]);
  // ── Handlers ──────────────────────────────
  const [showProductHome,setShowProductHome]=useState(false);
  /** The Recipe's bake time once the dough is mixed: the remaining plan's editor, in place. */
  const [bakeTimeOpen,setBakeTimeOpen]=useState(false);
  const [redivideOpen,setRedivideOpen]=useState(false);
  /** Round 127: the bake time asked for with the mix late and unconfirmed. */
  const [askBake,setAskBake]=useState<number|null>(null),[askBed,setAskBed]=useState(false);
  const [mixAsk,setMixAsk]=useState<false|'bake'|'count'>(false);
  /** The mix's time well past, nothing recorded: what can change depends on the answer (rounds 127, 130). */
  const mixUnanswered=()=>!replanRequested&&!mixExecution&&!(execution?.method==='none')&&recipeGenerated&&!protocolStale&&(commercialMethod||yeastType==='sourdough')&&!isUnleavened&&Date.now()>+startTime+mixOnTimeMs+RECORDED_ON_PLAN_MS&&!!eatTime&&Date.now()<+eatTime;
  const toppingsFrom=useRef<'guide'|'recipe'|'shopping'>('shopping');
  // Every bake under way stays on home, whatever the draft holds (18 Nov 2026 retention round 4: a tap on a family
  // card, or rating one bake, hid the others, even after a reload). The rows come from the journal each time home
  // shows; one bake that is the draft keeps the single Resume card (owner's rule B).
  const homeShown = showWelcomeBack || !bakeType || showProductHome;
  useEffect(() => {
    if (!homeShown) return;
    try {
      const now = Date.now();
      const entries = listJournal(), ownId = currentJournalId();
      // Round 110 (3.1): one rule for "over" (a bread an hour out of the oven was neither under way nor over: no row).
      const live = liveBakeRows(entries, now, locale), toRate = new Set(live.filter(row => row.rate).map(row => row.entry.id));
      let rows = live.filter(row => !row.rate);
      let over = entries.filter(entry => journalBakeOver(entry, now) || toRate.has(entry.id));
      // A draft's recipe with no journal entry reads as one (round 94), so it has its card too.
      if (pendingSession?.recipeGenerated && !entries.some(entry => entry.id === ownId)) {
        const own = sessionJournalEntry(pendingSession, ownId ?? DRAFT_SESSION_ID);
        if (pendingOver) over = [...over, own]; else rows = [...rows, ...liveBakeRows([own], now, locale).filter(row => !row.rate)];
      }
      // The bake open in this page, back on the family cards (‹ Previous, round 28 B1), is not offered as another bake
      // when it is the only one (owner's rule B).
      if (bakeType && recipeGenerated && rows.length === 1 && rows[0].entry.id === ownId) rows = [];
      // Two bakes on one jar: one row for the jar's step (round 8, S6); with one bake the rows are unchanged.
      rows = mergeSharedJarRows(rows, now, locale);
      const ownDraft = !!pendingSession && !pendingSession.recipeGenerated && !!pendingSession.bakeType;
      // Round 113: else the unfinished plan set aside when another bake was opened.
      // A copy of the draft itself (the page closed before the opened bake was saved) is not a second plan.
      if (ownDraft) dropKeptDraft(pendingSession!);
      const kept = ownDraft || bakeType && !recipeGenerated ? null : keptDraft();
      setHomeKeptDraft(kept);
      const draft = ownDraft || !!kept;
      const plan = homeLayout({ rows, over, draft, journalSize: entries.length, now });
      // A finished draft not in the journal is offered again, never rated here (it has no entry to rate).
      if (plan.again?.id === DRAFT_SESSION_ID || plan.rate?.id === DRAFT_SESSION_ID) plan.rateLast = false;
      setHomePlan(plan);
      setLiveBakes(plan.primary ? [plan.primary, ...plan.soon] : []);
    } catch {}
  // journalRemoval: a removal or an Undo changes the rows (the sheet's delete left them stale).
  }, [homeShown, locale, pendingSession, pendingOver, bakeType, recipeGenerated, journalId, journalRemoval, journalChanged]);
  // Leaving home, or another section, ends Undo (round 18, H3).
  const removalMovedPage = useRef(false);
  useEffect(() => { noteJournalNavigation('page', `${homeShown ? 'home' : 'bake'}:${destination}:${activeTab}`, removalMovedPage.current); removalMovedPage.current = false; }, [homeShown, destination, activeTab]);
  // A removed bake that was the draft on screen goes with it (bh_session_v1); Undo brings it back behind Resume.
  function journalEntryRemoved(id: string) {
    const removal = pendingJournalRemoval();
    if (!removal || removal.entry.id !== id) return;
    setRemovedRowIndex(Math.max(0, liveBakes.findIndex(row => row.entry.id === id || !!row.jarWith?.some(entry => entry.id === id))));
    if (!removal.session) return;
    removalMovedPage.current = true; window.setTimeout(() => { removalMovedPage.current = false; }, 0);
    if (bakeType) startOver(); else { clearSession(); setPendingSession(null); }
    setJournalId(null); setShowWelcomeBack(false);
  }
  // A tab left open across a deployment reloads when it comes back, once the bake is saved (round 18, H5).
  useReloadOnNewDeployment(() => {
    if (localSaveConflict) return false;
    if (!bakeType) return true;
    try { if (recipeGenerated && journalId && journalId === currentJournalId()) refreshAcceptedJournal(); } catch {}
    return saveSession(buildSessionPayload());
  });
  function undoRemovedBake() {
    const removal = undoJournalRemoval();
    if (!removal?.session) return;
    const restored = loadSession();
    if (restored) { setPendingSession(restored); setShowWelcomeBack(true); }
  }
  const navigationHistory=useRef<string|null>(null);
  const replayingNavigation=useRef(false);
  const bakeTypeRef=useRef(bakeType);bakeTypeRef.current=bakeType;
  useEffect(()=>{
    const pop=(event:PopStateEvent)=>{
      const saved=event.state?.bakerNavigation;
      if(!saved)return;
      // Round 78: a sheet's own history entry (Preparation's "All steps") pops back to the same route: nothing to replay.
      if(JSON.stringify(saved)===navigationHistory.current)return;
      if(!bakeTypeRef.current){
        // After a reload the bake waits behind "Resume": Back has no bake to replay
        // a route onto, so stay on the home screen with the Resume card.
        setShowProductHome(true);setActiveTab('batch');setBatchView('style');
        setActiveStep(1);setAdvancedStep(1);setSetupOverview(false);
        return;
      }
      replayingNavigation.current=true;
      setShowProductHome(saved.home||(!saved.family));
      setActiveTab(saved.route);setBatchView(saved.view);
      setActiveStep(saved.simpleStep);setAdvancedStep(saved.customStep);
      setSetupOverview(saved.overview);
    };
    window.addEventListener('popstate',pop);return()=>window.removeEventListener('popstate',pop);
  },[]);
  useEffect(()=>{
    if(isRestoringRef.current)return;
    const value={home:showProductHome||!bakeType,family:bakeType,route:activeTab,view:batchView,simpleStep:activeStep,customStep:advancedStep,overview:setupOverview};
    const encoded=JSON.stringify(value);
    if(encoded===navigationHistory.current)return;
    if(navigationHistory.current===null||replayingNavigation.current){
      history.replaceState({...history.state,bakerNavigation:value},'');
    }else history.pushState({...history.state,bhAllSteps:undefined,bakerNavigation:value},''); // round 78: a sheet's entry is not carried
    navigationHistory.current=encoded;replayingNavigation.current=false;
  // scheduleRestoreRevision: a restored bake records its entry once restoring ends,
  // so a reload before any further navigation still knows which destination it was on.
  },[showProductHome,bakeType,activeTab,batchView,activeStep,advancedStep,setupOverview,sessionRestored,scheduleRestoreRevision]);
  // Round 28 (B1): a bake with a recipe left for the family chooser (‹ Previous from its style, or its Bake row) is
  // remembered, so the family card tapped next asks "Replace your New York pizza, or plan both?" once.
  const switchFromRef = useRef<string|null>(null);
  const styleSwitchAnswered = useRef(false);
  const [switchAsk, setSwitchAsk] = useState<{kind:'family';bt:BakeType}|{kind:'style';sk:StyleKey}|null>(null);
  function backToProducts(){switchFromRef.current=recipeGenerated?(journalId??currentJournalId()):null;setShowProductHome(true);setActiveTab('batch');scrollToStepTop();}
  /** Replace: the old bake leaves the bakes under way (kept when it already carries a rating, notes or photos). */
  function retireReplacedBake(id: string) {
    try {
      const entry = getJournalEntry(id);
      if (!entry || entry.rating != null || entry.note || entry.photoIds.length) return;
      if (removeJournalBake(id)) finalizeJournalRemoval();
    } catch {}
  }
  function switchSubjectNow(): string {
    return switchSubject(bakeType, styleKey ? styleDisplayName(styleKey) : '', breadNoun(styleKey, numItems, fr), numItems, fr);
  }
  async function answerSwitch(answer: 'replace'|'both'|null) {
    const ask = switchAsk; setSwitchAsk(null);
    if (!ask || !answer) return;
    if (ask.kind === 'family') {
      const old = switchFromRef.current; switchFromRef.current = null;
      await selectBakeType(ask.bt, true);
      if (answer === 'replace' && old) retireReplacedBake(old);
      return;
    }
    styleSwitchAnswered.current = true;
    if (answer === 'both') {
      // The bake on screen stays as it is in My bakes; the new style becomes a bake of its own.
      try { refreshAcceptedJournal(); } catch {}
      try { forgetCurrentJournalBake(); } catch {}
      setJournalId(null); setAcceptedPlan(undefined); setPlanMoved(null); setChangeBase(null); acceptedSnapRef.current = null; acceptedAmountsRef.current = null;
    }
    selectStyle(ask.sk, true);
  }
  async function selectBakeType(bt: BakeType, switchAnswered = false) {
    if (!switchAnswered && switchFromRef.current && recipeGenerated && bakeType) { setSwitchAsk({kind:'family',bt}); return; }
    switchFromRef.current = null;
    // A family card on home always starts a fresh bake (round 18, H2): the bake on screen is kept in My bakes and
    // its home row or Resume card is the way back, so there is nothing to confirm.
    if (!startRecoverableBake()) return;
    setPendingSession(null); setShowWelcomeBack(false);
    setShowProductHome(false);
    setActiveTab('batch');setBatchView('style');setFillingsReturn(null);setPrepReturnToService(null);setShoppingReturnToFillings(false);
    setSandwichParty(createSandwichSnapshot());
    // Switching to bread retires any Pizza Party selections + their persisted
    // ticks so a bread bake never carries stale pizza toppings (spec: hide +
    // uncheck Pizza Night silently). Switching to pizza keeps nothing stale
    // because bread has no pizza-party state.
    if (bt === 'bread') {
      setPizzaPartyQtys({});
      setPizzaPartyTab('pick');
      try {
        localStorage.removeItem('bh_shop_ticks_v1');
        localStorage.removeItem('bh_shop_tick_amounts_v1');
        localStorage.removeItem('bh_prep_ticks_v1');
      } catch {}
    }
    setConfirmedSettings([]);
    setBakeType(bt);
    setTotalFlourTarget(undefined);
    setStyleKey(null);
    setOvenType(null); setOvenConstruction('tabletop');
    setActiveStep(1);
    setHighestStep(1);
    // Custom flow counters must reset too — otherwise a stale high step
    // leaves later steps (Oven, Mixer…) marked completed while their
    // values were just cleared, making them look "skipped".
    setAdvancedStep(1);
    setAdvancedHighestStep(1);
    // Deliberately NOT setModeChosen(true): picking a bake type used to drop
    // the baker straight into setup, because the mode was a permanent bar at
    // the top they could flip at any time. It is a page now, so choosing Pizza
    // has to lead to it rather than past it.

    // ── Last bake's equipment (oven by family, kneading, commercial yeast), under the profile ──
    const last = loadLastEquipment();
    lastCustomCarryRef.current = lastCarryFor(bt);
    setPresetSteps([]); setLastYeastShown(null);setPrefPresetWhy(null);setPrefTapped(null);setLastStarterAnswer(null); setSimpleOvenChanged(false); setSimpleOvenChoiceOpen(false);
    // The kitchen of the last recipe presets the Kitchen page (18 Nov 2026 retention round 4: a new bake from scratch
    // was back at 22 °C); round 34: it is asked every time, so it is not confirmed here. The profile's fridge still wins below.
    if (typeof last.kitchenTemp === 'number' && last.kitchenTemp >= 10 && last.kitchenTemp <= 40) {
      setKitchenTemp(last.kitchenTemp); setLastKitchenTemp(last.kitchenTemp);
    } else setLastKitchenTemp(null);
    // Round 35 (owner): the fridge starts at 6 °C (the profile's when it sets one, below); last time's value is Custom's
    // only, applied when the baker customizes (applyLastCustomCarry) and shown in Fine-tune.
    setFridgeTemp(6);
    // ── Baker profile prefill — bakeType-compatible defaults, always overridable ──
    const prof = loadProfile();
    if (prof) {
      let applied = false;
      const ovenPool = bt === 'bread' ? BREAD_OVEN_TYPES : OVEN_TYPES;
      const prefOven = (bt === 'bread' ? prof.ovenTypeBread : prof.ovenTypePizza) ?? prof.ovenType;
      if (prefOven && prefOven in ovenPool) {
        // Round 35: the usual oven. Custom preselects it (before last time's) and its Equipment step is to check;
        // Simple bakes in it when it is not a standard home oven (a standard one is Simple's own default).
        setOvenType(prefOven as AnyOvenType); confirmSetting('oven',prefOven); markProfile('oven'); setCarriedEquip(c => ({...c, oven: prefOven, ovenWhy: 'usual'})); applied = true;
        if (lastCustomCarryRef.current) lastCustomCarryRef.current.profileOven = true;
      }
      // Style is deliberately NOT prefilled. Oven, mixer and yeast describe the
      // baker's kitchen and are stable between bakes; the style is the one
      // creative decision of THIS bake. Prefilling it meant a returning baker
      // was handed a Neapolitan they never picked — and once Suivant started
      // skipping answered steps, they never even saw the page to change it.
      // Round 35 (owner): kneading is not a profile setting: Simple kneads by hand, Custom asks it (preselected
      // from last time). A mixer stored by an earlier version is never read.
      // Round 35 (owner): the yeast type is not a profile setting: Simple plans in instant, Custom asks it
      // (preselected from last time). A yeast type stored by an earlier version is never read.
      // Preferment — Custom-mode preference only (Simple has no preferment
      // step to change it in), and never on the sourdough path (levain).
      // Pizza only — biga/poolish preferences are pizza-centric; bread has its
      // own preferment conventions and shouldn't inherit the pizza pick.
      if (bt !== 'bread' && prof.prefermentType && prof.preferredMode === 'custom'
          && ['none', 'poolish', 'biga'].includes(prof.prefermentType)) {
        // The profile IS an answer — the baker set it, just not in this
        // session. That is the whole point of the rule: profile or baker,
        // never a code default.
        setPrefermentType(prof.prefermentType as PrefermentType); applied = true;
        markProfile('preferment'); confirmSetting('method',prof.prefermentType); setPrefermentChosen(true);
      }
      if (prof.fridgeTemp !== undefined) { setFridgeTemp(prof.fridgeTemp); applied = true; }
      if (prof.preferredMode) { setTab(prof.preferredMode); applied = true; }
      if (prof.starter) {
        setStarterMature(prof.starter.mature);
        setStarterHasRye(prof.starter.hasRye);
        setTang(prof.starter.tang);
      }
      if (applied) setProfilePrefilled(true);
      // The flow always opens on Style now. It is the one page a returning
      // baker still has to answer, and Suivant skips whatever the profile
      // already covered from there.
    }
  }

  // First step whose value is genuinely missing — used when switching
  // Simple ↔ Custom so the baker lands exactly where input is needed,
  // with everything already answered marked complete (no re-clicking).
  // ── Share the CURRENT session — saves (signed-in) then opens the share
  // sheet via Header's openSessionId plumbing. Single source for the party
  // Bake tab, the Recipe-tab PlanNav pill and the Guide-end chip. ──
  // Du travail à l'écran : des pizzas choisies ou cuites comptent autant
  // qu'une recette générée.
  const hasWorkInProgress =
    Object.keys(sandwichParty.qtys).length > 0 ||
    Object.keys(pizzaPartyQtys).length > 0 ||
    Object.keys(bakedPartyQtys).length > 0 ||
    sessionSaved;

  // Une seule construction de l'instantané Pizza Party. Il en existait six,
  // dont cinq perdaient bakedQtys et toutes les six perdaient les cases
  // cochées — alors que SessionData les declare et qu'applySession sait deja
  // les relire. Le type et la lecture les attendaient, rien ne les ecrivait.
  //
  // Les ticks vivent dans localStorage (bh_shop_ticks_v1 / bh_prep_ticks_v1),
  // ecrits par ShoppingList et PrepTab. On les lit ici a l'enregistrement :
  // c'est la meme paire de cles qu'applySession reecrit a la restauration,
  // donc aucune migration Supabase — dough_snapshot est du jsonb.
  function buildPizzaPartySnapshot() {
    if (Object.keys(pizzaPartyQtys).length === 0) return null;
    let shopTicks: Record<string, boolean> | undefined;
    let shopTickAmounts: Record<string, number> | undefined;
    let prepTicks: string[] | undefined;
    try {
      const rawShop = localStorage.getItem('bh_shop_ticks_v1');
      if (rawShop) shopTicks = JSON.parse(rawShop) as Record<string, boolean>;
      const rawAmounts = localStorage.getItem('bh_shop_tick_amounts_v1');
      if (rawAmounts) shopTickAmounts = JSON.parse(rawAmounts) as Record<string, number>;
      const rawPrep = localStorage.getItem('bh_prep_ticks_v1');
      if (rawPrep) prepTicks = JSON.parse(rawPrep) as string[];
    } catch { /* mode prive : la fournee se sauve quand meme */ }
    return {
      qtys: pizzaPartyQtys,
      bakedQtys: Object.keys(bakedPartyQtys).length > 0 ? bakedPartyQtys : undefined,
      shopTicks,
      shopTickAmounts,
      prepTicks,
    };
  }

  saveCurrentSessionRef.current = () => saveCurrentSession();
  shareCurrentSessionRef.current = () => shareCurrentSession();

  // Le baker avait demandé Sauvegarder ou Partager, on lui a demandé de se
  // connecter : il n'a pas à redemander. Le rejeu vit ici et pas dans
  // onAuthStateChange, qui se déclenche avant que la session locale soit
  // réappliquée — on aurait enregistré une session vide sur le compte.
  const replayedRef = useRef(false);
  useEffect(() => {
    if (!user || replayedRef.current) return;
    const intent = readAuthIntent();
    if (!intent) return;
    if (!restoreSettledRef.current) return;   // restauration en vol
    replayedRef.current = true;
    clearAuthIntent();
    setShowWelcomeBack(false);
    setCloudResume(null);        // rien d'autre ne s'offre à cet instant
    setShowSignInForSave(false);
    void (async () => {
      // Rendu visible : sans ça le baker revient connecté, ne voit rien
      // bouger, et croit devoir réappuyer sur Sauvegarder.
      setCloudSaveState('saving');
      try {
        // Sharing already saves once. Each handler owns its success/failure state.
        if (intent === 'share') await shareCurrentSessionRef.current?.();
        else await saveCurrentSessionRef.current?.();
      } catch (e) {
        console.error('Replay after sign-in failed:', e);
        setCloudSaveState('failed');
      }
    })();
  }, [user, authTick]);

  async function shareCurrentSession() {
    if (!user) {
      stashAuthIntent('share');
      window.dispatchEvent(new Event('bh-open-auth'));
      return;
    }
    if (await saveCurrentSession()) setShareSessionId(savedCloudIdRef.current);
  }

  function firstIncompleteStep(isCustom: boolean): number {
    if (!styleKey) return 1;
    if (isCustom && (!customKitchenConfirmed || presetSteps.includes(3))) return 3;
    // Oven and mixing share the equipment page (3) since A2.
    if (!ovenType || !mixerType) return 3;   // qty (2) + climate (4) have sane defaults
    if (isCustom) {
      if (!flourAnswered || archivedFlourNames.length || presetSteps.includes(6)) return 6;
      if (showPrefermentChoice && (!prefermentChosen || presetSteps.includes(8))) return 8;
      if (!isUnleavened && (!yeastType || presetSteps.includes(7))) return 7;       // flour (6) has a default blend
      return 9;                       // preferment (8) defaults to Direct — scheduler is the goal
    }
    if (!isUnleavened && !yeastType) return 6;
    return 7;                         // scheduler
  }

  // Guidance level never changes the selected dough or leavening.
  const [generateSlot,setGenerateSlot]=useState<HTMLDivElement|null>(null);
  const collectingBakeTime=awaitingRecipeChoice && tab==='simple' && !recipeGenerated;
  // The cooling note is said once on this device, before the first bake time is picked
  // (17 Nov 2026 retention: it repeated on every bake-time screen of every bake).
  const [coolingNoteSeen]=useState(()=>{try{return localStorage.getItem('bh_cooling_note_v1')==='1';}catch{return false;}});
  const showCoolingNote=!!styleKey&&collectingBakeTime&&!eatTime&&!coolingNoteSeen&&bakeType==='bread'&&!isUnleavened&&breadProtocol?.cooking!=='griddle'&&!['focaccia','fougasse','panuozzo',...SERVED_WARM_BREADS].includes(styleKey);
  useEffect(()=>{if(showCoolingNote)try{localStorage.setItem('bh_cooling_note_v1','1');}catch{}},[showCoolingNote]);
  const bakeTimeOnly=recipeGenerated && bakeTimeQuestion && !replanReturn;
  const customQuestionOnly=customBakeQuestion && !recipeGenerated && !planDetail;
  // The question-only view ends once the baker leaves the timing screen.
  useEffect(()=>{if(bakeTimeQuestion&&(destination!=='organisation'||setupOverview))setBakeTimeQuestion(false);},[bakeTimeQuestion,destination,setupOverview]);
  useEffect(()=>{if(planDetail&&(destination!=='organisation'||setupOverview||recipeGenerated))setPlanDetail(false);},[planDetail,destination,setupOverview,recipeGenerated]);
  useEffect(()=>{if(decisionSheet&&destination!=='organisation'&&!(weekdayHost&&destination==='recipe'))setDecisionSheet(null);},[decisionSheet,destination,weekdayHost]);
  useEffect(()=>{if(weekdayHost&&destination!=='recipe'){setWeekdayHost(null);if(decisionSheet)setDecisionSheet(null);}},[weekdayHost,destination,decisionSheet]);
  // Round 52 (7, Edinburgh): a bake-time change whose "Before your recipe" question was left unanswered is not the
  // plan: on bake day (Preparation, Baking & serving) the plan stays the one the recipe was made with ("Next: Start
  // Dough · Sun 4:00am" was the 9:00am bake never accepted). Only when the bake time is the one change.
  // Round 123 (p2, three runs: starter fed again at 7pm, Thursday tapped and not applied, Preparation said "Now: mix" for
  // Wednesday): once the starter was fed again, the plan the recipe was made with is gone; the change waits for its update.
  const starterMovedOn=()=>{
    if(yeastType!=='sourdough'||!starterFeedRecords.length)return false;
    const id=journalId??currentJournalId(),kept=lastGoodPlanRef.current??(id?getJournalEntry(id)?.session??null:null);
    // The bake's own entry says it is waiting for a new plan (it follows the feed), or knows fewer feeds.
    return !!kept&&(kept.starterRecoveryPending===true||starterFeedRecords.length>normalizeStarterFeedRecords(kept.starterFeedRecords).length);
  };
  /** The bake as its recipe was made: from this visit, else its own entry, which an unapplied change never touches. */
  function acceptedSession(): SessionData | null {
    const id = journalId ?? currentJournalId(), kept = lastGoodPlanRef.current ?? (id ? getJournalEntry(id)?.session ?? null : null);
    return kept?.recipeGenerated && !kept.protocolStale ? kept : null;
  }
  const keepAcceptedBakeTime=()=>{
    // Round 122 (p2: Wednesday's mix before the feed moved for Thursday): the whole plan the recipe was made with comes back,
    // its starter steps too: from this visit, else from the bake's own entry, which an unapplied change never touches.
    const id=journalId??currentJournalId(),kept=lastGoodPlanRef.current??(id?getJournalEntry(id)?.session??null:null);
    if(kept&&acceptedPlan?.bakeAt&&kept.recipeGenerated&&+new Date(kept.eatTime as unknown as number)===acceptedPlan.bakeAt&&!kept.protocolStale){
      lastGoodPlanRef.current=null;setDecisionSheet(null);
      applySession({...kept,activeTab});saveSession({...kept,activeTab});
      setStarterPlanResetKey(k=>k+1);setReplanReturn(null);setPlanReplanPending(false);
      return;
    }
    if(!acceptedPlan?.bakeAt)return;
    setEatTime(new Date(acceptedPlan.bakeAt));setStartTime(new Date(acceptedPlan.startTime));
    if(acceptedPlan.preparationAt!==acceptedPlan.startTime)setPrefOffsetH((acceptedPlan.startTime-acceptedPlan.preparationAt)/3600000);
    setTimingOverrides({});setDecisionSheet(null);
    // Still stale only when another choice changed too (that one keeps its "Update my recipe").
    if(generatedRecipeInputKey.current===null||generatedRecipeInputKey.current===recipeInputKey)setProtocolStale(false);
  };
  // A reload clears the stale flag but keeps the unaccepted bake time: the accepted plan's own bake is the test.
  const pendingBakeTime=recipeGenerated&&!!acceptedPlan?.bakeAt&&!!eatTime&&+eatTime!==acceptedPlan.bakeAt;
  const pendingBakeTimeOnly=pendingBakeTime&&protocolStale&&generatedRecipeInputKey.current===recipeInputKey;
  useEffect(()=>{if(pendingBakeTime&&!mixExecution&&!execution&&(destination==='protocol'||destination==='service')){if(starterMovedOn()){if(!protocolStale)setProtocolStale(true);}else keepAcceptedBakeTime();}},[pendingBakeTime,destination]); // eslint-disable-line react-hooks/exhaustive-deps
  // The weekday "No" (round 49, 2): once the planner's replan has landed, a clash opens the sheet over the Recipe; a
  // plan that fits makes the recipe again where the baker is ("Plan updated" names what moved).
  useEffect(()=>{
    if(!weekdayHost||weekdayHost.settled||planReplanPending)return;
    const timer=setTimeout(()=>setWeekdayHost(current=>current&&{...current,settled:true}),350);
    return()=>clearTimeout(timer);
  },[weekdayHost,planReplanPending]);
  useEffect(()=>{
    if(!weekdayHost?.settled||decisionSheet)return;
    if(sheetDecisionPending){setDecisionSheet('generate');return;}
    setWeekdayHost(null);
    // A plan that cannot be settled here opens where it can (handleGenerate routes it, as before round 49).
    handleGenerate(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[weekdayHost?.settled]);
  const sheetDecisionPending = tab==='custom' ? customDecisionPending : simpleDecisionPending;
  // After a step moved in place on the Recipe's plan, the recipe follows the new times.
  const planEditFrom = useRef<string|null>(null);
  // The scheduler re-reports its validity after the inline editor closes; regenerate once it has.
  const planRegenPending = useRef(false);
  // After an inline edit, a short line under the moved row replaces the "Plan updated" note.
  const [planNote, setPlanNote] = useState<{key:string;yeast:{from:number;to:number}|null;moved?:{prep?:number;mix?:number}}|null>(null);
  // Round 45 (7): the times the inline edit started from, so the line after Update recipe names what moved.
  const planFromTimes = useRef<{mix:number;prep:number|null}|null>(null);
  const planNoteKey = useRef<string|null>(null);
  const planYeastFrom = useRef<number|undefined>(undefined);
  const planYeastAwait = useRef(false);
  const doseOf = (r: typeof recipe) => recipeYeastTotal(r);
  useEffect(()=>{
    if(!planRegenPending.current||planEdit||!recipeGenerated||!canGenerate)return;
    planRegenPending.current=false;planYeastAwait.current=true;handleGenerate(true);
    // The line under the moved row replaces the "Plan updated" box handleGenerate would show.
    setPlanMoved(null);
    const from=planYeastFrom.current,to=doseOf(recipe);
    const was=planFromTimes.current,moved:{prep?:number;mix?:number}={};
    if(was&&+startTime!==was.mix)moved.mix=+startTime;
    if(was&&prefStartTime&&+prefStartTime!==was.prep)moved.prep=+prefStartTime;
    setPlanNote({key:planNoteKey.current??'mix',yeast:from!==undefined&&to!==undefined&&Math.abs(from-to)>=0.001?{from,to}:null,moved});
  });
    useEffect(()=>{
    if(!planYeastAwait.current)return;
    planYeastAwait.current=false;
    // If the recipe settles only after the regeneration, the yeast is measured again.
    const from=planYeastFrom.current,to=doseOf(recipe);
    setPlanMoved(null);
    setPlanNote(note=>note&&{...note,yeast:from!==undefined&&to!==undefined&&Math.abs(from-to)>=0.001?{from,to}:null});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[recipe]);
  useEffect(()=>{
    const times=`${+startTime}|${prefStartTime?+prefStartTime:''}`;
    if(planEdit){if(planEditFrom.current===null){planEditFrom.current=times;planFromTimes.current={mix:+startTime,prep:prefStartTime?+prefStartTime:null};planYeastFrom.current=doseOf(recipe);planNoteKey.current=planEdit==='pref'?'preferment':'mix';setPlanNote(null);}return;}
    if(planEditFrom.current===null)return;
    const moved=planEditFrom.current!==times;
    planEditFrom.current=null;
    // Regenerating records the new plan and shows "Plan updated" with what changed.
    if(moved&&recipeGenerated)planRegenPending.current=true;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[planEdit]);
  useEffect(()=>{if(planEdit&&destination!=='recipe')setPlanEdit(null);},[planEdit,destination]);
  useEffect(()=>{if(planNote&&destination!=='recipe')setPlanNote(null);},[planNote,destination]);
  // After an inline change the page stays on the row that moved, where its note is (14 Nov 2026 audit).
  useEffect(()=>{
    if(!planNote)return;
    const id=window.setTimeout(()=>{const el=document.querySelector('[data-plan-note]');if(el)(el as HTMLElement).scrollIntoView({block:'center',behavior:'instant' as ScrollBehavior});},60);
    return()=>window.clearTimeout(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[planNote]);
  // The free oven slot was chosen: once the plan has settled on the new bake time, create the recipe as the sheet does.
  useEffect(()=>{
    const target=ovenSlotPending.current;
    if(!target||!eatTime||+eatTime!==target)return;
    const id=window.setTimeout(()=>{if(ovenSlotPending.current!==target)return;ovenSlotPending.current=null;ovenKept.current=target;setDecisionSheet('generate');},400);
    return()=>window.clearTimeout(id);
  },[eatTime,startTime,scheduleCandidateValid]);
  useEffect(()=>{
    if(!decisionSheet||sheetDecisionPending||!scheduleCandidateValid)return;
    const next=decisionSheet;setDecisionSheet(null);
    if(next==='return'){finishSetupEdit();return;}
    // Answered over the Recipe (round 49, 2): the recipe is made again there, with no confirm.
    if(weekdayHost){setWeekdayHost(null);if(canGenerate)handleGenerate(true);return;}
    if(tab==='simple')setAwaitingRecipeChoice(false);
    // handleGenerate routes a recipe that something else holds back to that question: never a tap without an answer.
    handleGenerate();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[decisionSheet,sheetDecisionPending,scheduleCandidateValid]);
  // Round 113 (p2, F1): a recipe asked for whose plan is neither valid nor a question the sheet can ask, once the search
  // has ended, opens the full planner, where the reason is written. "Create my recipe" never does nothing.
  useEffect(()=>{
    if(!decisionSheet||sheetDecisionPending||scheduleCandidateValid||planSearching||planReplanPending||weekdayHost)return;
    const id=window.setTimeout(()=>{
      const next=decisionSheet;setDecisionSheet(null);
      if(next==='return')setBakeTimeQuestion(false);
      else if(tab==='simple')setAwaitingRecipeChoice(false);
      else{openSetupStep(9,true);setPlanDetail(true);}
    },1500);
    return()=>window.clearTimeout(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[decisionSheet,sheetDecisionPending,scheduleCandidateValid,planSearching,planReplanPending,weekdayHost,tab]);
  // Fetch the recipe chunk while the baker is still setting up, so Generate opens it at once.
  useEffect(()=>{if(bakeType)void loadRecipeOutput();},[bakeType]);
  // There is no mode screen. A route that lands on setup before a mode exists goes to
  // the bake time (style first, if none), where customizing is offered as a link.
  useEffect(()=>{
    if(destination!=='organisation'||modeChosen||!bakeType)return;
    if(styleKey)openBakeTimeInputs();else{setBatchView('style');setActiveTab('batch');}
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[destination,modeChosen,bakeType,styleKey]);
  function openBakeTimeInputs(){
    chooseMode('simple');setSetupOverview(false);setAwaitingRecipeChoice(true);scrollToStepTop();
  }
  // Simple sourdough: "Where is your starter now?" becomes the starter state the
  // solver already plans from. The feed times are safe assumptions, not facts:
  //  · counter — fed within the last day. We assume a full day ago (the oldest
  //    case), so it is past its peak and the plan always opens with a refresh
  //    feed; assuming a fresher feed could time the mix on a peak already gone.
  //  · fridge — about a week since the last feed, the "A week+" age Custom uses
  //    (196 h), so the plan includes the revival refreshes the solver models.
  //  · bubbly now — an observed peak, exactly as Custom's "ready now" path; a far
  //    bake turns it into one more refresh inside the solver.
  function applySimpleStarterAnswer(answer:'counter'|'fridge'|'ready'|'unknown'){
    const now=Date.now(), quarter=15*60000;
    setSimpleStarterAnswer(answer);
    setHasNotFedYet(false);setFridgeOutTime(null);setFeedTime(null);setFeed2Time(null);setUsingPeak2(false);
    setStarterFridgeInTime(null);setStarterPeakTime(null);setStarterEvents([]);setStarterTimingValid(false);
    if(answer==='ready'){
      setPlanningMode('know_peak');setKnownPeakTime(new Date(now));setStarterLocation('rt');
      setLastFedTime(null);setLastFedAge(null);setStarterState('rt_fed');
    }else{
      // Round 37 (15): "I'm not sure (just received it)" is planned as the fridge week (no new peak constant): the
      // revival's wake-up feeds are those a week-old fridge starter gets.
      const fedAt=new Date(Math.floor((now-(answer==='counter'?24:196)*3600000)/quarter)*quarter);
      setPlanningMode('last_fed');setKnownPeakTime(null);setLastFedTime(fedAt);
      setLastFedAge(answer==='counter'?'yesterday':'week');
      setStarterLocation(answer==='counter'?'rt':'fridge');setStarterState(answer==='counter'?'rt_fed':'fridge_unfed');
    }
    setStarterPlanResetKey(k=>k+1);
  }
  // One jar, a second bake (round 23, item 3): the starter's state is already known from the other bake under way
  // that uses the same jar (its Simple answer, its last feed), so the question is not asked again. Read only while
  // the question is pending; the other bake's mix must still be ahead.
  function jarStarterOfOtherBake():{answer:'counter'|'fridge';lastFedTime?:number;lastFedAge?:string|null;lastFeedRatio?:number}|null{
    const own=journalId??currentJournalId();
    try{for(const row of liveJournalBakes()){
      const other=row.entry;const ses=other.session;
      if(row.rate||other.id===own||ses.yeastType!=='sourdough'||ses.startTime==null||!(ses.startTime>Date.now()))continue;
      const answer=ses.simpleStarterAnswer==='fridge'||ses.simpleStarterAnswer==='counter'?ses.simpleStarterAnswer
        :ses.planningMode==='last_fed'&&ses.lastFedTime!=null?(ses.starterLocation==='fridge'?'fridge':ses.starterLocation==='rt'?'counter':null):null;
      if(!answer)continue;
      return {answer,lastFedTime:ses.lastFedTime??undefined,lastFedAge:ses.lastFedAge,lastFeedRatio:ses.lastFeedRatio};
    }}catch{}
    // Round 55 (Bangkok: fed in the app that morning for the loaf, then asked again for the pizza): a feed recorded in
    // another bake in the last 24 hours is the jar's last feed, on the counter.
    try{
      const now=Date.now();let best:{at:number;ratio:number}|null=null;
      for(const entry of listJournal()){
        if(entry.id===own)continue;
        for(const record of normalizeStarterFeedRecords(entry.session.starterFeedRecords)){
          if(record.actualAt<=now&&now-record.actualAt<=24*3600000&&(!best||record.actualAt>best.at))best={at:record.actualAt,ratio:record.ratio};
        }
      }
      if(best)return {answer:'counter',lastFedTime:best.at,lastFedAge:now-best.at<20*3600000?'today':'yesterday',lastFeedRatio:best.ratio};
    }catch{}
    return null;
  }
  function adoptJarStarter(jar:NonNullable<ReturnType<typeof jarStarterOfOtherBake>>){
    applySimpleStarterAnswer(jar.answer);
    if(jar.lastFedTime!=null){setLastFedTime(new Date(jar.lastFedTime));if(jar.lastFedAge)setLastFedAge(jar.lastFedAge as typeof lastFedAge);}
    if(jar.lastFeedRatio)setLastFeedRatio(jar.lastFeedRatio as typeof lastFeedRatio);
  }
  // Round 34: last time's Custom oven, mixer and flour, preselected (confirmed so the pickers show them) and marked to
  // check: the Equipment and Flour steps are shown and passed, never skipped. Once per bake (the ref is consumed); the
  // profile's own equipment keeps priority; a style's own blend (campagne, rye, batbout) keeps its flours.
  function applyLastCustomCarry(): boolean {
    const carry = lastCustomCarryRef.current;
    lastCustomCarryRef.current = null;
    if (!carry) return false;
    const steps: number[] = [];
    const protocol = styleKey ? getBreadProtocol(styleKey) : undefined;
    const ovenPool = bakeType === 'bread' ? BREAD_OVEN_TYPES : OVEN_TYPES;
    // Round 35: the usual oven preselects the Equipment step but never answers it.
    if (carry.profileOven && ovenType && profileFields.has('oven')) steps.push(3);
    if (carry.oven && carry.oven in ovenPool && !profileFields.has('oven') && (!protocol || protocol.equipment.includes(carry.oven))) {
      setOvenType(carry.oven); confirmSetting('oven', carry.oven); markProfile('last'); setCarriedEquip(c => ({...c, oven: carry.oven, ovenWhy: 'last'})); steps.push(3);
    }
    if (carry.mixer && !profileFields.has('equip') && (!protocol || protocol.supportedMixers.includes(carry.mixer))) {
      setMixerType(carry.mixer); setWaterMethod(carry.mixer === 'spiral' ? 'direct' : 'premelt'); confirmSetting('mixer', carry.mixer); markProfile('last'); setCarriedEquip(c => ({...c, mixer: carry.mixer})); steps.push(3);
    }
    if (carry.fridge != null && loadProfile()?.fridgeTemp === undefined) setFridgeTemp(carry.fridge);
    // Round 46 (A): the most recent flour or blend the baker chose for THIS style (only chosen flours feed the list).
    const lastOfStyle = recentFlours(listJournal(), styleKey, journalId, b => archivedBlendSelections(b).length > 0)[0]?.blend ?? carry.flour;
    if (lastOfStyle) { setFlourBlend(withCatalogueRules(JSON.parse(JSON.stringify(lastOfStyle)))); setFlourChosen(true); steps.push(6); }
    // Round 35: last time's commercial yeast type, preselected and to check (never for a levain style or a flatbread
    // without yeast; a sourdough answer stays the baker's).
    if (carry.yeast && yeastType !== 'sourdough' && !isLevainStyle(styleKey) && !isUnleavened) {
      chooseYeast(carry.yeast); confirmSetting('yeast', carry.yeast); setLastYeastShown(carry.yeast); steps.push(7);
    }
    // Round 37 (10, owner): the Preferment step is always preselected in Custom, never skipped: last time's when the
    // planner has a plan for it at this bake (or no bake time yet), else the one that fits (biga, else poolish, else
    // direct), judged by the planner's own check at this bake (earliestPrefermentBake, maxDays 0), to check like the rest.
    const pick = prefermentPreselection(carry.preferment ?? null);
    // Round 52 (8): a method preselected because it fits reads "As last time" when the last Custom recipe used it.
    if (pick) { choosePreferment(pick.type); confirmSetting('method', pick.type); setPrefPresetWhy(pick.why === 'fits' && carry.prefermentUsed === pick.type ? 'last' : pick.why); steps.push(8); }
    if (steps.length) setPresetSteps(previous => [...new Set([...previous, ...steps])]);
    return steps.length > 0;
  }
  // Round 72 (6, owner): Simple plans with the equipment the baker chose in an earlier bake (`bh_last_equipment_v1`, explicit
  // Custom choices only: oven by family, kneading; the flour last chosen for this style), as Customize preselects them, so
  // both agree; the yeast is round 71's. Supersedes round 34 (3) / 35 (2). The profile's usual oven keeps priority; a choice
  // made for this bake stays; the carry is not consumed (Customize still marks these to check). Nothing stored: Simple as before.
  function applySimpleCarry() {
    const carry = lastCustomCarryRef.current;
    if (!carry) return;
    const protocol = styleKey ? getBreadProtocol(styleKey) : undefined;
    const ovenPool = bakeType === 'bread' ? BREAD_OVEN_TYPES : OVEN_TYPES;
    if (carry.oven && carry.oven in ovenPool && !profileFields.has('oven') && !(ovenType && confirmed('oven', ovenType)) && (!protocol || protocol.equipment.includes(carry.oven))) {
      setOvenType(carry.oven); confirmSetting('oven', carry.oven);
    }
    if (carry.mixer && !(mixerType && confirmed('mixer', mixerType)) && (!protocol || protocol.supportedMixers.includes(carry.mixer))) {
      setMixerType(carry.mixer); setWaterMethod(carry.mixer === 'spiral' ? 'direct' : 'premelt'); confirmSetting('mixer', carry.mixer);
    }
    if (!flourChosen && styleKey) {
      const lastOfStyle = recentFlours(listJournal(), styleKey, journalId, b => archivedBlendSelections(b).length > 0)[0]?.blend ?? carry.flour;
      if (lastOfStyle) { setFlourBlend(withCatalogueRules(JSON.parse(JSON.stringify(lastOfStyle)))); setFlourChosen(true); }
    }
  }
  function prefermentPreselection(last: PrefermentType | null): {type: PrefermentType; why: 'last'|'fits'} | null {
    // After a recipe the recipe's own method is adopted (round 9 E): nothing is preselected over it.
    if (!styleKey || recipeGenerated || isLevainStyle(styleKey) || yeastType === 'sourdough' || isUnleavened || prefermentChosen) return null;
    const protocol = getBreadProtocol(styleKey);
    if (enrichedDirectOnly) return null;
    const allowed = (t: PrefermentType) => !protocol || protocol.supportedPreferments.includes(t);
    const fits = (t: PrefermentType) => t === 'none' || !eatTime || prefermentFitsAt(t as 'biga'|'poolish', eatTime);
    // Round 55 (owner rule; Montréal's first Custom bake opened on Biga "Fits your timing"): a preferment is preselected
    // only when the baker chose it before; never one the baker did not choose.
    if (last && allowed(last) && fits(last)) return {type: last, why: 'last'};
    return null;
  }
  function prefermentFitsAt(type: 'biga'|'poolish', bake: Date): boolean {
    if (!styleKey) return false;
    try {
      const found = earliestPrefermentBake({...poolishInputs,now:Date.now(),blocks:[],kitchenTemp,fridgeTemp,styleKey,flourStrength,preheatMin:planPreheatMin,exitLeadMin,
        mixerType:(mixerType??'hand') as MixerType,numItems,mixingBatches:selectedMixingBatches,allowNight:true,type,storages:prefStoragesFor(type),from:bake,maxDays:0});
      return !!found && +found.bake === +bake;
    } catch { return false; }
  }
  // Round 151 (Lina: a rye on a stone changed to a tin loaf, which cannot use it: the oven was emptied, and Simple, which never
  // asks it, left "Bake time" grey with no reason): a quick bake always has an oven and a way to knead.
  useEffect(() => {
    if (tab !== 'simple' || !modeChosen || !styleKey) return;
    const profile = getBreadProtocol(styleKey), oven = bakeType === 'bread' ? 'standard_bread' : 'home_oven_standard';
    if (!ovenType) { setSimpleOvenChanged(false); setOvenType(profile && !profile.equipment.includes(oven) ? profile.equipment[0] as AnyOvenType : oven); }
    if (!mixerType) setMixerType(profile && !profile.supportedMixers.includes('hand') ? profile.supportedMixers[0] as MixerType : 'hand');
  }, [tab, modeChosen, styleKey, bakeType, ovenType, mixerType]);
  function chooseMode(key: 'simple' | 'custom') {
    setAdjustOpen(false); setAdjustUndo(null); setFineTunedSimple(false);
    const profile = styleKey ? getBreadProtocol(styleKey) : undefined;
    const ordinaryOven = bakeType === 'bread' ? 'standard_bread' : 'home_oven_standard';
    if (!ovenType || (profile && !profile.equipment.includes(ovenType))) {
      setOvenType(profile && !profile.equipment.includes(ordinaryOven) ? profile.equipment[0] as AnyOvenType : ordinaryOven);
    }
    if (!mixerType || (profile && !profile.supportedMixers.includes(mixerType))) {
      const preferredMixer: MixerType = 'hand';
      setMixerType(profile && !profile.supportedMixers.includes(preferredMixer) ? profile.supportedMixers[0] : preferredMixer);
    }
    const carried = key === 'custom' && applyLastCustomCarry();
    if (key === 'custom' && simpleStarterAnswer) {
      // The Simple answer only implied a last feed; Custom's Starter step asks for the real one.
      // Where it is was a real answer, so Customize keeps it (16 Nov 2026 review: asked twice).
      confirmSetting('starterLocation',starterLocation);
      setSimpleStarterAnswer(null);
      // Round 117 (W2): a recipe already made keeps the starter it was planned with, as it keeps its oven, flour and
      // preferment (adoptRecipeMethod): clearing it took the feeds off the plan for a baker who only looked at Customize.
      // The Starter step shows the answer and changes it; without a recipe that step still asks.
      if (recipeGenerated) confirmSetting('starterMature',String(starterMature));
      else {
        setPlanningMode('last_fed');setKnownPeakTime(null);setLastFedTime(null);setLastFedAge(null);
        setStarterEvents([]);setStarterPlanResetKey(k=>k+1);
      }
    }
    if (key === 'simple') applySimpleCarry();
    if (key === 'simple' && !yeastType) {
      // Round 71 (owner): the yeast the baker last picked (`rememberLastEquipment`, explicit choices only) for a new bake.
      const picked = isLevainStyle(styleKey) ? null : lastPickedYeast();
      chooseYeast(isLevainStyle(styleKey)?'sourdough':picked ?? 'instant');
      if (picked) confirmSetting('yeast', picked);
    } else if (key === 'simple' && yeastType !== 'sourdough' && yeastType !== 'instant' && !isUnleavened && (!confirmed('yeast', yeastType) || presetSteps.includes(7))) {
      // Round 35 (owner): Simple never asks the yeast and always plans in instant ("≈ ⅓ tsp · or 3.1 g fresh yeast").
      // Round 36 (owner): a yeast the baker chose for this bake in Custom stays when the bake goes back to Simple,
      // as its oven and mixer do; only a preselection never checked falls back to instant.
      chooseYeast('instant');
    }
    setTab(key); setModeChosen(true); setActiveTab('setup');
    // Land on the first step that actually needs input — completed
    // choices carry over, no re-clicking required.
    const target = !styleKey ? 1 : key === 'simple' ? 7 : !customKitchenConfirmed || carried ? 3 : firstIncompleteStep(true);
    if(target<=2){setBatchView(target===1?'style':'quantity');setActiveTab('batch');}
    if (key === 'custom') {
      setAdvancedStep(target);
      setAdvancedHighestStep(prev => Math.max(prev, target));
    } else {
      setActiveStep(target);
      setHighestStep(prev => Math.max(prev, target));
    }
    suppressNextScrollRef.current = true;
  }

  function selectStyle(sk: StyleKey, switchAnswered = false) {
    if (!switchAnswered && recipeGenerated && sk !== styleKey && !styleSwitchAnswered.current && (journalId ?? currentJournalId())) { setSwitchAsk({kind:'style',sk}); return; }
    const nextFamily = bakeSandwichFamily(sk);
    if (bakeType === 'bread' && sandwichParty.familyId !== nextFamily && Object.values(sandwichParty.qtys).some(q=>q>0)
      && !window.confirm(fr ? 'Changer de pain remplace vos garnitures sélectionnées. Continuer ?' : 'Changing bread replaces your selected fillings. Continue?')) return;
    setStyleKey(sk);
    if (sk !== styleKey) setConfirmedSettings(previous => previous.filter(item => item !== 'flour=recipe'));
    setSandwichParty(previous => switchSandwichFamily(previous, bakeSandwichFamily(sk)));
    // A blend style starts on its own flours; leaving one drops its untouched blend.
    const styleBlend = STYLE_DEFAULT_BLENDS[sk];
    if (styleBlend) { setFlourBlend({...styleBlend}); setFlourChosen(false); }
    else if (!flourChosen && isStyleDefaultBlend(flourBlend)) setFlourBlend({ flour1: bakeType === 'pizza' ? 'pizza00' : 'bread', flour2: null, ratio1: 100 });
    const profile = getBreadProtocol(sk);
    if (isUnleavened && profile?.method !== 'unleavened') { setYeastType(null); setPrefermentChosen(false); }
    if (!profile && ovenType === 'griddle') setOvenType(null);
    if (profile && ovenType && !profile.equipment.includes(ovenType)) setOvenType(null);
    if (profile && mixerType && !profile.supportedMixers.includes(mixerType)) setMixerType(null);
    if (profile && !profile.supportedPreferments.includes(prefermentType)) { setPrefermentType('none'); setPrefermentChosen(false); }
    if (profile && !profile.supportedPreferments.includes('levain') && yeastType === 'sourdough') setYeastType(null);
    if (profile?.method === 'unleavened') { setYeastType('instant'); setPrefermentType('none'); setPrefermentChosen(true); if(eatTime) setStartTime(new Date(+eatTime-45*60000)); }
    setManualHydration(undefined);
    setManualOil(oilDefault(sk));
    setManualSugar(sugarDefault(sk));
    // A pizza count the baker chose survives a change of pizza style; only the ball weight follows the style.
    // Round 52 (8, Nantes: 8 pizzas last week, 4 on the new bake): a new bake of a style made before starts from that
    // bake's count (its most recent one on this device); else the style's default.
    const lastCount = (() => { try { return listJournal().filter(e => e.styleKey === sk && e.id !== journalId && e.session?.recipeGenerated && Number.isInteger(e.numItems) && e.numItems > 0)
      .sort((x, y) => y.updatedAt - x.updatedAt)[0]?.numItems; } catch { return undefined; } })();
    // Round 142: from one pizza each to a tray to share (or back), the count is said in the new style's pieces.
    if (qtyChosen && bakeType === 'pizza') setNumItems(countForStyle(numItems, styleKey, sk, isPanPizzaStyle(sk) ? ALL_STYLES[sk].ballW : itemWeight));
    else setNumItems(lastCount ?? getBreadProtocol(sk)?.portions.count ?? STYLE_BALL_DEFAULTS[sk] ?? (bakeType === 'bread' ? 1 : tab === 'custom' ? 8 : 4));
    if (STYLE_HAS_DIAMETER.includes(sk)) {
      const defaultD = STYLE_DEFAULT_DIAMETER[sk] ?? 30;
      setPizzaDiameter(defaultD);
      setPizzaCorn(1);
      setItemWeight(pizzaWeightFromTable(sk, defaultD, 1));
    } else {
      setItemWeight(ALL_STYLES[sk].ballW);
    }
    // Stay on the chooser until the baker confirms with Continue.
  }
  // Round 74: a guide's link names the style (see the entry effect): once its family's fresh bake is on screen,
  // the style is selected there, as a tap on its card would; the ref clears when it shows.
  useEffect(() => {
    const sk = entryStyleRef.current;
    if (!sk) return;
    if (styleKey === sk) { entryStyleRef.current = null; return; }
    if (bakeType && !styleKey && bakeType === (sk in PIZZA_STYLES ? 'pizza' : 'bread')) selectStyle(sk);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bakeType, styleKey]);

  // Reset after React has committed the destination, including changes that
  // stay on the same route (quantity, mode, equipment and individual steps).
  // A value edit or opening/closing a detail sheet must not reset reading.
  const visiblePageKey = showProductHome || !bakeType ? 'home'
    : destination === 'organisation'
      ? `organisation:${modeChosen}:${tab}:${setupOverview}:${tab === 'simple' ? activeStep : advancedStep}:${equipmentPanel}`
      : `${destination}:${destination === 'batch' ? batchView : destination === 'protocol' ? protocolView : destination === 'service' ? serviceView : ''}:${companionVisible ? companionPhase : ''}`;
  const takePageReturn = useCallback((key:string):number|PageAnchor|null=>{
    const prev=shownPageKey.current;shownPageKey.current=key;
    const y=pageScrollRestore.current;pageScrollRestore.current=null;
    if(y!==null)return y;
    // Round 69 (01): a named task lands on its step, opened, under the bake bar.
    const land=pendingLanding.current;
    if(land&&Date.now()-land.at>8000)pendingLanding.current=null;
    else if(land&&land.match(key)){pendingLanding.current=null;return land.anchor;}
    // Round 69 (02): back from Pizzas (or a pizza's details) or the Shopping list, the Recipe opens on the row it was left
    // from, at the same height, once the layout settles; a recipe changed meanwhile lands on the nearest surviving row.
    if(key.startsWith('recipe:')&&/^(batch:fillings|shopping:)/.test(prev)){
      const memo=recipePlaces.current.get(currentJournalId()??'draft');
      if(memo)return {find:()=>findPlace(memo),fallback:memo.scrollY};
    }
    return null;
  },[]);
  // Round 69 (02): every tap on the Recipe remembers its place for this bake (the last one is where the baker left from).
  useEffect(()=>{
    const onTap=(event:Event)=>{
      if(!shownPageKey.current.startsWith('recipe:'))return;
      const root=document.querySelector('[data-navigation-page]');
      if(!root)return;
      const memo=rememberPlace(event.target instanceof Element?event.target:null,root,pageBarsBottom());
      if(memo)recipePlaces.current.set(currentJournalId()??'draft',memo);
    };
    document.addEventListener('click',onTap,true);
    return()=>document.removeEventListener('click',onTap,true);
  },[]);
  usePageTop(visiblePageKey, takePageReturn);
  // Round 37 (C.md 3.6, screen readers): the document title follows the screen, its visible page title first.
  const baseTitleRef = useRef<string | null>(null);
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (baseTitleRef.current === null) baseTitleRef.current = document.title;
    const timer = window.setTimeout(() => {
      const heading = Array.from(document.querySelectorAll('h1')).find(h => (h as HTMLElement).offsetParent !== null && h.textContent?.trim());
      const text = heading?.textContent?.trim();
      document.title = text && visiblePageKey !== 'home' ? `${text} · Baker Hub` : baseTitleRef.current ?? document.title;
    }, 0);
    return () => window.clearTimeout(timer);
  }, [visiblePageKey, activeStep, advancedStep, locale]);

  function scrollToStepTop() {

    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function openDestination(next:BakeDestination,target:{way?:GuideArrival['way'];at?:number;label?:string;step?:number;mix?:boolean;pref?:boolean;cool?:boolean}={}) {
    // Round 78: Preparation entered from a section (the Recipe's button, the Shopping list, the menu) opens on the due
    // step. Round 102: as one arrival, for Baking & serving too; a named step (`target`) opens instead of the due one.
    if(next==='protocol'||next==='service'){const {way,...named}=target;arrive(way??(named.step||named.mix||named.pref?'step':'section'),next,named);}
    setFillingsReturn(null);
    setPrepReturnToService(null);setShoppingReturnToFillings(false);
    if(next==='batch'&&batchView==='fillings')setBatchView(styleKey?'quantity':'style');
    if(next==='organisation'&&!styleKey){setActiveTab('batch');setBatchView('style');}
    else {
      if(next==='organisation'){
        if(activeStep<3)setActiveStep(3);
        if(advancedStep<3)setAdvancedStep(3);
      }
      if(next==='protocol'&&!hasFillings)setProtocolView('dough');
      if(next==='service'&&!hasFillings)setServiceView('dough');
      setActiveTab(routeForDestination(next));
    }
    scrollToStepTop();
  }
  // "Back to the bake time" opens the bake time (round 9 S5): from Fine-tune, My choices or a hidden replan the
  // sheet sat over another screen and only closed. On the bake-time question itself it just closes.
  function backToBakeTime() {
    setDecisionSheet(null);setOvenOffer(null);setWeekdayHost(null);
    const planStep=tab==='custom'?9:7;
    const onIt=activeTab==='setup'&&!setupOverview&&(tab==='custom'?customOrganisationFlow.activeId:simpleFlow.activeId)===planStep;
    if(onIt)return;
    if(recipeGenerated)captureEditReturn();
    setBakeTimeQuestion(true);openSetupStep(planStep);
  }
  function openSetupStep(id:number,custom=tab==='custom') {
    if(execution||mixExecution)id=custom?9:7;
    if (!custom && (id === 4 || id === 6)) id = 3;
    setSetupOverview(false);setGapReturnTo(null);
    if(id===3)setEquipmentPanel('oven');
    if(custom){setAdvancedStep(id);setAdvancedHighestStep(value=>Math.max(value,id));}
    else {setActiveStep(id);setHighestStep(value=>Math.max(value,id));}
    if(id<=2){setBatchView(id===1?'style':'quantity');setActiveTab('batch');}
    else setActiveTab('setup');
    scrollToStepTop();
  }
  function openCompanionPhase(phase:'pick'|'shop'|'prep'|'bake'|'serve') {
    if(bakeType==='pizza')setPizzaPartyTab(phase==='serve'?'bake':phase);
    else setSandwichParty(previous=>({...previous,tab:phase==='bake'?'serve':phase}));
    if(phase==='pick'){captureEditReturn();setBatchView('fillings');setActiveTab('batch');}
    else if(phase==='shop'){setShoppingReturnToFillings(destination==='protocol'&&protocolView==='fillings');setActiveTab('shopping');}
    else if(phase==='prep'){
      if(destination==='shopping'&&!recipeGenerated){openDestination('organisation');return;}
      setProtocolView(destination==='shopping'&&!shoppingReturnToFillings?'dough':hasFillings?'fillings':'dough');setShoppingReturnToFillings(false);setActiveTab('guide');
    }
    else {setServiceView(prepReturnToService??'dough');setPrepReturnToService(null);setShoppingReturnToFillings(false);setActiveTab('service');}
    scrollToStepTop();
  }
  function prepareFillingsFromService() {
    openDestination('protocol');
    setProtocolView('fillings');
    setPrepReturnToService(serviceView);
  }
  function captureEditReturn() {
    if(destination==='protocol'||destination==='service'||destination==='recipe'||destination==='shopping')setFillingsReturn({destination,view:destination==='protocol'?protocolView:destination==='service'?serviceView:'dough'});
  }
  function openSetupReview() {
    rememberGoodPlan();
    // Round 118 (Kenji): the dough is mixed, so its bake time is what can still change: the Recipe's own editor (the setup
    // planner asked him to make a poolish that was already in the dough).
    if(recordedMixAt!==undefined){changeBakeTime();return;}
    if(execution||mixExecution){openSetupStep(tab==='custom'?9:7);return;}
    captureEditReturn();setActiveTab('setup');setReviewMode(true);setSetupOverview(true);scrollToStepTop();
  }
  /** The Recipe's quantity: Quantity itself, or (dough made) what can still change, as Edit choices. */
  function editQuantity(sure=false) {
    // Round 130 (Omar: 5pm, the dough in its pan, "1 pan" to 2: 340 g of flour became 679 g, "Start Dough 2:15pm").
    if(!sure&&mixUnanswered()){openDestination('recipe');setBakeTimeOpen(false);setRedivideOpen(false);setMixAsk('count');return;}
    if(doughIsMixed&&!totalFlourTarget){setBakeTimeOpen(false);setRedivideOpen(open=>!open);return;}
    if(execution||mixExecution){openSetupReview();return;}
    rememberGoodPlan();captureEditReturn();setReviewMode(true);openSetupStep(2);
  }
  function backToSetupChoices() {
    setSetupOverview(true);setActiveTab('setup');scrollToStepTop();
  }
  // The plan the recipe was made with, kept while its times are edited: the way back when an edit
  // leaves a clash (18 Nov 2026 retention: no Back to Recipe until "Keep…").
  const lastGoodPlanRef = useRef<SessionData | null>(null);
  function rememberGoodPlan() {
    lastGoodPlanRef.current = recipeGenerated && !protocolStale && scheduleCandidateValid ? {...buildSessionPayload(), version: 1, savedAt: Date.now()} as SessionData : null;
  }
  function backToLastGoodPlan() {
    const good = lastGoodPlanRef.current;
    lastGoodPlanRef.current = null;
    if (good && JSON.stringify({...buildSessionPayload(), savedAt: 0}) !== JSON.stringify({...good, version: undefined, savedAt: 0})) {
      applySession({...good, activeTab: 'plan'});
      saveSession(good);
      // A fresh planner over the restored plan: the edited one must not write its draft back.
      setStarterPlanResetKey(k => k + 1);
    }
    setReplanReturn(null); setPlanReplanPending(false);
    openDestination('recipe');
  }
  function editRecipeTiming(sure=false) {
    if(!sure&&recordedMixAt===undefined&&movesAlone){openDestination('recipe');setRedivideOpen(false);setBakeTimeOpen(true);return;}
    // Round 127 (Omar: his dough in the tray since 3:30pm, "Mix 6:00pm, bake at 10:00pm" for a dinner half an hour later): the
    // mix late and never confirmed, its answer decides what can move, so it is asked first, on the Recipe.
    if(!sure&&mixUnanswered()){
      openDestination('recipe');setRedivideOpen(false);setMixAsk('bake');return;}
    setMixAsk(false);
    // A planned start that has passed with nothing recorded: Adjust timing is where "Not yet" goes — it offers the
    // updated plan (the question itself goes once the clock is on a later step; 18 Nov 2026 retention round 3).
    if(!execution&&!mixExecution&&commercialMethod&&yeastType!=='sourdough'&&plannedPreparationAt<=Date.now())setReplanRequested(true);
    setBakeTimeQuestion(false);
    rememberGoodPlan();
    // Round 122 (p8: Change times straight after Generate showed the bake time and no plan): the editor opens on the plan the
    // recipe was made with, as it does after a reload, instead of searching for one again.
    if(yeastType==='sourdough'&&recipeGenerated&&!protocolStale&&scheduleCandidateValid){setSessionRestored(true);setStarterPlanResetKey(k=>k+1);}
    captureEditReturn();
    openSetupStep(tab==='custom'?9:7);
  }
  // Round 57 (3): the biga note's way to the poolish, from the Recipe: the Preferment step, as from My choices.
  function openPrefermentEdit() {
    rememberGoodPlan();captureEditReturn();openSetupStep(8,true);
  }
  function openQuantityEdit() {
    if(mixUnanswered()){editQuantity();return;}
    if(doughIsMixed){openDestination('recipe');setBakeTimeOpen(false);setRedivideOpen(true);return;}
    captureEditReturn();setBatchView('quantity');setActiveTab('batch');scrollToStepTop();
  }
  function finishSetupEdit() {
    // A clean flag is not proof of current validity. Only an explicit return
    // attempt marks an invalid clean plan pending; never do this merely because
    // a restored planner is still initializing its readiness callbacks.
    if(recipeGenerated&&tab==='custom'&&customStarterStepId!==null&&!starterStateDescribed){openSetupStep(customStarterStepId);return;}
    if(recipeGenerated&&planReplanPending&&tab==='custom'&&!replanReturn){
      // The plan is re-derived where the baker is (the step's own planner, or a hidden one: customReplanHost),
      // then the recipe opens. Update recipe never walks the bake time (22 Nov 2026 round 9 E); a plan that
      // no longer fits opens where it can be settled (the settle effect hands it to handleGenerate).
      setReplanReturn({from:+startTime,settled:false});
      return;
    }
    if(recipeGenerated&&!canGenerate){setProtocolStale(true);handleGenerate(true);return;}
    // Round 37 (9): judged against the key the recipe was made with. The change effect had already moved
    // previousRecipeInputKey to the new quantity before the tap's render, so Update recipe opened the old Recipe with
    // the stale card and the Regenerate bar: two prompts for one intent.
    if(!recipeGenerated||protocolStale||previousRecipeInputKey.current!==recipeInputKey||(generatedRecipeInputKey.current!==null&&generatedRecipeInputKey.current!==recipeInputKey)){handleGenerate(true);return;}
    setSetupOverview(false);
    if(fillingsReturn)finishFillings();else openDestination('recipe');
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(()=>{if(qtyUpdatePending&&!qtyDraft){setQtyUpdatePending(false);finishSetupEdit();}},[qtyUpdatePending,qtyDraft,recipeInputKey]);
  // Round 41 (2, owner option A): "Adjust %" is Fine-tune for the recipe on screen. The oven, kneading, flour, yeast and
  // preferment the recipe was made with are adopted as answered (as adoptRecipeMethod does), with no last-time carry
  // (applyLastCustomCarry) and no steps to check (presetSteps); Simple's plan rules hold while it is open (planLadder),
  // so with no edit the recipe and plan are the ones on screen. "Update recipe" goes straight back to the Recipe.
  function openAdjust() {
    if (!recipeGenerated || adjustOpen) return;
    adjustRef.current = { snapshot: {...buildSessionPayload(), version: 1, savedAt: Date.now()} as SessionData, key: recipeInputKey, confirmed: confirmedSettings, prefermentChosen, finishing: false };
    const adopt: string[] = [];
    if (ovenType) adopt.push('oven=' + ovenType);
    if (mixerType) adopt.push('mixer=' + mixerType);
    if (!flourChosen && !confirmedSettings.some(item => item.startsWith('flour='))) adopt.push('flour=recipe');
    if (yeastType && yeastType !== 'sourdough') adopt.push('yeast=' + yeastType);
    setConfirmedSettings(previous => [...previous.filter(item => !adopt.some(a => item.startsWith(a.split('=')[0] + '='))), ...adopt]);
    if (!prefermentChosen) setPrefermentChosen(true);
    setAdjustOpen(true); setTab('custom'); setModeChosen(true);
    setAdvancedHighestStep(h => Math.max(h, CUSTOM_LAST));
    openSetupStep(10, true);
  }
  /** Back to Simple and the Recipe; `changed`: the adjusted recipe stands, with Undo. */
  function closeAdjust(changed: boolean) {
    const a = adjustRef.current;
    adjustRef.current = null;
    setAdjustOpen(false);
    if (!a) return;
    setConfirmedSettings(a.confirmed);
    setPrefermentChosen(a.prefermentChosen);
    setTab('simple');
    if (changed) { setFineTunedSimple(true); setAdjustUndo(a.snapshot); }
    openDestination('recipe');
  }
  function finishAdjust() {
    const a = adjustRef.current;
    if (!a) return;
    if (recipeInputKey === a.key && !protocolStale && !planReplanPending) { closeAdjust(false); return; }
    a.finishing = true;
    finishSetupEdit();
  }
  /** "‹ Recipe" from an open Adjust: nothing typed is kept. */
  function cancelAdjust() {
    const a = adjustRef.current;
    if (!a) return;
    if (recipeInputKey === a.key && !protocolStale && !planReplanPending) { closeAdjust(false); return; }
    adjustRef.current = null; setAdjustOpen(false);
    restoreBake(a.snapshot);
  }
  function undoAdjust() {
    const before = adjustUndo;
    setAdjustUndo(null);
    if (before) restoreBake(before);
  }
  function restoreBake(before: SessionData) {
    applySession({...before, activeTab: 'plan'});
    saveSession(before);
    setStarterPlanResetKey(k => k + 1);
    setReplanReturn(null); setPlanReplanPending(false);
    openDestination('recipe');
  }
  // The adjusted recipe is made (Update recipe re-plans where needed): back in Simple, on the Recipe, with Undo.
  useEffect(() => {
    const a = adjustRef.current;
    if (!adjustOpen || !a?.finishing || activeTab === 'setup' || protocolStale || planReplanPending || replanReturn) return;
    closeAdjust(recipeInputKey !== a.key);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adjustOpen, activeTab, protocolStale, planReplanPending, replanReturn, recipeInputKey]);
  // "Customize my bake" from My bake (Simple): the bake switches to Custom in place. Also the Recipe's baker's % "Adjust" (round 37, item 12).
  function customizeFromSimple(){ const carry=lastCustomCarryRef.current; const carried=!!(carry?.oven||carry?.mixer||carry?.flour); chooseMode('custom'); if(recipeGenerated){ 
                  // The recipe was made with this oven and kneading: the Equipment step shows them chosen,
                  // as its row does (18 Nov 2026 retention: "Standard home oven" in the row, nothing selected on the step).
                  // Round 34 (owner): last time's Custom oven, mixer and flour when there are some (applyLastCustomCarry),
                  // else the recipe's; preselected, not answered: Equipment and Flour are to pass before the recipe updates.
                  if(!carried){if(ovenType)confirmSetting('oven',ovenType);if(mixerType)confirmSetting('mixer',mixerType);}if(!flourChosen)confirmSetting('flour','recipe');adoptRecipeMethod(!!carry?.yeast);
                  // Round 35: the yeast (last time's, else the recipe's) is to check too.
                  setPresetFromLast(carried||!!carry?.yeast);setPresetSteps(previous=>[...new Set([...previous,3,6,...(yeastType&&yeastType!=='sourdough'&&!isUnleavened?[7]:[])])]);setAdvancedHighestStep(h=>Math.max(h,CUSTOM_LAST));
                  // Round 60 (c): straight onto Equipment, the first page of the walk (was My choices with one "Equipment →").
                  setCustomizeWalk(true); openSetupStep(3,true);} else {setCustomBakeQuestion(true); setSetupOverview(false);} scrollToStepTop(); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(()=>{if(batchView==='starter'&&!simpleStarterAnswer&&lastStarterAnswer)applySimpleStarterAnswer(lastStarterAnswer);},[batchView,lastStarterAnswer]);
  function openLateFillings() {
    captureEditReturn();
    setBatchView('fillings');setActiveTab('batch');scrollToStepTop();
  }
  function backFromFillings() {
    if(fillingsReturn?.forward){setFillingsReturn(null);openDestination('recipe');return;}
    if(fillingsReturn)finishFillings();else {setBatchView(styleKey?'quantity':'style');setActiveTab('batch');scrollToStepTop();}
  }
  function finishFillings() {
    // Round 76 (owner, 18 Dec): from the Recipe's row, "Skip toppings →" with nothing picked goes on to Preparation, as the
    // Recipe's own button does (its back then reads ‹ Recipe); with pizzas picked the Shopping list comes first.
    if(fillingsReturn?.forward&&!hasFillings){setFillingsReturn(null);setPrepFromRecipe(true);setProtocolView('dough');openDestination('protocol');return;}
    if(fillingsReturn){
      if(fillingsReturn.destination==='protocol')setProtocolView(hasFillings?fillingsReturn.view:'dough');else if(fillingsReturn.destination==='service')setServiceView(hasFillings?fillingsReturn.view:'dough');
      if(!hasFillings){setPrepReturnToService(null);setShoppingReturnToFillings(false);}
      setActiveTab(routeForDestination(fillingsReturn.destination));setFillingsReturn(null);scrollToStepTop();
    }else if(!styleKey){setBatchView('style');setActiveTab('batch');scrollToStepTop();}else openDestination('organisation');
  }
  function restoreNavigation(source:SessionData) {
    const restored=restoredBakeRoute(source,source.bakeType==='pizza'||!!source.styleKey&&!!bakeSandwichFamily(source.styleKey));
    setActiveTab(restored.route);setBatchView(restored.memory.batchView??'style');setProtocolView(restored.memory.protocolView??'dough');setServiceView(restored.memory.serviceView??'dough');setFillingsReturn(restored.memory.returnTo??null);setPrepReturnToService(restored.memory.prepReturnToService??null);setShoppingReturnToFillings(restored.memory.shoppingReturnToFillings??false);
  }

  // Both advance functions walk the step model rather than raw numbers. That
  // is what makes merging or hiding a step safe: a page that isn't in the list
  // can never be landed on, which is exactly how Suivant used to reach the
  // preferment step on the sourdough path and show a blank screen.
  // Suivant goes to the next step that still needs an answer, not merely the
  // next one in the list. A signed-in baker whose profile already carries oven,
  // mixer, yeast and preferment should not be walked through four pages that
  // only show them what they already told us.
  //
  // "Answered" is the same test the chips and the final CTA use
  // (stepAnswered): a real decision counts, a code default does not until the
  // baker has passed its page. That matters — if Suivant skipped the pages
  // carrying defaults, the last page's CTA would immediately send them back to
  // one, and the two controls would fight each other.
  //
  // Sourdough is the one exception that stays hardcoded: its step carries
  // session-specific starter questions (fed when, where) that no profile can
  // answer, so a stored yeast preference never skips it.
  function nextUnanswered(list: StepDef[], from: number, highest: number): number {
    const i = list.findIndex(s => s.id === from);
    if (i < 0) return list[0].id;
    for (let k = i + 1; k < list.length; k++) {
      if (!stepAnswered(list[k], highest, list)) return list[k].id;
    }
    return list[list.length - 1].id;
  }

  // Visible quantity and preferment defaults can be accepted on Continue.
  // Flour requires an explicit selection through FlourPicker.
  function choosePreferment(pt: PrefermentType) {
    if(execution||mixExecution)return;
    if (pt !== prefermentType) {
      setSessionRestored(false);
      setPrefermentValidity({ type: pt, valid: false });
      // A share chosen for one preferment is not the other's: a biga starts from its own default.
      setPrefermentFlourPct(undefined);
      // An amount entered for one method's dough is not the other's (round 7: the final dough of a
      // poolish or biga takes an entered amount too); the preferment's own is kept per preferment.
      setYeastPctOverride(undefined);setYeastEntryIssue(null);setPrefYeastIssue(null);
      // Round 13 (item 5): a yeast dough's new method is re-planned on the way back (Update recipe lands on the
      // Recipe, as after a yeast-type change); a plan that no longer fits still opens where it can be settled.
      if (recipeGenerated && pt !== 'levain' && prefermentType !== 'levain' && yeastType !== 'sourdough') setPlanReplanPending(true);
    }
    setPrefermentChosen(true);
    // A biga starts in the fridge (or the cool spot the baker chose), never in a poolish's room storage.
    if (pt === 'biga' && pt !== prefermentType) setPrefGoesInFridgeState(bigaStorage !== 'cool');
    setPrefermentType(pt);
  }

  // Round 9 (bug B): a preferment amount is entered for one storage. Another storage ripens it at another time, so
  // keeping it would change what the baker meant without a word; it is cleared (the calculated amount applies) and
  // the line below says so, as an amount entered for one method's dough is not the other's (choosePreferment).
  function clearPrefYeastForStorage(type: FlourPreferment) {
    if (execution || mixExecution || prefYeastOverride?.type !== type) return;
    setPrefYeastCleared({type, idyPct: prefYeastOverride.pct});setPrefYeastOverride(undefined);setPrefYeastIssue(null);
  }
  // The line belongs to the change it reported: a recipe made since (a new accepted plan) ends it (round 11, item 8).
  useEffect(() => { setPrefYeastCleared(null); }, [acceptedPlan]);
  function prefYeastClearedLine(type: FlourPreferment) {
    if (!prefYeastCleared || prefYeastCleared.type !== type || prefYeastOverride || !yeastType || yeastType === 'sourdough') return null;
    const isFr = locale === 'fr', pct = bakerPct(roundShownPct(prefYeastCleared.idyPct * (YEAST_TYPES[yeastType]?.conversion ?? 1)), isFr);
    return <p data-pref-yeast-cleared style={{margin:'8px 0 0',fontSize:14,lineHeight:1.45,color:'var(--ash)'}}>{isFr
      ? `${type==='biga'?'La biga':'Le poolish'} reprend la quantité de levure calculée (vous aviez saisi ${pct}).`
      : `The ${type} is back to the calculated yeast (you had entered ${pct}).`}</p>;
  }

  // Whether the chosen poolish or biga can still be ready before the bake (see the Preferment step).
  // The storages a preferment may use here: a poolish either (as before); a biga its fridge, and its cool spot per D1.
  const prefStoragesFor=(type:'biga'|'poolish'):boolean[]=>type==='biga'
    ?(bigaStorage==='cool'?[false]:bigaStorage==='fridge'||!bigaCoolOffered(bigaStorage,kitchenTemp)?[true]:[true,false])
    :[true,false];
  // Round 11 (item 2): the hours alone said a biga fitted when only its storage's shortest window did (a cool spot's
  // 12 h with Thomas's baguette needing 8 h after it): whether the planner has a complete plan at this bake decides,
  // in setup and when the preferment is changed from My choices alike. Time only: night steps allowed and busy times
  // set aside (a busy-time clash is asked once, in the sheet, when the recipe is made).
  const prefAtBakeKey=eatTime&&!execution&&!mixExecution&&styleKey&&(prefermentType==='biga'||prefermentType==='poolish')
    ?JSON.stringify([prefermentType,+eatTime,kitchenTemp,fridgeTemp,styleKey,planPreheatMin,exitLeadMin,mixerType,numItems,selectedMixingBatches,bigaStorage,flourStrength,prefermentFlourPct,Math.floor(Date.now()/900000)]):null;
  const prefPlanAtBake=React.useMemo(()=>{
    if(!prefAtBakeKey||!eatTime||!styleKey||(prefermentType!=='biga'&&prefermentType!=='poolish'))return true;
    try{
      const found=earliestPrefermentBake({...poolishInputs,now:Date.now(),blocks:[],kitchenTemp,fridgeTemp,styleKey,flourStrength,preheatMin:planPreheatMin,exitLeadMin,
        mixerType:(mixerType??'hand') as MixerType,numItems,mixingBatches:selectedMixingBatches,allowNight:true,type:prefermentType,storages:prefStoragesFor(prefermentType),from:eatTime,maxDays:0});
      return !!found&&+found.bake===+eatTime;
    }catch{return true;}
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[prefAtBakeKey]);
  const prefermentTooCloseBase=(()=>{
    if(!eatTime||execution||mixExecution||(prefermentType!=='biga'&&prefermentType!=='poolish'))return null;
    const finalLeadH=(kitchenTemp>=28?0.5:1.5)+1+planPreheatMin/60;
    const needH=(type:'biga'|'poolish')=>Math.min(...prefStoragesFor(type).map(f=>commercialPrefermentWindow(type,f,kitchenTemp,styleKey??'',fridgeTemp)?.min??Infinity))+finalLeadH;
    const leftH=(+eatTime-Date.now())/3600000;
    if(leftH>=needH(prefermentType)&&prefPlanAtBake)return null;
    // A later bake is searched from the bake itself when the hours alone fitted.
    return {needH,leftH,naiveH:Math.max(needH(prefermentType),leftH+0.25)};
  })();
  // The later bake offered with "Keep the biga and bake …" is one the planner finds a complete plan for
  // (bug 4, round 8: now + window minimum + a nominal final rise was offered, and its plan did not exist).
  const tooCloseKey=prefermentTooCloseBase?JSON.stringify([prefermentType,Math.round(prefermentTooCloseBase.naiveH*4),kitchenTemp,fridgeTemp,styleKey,planPreheatMin,exitLeadMin,mixerType,numItems,selectedMixingBatches,bigaStorage,blocks.map(b=>[+b.from,+b.to]),flourStrength,prefermentFlourPct,Math.floor(Date.now()/900000)]):null;
  const tooCloseLater=React.useMemo(()=>{
    if(!prefermentTooCloseBase||!styleKey||(prefermentType!=='biga'&&prefermentType!=='poolish'))return null;
    const now=Date.now();
    // A later bake is planned with the baker's recurring nights and work carried to it, and adds no night step (bug G).
    const presets=loadProfile()?.blockers??DEFAULT_BLOCKERS;
    const common={...poolishInputs,now,blocks,blocksFor:(bake:Date)=>blocksForLaterBake(blocks,new Date(now),bake,presets),kitchenTemp,fridgeTemp,styleKey,flourStrength,
      preheatMin:planPreheatMin,exitLeadMin,mixerType:(mixerType??'hand') as MixerType,numItems,mixingBatches:selectedMixingBatches};
    // Round 9 (owner, 22 Nov 2026): the earliest bake with a plan, night steps allowed (the baker's own choice, named
    // on the sheet), and when it has some, the earliest without them.
    // Round 33 (owner): from the requested clock time on a later day, else (none in the days searched) any time.
    const searchLater=(o:Partial<Parameters<typeof earliestPrefermentBake>[0]>&{from:Date})=>{
      const args={...common,type:prefermentType,storages:prefStoragesFor(prefermentType),...o};
      return (eatTime?earliestPrefermentBake({...args,prefer:eatTime}):null)??earliestPrefermentBake(args);
    };
    const later=searchLater({allowNight:true,from:new Date(now+prefermentTooCloseBase.naiveH*3600000)});
    const laterDay=later&&later.nightSteps.length?searchLater({from:new Date(+later.bake+900000)}):null;
    // Owner decision 1 (22 Nov 2026): a biga that does not fit is offered its cool spot (16–18 °C, 12–20 h) only when a
    // complete plan exists with it at this bake; never chosen for the baker.
    const coolAtBake=prefermentType==='biga'&&!prefStoragesFor('biga').includes(false)&&!!eatTime
      &&+(earliestPrefermentBake({...common,type:'biga',storages:[false],from:eatTime,maxDays:0})?.bake??NaN)===+eatTime;
    return {later,laterDay,coolAtBake};
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[tooCloseKey]);
  // TRIAL (owner, 29 Dec 2026): a biga or poolish short of time at this bake, its dough under the style's least useful cold
  // (minColdH), says so and offers what does fit, best first: a poolish, then direct dough, a later bake last. Read from the
  // planner itself with the baker's busy times; the Neapolitan doughs only.
  const prefShortKey=tab==='custom'&&advancedStep===8&&(BLOCKER_SHAPED.has(styleKey??'')||(bakeType==='pizza'&&(STYLE_FERM_DEFAULTS[styleKey??'']?.minColdH??0)>0))&&eatTime&&!execution&&!mixExecution&&mixerType&&yeastType&&yeastType!=='sourdough'&&(prefermentType==='biga'||prefermentType==='poolish')
    ?JSON.stringify([prefermentType,+eatTime,kitchenTemp,fridgeTemp,styleKey,planPreheatMin,exitLeadOnly,mixerType,numItems,selectedMixingBatches,bigaStorage,poolishStorage,flourStrength,prefermentFlourPct,blocks.map(b=>[+b.from,+b.to,b.label]),Math.floor(Date.now()/900000)]):null;
  const prefShort=React.useMemo(()=>{
    if(!prefShortKey||!eatTime||!styleKey||!mixerType)return null;
    const now=Date.now(),busy=uncovered(blocks),least=STYLE_FERM_DEFAULTS[styleKey]?.minColdH??0;
    const at=(method:PrefermentType,bake:Date,around=busy)=>{try{
      const plan=automaticCommercialPlan({now,styleKey,kitchenTemp,fridgeTemp,flourStrength,tang,preheatMin:planPreheatMin,preheatExtraMin:shownPreheatExtraMin,exitLeadMin:exitLeadOnly,planLadder:'all',
        mixerType:mixerType as MixerType,numItems,mixingBatches:selectedMixingBatches,prefermentType:method,poolishStorage:method===prefermentType?poolishStorage:'auto',bigaStorage:method===prefermentType?bigaStorage:'auto',
        prefOffsetH:0,prefInFridge:method==='biga',...(method===prefermentType?poolishInputs:{})},around,bake,{});
      if(!plan.times)return null;
      const s=buildSchedule(plan.times.start,bake,around,kitchenTemp,planPreheatMin,mixerType as MixerType,styleKey,numItems,selectedMixingBatches,false,1,exitLeadOnly,'all');
      const first=+plan.times.start-(plan.times.prefHours??0)*3600000;
      return s.availabilityConflicts?.length||s.preparationInvalid||first<now?null:{mix:plan.times.start,first:new Date(first),coldH:s.totalColdHours};
    }catch{return null;}};
    const own=at(prefermentType,eatTime);
    // Round 159 (owner): the other pizza doughs say it too, when their own plan exists and is short of cold.
    if(!BLOCKER_SHAPED.has(styleKey)&&(!own||own.coldH<1))return {short:false as const};
    // A cool spot the baker chose is the short, classic biga: its plan stands.
    if(own&&(own.coldH>=least||(prefermentType==='biga'&&bigaStorage==='cool')))return {short:false as const};
    const enough=(p:ReturnType<typeof at>)=>p&&p.coldH>=least?p:null;
    const poolish=prefermentType==='biga'?enough(at('poolish',eatTime)):null,direct=enough(at('none',eatTime));
    const nextDay=new Date(+eatTime+86400000),carried=uncovered(blocksForLaterBake(blocks,new Date(now),nextDay,loadProfile()?.blockers??DEFAULT_BLOCKERS));
    return {short:true as const,ownColdH:own?.coldH??null,leastH:least,poolish,direct,later:enough(at(prefermentType,nextDay,carried))?nextDay:null};
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[prefShortKey]);
  function prefermentTooClose(){
    if(!prefermentTooCloseBase)return null;
    const {needH,leftH}=prefermentTooCloseBase;
    const later=tooCloseLater?.later?.bake??null;
    // The hours stated are the ones the plan needs when a later bake is found.
    const shownH=(type:'biga'|'poolish')=>type===prefermentType&&later?(+later-Date.now())/3600000:needH(type);
    // Where the hours go, from the plan found (round 23, item 9: "A biga needs about 20 h" beside the cool spot's
    // "12 to 20 h" read as a contradiction; the 20 h were the biga's 12 h and the dough's 8 h after it).
    const found=tooCloseLater?.later;
    const split=found&&!tooCloseLater?.coolAtBake?{where:(prefermentType==='biga'?(found.inFridge?'fridge':'cool'):(found.inFridge?'fridge':'room')) as 'fridge'|'cool'|'room',prefH:found.prefHours,doughH:(+found.bake-+found.start)/3600000}:null;
    return {needH:shownH,leftH,later,laterNight:found?.nightSteps??[],laterDay:tooCloseLater?.laterDay?.bake??null,coolFits:!!tooCloseLater?.coolAtBake,split};
  }

  function chooseYeast(yt: YeastType) {
    if(execution||mixExecution)return;
    if (yt !== yeastType) {
      setSessionRestored(false);
      setPrefermentValidity({ type: prefermentType, valid: false });
      // Round 11 (item 7): the plan is re-derived on the way back (Update recipe lands on the Recipe), as for an amount.
      if (recipeGenerated) setPlanReplanPending(true);
    }
    setYeastType(yt);
  }

  // Round 71 (owner): the yeast picked on the Recipe or the Shopping list (YeastTypeSheet). The engine doses instant-equivalent,
  // so the plan stays as it is: no replan, no "Update recipe"; the recipe, the list, Preparation and Maestro follow the type.
  function pickYeastType(yt: CommercialYeast) {
    setYeastSheetOpen(false);
    if (yt === yeastType || execution || mixExecution) return;
    confirmationAt.current = Date.now();
    acceptedAmountsRef.current = null;
    setConfirmedSettings(previous => [...previous.filter(item => !item.startsWith('yeast=')), `yeast=${yt}`]);
    setPresetSteps(previous => previous.filter(step => step !== 7)); setLastYeastShown(null);
    setYeastType(yt);
  }
  function lastPickedYeast(): CommercialYeast | null {
    const kept = loadLastEquipment().yeast;
    return kept === 'instant' || kept === 'active_dry' || kept === 'fresh' ? kept : null;
  }

  function markStepSettled(id: number) {
    if (id === 2) setQtyChosen(true);
    // Method is confirmed only by a selection in PrefermentPicker.
  }

  function advance(from: number) {
    if (from === 1 && !styleKey) return;
    // Same rule as the custom flow — see advanceAdv. Simple has no Flour or
    // Preferment page, so only Quantity can be settled here.
    markStepSettled(from);
    const next = nextUnanswered(SIMPLE_STEPS.filter(step=>step.id>=3), from, highestStep);
    setActiveStep(next);
    setHighestStep(p => Math.max(p, next));
    if (suppressNextScrollRef.current) { suppressNextScrollRef.current = false; return; }
    scrollToStepTop();
  }

  function nextCustomStep(from:number) {
    // From Equipment on, forward is the next page in order (owner, round 55: Kneading → Flour every time, never a jump
    // past a flour the baker has not confirmed because its page was once on screen).
    if(from>=3){const index=CUSTOM_STEPS.findIndex(step=>step.id===from);return CUSTOM_STEPS[index+1]?.id ?? 9;}
    return nextUnanswered(CUSTOM_STEPS.filter(step=>step.id>=3),from,advancedHighestStep);
  }
  // Round 34: a preselected step counts as checked once its page has been on screen (walking, or an Edit from My choices).
  useEffect(() => {
    if (tab !== 'custom' || activeTab !== 'setup' || setupOverview || !presetSteps.includes(advancedStep)) return;
    setPresetSteps(previous => previous.filter(step => step !== advancedStep));
  }, [tab, activeTab, setupOverview, advancedStep, presetSteps]);
  function advanceAdv(from: number, defaultFlourTaken = false) {
    if (from === 1 && !styleKey) return;
    if (from === 8 && !prefermentChosen) return;
    if (from === 3) setCustomKitchenConfirmed(true);
    if (from === 3 || from === 6 || from === 7 || from === 8) setPresetSteps(previous => previous.filter(step => step !== from));
    // Flour is settled only by choosing a product or entering a flour type.
    // Round 50 (10): the default flour taken by the forward button is the answer, confirmed in the same tap.
    if (from === 6 && ((!flourAnswered && !defaultFlourTaken) || archivedFlourNames.length)) return;
    markStepSettled(from);
    const next = nextCustomStep(from);
    setAdvancedStep(next);
    setAdvancedHighestStep(p => Math.max(p, next, from + 1));
    if (suppressNextScrollRef.current) { suppressNextScrollRef.current = false; return; }
    scrollToStepTop();
  }

  // Starting a new bake needs no confirmation and shows no undo (13 Nov 2026): a bake with a
  // recipe stays in Menu → My bakes, and an unfinished setup is quick to redo.
  const [restartFailed, setRestartFailed] = useState(false);
  function startRecoverableBake(): boolean {
    setPreviousNote('');setPreviousRating(null);setRebakeApplied(null);setPreheatExtraMin(0);setExitLead(undefined);setRemaining(null);
    // Flush live edits before snapshotting; never accept a conflicting tab's draft.
    try { if (bakeType) refreshAcceptedJournal(); } catch {}
    if ((bakeType && !saveSession(buildSessionPayload())) || !preservePreviousBake()) {
      setRestartFailed(true); return false;
    }
    if (!startOver()) { setRestartFailed(true); return false; }
    try { forgetCurrentJournalBake(); } catch {}
    setJournalId(null);
    // A late account lookup must not offer another bake after this decision.
    freshDeviceRef.current = false;
    try { sessionStorage.setItem('bh_wb_answered', '1'); } catch {}
    setRestartFailed(false);
    scrollToStepTop();
    return true;
  }

  async function confirmLocalReplacement(_rebake = false): Promise<boolean> {
    // The bake on screen keeps every confirmation and tick made in the last seconds: its journal entry is
    // written now, not after the 1.5 s debounce (17 Nov 2026 retention round 2: switching lost them).
    try { if (bakeType && recipeGenerated && journalId && journalId === currentJournalId()) refreshAcceptedJournal(); } catch {}
    // Preserve live edits before switching, including when another tab owns the draft.
    const current = bakeType ? {...buildSessionPayload(),version:1 as const,savedAt:Date.now()} : loadSession();
    // An unfinished plan stays on Home, behind "Continue planning", when another bake is opened (round 113, p8 F3).
    if (current && !archiveLocalBake(current, true)) { setRestartFailed(true); return false; }
    const stored = loadSession();
    if (stored && !archiveLocalBake(stored, true)) { setRestartFailed(true); return false; }
    acceptCurrentSessionStorage(); setLocalSaveConflict(false);
    setPendingSession(null); setShowWelcomeBack(false); setShowProductHome(false);
    return true;
  }

  async function openLocalBake(session: SessionData): Promise<boolean> {
    if (!await confirmLocalReplacement()) return false;
    try {
      localStorage.setItem('bh_shop_ticks_v1',JSON.stringify(session.pizzaParty?.shopTicks ?? {}));
      if (session.pizzaParty?.shopTickAmounts) localStorage.setItem('bh_shop_tick_amounts_v1',JSON.stringify(session.pizzaParty.shopTickAmounts)); else localStorage.removeItem('bh_shop_tick_amounts_v1');
      localStorage.setItem('bh_prep_ticks_v1',JSON.stringify(session.pizzaParty?.prepTicks ?? []));
    } catch { setRestartFailed(true); return false; }
    try { forgetCurrentJournalBake(); } catch {}
    // Continued: the kept copy is the draft again.
    dropKeptDraft(session);
    applySession(session);
    scrollToStepTop();
    return true;
  }

  function requestNewSession() {
    startRecoverableBake();
  }

  async function saveCurrentSession(): Promise<boolean> {
    if (cloudSaveInFlight.current) return false;
    const sessionPayload = buildSessionPayload();
    const savingPayload = JSON.stringify(sessionPayload);
    const currentQtys = pizzaPartyGetQtysRef.current?.() ?? pizzaPartyQtys;
    const localSaved = saveSession(sessionPayload);
    // Local persistence is not a confirmation of account persistence.
    setSessionSaved(user ? false : localSaved);
    if (user) setCloudSaveState('saving');
    if (user) {
      cloudSaveInFlight.current = true;
      try {
        const { saveNamedSession, savePizzaPartySelections, updateBakeEvent } = await import('../lib/supabase/saveBakeEvent');
        let id = bakeEventId;
        if (!id) {
          id = await saveNamedSession(sessionPayload as SessionData);
          if (id) setBakeEventId(id);
        } else {
          if (!await updateBakeEvent(id, sessionPayload as SessionData)) throw new Error('Session update failed');
        }
        if (id && Object.keys(currentQtys).length > 0 && styleKey) {
          if (!await savePizzaPartySelections(id, currentQtys, styleKey)) throw new Error('Pizza selections update failed');
        }
        if (!id) { setSessionSaved(false); setCloudSaveState('failed'); return false; }
        else {
          savedCloudIdRef.current = id;
          const unchanged = latestSessionPayloadRef.current === savingPayload;
          setSessionSaved(unchanged); setCloudSaveState('idle');
          if (!unchanged) return false; // Do not share/repeat an older snapshot over newer edits.
          const label = sessionLabel();
          setSavedToCloudName(label);
          setTimeout(() => setSavedToCloudName(c => (c === label ? null : c)), 5000);
          return true;
        }
      } catch (e) {
        console.error('Cloud save failed:', e);
        setSessionSaved(false); setCloudSaveState('failed'); return false;
      } finally { cloudSaveInFlight.current = false; }
    } else {
      // Le message disait « connectez-vous » sans dire où, et n'ouvrait rien :
      // une impasse. On ouvre le tiroir, et on retient l'intention dans
      // sessionStorage pour qu'elle survive à la redirection Google.
      stashAuthIntent('save');
      window.dispatchEvent(new Event('bh-open-auth'));
      return false;
    }
  }

  // Nomme la fournée. « Session enregistrée » ne disait pas de quoi il
  // s'agissait, d'où le doute : est-ce bien la pizza que je viens de faire ?
  // Même source que bakeEventTitle, pour que le message d'enregistrement et
  // la carte dans « Mes sessions » ne puissent pas se contredire.
  function sessionLabel(): string {
    const style = (ALL_STYLES as Record<string, { name: string }>)[styleKey ?? ''];
    const styleName = style?.name ?? styleKey ?? '';
    const n = numItems ?? 0;
    const parts = [styleName, n ? bakeQuantityLabel(n,bakeType,styleKey,locale === 'fr') : ''].filter(Boolean);
    return parts.join(' · ') || (locale === 'fr' ? 'Votre fournée' : 'Your bake');
  }

  function startOver() {
    // Refuse to clear a draft another tab has changed since our last write.
    if (!clearSession()) return false;
    rebakeDraft.current = false;
    // The oven, kneading and commercial yeast the baker chose carry to the next bake, like the
    // kitchen and fridge (17 Nov 2026 retention): applied by family when nothing in the profile says otherwise.
    rememberLastEquipment({bakeType,oven:confirmed('oven',ovenType)?ovenType:null,mixer:confirmed('mixer',mixerType)?mixerType:null,
      yeast:yeastType&&yeastType!=='sourdough'&&confirmed('yeast',yeastType)?yeastType:null});
    setAutoStarterPct(undefined);setLongBulk(false);setPrefTapped(null);
    setAdjustOpen(false); setAdjustUndo(null); setFineTunedSimple(false);
    setPendingSession(null);
    setScheduleCandidateValid(true);
    setBatchView('style');setProtocolView('dough');setServiceView('dough');setFillingsReturn(null);setPrepReturnToService(null);setShoppingReturnToFillings(false);
    setSandwichParty(createSandwichSnapshot());
    // Fresh session = fresh chance for profile blockers to apply — without
    // this reset, only the first session per page load ever received them.
    profileBlockersAppliedRef.current = false;
    setEquipmentPanel('oven'); setMixingBatches(undefined); setContainerCapacityLitres(3);
    setShowProductHome(false);setBakeType(null); setBakeName(''); setNameHour(undefined); setStyleKey(null); setProfileFields(new Set());setCarriedEquip({});setConfirmedSettings([]);
    setNumItems(2); setItemWeight(270); setTotalFlourTarget(undefined);
    setOvenType(null); setOvenConstruction('tabletop'); setMixerType(null);
    const now = new Date(); now.setMinutes(0, 0, 0);
    setStartTime(now);
    setTimingOverrides({});setStarterRecoveryPending(false);setStarterFeedRecords([]);setExecution(undefined);setMixExecution(undefined);setReplanRequested(false);
    setEatTime(null);
    setBlocks([]); setYeastType(null);
    setStarterTimingValid(true);
    setResultNotes('');setCustomMixerCapacityG(undefined);setMixingBatches(undefined);
    setCustomKitchenConfirmed(false);
    // Same kitchen, same fridge: the next bake starts from them, not from 22 °C (17 Nov retention review).
    setHumidity('normal'); setWaterSource('room'); setMeasuredWaterTemp(undefined); setWaterMethod('premelt'); setSpiralIceConfirmed(false);
    setShowResults(false); setActiveStep(1); setHighestStep(1);
    setAdvancedStep(1); setAdvancedHighestStep(1); setFlourBlend({ flour1: bakeType === 'bread' ? 'bread' : 'pizza00', flour2: null, ratio1: 100 }); setPriorityOverride(undefined); setPrefermentType('none');
    setManualHydration(undefined); setManualOil(undefined); setManualSugar(undefined);
    setManualSalt(undefined); setTargetDoughTemp(undefined); setWastePct(undefined); setFlourInFridge(false); setPoolishStorage('auto'); setBigaStorage('auto'); setYeastPctOverride(undefined); setFridgeTimeH(undefined); setFridgeTimeNote(null); setStarterPctOverride(undefined); setMeasuredFlourTemp(undefined); setMeasuredPrefermentTemp(undefined); setPrefermentFlourPct(undefined);
    setRecipeGenerated(false); setProtocolStale(false); setActiveTab('batch'); setAcceptedPlan(undefined); setCustomPlanSeen(false);
    // Every banner belongs to its own bake (round 28, B1: the focaccia showed the pizza's "Plan updated · Start Dough 11:00am").
    setPlanMoved(null); setChangeBase(null); acceptedSnapRef.current = null; acceptedAmountsRef.current = null;
    setReviewMode(false); setSetupOverview(false);
    setModeChosen(false);
    // Restart means restart. Without these the three settled-flags survived the
    // wipe, so Quantity, Flour and Preferment came back reading as the baker's
    // own choices on a flow they had just cleared.
    setQtyChosen(false); setFlourChosen(false); setFlourView(null); setFlourRestore(null); setPrefermentChosen(false);
    setTab('simple'); // full reset — keeping the previous mode made Custom look pre-selected to a fresh user
    setPizzaPartyTab('pick');
    setPizzasConfirmed(false);
    // Clear persisted Pizza Party ticks + guide progress — they belong to the old bake
    try {
      localStorage.removeItem('bh_shop_ticks_v1');
        localStorage.removeItem('bh_shop_tick_amounts_v1');
      localStorage.removeItem('bh_prep_ticks_v1');
      const legacyProgress = localStorage.getItem('bh_guide_done_v1');
      if (legacyProgress) localStorage.setItem('bh_guide_done_v1_backup', legacyProgress);
      localStorage.removeItem('bh_guide_done_v1');
    } catch {}
    // The welcome-back banner silences itself for the rest of the browser
    // session once answered. On iOS that sessionStorage key survives the app
    // being backgrounded, so a later restored session came back with no prompt
    // at all — a silent rehydration, which is indistinguishable from the app
    // having pre-set everything. Restart clears it too: restart means restart.
    try { sessionStorage.removeItem('bh_wb_answered'); } catch {}
    setSessionSaved(false);
    setSessionRestored(false);
    setReviewMode(false);
    setShowWelcomeBack(false);
    setCloudResume(null);
    setAddSeeds(false);
    setBakeEventId(null);
    setPizzaPartyQtys({}); setBakedPartyQtys({});
    setBakePhotoUrl(null);
    setBakedDone(false);
    setStarterEvents([]);
    // Sourdough starter state — full reset
    setLastFedTime(null);
    setKnownPeakTime(null);
    setHasNotFedYet(null);
    setLastFedAge(null);
    setSimpleStarterAnswer(null);
    setFeed2Time(null);
    setFridgeOutTime(null);
    setStarterFridgeInTime(null);
    setUsingPeak2(false);
    setStarterLocation('rt');
    setPlanningMode('last_fed');
    setStarterMature(true);
    setStarterHasRye(false);
    setTang('balanced');
    setLastFeedRatio(1);
    setNextFeedRatio(1);
    setNextFeedRatioOverride(null);
    setRatioMode('recommend');
    setStarterPeakTime(null);
    return true;
  }

  function handleGenerate(acceptedUpdate = false) {
    if (planSearchingRef.current) { generateQueued.current = acceptedUpdate; return; }
    if (!styleKey) {
      setActiveTab('batch');setBatchView('style'); setSetupOverview(false);
      if (tab === 'custom') setAdvancedStep(1); else setActiveStep(1);
      scrollToStepTop();
      return;
    }
    if (!canGenerate) {
      // An unanswered Starter question goes to that question, never to a plan computed without it.
      openSetupStep(tab === 'custom' && customStarterStepId !== null && !starterStateDescribed
        ? customStarterStepId : generationBlocker?.stepId ?? (tab === 'custom' ? 9 : 7));
      return;
    }
    if (!scheduleCandidateValid || scheduleEditing || schedule?.preparationInvalid) {
      setActiveTab('setup'); setSetupOverview(false);
      if (tab === 'custom') setAdvancedStep(9); else setActiveStep(7);
      scrollToStepTop(); return;
    }
    if (!commercialPrefermentPlanReady) {
      setActiveTab('setup'); setSetupOverview(false); setAdvancedStep(9); scrollToStepTop();
      return;
    }
    const protocolIssue = (tab === 'custom' ? advancedRecipe : recipe)?.protocolIssue;
    if (protocolIssue) {
      setActiveTab('setup'); setSetupOverview(false);
      const next = protocolIssue === 'equipment' ? 3 : protocolIssue === 'timing' ? (tab === 'custom' ? 9 : 7) : (tab === 'custom' ? 7 : 6);
      if (tab === 'custom') setAdvancedStep(next); else setActiveStep(next);
      scrollToStepTop(); return;
    }
    if ((tab === 'custom' && !flourAnswered) || (flourChosen && archivedFlourNames.length)) {
      setActiveTab('setup'); setSetupOverview(false); setTab('custom'); setAdvancedStep(6); scrollToStepTop();
      return;
    }
    if (yeastType === 'sourdough' && (!starterTimingValid || (!recipeGenerated && !starterEvents.length))) {
      setActiveTab('setup'); setSetupOverview(false);
      if (tab === 'custom') setAdvancedStep(9); else setActiveStep(7);
      return;
    }
    if (unsupportedEnrichedMethod || (flourChosen && archivedFlourNames.length)) { setActiveTab('setup'); setSetupOverview(true); return; }
    // Another bake under way needs the oven at the same time: offer the next free slot, once (Keep is remembered).
    if (!acceptedUpdate && eatTime && ovenKept.current !== +eatTime) {
      const use = currentOvenUse(), others = use ? otherOvenUses() : [];
      const other = use && others.length ? ovenClash(use, others) : null;
      if (use && other) { setOvenOffer({other, shift: nextFreeOvenShift(use, others)}); return; }
    }
    if (recipeGenerated && user && !acceptedUpdate) {
      const msg = t('generate.confirmOverwrite');
      if (!window.confirm(msg)) return;
    }
    setSessionSaved(false);
    setSetupOverview(false);
    if (prefermentType !== 'none' && prefermentFlourPct === undefined) {
      const timeDefault = prefPctDefault;
      setPrefermentFlourPct(timeDefault);
    }
    previousRecipeInputKey.current = recipeInputKey;
    generatedRecipeInputKey.current = recipeInputKey;
    justMade.current = true;
    setReviewMode(false);
    // Creating a recipe always opens the Recipe; a pending resume-to-Now is for a bake already generated.
    resumeToNow.current = false;
    // Round 55 (Montréal: "Soirée pizza" stayed after the bake moved to 12:30): the automatic title follows the bake's
    // hour each time the recipe is made, unless the baker named the bake.
    if (eatTime && !bakeName.trim() && (nameHour === undefined || recipeGenerated)) setNameHour(eatTime.getHours());
    setRecipeGenerated(true);
    styleSwitchAnswered.current = false; switchFromRef.current = null;
    setProtocolStale(false);setExecutionClash(false);setRemaining(null);
    // A recipe generated from a valid plan settles any pending starter recovery: one message, not two.
    setStarterRecoveryPending(false);
    const accepted:AcceptedPlan = {startTime:+startTime, preparationAt:plannedPreparationAt, ...(eatTime?{bakeAt:+eatTime}:{})};
    // Regenerating after an edit says what moved since the plan the baker had.
    // Regenerating after an edit lists every key time that moved and the amounts that changed.
    {
      const amounts = {yeast: recipeYeastTotal(recipe), flour: recipe?.flour, yeastType, numItems};
      const before = acceptedAmountsRef.current;
      acceptedAmountsRef.current = amounts;
      if (recipeGenerated) {
        setChangeBase(acceptedSnapRef.current);
        const moved = acceptedPlanMove(acceptedPlan, +startTime, eatTime ? +eatTime : undefined);
        const prepMoved = acceptedPlan && acceptedPlan.preparationAt !== acceptedPlan.startTime && plannedPreparationAt !== +startTime && acceptedPlan.preparationAt !== plannedPreparationAt ? {prepFrom: acceptedPlan.preparationAt, prepTo: plannedPreparationAt} : {};
        const yeastMoved = before?.yeast !== undefined && amounts.yeast !== undefined && Math.abs(before.yeast - amounts.yeast) >= 0.01 ? {yeastFrom: before.yeast, yeastTo: amounts.yeast, ...(before.yeastType && before.yeastType !== yeastType ? {yeastTypeChanged: true} : {})} : {};
        const flourMoved = before?.flour !== undefined && amounts.flour !== undefined && Math.round(before.flour) !== Math.round(amounts.flour) ? {flourFrom: before.flour, flourTo: amounts.flour} : {};
        const bakeFrom = acceptedPlan?.bakeAt !== undefined && eatTime && acceptedPlan.bakeAt !== +eatTime ? {bakeFrom: acceptedPlan.bakeAt} : {};
        // Round 37 (9): a quantity change is said in the one quiet line ("Recipe updated · 3 brioches").
        const qtyMoved = before?.numItems !== undefined && before.numItems !== numItems ? {qtyTo: numItems} : {};
        if (moved || Object.keys(prepMoved).length || Object.keys(yeastMoved).length || Object.keys(flourMoved).length || Object.keys(bakeFrom).length || Object.keys(qtyMoved).length)
          setPlanMoved({...(moved ?? {from: +startTime, to: +startTime}), ...bakeFrom, ...prepMoved, ...yeastMoved, ...flourMoved, ...qtyMoved});
      }
    }
    setAcceptedPlan(accepted);
    // Bake journal on this device: same entry across regenerations. Never blocks generation.
    try { const {dropped,entry}=recordGeneratedBake(buildSessionPayload({bakeType:bakeType ?? '',recipeGenerated:true,protocolStale:false,executionClash:false,starterRecoveryPending:false,activeTab:'plan',acceptedStartTime:accepted.startTime,acceptedPreparationAt:accepted.preparationAt,acceptedEatTime:accepted.bakeAt})); setJournalId(entry?.id ?? currentJournalId()); if(dropped.length) void deleteJournalPhotos(dropped.flatMap(row=>row.photoIds)); } catch {}
    setShowResults(true);
    const stay = stayAfterUpdateRef.current; stayAfterUpdateRef.current = null;
    if(fillingsReturn)finishFillings();else if(stay)openDestination(stay);else setActiveTab('plan');
    scrollToStepTop();
    if (user) {
      const sessionPayload = buildSessionPayload({
        bakeType: bakeType ?? '',
        recipeGenerated: true,
        protocolStale: false,
        activeTab: 'plan',
        starterRecoveryPending: false,
        acceptedStartTime: accepted.startTime,
        acceptedPreparationAt: accepted.preparationAt,
        acceptedEatTime: accepted.bakeAt,
      });
      upsertBakeEvent({ session: sessionPayload as SessionData })
        .then(id => { if (id) setBakeEventId(id); });
    }
  }

  // Round 56: a recipe asked for while the plan search ran is made once its plan has reached the page (the picker's
  // validity effects run in the renders after it, hence the short wait).
  const handleGenerateRef = useRef(handleGenerate);
  handleGenerateRef.current = handleGenerate;
  useEffect(()=>{
    if(planSearching||generateQueued.current===null)return;
    const timer=setTimeout(()=>{
      if(planSearchingRef.current||generateQueued.current===null)return;
      const accepted=generateQueued.current;generateQueued.current=null;
      handleGenerateRef.current(accepted);
    },120);
    return()=>clearTimeout(timer);
  },[planSearching]);
  // Wait for the scheduler's replan to land in page state before regenerating.
  useEffect(()=>{
    if(!replanReturn||replanReturn.settled||planReplanPending)return;
    const timer=setTimeout(()=>setReplanReturn(current=>current&&{...current,settled:true}),350);
    return()=>clearTimeout(timer);
  },[replanReturn,planReplanPending]);
  useEffect(()=>{
    if(!replanReturn?.settled)return;
    const from=replanReturn.from;
    setReplanReturn(null);
    // An invalid plan opens where the baker can see and resolve it (handleGenerate routes it: the plan step,
    // or the question still unanswered).
    if(canGenerate&&+startTime!==from)setPlanMoved({from,to:+startTime});
    handleGenerate(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[replanReturn?.settled]);

  async function loadRecipe(r: SavedRecipe) {
    if (!await confirmLocalReplacement()) return;
    setMixingBatches(undefined); setContainerCapacityLitres(3); // Legacy recipes have no saved equipment capacity.
    const isCustom = r.mode === 'custom';

    // Core setup
    setBakeType(r.bake_type as BakeType);
    setStyleKey(r.style_key as StyleKey);
    setSandwichParty(createSandwichSnapshot(bakeSandwichFamily(r.style_key)));
    setNumItems(r.num_items);
    setItemWeight(r.item_weight);
    setTotalFlourTarget(undefined);
    setConfirmedSettings([]);
    setOvenType(r.oven_type as AnyOvenType);
    setMixerType((r.mixer_type ?? 'hand') as MixerType);
    setWaterMethod(r.mixer_type==='spiral'?'direct':'premelt'); setSpiralIceConfirmed(false);
    setYeastType((r.yeast_type ?? 'instant') as YeastType);
    setKitchenTemp(r.kitchen_temp);
    setHumidity(r.humidity ?? 'normal');
    setFridgeTemp(r.fridge_temp ?? 6);
    // A saved recipe is a finished decision on every field it carries.
    setQtyChosen(true);
    setFlourChosen(!!r.flour_blend);
    setPrefermentChosen(true);

    // Older records store only a computed hydration for Simple; do not turn
    // that estimate into a manual override. Explicit technical fields remain
    // effective regardless of the saved presentation mode.
      setManualHydration(isCustom ? r.hydration : undefined);
      setManualOil(r.manual_oil ?? undefined);
      setManualSugar(r.manual_sugar ?? undefined);
      setManualSalt(r.manual_salt ?? undefined);
      setPrefermentType((r.preferment_type ?? 'none') as PrefermentType);
      setPrefermentFlourPct(r.preferment_flour_pct ?? undefined);
      setTargetDoughTemp(r.target_dough_temp ?? undefined);
      setWastePct(r.waste_pct ?? undefined);
      if (r.flour_blend) {
        try { setFlourBlend(withCatalogueRules(JSON.parse(r.flour_blend))); } catch { /* keep default */ }
      }

    // Set mode and advance to scheduler step
    setTab(isCustom ? 'custom' : 'simple');
    setModeChosen(true);
    setRecipeGenerated(false);
    setShowResults(false);
    setProtocolStale(false);
    setActiveTab('setup');

    // Advance to scheduler step and mark all prior steps as completed.
    // Without highestStep updates, the scheduler page renders as locked
    // → graph doesn't show → user stuck.
    if (isCustom) {
      setAdvancedStep(9);
      setAdvancedHighestStep(prev => Math.max(prev, 9));
    } else {
      setActiveStep(7);
      setHighestStep(prev => Math.max(prev, 7));
    }
    // Enable reviewMode so the baker can freely edit any prior step
    setReviewMode(true);

    // Scroll to scheduler step after state settles
    scrollToStepTop();
  }

  // ── Resume / rebake a saved bake event ──
  // Nav #5 — rebake clones a saved session with every scheduled time shifted
  // to the next matching weekday/time. Sourdough needs a fresh starter plan.
  async function restoreFromBakeEvent(event: Pick<BakeEvent, 'id' | 'dough_snapshot' | 'pizza_party_id'>, opts?: { rebake?: boolean; journalId?: string | null }) {

    if (!event.dough_snapshot) return false;
    if (!await confirmLocalReplacement(!!opts?.rebake)) return false;
    isRestoringRef.current = true;
    lastCustomCarryRef.current = null; setPresetSteps([]); setLastKitchenTemp(null); setLastYeastShown(null);setPrefPresetWhy(null);setLastStarterAnswer(null);
    setPlanMoved(null); setChangeBase(null); acceptedSnapRef.current = null; acceptedAmountsRef.current = null; switchFromRef.current = null;
    // The bake being opened owns the journal entry from this very update (see journalId).
    { const id = opts?.rebake ? null : opts?.journalId ?? null; try { setCurrentJournalId(id); } catch {} setJournalId(id); }
    generatedRecipeInputKey.current = null; restoredInputsPending.current = true; setRestoreSeq(++restoreAsked.current);
    setScheduleCandidateValid(true);
    setShowWelcomeBack(false);
    const snap = event.dough_snapshot;
    if (!opts?.rebake && snap?.recipeGenerated && !snap.protocolStale && (snap.prefermentType === 'poolish' || snap.prefermentType === 'biga'))
      setPrefermentValidity({ type: snap.prefermentType, valid: true });
    const rb = !!opts?.rebake;
    // Unit tests run this function alone; the note is a nicety, never a reason to fail a restore.
    // The note travels in the session (previousNote): Bake again, close the app, Resume, Generate
    // still shows "Last time: …" (16 Nov 2026 design review: it was React state only and was lost).
    try{const snapNote=(event.dough_snapshot as {resultNotes?:string}|null)?.resultNotes?.trim()??'';setPreviousNote(rb?mergeNotes(snapNote,pendingPreviousNote.current):(snap.previousNote??''));pendingPreviousNote.current='';
      setPreviousRating(rb?pendingPreviousRating.current:(typeof snap.previousRating==='number'?snap.previousRating:null));pendingPreviousRating.current=null;setRebakeApplied(rb?null:(snap.rebakeApplied??null));}catch{}
    const freshStarterPlan = rb && snap.yeastType === 'sourdough';
    let deltaMs = 0;
    if (rb && snap.eatTime) {
      const oldEat = new Date(snap.eatTime);
      // Round 110 (3.2): the date the journal's button names (`nextRebakeAt`): never today with the plan's start behind.
      const next = nextRebakeAt(+oldEat, Date.now(), rebakeLeadMs(snap));
      deltaMs = next.getTime() - oldEat.getTime();
    }
    const shiftD = (d: Date) => rb ? new Date(d.getTime() + deltaMs) : d;
    // The scheduler keeps its own draft of the times; remount it so it starts from
    // the restored (for a rebake, shifted) bake rather than the previous one.
    setStarterPlanResetKey(value => value + 1);
    setConfirmedSettings((snap.confirmedSettings ?? []).filter(item=>typeof item==='string'));
    setTab(snap.tab as 'simple' | 'custom');
    setAdjustOpen(false); setAdjustUndo(null); setFineTunedSimple(snap.tab === 'simple' && snap.fineTunedSimple === true);
    setBakeType(snap.bakeType as BakeType | null);
    setBakeName(snap.bakeName ?? ''); setNameHour(!rb && typeof snap.nameHour === 'number' ? snap.nameHour : undefined);
    setStyleKey(snap.styleKey as StyleKey | null);
    setSandwichParty(normalizeSandwichSnapshot(snap.sandwichParty, rb));
    setNumItems(snap.numItems);
    setItemWeight(snap.itemWeight);
    setTotalFlourTarget(snap.bakeType==='bread' ? normalizeFlourTarget(snap.totalFlourTarget) : undefined);
    setPizzaDiameter(snap.pizzaDiameter); setTrayCm(Array.isArray(snap.trayCm) && snap.trayCm.length === 2 ? [Number(snap.trayCm[0]), Number(snap.trayCm[1])] : null);
    setOvenType(snap.ovenType as AnyOvenType | null); setSimpleOvenChanged(snap.simpleOvenChanged === true);
    setOvenConstruction(snap.ovenConstruction ?? 'tabletop');
    setMixerType(snap.mixerType as MixerType | null);
    setYeastType(snap.yeastType as YeastType | null);
    setKitchenTemp(snap.kitchenTemp);
    setCustomKitchenConfirmed(snap.customKitchenConfirmed ?? true);
    setHumidity(snap.humidity);
    setFridgeTemp(snap.fridgeTemp); setWaterSource(['room','fridge','tap','measured'].includes(snap.waterSource ?? '') ? snap.waterSource! : 'room'); setMeasuredWaterTemp(snap.measuredWaterTemp); setWaterMethod(snap.waterMethod ?? (snap.mixerType==='spiral'?'direct':'premelt')); setSpiralIceConfirmed(snap.spiralIceConfirmed ?? false); setMixingBatches(normalizeMixingBatches(snap.mixingBatches)); setCustomMixerCapacityG(snap.mixerCapacityG); setResultNotes(rb ? '' : (opts?.journalId ? getJournalEntry(opts.journalId)?.note : undefined) ?? snap.resultNotes ?? ''); setContainerCapacityLitres(snap.containerCapacityLitres);
    if (snap.flourBlend) setFlourBlend(withCatalogueRules(snap.flourBlend as FlourBlend));
    setPrefermentType(snap.prefermentType as PrefermentType);
    setQtyChosen(snap.qtyChosen ?? false);
    setFlourChosen(snap.flourChosen ?? false);
    setPrefermentChosen(snap.prefermentChosen ?? false);
    setPrefTapped(snap.prefermentTapped === 'none' || snap.prefermentTapped === 'poolish' || snap.prefermentTapped === 'biga' ? snap.prefermentTapped : null);
    setPrefermentFlourPct(snap.prefermentFlourPct);
    setPrefOffsetH(snap.prefOffsetH);
    setTimingOverrides(rb ? {} : normalizeTimingOverrides(snap.timingOverrides));
    // Bake again keeps the time the dough spent out of the fridge last time (when that exit is free).
    setExitLead(rb ? normalizeExitLead(snap.planExitLead) ?? normalizeExitLead(snap.exitLead) : normalizeExitLead(snap.exitLead));
    setStarterRecoveryPending(!rb&&snap.starterRecoveryPending===true);setStarterFeedRecords(rb?[]:normalizeStarterFeedRecords(snap.starterFeedRecords));setExecution(rb?undefined:normalizeBakeExecution(snap.execution));setMixExecution(rb?undefined:normalizeMixExecution(snap.mixExecution));setReplanRequested(false);
    setManualHydration(snap.manualHydration);
    setManualOil(snap.manualOil);
    setManualSugar(snap.manualSugar);
    setManualSalt(snap.manualSalt);
    setYeastPctOverride(snap.yeastPctOverride);
    setPrefYeastOverride(normalizePrefYeastOverride(snap.prefYeastOverride));setPrefYeastIssue(null);
    setEntryNightKept(normalizeEntryNightKept(snap.entryNightKept));
    setAcceptedEntry(rb ? null : normalizeAcceptedEntry(snap.acceptedEntry));setRemaining(rb ? null : normalizeRemainingPlan(snap.remaining));
    setAcceptedPlan(rb ? undefined : normalizeAcceptedPlan(snap.acceptedStartTime, snap.acceptedPreparationAt, snap.acceptedEatTime));
    setStarterPctOverride(snap.starterPctOverride);
    setAutoStarterPct(snap.autoStarterPct);setLongBulk(snap.longBulk===true);
    setTargetDoughTemp(snap.targetDoughTemp);
    setFlourInFridge(snap.flourInFridge ?? false);
    setAddSeeds(snap.addSeeds ?? false);
    setPrefGoesInFridgeState(snap.prefGoesInFridge ?? true);
    setPoolishStorage(snap.poolishStorage ?? 'auto');
    setBigaStorage(snap.bigaStorage ?? 'auto');
    setMeasuredFlourTemp(snap.measuredFlourTemp); setMeasuredPrefermentTemp(snap.measuredPrefermentTemp);
    // Bake again: the saved allowance, else 1.5 %; resuming a bake whose dough is recorded keeps what was weighed.
    setWastePct(restoredWastePct(snap.wastePct));
    setPriorityOverride(snap.priorityOverride);
    if (snap.eatTime) setEatTime(shiftD(new Date(snap.eatTime)));
    if (snap.startTime) setStartTime(shiftD(new Date(snap.startTime)));
    {
      // Round 118: a busy time added for "Just this bake" stays with that bake (Bake again moved it a week on, every week).
      const onceOnly = rb ? loadCustomBusy().filter(c => c.repeat === 'once') : [];
      const carriedBlocks = ((snap.blocks ?? []) as { label: string; from: number }[]).filter(b => !onceOnly.some(c => c.label === b.label && +new Date(c.from) === b.from));
      const restored: AvailabilityBlock[] = (carriedBlocks as unknown[]).map((b) => {
        const bl = b as { label: string; from: number; to: number; fridgeRemoval?: unknown; coveredActions?: unknown; bakeFromFridge?: unknown; shortWarmup?: unknown };
        return { label: bl.label, from: shiftD(new Date(bl.from)), to: shiftD(new Date(bl.to)), coveredActions:rb?undefined:normalizeCoveredActions(bl.coveredActions), fridgeRemoval: rb ? undefined : normalizeFridgeRemoval(bl.fridgeRemoval), ...(!rb&&typeof bl.bakeFromFridge==='number'&&Number.isFinite(bl.bakeFromFridge)?{bakeFromFridge:bl.bakeFromFridge}:{}), ...(!rb&&typeof bl.shortWarmup==='number'&&Number.isFinite(bl.shortWarmup)?{shortWarmup:bl.shortWarmup}:{}) };
      });
      // Round 37 (7): another bake's hands-on time belongs to that bake, not to this one. Bake again carried last
      // week's "Pizza night (other bake)" a week on, for a bake that was over. Its blocks are dropped and the bakes
      // under way now (never one that is over or more than 2 h past its bake: liveJournalBakes) take their place.
      // Round 118 (Priya): every live bake counts, whether or not last week had one beside it (Bake again put the loaf's shaping
      // at the minute the pizzas go in, while the same loaf planned as new moved it).
      if (rb) {
        const kept = restored.filter(block => !isOtherBakeBlock(block));
        const bake = snap.eatTime ? shiftD(new Date(snap.eatTime)) : null;
        const start = busyWindowStart(Date.now(), bake ?? Date.now());
        const live = bake ? otherBakeBlocks().filter(block => +block.from <= +bake && +block.to > start) : [];
        setBlocks([...kept, ...live].sort((a, b) => +a.from - +b.from));
      } else setBlocks(restored);
    }
    setStarterEvents(restoreStarterEvents(snap.starterEvents).map(event => ({...event, time:shiftD(event.time), bellPeakTime:event.bellPeakTime ? shiftD(event.bellPeakTime) : undefined, bellStartTime:event.bellStartTime ? shiftD(event.bellStartTime) : undefined})));
    setRecipeGenerated(snap.recipeGenerated);
    setProtocolStale(!rb && snap.protocolStale === true);
    setExecutionClash(!rb && snap.executionClash === true);
    setModeChosen(snap.modeChosen);
    setAwaitingRecipeChoice(snap.awaitingRecipeChoice ?? !snap.modeChosen);
    setCustomBakeQuestion(snap.customBakeQuestion === true);
    setQuickRebake(snap.quickRebake === true && !snap.recipeGenerated); rebakeDraft.current = rb;
    // Sourdough starter state — snapshots saved after Jul 2026 include these
    setStarterState((snap.starterState ?? 'rt_fed') as 'rt_fed' | 'fridge_unfed' | 'fridge_fed');
    setStarterLocation((snap.starterLocation ?? 'rt') as 'rt' | 'fridge');
    setStarterTimingValid(snap.starterTimingValid !== false);
    setPlanningMode((snap.planningMode ?? 'last_fed') as 'last_fed' | 'know_peak');
    setLastFedTime(snap.lastFedTime ? new Date(snap.lastFedTime) : null);
    setKnownPeakTime(snap.knownPeakTime ? new Date(snap.knownPeakTime) : null);
    setLastFedAge((snap.lastFedAge as 'today'|'yesterday'|'days23'|'days45'|'week'|null) ?? null);
    setSimpleStarterAnswer(snap.simpleStarterAnswer ?? null);
    setHasNotFedYet(snap.hasNotFedYet ?? null);
    setFeedTime(null);setStarterPeakTime(null);
    const _snapLfr = snap.lastFeedRatio ?? snap.feedRatio ?? 1;
    setLastFeedRatio(_snapLfr as 1 | 2 | 4 | 5 | 10);
    const _snapNfr = snap.nextFeedRatio ?? snap.lastFeedRatio ?? snap.feedRatio ?? 1;
    setNextFeedRatio(_snapNfr as 1 | 2 | 4 | 5 | 10);
    setNextFeedRatioOverride((snap.nextFeedRatioOverride ?? null) as 1 | 2 | 4 | 5 | 10 | null);
    setRatioMode(snap.ratioMode === 'keep' ? 'keep' : 'recommend');
    setStarterMature(snap.starterMature !== false);
    setStarterHasRye(!!snap.starterHasRye);
    setTang((snap.tang ?? 'balanced') as 'mild' | 'balanced' | 'tangy');
    setFridgeOutTime(snap.fridgeOutTime ? new Date(snap.fridgeOutTime) : null);
    setUsingPeak2(!!snap.usingPeak2);
    setFeed2Time(snap.feed2Time ? new Date(snap.feed2Time) : null);
    setStarterFridgeInTime(snap.starterFridgeInTime ? new Date(snap.starterFridgeInTime) : null);
    setBakedDone(!rb && !!snap.bakedDone);
    setBakeEventId(rb ? null : event.id);
    if (freshStarterPlan) {
      // Feeding history describes the original bake, not the starter today.
      // Discard both observations and derived actions before solving again.
      setStarterEvents([]);
      setLastFedTime(null);
      setKnownPeakTime(null);
      setHasNotFedYet(null);
      setLastFedAge(null);
      setSimpleStarterAnswer(null);
      setLastStarterAnswer(rb && (snap.simpleStarterAnswer === 'counter' || snap.simpleStarterAnswer === 'fridge' || snap.simpleStarterAnswer === 'unknown') ? snap.simpleStarterAnswer : null);
      setFeedTime(null);
      setFeed2Time(null);
      setFridgeOutTime(null);
      setStarterFridgeInTime(null);
      setStarterPeakTime(null);
      setUsingPeak2(false);
      setPlanningMode('last_fed');
      setRecipeGenerated(false);
      setShowResults(false);
      setSessionSaved(false);
      setSessionRestored(false);
      setProtocolStale(false);
      setScheduleReady(false);
      setReviewMode(false);
      setSetupOverview(false);
      setActiveTab('setup');
      setActiveStep(snap.tab === 'simple' ? 7 : 1);
      setHighestStep(Math.max(snap.highestStep ?? 1, 7));
      setAdvancedStep(snap.tab === 'custom' ? 9 : 1);
      setAdvancedHighestStep(Math.max(snap.advancedHighestStep ?? 1, 9));
      setTimeout(endRestore, 200);
    } else if (snap.recipeGenerated) {
      setAdvancedStep(snap.tab === 'custom' ? 99 : 1);
      setActiveStep(snap.tab === 'custom' ? 1 : 99);
      setShowResults(true);
      setProtocolStale(false);
      setSessionSaved(!rb);
      // Bake again plans from today's inputs (round 21, round-19 finding 5): last week's start, shifted a week, was the
      // plan of last week's clock (a same-evening start), and the picker trusted it as a restored session; the bake
      // time's own plan (kept lead and all) is the automatic plan, as for a new bake.
      setSessionRestored(!rb);
      setReviewMode(true);
      // Nav #2 — land the baker back on the tab they left (Recipe/Guide),
      // not a review-mode Setup they must decode. Rebakes start on Setup.
      const savedTab = snap.activeTab as 'setup' | 'plan' | 'guide' | 'pizzaparty' | 'sandwiches';
      if (rb || !savedTab) setActiveTab('setup');
      else if ((savedTab === 'pizzaparty' && snap.bakeType !== 'pizza') || (savedTab === 'sandwiches' && snap.bakeType !== 'bread')) setActiveTab('plan');
      else setActiveTab(savedTab);
      setTimeout(endRestore, 200);
    } else {
      const earlyCompanion = !rb && ((snap.activeTab === 'pizzaparty' && snap.bakeType === 'pizza') || (snap.activeTab === 'sandwiches' && snap.bakeType === 'bread' && !!snap.styleKey && !!bakeSandwichFamily(snap.styleKey)));
      setActiveTab(earlyCompanion ? snap.activeTab as 'pizzaparty'|'sandwiches' : 'setup');
      setActiveStep(snap.styleKey ? snap.activeStep ?? snap.highestStep ?? 1 : 1); setHighestStep(snap.highestStep ?? 1);
      setAdvancedStep(snap.styleKey ? snap.advancedStep ?? snap.advancedHighestStep ?? 1 : 1); setAdvancedHighestStep(snap.advancedHighestStep ?? 1);
      setReviewMode(false); setSetupOverview(false); setShowResults(false);
      setSessionSaved(!rb); setSessionRestored(!rb);
      if(!rb&&snap.customBakeQuestion&&snap.tab==='custom'&&snap.eatTime&&snap.yeastType!=='sourdough'&&!snap.execution&&!snap.mixExecution)setPlanReplanPending(true);// round 133, as applySession
      setTimeout(endRestore, 200);
    }
    if(!rb)restoreNavigation(snap);
    else {
      setFillingsReturn(null);setPrepReturnToService(null);setShoppingReturnToFillings(false);setProtocolView('dough');setServiceView('dough');setActiveTab(snap.styleKey?'setup':'batch');
    }
    // Modern snapshots are authoritative, including an intentionally empty pizza list.
    // Legacy relational slots must not resurrect removed toppings after a partial save.
    if (Object.prototype.hasOwnProperty.call(snap, 'pizzaParty')) {
      const restoredQtys = snap.pizzaParty?.qtys ?? {};
      setCarriedPicks(rb && Object.values(restoredQtys).some(q => q > 0));
      setPizzaPartyQtys(restoredQtys);
      setBakedPartyQtys(rb ? {} : (snap.pizzaParty?.bakedQtys ?? {}));
      setPizzasConfirmed(Object.values(restoredQtys).some(q => q > 0));
      setPizzaPartyTab(rb ? 'pick' : (['pick','shop','prep','bake'].includes(snap.pizzaPartyTab ?? '') ? snap.pizzaPartyTab as 'pick'|'shop'|'prep'|'bake' : 'pick'));
      setPartyRestoreToken(v => v + 1);
    } else if (event.pizza_party_id) {
      partyHydratingRef.current = true;
      const { fetchPizzaPartySlots } = await import('../lib/supabase/fetchBakeEvents');
      const slotsMap = await fetchPizzaPartySlots([event.id]);
      const slots = slotsMap[event.id] ?? [];
      if (slots.length > 0) {
        const qtys: Record<string, number> = {};
        for (const slot of slots) {
          qtys[slot.preset_id] = (qtys[slot.preset_id] ?? 0) + (slot.qty ?? 1);
        }
        setPizzaPartyQtys(qtys);
        setPartyRestoreToken(v => v + 1);
      }
      partyHydratingRef.current = false;
      endRestore();
    }
    // Ticks travel in the snapshot (manual saves) — hydrate before tabs read
    if (rb || Object.prototype.hasOwnProperty.call(snap, 'pizzaParty')) {
      try { localStorage.setItem('bh_shop_ticks_v1', JSON.stringify(rb ? {} : snap.pizzaParty?.shopTicks ?? {})); } catch {}
      try { const amounts = rb ? undefined : snap.pizzaParty?.shopTickAmounts; if (amounts) localStorage.setItem('bh_shop_tick_amounts_v1', JSON.stringify(amounts)); else localStorage.removeItem('bh_shop_tick_amounts_v1'); } catch {}
    }
    if (rb || Object.prototype.hasOwnProperty.call(snap, 'pizzaParty')) {
      try { localStorage.setItem('bh_prep_ticks_v1', JSON.stringify(rb ? [] : snap.pizzaParty?.prepTicks ?? [])); } catch {}
    }
    if (rb) {
      setRecipeGenerated(false);setShowResults(false);setScheduleCandidateValid(false);setScheduleReady(false);setSetupOverview(false);
      setReviewMode(false);setProtocolStale(false);
      // Bake again opens on how much (18 Nov 2026 retention round 3: it opened on the kitchen); the kitchen and
      // the bake time, already a week later, follow.
      setActiveStep(snap.tab==='simple'?7:1);setAdvancedStep(snap.tab==='custom'?9:1);
      // A Customized bake opens on its bake time, then the recipe: its choices stand, and Quantity → Bake time
      // switched it to Simple (20 Nov 2026 round 6, Priya). A Simple bake opens on how much, as before.
      // Round 34 (owner): the kitchen temperature is asked again (last week's presets it, "Last time: 24 °C"); the
      // equipment and flour stay answered, it is the same bake again. A Customized bake opens on the temperature, then
      // its bake time.
      setConfirmedSettings(previous=>previous.filter(item=>!item.startsWith('climate=')));
      setLastKitchenTemp(typeof snap.kitchenTemp==='number'?snap.kitchenTemp:null);
      lastCustomCarryRef.current=null;setPresetSteps([]);setLastYeastShown(null);setPrefPresetWhy(null);
      if (snap.styleKey && snap.tab==='custom') { setCustomBakeQuestion(true); setQuickRebake(true); setAdvancedHighestStep(value=>Math.max(value,snap.advancedHighestStep??10,10)); setSetupOverview(false); openDestination('batch'); setBatchView('kitchen'); scrollToStepTop(); }
      else if (snap.styleKey) { openDestination('batch'); setBatchView('quantity'); }
      // Round 35 (owner): a Simple bake again plans in instant, as every Simple bake (a bake saved before kept its type).
      if (snap.tab==='simple') { const profileFridge = loadProfile()?.fridgeTemp; setFridgeTemp(typeof profileFridge === 'number' ? profileFridge : 6); }
      // Round 101 (6): the usual oven saved since, when last time's was only assumed (never chosen).
      { const protocol = getBreadProtocol(snap.styleKey ?? '');
        const usual = rebakeUsualOven(snap, loadProfile(), snap.bakeType, protocol ? protocol.equipment : (Object.keys(snap.bakeType === 'bread' ? BREAD_OVEN_TYPES : OVEN_TYPES) as string[]).filter(key => key !== 'griddle'));
        if (usual) { setOvenType(usual as AnyOvenType); confirmSetting('oven', usual); markProfile('oven'); } }
      // Round 71 (owner): a yeast the baker picked (the Recipe's yeast sheet, Custom's Yeast step) stays.
      if (snap.tab==='simple' && snap.yeastType && snap.yeastType!=='instant' && snap.yeastType!=='sourdough' && getBreadProtocol(snap.styleKey ?? '')?.method!=='unleavened' && !(snap.confirmedSettings ?? []).includes(`yeast=${snap.yeastType}`)) setYeastType('instant');
    }
    return true;
  }

  // Journal entries kept on this device: resume reopens that bake (and keeps
  // its entry), bake again is the existing rebake path with a new entry.
  async function openJournalEntry(entry: JournalEntry, rebake: boolean) {
    if (!rebake && bakeType && currentJournalId() === entry.id) { setShowProductHome(false); setShowWelcomeBack(false); return; }
    if (rebake) { pendingPreviousNote.current = entry.note.trim(); pendingPreviousRating.current = entry.rating; }
    // Switching to a bake under way opens it at its due step, as resuming does.
    const resumeBefore = resumeToNow.current;
    if (!rebake) resumeToNow.current = true;
    const restored = await restoreFromBakeEvent({id:rebake ? '' : entry.accountEventId ?? '',dough_snapshot:entry.session,pizza_party_id:null},{rebake,journalId:rebake ? null : entry.id});
    if (!restored) { resumeToNow.current = resumeBefore; return; }
    scrollToStepTop();
  }

  async function repeatCurrentRecipe() {
    // Save the finished bake first for account users; a failure keeps it open.
    if (user && !await saveCurrentSession()) return;
    const snapshot = {...buildSessionPayload(),version:1 as const,savedAt:Date.now()};
    try { refreshAcceptedJournal(); } catch {}
    try { const id=currentJournalId(); pendingPreviousNote.current=(id&&getJournalEntry(id)?.note.trim())||''; pendingPreviousRating.current=(id&&getJournalEntry(id)?.rating)||null; } catch {}
    if (await restoreFromBakeEvent({id:bakeEventId ?? '',dough_snapshot:snapshot,pizza_party_id:null},{rebake:true})) { try { forgetCurrentJournalBake(); } catch {} }
  }

  // ── Computed: Generate button / progress ──
  // Generate waits for the defaulted steps to be settled by the baker or their
  // profile. Without this the gate never blocked on them: 2 x 270 g, pizza00
  // and 'none' are all truthy from the first render, so a walk-through that
  // never opened those pages still produced a recipe built on three guesses.
  // Preferment and Flour are Custom-only steps; Simple has no page for either.
  // Levain styles have one leavening, so a one-option step would be a tap with
  // no choice. Their starter questions live with the bake time, where the feed is timed.
  const showPrefermentChoice = !isUnleavened && !directMethodOnly && !isLevainStyle(styleKey);
  const unsupportedEnrichedMethod = (enrichedDirectOnly && (yeastType === 'sourdough' || prefermentType !== 'none')) || !!(breadProtocol && !isUnleavened && (!breadProtocol.supportedPreferments.includes(prefermentType) || (!breadSupportsStarter && yeastType === 'sourdough')));
  const archivedFlourNames = archivedBlendSelections(flourBlend);
  const simpleRequiredDone = !!(bakeType && styleKey && numItems && itemWeight && ovenType && mixerType && yeastType && eatTime && qtyChosen);
  const customRequiredDone = !!(bakeType && styleKey && numItems && itemWeight && ovenType && mixerType && yeastType && eatTime && flourBlend
    && qtyChosen && flourAnswered && (!showPrefermentChoice || prefermentChosen));
  // A sourdough plan needs its starter described (Customize clears the feed Simple implied):
  // without it no recipe is made or updated (round 6, Priya: Update recipe made one with no starter steps).
  const starterPlanReady = yeastType !== 'sourdough' || ((planningMode === 'know_peak' ? !!knownPeakTime : lastFedAge !== null && !!lastFedTime)
    && starterTimingValid && (recipeGenerated || starterEvents.length > 0));
  const canGenerate = !schedule?.preparationInvalid && scheduleCandidateValid && !scheduleEditing && !(tab === 'custom' ? advancedRecipe : recipe)?.protocolIssue && commercialPrefermentPlanReady && starterPlanReady && !unsupportedEnrichedMethod && !(flourChosen && archivedFlourNames.length) && (tab === 'simple' ? simpleRequiredDone : customRequiredDone);
  const missingRequiredStep = !bakeType || !styleKey ? 1
    : !numItems || !itemWeight || !qtyChosen ? 2
    : !ovenType || !mixerType ? 3
    : tab==='custom' && (!flourBlend || !flourAnswered) ? 6
    : !yeastType ? (tab==='custom'?7:6)
    : tab==='custom' && showPrefermentChoice && !prefermentChosen ? 8
    : !eatTime ? (tab==='custom'?9:7) : undefined;
  const generationBlocker = !canGenerate ? getSetupBlocker({
    custom:tab==='custom',fr:locale==='fr',
    batchTimingConflict:!!schedule?.batchTimingConflict,
    protocolIssue:(tab==='custom'?advancedRecipe:recipe)?.protocolIssue,
    unsupportedMixer:!!(breadProtocol&&mixerType&&!breadProtocol.supportedMixers.includes(mixerType)),
    unsupportedMethod:unsupportedEnrichedMethod,sourdough:yeastType==='sourdough',hasPreferment:prefermentType!=='none',
    prefermentPlanReady:commercialPrefermentPlanReady,starterPlanReady,schedulePlanReady:!schedule?.preparationInvalid && scheduleCandidateValid && !scheduleEditing,
    archivedFlour:flourChosen&&archivedFlourNames.length>0,
    requirementsComplete:tab==='simple'?simpleRequiredDone:customRequiredDone,missingRequiredStep,
  }) : undefined;
  const manualMixing = mixerType === 'hand' || mixerType === 'no_knead';
  // One batch that fits with room to spare needs no card: it shows once the dough nears the mixer's
  // capacity, needs splitting, or the baker has set a count or a capacity (14 Nov 2026).
  const batchComfortable = !manualMixing && suggestedMixingBatches===1 && mixingBatches===undefined && customMixerCapacityG===undefined && plannedDoughG <= mixerCapacityG; // shown only when the dough needs splitting (14 Nov 2026 audit)
  const mixerCapacityField = !manualMixing ? <><label style={{display:'flex',alignItems:'center',gap:12}}>{locale==='fr'?'Poids de pâte maximal (g)':'Maximum dough weight (g)'}<input type="number" min={100} max={1000000} step={100} value={customMixerCapacityG ?? ''} placeholder={String(mixerCapacityG)} onChange={e=>{const value=Number(e.target.value);if(!e.target.value)setCustomMixerCapacityG(undefined);else if(Number.isFinite(value)&&value>=100&&value<=1000000)setCustomMixerCapacityG(value);}} style={{width:110,minHeight:44}}/></label><p style={{margin:'6px 0 0',fontSize:14,color:'var(--smoke)'}}>{locale==='fr'?'Utilisez la limite de pâte indiquée par le fabricant.':'Use the dough capacity stated by the manufacturer.'}</p></> : undefined;
  const mixingBatchControl = mixerType && !batchComfortable && (!manualMixing || suggestedMixingBatches > 1 || mixingBatches !== undefined) ? <MixingBatchControl capacityField={mixerCapacityField} total={plannedDoughG} capacity={mixerCapacityG} count={selectedMixingBatches} recommended={suggestedMixingBatches} manual={manualMixing} knownCapacity={customMixerCapacityG!==undefined} override={mixingBatches!==undefined} fr={locale==='fr'} onChange={setMixingBatches}/> : null;


  // ── Styles ────────────────────────────────
  const isBread = bakeType === 'bread';
  // Localized style name — data.ts carries nameFr but several surfaces used .name unconditionally
  const styleDisplayName = (sk: string | null | undefined): string => {
    if (!sk) return '';
    const st = (ALL_STYLES as Record<string, { name?: string; nameFr?: string }>)[sk];
    return (locale === 'fr' ? st?.nameFr : undefined) ?? st?.name ?? sk;
  };
  const accentColor = isBread ? 'var(--bread)' : 'var(--terra)';

  // The crust segment shown as chosen, or -1 when the weight sits between two
  // crusts — a baker who typed 265g at 30cm is neither Classic nor Generous,
  // and pretending otherwise is how the three controls drift apart.
  const crustActive = (styleKey && crustMatchesWeight(styleKey, pizzaDiameter, pizzaCorn, itemWeight))
    ? pizzaCorn : -1;

  // ── Simple-mode step model (single source of truth) ──
  const localName = (o: unknown): string | null => {
    if (!o) return null;
    const r = o as { name?: string; nameFr?: string };
    return (locale === 'fr' ? r.nameFr : undefined) ?? r.name ?? null;
  };
  const fr = locale === 'fr';
  // Round 57 (3): a biga whose strongest flour has a known W under 300 gets one quiet line (Preferment step, Recipe).
  const bigaLight = flourChosen ? bigaLightFlour(flourBlend) : null;
  const bigaFlourLine = bigaLight ? bigaLightFlourLine(bigaLight, fr) : null;
  // With the day for the calendar and saved bakes; on screen the title is the name alone and the
  // day leads the summary line, so the title fits one line on a phone.
  const bakeAutoTitle = autoBakeTitle(bakeType, styleKey, numItems, eatTime ?? null, fr, styleKey ? styleDisplayName(styleKey) : '', nameHour);
  const bakeAutoName = autoBakeTitle(bakeType, styleKey, numItems, null, fr, styleKey ? styleDisplayName(styleKey) : '', nameHour ?? (eatTime ? eatTime.getHours() : undefined));
  const ovenDisplayName = ovenType === 'pizza_oven'
    ? (ovenConstruction === 'masonry' ? (fr ? 'Four à bois / en briques' : 'Traditional pizza oven') : (fr ? 'Four à pizza compact' : 'Tabletop pizza oven'))
    : ovenType === 'steam_oven'
      ? (ovenConstruction === 'micro' ? (fr ? 'Four de microboulangerie' : 'Microbakery oven') : (fr ? 'Four vapeur domestique' : 'Home steam oven'))
      : localName(ovenData);
  // Round 35 (owner): Simple bakes in the profile's usual oven when it is not a standard home oven, and says so once,
  // quietly, on the bake-time screen; Change sets it, and it is remembered (round 133).
  const simpleOvenOptions = (Object.keys(bakeType === 'bread' ? BREAD_OVEN_TYPES : OVEN_TYPES) as AnyOvenType[])
    .filter(key => breadProtocol ? breadProtocol.equipment.includes(key) : key !== 'griddle');
  const simpleMixerOptions = (breadProtocol ? breadProtocol.supportedMixers : ['hand', 'stand', 'spiral', 'no_knead']) as readonly MixerType[];
  // Round 105 (owner): the oven is said once, here, for every Simple bake: the assumed home oven too ("Baking in a home
  // oven, on a tray · Change"), so no baker has to find Customize to say "I have a stone". One tap sets it; the plan follows.
  const simpleOvenStated = !!simpleUsualOven && (ovenType === simpleUsualOven || simpleOvenChanged);
  const simpleUsualOvenNode = tab === 'simple' && !!styleKey && !!ovenType && (simpleOvenStated || simpleOvenChanged || simpleOvenOptions.length > 1) && !planEdit
    ? <div data-usual-oven style={{margin:'12px 0 0'}}>
        <p style={{margin:0,fontSize:14,color:'var(--smoke)',whiteSpace:'nowrap',display:'flex',alignItems:'center',gap:4}}>
          <span data-usual-oven-text>{simpleOvenStated || simpleOvenChanged ? usualOvenLine(ovenType, fr) : assumedOvenLine(ovenType, fr)}</span>
          {/* Round 146 (Paolo, Wei, Julien, Erik: the mixer hidden six pages away): the kneading beside the oven, one Change for both. */}
          {mixerType && <><span aria-hidden="true">·</span><span data-usual-mixer-text>{mixerLine(mixerType, fr)}</span></>}
          <span aria-hidden="true">·</span>
          <button type="button" data-usual-oven-change aria-expanded={simpleOvenChoiceOpen} onClick={()=>setSimpleOvenChoiceOpen(open=>!open)}
            className="bh-act">{fr?'Modifier':'Change'}</button>
        </p>
        {simpleOvenChoiceOpen && simpleMixerOptions.length > 1 && <fieldset data-usual-mixer-choice style={{border:0,padding:0,margin:'4px 0 12px'}}>
          <legend style={{fontSize:14,color:'var(--ash)',marginBottom:6}}>{fr?'Pétrissage':'Kneading'}</legend>
          <div style={{display:'flex',flexWrap:'wrap',gap:6}}>
            {simpleMixerOptions.map(key => <button key={key} type="button" aria-pressed={mixerType === key} data-usual-mixer-option={key}
              onClick={()=>{ setMixerType(key); setWaterMethod(key === 'spiral' ? 'direct' : 'premelt'); setSpiralIceConfirmed(false); setCustomMixerCapacityG(undefined); confirmSetting('mixer', key); /* round 155 (Priyanka, Sam): the panel stays open for the oven under it */ }}
              style={{minHeight:44,padding:'9px 14px',border:`1.5px solid ${mixerType === key?'var(--terra)':'var(--border)'}`,borderRadius:9,background:mixerType === key?'var(--cream)':'var(--paper)',color:'var(--char)',font:'inherit',fontSize:14,cursor:'pointer'}}>
              {(line=>line[0].toUpperCase()+line.slice(1))(mixerLine(key, fr))}</button>)}
          </div>
        </fieldset>}
        {simpleOvenChoiceOpen && simpleOvenOptions.length > 1 && <fieldset data-usual-oven-choice style={{border:0,padding:0,margin:'4px 0 0'}}>
          <legend style={{fontSize:14,color:'var(--ash)',marginBottom:6}}>{fr?'Votre four':'Your oven'}</legend>
          <div style={{display:'grid',gap:6}}>
            {simpleOvenOptions.map(key => {
              const data = (bakeType === 'bread' ? BREAD_OVEN_TYPES : OVEN_TYPES)[key as keyof typeof OVEN_TYPES & keyof typeof BREAD_OVEN_TYPES] as {name:string;nameFr:string} | undefined;
              const active = ovenType === key;
              return <button key={key} type="button" aria-pressed={active} data-usual-oven-option={key}
                onClick={()=>{ /* round 133 (owner): an oven the baker sets is remembered, for the next bake and for Customize */ setOvenType(key); setSimpleOvenChanged(true); confirmSetting('oven', key); setSimpleOvenChoiceOpen(false); }}
                style={{minHeight:44,padding:'9px 12px',textAlign:'left',border:`1.5px solid ${active?'var(--terra)':'var(--border)'}`,borderRadius:9,background:active?'var(--cream)':'var(--paper)',color:'var(--char)',font:'inherit',fontSize:14,cursor:'pointer'}}>
                {data ? (fr ? data.nameFr : data.name) : key}
              </button>;
            })}
          </div>
        </fieldset>}
      </div>
    : null;
  // Round 71 (owner): an oven is named only when the baker chose it: Custom's Equipment step, Simple's Change, or the
  // profile's usual oven. Simple's standard home oven is otherwise assumed silently.
  const ovenExplicit = !!ovenType && (confirmed('oven', ovenType) || (tab === 'simple' && (simpleOvenChanged || (!!simpleUsualOven && ovenType === simpleUsualOven))));
  // Round 105: the Recipe's pizza-oven pointer to Customize (rounds 72-73) is gone: the bake-time page states the
  // oven and changes it in one tap.
  const SIMPLE_STEPS: StepDef[] = ([
    { id: 1, group: 'making', chip: fr ? 'Style' : 'Style', title: bakeType==='bread'?(fr?'Choisissez votre pain':'Choose your bread'):(fr?'Quel style de pizza ?':'Which pizza style?'),
      value: styleKey ? styleDisplayName(styleKey) : null,
      // "Classic Neapolitan" and "New York pizza" carry a qualifier the baker
      // does not need re-read on a summary line.
      short: styleKey ? styleDisplayName(styleKey).replace(/^Classic | pizza$/g, '') : null,
      gap: fr ? 'Le style n\u2019est pas choisi' : 'No style chosen yet' },
    { id: 2, group: 'making', chip: fr ? 'Quantité' : 'Quantity', title: fr ? 'Quelle quantité de pâte ?' : 'How much dough?',
      value: qtyChosen ? (totalFlourTarget!==undefined&&bakeType==='bread'?`${displayWeight(totalFlourTarget,units,locale)} ${fr?'de farine':'flour'} · ${numItems} ${fr?(numItems===1?'pièce':'pièces'):(numItems===1?'piece':'pieces')}`:`${numItems} × ${displayWeight(Math.round(itemWeight),units,locale)}`) : null, prefilled: false,
      gap: fr ? 'La quantité n\u2019est pas confirmée' : 'Quantity not confirmed' },
    // Oven and mixing are one page: same nature (your kitchen, not your
    // dough), both single-choice, both remembered by the profile.
    { id: 3, group: 'kitchen', chip: fr ? 'Cuisine' : 'Kitchen', title: fr ? 'Équipement et cuisine' : 'Equipment and kitchen',
      value: (ovenType && mixerType && (isUnleavened || yeastType))
        ? `${ovenDisplayName} · ${localName(MIXER_TYPES[mixerType])} · ${displayTemp(kitchenTemp, 'metric', locale)}${!isUnleavened && yeastType ? ` · ${localName(YEAST_TYPES[yeastType])}` : ''}`
        : null,
      // The oven alone identifies the step; the mixer rarely changes the read.
      short: (ovenType && mixerType) ? ovenDisplayName : null,
      prefilled: profileFields.has('equip'),
      gap: fr ? 'L\u2019équipement n\u2019est pas renseigné' : 'Equipment not set' },
    { id: 4, group: 'kitchen', chip: fr ? 'Frigo et eau' : 'Fridge & water', title: fr ? 'Dans votre cuisine' : 'In your kitchen',
      // This step sets the fridge; the kitchen temperature has its own screen.
      value: `${fr ? 'Frigo' : 'Fridge'} ${displayTemp(fridgeTemp,units,fr?'fr':'en')}`, prefilled: true,
      gap: fr ? 'Le climat n\u2019est pas renseigné' : 'Climate not set' },
    { id: 6, group: 'dough', chip: fr ? 'Levure' : 'Yeast', title: t('steps.7.title'),
      value: yeastType && !(enrichedDirectOnly && yeastType === 'sourdough') ? localName(YEAST_TYPES[yeastType]) : null,
      short: yeastType
        ? ({ idy: 'IDY', ady: 'ADY', fresh: fr ? 'Fraîche' : 'Fresh', sourdough: fr ? 'Levain' : 'Sourdough' } as Record<string, string>)[yeastType]
          ?? localName(YEAST_TYPES[yeastType])
        : null,
      prefilled: false,
      gap: fr ? 'La levure n\u2019est pas choisie' : 'No yeast chosen yet' },
    { id: 7, group: 'plan', chip: fr ? 'Heure de cuisson' : 'Bake time', title: bakeType === 'bread' ? t('steps.8bread.title') : t('steps.8pizza.title'),
      value: eatTime
        ? formatBakeDateTime(eatTime, locale) // one line; busy times have their own review row (14 Nov 2026)
        : null,
      // The chip gets the bake time alone. Start time and busy windows are
      // consequences of it — the baker picks when to eat, everything else is
      // derived — and at full length this one chip was wider than the four
      // beside it put together.
      short: eatTime ? formatTime(eatTime, locale) : null,
      gap: fr ? 'L\u2019heure de cuisson n\u2019est pas choisie' : 'No bake time chosen yet' },
  ] as StepDef[]).filter(step => step.id !== 4 && step.id !== 6);
  const SIMPLE_LAST = SIMPLE_STEPS[SIMPLE_STEPS.length - 1].id;
  // ── Custom-mode step model ──
  // Preferment (8) is absent on the sourdough path, so this list is 10 or 9
  // entries long. Positions are indexes into it; ids never move.
  const flourSummary = (): string => {
    const primary = flourBlend.brandProduct ?? localName(FLOUR_DATA[flourBlend.flour1]) ?? '';
    if (!flourBlend.flour2 || flourBlend.ratio1 >= 100) return `${formatPercent(100, locale)} ${primary}`;
    const hasThird = !!flourBlend.flour3 && flourBlend.ratio2 !== undefined && 100 - flourBlend.ratio1 - flourBlend.ratio2 > 0;
    const secondRatio = hasThird ? flourBlend.ratio2! : 100 - flourBlend.ratio1;
    const parts = [`${formatPercent(flourBlend.ratio1, locale)} ${primary}`, `${formatPercent(secondRatio, locale)} ${flourBlend.customFlour2Name ?? localName(FLOUR_DATA[flourBlend.flour2])}`];
    if (hasThird) parts.push(`${formatPercent(100 - flourBlend.ratio1 - secondRatio, locale)} ${flourBlend.customFlour3Name ?? localName(FLOUR_DATA[flourBlend.flour3!])}`);
    return parts.join(' + ');
  };
  const kitchenAnswered = confirmed('climate',kitchenTemp);
  const kitchenPending = !isUnleavened && !kitchenAnswered;
  const reviewTiming = eatTime ? formatBakeDateTime(eatTime,locale) : null;
  // The busy times by name ("Nights, Lunch out"): presets by their chip name, the baker's own by theirs.
  const reviewBusy = (()=>{
    const names:string[]=[];
    for(const b of blocks){const n=b.label.endsWith(' night')?(fr?'Nuit':'Asleep'):b.label.startsWith('Work · ')?(fr?'En semaine':'Weekday daytimes'):b.label;if(n&&!names.includes(n))names.push(n);}
    return names.length?names.join(', '):null;
  })();
  const reviewDough = (()=>{
    const h=advancedRecipe?advancedRecipe.hydration:(manualHydration ?? (styleKey?ALL_STYLES[styleKey]?.hydration:undefined));
    const salt=advancedRecipe?.saltPct;
    if(h==null)return null;
    const pct=(v:number)=>formatPercent(Math.round(v*10)/10,locale);
    return fr?`${pct(h)} d’eau${salt!=null?` · ${pct(salt)} de sel`:''}`:`${pct(h)} water${salt!=null?` · ${pct(salt)} salt`:''}`;
  })();
  const reviewKitchen = `${fr ? 'Réfrigérateur' : 'Fridge'} ${displayTemp(fridgeTemp,units,fr?'fr':'en')}`;
  const levainStyle = isLevainStyle(styleKey);
  const levainCustom = levainStyle && tab === 'custom' && yeastType === 'sourdough';
  // Simple sourdough: one "Your starter" screen between Kitchen and Bake time.
  // Custom keeps its detailed Starter step instead.
  const simpleStarterScreen = !isUnleavened && !!styleKey && (levainStyle || yeastType === 'sourdough') && !(tab === 'custom' && modeChosen);
  const starterStateDescribed = planningMode === 'know_peak' ? !!knownPeakTime : lastFedAge !== null && !!lastFedTime;
  // The starter's place and activity are asked, not assumed (14 Nov 2026): shown unanswered until
  // the baker taps one, and remembered through reloads with the other confirmed settings.
  const starterLocationAnswered = confirmed('starterLocation',starterLocation) || !!simpleStarterAnswer;
  const starterMatureAnswered = confirmed('starterMature',String(starterMature));
  const simpleStarterPending = simpleStarterScreen && !simpleStarterAnswer && !starterStateDescribed;
  // The jar's state from the other bake that uses it (round 23, item 3): the question is then not asked again.
  const jarStarter = simpleStarterPending && !recipeGenerated ? jarStarterOfOtherBake() : null;
  // Custom with a levain preferment (pizza, or a bread whose method is chosen):
  // the same Starter step as the levain breads, just before Bake time.
  const levainPrefCustom = !levainStyle && tab === 'custom' && yeastType === 'sourdough' && prefermentType === 'levain';
  const customStarterStepId = levainCustom ? 8 : levainPrefCustom ? 11 : null;
  const starterStepValue = planningMode === 'know_peak' ? (knownPeakTime ? `${fr?'Pic':'Peak'} · ${formatTime(knownPeakTime,locale)}` : null)
        : lastFedAge ? `${starterLocation === 'fridge' ? (fr?'Frigo':'Fridge') : (fr?'Ambiante':'Room temperature')} · ${({today:['rafraîchi aujourd’hui','fed today'],yesterday:['rafraîchi hier','fed yesterday'],days23:['il y a 2–3 jours','fed 2–3 days ago'],days45:['il y a 4–5 jours','fed 4–5 days ago'],week:['une semaine+','fed a week+ ago']} as Record<string,[string,string]>)[lastFedAge][fr?0:1]}` : null;
  const simpleStarterLabel = simpleStarterAnswer === 'counter' ? (fr ? 'Sur le plan de travail' : 'On the counter')
    : simpleStarterAnswer === 'fridge' ? (fr ? 'Au réfrigérateur' : 'In the fridge')
    : simpleStarterAnswer === 'ready' ? (fr ? 'Bien monté et bullé' : 'Bubbly and risen')
    : simpleStarterAnswer === 'unknown' ? (fr ? 'Je ne sais pas (je viens de le recevoir)' : 'I’m not sure (just received it)') : null;
  const openSimpleStarter = () => { openDestination('batch'); setBatchView('starter'); scrollToStepTop(); };
  const CUSTOM_STEPS: StepDef[] = ([
    { id: 1, group: 'making', chip: fr ? 'Style' : 'Style', title: bakeType==='bread'?(fr?'Choisissez votre pain':'Choose your bread'):(fr?'Quel style de pizza ?':'Which pizza style?'),
      value: styleKey ? styleDisplayName(styleKey) : null,
      // "Classic Neapolitan" and "New York pizza" carry a qualifier the baker
      // does not need re-read on a summary line.
      short: styleKey ? styleDisplayName(styleKey).replace(/^Classic | pizza$/g, '') : null,
      gap: fr ? 'Le style n\u2019est pas choisi' : 'No style chosen yet' },
    { id: 2, group: 'making', chip: fr ? 'Quantité' : 'Quantity', title: fr ? 'Quelle quantité de pâte ?' : 'How much dough?',
      value: qtyChosen ? (totalFlourTarget!==undefined&&bakeType==='bread'?`${displayWeight(totalFlourTarget,units,locale)} ${fr?'de farine':'flour'} · ${numItems} ${fr?(numItems===1?'pièce':'pièces'):(numItems===1?'piece':'pieces')}`:`${numItems} × ${displayWeight(Math.round(itemWeight),units,locale)}`) : null, prefilled: false,
      gap: fr ? 'La quantité n\u2019est pas confirmée' : 'Quantity not confirmed' },
    // Oven and mixing are one page: same nature (your kitchen, not your
    // dough), both single-choice, both remembered by the profile.
    { id: 3, group: 'kitchen', chip: fr ? 'Équipement' : 'Equipment', title: fr ? 'Votre équipement' : 'Your equipment',
      value: (ovenType && mixerType)
        ? `${ovenDisplayName} · ${localName(MIXER_TYPES[mixerType])}`
        : null,
      // The oven alone identifies the step; the mixer rarely changes the read.
      short: (ovenType && mixerType) ? ovenDisplayName : null,
      prefilled: profileFields.has('equip'),
      check: presetSteps.includes(3),
      gap: presetSteps.includes(3) ? (fr ? 'Vérifiez votre équipement pour cette fournée.' : 'Check your equipment for this bake.') : fr ? 'L\u2019équipement n\u2019est pas renseigné' : 'Equipment not set' },
    // Fridge & water moved into Fine-tune (14 Nov 2026): one number with a good default and the water source.
    { id: 6, group: 'dough', chip: fr ? 'Farine' : 'Flour', title: t('steps.flour.title'),
      // Once a recipe exists, the flour it was made with is shown (switching to Custom after the recipe).
      // Round 50 (10): the default taken on the Flour step is an answer too (`confirmed('flour','recipe')`).
      // Round 113 (p5): a flour nobody chose is the recipe's suggestion by its name, as on the Recipe and the shopping list.
      value: (flourChosen || recipeGenerated || confirmed('flour','recipe')) && !archivedFlourNames.length ? (!flourChosen && !flourBlend.flour2 && styleKey ? recommendedFlourName(styleKey, locale, prefersBroiler()) : flourSummary()) : null, prefilled: false,
      check: presetSteps.includes(6),
      gap: presetSteps.includes(6) ? (fr ? 'Vérifiez votre farine pour cette fournée.' : 'Check your flour for this bake.') : fr ? 'La farine n\u2019est pas confirmée' : 'Flour not confirmed' },
    ...(levainCustom ? [{
      // Levain breads: the starter's own questions, answered before the bake time.
      id: 8, group: 'dough', chip: fr ? 'Levain' : 'Starter', title: fr ? 'Votre levain' : 'Your starter',
      value: starterStepValue,
      gap: fr ? 'Le levain n’est pas renseigné' : 'Starter not set',
    } as StepDef] : []),
    ...(showPrefermentChoice ? [{
      // Levain styles start from a starter; the others choose a preferment.
      id: 8, group: 'dough', chip: levainStyle ? (fr ? 'Levain' : 'Starter') : (fr ? 'Préferment' : 'Preferment'),
      title: levainStyle ? (fr?'Votre levain':'Your starter') : (fr?'Quel préferment ?':'Which preferment?'),
      value: prefermentChosen && !(enrichedDirectOnly && prefermentType !== 'none')
        ? (prefermentType !== 'none' ? localName(PREFERMENT_TYPES[prefermentType]) : t('preferment.direct'))
        : null,
      prefilled: profileFields.has('preferment'),
      check: !levainStyle && presetSteps.includes(8),
      gap: !levainStyle && presetSteps.includes(8) ? (fr ? 'Vérifiez le préferment pour cette fournée.' : 'Check the preferment for this bake.') : fr ? 'Le préferment n\u2019est pas confirmé' : 'Preferment not confirmed',
    } as StepDef] : []),
    { id: 7, group: 'dough', chip: fr ? 'Levure' : 'Yeast', title: t('steps.7.title'),
      value: yeastType && !(enrichedDirectOnly && yeastType === 'sourdough') ? localName(YEAST_TYPES[yeastType]) : null,
      short: yeastType
        ? ({ idy: 'IDY', ady: 'ADY', fresh: fr ? 'Fraîche' : 'Fresh', sourdough: fr ? 'Levain' : 'Sourdough' } as Record<string, string>)[yeastType]
          ?? localName(YEAST_TYPES[yeastType])
        : null,
      check: presetSteps.includes(7),
      gap: presetSteps.includes(7) ? (fr ? 'Vérifiez votre levure pour cette fournée.' : 'Check your yeast for this bake.') : fr ? 'La levure n\u2019est pas choisie' : 'No yeast chosen yet' },
    { id: 10, group: 'dough', chip: fr ? 'Peaufiner' : 'Fine-tune', title: t('dialIn.title'),
      value: manualHydration !== undefined
        ? `${formatPercent(manualHydration, locale)} ${t('dialIn.hydrationSuffix')}`
        // The style's BASE hydration is not what the dough is made at — the
        // engine adjusts it for the oven and the climate, and the Fine-tune
        // page shows both ("Adjusted from 62% · oven -2%"). The chip was
        // printing the base, so the rail read 62% while the slider beside it
        // read 60% and the recipe was built at 60%. One fact, three places,
        // and the chip was showing the one number nothing used.
        // Round 55 (Montréal: 65,3 % here, 65,2 % on the Recipe): the Recipe's own figure, from its grams.
        : advancedRecipe ? `${formatPercent(setPercent(advancedRecipe.water, advancedRecipe.flour, 0) || Math.round(advancedRecipe.water / advancedRecipe.flour * 1000) / 10, locale)} ${t('dialIn.hydrationSuffix')}`
        : styleKey ? `${formatPercent(ALL_STYLES[styleKey].hydration, locale)} ${t('dialIn.hydrationSuffix')}` : null,
      prefilled: true,
      gap: fr ? 'La pâte n\u2019est pas confirmée' : 'Dough not confirmed' },
    ...(levainPrefCustom ? [{
      // Levain preferment: the starter's questions, answered before the bake time.
      id: 11, group: 'dough', chip: fr ? 'Levain' : 'Starter', title: fr ? 'Votre levain' : 'Your starter',
      value: starterStepValue,
      gap: fr ? 'Le levain n’est pas renseigné' : 'Starter not set',
    } as StepDef] : []),
    { id: 9, group: 'plan', chip: fr ? 'Heure de cuisson' : 'Bake time', title: bakeType === 'bread' ? t('steps.8bread.title') : t('steps.8pizza.title'),
      value: eatTime
        ? formatBakeDateTime(eatTime, locale) // one line; busy times have their own review row (14 Nov 2026)
        : null,
      // The chip gets the bake time alone. Start time and busy windows are
      // consequences of it — the baker picks when to eat, everything else is
      // derived — and at full length this one chip was wider than the four
      // beside it put together.
      short: eatTime ? formatTime(eatTime, locale) : null,
      gap: fr ? 'L\u2019heure de cuisson n\u2019est pas choisie' : 'No bake time chosen yet' },
  ] as StepDef[]).filter(step=>step.id!==7 || (!isUnleavened && prefermentType!=='levain'));
  const CUSTOM_LAST = CUSTOM_STEPS[CUSTOM_STEPS.length - 1].id;
  // Step IDs are stored in existing drafts. A change of method can remove a
  // page (for example, commercial yeast after selecting levain).
  const visibleCustomStep = CUSTOM_STEPS.some(step => step.id === advancedStep)
    ? advancedStep
    : advancedStep === 99 ? CUSTOM_LAST
    : showPrefermentChoice && !prefermentChosen ? 8
    : !flourAnswered ? 6 : 10;
  useEffect(() => {
    if (tab === 'custom' && activeTab === 'setup' && modeChosen && advancedStep !== 99 && advancedStep !== visibleCustomStep)
      setAdvancedStep(visibleCustomStep);
  }, [tab, activeTab, modeChosen, advancedStep, visibleCustomStep]);
  // Round 86 (B): leaving the Flour step forward (the next step, Update recipe, another section) commits the flour: the
  // kept selection goes. Going back a step, or to My choices, keeps it (no timer).
  const flourStepOn = tab === 'custom' && activeTab === 'setup' && !setupOverview && visibleCustomStep === 6;
  const flourStepWasOn = useRef(false);
  useEffect(() => {
    if (flourStepWasOn.current && !flourStepOn) {
      const order = CUSTOM_STEPS.map(step => step.id);
      const backward = tab === 'custom' && activeTab === 'setup' && (setupOverview || order.indexOf(visibleCustomStep) < order.indexOf(6));
      if (!backward) setFlourRestore(null);
    }
    flourStepWasOn.current = flourStepOn;
  }, [flourStepOn, tab, activeTab, setupOverview, visibleCustomStep]); // eslint-disable-line react-hooks/exhaustive-deps
  // Fine-tune comes before Custom's bake-time step: until that step has planned
  // the dough, the yeast amount there would be read from another plan.
  const [customPlanSeen, setCustomPlanSeen] = useState(false);
  useEffect(() => { if (tab === 'custom' && activeTab === 'setup' && visibleCustomStep === 9) setCustomPlanSeen(true); }, [tab, activeTab, visibleCustomStep]);
  // Round 15 (owner O2): one Use/Keep line wherever an entered amount's plan can be saved or seen — Fine-tune, the time
  // editor, the Recipe and Preparation. Its steps: the plan `entryPlan` builds while that plan waits to be derived (an
  // amount just typed), else the plan on screen; every hands-on step between 22:00 and 07:00 not declared free. Keep is
  // remembered as "keep the night steps for this amount" (`entryNightKept`), never as a plan.
  const entryNightKeptNow = !!entryNightKept && entryNightKept.yeast === yeastPctOverride
    && (entryNightKept.pref?.type ?? null) === (prefYeastOverride?.type ?? null) && entryNightKept.pref?.pct === prefYeastOverride?.pct;
  const entryNightPref = prefermentType === 'poolish' || prefermentType === 'biga' ? prefermentType as FlourPreferment : null;
  // Round 17 (findings 1, 5): the line names every night step of the plan on screen (nightHandsOn, one definition).
  const screenNightSteps = useMemo(() => schedule ? nightHandsOn([...(schedule.availabilityActions ?? []),
    ...(prefStartTime && entryNightPref ? [{id:'preferment', at:prefStartTime}] : [])], blocks).filter(a => +a.at > Date.now()) : [],
  [schedule, prefStartTime, entryNightPref, blocks]);
  const entryNightKey = entryInForce && customRules && (recipeGenerated || customPlanSeen) && eatTime && yeastType && yeastType !== 'sourdough'
    ? JSON.stringify([effectiveYeastOverride, effectivePrefYeastOverride, prefermentType, +eatTime, blocks.map(b => [+b.from, +b.to]), kitchenTemp, styleKey, poolishStorage, bigaStorage,
      planReplanPending ? null : screenNightSteps.map(a => a.id + '@' + +a.at), entryNightKeptNow, Math.floor(Date.now() / 900000)]) : null;
  const entryNight = useMemo(() => {
    if (!entryNightKey || !eatTime || !styleKey || !mixerType || !yeastType) return null;
    const conversion = YEAST_TYPES[yeastType]?.conversion ?? 1;
    const o = yeastEntryInput(conversion);
    if (!o) return null;
    try {
      const steps = planReplanPending ? cachedEntryPlan(effectiveYeastOverride, o)?.nightSteps ?? [] : screenNightSteps;
      if (!steps.length) return null;
      const pref = entryNightPref;
      if (entryNightKeptNow) return {steps, pref, offer: null, kept: true};
      // The amount to offer: the final dough's when entered, else the preferment's.
      let offer: {shown:number; idy:number; pref:boolean} | null = null;
      // Round 13 (item 4): an offer weighing what the calculated amount weighs is the calculated amount, which has its own button.
      const weighs = (pct: number, flourG?: number) => flourG && flourG > 0 ? formatYeastDose(flourG * pct / 100) : String(Math.round(pct * 100));
      const calcIdy = calcYeast?.idyPct, calcPref = calcYeast?.pref;
      const calcDough = calcIdy !== undefined ? calcIdy * conversion : null;
      if (effectiveYeastOverride !== undefined) {
        const found = nightFreeShownPct(effectiveYeastOverride, o);
        const shown = found !== null && calcDough !== null && weighs(found, recipe?.flour) === weighs(calcDough, recipe?.flour) ? null : found;
        if (shown !== null) offer = {shown, idy: Math.round(shown / conversion * 10000) / 10000, pref: false};
      } else if (pref && effectivePrefYeastOverride !== undefined && calcPref?.type === pref) {
        const entered = Math.round(effectivePrefYeastOverride * conversion * 1000) / 1000, calc = Math.round(calcPref.pct * conversion * 1000) / 1000;
        const found = Math.abs(calc - entered) < 0.0005 ? null : nearestFittingShownPct(entered, calc, v => {
          const p = Math.round(v / conversion * 10000) / 10000;
          if (!prefYeastFit(pref, p).fits) return false;
          const e = yeastEntryInput(conversion, p);
          return !!e && !!entryPlanSearch(effectiveYeastOverride, e);
        });
        const shown = found !== null && weighs(found, recipe?.preferment?.prefFlour) === weighs(calc, recipe?.preferment?.prefFlour) ? null : found;
        if (shown !== null) offer = {shown, idy: Math.round(shown / conversion * 10000) / 10000, pref: true};
      }
      return {steps, pref, offer, kept: false};
    } catch { return null; }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entryNightKey]);
  /** The line itself, the same everywhere: the steps, then (until Keep) the nearest amount without them and Keep, both
   * plain buttons (the screen's one filled button stays its own). Outside Fine-tune a new amount re-derives the plan and
   * the recipe at once, as Update recipe does after a plan-input edit (`replanReturn`). */
  const entryNightView = (where: 'finetune' | 'editor' | 'recipe' | 'preparation') => {
    if (!entryNight || (where !== 'finetune' && where !== 'editor' && protocolStale)) return null;
    const conversion = yeastType ? YEAST_TYPES[yeastType]?.conversion ?? 1 : 1;
    const pctText = (value: number) => bakerPct(value, fr);
    // Round 17 (finding 6): Keep names the amount as the recipe rounds it ("Keep 0.15%", not 0.151%).
    const recipeRound = (v: number) => v < 1 ? Math.round(v * 100) / 100 : Math.round(v * 10) / 10;
    const keptShown = yeastPctOverride !== undefined ? recipeRound(yeastPctOverride * conversion) : prefYeastOverride ? recipeRound(prefYeastOverride.pct * conversion) : null;
    const button: React.CSSProperties = {minHeight:44,padding:'8px 12px',border:'1px solid var(--border)',borderRadius:9,background:'var(--paper)',color:'var(--char)',fontSize:16,cursor:'pointer'};
    const rederive = () => { setPlanReplanPending(true); if (where !== 'finetune' && recipeGenerated && !replanReturn) setReplanReturn({from:+startTime,settled:false}); };
    const offer = entryNight.offer;
    return <div data-entry-night data-entry-night-where={where} {...(entryNight.kept ? {'data-kept-night': ''} : {})} style={{margin: where === 'finetune' ? '8px 0 0' : '0 0 8px'}}>
      <p style={{margin:'0 0 8px',fontSize:14,lineHeight:1.45,color:'var(--ash)'}}>{nightStepsLine(entryNight.steps,fr,entryNight.pref)}</p>
      {!entryNight.kept && <div style={{display:'flex',flexWrap:'wrap',gap:8}}>
        {offer && <button type="button" data-entry-night-avoid style={button} onClick={() => { if (offer.pref && entryNightPref) setPrefYeastOverride({type: entryNightPref, pct: offer.idy}); else setYeastPctOverride(offer.idy); rederive(); }}>{fr?`Utiliser ${pctText(offer.shown)} (sans étape de nuit)`:`Use ${pctText(offer.shown)} (no night steps)`}</button>}
        {keptShown !== null && <button type="button" data-entry-night-keep style={button} onClick={() => setEntryNightKept({...(yeastPctOverride!==undefined?{yeast:yeastPctOverride}:{}),...(prefYeastOverride?{pref:prefYeastOverride}:{})})}>{fr?`Garder ${pctText(keptShown)}`:`Keep ${pctText(keptShown)}`}</button>}
      </div>}
    </div>;
  };

  useEffect(() => { if (customizeWalk && (setupOverview || activeTab !== 'setup' || tab !== 'custom')) setCustomizeWalk(false); }, [customizeWalk, setupOverview, activeTab, tab]);
  const customFlow: StepFlow = {
    // Round 60 (c): during the Customize walk the pages before Fine-tune go on to the next page, never back to the recipe.
    editReturn: recipeGenerated && !(customizeWalk && visibleCustomStep !== 10 && CUSTOM_WALK.includes(visibleCustomStep)) ? {label:setupReturnLabel,onReturn:finishSetupEdit} : undefined,
    steps: CUSTOM_STEPS,
    activeId: visibleCustomStep,
    highestStep: advancedHighestStep,
    locale,
    onJump: (id) => openSetupStep(id,true),
    onGapJump: (id) => {openSetupStep(id,true);setGapReturnTo(CUSTOM_LAST);},
    onPrev: (id) => {
      // Equipment is Custom's first page: before a recipe exists, back returns
      // to the bake time chosen before the Simple/Custom decision.
      if(id===3){if(equipmentPanel==='mixer')setEquipmentPanel('oven');else if(!recipeGenerated){openBakeTimeInputs();return;}else setSetupOverview(true);scrollToStepTop();return;}
      const i = CUSTOM_STEPS.findIndex(x => x.id === id);
      const prevId = CUSTOM_STEPS[Math.max(0, i - 1)].id;
      openSetupStep(prevId,true);
      // Back into Equipment lands on its last panel (Kneading), the page the baker left, not on the oven.
      if(prevId===3)setEquipmentPanel('mixer');
    },
    // Round 60 (c): the Customize walk goes on page by page (a toppings return waits for the walk's end on Fine-tune).
    onNext: (id) => {if(fillingsReturn&&recipeGenerated&&!customizeWalk){setSetupOverview(true);scrollToStepTop();}else advanceAdv(id);},
    nextIdFor: nextCustomStep,
    onGenerate: handleGenerate,
    // Round 110 (2.5): once a step is recorded My choices is the bake-time page alone (`openSetupReview`), so its way
    // back is the Recipe ("‹ My choices" led to a list that no longer opens, and did nothing).
    onReview: () => { if (execution || mixExecution) { openDestination('recipe'); return; } setSetupOverview(true); scrollToStepTop(); },
    reviewLabel: execution || mixExecution ? (fr ? 'Retour à la recette' : 'Back to Recipe') : undefined,
    showGenerate: canGenerate && !!eatTime && !(sessionRestored && recipeGenerated),
    generationBlocker,
    generateLabel: recipeGenerated ? (fr ? 'Mettre à jour ma recette' : 'Update my recipe') : (fr ? 'Créer ma recette' : 'Create my recipe'),
    onSeePlan: finishSetupEdit,
    recipeGenerated,
    gapReturn: gapReturnTo != null,
    // Coming back from a gap step means the baker has now seen it and kept
    // what was there. A prefilled default only counts as adopted once
    // `highest > id` — "moved past its page" — and a backwards jump never
    // moves past anything, so without this the same step is reported missing
    // for ever and the CTA sends you to the page you just came from.
    onGapReturn: () => {
      if (advancedStep === 1 && !styleKey) return;
      if (advancedStep === 6 && (!flourAnswered || archivedFlourNames.length)) return;
      if (advancedStep === 8 && !prefermentChosen) return;
      // Leaving a gap step means the baker has seen it and settled it, so it
      // counts as answered from here on. `find` returns the FIRST unanswered
      // step, so everything before it is already answered and raising the
      // ceiling to reach it cannot silently adopt a step nobody looked at.
      const settled = Math.max(advancedHighestStep, advancedStep + 1);
      const found = CUSTOM_STEPS.slice(CUSTOM_STEPS.findIndex(step=>step.id===advancedStep)+1).find(
        st => !stepAnswered(st, settled, CUSTOM_STEPS));
      // When the next gap IS the last step, that is just going back to the
      // plan — leaving gapReturnTo set there would strand a stale "back to
      // plan" button on any step the baker visits afterwards.
      const nextGap = found && found.id !== CUSTOM_LAST ? found : undefined;
      if (nextGap) {
        setAdvancedHighestStep(Math.max(settled, nextGap.id));
        setAdvancedStep(nextGap.id);   // gapReturnTo stays set: the chain continues
      } else {
        // Raise the ceiling to the page we are landing on, as onJump does.
        // Without it the last step stays unanswered, becomes its own gap, and
        // its CTA offers to jump to the page it is already showing.
        setAdvancedHighestStep(Math.max(settled, CUSTOM_LAST));
        setGapReturnTo(null);
        setAdvancedStep(CUSTOM_LAST);
      }
      scrollToStepTop();
    },
  };



  const simpleFlow: StepFlow = {
    editReturn: recipeGenerated ? {label:setupReturnLabel,onReturn:finishSetupEdit} : undefined,
    steps: SIMPLE_STEPS,
    // A restored session parks activeStep on the 99 sentinel; in page mode
    // that would render nothing, so it lands on the last step instead.
    activeId: SIMPLE_STEPS.some(step=>step.id===activeStep) ? activeStep : (activeStep===4 || activeStep===6) ? 3 : SIMPLE_LAST,
    highestStep,
    locale,
    onJump: (id) => openSetupStep(id,false),
    onGapJump: (id) => {openSetupStep(id,false);setGapReturnTo(SIMPLE_LAST);},
    onPrev: (id) => {
      if(id===3){openSetupStep(7,false);return;}
      if(id===7&&!recipeGenerated){if(collectingBakeTime){openSetupStep(2,false);if(!isUnleavened)setBatchView(simpleStarterScreen?'starter':'kitchen');}else openBakeTimeInputs();return;}
      const i = SIMPLE_STEPS.findIndex(x => x.id === id);
      openSetupStep(SIMPLE_STEPS[Math.max(0, i - 1)].id,false);
    },
    onNext: (id) => {if(fillingsReturn&&recipeGenerated){setSetupOverview(true);scrollToStepTop();}else advance(id);},
    nextIdFor: (id) => nextUnanswered(SIMPLE_STEPS, id, highestStep),
    onGenerate: handleGenerate,
    // Round 110 (2.5): once a step is recorded My choices is the bake-time page alone (`openSetupReview`), so its way
    // back is the Recipe ("‹ My choices" led to a list that no longer opens, and did nothing).
    onReview: () => { if (execution || mixExecution) { openDestination('recipe'); return; } setSetupOverview(true); scrollToStepTop(); },
    reviewLabel: execution || mixExecution ? (fr ? 'Retour à la recette' : 'Back to Recipe') : undefined,
    showGenerate: canGenerate && !(sessionRestored && recipeGenerated),
    generationBlocker,
    generateLabel: recipeGenerated ? (fr ? 'Mettre à jour ma recette' : 'Update my recipe') : (fr ? 'Créer ma recette' : 'Create my recipe'),
    onSeePlan: finishSetupEdit,
    recipeGenerated,
    gapReturn: gapReturnTo != null,
    onGapReturn: () => {
      if (activeStep === 1 && !styleKey) return;
      const settled = Math.max(highestStep, activeStep + 1);
      const found = SIMPLE_STEPS.find(
        st => st.id > activeStep && !stepAnswered(st, settled, SIMPLE_STEPS));
      const nextGap = found && found.id !== SIMPLE_LAST ? found : undefined;
      if (nextGap) {
        setHighestStep(Math.max(settled, nextGap.id));
        setActiveStep(nextGap.id);
      } else {
        setHighestStep(Math.max(settled, SIMPLE_LAST));
        setGapReturnTo(null);
        setActiveStep(SIMPLE_LAST);
      }
      scrollToStepTop();
    },
  };

  // The scheduler page is excluded: its chart diamonds are dragged sideways,
  // and a 60px drag there must move a feed time, never the page.
  const simpleOrganisationFlow:StepFlow={...simpleFlow,steps:SIMPLE_STEPS.filter(step=>step.id>=3),activeId:Math.max(3,simpleFlow.activeId)};
  const customOrganisationFlow:StepFlow={...customFlow,steps:CUSTOM_STEPS.filter(step=>step.id>=3),activeId:customFlow.activeId<=2 ? 3 : customFlow.activeId};
  // The bake time was answered before "Customize my bake": Fine-tune creates the recipe instead
  // of walking back to that question. Its planner is mounted here showing only the
  // "Before your recipe" sheet, so a clash is still asked once.
  const fineTuneFinishes = tab==='custom' && customQuestionOnly && !!eatTime && advancedStep===10 && nextCustomStep(10)===9
    && (customStarterStepId===null || starterStateDescribed)
    && customOrganisationFlow.steps.every(step=>step.id===9||step.id===10||stepAnswered(step,customOrganisationFlow.highestStep,customOrganisationFlow.steps));
  // While Update recipe re-derives the plan (replanReturn), a step without its own planner hosts a hidden one,
  // so the bake time is not walked (round 9 E). Never a second instance: only when no step planner is mounted.
  const customStepPlannerMounted = !!styleKey && !planEdit && (customOrganisationFlow.activeId===9
    || (customStarterStepId!==null && customOrganisationFlow.activeId===customStarterStepId) || (customOrganisationFlow.activeId===10 && fineTuneFinishes));
  const customReplanHost = tab==='custom' && !!replanReturn && !replanReturn.settled && !planEdit && !weekdayHost && !customStepPlannerMounted;
  // Bake again of a Customized bake: once the bake time (and a sourdough starter) is answered, Create my recipe.
  const rebakeFinishes = quickRebake && tab==='custom' && !recipeGenerated && !!eatTime && customQuestionOnly
    && (customStarterStepId===null || (starterStateDescribed && starterLocationAnswered && starterMatureAnswered))
    && customOrganisationFlow.steps.every(step=>step.id===9||step.id===10||step.id===customStarterStepId||stepAnswered(step,customOrganisationFlow.highestStep,customOrganisationFlow.steps));
  const rebakeCreateButton = <button data-bh-forward data-rebake-generate type="button" style={NEXT_CTA} onClick={()=>{
    // The Starter page's planner shows its questions only: it neither reports a clash nor holds the sheet. A plan that is
    // not ready opens on the bake time, whose planner does both (round 113, p2 F1: the tap did nothing there). The sheet's
    // effect creates the recipe once the new week's plan is valid, or asks the clash.
    if(advancedStep!==9&&!scheduleCandidateValid)openSetupStep(9,true);
    setDecisionSheet('generate');}}>{customOrganisationFlow.generateLabel}</button>;
  // A clash opens the sheet; a plan the sheet cannot settle opens the full planner; otherwise the sheet's effect creates the recipe.
  const finishFromFineTune = () => {
    if(!customDecisionPending&&!scheduleCandidateValid&&!planSearching&&!planReplanPending){openSetupStep(9,true);setPlanDetail(true);return;}
    setDecisionSheet('generate');
  };
  const simpleSwipeRef = useStepSwipe(simpleOrganisationFlow,
    tab === 'simple' && activeTab === 'setup' && simpleFlow.activeId !== SIMPLE_LAST && simpleFlow.activeId !== 3);
  const customSwipeRef = useStepSwipe(customOrganisationFlow,
    tab === 'custom' && activeTab === 'setup' && customFlow.activeId !== 9 && customFlow.activeId !== 3);




  // Custom shows only what the baker (or their profile) chose: Simple's silent home oven and hand
  // kneading are working assumptions, not answers (14 Nov 2026).
  const ovenPicked = !!ovenType && (tab!=='custom' || confirmed('oven',ovenType));
  const mixerPicked = !!mixerType && (tab!=='custom' || confirmed('mixer',mixerType));
  // The same for the leavening: Simple never asks it. A sourdough style's starter is the style's own answer.
  const yeastPicked = !!yeastType && (tab!=='custom' || confirmed('yeast',yeastType) || yeastType==='sourdough');
  // A generated recipe's equipment is the "last bake" the next one starts from (see rememberLastEquipment).
  useEffect(() => {
    // Round 41 (2): what Adjust adopts from a Simple recipe is not a Custom choice to carry to the next bake.
    if (!recipeGenerated || !bakeType || adjustOpen) return;
    rememberLastEquipment({bakeType,oven:ovenPicked&&confirmed('oven',ovenType)?ovenType:null,mixer:mixerPicked&&confirmed('mixer',mixerType)?mixerType:null,
      yeast:yeastType&&yeastType!=='sourdough'&&confirmed('yeast',yeastType)?yeastType:null,
      /* never a rating's correction (round 129) */kitchenTemp:kitchenAnswered?rebakeApplied?.kitchenTemp??kitchenTemp:null,fridgeTemp:tab==='custom'?fridgeTemp:null,flour:flourChosen&&!archivedFlourNames.length&&!(styleKey&&STYLE_DEFAULT_BLENDS[styleKey])?flourBlend:null,
      preferment:tab==='custom'&&prefermentChosen&&prefTapped===prefermentType&&yeastType!=='sourdough'?prefermentType:null,
      prefermentUsed:tab==='custom'&&prefermentChosen&&yeastType!=='sourdough'?prefermentType:null});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recipeGenerated, bakeType, ovenType, mixerType, yeastType, confirmedSettings, kitchenTemp, fridgeTemp, flourChosen, flourBlend, tab, prefermentChosen, prefermentType, prefTapped, adjustOpen]);
  // Round 51 (1): why a card is preselected is a tag on that card while it is ticked (never a floating line); a tap on
  // the step makes it the baker's own choice, so the tag goes (two oven cards share 'pizza_oven'). The Kneading panel
  // no longer repeats the oven ("Previous" and the My bake bar reach it).
  const ovenCarryTag = ovenPicked && carriedEquip.oven && carriedEquip.oven === ovenType ? carryNote(fr, carriedEquip.ovenWhy ?? 'last') : null;
  const mixerCarryTag = mixerPicked && carriedEquip.mixer && carriedEquip.mixer === mixerType ? carryNote(fr, 'last') : null;
  const equipmentChoices = <>
    <h3 className="bh-section-title">{compactPiadina?(fr?'Cuisson à la poêle':'Pan cooking'):equipmentPanel==='oven'?(fr?'Four':'Oven'):(fr?'Pétrissage':'Kneading')}</h3>
    {(equipmentPanel==='oven'||compactPiadina) && <OvenPicker bakeType={bakeType ?? 'pizza'} styleKey={styleKey} selected={ovenPicked ? ovenType : null} construction={ovenConstruction} onConstructionChange={setOvenConstruction} selectedTag={ovenCarryTag} onSelect={value=>{setCarriedEquip(c=>({...c,oven:null}));setOvenType(value);confirmSetting('oven',value);}} />}
    {(equipmentPanel==='mixer'||compactPiadina) && <>
      {compactPiadina&&<h3 className="bh-section-title">{fr?'Pétrissage':'Kneading'}</h3>}
      {tab==='simple' ? <SimpleMixerPicker locale={locale} selected={mixerType} onSelect={value=>{if(value!==mixerType){setWaterMethod(value==='spiral'?'direct':'premelt');setSpiralIceConfirmed(false);}setCustomMixerCapacityG(undefined);setCarriedEquip(c=>({...c,mixer:null}));setMixerType(value);confirmSetting('mixer',value);}} styleKey={styleKey ?? undefined} selectedTag={mixerCarryTag} /> : <MixerPicker totalDoughG={numItems * itemWeight} locale={locale} selected={mixerPicked ? mixerType : null} onSelect={value=>{if(value!==mixerType){setWaterMethod(value==='spiral'?'direct':'premelt');setSpiralIceConfirmed(false);}setCustomMixerCapacityG(undefined);setCarriedEquip(c=>({...c,mixer:null}));setMixerType(value);confirmSetting('mixer',value);}} styleKey={styleKey ?? undefined} bakeType={bakeType ?? undefined} kitchenTemp={kitchenTemp} selectedTag={mixerCarryTag} />}
      {mixingBatchControl}
    </>}
  </>;

  // Pizza bakers choose whole pizzas, so the section is "Pizzas"; bread keeps its fillings.
  const mealNoun=bakeType==='pizza'?'Pizzas':fr?'Garnitures':'Fillings';
  // Values the baker has not chosen are named once, in a note under the summary
  // title, instead of a "suggested" tag repeated on every row.
  // Catalogue names are title-cased ("Levure Sèche Instantanée"); summaries read in sentence case.
  const sentenceCase = (value:string|null) => value ? value.replace(/(\s)(\p{Lu})(?=\p{Ll})/gu,(_m,space:string,letter:string)=>space+letter.toLowerCase()) : value;
  const reviewEquipment = [ovenType && sentenceCase(ovenDisplayName ?? ''),mixerType && sentenceCase(localName(MIXER_TYPES[mixerType]))].filter(Boolean).join(' · ');
  const reviewAmbient = reviewKitchen;
  const reviewLeavening = yeastType && !isUnleavened ? sentenceCase(localName(YEAST_TYPES[yeastType])) : null;
  const methodPicked = confirmed('method',prefermentType) || (prefermentType==='levain' && starterStateDescribed);
  const yeastOpen = !!yeastType && !isUnleavened && !(tab==='custom' && prefermentType==='levain') && !confirmed('yeast',yeastType);
  const equipmentOpen = (!!ovenType && !confirmed('oven',ovenType)) || (!!mixerType && !confirmed('mixer',mixerType));
  // Simple shows equipment, kitchen and leavening on one row (3).
  // What the stale card names: the one setting that changed, and a way to keep the old value.
  const staleChange = (()=>{
    const generic = {sentence: fr ? 'Vous avez modifié vos choix.' : 'You changed your choices.', undo: undefined as undefined | {label:string; run:()=>void}};
    if (!protocolStale || !generatedRecipeInputKey.current) return generic;
    let before: unknown[], now: unknown[];
    try { before = JSON.parse(generatedRecipeInputKey.current); now = JSON.parse(recipeInputKey); } catch { return generic; }
    const changed = now.map((v,i)=>JSON.stringify(v)!==JSON.stringify(before[i])?i:-1).filter(i=>i>=0);
    // Round 52 (7): the bake time alone: said, with a way to keep the bake the recipe was made for.
    if (!changed.length && pendingBakeTimeOnly && eatTime && acceptedPlan?.bakeAt) {
      const was = formatBakeDateTime(new Date(acceptedPlan.bakeAt), locale);
      return {sentence: fr ? `Vous avez modifié l’heure de cuisson : ${formatBakeDateTime(eatTime, locale)}.` : `You changed the bake time to ${formatBakeDateTime(eatTime, locale)}.`,
        undo: starterMovedOn() ? undefined : {label: fr ? `Garder ${was}` : `Keep ${was}`, run: keepAcceptedBakeTime}};
    }
    if (changed.length !== 1) return generic;
    const i = changed[0], old = before[i];
    const temp = (c:number) => `${displayTemp(c,units,fr?'fr':'en')}`;
    const named: Record<number, {what:(v:unknown)=>string; keep?:(v:unknown)=>{label:string; run:()=>void}}> = {
      2: {what: v => fr ? `la quantité : ${bakeQuantityLabel(Number(v),bakeType,styleKey,fr)}` : `the quantity to ${bakeQuantityLabel(Number(v),bakeType,styleKey,fr)}`,
          keep: v => ({label: fr ? `Garder ${bakeQuantityLabel(Number(v),bakeType,styleKey,fr)}` : `Keep ${bakeQuantityLabel(Number(v),bakeType,styleKey,fr)}`, run: () => setNumItems(Number(v))})},
      3: {what: v => fr ? `le poids par pièce : ${displayWeight(Math.round(Number(v)),units,locale)}` : `the weight per piece to ${displayWeight(Math.round(Number(v)),units,locale)}`,
          keep: v => ({label: fr ? `Garder ${displayWeight(Math.round(Number(v)),units,locale)}` : `Keep ${displayWeight(Math.round(Number(v)),units,locale)}`, run: () => setItemWeight(Number(v))})},
      5: {what: () => fr ? 'le four' : 'the oven'},
      7: {what: () => fr ? 'la méthode de pétrissage' : 'the mixing method'},
      10: {what: () => fr ? 'la levure' : 'the yeast'},
      11: {what: v => fr ? `la cuisine à ${temp(Number(v))}` : `the kitchen to ${temp(Number(v))}`,
          keep: v => ({label: fr ? `Garder ${temp(Number(v))}` : `Keep ${temp(Number(v))}`, run: () => setKitchenTemp(Number(v))})},
      13: {what: v => fr ? `le réfrigérateur à ${temp(Number(v))}` : `the fridge to ${temp(Number(v))}`,
          keep: v => ({label: fr ? `Garder ${temp(Number(v))}` : `Keep ${temp(Number(v))}`, run: () => setFridgeTemp(Number(v))})},
      19: {what: () => fr ? 'le préferment' : 'the preferment'},
    };
    // The two storages close the key (round 9, bug B).
    if (i >= now.length - 2) return {sentence: fr ? `Vous avez modifié l’endroit où ${prefermentType==='biga'?'la biga':'le poolish'} fermente.` : `You changed where the ${prefermentType==='biga'?'biga':'poolish'} ferments.`, undo: undefined};
    const entry = named[i];
    if (!entry) return generic;
    return {sentence: fr ? `Vous avez modifié ${entry.what(now[i])}.` : `You changed ${entry.what(now[i])}.`, undo: entry.keep && old !== null && old !== undefined ? entry.keep(old) : undefined};
  })();
  // Round 41 (3, owner): My bake in Simple shows only what the baker decided. Kneading, flour, yeast, preferment and
  // the fridge are Simple's assumptions and are never listed; the oven only when the baker chose it (their usual oven,
  // or changed for this bake). Kitchen temperature, bake time, busy times, quantity and style are always theirs.
  const simpleSuggestedRows = { '3': !(ovenType && confirmed('oven', ovenType)) };
  const simpleOvenReview = ovenType ? sentenceCase(ovenDisplayName ?? '') : null;
  const firstRecipeAction = new Date(Math.min(
    +startTime,
    ...(schedule?.availabilityActions ?? []).map(action=>+action.at),
    ...(prefStartTime ? [+prefStartTime] : []),
    // The starter's take-out step (round 13, item 7: Priya's pizza began its plan and Preparation at the refresh, 9:45pm,
    // after the 8:15pm take-out the guide shows first).
    // The starter's steps as the guide shows them: with a jar shared with another bake, the shared feed and the
    // jar's steps (round 20, item 4: the pizza's Preparation header said 11:15pm while its steps said 8:15pm).
    ...(yeastType==='sourdough' ? guideStarterEvents.filter(e=>!e.isPast && e.kind!=='last_fed' && e.kind!=='known_peak').map(e=>+starterStepShownTime(e)) : []),
  ));
  const firstStarterAction = yeastType==='sourdough' ? guideStarterEvents.find(e=>!e.isPast && +starterStepShownTime(e)===+firstRecipeAction && e.kind!=='last_fed' && e.kind!=='known_peak') : undefined;
  const firstRecipeActionLabel = (firstStarterAction ? starterActionLabelFor(firstStarterAction,guideStarterEvents,fr) : undefined) ?? (prefStartTime && +prefStartTime===+firstRecipeAction
    ? (prefermentType==='biga'?(fr?'Préparer la biga':'Make Biga'):(fr?'Préparer le poolish':'Make Poolish'))
    : (schedule?.availabilityActions ?? []).some(action=>action.id==='autolyse'&&+action.at===+firstRecipeAction) ? (tab==='simple'?(fr?'Mélangez farine et eau, repos 30 min':'Mix flour and water, rest 30 min'):(fr?'Autolyse puis pétrissage':'Autolyse, then mixing'))
    : +firstRecipeAction < +startTime ? (yeastType==='sourdough'?(fr?'Préparer le levain':'Build the levain'):(fr?'Préparer le préferment':'Make the preferment')) : (fr?'Pétrir la pâte':'Start Dough'));
  // Round 63 (item 1): one line under the bake time, once picked, says what the plan asks: when it starts, how many
  // times the baker is at the dough and for about how long, and that none falls at night when that is so. It READS the
  // plan the recipe will be made with (the schedule on screen, valid, nothing pending), never while the search runs or a
  // clash waits for an answer: then nothing shows.
  const handsOnPreview = (()=>{
    if(!collectingBakeTime||!eatTime||!schedule||isUnleavened||!scheduleCandidateValid||simpleDecisionPending||planSearching||planReplanPending||kitchenPending||simpleStarterPending||!starterPlanReady||!(+eatTime>Date.now()))return null;
    const steps:{id:string;at:Date;end?:Date}[]=[...(schedule.availabilityActions??[]).map(a=>({id:a.id,at:a.at,end:a.end})),
      ...(prefStartTime&&yeastType!=='sourdough'?[{id:'preferment',at:prefStartTime}]:[]),
      ...(yeastType==='sourdough'?guideStarterEvents.filter(e=>!e.isPast&&e.kind!=='last_fed'&&e.kind!=='known_peak').map(e=>({id:/fridge/.test(e.kind)?'starter-cold':'starter-feed',at:starterStepShownTime(e)})):[])];
    const summary=handsOnSummary(steps);
    if(!summary.first||!summary.moments)return null;
    const nightFree=nightHandsOn(steps as Parameters<typeof nightHandsOn>[0],blocks).length===0;
    // Round 65 (review 04): the latest hands-on step of an evening (from 9pm, the bake itself aside): "Fri until 11pm".
    const evening=(d:Date)=>{const h=d.getHours()+d.getMinutes()/60;return h>=21?h:-1;};
    const late=steps.filter(st=>st.id!=='bake'&&evening(new Date(st.at))>=0).sort((a,b)=>evening(new Date(b.at))-evening(new Date(a.at))||+a.at-+b.at)[0];
    const deepNight=steps.filter(st=>st.id!=='bake'&&(h=>h>23||h<6)(new Date(st.at).getHours()+new Date(st.at).getMinutes()/60)).map(st=>new Date(st.at)).sort((a,b)=>+a-+b);
    return {summary,nightFree,latestEvening:late?new Date(late.at):null,deepNight};
  })();
  // Round 63 (item 8), round 112 (A1): a bread's bake time is when it goes into the oven; one line says what that means:
  // in the oven, out, and when it can be cut. One line at 320 px, else it breaks between its phrases only.
  const breadReady = (()=>{
    if(!collectingBakeTime||!eatTime||bakeType!=='bread'||!styleKey||isUnleavened)return null;
    const times=breadTimes(styleKey,itemWeight,eatTime);
    if(!times)return null;
    const clock=(d:Date)=>d.toDateString()===eatTime.toDateString()?formatClock(d,locale):`${d.toLocaleDateString(fr?'fr-FR':enDateTag(),{weekday:'short'})} ${formatClock(d,locale)}`;
    // The day is said once: a loaf out after midnight names it there, not again on its slices.
    const slice=times.slice&&(times.slice.toDateString()===times.out.toDateString()?formatClock(times.slice,locale):clock(times.slice));
    const lines=breadLine(formatClock(eatTime,locale),clock(times.out),times.kind,slice,fr);
    return {spoken:lines[0].join(' · '),variants:lines.map(parts=><React.Fragment key={parts.join()}>{parts.map((part,i)=><React.Fragment key={part}>{i>0&&' '}<span style={{whiteSpace:'nowrap'}}>{part}{i<parts.length-1&&' ·'}</span></React.Fragment>)}</React.Fragment>)};
  })();
  // Round 47 (2): one line under Your plan's title says what to do first: shop, and when the plan's first hands-on step
  // is ("Today: shopping · first step Fri 6:00pm (feed the starter)"); within 3 h it is round 31's "Starts soon" line,
  // so there is one line, never two. Beyond 48 h the countdown reads in days. Gone once the plan has started.
  // A fridge removal the baker arranged for someone at home, for the Preparation summary.
  const coveredFridgeRemovalAt = (()=>{const at=blocks.find(block=>block.fridgeRemoval&&eatTime&&block.fridgeRemoval.bake===+eatTime)?.fridgeRemoval?.at;return at?new Date(at):undefined;})();
  // Another live bake in the same oven until after this one's preheat would start: the oven is already hot, so the
  // preheat is "Bring the oven back to 250 °C after the campagne" at the time it comes out, in the guide, the plan and
  // the calendar (20 Nov 2026 round 6, Thomas). Nothing with one bake (owner's rule B: no other bake, no other use).
  const sharedOven = (()=>{
    if(!recipeGenerated||!eatTime||!schedule)return null;
    const others=otherOvenUses();if(!others.length)return null;
    const shared=sharedOvenFor({preheatAt:+(schedule.preheatStart??eatTime),bakeAt:+eatTime,ovenType},others,fr);
    if(!shared)return null;
    const celsius=bakeType==='bread'&&styleKey?leanBreadBake(styleKey,itemWeight,ovenType??undefined,numItems)?.tempStaticC:undefined;
    return {...shared,title:ovenBackTitle(fr,shared.after,{celsius,max:bakeType==='pizza'&&(ovenType??'').startsWith('home_oven')},units)};
  })();
  // Every remaining hands-on step, as calendar events with an alert at their time.
  function restOfBallsAt():Date|null {
    if(bakeType!=='pizza'||!styleKey||!eatTime||!schedule?.coldRetard2Start||!schedule.coldRetard2End)return null;
    const wait=waitingBalls({exit:+schedule.coldRetard2End,plannedExit:schedule.recorded?+schedule.recorded.plannedOut:undefined,bake:+schedule.bakeStart,bakeEnd:recipeBakeEnd?+recipeBakeEnd:null,maxH:ballsMaxH()});
    // Round 113 (R2): once the take-out is ticked, the split is what the baker did (the guide reads the same record).
    const kept=wait?guideClock?.tickedAt?.[ballsRestKey(+schedule.coldRetard2End)]:undefined;
    const stagger=kept!==undefined?(kept>0?kept:null):wait?.staggerMin;
    return stagger!=null?new Date(ballsRestAt(+schedule.coldRetard2End,stagger)):null;
  }
  function planCalendarEvents(from:number):PlanCalendarEvent[] {
    const singleLoaf=bakeType==='bread'&&numItems===1;
    const panStyle=!!styleKey&&isPanPizzaStyle(styleKey);
    // Only key steps, one alert each (see planCalendar.ts).
    const events:PlanCalendarEvent[]=keyPlanEvents(schedule?.availabilityActions??[],fr,{singleLoaf,panStyle,from,tray:styleKey==='focaccia',batches:schedule?.mixingBatches??1,clock:d=>formatClock(d,locale)})
      .map(event=>sharedOven&&event.key==='preheat'?{...event,at:new Date(sharedOven.at),label:sharedOven.title}:event)
      // The preheat lasts until the bake, as the plan's preheat does (round 23, item 12: the .ics event lasted 10 min).
      .map(event=>event.key==='preheat'&&eatTime&&+eatTime>+event.at?{...event,end:new Date(+eatTime)}:event).filter(event=>event.key==='mix'||+event.at>=from); // a mix under way keeps its own start (round 117, W1)
    if(prefStartTime&&+prefStartTime>=from&&yeastType!=='sourdough')events.push({key:'preferment',at:prefStartTime,label:prefermentType==='biga'?(fr?'Préparer la biga':'Make Biga'):(fr?'Préparer le poolish':'Make Poolish')});
    // Round 113 (p4 F1): the second half of the balls, as the guide's own step (`waitingBalls`).
    const rest=restOfBallsAt();
    if(rest&&+rest>=from)events.push({key:BALLS_REST_ID,at:rest,label:ballsRestTitle(fr)});
    if(schedule?.chill&&schedule.chill.to>=from&&schedule.chill.to<+schedule.bakeStart)events.push({key:'chill-out',at:new Date(schedule.chill.to),label:chillOutTitle(fr)});
    if(yeastType==='sourdough'){
      const counts:Record<string,number>={};
      for(const event of guideStarterEvents){
        if(event.isPast||event.kind==='last_fed'||event.kind==='known_peak'||+event.time<from)continue;
        const label=starterActionLabelFor(event,guideStarterEvents,fr);
        if(!label)continue;
        counts[event.kind]=(counts[event.kind]??0)+1;
        events.push({key:`starter-${event.kind}-${counts[event.kind]}`,at:starterStepShownTime(event),label,alertBeforeMin:event.kind==='fridge_out'?10:0});
      }
    }
    return events;
  }
  // The journal entry is the bake's identity; it survives the bake time moving.
  const planCalendarId = eatTime ? (currentJournalId() ?? calendarBakeId(styleKey,eatTime)) : null;
  const bakeCalendarLabel = fr?'Enfourner':'Bake';
  function addPlanToCalendar() {
    if(!eatTime||!planCalendarId)return;
    const events=planCalendarEvents(Date.now()-60000);
    const title=bakeName||bakeAutoTitle;
    const previous=readExportedSteps(planCalendarId);
    downloadPlanCalendar(buildPlanCalendar({title,events,bakeAt:eatTime,bakeEnd:recipeBakeEnd,bakeLabel:bakeCalendarLabel,bakeId:planCalendarId,previous}),'baker-hub-plan.ics');
    writeExportedSteps(planCalendarId,exportedSteps(events,eatTime,bakeCalendarLabel));
    setCalendarExports(v=>v+1);
  }
  // Key steps after the first one, for the recipe's plan (the calendar's list).
  // Several pizzas one at a time keep the oven busy: the plan's last line says until when (18 Nov 2026 retention round 3).
  const recipeBakeEnd = (()=>{if(!eatTime||bakeType!=='pizza')return null;const end=bakeEndAt(+eatTime,ovenBusyMinutes(bakeType,styleKey,pizzasBaked,ovenType));return end?new Date(end):null;})();
  // Round 64 (owner): a bread's Key times end on when it can be sliced (the guide's bake time for the piece and the low
  // end of its cooling, `breadTimes`: the bake-time question's own figure).
  // Round 65 (style pilot): a pizza bake's answer, when the first pizza comes out (the bake time plus one pizza's oven
  // minutes, `minutesPerPizza`), on the 5-minute grid.
  const pizzaEatAt = eatTime&&bakeType==='pizza'&&!isUnleavened ? new Date(Math.ceil((+eatTime+(trayBakeMinutes(styleKey,ovenType)??minutesPerPizza(ovenType))*60000)/300000)*300000) : null;
  /** Balls already shaped can still be pressed together and rounded again: four hours of rest ahead, never a dough in its pan. */
  const canReshape = bakeType==='pizza'&&styleKey!=='pan'&&styleKey!=='roman'&&!!eatTime&&(()=>{try{return +eatTime-Date.now()>=4*3600000;}catch{return false;}})();
  const ballsShaped = (()=>{const at=schedule?.divideBallTime?+schedule.divideBallTime:NaN;try{return doughIsMixed&&(guideClock?.tickedAt?.[String(at)]!==undefined||Date.now()>at+3600000);}catch{return false;}})();
  // Round 125 (Tom: "About 13 in" for 8.8 oz and for 5.9 oz balls): a weight that is not the size's own opens to its own size.
  const ballDiameter = (()=>{if(!pizzaDiameter||!styleKey||isPanPizzaStyle(styleKey))return pizzaDiameter;const own=pizzaWeightFromTable(styleKey,pizzaDiameter,pizzaCorn);
    return own>0&&Math.abs(itemWeight/own-1)>.04?Math.max(18,Math.min(45,Math.round(pizzaDiameter*Math.sqrt(itemWeight/own)))):pizzaDiameter;})();
  // Round 70 (3): one oven, one pizza at a time: the last pizza out, as the guide's pace line gives it (`lastPizzaOut`).
  const pizzaLastAt = pizzaEatAt&&eatTime&&pizzasBaked>1 ? new Date(Math.round((+eatTime+pizzasBaked*(trayBakeMinutes(styleKey,ovenType)??finishMinutesPerPizza(ovenType))*60000)/300000)*300000) : null;
  // Round 72 (9): when a bake at another time is eaten, for the clash sheet's options: a bread's slice time, a party's last pizza.
  const servedAtFor = (bakeMs:number):string|null => {
    if(isUnleavened||!styleKey)return null;
    if(bakeType==='bread'){
      const times=breadTimes(styleKey,itemWeight,new Date(bakeMs));
      if(times?.kind==='nextDay')return sliceWords('nextDay',null,fr);
      return times?.slice?`${fr?'tranches':'Slice'} ~${formatClock(times.slice,locale)}`:null;
    }
    if(bakeType==='pizza'&&numItems>1)return `${fr?'dernière':'last'} ~${formatClock(new Date(Math.round((bakeMs+numItems*finishMinutesPerPizza(ovenType)*60000)/300000)*300000),locale)}`;
    return null;
  };
  // The busy-clash sheet's options say a large party's last pizza only (from 6, round 27's party size); the oven sheet says both.
  const partyServedAt = (bakeMs:number) => bakeType==='pizza'&&numItems>=6?servedAtFor(bakeMs):null;
  const breadServing = (()=>{
    if(!eatTime||bakeType!=='bread'||!styleKey||isUnleavened)return null;
    return breadTimes(styleKey,itemWeight,eatTime);
  })();
  const breadReadyAt = breadServing?.slice??null;
  // Round 70 (4): a Dutch oven bakes one loaf at a time: the last loaf's slice time, its load later by `nextLoadMinutes`.
  const breadLastReadyAt = (()=>{
    if(!breadReadyAt||!styleKey)return null;
    const next=nextLoadMinutes(styleKey,itemWeight,ovenType,numItems);
    return next?fiveUp(+breadReadyAt+(breadOvenLoads(styleKey,ovenType,numItems)-1)*next*60000):null;
  })();
  const coveredAt=new Set(blocks.flatMap(block=>[...(block.coveredActions??[]).map(action=>action.at),...(block.fridgeRemoval?[block.fridgeRemoval.at]:[])]));
  // Round 61e (item 3): a covered step stays covered when its time moves within the same busy time (stepCovered, the
  // rule findAvailabilityConflicts applies); a starter row's key names the step its cover carries ('starter-cold'/'-feed').
  const coveredRow=(key:string,at:Date)=>coveredAt.has(+at)||stepCovered(blocks,{id:key.startsWith('starter-')?(/^starter-fridge/.test(key)?'starter-cold':'starter-feed'):key,at});
  // Round 75 (1): the folds Key times opens in place. A dough mixed in batches folds each batch at the engine's own minute
  // (every batch's folds, unrounded); one batch keeps its folds on the quarter hour, as its row.
  const recipeFoldTimes=(()=>{
    const acts=(schedule?.availabilityActions??[]).filter(a=>/^fold-\d+(?:-batch-\d+)?$/.test(a.id));
    const batched=(schedule?.mixingBatches??1)>1&&acts.some(a=>/-batch-/.test(a.id));
    return acts.filter(a=>batched||/^fold-\d+$/.test(a.id)).map(a=>({id:a.id,at:batched?new Date(a.at):roundToQuarter(a.at)})).sort((a,b)=>+a.at-+b.at);
  })();
  const ownTicked=recipeGenerated&&schedule?ownFridgeTimes(schedule,guideClock?.tickedAt):null;
  const recipePlanSteps = (()=>{
    if(!recipeGenerated||!eatTime||!schedule)return [];
    // Round 117 (W1): the whole plan, as the bake line of Preparation reads it (barLineModel), never from the clock: during
    // the mix its row read a minute ago ("7:15pm", "7:30pm", "7:45pm" for a 6:45pm autolyse) and a feed left the list once the mix began.
    // The first row is the mix whenever no preferment or starter step leads: never listed twice (round 20).
    const startRowIsMix=!firstStarterAction&&!(prefStartTime&&+prefStartTime===+firstRecipeAction);
    const events=planCalendarEvents(+firstRecipeAction-60000);
    // Round 70 (5): a levain dough's autolyse row says when the starter goes in, the time the ready band is judged at.
    const levainMixLabel=(e:{key?:string;label:string;at:Date|number})=>yeastType==='sourdough'&&e.key==='mix'&&/autolyse/i.test(e.label)&&+startTime>+e.at
      ?(fr?`Farine + eau · levain à ${formatClock(roundToQuarter(startTime),locale)}`:`Flour + water · ${formatClock(roundToQuarter(startTime),locale)} starter`):e.label;
    const steps=events.filter(e=>+e.at>+firstRecipeAction&&+e.at<+eatTime&&!(startRowIsMix&&e.key==='mix')).sort((a,b)=>+a.at-+b.at).map(e=>({key:e.key??String(+e.at),at:new Date(e.at),label:levainMixLabel(e),busy:e.key!==BALLS_REST_ID&&planRowBusy(e.key??'',e.at)}))
      // Round 152 (Amélie): a fridge step ticked at another time reads that time here too, as in the guide and on the strip.
      .map(row=>{const was=ownTicked?.chilled.get(+row.at);return was===undefined?row:{...row,at:new Date(was),busy:false};}).sort((a,b)=>+a.at-+b.at);
    // Round 13 (item 7): a night step is named once, in the night line (entryNightView), not again on its row.
    return steps;
  })();
  // Round 48 (5): why a first step comes days before the bake. A starter fridge spell of a day or more after it: "Feed now,
  // then the starter rests in the fridge until Fri 9:15pm, so it is ready for Start Dough Sat 7:00am."; else a wait of a
  // day or more after the first step: "Then nothing to do until Fri 9:15pm (Take starter out of the fridge)."
  function firstStepReason():string|null {
    const first=+firstRecipeAction;if(!Number.isFinite(first)||!startTime||!eatTime||+eatTime-first<48*3600000)return null;
    const dayOf=(d:Date)=>formatPlanTime(d,locale);
    if(yeastType==='sourdough'){
      const spell=(()=>{const evs=[...starterEvents].sort((a,b)=>+a.time-+b.time);
        for(let i=0;i<evs.length;i++){const e=evs[i];if(e.kind!=='fridge_in'||+e.time<first-60000)continue;
          const out=evs.slice(i+1).find(x=>x.kind==='fridge_out');if(out&&+out.time-+e.time>=24*3600000&&+out.time<=+startTime)return {out:new Date(out.time)};}
        return null;})();
      if(spell){const lead=firstRecipeActionLabel&&/feed|rafra/i.test(firstRecipeActionLabel)?(fr?'Rafraîchissez maintenant':'Feed now'):(fr?'Cette étape maintenant':'This step now');
        return fr?`${lead}, puis le levain repose au frigo jusqu’à ${dayOf(spell.out)}, pour être prêt au pétrissage ${dayOf(startTime)}.`
          :`${lead}, then the starter rests in the fridge until ${dayOf(spell.out)}, so it is ready for Start Dough ${dayOf(startTime)}.`;}
    }
    const rows=recipePlanSteps.filter(r=>+r.at>first);
    let prev=first;
    for(const r of rows){if(+r.at-prev>=24*3600000)return fr?`Ensuite, rien à faire avant ${dayOf(r.at)} (${r.label.charAt(0).toLowerCase()+r.label.slice(1)}).`:`Then nothing to do until ${dayOf(r.at)} (${r.label}).`;prev=+r.at;}
    return null;
  }
  // Round 76 (owner, 18 Dec): the shopping time cue, which stays for the whole bake: "Shop by Thu evening" before the
  // shopping deadline (round 48–65's deadline words, unchanged), "Check ingredients" from then until preparation begins
  // (it replaces round 48's starts-soon sentence with its flour, salt and yeast check, which Start Dough's "in 1 h 30"
  // already says), then none. Round 83: the cue is the time part of the Shopping list row's status (`shoppingStatus`,
  // the Recipe's errand row and "Your bake"), the wordings fullest first; the starter lines stay under Key times.
  const planCue=(()=>{
    if(!recipeGenerated||protocolStale||!eatTime||!schedule)return null;
    const first=+firstRecipeAction,now=executionClock;
    if(!Number.isFinite(first)||now>=+(recipeBakeEnd??eatTime))return null;
    const style={margin:'0 0 6px',fontSize:15,lineHeight:1.4,color:'var(--char)'} as const;
    type Cue={state:'shop'|'check'|'begun';cues:string[];lines:React.ReactNode};
    // Preparation has begun: the first planned step's time has come, or something is recorded or ticked.
    const begun=first<=now||!!mixExecution||!!execution||shownFeedRecords.length>0||!!guideClock?.done?.length;
    if(begun)return {state:'begun',cues:[],lines:null} as Cue;
    const aheadH=(first-now)/3600000;
    const at=roundToQuarter(new Date(first));
    if(aheadH<=3){
      // Round 48 (5): a first step days before the bake says why it is now: "Feed now, then the starter rests in the
      // fridge until Fri 9:15pm, so it is ready for Start Dough Sat 7:00am." (else the long wait after it).
      const why=firstStepReason();
      return {state:'check',cues:[fr?'Vérifier les ingrédients':'Check ingredients'],lines:why?<p data-plan-cue-why style={{...style,color:'var(--ash)'}}>{why}</p>:null} as Cue;
    }
    // Round 48 (5): a day and a reason; round 50 (6, owner): in words. "Shop by Monday evening" / « d’ici lundi soir »;
    // "Shop today" when that evening is today; the first step later today: "Shop by 2:30pm". More than a week away, the
    // days carry their date ("Mon 14 Dec").
    const firstDay=new Date(at);firstDay.setHours(0,0,0,0);
    const today=new Date(now);today.setHours(0,0,0,0);
    const daysAhead=Math.round((+firstDay-+today)/86400000);
    const dated=+at-now>7*86400000;
    // Round 55 (Bangkok: a counter starter from Saturday to a Wednesday feed, nothing said): when the first step is more
    // than a day and a half away, one line on keeping the starter until then.
    const keep=yeastType==='sourdough'&&starterLocation==='rt'&&aheadH>36
      ?<p data-starter-until style={{...style,color:'var(--ash)'}}>{fr?`D’ici ${at.toLocaleDateString('fr-FR',{weekday:'long'})} : rafraîchissez votre levain chaque jour, ou gardez-le au frigo.`:`Until ${at.toLocaleDateString(enDateTag(),{weekday:'long'})}: feed your starter daily, or keep it in the fridge.`}</p>:null;
    // Round 65 (owner): the line goes when the plan's first row is a starter step (that row says it).
    const cue=(cues:string[]):Cue=>({state:'shop',cues,lines:keep&&!firstStarterAction?keep:null});
    // Round 65 (P9): the first step later today gives the shops a time ("Shop by 2:30pm" / « d’ici 14h30 »).
    if(daysAhead<=0){const by=formatClock(at,locale);return cue([fr?`d’ici ${by}`:`Shop by ${by}`]);}
    // Round 52 (P2, Edinburgh: "Shop today" at 9:17pm on a Saturday): from 8pm the shops are for tomorrow morning.
    // Round 133 (Aisha: "Shop tomorrow morning" for a dough that starts at 7:00am): an early start is before the shops.
    if(daysAhead===1&&new Date(now).getHours()>=20&&at.getHours()<10){const by=formatClock(at,locale);return cue([fr?`d’ici demain ${by}`:`Shop by ${by} tomorrow`,fr?`d’ici ${by}`:`Shop by ${by}`]);}
    if(daysAhead===1&&new Date(now).getHours()>=20)return cue([fr?'demain matin':'Shop tomorrow morning']);
    if(daysAhead===1)return cue([fr?'aujourd’hui':'Shop today']);
    const eve=new Date(+firstDay-86400000);
    const long=fr?eve.toLocaleDateString('fr-FR',dated?{weekday:'long',day:'numeric',month:'short'}:{weekday:'long'}):null;
    const short=dated?dayMonth(eve,locale):eve.toLocaleDateString(fr?'fr-FR':enDateTag(),{weekday:'short'});
    return cue(fr?[`d’ici ${long} soir`,`d’ici ${short} soir`,`d’ici ${short}`]:[`Shop by ${short} evening`,`By ${short} evening`,`By ${short}`]);
  })();
  // Round 83: under Key times only the starter lines remain (the shopping link moved to the errand rows above).
  const planCueView=planCue?.lines??null;
  // The busy tag of a plan row, one rule (E1, `busyHit`) for every row (round 23, item 2: the plan's FIRST row, Priya's
  // starter take-out at 11:15pm inside her night, is drawn apart from the steps and had no tag).
  function planRowBusy(key:string,at:Date):boolean {return planRowBusyLabel(key,at)!==null;}
  /** The busy time a plan row's step falls in (its label), or null; the Recipe's Key times name it (round 65). */
  function planRowBusyLabel(key:string,at:Date):string|null {
    // Round 37 (B.md 3.4): a starter step is never judged against another bake's hands-on time (round 28, B1), so it
    // carries no busy tag for it ("Last feed before mixing · during a busy time" beside the pizza's folds).
    const judged=key.startsWith('starter')?starterBusyBlocks(blocks):blocks;
    const hit=judged.find(block=>busyHit({id:key,at},+block.from,+block.to));
    if(!hit||(entryNight&&coveredRow(key,at)&&blocks.some(block=>isNightBlock(block)&&busyHit({id:key,at},+block.from,+block.to))))return null;
    return hit.label??'';
  }
  // The first row's step: its own key (a starter step's, the preferment, the mix), as the calendar names it.
  const recipeStartBusyKey=(()=>{
    if(!recipeGenerated||!eatTime||!schedule)return null;
    const atStart=planCalendarEvents(+firstRecipeAction-60000).filter(e=>+e.at===+firstRecipeAction);
    const keys=atStart.length?atStart.map(e=>e.key??''):[+startTime===+firstRecipeAction?'mix':''];
    return keys.find(key=>planRowBusy(key,firstRecipeAction))??null;
  })();
  const recipeStartBusy=recipeStartBusyKey!==null;
  // Round 65 (testers: "no oven anywhere on the Recipe", "no line saying sleep and work are kept free"): one quiet line
  // under the summary, only what is true: the oven, and the busy times the plan keeps clear when none of its steps falls
  // in them ("Home oven · nothing during your sleep or work" / « Four de cuisine · rien pendant la nuit ni au travail »).
  const recipeGuardLine=(()=>{
    if(!recipeGenerated||!eatTime||!schedule||!ovenType||isUnleavened)return null;
    // Round 71 (7): the oven only when the baker chose it; else the busy-time part alone, or nothing.
    const oven=ovenExplicit?(isStandardOven(ovenType)?(fr?'Four de cuisine':'Home oven'):sentenceCase(ovenDisplayName??'')):null;
    const future=blocks.filter(block=>+block.to>Date.now());
    const anyBusy=recipeStartBusy||recipePlanSteps.some(step=>step.busy);
    if(anyBusy||!future.length)return oven||null;
    const sleep=future.some(block=>busyKind(block.label??'')==='sleep'),work=future.some(block=>busyKind(block.label??'')==='weekday');
    const other=future.some(block=>!['sleep','weekday'].includes(busyKind(block.label??'')));
    const guard=other?(fr?'rien pendant vos indisponibilités':'nothing during your busy times')
      :sleep&&work?(fr?'rien pendant la nuit ni au travail':'nothing during your sleep or work')
      :sleep?(fr?'rien pendant la nuit':'nothing during your sleep'):(fr?'rien au travail':'nothing during work');
    return oven?`${oven} · ${guard}`:guard.charAt(0).toUpperCase()+guard.slice(1);
  })();
  // Preparation runs the Recipe's busy check (recipePlanSteps' "during a busy time") once a recorded fact
  // (a feed, the preferment, the mix) has moved the plan without the clash sheet: a step still to come in a
  // busy period the baker has not agreed to cover is the one clash line (18 Nov 2026 retention).
  // Round 150 (Sven, Amélie: in the fridge at 10:45pm, and "12:15am now falls in your night" stayed on every page): a step done is no clash.
  const stepTicked=(at:Date)=>Object.keys(guideClock?.tickedAt??{}).some(key=>Math.abs(Number(key)-+at)<=60000);
  const preparationBusy=(starterFeedRecords.length>0||!!execution||!!mixExecution)&&(recipePlanSteps.some(step=>step.busy&&+step.at>Date.now()&&!stepTicked(step.at)&&!coveredRow(step.key,step.at))||(recipeStartBusy&&+firstRecipeAction>Date.now()&&!coveredRow(recipeStartBusyKey??'',firstRecipeAction)));
  // The clash line names the step and why (round 20): "Dough into the fridge at 11:15pm now falls in your night."
  // The generic sentence is left for a remaining plan the dough's yeast no longer fits.
  const planClashText=(()=>{
    const startRow=recipeStartBusy&&+firstRecipeAction>Date.now()&&!coveredRow(recipeStartBusyKey??'',firstRecipeAction)?{key:recipeStartBusyKey??'',at:firstRecipeAction,label:firstRecipeActionLabel}:undefined;
    const step=startRow??recipePlanSteps.find(row=>row.busy&&+row.at>Date.now()&&!stepTicked(row.at)&&!coveredRow(row.key,row.at));
    if(!step){
      // Round 110 (1.3): what happens and the one thing to do (the line read "The rest of the plan no longer suits the
      // yeast in the dough." whatever the reason). The yeast in the bowl against what the plan on screen calls for
      // (`recordedYeastFits`, the recorded-mix check): more than the plan needs, the dough is ready before the bake;
      // less, after it. Adjust timing, beside the line, moves the bake.
      // Round 113 (R5): the sentence is the rule's (`doughAdvice`): never "bake earlier", none while the page itself says
      // the balls are still good at the bake.
      if(!schedule||!eatTime)return null;
      let verdict:'ok'|'early'|'late'|'none'='none';
      try{verdict=doughVerdict(schedule,startTime,mixExecution?.recipe??planExecution?.recipe);if(verdict==='ok'&&executionClash&&!firstRiseKept(plannedRise(remaining?.before?.mix),schedule))verdict='late';}catch{}
      const wait=bakeType==='pizza'&&schedule.coldRetard2End?waitingBalls({exit:+schedule.coldRetard2End,plannedExit:schedule.recorded?+schedule.recorded.plannedOut:undefined,bake:+eatTime,bakeEnd:null,maxH:ballsMaxH()}):null;
      const base=remaining?.base?.bake;
      if(recordedMixAt!==undefined&&verdict==='ok')return null;
      // Round 152 (Tomás, twice: dinner moved to 9:00pm, accepted, then "no longer fit before the bake: move the bake later" with
      // only the oven left; Amélie, 1 h earlier, the mix answered on the way): the editor judged that move and said what it does.
      if(remainingNow&&remaining?.mixed&&(recordedMixAt===undefined||verdict==='none'&&base!==undefined&&base!==+eatTime))return null;
      if(shapingNote)return null; // round 118: the shaping's own line says it
      // Round 148 (Maya: "ready before the bake time" over "freshly shaped, they stretch from 8:45pm"): balls formed just now follow their own line.
      if(bakeType==='pizza'&&Object.keys(guideClock?.tickedAt??{}).some(key=>key.startsWith('shapednow:')))return null;
      if(chillNow||remainingNow&&remaining?.backLead!==undefined)return null; // round 125 (Somchai): the balls go back in the fridge, as this plan says
      return doughAdvice({verdict:recordedMixAt===undefined||verdict==='ok'?'none':verdict,moved:base===undefined||base===+eatTime?null:+eatTime<base?'earlier':'later',ballsGoodUntil:wait?.useBy??null,bake:+eatTime},fr);
    }
    const night=blocks.some(block=>isNightBlock(block)&&busyHit({id:step.key,at:step.at},+block.from,+block.to));
    const when=formatClock(step.at,locale);
    // Round 156 (Priyanka: "Flour + water · 4:45am starter at 4:10am now falls"): a key time's short label carries a time of its own.
    const name=/\d(?::\d|h\d|am|pm)/.test(step.label)?(fr?'Pétrir la pâte':'Start Dough'):step.label;
    return fr?`${name} à ${when} tombe maintenant ${night?'pendant votre nuit':'pendant une indisponibilité'}.`
      :`${name} at ${when} now falls ${night?'in your night':'in a busy time'}.`;
  })();
  // A plan already in the calendar whose steps have since moved (any step, not only
  // Start Dough or the bake): the card says so once, where the button is.
  const calendarOutdated = (()=>{
    void calendarExports;
    if(!recipeGenerated||!eatTime||!planCalendarId||!hasExportedPlan(planCalendarId))return false;
    const now=Date.now();
    const sent=readExportedSteps(planCalendarId);
    const current=exportedSteps(planCalendarEvents(now-60000),eatTime,bakeCalendarLabel);
    for(const [key,step] of Object.entries(current)) if(sent[key]?.at!==step.at) return true;
    for(const [key,step] of Object.entries(sent)) if(!current[key]&&step.at>now) return true;
    return false;
  })();
  // Yeast is named only when it changes by a tenth or more: a few hundredths of a gram
  // are inside what a kitchen scale reads and what the dough notices.
  const yeastChangeMatters=(from:number,to:number)=>from>0&&Math.abs(to-from)/from>=0.1;
  // Grams of two yeast types are never compared (round 8, S7): after a yeast change the line names the new yeast and its amount.
  // With a poolish or biga the amount is all the yeast weighed, the preferment's and the final dough's
  // (recipeYeastTotal): said as the total (round 9, bug C: it was called the preferment's).
  const yeastChangeLine=(from:number,to:number,typeChanged=false)=>{const inPref=prefermentType==='poolish'||prefermentType==='biga';
    if(typeChanged){const name=(localName(YEAST_TYPES[yeastType ?? 'instant'])??'').toLowerCase();return fr?`Levure${inPref?' au total':''} : ${formatYeastDose(to,locale)} de ${name}.`:`${inPref?'Total yeast':'Yeast'} now ${formatYeastDose(to,locale)} ${name}.`;}
    return fr?`Levure${inPref?' au total':''} : ${formatYeastDose(to,locale)} (au lieu de ${formatYeastDose(from,locale)}).`:`${inPref?'Total yeast':'Yeast'} now ${formatYeastDose(to,locale)} (was ${formatYeastDose(from,locale)}).`;};
  // Round 47 (2): a countdown beyond 48 h reads in days ("in 5 days 16 h" / « dans 5 j 16 h »), never "in 136 h".
  const countdownHours=(h:number)=>h>48?formatCountdown(h,locale):bakerHours(h);
  // Round 60 (d, FB gap 1 "why did it fail"): a yeast amount typed in Fine-tune that no plan holds is not applied; the Recipe
  // said nothing and showed the calculated amount (0.17 % typed, 0.45 % in the recipe). Fine-tune's verdict stays as one
  // line in the Recipe's note: what was typed, why it does not fit, and the amount the recipe uses.
  // Round 60 (d): Maestro reads the flour's own water range and a typed yeast amount beside the calculated one.
  const maestroFactsLine=(()=>{
    if(!yeastType||yeastType==='sourdough')return maestroBakerFacts({flourName:(flourBlend as {brandProduct?:string}|null)?.brandProduct,hydrationPct:recipe?.hydration??null});
    const conv=YEAST_TYPES[yeastType]?.conversion??1;
    const typed=yeastPctOverride!==undefined?yeastPctOverride*conv:yeastEntryIssue?.shownPct;
    return maestroBakerFacts({flourName:(flourBlend as {brandProduct?:string}|null)?.brandProduct,hydrationPct:recipe?.hydration??null,
      yeast:typed!==undefined?{typedPct:Math.round(typed*1000)/1000,calculatedPct:calcYeast?.idyPct!==undefined?calcYeast.idyPct*conv:null,applied:yeastPctOverride!==undefined,name:yeastType}:null});
  })()||undefined;
  const entryVerdictNote=(()=>{
    const issue=yeastEntryIssue&&eatTime&&yeastEntryIssue.bakeAt===+eatTime&&yeastPctOverride===undefined&&yeastType&&yeastType!=='sourdough'?yeastEntryIssue:null;
    const used=recipe?.yeast?.convertedPct;
    if(!issue||used===undefined||issue.check.reason==='max')return null;
    const p=bakerPct(issue.shownPct,fr),c=issue.check;
    const why=c.reason==='time'
      ?(fr?`${p} ${c.neededH===null?'demande plus de 96 h':`demande environ ${bakerHours(c.neededH)}`} ; votre cuisson est dans ${countdownHours(c.availableH)}.`:`${p} ${c.neededH===null?'needs more than 96 h':`needs about ${bakerHours(c.neededH)}`}; your bake is in ${countdownHours(c.availableH)}.`)
      :c.reason==='busy'?(fr?`Avec ${p}, chaque planning empiète sur vos moments occupés.`:`With ${p}, every plan runs into your busy times.`)
      :c.reason==='fast'?(fr?`Avec ${p}, la pâte lève trop vite pour ses étapes.`:`With ${p}, the dough rises too fast for its steps.`)
      :(fr?`Avec ${p}, aucun planning ne tient avant votre cuisson.`:`With ${p}, no plan fits before your bake.`);
    return `${why} ${fr?`Cette recette utilise la dose calculée, ${bakerPct(used,fr)}.`:`This recipe uses the calculated ${bakerPct(used,fr)}.`}`;
  })();
  // Only a plan already sent to the calendar needs sending again.
  const planCalendarLine=<span data-plan-calendar style={{display:'flex',flexWrap:'wrap',alignItems:'center',columnGap:12,color:'var(--ash)'}}>{fr?'Votre agenda a les anciens horaires.':'Your calendar has the old times.'}<button type="button" className="bh-back-action" style={{minHeight:44}} onClick={addPlanToCalendar}>{fr?'Mettre à jour l’agenda':'Update calendar'}</button></span>;
  // Round 47 (3): the plan on screen as the change line compares it: its hands-on steps, the bake, the yeast weighed and
  // the fridge length. While the plan is settled (a generated recipe, no edit, replan or sheet under way) it is also
  // the plan the baker has, kept in `acceptedSnapRef` until a change begins (then frozen in `changeBase`).
  const currentPlanSnap:PlanSnapshot|null=recipeGenerated&&eatTime&&schedule?{
    steps:[{key:(prefStartTime&&+prefStartTime===+firstRecipeAction?'preferment':+startTime===+firstRecipeAction?'mix':'start'),label:firstRecipeActionLabel??'',at:+firstRecipeAction},...recipePlanSteps.map(step=>({key:step.key,label:step.label,at:+step.at}))],
    flourStrength,basis:JSON.stringify([kitchenTemp,fridgeTemp,mixerType,numItems,itemWeight,prefermentType,prefGoesInFridge,yeastPctOverride,fridgeTimeH,blocks.map(b=>[+b.from,+b.to])]),
    bake:+eatTime,yeastG:recipeYeastTotal(recipe),yeastTotal:prefermentType==='poolish'||prefermentType==='biga',fridgeH:schedule.totalColdHours,
    ...((rec=>rec?.stated&&!rec.started?{statedMix:{from:rec.actualAt,to:rec.actualAt+Math.round((schedule.mixingDurationH??0)*3600000)}}:{})(mixExecution??(execution?.method==='none'?execution:undefined))),
    ...(recipe?.preferment&&(prefermentType==='poolish'||prefermentType==='biga')?(()=>{const d=stageYeastDoses([recipe.preferment.prefYeastGrams,recipe.preferment.finalYeastGrams??0],locale);return {yeastStages:{pref:d.parts[0],final:d.parts[1],name:prefermentType}};})():{})}:null;
  const planSettled=recipeGenerated&&!protocolStale&&!planEdit&&!replanReturn&&!weekdayHost&&!planReplanPending&&!decisionSheet&&['recipe','shopping','protocol','service'].includes(destination);
  // Round 103: the settled plan of an entered amount is the accepted one: its knead and shape are saved with the entry.
  // A plan derived afresh in place of a saved one (an input changed, a time recorded off plan) is said by the existing
  // "Plan updated" line when no other path has said it. Declared before the snapshot effect: the base is the plan the
  // baker had.
  // Every render, as the snapshot effect below (it reads refs); each write is guarded, so it settles in one pass.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(()=>{
    if(!planSettled||planRegenPending.current||isRestoringRef.current)return;
    if(acceptedEntryKeyNow===null){if(acceptedEntry)setAcceptedEntry(null);return;}
    if(entryShapeNow.kept)return;
    const next:AcceptedEntry={key:acceptedEntryKeyNow,mix:+startTime,...(exitLeadMin!==undefined?{shape:exitLeadMin}:{})};
    if(acceptedEntry&&!planMoved&&(acceptedEntry.mix!==next.mix||!sameShape(acceptedEntry.shape,next.shape))){setChangeBase(acceptedSnapRef.current);setPlanMoved({from:acceptedEntry.mix,to:next.mix});}
    setAcceptedEntry(next);
  });
  useEffect(()=>{if(planSettled&&!planRegenPending.current&&currentPlanSnap)acceptedSnapRef.current=currentPlanSnap;});
  // Round 55 (Bangkok: a reload opened on My bake › Bake time, and the move read only "Plan updated · Bake Fri 18 Dec ·
  // 8:00pm" while the take-out and the preheat moved too): the restored plan, while it is still the plan the recipe was
  // made with, is the plan the baker has, wherever the page opened.
  useEffect(()=>{if(!acceptedSnapRef.current&&recipeGenerated&&!protocolStale&&!planRegenPending.current&&currentPlanSnap&&acceptedPlan&&eatTime&&acceptedPlan.bakeAt===+eatTime&&acceptedPlan.startTime===+startTime)acceptedSnapRef.current=currentPlanSnap;});
  // Round 52 (7, Edinburgh: after a reload a bake-time move said only "Plan updated · Bake Sun 11:00am" while the yeast
  // went 1.2 → 1.8 g): the amounts the baker has are known again once the restored plan is settled.
  useEffect(()=>{if(planSettled&&!acceptedAmountsRef.current&&recipe)acceptedAmountsRef.current={yeast:recipeYeastTotal(recipe),flour:recipe.flour,yeastType,numItems};});
  const planChangeList=changeBase?planChanges(changeBase,currentPlanSnap,locale):[];
  const planInlineNote = planNote ? <span role="status" data-plan-note style={{display:'block',padding:'2px 0 8px',fontSize:14,lineHeight:1.5,color:'var(--ash)'}}>
    <span style={{color:'var(--sage-text)',fontWeight:600}}>{fr?'Recette mise à jour':'Recipe updated'}</span>
    {/* Round 45 (7): what moved, as the "Plan updated" box says it (`planMoved`): "· Make Poolish Sat 2:00pm · Start Dough Sat 10:00pm". */}
    {planChangeList.length>0?<span data-plan-note-moved>{fr?' : ':': '}<PlanChangesText changes={planChangeList} fr={fr}/></span>:(()=>{const m=planNote.moved??{},at=(t:number)=>`${new Date(t).toLocaleDateString(fr?'fr-FR':enDateTag(),{weekday:'short'})} ${formatPlanClock(new Date(t),locale)}`,parts:string[]=[];
      if(m.prep!==undefined)parts.push(`${prefermentType==='biga'?(fr?'Préparer la biga':'Make Biga'):(fr?'Préparer le poolish':'Make Poolish')} ${at(m.prep)}`);
      if(m.mix!==undefined)parts.push(`${fr?'Pétrir la pâte':'Start Dough'} ${at(m.mix)}`);
      return parts.length?<span data-plan-note-moved>{' · '}{parts.join(' · ')}</span>:null;})()}
    {planChangeList.length===0&&'.'}
    {planChangeList.length===0&&planNote.yeast&&yeastChangeMatters(planNote.yeast.from,planNote.yeast.to)&&<>{' '}{yeastChangeLine(planNote.yeast.from,planNote.yeast.to)}</>}
    {calendarOutdated&&planCalendarLine}
  </span> : null;
  const setupSteps = tab==='custom' ? CUSTOM_STEPS : SIMPLE_STEPS.filter(step=>step.id!==3);
  // Round 73 (2): what Customize opens for this bake, said on its row (bake-time question and My choices).
  const customizeRowLabel = customizeLabel(fr, {levain: isLevainStyle(styleKey) || yeastType === 'sourdough', preferments: enrichedDirectOnly ? [] : breadProtocol ? breadProtocol.supportedPreferments : ['none','poolish','biga','levain']});
  // Equipment and yeast read in sentence case, as the summary does ("By hand", "Levure sèche
  // instantanée"), and French style names too; English style and flour brand names keep their capitals.
  const stepLink = (step:StepDef):BakeLink => ({label:step.chip,value:step.id===2&&!qtyChosen?null:((step.id===1&&fr)||step.id===3||step.id===(tab==='custom'?7:6)?(step.value ? step.value.split(' · ').map(part=>sentenceCase(part)).join(' · ') : step.value):step.value),disabled:step.id>1&&!styleKey,onChoose:()=>openSetupStep(step.id)});
  const bakeLinks:BakeLink[] = [
    {label:fr?'Fournée':'Bake',value:bakeType==='bread'?(fr?'Pain':'Bread'):'Pizza',onChoose:backToProducts},
    ...setupSteps.filter(step=>step.id<=2).map(stepLink),
    ...(!isUnleavened&&styleKey?[{label:fr?'Cuisine':'Kitchen',value:kitchenAnswered?`${displayTemp(kitchenTemp,units,fr?'fr':'en')}`:null,onChoose:()=>{openDestination('batch');setBatchView('kitchen');scrollToStepTop();}}]:[]),
    ...(simpleStarterScreen?[{label:fr?'Levain':'Starter',value:simpleStarterLabel,onChoose:openSimpleStarter}]:[]),
    ...(collectingBakeTime ? [{label:fr?'Heure de cuisson':'Bake time',value:eatTime?formatTime(eatTime,locale):null,disabled:!styleKey||!qtyChosen,onChoose:openBakeTimeInputs}] : modeChosen?setupSteps.filter(step=>step.id>2).map(step=>({...stepLink(step),group:tab==='custom'&&step.group!=='plan'?'custom' as const:'basics' as const})):[]),
  ];
  const currentSubsection = destination==='batch' ? (batchView==='quantity'?(fr?'Quantité':'Quantity'):batchView==='kitchen'?(fr?'Cuisine':'Kitchen'):batchView==='starter'?(fr?'Levain':'Starter'):'Style') : !modeChosen ? 'Mode' : (tab==='simple'&&activeStep===7 ? (fr?'Heure de cuisson':'Bake time') : setupSteps.find(step=>step.id===(tab==='custom'?advancedStep:activeStep))?.chip ?? (fr?'Mes choix':'My choices'));
  // Round 63 (item 3): where a Bake again starts (Quantity; a Customized bake's Kitchen), last time's rating and note,
  // and for a note that says under-proofed, over-proofed or too sticky one sourced change as two plain choices,
  // "Repeat exactly" (the default) and "Apply: …". Nothing changes until Apply is tapped; Repeat puts it back.
  const rebakeIntro = (()=>{
    if(recipeGenerated||!styleKey||isUnleavened)return null;
    const last=lastTimeParts(previousRating,previousNote,fr);
    if(!last)return null;
    const baseTemp=rebakeApplied?.kitchenTemp??kitchenTemp;
    const baseHyd=rebakeApplied&&'hydration' in rebakeApplied?(rebakeApplied.hydration??null):(manualHydration??null);
    const hyd=baseHyd??(ovenType?recommendedHydration(styleKey,ovenType as OvenType,baseTemp,humidity,recipeFlourBlend(styleKey,'custom',flourChosen?flourBlend:undefined),mixerType??'hand').total:null);
    const fixedYeastRise=yeastType!=='sourdough'&&fixedYeastDough(styleKey,manualSugar??BREAD_STYLES[styleKey as keyof typeof BREAD_STYLES]?.sugar??0),advice=fixedYeastRise?fixedYeastAdvice(bakeOutcome(previousNote),fr):null;
    const offer=bakeAgainOffer(bakeOutcome(previousNote),{fr,kitchenTemp:baseTemp,hydration:hyd,hydrationMin:(STYLE_HYDRATION_ZONES[styleKey]??FALLBACK_ZONE).classicMin,temp:c=>displayTemp(c,units,locale),pct:v=>formatPercent(v,locale),fixedYeast:fixedYeastRise});
    const applied=!!rebakeApplied;
    const choose=(apply:boolean)=>{
      if(!offer||apply===applied)return;
      if(apply){
        if(offer.kitchenTemp!==undefined){setRebakeApplied({kitchenTemp});setKitchenTemp(offer.kitchenTemp);}
        else if(offer.hydration!==undefined){setRebakeApplied({hydration:manualHydration??null});setManualHydration(offer.hydration);}
      }else{
        if(rebakeApplied?.kitchenTemp!==undefined)setKitchenTemp(rebakeApplied.kitchenTemp);
        else if(rebakeApplied&&'hydration' in rebakeApplied)setManualHydration(rebakeApplied.hydration??undefined);
        setRebakeApplied(null);
      }
      setPlanReplanPending(true);
    };
    const chip=(on:boolean):React.CSSProperties=>({minHeight:44,padding:'9px 12px',textAlign:'left',border:`1.5px solid ${on?'var(--terra)':'var(--border)'}`,borderRadius:12,background:on?'var(--cream)':'var(--paper)',color:'var(--char)',font:'inherit',fontSize:15,fontWeight:on?600:400,cursor:'pointer'});
    return <div data-rebake-intro style={{margin:'0 0 16px'}}>
      <p data-previous-note style={{margin:0,fontSize:15,color:'var(--ash)'}}><strong>{last.lead}</strong>{last.text}</p>
      {advice&&<p data-rebake-advice style={{margin:'6px 0 0',fontSize:15,lineHeight:1.45,color:'var(--char)'}}>{advice}</p>}
      {offer&&<div role="group" aria-label={fr?'Pour cette fournée':'For this bake'} data-rebake-choice style={{display:'grid',gap:8,marginTop:8}}>
        <button type="button" data-rebake-repeat aria-pressed={!applied} style={chip(!applied)} onClick={()=>choose(false)}>{repeatExactly(fr)}</button>
        <button type="button" data-rebake-apply aria-pressed={applied} style={chip(applied)} onClick={()=>choose(true)}>{offer.apply}</button>
        <p style={{margin:0,fontSize:13,color:'var(--smoke)'}}>{offerWhy(offer.outcome,fr)}</p>
      </div>}
    </div>;
  })();
  const renderQuantity = (roundView:'count'|'size') => (<PrototypeQuantityPicker onDraftChange={setQtyDraft} roundView={roundView} bakeType={bakeType ?? 'pizza'} locale={locale} units={units} styleKey={styleKey ?? undefined}
                totalFlourTarget={bakeType==='bread'?totalFlourTarget:undefined}
                onFlourTargetChange={value=>{setTotalFlourTarget(value);setQtyChosen(true);if(value!==undefined){setWastePct(undefined);setItemWeight(value*1.8/Math.max(1,numItems));}else setItemWeight(Math.max(weightBounds.min,Math.min(weightBounds.max,Math.round(itemWeight))));}}
                itemLabel={breadProtocol ? (styleKey==='focaccia' ? (fr?'plaque':'tray') : (fr?'pièce':'piece')) : undefined}
                countLabel={breadProtocol ? (styleKey==='focaccia' ? (fr?'Nombre de plaques':'Number of trays') : (fr?'Nombre de pièces':'Number of pieces')) : bakeType==='bread' ? `${fr?'Nombre de':'Number of'} ${breadNoun(styleKey,2,fr)}` : undefined}
                weightLabel={breadProtocol ? (styleKey==='focaccia' ? (fr?'Pâte par plaque':'Dough per tray') : (fr?'Pâte par pièce':'Dough per piece')) : undefined}
                roundPizza={bakeType === 'pizza' && STYLE_HAS_DIAMETER.includes(styleKey ?? '')}
                count={numItems} itemWeight={itemWeight} diameter={pizzaDiameter} trayCm={trayCm} onTrayChange={setTrayCm}
                pizzaSizes={PIZZA_SIZE_CHOICES[styleKey ?? '']}
                breadSizes={bakeType==='bread'&&!breadProtocol&&totalFlourTarget===undefined?BREAD_SIZE_CHOICES[styleKey ?? '']:undefined}
                sizeNote={bakeType!=='bread'?undefined:totalFlourTarget===undefined?`${bakeQuantityLabel(numItems,bakeType,styleKey,fr)} ${fr?'de':'of'} ${displayWeight(Math.round(itemWeight),units,locale)}`:`${bakeQuantityLabel(numItems,bakeType,styleKey,fr)} · ${fr?'à partir de':'from'} ${displayWeight(totalFlourTarget,units,locale)} ${fr?'de farine':'of flour'}`}
                diameterBounds={{ min: PIZZA_WEIGHT_TABLE[styleKey ?? '']?.[0][0] ?? 22, max: PIZZA_WEIGHT_TABLE[styleKey ?? '']?.at(-1)?.[0] ?? 35 }}
                crust={(['thin','classic','generous'] as const)[pizzaCorn] ?? 'classic'}
                weightIsManual={crustActive < 0} weightBounds={weightBounds}
                calculatedWeight={pizzaWeightFromTable(styleKey ?? 'neapolitan', pizzaDiameter, pizzaCorn)}
                calculateWeight={(diameter, crust) => pizzaWeightFromTable(styleKey ?? 'neapolitan', diameter, ['thin','classic','generous'].indexOf(crust))}
                onCountChange={value => chooseNumItems(value)} onItemWeightChange={value => chooseItemWeight(value)}
                onDiameterChange={setPizzaDiameter} onCrustChange={crust => setPizzaCorn(['thin','classic','generous'].indexOf(crust))}
                onUseCalculatedWeight={() => chooseItemWeight(pizzaWeightFromTable(styleKey ?? 'neapolitan', pizzaDiameter, pizzaCorn))}
              />);
  // Recipe and My bake name the bake in full; elsewhere the section bar carries it.
  // Pizzas: the tally rides in the sticky "Your bake" bar, so it stays in view down the catalogue
  // and over the keyboard at no extra height (25 Nov 2026; a sticky tally row cost 44 px at 320×568).
  const pizzaTallyN=Object.values(pizzaPartyQtys).reduce((sum,q)=>sum+Math.max(0,q),0);
  // What is picked, said where the choice is offered (round 23, item 11): the Recipe's row and the navigator read
  // "Pizzas · 3 of 4 chosen" once pizzas are picked, "Add pizzas (optional)" / "Optional" only while none are.
  const mealChosenLabel=!hasFillings?undefined:bakeType==='pizza'&&pizzaTallyN>0
    ?(pizzaTallyN>numItems?(fr?`${pizzaTallyN} pizzas pour ${numItems} pâton${numItems>1?'s':''}`:`${pizzaTallyN} pizzas for ${numItems} ball${numItems>1?'s':''}`):fr?`${pizzaTallyN} sur ${numItems} choisie${pizzaTallyN>1?'s':''}`:`${pizzaTallyN} of ${numItems} chosen`)
    :(fr?'Garnitures choisies':'Fillings chosen');
  // Round 83: the errand rows' statuses (Recipe and "Your bake" read the same).
  const errandPicks:ErrandPick[]=bakeType==='pizza'?Object.entries(pizzaPartyQtys).filter(([,q])=>q>0).map(([id,qty])=>{const pizza=getPizzaById(id);return {name:pizza?usEnglish(pizza.name[fr?'fr':'en']??pizza.name.en,fr?'fr':'en'):id,qty};}):[];
  const errandInput={fr,pizza:bakeType==='pizza',count:numItems,picks:errandPicks,breadPicked:bakeType!=='pizza'&&hasFillings};
  const menuStatusAll=menuStatus(errandInput);
  // Round 113 (p4 F3): with every line ticked, "Everything is bought" in the deadline's place, on the Recipe and in "Your bake".
  const allBought=!!recipeGenerated&&(bakeType==='bread'?breadListBought(sandwichParty,sandwichDoughIngredients??[]):shopTicksRev>=0&&isBought('bh',shoppingSignature(pizzaPartyQtys,doughShoppingItems)));
  const shopBought=!!planCue&&planCue.state!=='begun'&&allBought;
  const shopCues=shopBought?[boughtWords(fr)]:planCue?.cues??[];
  // Bought: where both do not fit, that word stays and the coverage goes (it was the other way round in "Your bake").
  const shoppingStatusVariants=(all=>shopBought?[all[0],boughtWords(fr)]:all)(shoppingStatus({...errandInput,fillings:pizzaPartyEnabled||sandwichEnabled,cues:shopCues}));
  const menuRowName=bakeType==='pizza'?pizzaMenuName(fr,numItems):(fr?'Garnitures':'Fillings');
  const pizzaTally=browsingFillings&&bakeType==='pizza'&&pizzaTallyN>0&&(qtyChosen||!!recipeGenerated)
    ?(pizzaTallyN>numItems?(fr?`${pizzaTallyN} pour ${numItems} pâton${numItems>1?'s':''}`:`${pizzaTallyN} for ${numItems} ball${numItems>1?'s':''}`):fr?`${pizzaTallyN} sur ${numItems} choisie${pizzaTallyN>1?'s':''}`:`${pizzaTallyN} of ${numItems} chosen`):undefined;
  const compactBakeContext = recipeGenerated && !browsingFillings && ['shopping','protocol','service'].includes(destination);
  // "Your bake" lists My bake's answers; in Custom, The basics before Customize (16 Nov 2026).
  const showStepInBar = !execution&&!mixExecution&&!browsingFillings&&!setupOverview&&['batch','organisation'].includes(destination);
  const journeySteps:BakeStepLink[] = [...bakeLinks.filter(link=>link.group!=='custom'),...bakeLinks.filter(link=>link.group==='custom')]
    .map(link=>({...link,current:showStepInBar&&link.label===currentSubsection}));
  // The bar after the recipe says what comes next in the plan, not the page's own title (16 Nov 2026 review).
  // Round 43: the Bake Line beside Your plan reads the scheduler's actions (where the dough is), the busy times, the
  // preferment and, for a levain, the starter's ready band (the solver's green band the strip showed; the strip is gone).
  const planLine = {
    actions: (schedule&&ownTicked?actionsAsTicked(schedule,ownTicked):null)??withChillActions(schedule),
    blocks,
    preferment: prefStartTime && yeastType!=='sourdough' && (prefermentType==='poolish'||prefermentType==='biga') ? {at:prefStartTime,name:prefermentType==='biga'?'Biga':'Poolish'} : null,
    starterBand: yeastType==='sourdough' && recipeGenerated ? starterStripModel(guideStarterEvents,startTime)?.band ?? null : null,
    startStarter: !!firstStarterAction,
  };  // Round 43 (zoom 3): the bake-day bar's line once the plan has started: the whole plan (past steps included, so ticks
  // show on their dots), drawn from the same events as Your plan's rows and the calendar.
  // Round 114: the strip is part of every step's page (and of the bar's sheet), so it is drawn whenever there is a plan.
  const planLineModel = ()=>{
    if(!eatTime||!schedule)return null;
    const startRowIsMix=!firstStarterAction&&!(prefStartTime&&+prefStartTime===+firstRecipeAction);
    const steps=planCalendarEvents(+firstRecipeAction-60000).filter(e=>+e.at>+firstRecipeAction&&+e.at<+eatTime&&!(startRowIsMix&&e.key==='mix'))
      .sort((a,b)=>+a.at-+b.at).map(e=>({key:e.key??String(+e.at),at:new Date(e.at),label:e.label,busy:planRowBusy(e.key??'',e.at)}));
    return buildBakeLine({locale,start:firstRecipeAction,startKey:prefStartTime&&+prefStartTime===+firstRecipeAction?'preferment':+startTime===+firstRecipeAction?'mix':null,startLabel:firstRecipeActionLabel,startBusy:recipeStartBusy,steps,bakeAt:eatTime,bakeEnd:recipeBakeEnd,bakeLabel:fr?'Enfourner':'Bake',...planLine});
  };
  const barLineModel = recipeGenerated?planLineModel():null;
  const previewLine = !recipeGenerated&&collectingBakeTime&&handsOnPreview?planLineModel():null;
  // Round 112 (C2): one rule for one question. Past the step's first 15 minutes the Recipe's card asks about the mix (or a
  // poolish or biga never recorded, C3) exactly while Home's card does: the same reading of the same saved bake.
  const homeAsk=(()=>{
    if(!recipeGenerated||bakedDone||showProductHome||!eatTime||isUnleavened||mixExecution||execution?.method==='none')return undefined;
    if(executionClock-(commercialMethod&&commercialMethod!=='none'&&!execution?promptedPrepAt:promptedMixAt)<=RECORDED_ON_PLAN_MS)return undefined;
    try{const id=journalId??currentJournalId(),saved=loadSession();
      // A bake not in the journal yet is read from its session, as Home reads it.
      const entry=(id?getJournalEntry(id):null)??(saved?sessionJournalEntry(saved,id??DRAFT_SESSION_ID):null);
      return entry?homeQuestion({...entry,eatTime:+eatTime,session:{...entry.session,execution,mixExecution}},executionClock,locale):undefined;}catch{return undefined;}
  })();
  // Round 46 (D3): during a wait the clock's step is the wait itself ("Let the dough rise"); the bar then names where the
  // dough is and the next thing to do ("Rising · spread the dough 11:45am"), never "<wait> · now".
  const barWait = !!guideClock&&guideClock.kind==='now'&&guideClock.action===false&&!!guideClock.nextAction;
  // Round 50 (3): the bar and Preparation's button name the same next step: during a wait (now or next), the guide's next
  // action (a fold inside the rise included), never the wait itself.
  const clockNext = guideClock ? (guideClock.action===false&&guideClock.nextAction ? guideClock.nextAction : {title:guideClock.title,at:guideClock.at,cooking:guideClock.cooking}) : null;
  const barNext = barWait&&guideClock?.nextAction ? guideClock.nextAction : guideClock&&guideClock.kind==='next' ? clockNext : null;
  // Round 55 (Montréal, Bangkok): the next fridge step (balls in, take-out) ticked before its time moves the dough there:
  // the bar's place, the strip's Now tick at the start of that spell, and "since" the tick's own time.
  const barEarly = (()=>{
    if(!barLineModel)return null;
    const now=Date.now();
    const cold=(r:{keys:string[]})=>r.keys.some(k=>/^cold-(in|out)/.test(k));
    // Round 110 (2.2): the row's own step, on the quarter grid (within 15 minutes the shaping's tick, a quarter hour
    // before, read as the fridge step's: "In the fridge since 9:45am" for balls that went in at 10:00, and before they did).
    const OWN=8*60000;
    // Round 151 (Sven: shaped at 8:46am, back in the fridge at 9:02am, the bar still said "since 10:52pm"): a row the recorded
    // shaping moved stands at its tick's own time.
    const own=(r:{at:Date})=>Object.entries(guideClock?.tickedAt??{}).some(([k,v])=>/^\d+$/.test(k)&&Math.abs(v-+r.at)<60000);
    const ticked=(r:{at:Date})=>!!guideClock?.done?.some(t=>Math.abs(t-+r.at)<OWN)||own(r);
    // Round 82 (coordinator): the fridge step ticked once its time has passed reads "since" its recorded time too
    // ("In the fridge since 10:45pm · out 5:15pm"); before its time, the plain rest state (below).
    const ahead=barLineModel.rows.find(r=>+r.at>now&&cold(r));
    const row=ahead&&ticked(ahead)?ahead:[...barLineModel.rows].reverse().find(r=>+r.at<=now&&cold(r)&&ticked(r));
    if(!row||!guideClock)return null;
    const planned=Object.keys(guideClock.tickedAt??{}).map(Number).find(t=>Math.abs(t-+row.at)<OWN);
    const tapped=planned!==undefined?guideClock.tickedAt![String(planned)]:undefined;
    // Round 82 (coordinator): one time for one fact. A tap within 15 minutes of the plan is recorded at the plan's time
    // (owner's rule), as the step's own control says ("In fridge at 10:45pm"); a tap further off reads its own clock.
    // Never "since" a time still ahead: until the recorded time has passed, the plain rest state ("In the fridge · out …").
    if(tapped!==undefined&&planned!==undefined&&Math.abs(tapped-planned)<=RECORDED_ON_PLAN_MS){const at=Math.round(planned/900000)*900000;return {at:+row.at,since:at<=now?at:undefined};}
    return {at:+row.at,since:tapped!==undefined&&tapped<=now?tapped:tapped===undefined&&own(row)&&+row.at<=now?+row.at:undefined};
  })();
  /** The plan has not begun: nothing due, nothing recorded, its first step still ahead. */
  const planPreviewNow=!!recipeGenerated&&!!eatTime&&!execution&&!mixExecution&&!guideClock?.done?.length&&Date.now()<+firstRecipeAction-60000;
  const barNowLine = (()=>{
    if(!barLineModel||!barNext||bakedDone)return null;
    const at=Math.round(barNext.at/900000)*900000;
    const row=barLineModel.rows.find(r=>+r.at===at);
    // Round 52 (2) / round 55: a fridge step (into or out of) ticked before its time: the dough is where the tick put it.
    // Round 75 (1): a batch's fold is due and named at its own minute.
    const exact='exact' in barNext&&!!barNext.exact;
    return nowState(barLineModel,Date.now(),{key:row?.keys[0]??'',label:barNext.title,at:barNext.at},locale,{early:barEarly??undefined,exact});
  })();
  /** The bar's second line after the recipe (round 114): the question open, what is due or under way, else the plan's next
   *  step with its time, else when the plan starts. The same on every section. */
  const barLine:BarLine|undefined = (()=>{
    if(!recipeGenerated||!eatTime||!schedule||bakedDone)return undefined;
    const now=Date.now();
    const whenOf=(exact:Date,onMinute=false)=>{const at=onMinute?exact:roundToQuarter(exact);return at.toDateString()===new Date(now).toDateString()?formatClock(at,locale):`${at.toLocaleDateString(fr?'fr-FR':enDateTag(),{weekday:'short'})} ${formatClock(at,locale)}`;};
    const dueLine=(title:string):BarLine=>({text:`${fr?'Maintenant\u00a0: ':'Now: '}${barStepTitle(title)}`,sr:`${fr?'Maintenant\u00a0: ':'Now: '}${title}`,due:true});
    const nextLine=(title:string,at:Date,exact=false):BarLine=>{const when=whenOf(at,exact);
      if(+at<=+firstRecipeAction+60000&&now<+firstRecipeAction)return {text:`${fr?'Début':'Starts'} ${when}`,sr:`${fr?'Ensuite\u00a0: ':'Next: '}${title} · ${when}`};
      // French leaves the word out: "Rabat 1 · 18h45" fits beside Accueil and Menu at 320 px.
      return {text:`${fr?'':'Next: '}${barStepTitle(title)}`,when,sr:barNowLine?.full&&!barNowLine.due?barNowLine.full:`${fr?'Ensuite\u00a0: ':'Next: '}${title} · ${when}`};};
    if(guideClock){
      const under=mixStarted?mixExecution??execution:prefStarted?execution:null;
      // Only on the started step itself: on Saturday the take-out read Friday's "Started 7:15pm" (round 117).
      // Round 144 (Luca, Dev: "Started 12:55pm" through the folds Home already named): for the step's own length, as Home.
      if(under&&now<startedUntil(under.actualAt,mixStarted?mixOnTimeMs:undefined)&&guideClock.at-under.actualAt<=RECORDED_ON_PLAN_MS&&(guideClock.kind==='now'||guideClock.at-now<RECORDED_ON_PLAN_MS)){
        // Round 142: a dough that began with flour and water began before its starter went in.
        const flour=mixStarted?schedule?.availabilityActions?.find(a=>a.id==='autolyse')?.at:undefined;
        return {text:`${fr?'Début':'Started'} ${formatClock(flour&&+flour<under.actualAt?roundToQuarter(flour):new Date(under.actualAt),locale)}`,due:true};}
      if(homeAsk==='mix')return dueLine(fr?'Pétrir la pâte':'Start Dough'); // until a later step has come (round 126)
      if(barWait&&barNowLine?.due&&barNext)return dueLine(barNext.title);
      if((guideClock.kind==='now'||guideClock.at<=now)&&!barWait)return dueLine(guideClock.title);
      if(clockNext)return nextLine(clockNext.title,new Date(clockNext.at),'exact' in clockNext&&!!clockNext.exact);
    }
    const next=[...planCalendarEvents(now),{key:'bake',at:eatTime,label:bakeCalendarLabel}].filter(e=>+e.at>now).sort((a,b)=>+a.at-+b.at)[0];
    if(!next)return undefined;
    const batches=next.key==='folds'&&(schedule.mixingBatches??1)>1;
    return nextLine(batches?next.label.replace(/ · [^·]*$/,''):next.label,new Date(next.at),batches);
  })();
  /** The step another bake has due while this one has nothing to do (point 2; null with one bake, rule B). */
  const otherDue=recipeGenerated&&!barLine?.due&&!showProductHome?bakeDueElsewhere(journalId??currentJournalId(),executionClock):null;
  const otherBakeDue=otherDue?{name:journalTitle(otherDue.entry,locale),line:`${barStepTitle(otherDue.label??(fr?'Pétrir la pâte':'Start Dough'))} · ${fr?'Maintenant':'Now'}`,onOpen:()=>openHomeBake(otherDue)}:null;
  /** Where the guide is entered from another page: the step due, else the step left there while it is still ahead, else the
   *  next one. Never a finished step; the button that opens it names it. */
  const guideTarget=(()=>{
    if(!recipeGenerated||!guideClock)return null;
    if(barLine?.due){const step=barWait&&barNext?barNext:guideClock;return {title:step.title,at:step.at,cooking:!!step.cooking,due:true};}
    const read=guideClock.read;
    const left=read&&!read.done&&read.at>executionClock?read:clockNext;
    return left?{title:left.title,at:left.at,cooking:!!left.cooking,due:false}:null;
  })();
  function openGuide(){
    const target=guideTarget;if(!target){openDestination('protocol');return;}
    const section=target.cooking?'service':'protocol';
    if(target.cooking)setServiceView('dough');else setProtocolView('dough');
    openDestination(section,target.due?{}:{way:'step',at:target.at,label:target.title});
  }
  /** The forward button of the Recipe, the Shopping list and the toppings: the step due (this bake's, else another's), else
   *  the section the guide goes on in and its step. It only opens; nothing is recorded. */
  const stepForward=(open:()=>void,data:Record<string,string|undefined>={})=>{
    const now=fr?'Maintenant':'Now',title=guideTarget?barStepTitle(guideTarget.title):'';
    if(guideTarget?.due)return <StepCta data={data} name={title} line={now} brown label={`${title} · ${now}`} onClick={open}/>;
    if(otherBakeDue)return <StepCta data={{...data,'data-other-bake':''}} name={otherBakeDue.name} line={otherBakeDue.line} brown label={`${otherBakeDue.name} · ${otherBakeDue.line}`} onClick={otherBakeDue.onOpen}/>;
    const place=guideTarget?.cooking?(fr?'Cuisson & service':'Baking & serving'):(fr?'Préparation':'Preparation');
    return <StepCta data={data} name={place} line={planPreviewNow?undefined:title||undefined} brown={planPreviewNow} label={[place,planPreviewNow?'':title].filter(Boolean).join(' · ')} onClick={open}/>;
  };
  // Round 95 (C): Baking & serving's pizza cards ("My pizzas"): BakeTab heads the page and holds its two quiet links.
  const pizzaCardsView=destination==='service'&&bakeType==='pizza'&&serviceView==='fillings';
  const prepareFillingsLabel=fillingsProgress.total>0&&fillingsProgress.done>=fillingsProgress.total?(fr?'Revoir la préparation des garnitures':bakeType==='bread'?'Review the fillings':'Review the toppings'):(fr?'Préparer les garnitures':bakeType==='bread'?'Prepare the fillings':'Prepare the toppings');
  // From Preparation or Baking & serving, late toppings return to the exact step the baker was on.
  // Elsewhere one Pizzas bar however you arrive (16 Nov 2026 review): after the recipe it is the
  // journey step (‹ Recipe · Shopping list →); before it, back to My bake and on to the recipe.
  const chooseMeal=()=>{
    if(styleKey&&(destination==='protocol'||destination==='service')){captureEditReturn();setBatchView('fillings');setActiveTab('batch');scrollToStepTop();return;}
    if(recipeGenerated){openToppingsStep();return;}
    setFillingsReturn(null);setBatchView('fillings');setActiveTab('batch');scrollToStepTop();};
  const cookCards=pizzaCardsView?{onCookingGuide:()=>{setServiceView('dough');scrollToStepTop();},onPrepareFillings:hasFillings?prepareFillingsFromService:undefined,prepareLabel:prepareFillingsLabel,onChoosePizzas:chooseMeal,whenLabel:eatTime?formatBakeDateTime(eatTime,locale):undefined,onRate:journalId?()=>setJournalRequest(v=>v+1):undefined}:undefined;
  /** The strip, on every step under its photo and at the top of the bar's sheet; `action` is what a tap on it opens. */
  const strip=(action?:React.ReactNode)=>barLineModel&&stripShown(barLineModel)?<BakeLineStrip model={barLineModel} action={action} now={barEarly?Math.max(Date.now(),barEarly.at):Date.now()} mixed={(!!mixExecution||execution?.method==='none')&&!mixStarted} mixedAt={(()=>{const rec=mixExecution??(execution?.method==='none'?execution:undefined);return rec&&rec.stated?rec.actualAt+mixLeadMs:null;})()} locale={locale}/>:undefined;
  const stepStrip=strip(<span className="bh-strip-action"><span className="bh-strip-long">{fr?'Toutes les étapes':'All steps'}</span><span className="bh-strip-short">{fr?'Étapes':'All steps'}</span><Chevron/></span>);
  const toppingsBy=eatTime?(fr?`avant ${dayClock(roundToQuarter(eatTime),locale)}`:`before ${dayClock(roundToQuarter(eatTime),locale)}`):'';
  /** Round 114: the shopping list says which bake it is for: "Classic Neapolitan · Bake Fri 7:30pm". */
  const shopBakeLine=eatTime&&recipeGenerated?`${bakeName||bakeAutoName} · ${fr?'Cuire':'Bake'} ${dayClock(roundToQuarter(eatTime),locale)}`:undefined;
  const calmForward=!!recipeGenerated&&!planPreviewNow&&!protocolStale&&!planReplanPending;
  const toppingsDone=fillingsProgress.total>0&&fillingsProgress.done>=fillingsProgress.total;
  /** The toppings' page goes back to where it was opened from: the step on screen, or the section. */
  const openToppingsPrep=()=>{toppingsFrom.current=destination==='protocol'||destination==='service'?'guide':destination==='recipe'?'recipe':'shopping';setProtocolView('fillings');openDestination('protocol');};
  const toppingsBar=recipeGenerated&&prepReturnToService==null?(()=>{
    const from=toppingsFrom.current,read=guideClock?.read,shopping=fr?'Liste de courses':'Shopping list';
    const toShop=()=>{setFillingsReturn(null);openDestination('shopping');};
    const back=from==='guide'&&read?<button type="button" className="bh-back-action" data-toppings-back onClick={()=>{setProtocolView('dough');openDestination(read.cooking?'service':'protocol',{way:'step',at:read.at,label:read.title});}}><span style={{whiteSpace:'nowrap'}}>‹ {barStepTitle(read.title)}</span></button>
      :<button type="button" className="bh-back-action" data-toppings-back onClick={from==='recipe'?()=>openDestination('recipe'):toShop}><BackLabel text={from==='recipe'?(fr?'Retour à la recette':'Back to Recipe'):(fr?'Retour aux courses':'Back to Shopping list')}/></button>;
    // One other button, never the place the back button goes to.
    const same=from==='guide'&&!!read&&guideTarget?.at===read.at&&!otherBakeDue;
    return <>{back}{same?<StepCta data={{'data-prep-to-oven':''}} name={shopping} brown={false} label={shopping} onClick={toShop}/>:stepForward(openGuide,{'data-prep-to-oven':''})}</>;
  })():undefined;
  const sectionForward=recipeGenerated?stepForward(openGuide,{'data-shopping-next':''}):undefined;
  function changeBakeTime(){if(movesAlone){openDestination('recipe');setBakeTimeOpen(true);}else editRecipeTiming();}
  const bakeNavigator = bakeType && !showProductHome ? <BakeNavigator active={browsingFillings?'recipe':destination} fr={fr} onChange={next=>{if(next==='batch'){if(recipeGenerated)openSetupReview();else if(styleKey&&qtyChosen)openDestination('organisation');else openDestination('batch');}else if(next==='protocol'&&destination==='recipe'&&!browsingFillings)openPreparationFromRecipe();/* round 76: its back reads ‹ Recipe */else if(next==='protocol'&&!guideTarget?.cooking)openGuide();else{if(next==='protocol')setProtocolView('dough');openDestination(next);}}}
    recipeMeal={pizzaPartyEnabled||(styleKey&&sandwichEnabled)?{label:bakeType==='pizza'?pizzaMenuName(fr,numItems):mealNoun,pizza:bakeType==='pizza',selected:hasFillings,complete:bakeType==='pizza'?pizzaTallyN>=numItems:hasFillings,chosen:mealChosenLabel,status:menuStatusAll,active:browsingFillings,onChoose:chooseMeal}:undefined}
    shoppingStatus={recipeGenerated?shoppingStatusVariants:undefined}
    contextLabel={browsingFillings?pizzaTally:recipeGenerated?bakeQuantityLabel(numItems,bakeType,styleKey,fr):undefined}
    stepLabel={showStepInBar?currentSubsection:undefined} steps={journeySteps} recipeReady={!!recipeGenerated} bar={barLine} barInOven={!!clockNext?.cooking||!!guideClock?.cooking&&guideClock.kind==='now'}
    title={recipeGenerated?bakeName||bakeAutoName:undefined} when={recipeGenerated&&eatTime?formatBakeDateTime(eatTime,locale):undefined} onChangeTime={changeBakeTime}
    headline={styleKey?(qtyChosen?bakeHeadline(bakeType,styleKey,numItems,eatTime,locale):styleDisplayName(styleKey)):undefined} bakeTimeSet={!!eatTime}
    toppings={recipeGenerated&&hasFillings?{label:fr?'Garnitures':bakeType==='pizza'?'Toppings':'Fillings',row:bakeType==='pizza'?undefined:fr?'Préparer les garnitures':'Prepare the fillings',line:toppingsBy,active:destination==='protocol'&&protocolView==='fillings',done:toppingsDone,onChoose:openToppingsPrep}:undefined}
    line={recipeGenerated?strip():undefined} /> : null;

  // Toppings are planned with the dough, before buying: Recipe → Toppings → Shopping list.
  // Round 56 (owner): a bread offers its fillings only when it is one of FILLINGS_BREADS (sandwichEnabled); a loaf to
  // slice has none at all (no row, no navigator entry), so the row is the pizzas' or those breads'.
  const fillingsStep = !!recipeGenerated && (pizzaPartyEnabled||sandwichEnabled);
  // Round 83 (owner, 20 Dec): the Recipe's errands in the navigator's order, two compact rows between the ingredients and
  // Key times: the Pizza menu (Fillings for breads with fillings; none for a loaf to slice), then the Shopping list, each a
  // name, one status line and ›. The statuses come from one source (`menuStatus`, `shoppingStatus`), read here and by
  // "Your bake", so the counts can never differ. The Shopping list's status is what the list covers, then round 76's time
  // cue (`planCue`), which shortens, then goes; the coverage stays and may wrap, never cut.
  // Round 85 (owner E): the Shopping list's deadline sits on the right of the name line ("Shopping list ······ Shop today"),
  // its date shortening first, then wrapping, so it shows at 320 px with picks too; the status line keeps the coverage.
  // The accessible name is unchanged: "<name> · <coverage> · <full deadline>".
  const errandRow=(key:'menu'|'shopping',name:string,variants:string[],attrs:Record<string,string>,onClick:()=>void,label=`${name} · ${variants[0]}`,cue:string[]=[])=>
    <button key={key} type="button" data-errand={key} {...attrs} aria-label={label} onClick={onClick} className="bh-errand-row">
      <span style={{minWidth:0}}>
        <span className="bh-errand-head">
          <span data-errand-name className="bh-one-line" style={{flex:'0 0 auto',maxWidth:'100%',fontSize:15,fontWeight:600,lineHeight:1.25,color:'var(--char)'}}>{name}</span>
          {cue.length>0&&<FitLine key={cue.join('|')} as="span" wrapLast data-errand-cue="" variants={cue} style={{flex:'1 1 0',minWidth:'6em',textAlign:'right',fontSize:13,fontWeight:600,lineHeight:1.25,color:'var(--sage-text)'}}/>}
        </span>
        {/* Remounted when its words change, so a longer wording starts again from the fullest. */}
        <FitLine key={variants.join('|')} as="span" wrapLast data-errand-status="" spoken={variants[0]} variants={variants} style={{fontSize:13,lineHeight:1.25,color:'var(--smoke)'}}/>
      </span>
      <span aria-hidden="true" className="bh-errand-go"><Arrow/></span>
    </button>;
  const recipeErrands=recipeGenerated?<div data-recipe-errands className="bh-errands">
    {fillingsStep&&errandRow('menu',menuRowName,menuStatusAll,{'data-toppings-step':'','data-add-fillings':''},openToppingsStep)}
    {errandRow('shopping',fr?'Liste de courses':'Shopping list',[shoppingCoverage({...errandInput,fillings:pizzaPartyEnabled||sandwichEnabled})],{'data-plan-cue-shop':'','data-shop-state':shopBought?'bought':planCue?.state??'none'},()=>{setFillingsReturn(null);openDestination('shopping');},`${fr?'Liste de courses':'Shopping list'} · ${shoppingStatusVariants[0]}`,shoppingDeadline(shopCues))}
  </div>:null;
  // Round 76 (owner, 18 Dec, design "Recipe footer" option G): the Recipe goes on to Preparation (the brown button), its
  // left control opens the choices screen ("Edit choices" / « Modifier »: an editor, not a back step, so no chevron).
  // Round 83: the Pizza menu and the Shopping list are the two errand rows above Key times (`recipeErrands`).
  function openPreparationFromRecipe(){recipeScrollRef.current=window.scrollY;setFillingsReturn(null);setPrepFromRecipe(true);openGuide();}
  const recipeFooter=<>
    <BottomActions className="bh-recipe-next">
      <button type="button" className="bh-back-action" data-edit-choices aria-label={fr?'Modifier mes choix':'Edit choices'} onClick={openSetupReview}><span style={{whiteSpace:'nowrap'}}>{fr?'Modifier':'Edit choices'}</span></button>
      {planEdit||preheatEdit||(weekdayHost&&decisionSheet)?(()=>{const next=oneLineCta(`${(fr?'Préparation':'Preparation')} →`);return <button type="button" data-recipe-next className={next.className} aria-label={next['aria-label']} style={{...SECONDARY_CTA,width:'auto'}} onClick={openPreparationFromRecipe}>{next.children}</button>;})()
      // Before the plan starts the way on is the menu, then the shopping; once it has, the step.
      :planPreviewNow&&!barLine?.due&&!otherBakeDue?(fillingsStep&&!hasFillings&&bakeType==='pizza'/* round 125: a bread's next step is its shopping, not sandwiches */?<StepCta data={{'data-recipe-next':''}} name={menuRowName} brown label={menuRowName} onClick={openToppingsStep}/>:!shopBought?<StepCta data={{'data-recipe-next':''}} name={fr?'Liste de courses':'Shopping list'} brown label={fr?'Liste de courses':'Shopping list'} onClick={()=>{setFillingsReturn(null);openDestination('shopping');}}/>:stepForward(openPreparationFromRecipe,{'data-recipe-next':''}))
      :stepForward(openPreparationFromRecipe,{'data-recipe-next':''})}
    </BottomActions>
  </>;
  function openToppingsStep(){if(destination==='recipe')recipeScrollRef.current=window.scrollY;setFillingsReturn({destination:'shopping',view:'dough',forward:true});setBatchView('fillings');setActiveTab('batch');scrollToStepTop();}

  // A clash on a generated plan's times: the choice is in the card above; the bar is the way back to the
  // plan the recipe was made with (backToLastGoodPlan), never a disabled button (18 Nov 2026 retention).
  // Going back restores the recipe as it was made: when that drops a preferment chosen since, the label says so (bug 4, round 8).
  const goodPlanMethod = lastGoodPlanRef.current?.prefermentType;
  const backDropsMethod = !!goodPlanMethod && goodPlanMethod !== prefermentType && (prefermentType==='biga'||prefermentType==='poolish');
  const goodMethodName = goodPlanMethod==='biga'?(fr?'à la biga':'biga'):goodPlanMethod==='poolish'?(fr?'au poolish':'poolish'):goodPlanMethod==='levain'?(fr?'au levain':'levain'):(fr?'en pâte directe':'direct-dough');
  const backToGoodPlanLabel = backDropsMethod?(fr?`Retour à la recette ${goodMethodName}`:`Back to the ${goodMethodName} recipe`):(fr?'Retour à la recette':'Back to Recipe');
  const backToGoodPlanButton = <button data-bh-forward data-back-to-good-plan type="button" style={{...SECONDARY_CTA,width:'100%'}} onClick={backToLastGoodPlan}>{backToGoodPlanLabel}</button>;
  // While a clash card asks its question (round 9, bug G footnote), the card holds the one forward action: the way
  // back to the recipe as it was made is the bar's back control ("‹ Recipe"), and the forward slot stays empty, so
  // no button reads "Back to Recipe" where the baker reads forward.
  const backToGoodPlanBack = <button type="button" className="bh-back-action" data-back-to-good-plan onClick={backToLastGoodPlan}><BackLabel text={backToGoodPlanLabel}/></button>;
  // The bars below reach backToGoodPlanButton only on a generated recipe whose plan clashes (the full editor).
  const simpleClashCardBar = recipeGenerated && simpleDecisionPending && !collectingBakeTime && !(bakeTimeOnly && eatTime) && !scheduleEditing && !!eatTime && !scheduleCandidateValid;
  const customClashCardBar = recipeGenerated && customDecisionPending && !rebakeFinishes && !(bakeTimeOnly && eatTime && (customStarterStepId === null || starterStateDescribed)) && !(customStarterStepId !== null && !starterStateDescribed) && !scheduleEditing && !customQuestionOnly && !scheduleCandidateValid;
  // ── Render ────────────────────────────────
  // One scheduler element: Custom levain shows its starter questions on the
  // Starter step and the plan on Bake time. Only one step is mounted at a time.
  // One simple scheduler element, rendered on the bake-time step or, for a step moved from
  // the Recipe's plan, inline there (never both: planEdit unmounts the step's copy).
  // Another live bake in the same oven: the planner's "Before your recipe" sheet says it with any clash, once.
  const ovenOthers = eatTime && styleKey ? otherOvenUses() : [];
  const otherBakeBusy = otherBakeBlocks();
  // Round 66 (T2, one jar): the other live sourdough bakes' pre-mix feeds still ahead, which this bake's starter search
  // prefers to share (SchedulePicker jarFeeds). None with no other sourdough bake (rule B).
  // Read at each solve, never an effect's input (a new array each render is harmless).
  const jarFeeds = yeastType==='sourdough' ? jarFeedsWithBusy() : NO_JAR_FEEDS;
  // Round 37 (13): too late for this dough: the faster style of the same family whose shortest plan (the style speed
  // table, the engine's own shortest windows) fits before the requested bake; the slowest of those, the closest dough.
  const fasterStyleOption = (()=>{
    if (!eatTime || !styleKey || yeastType === 'sourdough' || recipeGenerated) return null;
    const pool = bakeType === 'pizza' && ['neapolitan','contemporary','newyork','pizza_romana'].includes(styleKey) ? FASTER_PIZZA
      : bakeType === 'bread' && ['pain_campagne','baguette','pain_complet','pain_au_seigle','ciabatta','fougasse'].includes(styleKey) ? FASTER_BREAD : [];
    const awayH = (+eatTime - Date.now()) / 3600000, own = shortestHours(styleKey, kitchenTemp);
    if (own === null || own <= awayH) return null;
    const fits = pool.filter(k => k !== styleKey).map(k => ({k, h: shortestHours(k, kitchenTemp)})).filter((c): c is {k: string; h: number} => c.h !== null && c.h <= awayH && c.h < own);
    const pick = fits.sort((a, b) => b.h - a.h)[0];
    if (!pick) return null;
    const next = bakeType === 'pizza' ? countForStyle(numItems, styleKey, pick.k, ALL_STYLES[pick.k as StyleKey].ballW) : numItems;
    return {key: pick.k, name: styleDisplayName(pick.k as StyleKey), note: next !== numItems && qtyChosen ? countChangeWords(numItems, pick.k, next, fr) : undefined};
  })();
  const ovenShare = ovenOthers.length ? {others:ovenOthers, leadMin:preheatMin, busyMin:ovenBusyMinutes(bakeType,styleKey,pizzasBaked,ovenType,itemWeight), ovenType:ovenType ?? null} : undefined;
  const keepOvenAt = (bakeMs:number) => { ovenKept.current = bakeMs; };
  // Round 122 (p3, a dead end: "6 × 280 g" opened the bake time in silence once the poolish was made).
  const madeForLine = execution && execution.method !== 'none' && !mixExecution ? (count => { const biga = execution.method === 'biga';
    return fr ? `${biga ? 'La biga est faite' : 'Le poolish est fait'} pour ${count} : seule l’heure de cuisson peut encore changer.`
      : `The ${biga ? 'biga' : 'poolish'} is made for ${count}, so only the bake time can still change.`; })(bakeQuantityLabel(numItems, bakeType, styleKey, fr)) : undefined;
  /** Round 145: a question of the setup on its photo (none without an exact one). */
  const questionOn = (photo: string|null|undefined, words: string) => <PageCover key={photo??'plain'} src={photo??null} kind="ask"><h1 className="bh-page-title">{words}</h1></PageCover>;
  const renderSimpleScheduler = (extra?: {planInline?: {focus:'mix'|'pref';applyLabel:string;onClose:()=>void};sheetHost?:boolean}) => (
              <SchedulePicker cover={extra?undefined:stepPhoto('preheat',{styleKey:styleKey??'',oven:ovenType,items:numItems})??undefined} madeForLine={madeForLine} planInline={extra?.planInline} fasterStyle={tab==='simple'?fasterStyleOption:null} onFasterStyle={k=>selectStyle(k as StyleKey)} bigaStorage={bigaStorage} inputsOnly={!!extra?.sheetHost||!extra?.planInline&&(collectingBakeTime||bakeTimeOnly)} simpleStarterAnswer={simpleStarterAnswer} yeastPctOverride={effectiveYeastOverride} prefYeastPctOverride={effectivePrefYeastOverride} entryNightNode={entryNightView('editor')} planEntry={planEntryFor} entryTimingFor={entryTimingFor} replanPending={planReplanPending} onReplanHandled={()=>setPlanReplanPending(false)} onPlanSearchingChange={setPlanSearching} starterBulkFactor={levainBulkFactor} autoStarterPct={yeastType==='sourdough'&&starterPctOverride===undefined?autoStarterPct??null:null} onAutoStarterPctChange={handleAutoStarterPct} longBulk={longBulk&&yeastType==='sourdough'} onLongBulkChange={stateLongBulk} canRaiseStarterPct={canRaiseStarterPct} keptStarterPlan={starterFactsKept} holdStarterPct={starterFactsKept&&starterPctOverride===undefined&&autoStarterPct!=null}
                {...poolishInputs} poolishPeakAtMix={poolishPeakAtMix}
                mixerCapacityG={mixerCapacityG} itemWeight={itemWeight} wastePct={totalFlourTarget===undefined?wasteAllowance:0}
                onEditQuantity={() => {setBatchView('quantity'); openDestination('batch'); scrollToStepTop();}}
                mixingBatches={selectedMixingBatches}
                onEditingChange={setScheduleEditing}
                readyTimeOffsetMinutes={readyTimeEstimate?Math.ceil(readyTimeEstimate.minutes):undefined}
                readyTimeLabel={readyTimeEstimate?.[fr?'labelFr':'labelEn']}
                readyTimeNote={readyTimeEstimate?.[fr?'noteFr':'noteEn']}
                numItems={numItems}
                key={starterPlanResetKey}
                mode="simple"
                onSimpleDecisionChange={(pending,clashes,earliest,what)=>{setSimpleClashWords(pending?what??null:null);setSimpleDecisionPending(pending);setSimpleClashCount(pending?clashes??0:0);setSimpleEarliest(pending?earliest??null:null);}}
                decisionSheet={decisionSheet!==null&&tab==='simple'}
                onDecisionSheetClose={()=>{setDecisionSheet(null);setWeekdayHost(null);}} onDecisionSheetBack={backToBakeTime}
                mixerType={mixerType ?? 'hand'}
                confirmedPlan={confirmedSchedulePlan}
                timingOverrides={timingOverrides}
                startTime={startTime} eatTime={eatTime} blocks={blocks}
                askBake={askBake} askBed={askBed} onBakeAsked={()=>{setAskBake(null);setAskBed(false);}} preheatMin={planPreheatMin} preheatExtraMin={shownPreheatExtraMin} exitLeadMin={exitLeadMin} planLadder={planLadder} ovenShare={ovenShare} onOvenKept={keepOvenAt} servedAt={partyServedAt} otherBakeBusy={otherBakeBusy} jarFeeds={jarFeeds} fridgeTimeH={customRules&&yeastPctOverride===undefined?fridgeTimeH??null:null}
                styleKey={styleKey ?? ''}
                kitchenTemp={kitchenTemp}
                fridgeTemp={fridgeTemp}
                schedule={schedule}
                bakeType={bakeType ?? 'pizza'}
                isSourdough={yeastType === 'sourdough'}
                prefermentType={prefermentType ?? 'none'}
                onPrefermentValidityChange={onPrefermentValidityChange}
                onScheduleValidityChange={setScheduleCandidateValid}
                savedPrefOffsetHours={prefOffsetH}
                savedPrefGoesInFridge={prefGoesInFridge}
                onFeedTimeChange={setFeedTime}
                onStarterEventsChange={setStarterEvents}
                savedStarterEvents={starterEvents}
                onFeed2TimeChange={setFeed2Time}
                onFridgeOutTimeChange={setFridgeOutTime}
                onUsingPeak2Change={setUsingPeak2}
                onStarterFridgeInTimeChange={setStarterFridgeInTime}
                onStarterStateChange={setStarterState}
                starterLocation={starterLocation}
                planningMode={planningMode}
                lastFedTime={lastFedTime}
                knownPeakTime={knownPeakTime} secondFeedPeakAt={secondFeedPeakAt} jarHolds={jarHoldsPlan}
                onStarterLocationChange={loc=>{setStarterLocation(loc);confirmSetting('starterLocation',loc);}} starterLocationAnswered={starterLocationAnswered} starterMatureAnswered={starterMatureAnswered}
                onPlanningModeChange={setPlanningMode}
                onLastFedTimeChange={setLastFedTime}
                onKnownPeakTimeChange={setKnownPeakTime}
                hasNotFedYet={hasNotFedYet}
                onHasNotFedYetChange={setHasNotFedYet}
                lastFedAge={lastFedAge}
                onLastFedAgeChange={setLastFedAge}
                starterMature={starterMature} starterHasRye={starterHasRye} onStarterMatureChange={value=>{setStarterMature(value);confirmSetting('starterMature',String(value));}} onStarterHasRyeChange={setStarterHasRye}
                lastFeedRatio={lastFeedRatio}
                onLastFeedRatioChange={setLastFeedRatio}
                nextFeedRatio={nextFeedRatio}
                onNextFeedRatioChange={setNextFeedRatio}
                nextFeedRatioOverride={nextFeedRatioOverride}
                onNextFeedRatioOverrideChange={setNextFeedRatioOverride}
                ratioMode={ratioMode}
                onRatioModeChange={setRatioMode}
                onStarterPeakTimeChange={setStarterPeakTime}
                starterTimingValid={starterTimingValid}
                onStarterTimingValidityChange={setStarterTimingValid}
                onPrefOffsetChange={setPrefOffsetH}
                onPrefGoesInFridgeChange={setPrefGoesInFridgeState}
                onChange={handleScheduleChange}
                sessionRestored={sessionRestored}
                recipeGenerated={recipeGenerated}
                flourStrength={flourStrength}
                completedMixAt={mixExecution?recordedMixAt:undefined} execution={planExecution} validateMadeFormula={(candidate,times)=>!execution||madeFormulaMatches(execution,candidate,times)} remainingRule={execution&&execution.method!=='none'&&!mixExecution?(bake:Date)=>prefermentRule(execution.actualAt,{...beforeRecord('pref'),bake:+bake}):undefined} replanRequested={replanRequested||(yeastType==='sourdough'&&starterRecoveryPending)} onCancelReplan={cancelFreshPlan} onAcceptReplan={acceptFreshPlan}
                startTimeInPast={startTimeInPast}
                tang={tang}
                onTangChange={setTang}
              />
  );
  const renderCustomScheduler = (section:'all'|'starter'|'plan', extra?: {planInline?: {focus:'mix'|'pref';applyLabel:string;onClose:()=>void};sheetHost?:boolean}) => planSearching && section==='plan' && searchingSection.current==='starter'
    // A slow phone: the plan asked for on the starter page is still being found. A second planner would never hear of it
    // (it showed a plan starting now, and "Keep" took that): the page waits for it.
    ? <p role="status" data-searching-plan style={{margin:'12px 0',fontSize:16,color:'var(--ash)'}}>{fr?'Recherche d’un créneau…':'Finding a time…'}</p> : (
              <SchedulePicker cover={extra?undefined:stepPhoto('preheat',{styleKey:styleKey??'',oven:ovenType,items:numItems})??undefined} madeForLine={madeForLine}
                planInline={extra?.planInline}
                {...poolishInputs} poolishPeakAtMix={poolishPeakAtMix}
                inputsOnly={!!extra?.sheetHost||!extra?.planInline&&(bakeTimeOnly||customQuestionOnly)&&section!=='starter'}
                schedulerSection={section}
                onUseCalculatedYeast={()=>{setYeastPctOverride(undefined);setPlanReplanPending(true);}}
                onSimpleDecisionChange={setCustomDecisionPending}
                decisionSheet={decisionSheet!==null&&tab==='custom'}
                onDecisionSheetClose={()=>{setDecisionSheet(null);setWeekdayHost(null);}} onDecisionSheetBack={backToBakeTime}
                enteredYeastShownPct={effectiveYeastOverride!==undefined&&yeastType?Math.round(effectiveYeastOverride*(YEAST_TYPES[yeastType]?.conversion??1)*1000)/1000:undefined}
                poolishStorage={prefermentType==='poolish'?poolishStorage:'auto'} bigaStorage={bigaStorage}
                yeastPctOverride={effectiveYeastOverride} prefYeastPctOverride={effectivePrefYeastOverride} entryNightNode={entryNightView('editor')} planEntry={planEntryFor} entryTimingFor={entryTimingFor}
                replanPending={planReplanPending} onReplanHandled={()=>setPlanReplanPending(false)} onPlanSearchingChange={value=>{if(value)searchingSection.current=section;setPlanSearching(value);}} starterBulkFactor={levainBulkFactor} autoStarterPct={yeastType==='sourdough'&&starterPctOverride===undefined?autoStarterPct??null:null} onAutoStarterPctChange={handleAutoStarterPct} longBulk={longBulk&&yeastType==='sourdough'} onLongBulkChange={stateLongBulk} canRaiseStarterPct={canRaiseStarterPct} keptStarterPlan={starterFactsKept} holdStarterPct={starterFactsKept&&starterPctOverride===undefined&&autoStarterPct!=null}
                mixerCapacityG={mixerCapacityG} itemWeight={itemWeight} wastePct={totalFlourTarget===undefined?wasteAllowance:0}
                onEditQuantity={() => {setBatchView('quantity'); openDestination('batch'); scrollToStepTop();}}
                mixingBatches={selectedMixingBatches}
                onEditingChange={setScheduleEditing}
                readyTimeOffsetMinutes={readyTimeEstimate?Math.ceil(readyTimeEstimate.minutes):undefined}
                readyTimeLabel={readyTimeEstimate?.[fr?'labelFr':'labelEn']}
                readyTimeNote={readyTimeEstimate?.[fr?'noteFr':'noteEn']}
                numItems={numItems}
                key={starterPlanResetKey}
                mode="custom"
                mixerType={mixerType ?? 'hand'}
                confirmedPlan={confirmedSchedulePlan}
                timingOverrides={timingOverrides}
                startTime={startTime} eatTime={eatTime} blocks={blocks}
                askBake={askBake} askBed={askBed} onBakeAsked={()=>{setAskBake(null);setAskBed(false);}} preheatMin={planPreheatMin} preheatExtraMin={shownPreheatExtraMin} exitLeadMin={exitLeadMin} planLadder={planLadder} ovenShare={ovenShare} onOvenKept={keepOvenAt} servedAt={partyServedAt} otherBakeBusy={otherBakeBusy} jarFeeds={jarFeeds} fridgeTimeH={customRules&&yeastPctOverride===undefined?fridgeTimeH??null:null}
                styleKey={styleKey ?? ''}
                kitchenTemp={kitchenTemp}
                fridgeTemp={fridgeTemp}
                schedule={schedule}
                bakeType={bakeType ?? 'pizza'}
                isSourdough={yeastType === 'sourdough'}
                prefermentType={prefermentType ?? 'none'}
                onPrefermentValidityChange={onPrefermentValidityChange}
                onScheduleValidityChange={setScheduleCandidateValid}
                savedPrefOffsetHours={prefOffsetH}
                savedPrefGoesInFridge={prefGoesInFridge}
                onFeedTimeChange={setFeedTime}
                onStarterEventsChange={setStarterEvents}
                savedStarterEvents={starterEvents}
                onFeed2TimeChange={setFeed2Time}
                onFridgeOutTimeChange={setFridgeOutTime}
                onUsingPeak2Change={setUsingPeak2}
                onStarterFridgeInTimeChange={setStarterFridgeInTime}
                onStarterStateChange={setStarterState}
                starterLocation={starterLocation}
                planningMode={planningMode}
                lastFedTime={lastFedTime}
                knownPeakTime={knownPeakTime} secondFeedPeakAt={secondFeedPeakAt} jarHolds={jarHoldsPlan}
                onStarterLocationChange={loc=>{setStarterLocation(loc);confirmSetting('starterLocation',loc);}} starterLocationAnswered={starterLocationAnswered} starterMatureAnswered={starterMatureAnswered}
                onPlanningModeChange={setPlanningMode}
                onLastFedTimeChange={setLastFedTime}
                onKnownPeakTimeChange={setKnownPeakTime}
                hasNotFedYet={hasNotFedYet}
                onHasNotFedYetChange={setHasNotFedYet}
                lastFedAge={lastFedAge}
                onLastFedAgeChange={setLastFedAge}
                starterMature={starterMature} starterHasRye={starterHasRye} onStarterMatureChange={value=>{setStarterMature(value);confirmSetting('starterMature',String(value));}} onStarterHasRyeChange={setStarterHasRye}
                lastFeedRatio={lastFeedRatio}
                onLastFeedRatioChange={setLastFeedRatio}
                nextFeedRatio={nextFeedRatio}
                onNextFeedRatioChange={setNextFeedRatio}
                nextFeedRatioOverride={nextFeedRatioOverride}
                onNextFeedRatioOverrideChange={setNextFeedRatioOverride}
                ratioMode={ratioMode}
                onRatioModeChange={setRatioMode}
                onStarterPeakTimeChange={setStarterPeakTime}
                starterTimingValid={starterTimingValid}
                onStarterTimingValidityChange={setStarterTimingValid}
                onPrefOffsetChange={setPrefOffsetH}
                onPrefGoesInFridgeChange={setPrefGoesInFridgeState}
                onChange={handleScheduleChange}
                onReady={() => {}}
                sessionRestored={sessionRestored}
                recipeGenerated={recipeGenerated}
                flourStrength={flourStrength}
                completedMixAt={mixExecution?recordedMixAt:undefined} execution={planExecution} validateMadeFormula={(candidate,times)=>!execution||madeFormulaMatches(execution,candidate,times)} remainingRule={execution&&execution.method!=='none'&&!mixExecution?(bake:Date)=>prefermentRule(execution.actualAt,{...beforeRecord('pref'),bake:+bake}):undefined} replanRequested={replanRequested||(yeastType==='sourdough'&&starterRecoveryPending)} onCancelReplan={cancelFreshPlan} onAcceptReplan={acceptFreshPlan}
                startTimeInPast={startTimeInPast}
                tang={tang}
                onTangChange={setTang}
              />
  );
  // Moving Start Dough (or, in Custom, the preferment) from the Recipe's plan: the
  // scheduler opens under that row with only that step's editor; applying it updates the
  // recipe in place (the "Plan updated" note lists what changed).
  const recipeStartKey = prefStartTime && +prefStartTime===+firstRecipeAction ? 'preferment' : +startTime===+firstRecipeAction ? 'mix' : null;
  // Last time said the oven needed more preheat: the Preheat time is tappable like Start Dough (18 Nov 2026
  // retention round 3), and only then — no new text.
  const preheatEditable = /preheat|pr[ée]chauff/i.test(previousNote) && !!schedule?.preheatStart && +schedule.preheatStart>Date.now();
  const planEditable = [...(yeastType==='sourdough' || execution || mixExecution ? [] : [
    ...(+startTime>Date.now() ? ['mix'] : []),
    ...(tab==='custom' && prefStartTime && +prefStartTime>Date.now() ? ['preferment'] : []),
  ]), ...(preheatEditable ? ['preheat'] : [])];
  const preheatEditor = preheatEdit && eatTime && schedule?.preheatStart ? <PreheatTimeEditor fr={fr} at={schedule.preheatStart} bakeAt={eatTime} baseMin={basePreheatMin}
    onApply={minutes=>{const extra=Math.max(0,Math.min(120,minutes-basePreheatMin));setPreheatExtraMin(extra);setPreheatEdit(false);saveSession(buildSessionPayload({preheatExtraMin:extra}));}}/> : null;
  // Round 77 (A): the proposal said once, above the bake-time question, while it is the bake shown.
  const startNowProposalLine = startNowProposal!==null && eatTime && +eatTime===startNowProposal ? (()=>{
    const d=new Date(startNowProposal);
    return <p data-start-now-proposal style={{fontSize:14,lineHeight:1.5,color:'var(--ash)',margin:'0 0 12px'}}>{fr?`En commençant maintenant, la cuisson serait ${dayMonth(d,locale)} à ${formatClock(d,locale)}.`:`Starting now, your bake would be ${dayMonth(d,locale)} ${formatClock(d,locale)}.`}</p>;
  })() : null;
  const planInline = planEdit ? {focus:planEdit, applyLabel:fr?'Mettre à jour la recette':'Update recipe', onClose:()=>setPlanEdit(null)} : undefined;
  const planEditor = planInline ? (tab==='custom' ? renderCustomScheduler(customStarterStepId !== null?'plan':'all',{planInline}) : renderSimpleScheduler({planInline})) : null;
  // Sourdough keeps the full planner (the starter has its own scheduling).
  const planMoreLabel = yeastType==='sourdough' ? (fr?'Changer les heures':'Change times') : null;
  // No fermentation curve (20 Nov 2026 chart review, owner): the one fact only it carried for a commercial
  // preferment, where the poolish/biga waits until Start Dough, is a note on its row. Its fridge steps
  // ("Preferment into the fridge", "Take the preferment out…") are rows already, so the note points at them.
  const planRowNotes = (()=>{
    if(yeastType==='sourdough'||!prefStartTime||(prefermentType!=='poolish'&&prefermentType!=='biga'))return undefined;
    const coldIn=recipePlanSteps.find(step=>step.key==='preferment-cold-in');
    const coldOut=recipePlanSteps.some(step=>step.key==='preferment-cold-out');
    const note=prefGoesInFridge
      ? (coldOut?(fr?'directement au réfrigérateur':'straight into the fridge'):(fr?'au réfrigérateur jusqu’au pétrissage':'keep it in the fridge until Start Dough'))
      : prefermentType==='biga'?unitText(fr?'dans un endroit frais (16–18 °C) jusqu’au pétrissage':'in a cool spot (16–18 °C) until Start Dough',units)
      : coldIn?(fr?`à température ambiante jusqu’à ${formatPlanClock(coldIn.at,locale)}`:`at room temperature until ${formatPlanClock(coldIn.at,locale)}`)
      : (fr?'à température ambiante jusqu’au pétrissage':'at room temperature until Start Dough');
    return {preferment:note};
  })();
  // Key stages (round 7): the plan's first action is one. Round 37 (6): a starter's first action (its take-out or
  // first feed) too, even days ahead: a beginner reading the key steps missed Thursday night's take-out and feed.
  // Round 37 (17): the weekday question left unanswered while the plan has hands-on steps on a weekday daytime:
  // one line under the plan, answered as the question is (profile.weekdayAsked, the weekday daytimes on "No").
  // Round 52 (4, owner): the Recipe never asks about a busy time the baker did not switch on (round 42's weekday line asked
  // "… falls on a weekday daytime (9am–6pm). Free then?" with the preset off: Nantes read it against "No steps during
  // your busy times"). Busy times switched on are asked once, in the "Before your recipe" sheet.
  // Round 49 (2): the one planner while the weekday "No" replans, unseen but for its "Before your recipe" sheet.
  const weekdaySheetHost = weekdayHost && destination==='recipe' ? <div className="bh-plan-sheet-only" data-weekday-host aria-busy={!weekdayHost.settled||undefined}>
    {tab==='custom'?renderCustomScheduler(customStarterStepId !== null?'plan':'all',{sheetHost:true}):renderSimpleScheduler({sheetHost:true})}</div> : null;

  // Round 71 (owner): the Recipe's and the Shopping list's yeast line opens the yeast sheet while the recipe is made with
  // commercial yeast and nothing is in the bowl yet (a recorded mix or preferment keeps the yeast it was made with).
  const yeastChoiceOn = recipeGenerated && (yeastType === 'instant' || yeastType === 'active_dry' || yeastType === 'fresh') && !isUnleavened && !execution && !mixExecution;
  const yeastChoice = React.useMemo(() => yeastChoiceOn ? {type: yeastType as CommercialYeast, open: () => setYeastSheetOpen(true)} : null, [yeastChoiceOn, yeastType]);
  const yeastSheet = yeastSheetOpen && yeastChoice ? (() => {
    const total = recipe ? recipeYeastTotal(recipe) : undefined;
    const idy = total && total > 0 ? total / (YEAST_TYPES[yeastChoice.type]?.conversion || 1) : null;
    const amount = (yt: CommercialYeast) => { if (idy === null) return undefined; const g = idy * (YEAST_TYPES[yt]?.conversion ?? 1); return g >= 10 ? `${Math.round(g)} g` : formatYeastDose(g, locale); };
    const names = {instant: t('recipe.yeastNames.instant'), active_dry: t('recipe.yeastNames.active_dry'), fresh: t('recipe.yeastNames.fresh')};
    return <YeastTypeSheet fr={fr} current={yeastChoice.type} names={names} amounts={{instant: amount('instant'), active_dry: amount('active_dry'), fresh: amount('fresh')}}
      onChoose={pickYeastType} onClose={() => setYeastSheetOpen(false)} />;
  })() : null;

  // Round 73 (1), below the total since round 114: the three or four decisions behind this bake's numbers, from the
  // recipe's own calculation (`recipeWhyRows`), its oven and busy-time facts, then the way to About.
  /** Round 114: at the foot of the Recipe, as in Menu: keep the bake in the account, share the recipe. */
  const recipeFoot=()=><div className="bh-recipe-foot" data-recipe-foot><KeepInAccount fr={fr} saving={cloudSaveState==='saving'} saved={!!sessionSaved&&!!user} onKeep={saveCurrentSession}/><button type="button" className="bh-act" onClick={shareCurrentSession}>{fr?'Partager la recette':'Share recipe'}</button></div>;
  const whyRecipe=()=>{
  const r=displayRecipe ?? recipe;
  if(!r||!styleKey||!eatTime||!schedule||isUnleavened)return recipeGuardLine&&<p data-recipe-guard style={{margin:'2px 0 0',fontSize:14,color:'var(--ash)'}}>{recipeGuardLine}</p>;
  const hydSum=recommendedHydration(styleKey,ovenType as OvenType,kitchenTemp,humidity,recipeFlourBlend(styleKey,'custom',flourChosen?flourBlend:undefined),mixerType ?? 'hand');
  const basis=flourChosen?flourWaterBasis(flourBlend,locale):null;
  const rows=recipeWhyRows({locale,styleKey,ovenType:ovenType??null,hydration:enrichedDirectOnly||r.enrichment||!Number.isFinite(r.hydration)?null:r.hydration,manualHydration:manualHydration!==undefined,recommended:hydSum.total,sum:hydSum,flourMeasured:!!basis?.measured,
    fixedYeast:!r.sourdough&&yeastPctOverride===undefined&&fixedYeastDough(styleKey,manualSugar??BREAD_STYLES[styleKey as keyof typeof BREAD_STYLES]?.sugar??0),yeast:r.sourdough&&Number.isFinite(r.sourdough.starterPctMin)?{kind:'levain',pct:levainPlannedPct(r.sourdough),source:starterPctOverride!==undefined?'baker':levainLowered?'lowered':autoStarterPct!==undefined?'raised':'kitchen'}:r.yeast?{kind:'commercial',amount:r.preferment||!Number.isFinite(r.yeast.convertedGrams)?null:formatYeastDose(r.yeast.convertedGrams,locale)}:null,
    planH:(+eatTime-+startTime)/3600000,fridgeH:schedule.totalColdHours??0,kitchenC:kitchenTemp,doughC:r.targetDoughTemp ?? r.thermal?.targetDoughTemp ?? null,
    preferment:r.preferment&&(prefermentType==='poolish'||prefermentType==='biga')&&prefOffsetH>0?{type:prefermentType,pct:prefermentFlourPct ?? prefPctDefault,hours:prefOffsetH,place:prefermentType==='biga'&&!prefGoesInFridge?'cool':prefGoesInFridge?'fridge':'room'}:null,
    temp:c=>displayTemp(c,units,locale)});
  return <><details data-why-recipe style={{margin:'-20px 0 0',fontSize:15,color:'var(--ash)'}}>
    <summary className="bh-chevron" style={{display:'block',lineHeight:'44px',cursor:'pointer',color:'var(--terra)'}}>{fr?'Pourquoi cette recette\u00a0?':'Why this recipe?'}</summary>
    <dl data-why-rows style={{margin:'14px 0 0',display:'grid',gap:10,lineHeight:1.45}}>
      {rows.map(row=><div key={row.key} data-why-row={row.key}><dt style={{fontWeight:650,color:'var(--char)'}}>{row.lead}</dt><dd style={{margin:0}}>{row.text}</dd></div>)}
    </dl>
    {/* Round 75 (4): where the models rest on fewer sources (the methodology's lower-confidence regimes), one line of
      advice each, in the panel's own quiet type: no score, no warning. */}
    {confidenceLines({kitchenC:kitchenTemp,planH:(+eatTime-+startTime)/3600000,fridgeH:schedule.totalColdHours??0,sourdough:!!r.sourdough,poolishInFridge:!!r.preferment&&prefermentType==='poolish'&&prefGoesInFridge,noFingerTest:bakeType==='bread'&&(!!getBreadProtocol(styleKey)||!!schedule.coldRetard2Start&&!!schedule.coldRetard2End&&+schedule.coldRetard2End>=+(schedule.preheatStart??schedule.bakeStart)-60000)},locale).map(line=><p key={line.key} data-why-check={line.key} style={{margin:'10px 0 0'}}>{line.text}</p>)}
    {recipeGuardLine&&<p data-recipe-guard style={{margin:'10px 0 0'}}>{recipeGuardLine}</p>}
    <p style={{margin:'10px 0 4px'}}><a data-why-how href={fr?'/fr/how-it-works':'/how-it-works'} onClick={()=>markPageBack()} style={{display:'inline-flex',alignItems:'center',minHeight:44,color:'var(--terra)',textDecoration:'underline',textUnderlineOffset:3}}>{fr?'Comment Baker Hub calcule →':'How Baker Hub calculates →'}</a></p>
  </details></>;
  };
  /** After "Not yet": the plan that starts now, said on the step itself in Preparation, above the page elsewhere. */
  const rescueCard=rescue&&recipeGenerated&&!showProductHome&&!showWelcomeBack&&!bakedDone&&eatTime?(()=>{
          const now=Date.now(),when=(ms:number)=>statusTime(ms,now,fr),renew=!!rescueRemake?.plan&&(rescueRemake.plan.sameBake||!rescuePlan),plan=renew?rescueRemake!.plan:rescuePlan,kind:RescueKind=renew?'preferment':rescue.kind,other=!rescueRemake?null:renew?rescuePlan:rescueRemake.plan;
          const prefName=prefermentType==='biga'?(fr?'la biga':'the biga'):(fr?'le poolish':'the poolish');
          const yeast=plan&&plan.yeastFrom!==undefined&&plan.yeastTo!==undefined&&formatYeastDose(plan.yeastFrom,locale)!==formatYeastDose(plan.yeastTo,locale)/* round 150 (Rosa): never "1.3 g (was 1.3 g)" */
            ?(fr?` avec ${formatYeastDose(plan.yeastTo,'fr')} de levure (au lieu de ${formatYeastDose(plan.yeastFrom,'fr')})`:` with ${formatYeastDose(plan.yeastTo,'en')} of yeast (was ${formatYeastDose(plan.yeastFrom,'en')})`):'';
          const act=kind==='preferment'
            ?(fr?`Préparez ${renew?'un nouveau poolish':prefName} maintenant${plan&&plan.mix!==+startTime?` et pétrissez à ${when(plan.mix)}`:''}`:`Make ${renew?'a new poolish':prefName} now${plan&&plan.mix!==+startTime?` and start the dough at ${when(plan.mix)}`:''}`)
            :(fr?`Pétrissez maintenant${yeast}`:`Start the dough now${yeast}`);
          // "at 7:30pm" today, "on Fri 18 Dec · 7:30pm" another day (FR « à 19h30 », « le ven. 18 déc. · 19h30 »).
          const today=(ms:number)=>new Date(ms).toDateString()===new Date(now).toDateString();
          const on=(ms:number)=>`${today(ms)?(fr?'à':'at'):(fr?'le':'on')} ${when(ms)}`;
          const short=(ms:number)=>today(ms)?`${fr?'à':'at'} ${formatClock(new Date(ms),locale)}`:`${new Date(ms).toLocaleDateString(fr?'fr-FR':enDateTag(),{weekday:'short'})} ${formatClock(new Date(ms),locale)}`;
          // Round 117 (F2): the poolish's own age and limit, before what to do about it.
          const past=rescueRemake?new Date(Math.floor(rescueRemake.until/900000)*900000):null;
          const pastAt=past?`${past.toDateString()===new Date(now).toDateString()?'':`${past.toLocaleDateString(fr?'fr-FR':enDateTag(),{weekday:'short'})} `}${formatClock(past,locale)}`:'';
          const old=!past?'':fr?`Votre poolish est passé\u00a0: il était bon jusqu’à ${pastAt}. `:`Your poolish is past its best: it was good until ${pastAt}. `;
          // Round 117 (F6): the night steps of the plan, before the tap that takes it.
          const nightOf=(k:RescueKind,p:RescuePlan|null)=>{if(!p)return '';const start=rescueStart(k),steps=nightHandsOn([...actionsOf(k==='preferment'?p.mix:start,p.bake,p.shape)],blocks).filter(a=>!/^(mix|autolyse)/.test(a.id)||+a.at-start>3600000)
              // Round 151: a step before the baker's own bedtime is not "at night" (the fridge at 11:00pm, asleep from 11:00pm).
              .filter(a=>!blocks.some(b=>b.label?.endsWith(' night')&&+a.at<=+b.from&&+b.from-+a.at<=7200000));
            const said=nightStepsLine(steps,fr,commercialMethod==='poolish'||commercialMethod==='biga'?commercialMethod:null);// Round 124 (p7): only the night's steps are named: a plan with folds at 9:45pm and 10:15pm read "has a fold at 10:15pm".
            return said?` ${said.replace(/^This/,'At night, this').replace(/^Ce/,'La nuit, ce')}`:'';};
          // Round 121 (p7): a shaping that moves to another day is said too ("dinner unchanged" hid a Saturday 7:00 job).
          const shapeOf=(k:RescueKind,p:RescuePlan|null)=>{const was=schedule?.divideBallTime,at=p?actionsOf(k==='preferment'?p.mix:rescueStart(k),p.bake,p.shape).find(a=>a.id==='divide')?.at:undefined;
            return at&&was&&at.toDateString()!==was.toDateString()&&at.toDateString()!==new Date(rescueStart(k)).toDateString()?(fr?` Façonnage ${when(+at)}.`:` Shaping moves to ${when(+at)}.`):'';};
          // Round 155 (Élodie: 40 minutes late, the brioche shaped in the morning instead of the evening, one hour of rise left of four):
          // the bake time's own line, before the tap that takes the plan, with the bake that gives the rise in full.
          const cutOf=(k:RescueKind,p:RescuePlan|null)=>{if(!p||!styleKey||!mixerType)return '';
            const acts=actionsOf(k==='preferment'?p.mix:rescueStart(k),p.bake,p.shape),exit=acts.filter(a=>/^cold-out/.test(a.id)).pop()?.at,cut=softRiseCut({exit:exit??null,start:new Date(p.mix),bake:new Date(p.bake),styleKey,kitchenTemp,preheatMin:planPreheatMin,mixerType,numItems,mixingBatches:selectedMixingBatches,planLadder});
            if(!cut||!exit)return '';const best=new Date(Math.round((+exit+cut.freeH*3600000)/900000)*900000);
            return ` ${softRiseWords(Math.round(cut.outH*4)/4,Math.round(cut.freeH*4)/4,fr,bakerHours)}${fr?`, donc une cuisson vers ${formatClock(best,locale)}.`:`, so a bake at about ${formatClock(best,locale)}.`}`;};
          const line=!plan?(fr?'Aucun plan ne part de maintenant pour cette cuisson.':'No plan starts now for this bake.')
            :plan.sameBake?(fr?`${act} : la cuisson reste ${on(plan.bake)}.`:`${act}: the bake stays ${on(plan.bake)}.`)
            :(fr?`${act} : la cuisson sera ${on(plan.bake)} (au lieu de ${when(+eatTime)}).`:`${act}: the bake will be ${on(plan.bake)} (was ${when(+eatTime)}).`);
          const hour=new Date(+eatTime).getHours();
          const meal=hour>=17?(fr?'dîner inchangé':'dinner unchanged'):hour>=11&&hour<15?(fr?'déjeuner inchangé':'lunch unchanged'):(fr?'cuisson inchangée':'bake unchanged');
          const label=!plan?(fr?'Choisir une heure de cuisson':'Choose a bake time'):plan.sameBake?(fr?`Commencer · ${meal}`:`Start now · ${meal}`):(fr?`Commencer · cuisson ${short(plan.bake)}`:`Start now · bake ${short(plan.bake)}`);
          return <section className="bh-start-status" data-rescue={!plan?'none':plan.sameBake?'same':'moved'} aria-label={fr?'Nouveau plan':'Updated plan'}>
            <p data-rescue-line>{old}{line}{((n,s)=>n+(n&&n.includes(s.match(/\d+(?::|h)\d\d(?:am|pm)?/)?.[0]??'-')?'':s))(nightOf(kind,plan),shapeOf(kind,plan))/* never the same time twice */}{cutOf(kind,plan)}</p>
            <div className="bh-start-actions"><button type="button" data-rescue-start style={{...NEXT_CTA,whiteSpace:'nowrap'}} onClick={plan?()=>acceptRescue(kind,plan,renew):rescueToBakeTime}>{label}</button></div>
            {other&&<button type="button" className="bh-start-link" data-rescue-other={renew?'keep':'remake'} onClick={()=>acceptRescue(renew?'mix-after':'preferment',other,!renew)}>{renew?(fr?'Pétrir avec celui-ci':'Use this one anyway'):(fr?`Refaire le poolish · cuisson ${short(other.bake)}`:`Make a new one · bake ${short(other.bake)}`)}</button>}
            <button type="button" className="bh-start-link" data-rescue-back onClick={()=>setRescue(null)}>{fr?'Retour':'Back'}</button>
          </section>;
        })():null;
  /** "Plan updated: …" once, under the step's title in Preparation, above the page elsewhere. */
  // Round 124 (p7): "put the balls back in the fridge now" was said once, before the new bake was confirmed: it stays above
  // the step until they are out again.
  const ballsBackNote=remainingNow&&remaining?.backLead!==undefined&&schedule?.coldRetard2End&&Date.now()<+schedule.coldRetard2End&&!doneStepTimes().includes(+schedule.coldRetard2End)
    ?<div className="bh-start-status" role="status" data-balls-back><p style={{margin:0}}>{locale==='fr'?`Pâtons au frigo jusqu’à ${formatClock(schedule.coldRetard2End,locale)}.`:`Balls back in the fridge until ${formatClock(schedule.coldRetard2End,locale)}.`}</p></div>
    // Round 145: a shaped loaf or tray, until it is out and its bake has come.
    :chillNow&&eatTime&&Date.now()<+eatTime+15*60000&&!doneStepTimes().includes(chillNow.to)?(()=>{const straight=chillNow.to>=+eatTime,out=Date.now()>=chillNow.to-300000,at=formatClock(new Date(chillNow.to),locale),fr=locale==='fr';
      return <div className="bh-start-status" role="status" data-dough-back><p style={{margin:0}}>{out?(straight?(fr?'Enfournez la pâte dès sa sortie du frigo.':'Bake the dough straight from the fridge.'):(fr?'Sortez la pâte du frigo maintenant.':'Take the dough out of the fridge now.')):Date.now()<chillNow.from+3600000?(fr?`Mettez la pâte au frigo maintenant, couverte, jusqu’à ${at}.`:`Put the dough in the fridge now, covered, until ${at}.`):(fr?`Pâte au frigo jusqu’à ${at}.`:`Dough in the fridge until ${at}.`)}</p></div>;})():null;
  const planMovedNote=recipeGenerated && planMoved && destination!=='batch' && destination!=='organisation' && (destination!=='protocol'||planChangeList.length>0) && eatTime ? (()=>{
  // Only what moved, and an amount only when it changes what the baker weighs.
  const at=(t:number)=>formatBakeDateTime(new Date(t),locale);
  const prepName=prefermentType==='biga'?(fr?'Préparer la biga':'Make Biga'):prefermentType==='poolish'?(fr?'Préparer le poolish':'Make Poolish'):(fr?'La préparation':'The preparation');
  const parts:string[]=[];
  if(planMoved.prepFrom!==undefined&&planMoved.prepTo!==undefined)parts.push(`${prepName} ${at(planMoved.prepTo)}`);
  if(planMoved.from!==planMoved.to)parts.push(`${fr?'Pétrir la pâte':'Start Dough'} ${at(planMoved.to)}`);
  if(planMoved.bakeFrom!==undefined)parts.push(`${fr?'Enfourner':'Bake'} ${at(+eatTime)}`);
  // The ingredients below already show new amounts. Yeast is named only when its share of the flour
  // changed (a new timing), not when it simply follows the quantity; flour never (14 Nov 2026 audit).
  const flourRatio=planMoved.flourFrom&&planMoved.flourTo?planMoved.flourTo/planMoved.flourFrom:1;
  const yeast=planMoved.yeastFrom!==undefined&&planMoved.yeastTo!==undefined&&(planMoved.yeastTypeChanged||yeastChangeMatters(planMoved.yeastFrom*flourRatio,planMoved.yeastTo))?yeastChangeLine(planMoved.yeastFrom,planMoved.yeastTo,!!planMoved.yeastTypeChanged):null;
  const flour=null;
  const qty=planMoved.qtyTo!==undefined?bakeQuantityLabel(planMoved.qtyTo,bakeType,styleKey,fr):null;
  // Round 47 (3): with the plan the baker had, every change is named before → after (steps, fridge, yeast).
  const named=changeBase!==null;
  if(named?!planChangeList.length&&!calendarOutdated&&!qty:!parts.length&&!yeast&&!flour&&!calendarOutdated&&!qty)return null;
  // Round 108 (Daniel: "a dense Plan updated box"): a quiet line with a rule on its left, no box.
  return <div data-plan-moved role="status" style={{margin:'12px 0 16px',padding:'2px 0 2px 12px',borderLeft:'2px solid var(--border)',fontSize:14,lineHeight:1.5,color:'var(--ash)',display:'flex',gap:12,alignItems:'flex-start'}}>
    <span style={{flex:1}}>
      {named?<><strong>{planChangeList.length||!qty?(fr?'Plan mis à jour':'Plan updated'):(fr?'Recette mise à jour':'Recipe updated')}</strong>{qty&&<>{' · '}{qty}</>}{planChangeList.length>0&&<>{fr?' : ':': '}<PlanChangesText changes={planChangeList} fr={fr}/></>}</>
      :<><strong>{parts.length||!qty?(fr?'Plan mis à jour':'Plan updated'):(fr?'Recette mise à jour':'Recipe updated')}</strong>{qty&&<>{' · '}{qty}</>}{parts.length>0&&<>{' · '}{parts.join(' · ')}</>}</>}
      {!named&&(yeast||flour)&&<span data-plan-amounts style={{display:'block'}}>{[yeast,flour].filter(Boolean).join(' ')}</span>}
      {calendarOutdated&&planCalendarLine}
    </span>
    <button type="button" className="bh-back-action" style={{minHeight:44,flex:'0 0 auto'}} onClick={()=>{setPlanMoved(null);setChangeBase(null);}}>OK</button>
  </div>;
})():null;
  return (
    <YeastChoiceCtx.Provider value={yeastChoice}>
    <div data-navigation-page={visiblePageKey} data-reading={bottomNavCollapsed || undefined} data-keyboard-open={keyboardOpen || undefined} data-mobile-setup={(destination==='organisation'||destination==='batch')&&!recipeGenerated?'true':undefined} style={{ minHeight: '100vh', background: 'var(--warm)' }}>
      {/* ── Sticky header + journey bar (autohide on scroll down) ── */}
      <div className="bh-header-stack" style={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        transition: 'top 0.25s ease',
      }}>
        <Header
          units={units}
          onUnitsChange={setUnitsAndPersist}
          measure={measure}
          onMeasureChange={setMeasureAndPersist}
          onLoadRecipe={loadRecipe}
          recipeGenerated={recipeGenerated}
          sessionSaved={sessionSaved}
          saving={cloudSaveState === 'saving'}
          sessionRestored={sessionRestored}
          openSessionId={shareSessionId}
          onShareSessionClose={() => setShareSessionId(null)}
          sessionSummary={(() => {
            if (!styleKey || !eatTime) return '';
            const styleName = styleDisplayName(styleKey);
            const dateStr = eatTime.toLocaleDateString(locale === 'fr' ? 'fr-FR' : enDateTag(), { weekday: 'short', day: 'numeric', month: 'short' });
            // Time only — formatTime() prefixes the weekday, and dateStr
            // already has it ("Sat 18 Jul, Sat 19:00" duplication)
            const timeStr = formatClock(eatTime, locale);
            const itemLabel = bakeType === 'bread'
              ? breadNoun(styleKey, numItems, locale === 'fr')
              : (numItems === 1 ? 'pizza' : 'pizzas');
            return `${styleName} · ${numItems} ${itemLabel} · ${dateStr}, ${timeStr}`;
          })()}
          sessionDoughSpec={tab === 'custom' && manualHydration !== undefined
            ? `${formatPercent(manualHydration, locale)} ${locale === 'fr' ? 'd’hydratation' : 'hydration'}${prefermentType !== 'none' ? ' · ' + prefermentType.charAt(0).toUpperCase() + prefermentType.slice(1) : ''}`
            : ''}
          onBeforeLocaleChange={() => {
            if (!bakeType) return;
            saveSession(buildSessionPayload());
            try { sessionStorage.setItem('bh_locale_resume', JSON.stringify({activeStep, advancedStep, setupOverview, activeTab, pizzaPartyTab, reviewMode,navigation:{batchView,protocolView,serviceView,returnTo:fillingsReturn,prepReturnToService,shoppingReturnToFillings}})); } catch {}
          }}
          onSaveSession={saveCurrentSession}
          onReviewPlan={bakeType && modeChosen ? openSetupReview : undefined}
          onOpenSandwiches={sandwichEnabled ? openLateFillings : undefined}
          onOpenPizzas={bakeType === 'pizza' ? openLateFillings : undefined}
          onSharePlan={shareCurrentSession}
          onBack={undefined}
          // Nothing to start over from on the landing page — the baker is
          // already at the start. It appears the moment they pick a bake type,
          // which is also the moment it becomes useful: it is how they switch
          // Pizza <-> Pain.
          onNewSession={bakeType ? requestNewSession : undefined}
          // Round 95 (2): the wordmark goes Home. A same-URL navigation keeps history.state, so the loaded page read the
          // entry as a reload mid-bake and reopened the section; the entry is marked as home first (the plan is saved).
          onLogo={bakeType && !showProductHome ? () => { saveSession(buildSessionPayload()); try { sessionStorage.removeItem('bh_locale_resume'); } catch {} try { history.replaceState({...history.state, bhAllSteps: undefined, bakerNavigation: {home: true}}, ''); } catch {} window.location.assign(fr ? '/fr' : '/'); } : undefined}
          homeDraft={pendingSession && !pendingSession.recipeGenerated && pendingSession.bakeType ? { name: draftNameOf(pendingSession), styleKey: pendingSession.styleKey } : homeShown && homeKeptDraft ? { name: draftNameOf(homeKeptDraft.session), styleKey: homeKeptDraft.session.styleKey } : null}
          onContinueDraft={continueDraft} onDeleteDraft={deleteDraft}
          onOpenLocalBake={openLocalBake}
          onResumeBakeEvent={(event: BakeEvent) => { void restoreFromBakeEvent(event).then(ok => { if (ok) forgetCurrentJournalBake(); }); }}
          onRebakeBakeEvent={(event: BakeEvent) => { void restoreFromBakeEvent(event, { rebake: true }).then(ok => { if (ok) forgetCurrentJournalBake(); }); }}
          onResumeJournalEntry={entry => { void openJournalEntry(entry, false); }}
          onResumeToppings={entry => { answerWelcomeBack(); if (bakeType && currentJournalId() === entry.id) { setShowProductHome(false); setShowWelcomeBack(false); openDestination('batch'); openToppingsStep(); return; } toppingsAfterOpen.current = 'menu'; void openJournalEntry(entry, false); }}
          onRebakeJournalEntry={entry => { void openJournalEntry(entry, true); }}
          openCurrentJournalRequest={journalRequest}
          openJournalEntryRequest={journalEntryRequest}
          openLibraryRequest={libraryRequest}
          onJournalEntryRemoved={journalEntryRemoved}
          onUndoJournalRemoval={undoRemovedBake}
          currentBakeActive={!!bakeType}
          onOpenProfile={() => setProfileOpen(true)}
          center={bakeNavigator}
        />

        {localSaveConflict && <div role="alert" style={{padding:16,background:'var(--warm)',color:'var(--char)'}}>
          <p>{fr ? 'Cette fournée a été modifiée dans un autre onglet.' : 'This bake was updated in another tab.'}</p>
          <button type="button" style={{minHeight:44}} onClick={() => { if(archiveLocalBake({...buildSessionPayload(),version:1,savedAt:Date.now()})) window.location.reload(); else setRestartFailed(true); }}>{fr ? 'Ouvrir la dernière version' : 'Open latest version'}</button>
        </div>}
        {profileOpen && (
          <ProfileSheet locale={locale} onClose={() => setProfileOpen(false)} />
        )}


        {restartFailed && <p role="alert">{fr ? 'Impossible de conserver ou reprendre la fournée. Vos choix restent protégés. Réessayez.' : 'Unable to preserve or restore the bake. Your choices remain protected. Please try again.'}</p>}


      </div>

      {/* ── Main content ───────────────────── */}
      <div style={{ maxWidth: '680px', margin: '0 auto', padding: `${bakeType ? '0' : 'clamp(1rem, 3vw, 1.5rem)'} clamp(1rem, 3vw, 1.5rem) ${bakeType ? 'calc(80px + env(safe-area-inset-bottom, 0px))' : 'clamp(1rem, 3vw, 1.5rem)'}` }}>

        {/* Round 61h (owner, 14 Dec, option B): round 60's one-time card is three one-time pointers on the real controls:
            after the first recipe the bar then the Menu, Preparation's bottom button on the first visit, the strip's Now
            tick on the first bake day. One at a time (a queue), once per device (`bh_pointers_v1`). */}
        <OnboardingPointers fr={fr} keyboardOpen={keyboardOpen} wanted={{bar:recipeGenerated&&destination==='recipe'&&!showProductHome,button:recipeGenerated&&destination==='protocol'&&!showProductHome}} />{/* round 145: no hint on the strip, whose title and links leave no clear place for it */}
        {renderOvenOfferSheet()}
        {yeastSheet}
        {switchAsk && <SwitchBakeDialog fr={fr} subject={switchSubjectNow()} onAnswer={answer => { void answerSwitch(answer); }} />}
        {startNowAsk && (()=>{
          // Round 72 (1): what starting now means, before anything is recorded.
          const ask=startNowAsk, close=()=>setStartNowAsk(null);
          const prefName=prefermentType==='biga'?'Biga':'Poolish';
          const dayOf=(ms:number)=>{const d=new Date(ms);return new Date().toDateString()===d.toDateString()?formatClock(d,locale):new Intl.DateTimeFormat(fr?'fr-FR':enDateTag(),{weekday:'short',day:'numeric',month:'short'}).format(d).replace(',','');};
          const keep={label:fr?'Garder mon planning':'Keep my plan',onClick:close,data:'data-start-now-keep'};
          if(ask.kind==='revised'){
            const at=(ms:number)=>formatBakeDateTime(new Date(ms),locale);
            const parts=ask.step==='preferment'
              ?[fr?`${prefName} maintenant`:`${prefName === 'Biga' ? 'Make Biga' : 'Make Poolish'} now`,`${fr?'Pétrir':'Start Dough'} ${at(ask.mix!)}`,`${fr?'cuire':'bake'} ${at(ask.bake!)}`]
              :[fr?'Pétrir maintenant':'Start Dough now',`${fr?'cuire':'bake'} ${at(ask.bake!)}`,...(ask.yeastFrom!==undefined&&ask.yeastTo!==undefined&&formatYeastDose(ask.yeastFrom,locale)!==formatYeastDose(ask.yeastTo,locale)?[fr?`levure ${formatYeastDose(ask.yeastTo,'fr')} (au lieu de ${formatYeastDose(ask.yeastFrom,'fr')})`:`yeast ${formatYeastDose(ask.yeastTo,'en')} (was ${formatYeastDose(ask.yeastFrom,'en')})`]:[])];
            return <StartNowSheet title={fr?'Commencer maintenant change le planning':'Starting now changes the plan'} line={parts.join(' · ')+'.'}
              primary={{label:fr?'Commencer avec ce planning':'Start with this plan',data:'data-start-now-revised',onClick:()=>{close();recordStartNow(ask.at,new Date(ask.mix!),new Date(ask.bake!));}}} secondary={keep} onClose={close}/>;
          }
          const subject=ask.step==='preferment'?(fr?`Votre ${prefName.toLowerCase()} est ${prefermentType==='biga'?'prévue':'prévu'}`:`Your ${prefName.toLowerCase()} is planned`)
            :ask.step==='mix'?(fr?'Votre pâte est prévue':'Your dough is planned'):ask.step==='feed'?(fr?'Le rafraîchi est prévu':'Your starter feed is planned'):(fr?'Cette étape est prévue':'This step is planned');
          const find=ask.find?{label:fr?'Trouver une cuisson dès maintenant':'Find a bake time starting now',data:'data-start-now-find',onClick:()=>{close();openProposedBakeTime(ask.at,ask.find);}}
            :ask.step==='feed'&&ask.done?{label:fr?'Trouver une cuisson dès maintenant':'Find a bake time starting now',data:'data-start-now-find',onClick:()=>{close();snapshotStartNow('feed');ask.done!();}}
            :ask.step==='other'?{label:fr?'Trouver une cuisson dès maintenant':'Find a bake time starting now',data:'data-start-now-find',onClick:()=>{close();editRecipeTiming(true);}}
            // Round 75 (5): always a way forward: the bake-time question on a proposed date.
            :{label:fr?'Trouver une cuisson dès maintenant':'Find a bake time starting now',data:'data-start-now-find',onClick:()=>{close();openProposedBakeTime(ask.at);}};
          return <StartNowSheet title={fr?'Trop tôt pour cette fournée':'Too early for this bake'} line={`${subject} ${new Date().toDateString()===new Date(ask.plannedAt).toDateString()?(fr?'à':'for'):(fr?'le':'for')} ${dayOf(ask.plannedAt)}.`.replace(/\.\.$/,'.')}
            primary={keep} secondary={find} onClose={close}/>;
        })()}
        {starterRecoveryPending&&yeastType==='sourdough'&&!showProductHome&&!showWelcomeBack&&!bakedDone&&destination!=='organisation'&&<section className="bh-start-status" role="status">
          <p>{fr?'Votre plan de levain doit être actualisé.':'Your starter plan needs updating.'}</p>
          <button type="button" className="bh-start-primary" onClick={()=>{setSetupOverview(false);setActiveStep(7);setAdvancedStep(9);openDestination('organisation');}}>{fr?'Voir les horaires':'Review timing'}</button>
        </section>}
        {missedStarterFeed&&!showProductHome&&!showWelcomeBack&&!bakedDone&&!(destination==='protocol'&&protocolView==='dough')&&<StarterFeedStatus key={`${missedStarterFeed.kind}:${+missedStarterFeed.time}`} fr={fr} plannedAt={+missedStarterFeed.time} onFed={updateStarterAfterMissedFeed} onNotYet={()=>updateStarterAfterMissedFeed()}/>}
        {!(destination==='protocol'&&protocolView==='dough')&&rescueCard}
        {homeShown && destination === 'batch' && renderHome()}

        {/* Cloud « Reprendre » — same banner, but the session lives only in
            the account (fresh device); hydrates on tap via restoreFromBakeEvent */}
        {/* Rien ne s'offre par-dessus du travail en cours. La garde ne
            regardait que le setup (!modeChosen) ; après une soirée entière,
            « Session trouvée sur votre compte » proposait une AUTRE fournée
            au moment précis où celle-ci venait de finir — et Reprendre
            l'aurait écrasée. */}
        {!showWelcomeBack && cloudResume && !bakeType && !modeChosen && !sessionRestored
          && !recipeGenerated && !hasWorkInProgress && destination === 'batch' && (
          <div style={{
            background: 'var(--warm)',
            border: '1px solid var(--border)',
            borderRadius: '18px',
            padding: '12px 16px',
            margin: '0 0 14px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            flexWrap: 'wrap',
            boxShadow: 'var(--card-shadow, 0 2px 12px rgba(43, 36, 32,0.06))',
          }}>
            <span style={{ flex: '1 1 auto', minWidth: 0 }}>
              <span style={{
                fontFamily: 'var(--font-ui)', fontSize: '11px',
                color: 'var(--smoke)', textTransform: 'uppercase',
                letterSpacing: '.08em', display: 'block',
              }}>
                {locale === 'fr' ? 'Session trouvée sur votre compte' : 'Session found in your account'}
              </span>
              <span style={{
                fontFamily: 'var(--font-ui)', fontSize: '12px',
                color: 'var(--char)', display: 'block', marginTop: '2px',
                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              }}>
                {bakeEventTitle(cloudResume)}
              </span>
            </span>
            <button
              onClick={() => {
                const ev = cloudResume;
                setCloudResume(null);
                try { sessionStorage.setItem('bh_wb_answered', '1'); } catch {}
                if (ev) void restoreFromBakeEvent(ev);
              }}
              style={{
                background: 'var(--terra)', border: 'none',
                color: 'white', cursor: 'pointer', fontSize: '16px',
                fontFamily: 'var(--font-ui)', fontWeight: 600,
                padding: '8px 16px', minHeight: 44, borderRadius: '12px', whiteSpace: 'nowrap',
              }}
            >
              {locale === 'fr' ? 'Reprendre →' : 'Resume →'}
            </button>
          </div>
        )}

        {/* ── Hero + bake type picker ── */}
        {destination === 'batch' && (
        <div ref={modeSelectorRef} style={{ textAlign: 'center', marginBottom: '16px' }}>
          {unsupportedEnrichedMethod && <div role="alert" style={{ padding: 14, marginBottom: 16, border: '1px solid var(--border)', borderRadius: 12, textAlign: 'left' }}>
            <p>{locale === 'fr' ? 'Cette recette enrichie est actuellement prévue avec de la levure et sans préferment. Votre ancien choix est conservé ; choisissez la méthode prise en charge pour créer une nouvelle recette.' : 'This enriched recipe currently supports commercial yeast and no preferment. Your saved choice is preserved; choose the supported method to create a new recipe.'}</p>
            <button type="button" onClick={() => { choosePreferment('none'); chooseYeast('instant'); setSetupOverview(false); if (tab === 'custom') setAdvancedStep(7); else setActiveStep(6); }} style={NEXT_CTA}>{locale === 'fr' ? 'Utiliser la levure instantanée sans préferment' : 'Use instant yeast without preferment'}</button>
          </div>}
          {tab === 'custom' && archivedFlourNames.length > 0 && <div role="alert" style={{ padding: 14, marginBottom: 16, border: '1px solid var(--border)', borderRadius: 12, textAlign: 'left' }}><p>{locale === 'fr' ? 'Ces farines enregistrées ne sont plus proposées dans le catalogue. Choisissez leur remplacement pour créer une nouvelle recette :' : 'These saved flours are no longer selectable. Choose replacements before creating a new recipe:'} {archivedFlourNames.join(' · ')}</p><button type="button" onClick={() => { setSetupOverview(false); setAdvancedStep(6); }} style={NEXT_CTA}>{locale === 'fr' ? 'Revoir mes farines' : 'Review my flours'}</button></div>}

          {(!bakeType||showProductHome) && (
          <div data-home-fill className="bh-home-fill">
          {/* Round 80: OpeningChoices grows the photo strips into the height left (data-filled), and then the block
              is no longer centred: the title sits under what is above it, any spare (strips at their cap) below. */}
          <div className="bh-home-fill-content">
          <h1 className={homeHasBake ? 'bh-section-title' : 'bh-page-title'} style={homeHasBake ? { margin: '0 0 8px', textAlign: 'left' } : { margin: '0 0 8px' }} data-home-heading={homeHasBake ? 'new' : 'first'}>
            {homeHasBake ? (locale === 'fr' ? 'Nouvelle fournée' : 'Start a new bake') : locale === 'fr' ? 'Que souhaitez-vous préparer\u00a0?' : 'What would you like to make?'}
          </h1>
          {!homeHasBake && <p data-home-promise style={{margin:'0 auto 20px',maxWidth:'34ch',fontSize:15,lineHeight:1.45,color:'var(--smoke)',textAlign:'center'}}>
            {locale === 'fr' ? 'On planifie à rebours de l’heure où vous enfournez.' : 'We plan back from when you want to bake.'}
          </p>}
          <StylePhotoPreload />

          {/* Round 146 (Ana, and two bakers before her: "more than half a screen of nothing"): small only under a bake's own card. */}
          <OpeningChoices fr={fr} onSelect={selectBakeType} compact={!!homePlan?.primary || !!homePlan?.rateLast} under={homeHasBake}/>
          </div>

          </div>
          )}

        </div>
        )}

{/* Preparation and Baking & serving open on their own title and one line with the times
    (14 Nov 2026 audit: a small "Overview" label was all they had). */}
{/* Round 78: Preparation is a direct guide: its step's title heads the page; the section's name stays for screen readers.
    Round 81: Baking & serving too. */}
{recipeGenerated && compactBakeContext && (destination==='protocol'&&protocolView==='dough'||destination==='service'&&serviceView==='dough') && eatTime && <h1 className="bh-page-title bh-visually-hidden" data-section-title>{destination==='protocol'?(fr?'Préparation':'Preparation'):(fr?'Cuisson & service':'Baking & serving')}</h1>}
{recipeGenerated && compactBakeContext && (destination==='protocol'&&protocolView!=='dough'||destination==='service'&&serviceView!=='dough'&&!pizzaCardsView) && eatTime && <div data-section-title style={{margin:'4px 0 8px'}}>
  <h1 className="bh-page-title" style={{margin:'0 0 2px'}}>{destination==='protocol'?(fr?'Préparer les garnitures':bakeType==='pizza'?'Prepare the toppings':'Prepare the fillings'):(fr?'Cuisson & service':'Baking & serving')}</h1>
  {/* Round 46 (B): the subline says what the page is: "All 8 steps, in order · Sat 9:45am → Sun 11:30am" (the guide
      writes the count into the slot, so the page does not re-render for it). */}
  <p data-section-times style={{margin:0,fontSize:16,color:'var(--ash)'}}>{destination==='protocol'?(()=>{const n=bakeType==='pizza'?Object.values(pizzaPartyQtys).reduce((sum,q)=>sum+Math.max(0,q),0):0;const by=toppingsBy.charAt(0).toUpperCase()+toppingsBy.slice(1);return n?`${fr?`Pour ${n} pizza${n>1?'s':''}`:`For ${n} pizza${n>1?'s':''}`} · ${toppingsBy}`:by;})():formatBakeDateTime(eatTime,locale)}</p>
</div>}
{recipeGenerated && compactBakeContext && destination==='shopping' && bakeType!=='pizza' && <h1 className="bh-page-title bh-bake-title bh-visually-hidden">{bakeName || bakeAutoTitle}</h1>}
{/* The Pizzas page opens on its own question; the bake's name and day add nothing to choosing (13 Nov 2026). */}
{/* The bake's name and summary head the Recipe only: My choices lists the same facts in its rows,
    and Fillings has its own question (14 Nov 2026 audit). */}
{recipeGenerated && destination==='recipe' && !browsingFillings && <div className="bh-bake-context" style={{padding:'0 0 4px'}}>{(()=>{
  const title=bakeName || bakeAutoName;
  // The bake title is the page heading wherever the view has none of its own:
  // setup steps, the pizza lists and the pizza shopping list carry their own H1.
  // On the Recipe it is renamed in place.
  void title;
  const field=<BakeTitleField value={bakeName} auto={bakeAutoName} fr={fr} onCommit={setBakeName}/>,photo=styleKey?ALL_STYLES[styleKey]?.image:undefined;
  return photo?<PageCover src={photo} kind="recipe">{field}</PageCover>:field;
})()}<p data-bake-summary style={{margin:0,display:'flex',flexWrap:'wrap',columnGap:20}}>{(()=>{
  // Two actions (round 114): the date and time opens the bake time, the quantity opens Quantity. The words are the
  // summary line's own ("Sun 22 Nov · 7:00pm" and "4 × 260 g"), so the title above never repeats.
  const each=styleKey&&(bakeType==='pizza'||(!bakeName.trim()&&itemWeight>0))?displayWeight(Math.round(itemWeight),units,locale):null;
  const line=recipeSummaryLine(bakeType,styleKey,numItems,eatTime,locale,each,!bakeName.trim());
  const cut=eatTime?line.split(' · '):[];
  const when=cut.length>2?cut.slice(0,2).join(' · '):null,what=when?cut.slice(2).join(' · '):line;
  return <>{when&&<button type="button" className="bh-act" data-summary-time aria-expanded={movesAlone?bakeTimeOpen:undefined} aria-label={fr?`Changer l’heure\u00a0: ${when}`:`Change bake time: ${when}`} onClick={()=>{if(movesAlone){setRedivideOpen(false);setBakeTimeOpen(open=>!open);}else editRecipeTiming();}}>{when}<Chevron up={moveMixAt!==undefined&&bakeTimeOpen}/></button>}
  <button type="button" className="bh-act" data-summary-edit aria-label={fr?`Modifier mes choix\u00a0: ${what}`:`Edit choices: ${what}`} onClick={()=>editQuantity()}>{what}<Chevron up={doughIsMixed&&redivideOpen}/></button></>;
})()}</p>
{mixAsk&&!doughIsMixed&&<div data-mix-first role="group" aria-label={fr?'Avez-vous pétri la pâte\u00a0?':'Did you mix the dough?'} style={{display:'flex',flexDirection:'column',gap:8,padding:'4px 0 10px',fontSize:15,lineHeight:1.45,color:'var(--char)'}}>
  <p style={{margin:0}}>{fr?`Avez-vous pétri la pâte (prévu à ${formatClock(startTime,locale)})\u00a0?`:`Did you mix the dough (planned for ${formatClock(startTime,locale)})?`}</p>
  <span style={{display:'flex',flexWrap:'wrap',gap:8}}>
    <button type="button" data-mix-first-yes style={{...SECONDARY_CTA,width:'auto',minHeight:44,padding:'8px 14px'}} onClick={()=>{const count=mixAsk==='count';recordGuideMix(true);setMixAsk(false);if(count)setRedivideOpen(true);else setBakeTimeOpen(true);}}>{fr?'Oui':'Yes'}</button>
    <button type="button" data-mix-first-no style={{...SECONDARY_CTA,width:'auto',minHeight:44,padding:'8px 14px'}} onClick={()=>{if(mixAsk==='count'){setMixAsk(false);editQuantity(true);}else editRecipeTiming(true);}}>{fr?'Pas encore':'Not yet'}</button>
  </span></div>}
{redivideOpen&&doughIsMixed&&<RedivideEditor key={numItems} fr={fr} pizza={bakeType==='pizza'} count={numItems} eachG={itemWeight} bounds={weightBounds} shaped={ballsShaped} canReshape={canReshape}
  quantity={n=>bakeQuantityLabel(n,bakeType,styleKey,fr)} weight={g=>displayWeight(Math.round(g),units,locale)} onApply={n=>{chooseNumItems(n);setRedivideOpen(false);}} onClose={()=>setRedivideOpen(false)}/>}
{bakeTimeOpen&&moveMixAt!==undefined&&eatTime&&<RemainingTimingEditor fr={fr} mixAt={moveMixAt} notMixed={recordedMixAt===undefined&&!mixedByLater} onMore={recordedMixAt===undefined&&!mixedByLater?()=>{setBakeTimeOpen(false);editRecipeTiming(true);}:undefined} bakeAt={eatTime} describe={describeBakeMove} onApply={bake=>{const applied=moveBakeAfterMix(bake);if(applied)setBakeTimeOpen(false);return applied;}} onClose={()=>setBakeTimeOpen(false)}/>}
{(()=>{const last=lastTimeParts(previousRating,previousNote,fr);return last&&<p data-previous-note style={{margin:'8px 0 0',fontSize:15,color:'var(--ash)'}}><strong>{last.lead}</strong>{last.text}</p>;})()}
</div>}
{/* Round 17 (finding 7): not in Preparation, whose heading already gives the plan's new times (one note at most
    above its steps besides the night line). */}
{!(destination==='protocol'&&protocolView==='dough')&&planMovedNote}



{showBakeTypeChooser&&bakeType&&<BakeTypeChooser fr={fr} current={bakeType} onChoose={selectBakeType} onClose={()=>setShowBakeTypeChooser(false)}/>}
{recipeGenerated && protocolStale && ['recipe','shopping','protocol','service'].includes(destination) && <section role="status" data-stale-card className="bh-stale-card" style={{border:'1px solid var(--gold)',borderRadius:14,padding:'14px 16px',margin:'12px 0',background:'var(--warm)'}}>
  <p style={{margin:'0 0 10px',fontSize:16,fontWeight:700,color:'var(--char)'}}>{staleChange.sentence}</p>
  <span style={{display:'flex',flexWrap:'wrap',alignItems:'center',gap:'8px 18px'}}>
    <button type="button" style={{...NEXT_CTA,width:'auto',flex:'0 1 auto',padding:'0 18px'}} onClick={()=>{if(canGenerate)stayAfterUpdateRef.current=destination;finishSetupEdit();}}>{canGenerate?(fr?'Mettre à jour ma recette':'Update my recipe'):(generationBlocker?.action??(fr?'Ajuster la recette':'Adjust recipe'))}</button>
    {staleChange.undo&&<button type="button" data-stale-keep className="bh-back-action" style={{minHeight:44}} onClick={staleChange.undo.run}>{staleChange.undo.label}</button>}
  </span>
</section>}
{/* The section stays readable underneath, dimmed and inactive, until the recipe is updated. */}
<div inert={recipeGenerated && protocolStale && ['recipe','shopping','protocol','service'].includes(destination)} style={recipeGenerated && protocolStale && ['recipe','shopping','protocol','service'].includes(destination)?{opacity:.45}:undefined}>



          {bakeType && !showProductHome && destination==='batch' && !browsingFillings && <section className="bh-batch-content">
            {batchView==='style' ? <>
              <h1 className="bh-page-title">{bakeType==='bread'?(fr?'Choisissez votre pain':'Choose your bread'):(fr?'Quel style de pizza ?':'Which pizza style?')}</h1>
              {/* Round 65 (review 17): one lightly tinted row that says where it goes. */}
              <a href={`/${locale}/with-my-base?family=${bakeType}`} data-existing-base-row style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,minHeight:48,margin:'0 0 12px',padding:'8px 14px',borderRadius:12,background:'var(--cream)',color:'var(--char)',fontSize:15,textDecoration:'none'}}><span>{bakeType==='bread'?(fr?'J’ai déjà une pâte ou du pain':'I already have dough or bread'):(fr?'J’ai déjà ma pâte':'I already have my dough')}<span style={{display:'block',fontSize:13,color:'var(--ash)'}}>{bakeType==='bread'?(fr?'Directement aux garnitures':'Go straight to fillings'):(fr?'Directement au four et aux garnitures':'Go straight to the oven and toppings')}</span></span><span aria-hidden="true" style={{color:'var(--terra)'}}>→</span></a>
                {!styleKey&&<p id="bh-style-choice-hint" className="bh-visually-hidden">{fr?(bakeType==='bread'?'Choisissez un pain pour continuer.':'Choisissez un style de pizza pour continuer.'):(bakeType==='bread'?'Choose a bread to continue.':'Choose a pizza style to continue.')}</p>}
              <StylePicker bakeType={bakeType} selected={styleKey} onSelect={selectStyle} selectedNote={styleKey==='neapolitan'?{key:'neapolitan',node:(()=>{
                // Round 73 (6): where this bake departs from the Naples reference, from this bake's own figures.
                const oven=(ovenType ?? 'home_oven_standard') as OvenType;
                const r=recipeGenerated?(displayRecipe ?? recipe):null;
                const hyd=r&&Number.isFinite(r.hydration)?r.hydration:recommendedHydration('neapolitan',oven,kitchenTemp,humidity,recipeFlourBlend('neapolitan','custom',flourChosen?flourBlend:undefined),mixerType ?? 'hand').total;
                const rows=neapolitanAdaptations({locale,ovenType:oven,ovenName:ovenType?(ovenDisplayName ?? ''):(fr?'Four de cuisine':'Home oven'),hydration:hyd,bakeMinutes:homeOvenBakeMinutes(oven),
                  planH:schedule&&eatTime&&recipeGenerated?(+eatTime-+startTime)/3600000:null,fridgeH:schedule?.totalColdHours ?? 0,temp:c=>displayTemp(c,units,locale)});
                if(!rows.length)return null;
                return <details data-style-adaptations style={{margin:'-8px 0 -10px',padding:'0 12px',fontSize:14,color:'var(--ash)'}}>
                  <summary className="bh-chevron" style={{display:'block',lineHeight:'44px',cursor:'pointer',color:'var(--terra)'}}>{fr?'Référence traditionnelle et adaptations':'Traditional reference & adaptations'}</summary>
                  <table style={{width:'100%',borderCollapse:'collapse',margin:'4px 0 8px',lineHeight:1.4}}>
                    <thead><tr><th scope="col" style={{textAlign:'left'}}><span className="bh-visually-hidden">{fr?'Élément':'Item'}</span></th><th scope="col" style={{textAlign:'left',fontWeight:600,padding:'0 8px 4px 0'}}>Naples</th><th scope="col" style={{textAlign:'left',fontWeight:600,paddingBottom:4}}>{fr?'Votre fournée':'Your bake'}</th></tr></thead>
                    <tbody>{rows.map(row=><tr key={row.key} data-adaptation={row.key} style={{borderTop:'1px solid var(--border)'}}><th scope="row" style={{textAlign:'left',fontWeight:600,padding:'6px 8px 6px 0',verticalAlign:'top'}}>{row.label}</th><td style={{padding:'6px 8px 6px 0',verticalAlign:'top'}}>{row.naples}</td><td style={{padding:'6px 0',verticalAlign:'top',color:'var(--char)'}}>{row.here}</td></tr>)}</tbody>
                  </table>
                  <p style={{margin:'0 0 6px'}}><a data-neapolitan-guide href={fr?'/fr/neapolitan-pizza':'/neapolitan-pizza'} onClick={()=>markPageBack()} style={{display:'inline-flex',alignItems:'center',minHeight:44,color:'var(--terra)',textDecoration:'underline',textUnderlineOffset:3}}>{fr?'La pizza napolitaine à la maison →':'Neapolitan pizza at home →'}</a></p>
                </details>;})()}:undefined} />
              <BottomActions className="bh-batch-actions bh-style-confirm">
                <button type="button" className="bh-back-action" onClick={backToProducts}><BackLabel text={fr?'Étape précédente':'Previous step'}/></button>
                <button data-bh-forward type="button" disabled={!styleKey} aria-describedby={!styleKey?'bh-style-choice-hint':undefined} style={{...NEXT_CTA,opacity:styleKey?1:0.5,cursor:styleKey?'pointer':'not-allowed'}} onClick={()=>{if(!styleKey)return;setBatchView('quantity');setActiveStep(2);setAdvancedStep(2);scrollToStepTop();}}>{/* Name where the button goes; the card already says what is selected. */}{fr?'Quantité':'Quantity'} →</button>
              </BottomActions>
            </> : batchView==='kitchen' ? <>
              {questionOn(restPhoto(styleKey??'')??(styleKey?ALL_STYLES[styleKey]?.image:undefined),fr?'À quelle température reposera la pâte\u202f?':'How warm is it where the dough rests?')}
              {quickRebake&&tab==='custom'&&rebakeIntro}
              <KitchenSlider value={kitchenTemp} units={units} fr={fr} onChange={c=>{setKitchenTemp(c);if(rebakeApplied?.kitchenTemp!==undefined)setRebakeApplied(null);if(kitchenAnswered||recipeGenerated)confirmSetting('climate',c);}}/>
              {/* Round 34: asked on every bake; last time's value presets the slider and is named. */}
              {lastKitchenTemp!=null&&!recipeGenerated&&<p data-last-kitchen style={{margin:'8px 0 0',fontSize:14,color:'var(--smoke)'}}>{fr?`La dernière fois : ${displayTemp(lastKitchenTemp,units,'fr')}`:`Last time: ${displayTemp(lastKitchenTemp,units,'en')}`}</p>}
              <BottomActions className="bh-batch-actions bh-batch-actions-navigation">
                <button type="button" className="bh-back-action" onClick={()=>{setBatchView('quantity');scrollToStepTop();}}><BackLabel text={fr?'Étape précédente':'Previous step'}/></button>
                <button data-bh-forward type="button" style={NEXT_CTA} onClick={()=>{const changed=!kitchenAnswered||recipeGenerated;confirmSetting('climate',kitchenTemp);if(recipeGenerated){setPlanReplanPending(true);finishSetupEdit();}else{if(changed)setPlanReplanPending(true);
                  // Bake again of a Customized bake (round 34): the temperature, then its bake time, still in Custom.
                  if(quickRebake&&tab==='custom'){setAdvancedStep(9);setSetupOverview(false);setActiveTab('setup');scrollToStepTop();return;}
                  if(simpleStarterScreen&&!jarStarter){setBatchView('starter');scrollToStepTop();}else{if(jarStarter)adoptJarStarter(jarStarter);openBakeTimeInputs();}}}}>{recipeGenerated?setupReturnLabel:simpleStarterScreen&&!jarStarter?(fr?'Votre levain →':'Your starter →'):(fr?'Heure de cuisson →':'Bake time →')}</button></BottomActions>
            </> : batchView==='starter' ? <>
              {questionOn('/step-photos/starter-risen-v1.webp',fr?'Où est votre levain en ce moment ?':'Where is your starter now?')}
              <div role="group" aria-label={fr?'Où est votre levain en ce moment ?':'Where is your starter now?'} data-simple-starter style={{display:'grid',gap:12,marginTop:8}}>
                {([['counter',fr?'Sur le plan de travail':'On the counter'],['fridge',fr?'Au réfrigérateur':'In the fridge']] as const).map(([answer,label])=>(
                  <button key={answer} type="button" aria-pressed={simpleStarterAnswer===answer} onClick={()=>applySimpleStarterAnswer(answer)}
                    style={{textAlign:'left',padding:'18px 20px',minHeight:64,border:`1.5px solid ${simpleStarterAnswer===answer?'var(--terra)':'var(--border)'}`,borderRadius:18,background:simpleStarterAnswer===answer?'var(--cream)':'var(--card)',color:'var(--char)',fontFamily:'var(--font-ui)',fontSize:17,fontWeight:700,cursor:'pointer',boxShadow:'0 2px 12px rgba(43,36,32,.06)'}}>
                    {/* Round 51 (1): last time's answer is a tag on its own card while it is the one chosen (after the label,
                        so the answer is named first). */}
                    {label}{lastStarterAnswer===answer&&simpleStarterAnswer===answer&&<span data-starter-last data-carry-tag style={{display:'table',fontSize:13,fontWeight:600,color:'var(--terra)',background:'var(--warm)',borderRadius:20,padding:'3px 10px',marginTop:6}}>{carryNote(fr,'last')}</span>}</button>
                ))}
                {/* Round 131 (Nadia twice: "never asks or says it assumes a week"). King Arthur: a couple of feeds a day or two before for a starter kept in the fridge. */}
                {(simpleStarterAnswer==='fridge'||simpleStarterAnswer==='unknown')&&<p data-starter-assumed style={{margin:0,fontSize:15,lineHeight:1.45,color:'var(--ash)'}}>{fr?'Nous comptons environ une semaine depuis son dernier rafraîchi. Plus longtemps\u00a0? Rafraîchissez-le une fois de plus la veille.':'We count about a week since its last feed. Longer than that? Give it one extra feed the day before.'}</p>}
                {/* Round 143 (Greg: the counter answer never said what it assumed). */}
                {simpleStarterAnswer==='counter'&&<p data-starter-assumed style={{margin:0,fontSize:15,lineHeight:1.45,color:'var(--ash)'}}>{fr?'Nous comptons environ un jour depuis son dernier rafraîchi. À un autre moment ? « Personnaliser » permet de le dire.':'We count about a day since its last feed. Fed at another time? Customize lets you say when.'}</p>}
                <button type="button" className="bh-back-action" aria-pressed={simpleStarterAnswer==='ready'} onClick={()=>applySimpleStarterAnswer('ready')}
                  style={{justifySelf:'start',minHeight:44,fontWeight:simpleStarterAnswer==='ready'?700:undefined,textAlign:'left'}}>{fr?'Il est bien monté et bullé en ce moment':'It’s bubbly and risen right now'}</button>
                <button type="button" data-starter-unknown className="bh-back-action" aria-pressed={simpleStarterAnswer==='unknown'} onClick={()=>applySimpleStarterAnswer('unknown')}
                  style={{justifySelf:'start',minHeight:44,fontWeight:simpleStarterAnswer==='unknown'?700:undefined,textAlign:'left'}}>{fr?'Je ne sais pas (je viens de le recevoir)':'I’m not sure (just received it)'}</button>
              </div>
              {!simpleStarterAnswer&&<p id="bh-starter-choice-hint" className="bh-visually-hidden">{fr?'Choisissez une réponse pour continuer.':'Choose an answer to continue.'}</p>}
              <BottomActions className="bh-batch-actions bh-batch-actions-navigation">
                <button type="button" className="bh-back-action" onClick={()=>{setBatchView('kitchen');scrollToStepTop();}}><BackLabel text={fr?'Étape précédente':'Previous step'}/></button>
                <button data-bh-forward type="button" disabled={!simpleStarterAnswer} aria-describedby={!simpleStarterAnswer?'bh-starter-choice-hint':undefined} style={{...NEXT_CTA,opacity:simpleStarterAnswer?1:0.5,cursor:simpleStarterAnswer?'pointer':'not-allowed'}} onClick={()=>{if(!simpleStarterAnswer)return;if(recipeGenerated){setPlanReplanPending(true);finishSetupEdit();}else{setPlanReplanPending(true);openBakeTimeInputs();}}}>{recipeGenerated?setupReturnLabel:(fr?'Heure de cuisson →':'Bake time →')}</button></BottomActions>
            </> : <>
              {questionOn(styleKey?ALL_STYLES[styleKey]?.image:undefined,fr?'Quelle quantité de pâte ?':'How much dough?')}
              {!(quickRebake&&tab==='custom')&&rebakeIntro}
                            {renderQuantity('count')}
              {styleKey==='pain_levain'&&<div style={{marginTop:16}}><label className="bh-seed-toggle"><input type="checkbox" checked={addSeeds} onChange={event=>setAddSeeds(event.target.checked)} /> {fr?'Ajouter des graines':'Add seeds'}</label>{addSeeds && <p>{fr?'Les graines trempent à l’avance : 2 h minimum, idéalement la veille.':'Soak the seeds ahead: at least 2 hours, ideally overnight.'}</p>}</div>}
              <BottomActions className="bh-batch-actions bh-batch-actions-navigation">
                <button type="button" className="bh-back-action" onClick={()=>{if(recipeGenerated)backToSetupChoices();else {setBatchView('style');scrollToStepTop();}}}>{recipeGenerated?(fr?'Retour à mes choix':'Back to my choices'):(fr?'Étape précédente':'Previous step')}</button>
                <button data-bh-forward type="button" style={NEXT_CTA} onClick={()=>{setQtyChosen(true);setHighestStep(value=>Math.max(value,3));setAdvancedHighestStep(value=>Math.max(value,3));if(recipeGenerated)setQtyUpdatePending(true);else if(kitchenAnswered&&simpleStarterPending&&!jarStarter){setBatchView('starter');scrollToStepTop();}else if(isUnleavened||kitchenAnswered){if(jarStarter)adoptJarStarter(jarStarter);openBakeTimeInputs();}else{setBatchView('kitchen');scrollToStepTop();}}}>{recipeGenerated?setupReturnLabel:kitchenAnswered&&simpleStarterPending&&!jarStarter?(fr?'Votre levain →':'Your starter →'):isUnleavened||kitchenAnswered?(fr?'Heure de cuisson →':'Bake time →'):(fr?'Cuisine →':'Kitchen →')}</button></BottomActions>
            </>}
          </section>}

          {hasFillings&&destination==='recipe'&&!recipeGenerated&&(pizzaPartyEnabled||sandwichEnabled)&&<FillingsInvitation compact fr={fr} pizza={bakeType==='pizza'} styleKey={styleKey??''} count={numItems}
            selectedCount={Object.values(bakeType==='pizza'?pizzaPartyQtys:sandwichParty.qtys).reduce((sum,qty)=>sum+qty,0)} onChoose={openLateFillings} />}


          {/* Round 95: on the pizza cards the way back to the guide is one of the cards page's two quiet links (BakeTab). */}

          {hasFillings&&destination==='service'&&bakeType!=='pizza'&&<section className="bh-section-choices bh-preparation-tabs" aria-label={fr?'À préparer':'What to prepare'}>
            <button type="button" aria-pressed={serviceView==='dough'} onClick={()=>setServiceView('dough')}>{fr?'Guide de cuisson':'Baking guide'}</button>
            <button type="button" aria-pressed={serviceView==='fillings'} onClick={()=>setServiceView('fillings')}>{fr?'Assembler et servir':'Assemble and serve'}</button>
          </section>}
          {/* Bread: from the assembly view only; the baking guide does not repeat it (14 Nov 2026 audit). */}
          {destination==='service'&&hasFillings&&(bakeType==='pizza'||serviceView==='fillings')&&!pizzaCardsView&&serviceView!=='dough'&&<button type="button" className="bh-section-back" onClick={prepareFillingsFromService}>{prepareFillingsLabel}</button>}
          {recipeGenerated&&((destination==='protocol'&&protocolView==='dough')||(destination==='service'&&serviceView==='dough'))&&<div className="bh-local-progress" ref={setGuideProgressTarget}/>}
          {destination==='shopping'&&bakeType==='pizza'&&!recipeGenerated&&<div className="bh-section-empty"><p>{fr?'Terminez vos choix pour ajouter les ingrédients de votre pâte.':'Finish your choices to add your dough ingredients.'}</p><button type="button" style={NEXT_CTA} onClick={()=>openDestination('organisation')}>{fr?'Terminer mes choix':'Finish my choices'}</button></div>}
          {(destination==='protocol'||destination==='service')&&!recipeGenerated&&(destination==='protocol'?protocolView:serviceView)==='dough'&&<div className="bh-section-empty"><p>{fr?'Terminez vos choix pour obtenir vos étapes de préparation.':'Finish your choices to get the dough instructions.'}</p><button type="button" style={NEXT_CTA} onClick={()=>openDestination('organisation')}>{fr?'Terminer mes choix':'Finish my choices'}</button></div>}

          {/* Mode + Pizza Party — only shown after bakeType selected.
              No card frame: the toggle sits directly on the page surface. */}
          {bakeType && (
            <div style={{ padding: '2px 0' }}>

              {/* There is no mode screen: setup leads to the bake time, and customizing
                  continues from there or from My bake (see the redirect effect). */}



            </div>
          )}


        {/* ════════════ GUIDED ════════════ */}
        {tab === 'simple' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

            {/* ── Setup tab content ── */}
            <div style={{ display: destination === 'organisation' && !!bakeType && modeChosen ? 'flex' : 'none', flexDirection: 'column', gap: '16px' }}>

            {/* ── Summary bar: one collapsed line while going forward, a
                   sheet of every step on demand. It lives inside the
                   modeChosen gate, so the opening mode page carries no bar —
                   nothing decided yet, nothing to navigate to, and a progress
                   bar at zero is a discouraging way to greet someone. ── */}
            {/* Back from the recipe lands here, not on whichever step
                was open when they left. "Back" after a recipe exists
                means "what did I choose", not "where was I typing". */}
            {/* Guarded on recipeGenerated, not just the flag. The overview
                answers "what did I choose" — a question that only exists
                after there is something to come back to. Any path that
                left the flag set (a reset, a fresh start after browsing
                the summary) heals itself here instead of dropping a
                first-time baker onto a review screen. */}
            {setupOverview && (
              <SetupReview
                nameField={recipeGenerated?<BakeNameRow value={bakeName} auto={bakeAutoName} fr={fr} onCommit={setBakeName}/>:undefined}
                kitchenRow={!isUnleavened&&kitchenAnswered?{value:`${displayTemp(kitchenTemp,units,fr?'fr':'en')}`,onClick:()=>{captureEditReturn();openDestination('batch');setBatchView('kitchen');scrollToStepTop();}}:undefined}
                starterRow={simpleStarterScreen&&simpleStarterLabel?{value:simpleStarterLabel,onClick:()=>{captureEditReturn();openSimpleStarter();}}:undefined}
                stale={protocolStale||planReplanPending}
                flow={simpleFlow}
                reviewValues={{ 3: simpleOvenReview, 7: reviewTiming }}
                reviewLabels={{ 3: fr ? 'Four' : 'Oven' }}
                fineTuneRow={fineTunedSimple && recipeGenerated && reviewDough ? {value: reviewDough, onClick: () => { setSetupOverview(false); openAdjust(); }} : undefined}
                busyRow={reviewBusy?{value:reviewBusy,onClick:()=>{setSetupOverview(false);setBakeTimeQuestion(true);simpleFlow.onJump(7);}}:undefined}
                suggestedRows={simpleSuggestedRows}
                modeChip={{ value: 'simple', onClick: customizeFromSimple, label: customizeRowLabel }}
                hideSuggested
                onJump={id => { setSetupOverview(false); if(id===7)setBakeTimeQuestion(true); simpleFlow.onJump(id); }}
                returnLabel={recipeGenerated?setupReturnLabel:undefined}
                forward={recipeGenerated&&!protocolStale&&(!fillingsReturn||(fillingsReturn.destination==='recipe'&&!fillingsReturn.forward))?{label:`${(fr?'Liste de courses':'Shopping list')} →`,onClick:()=>{setFillingsReturn(null);openDestination('shopping');}}:undefined}
                onBackToRecipe={finishSetupEdit}
              />
            )}
            <div ref={simpleSwipeRef} style={{ display: setupOverview ? 'none' : undefined }}>

            {/* Simple confirms practical context once; editors remain optional. */}
            <StepPage flow={simpleOrganisationFlow} id={3} nextOverride={
              <button data-bh-forward type="button" disabled={!ovenType || !mixerType || (!isUnleavened && !yeastType)} style={{...NEXT_CTA,opacity:(!ovenType || !mixerType || (!isUnleavened && !yeastType)) ? 0.5 : 1}} onClick={()=>simpleFlow.onNext(3)}>{fr?'Heure de cuisson →':'Bake time →'}</button>
            }>
              <button type="button" className="bh-section-back" onClick={()=>{setAwaitingRecipeChoice(false);chooseMode('custom');openSetupStep(3,true);}}>{fr?'Personnaliser mon matériel →':'Customize my equipment →'}</button>
              <ClimatePicker
                kitchenTemp={kitchenTemp} humidity={humidity}
                fridgeTemp={fridgeTemp} mode="simple" hideKitchen
                showFridge={!isUnleavened && (!!schedule?.totalColdHours || prefGoesInFridge || yeastType==='sourdough')}
                units={units}
                flourInFridge={flourInFridge} onFlourInFridgeChange={setFlourInFridge}
                onChange={(t, h, f) => { if(t!==kitchenTemp)confirmSetting('climate',t); setKitchenTemp(t); setHumidity(h); setFridgeTemp(f); }}
              />


              {!isUnleavened && <details open={!yeastType ? true : undefined} style={{marginTop:20}}>
                <summary className="bh-chevron" style={{minHeight:44,cursor:'pointer',padding:'10px 0'}}>{fr?'Ma levure':'My yeast'} · {yeastType ? localName(YEAST_TYPES[yeastType]) : (fr?'Choisir':'Choose')} <span style={{color:'var(--terra)'}}>— {fr?'Modifier':'Change'}</span></summary>
              <YeastHelper
                selected={yeastType}
                onSelect={value=>{chooseYeast(value);confirmSetting('yeast',value);}}
                onClose={() => {}}
                disabledIds={enrichedDirectOnly || (breadProtocol && !breadProtocol.supportedPreferments.includes('levain')) ? ['sourdough'] : undefined}
                disabledNote={fr ? 'Ce pain utilise de la levure classique.' : 'This bread uses regular yeast.'}
                styleKey={styleKey}
              />
              </details>}
              {prefermentType !== 'none' && <p style={{fontSize:14,color:'var(--smoke)',marginTop:16}}>{fr?'Méthode conservée':'Retained method'} · {prefermentType === 'levain' ? (fr?'Levain':'Sourdough') : prefermentType}</p>}
            </StepPage>

            {/* ─── STEP 8: Scheduler ───────────────── */}
            <StepPage flow={simpleOrganisationFlow} id={7} backOverride={simpleClashCardBar ? backToGoodPlanBack : undefined} nextOverride={collectingBakeTime ? <div className="bh-generate-slot" ref={setGenerateSlot}/> : bakeTimeOnly && eatTime ? (simpleDecisionPending ? <button data-bh-forward type="button" style={NEXT_CTA} onClick={()=>setDecisionSheet('return')}>{setupReturnLabel}</button> : !scheduleCandidateValid ? <button data-bh-forward type="button" style={NEXT_CTA} onClick={()=>setBakeTimeQuestion(false)}>{fr?'Voir le planning':'See the plan'} →</button> : undefined) : scheduleEditing ? null : !eatTime ?
              <button type="button" disabled style={{...NEXT_CTA,opacity:0.5}}>{fr?'Choisissez une date de cuisson':'Choose a bake date'}</button>
              : !scheduleCandidateValid
                // As in Custom: the normal next step waits for the plan, with the reason; it never only
                // scrolls (17 Nov 2026 retention: "Review affected times" did nothing).
                ? recipeGenerated ? (simpleClashCardBar ? <></> : backToGoodPlanButton) : <div style={{width:'100%'}}>
                    <p id="bh-plan-choice-hint" style={{fontSize:14,color:'var(--ash)',margin:'0 0 8px'}}>{simpleDecisionPending?(fr?'Choisissez une des options ci-dessus.':'Choose one of the options above.'):(fr?'Ajustez le planning ci-dessus pour continuer.':'Adjust the plan above to continue.')}</p>
                    <button data-bh-forward type="button" disabled aria-describedby="bh-plan-choice-hint" style={{...NEXT_CTA,opacity:0.55}}>{simpleOrganisationFlow.generateLabel}</button>
                  </div>
              : undefined}>
              {/* Simple assumes the kitchen temperature (shown with the plan in
                  Preparation); Custom asks for it on its own Kitchen step. */}
              {!styleKey ? (
                <NeedsStyleFirst fr={locale === 'fr'} onChoose={() => simpleFlow.onJump(1)} />
              ) : (
              planEdit||weekdayHost?null:<>{startNowProposalLine}{renderSimpleScheduler()}</>
              )}
              {/* The bake time is when it goes in the oven; a loaf then needs time to cool (16 Nov 2026:
                  a baker entered lunch time). Not for flatbreads or breads served warm. */}
              {showCoolingNote &&
                <p data-cooling-note style={{fontSize:14,lineHeight:1.5,color:'var(--ash)',margin:'12px 0 0'}}>{(()=>{const range=breadCoolingRange(styleKey??'',itemWeight,fr);if(!range)return fr?'Ce pain se tranche à froid : pour un repas, enfournez plus tôt.':'Slice this bread once cool: for a meal, bake earlier.';return fr?`Comptez ${range} de refroidissement avant de trancher : pour un repas, enfournez plus tôt.`:`Allow ${range} for the bread to cool before slicing: for a meal, bake earlier.`;})()}</p>}

              {/* One way forward. A pending decision carries its own buttons, so
                  Create waits for it; Custom stays reachable as an optional
                  detour, not a second equal choice. */}
              {/* Two equal ways forward: Simple generates the recipe from the
                  style's defaults; Custom is a real choice, described by what the
                  baker will set. A pending decision holds back Generate only. */}
              {collectingBakeTime && eatTime && +eatTime>Date.now() && (()=>{
                // Round 145: the way forward is in the bottom bar here too, as on every page.
                const inBar=(node:React.ReactElement)=>generateSlot?createPortal(node,generateSlot):null;
                if(kitchenPending)return inBar(<div data-recipe-choice><button type="button" style={NEXT_CTA} onClick={()=>{openDestination('batch');setBatchView('kitchen');scrollToStepTop();}}>{fr?'Température de la cuisine →':'Kitchen temperature →'}</button></div>);
                if(simpleStarterPending)return inBar(<div data-recipe-choice><button type="button" style={NEXT_CTA} onClick={openSimpleStarter}>{fr?'Votre levain →':'Your starter →'}</button></div>);
                // Round 71 (owner, 17 Dec): what the baker did not choose is assumed silently: no line listing Simple's oven,
                // kneading, yeast and flour (round 63/65's assumptions), and Customize is one quiet row under Generate.
                // A start within the next two hours is said on this screen, before the recipe exists.
                const soon=!simpleDecisionPending&&scheduleCandidateValid&&!isUnleavened?soonStartLabel(firstRecipeAction,Date.now(),locale):null;
                // Round 67 (06): one job per size. The start in bold 16 px ("Start Wed 1:30pm"), the effort and the night as
                // 14 px metadata under it, then what the recipe is made with; one block, so the screen keeps its height.
                const handsOn=handsOnPreview?handsOnLine(handsOnPreview.summary,{first:firstRecipeAction,now:Date.now(),locale,nightFree:handsOnPreview.nightFree,showStart:!soon,latestEvening:handsOnPreview.latestEvening,deepNight:handsOnPreview.deepNight}):null;
                const meta=handsOn?.start?handsOnLine(handsOnPreview!.summary,{first:firstRecipeAction,now:Date.now(),locale,nightFree:handsOnPreview!.nightFree,showStart:false,latestEvening:handsOnPreview!.latestEvening,deepNight:handsOnPreview!.deepNight}).variants:handsOn?.variants;
                // Round 71 (2): tighter (gap 6, Generate at its natural height) so Customize, the quiet row under Generate, is
                // in view without scrolling on a 375 × 667 phone with two busy chips (globals.css scopes the rest).
                return <div data-recipe-choice style={{display:'grid',gridTemplateColumns:'minmax(0,1fr)',gap:6,marginTop:6}}>
                  {soon&&<p data-start-soon role="status" style={{margin:0,fontSize:16,fontWeight:700,color:'var(--char)'}}>{firstRecipeActionLabel} · {soon}</p>}
                  {/* Round 70 (6): a plan that clashes keeps the preview's place: how many steps, and the way to another time. */}
                  {/* Round 70 (10): a bake too soon for the dough: the earliest bake the sheet will offer, in the same place. */}
                  {!handsOn&&simpleDecisionPending&&simpleClashCount===0&&simpleEarliest!==null&&!planSearching&&<p data-preview-earliest style={{margin:0,fontSize:16,fontWeight:700,color:'var(--char)'}}>{(()=>{const d=new Date(simpleEarliest);const same=d.toDateString()===eatTime.toDateString();const at=same?formatClock(d,locale):formatBakeDateTime(d,locale);return fr?`Cuisson au plus tôt ${at}`:`Earliest bake ${at}`;})()}</p>}
                  {!handsOn&&simpleDecisionPending&&simpleClashCount>0&&!planSearching&&<p data-preview-clashes style={{margin:0,fontSize:16,fontWeight:700,color:'var(--char)'}}>{simpleClashWords??(fr?`${simpleClashCount} conflit${simpleClashCount>1?'s':''}`:`${simpleClashCount} clash${simpleClashCount>1?'es':''}`)} · <button type="button" data-preview-change-time onClick={()=>{const input=document.querySelector<HTMLInputElement>('[data-bake-time-input], input[type="datetime-local"]');input?.focus();try{input?.showPicker?.();}catch{}}} style={{minHeight:44,padding:0,border:0,background:'transparent',font:'inherit',fontWeight:600,color:'var(--terra)',textDecoration:'underline',textUnderlineOffset:3,cursor:'pointer'}}>{fr?'changer l’heure':'change time'}</button></p>}
                  {/* Round 63 (items 1, 8): what the plan asks, read from the plan; a bread's oven and slicing times. */}
                  {(handsOn||(breadReady&&!simpleDecisionPending))&&<div data-plan-summary style={{display:'grid',gridTemplateColumns:'minmax(0,1fr)',minWidth:0,gap:0,lineHeight:1.3}}>
                  {handsOn&&<div data-hands-on style={{minWidth:0}}>
                    <span className="bh-visually-hidden">{handsOn.spoken}</span>
                    {handsOn.start&&<strong aria-hidden="true" data-hands-on-start style={{display:'block',fontSize:16,fontWeight:700,color:'var(--char)'}}>{handsOn.start}</strong>}
                    <FitLine as="span" variants={meta??[]} aria-hidden="true" style={{margin:0,fontSize:14,color:'var(--ash)'}}/>
                  </div>}
                  {breadReady&&!simpleDecisionPending&&<FitLine data-bread-ready wrapLast variants={breadReady.variants} spoken={breadReady.spoken} style={{margin:0,fontSize:14,color:'var(--ash)'}}/>}
                  </div>}
                  {/* Round 145: the plan as the bar the baker will follow, before the recipe is made. */}
                  {handsOn&&previewLine&&stripShown(previewLine)&&<div data-plan-preview><BakeLineStrip model={previewLine} now={0} locale={locale}/></div>}
                  {/* Round 146 (Helen, Ana: 1 h out at 9:00 without a word, "3 h; 4 h 30 is ideal" at 11:00): an evening-shaped brioche says why. */}
                  {eveningOutH!==null&&!simpleDecisionPending&&<p data-evening-rise style={{margin:0,fontSize:14,lineHeight:1.4,color:'var(--ash)'}}>{fr?`Elle lève aussi le soir et la nuit, au frigo ; ${bakerHours(eveningOutH)} dehors terminent la pousse.`:`It also rises in the evening and overnight in the fridge; ${bakerHours(eveningOutH)} out finishes it.`}</p>}
                  {breadOutBusy&&!simpleDecisionPending&&!planSearching&&<p data-bread-out-busy style={{margin:0,fontSize:14,lineHeight:1.4,color:'var(--ash)'}}>{fr?`À sortir du four à ${formatClock(breadOutBusy.out,locale)}, ${busyWhen({labels:breadOutBusy.labels,fr})}.`:`It comes out of the oven at ${formatClock(breadOutBusy.out,locale)}, ${busyWhen({labels:breadOutBusy.labels,fr})}.`}
                    {breadOutBusy.bake&&<button type="button" data-bread-out-move className="bh-act" style={{display:'block'}} onClick={()=>{setAskBake(+breadOutBusy.bake!);}}>{fr?`Cuire à ${formatClock(breadOutBusy.bake,locale)}`:`Bake at ${formatClock(breadOutBusy.bake,locale)}`}</button>}</p>}
                  {shortRise&&!simpleDecisionPending&&<p data-short-rise style={{margin:0,fontSize:14,lineHeight:1.4,color:'var(--ash)'}}>{`${softRiseWords(shortRise.outH,shortRise.freeH,fr,bakerHours)}.`}{' '}
                    {shortRise.bed&&<button type="button" data-short-rise-bed className="bh-act" style={{display:'block'}} onClick={()=>setAskBed(true)}>{fr?`Vous coucher à ${formatClock(shortRise.bed,locale)}`:`Go to bed at ${formatClock(shortRise.bed,locale)}`}</button>}
                    {shortRise.bake&&<button type="button" data-short-rise-move className="bh-act" style={{display:'block'}} onClick={()=>{setAskBake(+shortRise.bake!);}}>{fr?`Cuire à ${formatClock(shortRise.bake,locale)}`:`Bake at ${formatClock(shortRise.bake,locale)}`}</button>}</p>}
                  {/* A clash is asked here once, in a sheet, when the baker generates. Customizing
                      first defers it to the end of the customize steps, so it is never asked twice. */}
                  {inBar(<button type="button" data-generate-recipe style={decisionSheet?{...SECONDARY_CTA,minHeight:48,color:'var(--char)',fontWeight:600}:{...NEXT_CTA,minHeight:48}} onClick={()=>{if(simpleDecisionPending||!scheduleCandidateValid){setDecisionSheet('generate');return;}setAwaitingRecipeChoice(false);handleGenerate();}}>{fr?'Générer ma recette':'Generate my recipe'} <span aria-hidden="true">→</span></button>)}
                  {/* Round 93 (owner's design, 21 Dec 2026): Customize is a quiet cream row 8 px under Generate (56 px, title,
                      sub-line, right chevron), never a second primary; same handler as round 71's link. Large text wraps. */}
                  <button type="button" data-customize-link className="bh-customize-row" onClick={()=>{setAwaitingRecipeChoice(false);setCustomBakeQuestion(true);chooseMode('custom');}}>
                    <span className="bh-customize-text"><span data-customize-title className="bh-customize-title">{customizeRowTitle(fr)}</span><span data-customize-sub className="bh-customize-sub">{customizeRowSub(fr)}</span></span>
                    <svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 20 20" className="bh-customize-chevron"><path d="M7.5 4.5 13 10l-5.5 5.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </button>
                </div>;
              })()}
              {/* Round 105: under Generate and Customize, so Customize stays in view at 375 × 667 (round 71, owner). */}
              {simpleUsualOvenNode}
            </StepPage>

            {/* Generate now lives in the last page's nav bar (StepPage). */}
            </div>{/* end swipe container */}

            </div>{/* end setup tab */}

            {/* ── Bake plan tab content ── */}
            <div style={{ display: activeTab === 'plan' ? 'block' : 'none' }}>

              {/* Empty state */}
              {!recipeGenerated && (
                <div style={{ textAlign: 'center', padding: '48px 24px' }}>
                  <div style={{ fontSize: '32px', color: '#8A7F78' }}>◆</div>
                  <div style={{ fontSize: '14px', color: '#8A7F78', textAlign: 'center', marginTop: '12px' }}>
                    {t('generate.emptyBakePlan')}
                  </div>
                  <button type="button" style={{...NEXT_CTA,marginTop:16}} onClick={()=>openDestination('organisation')}>{fr?'Terminer mes choix':'Finish my choices'}</button>
                </div>
              )}

              {/* Recipe + Timeline */}
              {recipeGenerated && (
                <div ref={resultsRef} style={{ marginTop: '16px' }}>
                  {(
                    <>
                      {/* Recipe null-guard */}
                      {!recipe ? (
                        <div style={{
                          background: 'var(--warm)', border: '1.5px solid var(--gold)',
                          borderRadius: '16px', padding: '20px', textAlign: 'center',
                          color: 'var(--terra)', fontSize: '14px',
                        }}>
                          {t('results.computeError')}
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>

                          <RecipeOutput
                            coolNote={coolNote} overnightNote={overnightNote}
                            mixerConfirmed={confirmed('mixer',mixerType)}
                            starterEvents={guideStarterEvents} sharedStarterFeed={sharedFeedNote} jarClash={jarClashLine} jarSteps={jarStepsNote} feedGrams={feedGrams} mixingTime={startTime}
                            
                            styleKey={styleKey ?? undefined}
                            waterSource={waterSource} onWaterSourceChange={value=>{setWaterSource(value);setMeasuredWaterTemp(undefined);}} measuredWaterTemp={measuredWaterTemp} onMeasuredWaterTempChange={setMeasuredWaterTemp} waterMethod={waterMethod} onWaterMethodChange={setWaterMethod} spiralIceConfirmed={spiralIceConfirmed} onSpiralIceConfirmedChange={setSpiralIceConfirmed} mixerCapacityG={customMixerCapacityG} mixingBatches={mixingBatches} onMixingBatchesChange={setMixingBatches}
                            ovenType={ovenType}
                            onEditSetup={openSetupReview}
                            bigaFlourNote={prefermentType==='biga'?bigaFlourLine:null} onSeePoolish={openPrefermentEdit} entryNote={entryVerdictNote} onGramsChange={setGramsAndPersist}
                            
                            onShare={shareCurrentSession}
                            result={displayRecipe ?? recipe}
                            prefermentType={prefermentType}
                            explicitFlour={flourChosen}
                            wastePct={totalFlourTarget===undefined?wasteAllowance:0}
                            numItems={numItems}
                            itemWeight={itemWeight}
                            styleName={styleDisplayName(styleKey)}
                            mixerType={mixerType!}
                            kitchenTemp={kitchenTemp}
                            fridgeTemp={fridgeTemp}
                            fermEquivHours={schedule ? schedule.totalRTHours + schedule.totalColdHours * 0.18 : 0}
                            totalColdHours={schedule ? schedule.totalColdHours : 0}
                            mode={tab}
                            view={recipeView} onViewChange={setRecipeViewAndPersist} onAdjustPct={tab==='simple'?openAdjust:undefined} onUndoAdjust={tab==='simple'&&adjustUndo?undoAdjust:null}
                            bakeType={bakeType ?? 'pizza'}
                            flourBlend={flourBlend}
                            units={units}
                            feedTime={feedTime}
                            feed2Time={feed2Time}
                            fridgeOutTime={fridgeOutTime}
                            starterPeakTime={starterPeakTime}
                            planningMode={planningMode}
                            usingPeak2={usingPeak2}
                            feedRatio={nextFeedRatio}
                            starterLocation={starterLocation}
                            starterTimesOnPlan={!!(eatTime && schedule && !isUnleavened)}
                          />
                          {whyRecipe()}
                          {executionClash && planClashText && <p data-plan-clash role="status" style={{margin:'0 0 8px',fontSize:15,color:'var(--char)'}}>{planClashText}</p>}
                          {entryNightView('recipe')}
                          {sameDayLine && <p data-same-day style={{margin:'0 0 8px',fontSize:15,color:'var(--char)'}}>{sameDayLine}</p>}
                                                    {eatTime && (schedule || planEdit) && !isUnleavened && <RecipePlanCard fr={fr} locale={locale} startAt={firstRecipeAction} startLabel={firstRecipeActionLabel} bakeAt={eatTime} bakeEnd={recipeBakeEnd} steps={recipePlanSteps} startKey={recipeStartKey} startBusy={recipeStartBusy} editable={planEditable} editing={preheatEdit?'preheat':planEdit==='pref'?'preferment':planEdit} onEditTime={key=>{if(key==='preheat'){setPlanEdit(null);setPreheatEdit(v=>!v);return;}setPreheatEdit(false);setPlanEdit(current=>{const next=key==='preferment'?'pref':'mix';return current===next?null:next;});}} editor={preheatEdit?preheatEditor:planEditor} notice={planNote?{key:planNote.key,node:planInlineNote}:null} notes={planRowNotes} readyAt={breadReadyAt} readyKind={breadServing?.kind} eatAt={pizzaEatAt} lastAt={pizzaLastAt??breadLastReadyAt} starterReady={starterReadyLine} takeOutWarm={takeOutWarm} busyLabelOf={planRowBusyLabel} foldTimes={recipeFoldTimes} foldBatches={schedule?.mixingBatches??1} moreLabel={planMoreLabel} onMore={()=>editRecipeTiming()} cue={planCueView} errands={recipeErrands} eatPlural={numItems>1}/>}{!(eatTime && (schedule || planEdit) && !isUnleavened)&&recipeErrands}{weekdaySheetHost}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {recipeFoot()}
              {/* How did it go? card */}
              {eatTime && new Date() > eatTime && (
                <div style={{ border: '1.5px solid var(--border)', borderRadius: '16px', background: 'var(--warm)', padding: '16px 16px', marginTop: '16px', marginBottom: '4px' }}>
                  <p style={{ margin: '0 0 10px', fontSize: '13px', fontWeight: 600, color: 'var(--char)' }}>{locale === 'fr' ? 'Comment s’est passée la fournée ?' : 'How did it go?'}</p>
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    <label htmlFor="bake-photo-input" style={{ width: '56px', height: '56px', borderRadius: '16px', border: '1.5px dashed var(--border)', background: bakePhotoUrl ? 'none' : 'var(--cream)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', overflow: 'hidden', flexShrink: 0 }}>
                      {bakePhotoUrl
                        ? <img src={bakePhotoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        : <span style={{ fontSize: '20px' }}></span>}
                      <input id="bake-photo-input" type="file" accept="image/*" capture="environment" style={{ display: 'none' }}
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const { compressImage, uploadPhoto } = await import('../lib/photoUpload');
                          const blob = await compressImage(file);
                          setBakePhotoUrl(URL.createObjectURL(blob));
                          if (user) {
                            let evId = bakeEventId;
                            if (!evId) {
                              const { upsertBakeEvent } = await import('../lib/supabase/saveBakeEvent');
                              const payload = buildSessionPayload();
                              evId = await upsertBakeEvent({ session: payload as SessionData });
                              if (evId) setBakeEventId(evId);
                            }
                            if (evId) await uploadPhoto(file, user.id, evId, 0);
                          }
                        }}
                      />
                    </label>
                    {!bakedDone ? (
                      <button
                        onClick={async () => {
                          setBakedDone(true);
                          if (user && bakeEventId) {
                            const { markBaked } = await import('../lib/supabase/saveBakeEvent');
                            await markBaked(bakeEventId);
                          }
                        }}
                        style={{ flex: 1, background: 'var(--sage)', border: 'none', color: '#fff', borderRadius: '12px', padding: '12px 0', fontSize: '13px', fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font-ui)' }}
                      >
                        {locale === 'fr' ? 'Marquer comme cuite' : 'Mark as baked'}
                      </button>
                    ) : (
                      <p style={{ flex: 1, fontSize: '13px', color: 'var(--sage)', fontWeight: 600, margin: 0 }}>{locale === 'fr' ? 'Cuisson terminée !' : 'Baked!'}</p>
                    )}
                  </div>
                </div>
              )}

              {!bakeTimeIsPast && (
                <div style={{ marginTop: '12px' }}>

                  {activeTab==='plan'&&recipeFooter}
                </div>
              )}

            </div>{/* end plan tab */}

            {/* ── Bake guide tab content ── */}
            {/* Round 47 (3): before Update recipe, Preparation shows no half-updated plan (us-sourdough: the starter's new
                time beside the old mix): the stale card above says what changed and offers Update recipe. */}
            <div data-guide-stale={recipeGenerated&&protocolStale&&destination==='protocol'?true:undefined} style={{ display: (destination==='protocol'&&protocolView==='dough'&&!(recipeGenerated&&protocolStale)||destination==='service'&&serviceView==='dough') ? 'block' : 'none' }}>
              {!recipeGenerated ? null : schedule && recipe && mixerType && (<>
                {/* Round 78: the summary sits at the top of "All steps"; a clash stays on the page above the step too. */}
                {destination==='protocol'&&eatTime&&prepOverview&&(executionClash&&!!planClashText||preparationBusy)&&<PreparationTimingSummary calendarOutdated={calendarOutdated} clash={executionClash&&!!planClashText||preparationBusy} clashText={planClashText??undefined} nightLine={entryNightView('preparation')} fr={fr} locale={locale} startAt={firstRecipeAction} startLabel={firstRecipeActionLabel} bakeAt={eatTime} helperAt={coveredFridgeRemovalAt} onAdjustTiming={()=>editRecipeTiming()} onAddToCalendar={addPlanToCalendar} afterMix={recordedMixAt!==undefined?{mixAt:recordedMixAt,onApply:moveBakeAfterMix,describe:describeBakeMove}:undefined}/>}
                <BakeGuide sectionLink={destination==='service'&&hasFillings&&bakeType==='pizza'&&!pizzaCardsView?<button type="button" className="bh-section-back" style={{margin:0}} onClick={prepareFillingsFromService}>{prepareFillingsLabel}</button>:undefined} ballsGoBack={!!ballsBackNote} backNote={ballsBackNote} ballsUsedH={ballsUsedH} strip={stepStrip} bakeName={bakeName||bakeAutoName} otherBakeDue={otherBakeDue} headNote={destination==='protocol'||destination==='service'?<>{planMovedNote}{ballsBackNote}{rescueCard}</>:null} toppingsRow={hasFillings?{title:fr?'Préparer les garnitures':bakeType==='pizza'?'Prepare the toppings':'Prepare the fillings',line:fr?`À tout moment ${toppingsBy}`:`Any time ${toppingsBy}`,done:toppingsDone,onPick:openToppingsPrep}:undefined}
                  bakeCount={pizzasBaked} pizzaDiameterCm={bakeType==='pizza'?ballDiameter:undefined} trayCm={trayGiven} onStarterCheck={fedAgain} takeOutNote={shortOutLine??undefined} measure={measure}
                  onStarterFed={event=>tickStarterFeed(event,true)} onStarterFedAt={(event,at)=>updateStarterAfterMissedFeed(at,event)} onStartNow={startNow} onMixDoneAt={at=>recordMixAt(at)} onNotYet={notYetFromPreparation} arrival={guideArrival} onArrived={arrived} onStepCount={setPrepStepCount} maestroFacts={maestroFactsLine} onStarterUnfed={event=>tickStarterFeed(event,false)} starterFedTimes={starterFedTimes} starterFeedRecords={shownFeedRecords}
                  preparationMade={!!execution&&!prefStarted} prefStarted={prefStarted} mixingMade={(!!mixExecution||execution?.method==='none')&&!mixStarted} mixStarted={mixStarted} mixAnswered={!!(mixExecution?.answer??(execution?.method==='none'&&execution.answer))} prefAnswered={!!(execution&&execution.method!=='none'&&execution.answer)} lateAnswering={!!rescue} onMixComplete={!isUnleavened?recordGuideMix:undefined} onMixStarted={at=>{if(at===undefined)recordGuideMix(true,true);else recordMixAt(at,true);}} onPreparationComplete={!isUnleavened&&yeastType!=='sourdough'&&prefermentType!=='none'?done=>{if(done&&execution?.started&&execution.method!=='none'){const next={...execution,started:undefined,stated:false};setExecution(next);saveSession(buildSessionPayload({execution:next}));}else if(done)markPreparationMade(plannedPreparationAt,true);else if(!mixExecution&&!undoStartNow('preferment'))undoRecord('pref');}:undefined}
                  onBackToRecipe={()=>openDestination('recipe')}
                  backSection={destination==='service'?{label:fr?'Retour à la préparation':'Back to Preparation',onClick:()=>{setProtocolView('dough');openDestination('protocol');}}:prepFromRecipe?{label:fr?'Retour à la recette':'Back to Recipe',onClick:()=>{pageScrollRestore.current=recipeScrollRef.current;openDestination('recipe');}}:{label:fr?'Retour aux courses':'Back to Shopping list',onClick:()=>openDestination('shopping')}}
                  onOverviewChange={setPrepOverview}
                  sheetSummary={eatTime?<PreparationTimingSummary calendarOutdated={calendarOutdated} clash={executionClash&&!!planClashText||preparationBusy} clashText={planClashText??undefined} nightLine={entryNightView('preparation')} fr={fr} locale={locale} startAt={firstRecipeAction} startLabel={firstRecipeActionLabel} bakeAt={eatTime} helperAt={coveredFridgeRemovalAt} onAdjustTiming={()=>editRecipeTiming()} onAddToCalendar={addPlanToCalendar} afterMix={recordedMixAt!==undefined?{mixAt:recordedMixAt,onApply:moveBakeAfterMix,describe:describeBakeMove}:undefined}/>:null} prepRangeText={eatTime?prepRange(roundToQuarter(firstRecipeAction),eatTime,locale):undefined}
                  onRepeat={repeatCurrentRecipe} resultNotes={resultNotes} onResultNotesChange={pageNotesChange} onSave={saveCurrentSession} onShare={shareCurrentSession} sessionSaved={sessionSaved && !!user} onBakedChange={setBakedDone} completionEnabled={!hasFillings} sharedOven={sharedOven}
                  progressScope={journalId} planUnaccepted={planUnaccepted} mixDoneAt={mixStarted?null:mixExecution?.actualAt??(execution?.method==='none'?execution.actualAt:null)} prefDoneAt={execution&&execution.method!=='none'&&!prefStarted?execution.actualAt:null} mixDoneStated={!!(mixExecution?.stated??(execution?.method==='none'&&execution.stated))} prefDoneStated={!!(execution&&execution.method!=='none'&&execution.stated)} bakeEnd={recipeBakeEnd}
                  onMixTimeChange={at=>{if(mixExecution||execution?.method!=='none')markMixMade(at);else markPreparationMade(at);}} onPrefTimeChange={markPreparationMade} previousNote={previousNote}
                  progressTarget={(destination==='protocol'&&protocolView==='dough'||destination==='service'&&serviceView==='dough')?guideProgressTarget:null} onClockStep={setGuideClock} shapingNote={shapingNote?{text:shapingNoteLine(shapingNote,bakeType!=='pizza',locale==='fr'),planned:shapingNote.planned}:null} starterReady={starterReadyLine} leftOut={(spell,now)=>schedule?leftOutShare(schedule,spell,now,doughHeq):NaN} lineBlocks={blocks} linePreferment={planLine.preferment}
                  phase={destination==='service'?'cooking':'preparation'} onRate={()=>setJournalRequest(v=>v+1)} ovenHeatMin={eatTime?preheatMinFor(eatTime,0):undefined} mixNowClash={yeastType==='sourdough'&&!mixExecution?mixNowClash:undefined} onOtherBake={requestSourdoughMixReplan} canMoveBake={moveMixAt!==undefined?bake=>!!bakeMoveFor(bake)?.move.ok:undefined} onMoveBake={moveMixAt!==undefined?moveBakeAfterMix:undefined}
                  active={destination==='protocol'&&protocolView==='dough'||destination==='service'&&serviceView==='dough'}
                  onNavigateToCooking={step=>{setServiceView('dough');openDestination('service',step?{step}:{});}}
                  onPrepareFillings={hasFillings?()=>{setProtocolView('fillings');openDestination('protocol');}:undefined}
                  onNavigateToPreparation={step=>{setProtocolView('dough');openDestination('protocol',step?{step}:{});}}
                  starterEvents={guideStarterEvents} sharedStarterFeed={sharedFeedNote} jarSteps={jarStepsNote} feedGrams={feedGrams} jarOut={jarOut}
                  ovenConstruction={ovenConstruction}
                  waterSource={waterSource} onWaterSourceChange={value=>{setWaterSource(value);setMeasuredWaterTemp(undefined);}} measuredWaterTemp={measuredWaterTemp} onMeasuredWaterTempChange={setMeasuredWaterTemp} waterMethod={waterMethod} onWaterMethodChange={setWaterMethod} spiralIceConfirmed={spiralIceConfirmed} onSpiralIceConfirmedChange={setSpiralIceConfirmed} mixerCapacityG={customMixerCapacityG} mixingBatches={mixingBatches} onMixingBatchesChange={setMixingBatches} fridgeTemp={fridgeTemp}
                  schedule={schedule}
                  mixerType={mixerType}
                  styleKey={styleKey ?? 'neapolitan'}
                  kitchenTemp={kitchenTemp}
                  numItems={numItems}
                  prefermentType={prefermentType}
                  oil={recipe.oil}
                  hydration={recipe.hydration}
                  ovenType={ovenType ?? undefined}
                  prefStartTime={prefStartTime}
                  feedTime={planningMode === 'last_fed' ? lastFedTime : null}
                  feed2Time={feed2Time}
                  fridgeOutTime={fridgeOutTime}
                  starterState={starterState}
                  starterMature={starterMature}
                  starterHasRye={starterHasRye}
                  usingPeak2={usingPeak2}
                  planningMode={planningMode}
                  feedRatio={nextFeedRatio}
                  starterLocation={starterLocation} levainBulkFactor={levainBulkFactor}
                  units={units}
                  locale={locale}
                  onNavigateToFillings={hasBreadFillings?()=>{setServiceView('fillings');openDestination('service');}:undefined}
                  fillingsActionLabel={bakeSandwichFamily(styleKey??'')==='tartine'?(fr?'Assembler mes tartines':'Assemble my toasts'):(fr?'Assembler mes sandwichs':'Assemble my sandwiches')}
                  pizzaActionLabel={hasFillings?(fr?'Commencer la cuisson des pizzas':'Start cooking the pizzas'):(fr?'Choisir mes pizzas':'Choose my pizzas')}
                  pizzasChosen={hasFillings}
                  onNavigateToPizzaParty={pizzaPartyEnabled ? ()=>{if(hasFillings){setServiceView('fillings');openDestination('service');}else openLateFillings();} : undefined}
                  recipe={recipe ?? null}
                  simpleMode={tab === 'simple'}
                  addSeeds={addSeeds && styleKey === 'pain_levain'}
                />
                </>

              )}
            </div>{/* end guide tab */}

            {/* ── Pizza Party tab content ── */}
            {pizzaPartyEnabled && (
              <div style={{ display: companionVisible ? 'block' : 'none' }}>
                <PizzaParty
                  pizzaCm={bakeType==='pizza'&&styleKey&&!isPanPizzaStyle(styleKey)?ballDiameter:undefined} trayCm={trayGiven}
                  onAddBalls={ballsShaped&&!canReshape?undefined:count=>{if(doughIsMixed&&ballsShaped)openQuantityEdit();else chooseNumItems(count);}}
                  locale={locale}
                  maestroContext={buildMaestroContext({recipe, schedule, styleKey, numItems, hydration: recipe?.hydration ?? 0, kitchenTemp, prefermentType, ovenType, locale, units, measure})}
                  kitchenTemp={kitchenTemp} prefermentType={prefermentType}
                  countKnown={qtyChosen||!!recipeGenerated} tallyInBar
                  bakeTime={eatTime ?? new Date()} preheatLeadMin={pizzaPreheatLeadMin}
                  numItems={numItems}
                  styleKey={styleKey ?? undefined}
                  t={t}
                  activeTab={companionPhase}
                  onTabChange={openCompanionPhase}
                  onBackToRecipe={fillingsStep&&hasFillings?openToppingsStep:()=>openDestination('recipe')}
                  shoppingBackLabel={fillingsStep&&hasFillings?(bakeType==='pizza'?(numItems>1?(fr?'Retour à la carte des pizzas':'Back to Pizza menu'):(fr?'Retour aux pizzas':'Back to Pizzas')):(fr?'Retour aux garnitures':'Back to Fillings')):undefined}
                  onSelectionBack={backFromFillings} onSelectionDone={finishFillings}
                  selectionDoneLabel={fillingsDoneLabel} skipLabel={fillingsSkipLabel} selectionForward={fillingsForward} selectionBackLabel={fillingsReturn?.forward?(fr?'Retour à la recette':'Back to Recipe'):undefined}
                  directSelectionReturn={!!fillingsReturn}
                  onPrepProgress={setFillingsProgress} prepContinueLabel={prepContinueLabel} forward={sectionForward} prepBar={toppingsBar}
                  calmForward={calmForward} bakeLine={shopBakeLine} doughMixed={doughIsMixed} onCookBack={()=>openDestination('protocol')} cookBackLabel={fr?'Retour à la préparation':'Back to Preparation'} cookCards={cookCards}
                  active={companionVisible}
                  doughConfigured={recipeGenerated}
                  onHasSelection={setPizzasConfirmed}
                  bakeEventId={bakeEventId}
                  initialQtys={pizzaPartyQtys}
                  onQtysSnapshot={setPizzaPartyQtys}
                  getQtysRef={pizzaPartyGetQtysRef}
                  onGoToMyDough={openQuantityEdit}
                  ovenType={ovenType ?? undefined}
                  recipeIngredients={doughShoppingItems}
                  onRepeat={repeatCurrentRecipe} resultNotes={resultNotes} onResultNotesChange={pageNotesChange} onSave={saveCurrentSession}
                  onEnsureBakeEvent={async () => {
                    if (bakeEventId) return bakeEventId;
                    if (!user) return null;
                    const { upsertBakeEvent } = await import('../lib/supabase/saveBakeEvent');
                    const payload = buildSessionPayload();
                    const id = await upsertBakeEvent({ session: payload as SessionData });
                    if (id) setBakeEventId(id);
                    return id;
                  }}
                  sessionSaved={sessionSaved && !!user}
                  onBakedQtysChange={setBakedPartyQtys} onFinishBake={()=>setBakedDone(true)}
                  bakedQtys={bakedPartyQtys}
                  restoreToken={partyRestoreToken}
                  onShare={shareCurrentSession}
                />
              </div>
            )}

          </div>
        )}

        {/* ════════════ ADVANCED ════════════ */}
        {tab === 'custom' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

            {customReplanHost && <div className="bh-plan-sheet-only" data-replan-host>{renderCustomScheduler(customStarterStepId !== null?'plan':'all')}</div>}
            {/* ── Setup tab content ── */}
            <div style={{ display: destination === 'organisation' && !!bakeType && modeChosen ? 'flex' : 'none', flexDirection: 'column', gap: '16px' }}>

            {/* ── Summary bar: one collapsed line while going forward, a
                   sheet of every step on demand. It lives inside the
                   modeChosen gate, so the opening mode page carries no bar —
                   nothing decided yet, nothing to navigate to, and a progress
                   bar at zero is a discouraging way to greet someone. ── */}
            {/* Back from the recipe lands here, not on whichever step
                was open when they left. "Back" after a recipe exists
                means "what did I choose", not "where was I typing". */}
            {/* Guarded on recipeGenerated, not just the flag. The overview
                answers "what did I choose" — a question that only exists
                after there is something to come back to. Any path that
                left the flag set (a reset, a fresh start after browsing
                the summary) heals itself here instead of dropping a
                first-time baker onto a review screen. */}
            {setupOverview && (
              <SetupReview
                nameField={recipeGenerated?<BakeNameRow value={bakeName} auto={bakeAutoName} fr={fr} onCommit={setBakeName}/>:undefined}
                kitchenRow={!isUnleavened&&kitchenAnswered?{value:`${displayTemp(kitchenTemp,units,fr?'fr':'en')}`,onClick:()=>{captureEditReturn();openDestination('batch');setBatchView('kitchen');scrollToStepTop();}}:undefined}
                stale={protocolStale||planReplanPending}
                checkIsLast={presetFromLast}
                flow={customFlow}
                reviewValues={{3:reviewEquipment, 4:reviewAmbient, 7:reviewLeavening, ...(levainCustom ? (starterStepValue===null&&starterLocationAnswered?{8:starterLocation==='fridge'?(fr?'Frigo':'Fridge'):(fr?'Ambiante':'Room temperature')}:{}) : {8: prefermentType==='none'?t('preferment.direct'):localName(PREFERMENT_TYPES[prefermentType])}), 10:reviewDough, 9:reviewTiming}}
                busyRow={reviewBusy?{value:reviewBusy,onClick:()=>{setSetupOverview(false);setBakeTimeQuestion(true);customFlow.onJump(9);}}:undefined}
                suggestedRows={{ '3': equipmentOpen, '7': yeastOpen, '8': showPrefermentChoice && !levainCustom && !methodPicked, '10': manualHydration===undefined }}
                modeChip={{ value: 'custom', onClick: () => { chooseMode('simple'); setSetupOverview(recipeGenerated); scrollToStepTop(); } }}
                onJump={id => { setSetupOverview(false); if(id===9)setBakeTimeQuestion(true); customFlow.onJump(id); }}
                returnLabel={recipeGenerated?setupReturnLabel:undefined}
                forward={recipeGenerated&&!protocolStale&&(!fillingsReturn||(fillingsReturn.destination==='recipe'&&!fillingsReturn.forward))?{label:`${(fr?'Liste de courses':'Shopping list')} →`,onClick:()=>{setFillingsReturn(null);openDestination('shopping');}}:undefined}
                onBackToRecipe={finishSetupEdit}
              />
            )}
            <div ref={customSwipeRef} style={{ display: setupOverview ? 'none' : undefined }}>

            {/* ─── ADV STEP 1: Style picker ────────── */}
            {/* ─── ADV STEP 4: Equipment (oven + mixing) ── */}
            <StepPage flow={customOrganisationFlow} id={3} nextOverride={equipmentPanel==='oven' ? <div style={{width:'100%'}}>{!ovenPicked&&<p style={{fontSize:14,color:'var(--ash)',margin:'0 0 8px'}}>{fr?'Choisissez votre four.':'Choose your oven.'}</p>}<button type="button" disabled={!ovenPicked} style={{...NEXT_CTA,opacity:!ovenPicked?.5:1}} onClick={()=>{setEquipmentPanel('mixer');scrollToStepTop();}} data-bh-forward>{fr?'Pétrissage →':'Kneading →'}</button></div>
              : !mixerPicked ? <div style={{width:'100%'}}><p style={{fontSize:14,color:'var(--ash)',margin:'0 0 8px'}}>{fr?'Choisissez comment vous pétrissez.':'Choose how you knead.'}</p><button type="button" disabled style={{...NEXT_CTA,opacity:.5}} data-bh-forward>{recipeGenerated ? setupReturnLabel : `${CUSTOM_STEPS.find(step=>step.id===nextCustomStep(3))?.chip ?? (fr?'Suivant':'Next')} →`}</button></div> : undefined}>
              {/* Round 51 (1): why it is preselected is a tag on the ticked card (ovenCarryTag, mixerCarryTag). */}
              {equipmentChoices}
            </StepPage>

            {/* ─── ADV STEP 5: Climate ─────────────── */}


            {/* ─── ADV STEP 7: Flour ───────────────── */}
            {/* Round 50 (10): the default flour shown as "Your flour now: … (the default for this style)" is usable: the
                forward button takes it as the answer (as Customize after a Simple recipe does), rather than a disabled
                button and "Choose a flour to continue" beside it. A flour no longer listed must still be replaced. */}
            <StepPage flow={customOrganisationFlow} id={6} nextOverride={manualFlourEntry ? null : !flourAnswered && !archivedFlourNames.length ? <button data-bh-forward data-flour-default-next type="button" onClick={()=>{confirmSetting('flour','recipe');advanceAdv(6,true);}} style={NEXT_CTA}>{(CUSTOM_STEPS.find(step=>step.id===nextCustomStep(6))?.chip ?? (fr ? 'Suivant' : 'Next'))} →</button> : archivedFlourNames.length ? <><p data-flour-hint className={archivedFlourNames.length?undefined:'bh-visually-hidden'} style={{gridColumn:'1/-1',order:-1,margin:0,fontSize:14,color:'var(--smoke)',textAlign:'center'}}>{archivedFlourNames.length?(fr?'Remplacez la farine qui n’est plus proposée pour continuer.':'Replace the flour that is no longer listed to continue.'):(fr?'Choisissez une farine pour continuer.':'Choose a flour to continue.')}</p><button data-bh-forward type="button" disabled style={{...NEXT_CTA,opacity:0.55,cursor:'default'}}>{(CUSTOM_STEPS.find(step=>step.id===nextCustomStep(6))?.chip ?? (fr ? 'Suivant' : 'Next'))} →</button></> : undefined}>
              <FlourPicker
                recent={recentFlourList}
                chosen={flourChosen}
                // Round 87 (owner C): each card judges the dough's own hours in the fridge (the preferment's fridge time is
                // not the dough's), with the preferment it uses (a mill's direct-dough hours do not vouch for it).
                planColdH={recipeGenerated && eatTime && schedule ? schedule.totalColdHours : null}
                planColdHWith={fridgeHoursWith}
                planPreferment={recipeGenerated && eatTime && schedule && (prefermentType==='biga'||prefermentType==='poolish') ? prefermentType : null}
                // Round 58: the recipe's water (Details says once when it sits outside a mill's published range) and the
                // strong-flour line's way to 48 h in the fridge, where Fine-tune offers a fridge time.
                recipeHydration={recipeGenerated && recipe ? recipe.hydration : null}
                fridgeTimeH={yeastPctOverride === undefined ? fridgeTimeH : undefined}
                onFridgeTime={yeastType && yeastType !== 'sourdough' && (prefermentType ?? 'none') === 'none' && fridgeTimeOffered(styleKey) ? (h => { setFridgeTimeH(h); if (yeastPctOverride !== undefined) { setYeastPctOverride(undefined); setYeastEntryIssue(null); setFridgeTimeNote('yeastCleared'); } else setFridgeTimeNote(null); setPlanReplanPending(true); }) : undefined}
                initialView={flourView} onViewChange={setFlourView}
                restore={flourRestore} onRestoreChange={setFlourRestore}
                onManualEntryChange={setManualFlourEntry}
                blend={flourBlend}
                onBlendChange={b => {
                  // A flour that holds a different length of fermentation (its tolerance) re-times a yeast plan:
                  // the planner is unmounted on this step, so the flag carries the change (round 9, J).
                  // A levain plan does not follow the flour (round 8): it is left as it is.
                  if (yeastType !== 'sourdough' && recipeFlourStrength(styleKey ?? '', 'custom', b) !== flourStrength) setPlanReplanPending(true);
                  setFlourChosen(true); setFlourBlend(b);
                }}
                bakeType={bakeType ?? 'pizza'}
                mode={tab === 'custom' ? 'custom' : 'simple'}
                styleKey={styleKey}
                // Storage belongs with the flour, not the kitchen temperatures. Round 88 (owner): one row directly under the
                // selected bag (it sat at the bottom of the page); shown once a flour is chosen, as before.
                storage={flourChosen ? <div style={{marginTop:4}}><ClimatePicker
                  kitchenTemp={kitchenTemp} humidity={humidity}
                  fridgeTemp={fridgeTemp} mode="custom" part="flourStorage"
                  units={units}
                  flourInFridge={flourInFridge} onFlourInFridgeChange={setFlourInFridge}
                  onChange={(t, h, f) => { setKitchenTemp(t); setHumidity(h); setFridgeTemp(f); }}
                /></div> : null}
              />
              {/* The page's own Suivant carries this now — the flour step
                  kept a second Continue when the accordion was retired. */}
            </StepPage>

            {/* ─── ADV STEP 8: Yeast ───────────────── */}
            <StepPage flow={customOrganisationFlow} id={7} nextOverride={!yeastPicked ? <button data-bh-forward type="button" disabled style={{...NEXT_CTA,opacity:.5}}>{recipeGenerated ? setupReturnLabel : `${CUSTOM_STEPS.find(step=>step.id===nextCustomStep(7))?.chip ?? (fr?'Suivant':'Next')} →`}</button> : undefined}>
              {/* Round 35: last time's yeast type, preselected; said as the equipment's is. */}
              {/* Round 51 (1): said as a tag on the ticked card. */}
              <YeastHelper
                selected={yeastPicked ? yeastType : null}
                selectedTag={lastYeastShown && yeastPicked && yeastType === lastYeastShown ? carryNote(fr,'last') : null}
                onSelect={(yt) => {
                  chooseYeast(yt);confirmSetting('yeast',yt);
                  if (yt === 'sourdough') {
                    setPrefermentType('levain');
                  } else {
                    if (prefermentType === 'levain') setPrefermentType('none');
                  }
                }}
                onClose={() => {}}
                disabledIds={['sourdough']}
                disabledNote={enrichedDirectOnly || !breadSupportsStarter ? (locale === 'fr' ? 'Cette recette est actuellement prévue avec de la levure et sans préferment.' : 'This recipe currently supports commercial yeast and no preferment.') : !yeastPicked ? (locale === 'fr' ? 'Choisissez votre levure.' : 'Choose your yeast.') : undefined}
                styleKey={styleKey}
              />
              {(styleKey === 'pain_levain' || styleKey === 'pain_seigle') && yeastType === 'sourdough' && advancedStep === 7 && (
                <div style={{ fontSize: '12px', color: 'var(--smoke)', fontFamily: 'var(--font-ui)', marginTop: '8px', textAlign: 'center' }}>
                  {locale === 'fr' ? 'Levain confirmé automatiquement…' : 'Sourdough confirmed automatically…'}
                </div>
              )}
              {/* The levain confirm button is gone: the page's own Suivant
                  carries it, and advanceAdv skips the hidden preferment step. */}
            </StepPage>

            {/* ─── ADV STEP 9: Preferment (hidden for sourdough) ── */}
            {showPrefermentChoice && (
              <StepPage flow={customOrganisationFlow} id={8} nextOverride={!prefermentChosen||(recipeGenerated&&prefermentTooClose()) ? <button data-bh-forward type="button" disabled style={{...NEXT_CTA,opacity:0.55}}>{(CUSTOM_STEPS.find(step=>step.id===nextCustomStep(8))?.chip ?? (fr?'Suivant':'Next'))} →</button> : undefined}>
                {/* Round 48 (10) put the reason above the cards; round 51 (1) puts it on the ticked card itself, as a tag. */}
                <PrefermentPicker
                  tooClose={prefermentChosen&&(()=>{
                  // 14 Nov 2026: a preferment chosen for a bake that is too close (from My choices,
                  // or after the bake time) left the baker on a plan starting in the past. Say so
                  // here and offer what fits: the poolish, then direct dough, or a later bake.
                  const choose=(pt:PrefermentType)=>{choosePreferment(pt);confirmSetting('method',pt);setPlanReplanPending(true);};
                  const btn={minHeight:44,padding:'10px 14px',border:'1px solid var(--border)',borderRadius:10,background:'var(--warm)',color:'var(--char)',fontSize:15,cursor:'pointer',textAlign:'left'} as const;
                  const close=prefermentTooClose();if(prefermentType==='none'||prefermentType==='levain')return null;
                  // The planner's own answer for a Neapolitan dough: only what fits, the best first.
                  if(prefShort?.short&&(prefShort.poolish||prefShort.direct||prefShort.later)){
                    const biga=prefermentType==='biga',row=(kind:'poolish'|'none'|'cool'|'later',label:string,note:string|null,onClick:()=>void,best:boolean)=>
                      <button key={kind} type="button" data-preferment-fallback={kind} style={{...btn,display:'grid',gap:2,...(best?{border:'1.5px solid var(--terra)'}:{})}} onClick={onClick}><span style={best?{fontWeight:650}:undefined}>{label}</span>{note&&<span style={{fontSize:14,color:'var(--ash)'}}>{note}</span>}</button>;
                    const mixAt=(d:Date)=>fr?`pétrissage ${formatBakeDateTime(d,locale)}`:`mix ${formatBakeDateTime(d,locale)}`;
                    const rows=[
                      prefShort.poolish&&((best:boolean)=>row('poolish',fr?'Faire un poolish':'Make a poolish instead',mixAt(prefShort.poolish!.mix),()=>choose('poolish'),best)),
                      prefShort.direct&&((best:boolean)=>row('none',fr?'Pâte directe, sans préferment':'Direct dough, no preferment',mixAt(prefShort.direct!.mix),()=>choose('none'),best)),
                      close?.coolFits&&((best:boolean)=>row('cool',fr?'Garder la biga, dans un endroit frais à 16–18 °C':'Keep the biga, in a cool spot at 16–18 °C',null,()=>{setBigaStorage('cool');setPrefGoesInFridgeState(false);confirmSetting('method','biga');setPlanReplanPending(true);},best)),
                      prefShort.later&&((best:boolean)=>row('later',fr?`Garder ${biga?'la biga':'le poolish'} et cuire ${formatBakeDateTime(prefShort.later!,locale)}`:`Keep the ${biga?'biga':'poolish'} and bake ${formatBakeDateTime(prefShort.later!,locale)}`,null,()=>{setEatTime(prefShort.later!);setPlanReplanPending(true);},best)),
                    ].filter(Boolean) as ((best:boolean)=>React.ReactNode)[];
                    return <div data-preferment-too-close data-preferment-short role="status" style={{margin:'0 0 10px',padding:'12px',borderRadius:12,background:'var(--cream)',display:'grid',gap:10}}>
                      <p style={{margin:0,fontSize:15,lineHeight:1.5}}>{prefShort.ownColdH?(fr?`${biga?'Cette biga':'Ce poolish'} est possible, mais la pâte n’aurait que ${formatDuration(prefShort.ownColdH,locale)} au réfrigérateur. Ce style est meilleur à partir de ${prefShort.leastH} h.`:`This ${biga?'biga':'poolish'} can work, but the dough gets only ${formatDuration(prefShort.ownColdH,locale)} in the fridge. This style is better from ${prefShort.leastH} h.`):fr?`Pas assez de temps pour ${biga?'une bonne biga':'un bon poolish'} avant cette cuisson.`:`Not enough time for a good ${biga?'biga':'poolish'} before this bake.`}</p>
                      {rows.map((r,i)=>r(i===0))}
                    </div>;
                  }
                  if(!close)return null;
                  const {needH,leftH,later,laterNight,laterDay,coolFits,split}=close;
                  const name=prefermentType==='biga'?'biga':'poolish';
                  const hours=(h:number)=>formatDuration(Math.max(1,Math.round(h)),locale);
                  // Round 47: whole hours, as the parts ("in 7 h", never "in 7 h 21"); beyond 48 h in days.
                  const left=(h:number)=>h>48?formatCountdown(Math.round(h),locale):hours(h);
                  // The total is the sum of the parts as shown (24 h + 16 h reads "about 40 h", never 41).
                  const total=(a:number,b:number)=>formatDuration(Math.max(1,Math.round(a))+Math.max(1,Math.round(b)),locale);
                  return <div data-preferment-too-close role="status" style={{margin:'0 0 10px',padding:'12px',borderRadius:12,background:'var(--cream)',display:'grid',gap:10}}>
                    <p style={{margin:0,fontSize:15,lineHeight:1.5}}>{split?(fr
                      ?`${prefermentType==='biga'?'La biga':'Le poolish'} ${split.where==='cool'?'au frais':split.where==='fridge'?'au frigo':'à température ambiante'} (${hours(split.prefH)}), puis la pâte (${hours(split.doughH)}) : environ ${total(split.prefH,split.doughH)} avant la cuisson ; il en reste ${left(Math.max(0,leftH))}.`
                      :`The ${name} ${split.where==='cool'?'in a cool spot':split.where==='fridge'?'in the fridge':'at room temperature'} (${hours(split.prefH)}), then the dough (${hours(split.doughH)}): about ${total(split.prefH,split.doughH)} before baking; your bake is in ${left(Math.max(0,leftH))}.`)
                      :fr?`${prefermentType==='biga'?'Une biga':'Un poolish'}${coolFits?' au frigo':''} demande environ ${hours(needH(prefermentType))} avant la cuisson ; il en reste ${left(Math.max(0,leftH))}.`:`A ${name}${coolFits?' in the fridge':''} needs about ${hours(needH(prefermentType))} before baking; your bake is in ${left(Math.max(0,leftH))}.`}</p>
                    {coolFits&&<button type="button" data-preferment-fallback="cool" style={btn} onClick={()=>{setBigaStorage('cool');setPrefGoesInFridgeState(false);confirmSetting('method','biga');setPlanReplanPending(true);}}>{fr?'Garder la biga, dans un endroit frais à 16–18 °C':'Keep the biga, in a cool spot at 16–18 °C'}</button>}
                    <button type="button" data-preferment-fallback="none" style={btn} onClick={()=>choose('none')}>{fr?'Pâte directe, sans préferment':'Direct dough, no preferment'}</button>
                    {later&&laterNight.length>0&&laterDay&&<button type="button" data-preferment-fallback="later-day" style={btn} onClick={()=>{setEatTime(laterDay);setPlanReplanPending(true);}}>{fr?`Cuire ${formatBakeDateTime(laterDay,locale)} (sans étape de nuit)`:`Bake ${formatBakeDateTime(laterDay,locale)} (no night steps)`}</button>}
                    {later&&laterNight.length>0&&<p data-later-night style={{margin:0,fontSize:14,lineHeight:1.45,color:'var(--ash)'}}>{nightStepsLine(laterNight,fr,prefermentType==='biga'?'biga':'poolish')}</p>}
                    {later&&<button type="button" data-preferment-fallback="later" style={btn} onClick={()=>{setEatTime(later);setPlanReplanPending(true);}}>{fr?`Garder ${prefermentType==='biga'?'la biga':'le poolish'} et cuire ${formatBakeDateTime(later,locale)}`:`Keep the ${name} and bake ${formatBakeDateTime(later,locale)}`}</button>}
                  </div>;
                })()}
                  bigaNote={bigaFlourLine}
                  selected={prefermentChosen ? prefermentType : null}
                  selectedTag={prefPresetWhy&&prefermentChosen?(prefPresetWhy==='last'?carryNote(fr,'last'):(fr?'Adapté à votre timing':'Fits your timing')):null}
                  chooseMethod
                  onSelect={method=>{setPrefPresetWhy(null);if(method!=='levain')setPrefTapped(method);choosePreferment(method);confirmSetting('method',method);if(method==='levain')chooseYeast('sourdough');else if(yeastType==='sourdough'||!yeastType)chooseYeast('instant');}}
                  flourPct={prefermentFlourPct}
                  suggestedFlourPct={prefPctDefault}
                  flourPctMin={prefPctRange.min}
                  flourPctMax={prefPctRange.max}
                  flourPctCap={prefPctRange.max<styleShare.max?(fr?`Au plus ${prefPctRange.max} % : il faut garder de l’eau pour pétrir la pâte.`:`At most ${prefPctRange.max}%: the dough needs some water left for its own mix.`):undefined}
                  flourPctGuide={styleKey==='contemporary'&&prefermentType==='poolish'?(fr?'Moins de poolish : goût plus doux, pâte plus tolérante. Plus : plus d’arômes et d’extensibilité, mais une pâte plus relâchée qui lève plus vite ensuite.':'Less poolish: milder, more forgiving. More: more aroma and stretch, but a slacker dough that rises faster after mixing.'):undefined}
                  totalFlourGrams={advancedRecipe?.flour ?? (styleKey ? numItems * itemWeight / (1 + (ALL_STYLES[styleKey].hydration + ALL_STYLES[styleKey].salt + ALL_STYLES[styleKey].oil + ALL_STYLES[styleKey].sugar) / 100) : undefined)}
                  onFlourPctChange={setPrefermentFlourPct}
                  styleKey={styleKey ?? undefined}
                  hideTypes={levainStyle ? (['none','poolish','biga'] as PrefermentType[]) : breadProtocol ? (['none','poolish','biga','levain'] as PrefermentType[]).filter(pt=>!breadProtocol.supportedPreferments.includes(pt)) : []}
                  directOnly={enrichedDirectOnly}
                  kitchenTemp={kitchenTemp}
                  storageSummary={{poolish:poolishStorage==='fridge'?(fr?'au réfrigérateur':'in the fridge'):poolishStorage==='room'?(fr?'à température ambiante':'at room temperature'):(fr?'selon votre planning':'we choose for your timing'),
                    biga:bigaStorage==='fridge'?(fr?'au réfrigérateur':'in the fridge'):bigaStorage==='cool'?unitText(fr?'au frais, 16–18 °C':'in a cool spot, 16–18 °C',units):(fr?'selon votre planning':'we choose for your timing')}}
                  selectedExtra={{poolish:<fieldset data-poolish-storage style={{border:0,padding:0,margin:'16px 0 0'}}>
                  <legend style={{fontSize:16,fontWeight:650,marginBottom:8}}>{fr?'Où le poolish fermente':'Where the poolish ferments'}</legend>
                  <div style={{display:'grid',gap:7}}>
                    {([['auto',fr?'Au mieux pour mon planning':'Best for my timing',''],['fridge',fr?'Au réfrigérateur':'In the fridge',fr?'Plus long et plus souple, 8 à 24 h.':'Longer and more forgiving, 8 to 24 h.'],['room',fr?'À température ambiante':'At room temperature',fr?'Plus court, 6 à 14 h.':'Shorter, 6 to 14 h.']] as const).map(([value,label,note])=>{
                      const active=poolishStorage===value;
                      return <button key={value} type="button" aria-pressed={active} onClick={()=>{if(value!==poolishStorage){clearPrefYeastForStorage('poolish');setPoolishStorage(value);setPlanReplanPending(true);}}} style={{minHeight:44,padding:'9px 12px',display:'flex',flexDirection:'column',alignItems:'flex-start',gap:2,textAlign:'left',border:`1.5px solid ${active?'var(--terra)':'var(--border)'}`,borderRadius:9,background:active?'var(--warm)':'var(--paper)',color:'var(--char)',fontFamily:'var(--font-ui)',fontSize:16,cursor:'pointer'}}><span>{label}</span>{note&&<span style={{fontSize:14,color:'var(--smoke)'}}>{note}</span>}</button>;
                    })}
                  </div>
                  {prefYeastClearedLine('poolish')}
                </fieldset>,biga:<fieldset data-biga-storage style={{border:0,padding:0,margin:'16px 0 0'}}>
                  <legend style={{fontSize:16,fontWeight:650,marginBottom:8}}>{fr?'Où la biga fermente':'Where the biga ferments'}</legend>
                  <div style={{display:'grid',gap:7}}>
                    {/* D1 (21 Nov 2026): the fridge biga, or Giorilli's classic biga in a cool spot. One window per storage (data.ts BIGA_WINDOWS). */}
                    {([['auto',fr?'Au mieux pour mon planning':'Best for my timing',''],['fridge',fr?'Au réfrigérateur':'In the fridge',fr?`Plus longue, ${BIGA_WINDOWS.fridge.min} à ${BIGA_WINDOWS.fridge.max} h.`:`Longer, ${BIGA_WINDOWS.fridge.min} to ${BIGA_WINDOWS.fridge.max} h.`],['cool',unitText(fr?'Dans un endroit frais, 16–18 °C':'In a cool spot, 16–18 °C',units),fr?`La biga italienne classique, ${BIGA_WINDOWS.cool.min} à ${BIGA_WINDOWS.cool.max} h.`:`The classic Italian biga, ${BIGA_WINDOWS.cool.min} to ${BIGA_WINDOWS.cool.max} h.`]] as const).map(([value,label,note])=>{
                      const active=bigaStorage===value;
                      return <button key={value} type="button" data-biga-storage-option={value} aria-pressed={active} onClick={()=>{if(value!==bigaStorage){clearPrefYeastForStorage('biga');setBigaStorage(value);setPrefGoesInFridgeState(value!=='cool');setPlanReplanPending(true);}}} style={{minHeight:44,padding:'9px 12px',display:'flex',flexDirection:'column',alignItems:'flex-start',gap:2,textAlign:'left',border:`1.5px solid ${active?'var(--terra)':'var(--border)'}`,borderRadius:9,background:active?'var(--warm)':'var(--paper)',color:'var(--char)',fontFamily:'var(--font-ui)',fontSize:16,cursor:'pointer'}}><span>{label}</span>{note&&<span style={{fontSize:14,color:'var(--smoke)'}}>{note}</span>}</button>;
                    })}
                  </div>
                  {prefYeastClearedLine('biga')}
                </fieldset>}}
                />
              </StepPage>
            )}

            {customStarterStepId !== null && (
              <StepPage flow={customOrganisationFlow} id={customStarterStepId} nextOverride={rebakeFinishes ? rebakeCreateButton : !starterStateDescribed||!starterLocationAnswered||!starterMatureAnswered ? <div style={{width:'100%'}}>
                <p id="bh-starter-fed-hint" style={{fontSize:14,color:'var(--ash)',margin:'0 0 8px'}}>{!starterLocationAnswered?(fr?'Indiquez où votre levain a été gardé.':'Tell us where your starter has been.'):!starterStateDescribed?(fr?'Indiquez quand votre levain a été rafraîchi pour la dernière fois.':'Tell us when your starter was last fed.'):(fr?'Indiquez comment est votre levain.':'Tell us how active your starter is.')}</p>
                <button data-bh-forward type="button" disabled aria-describedby="bh-starter-fed-hint" style={{...NEXT_CTA,opacity:0.55}}>{(CUSTOM_STEPS.find(step=>step.id===nextCustomStep(customStarterStepId))?.chip ?? (fr?'Suivant':'Next'))} →</button>
              </div> : undefined}>
                {planEdit||weekdayHost?null:renderCustomScheduler('starter')}
              </StepPage>
            )}

            {/* ─── ADV STEP 10: Scheduler ──────────── */}
            <StepPage flow={customOrganisationFlow} id={9} backOverride={customClashCardBar ? backToGoodPlanBack : undefined} nextOverride={rebakeFinishes ? rebakeCreateButton : bakeTimeOnly && eatTime && (customStarterStepId === null || starterStateDescribed) ? (customDecisionPending ? <button data-bh-forward type="button" style={NEXT_CTA} onClick={()=>setDecisionSheet('return')}>{setupReturnLabel}</button> : !scheduleCandidateValid ? <button data-bh-forward type="button" style={NEXT_CTA} onClick={()=>setBakeTimeQuestion(false)}>{fr?'Voir le planning':'See the plan'} →</button> : undefined) : customStarterStepId !== null && !starterStateDescribed ? <div style={{width:'100%'}}>
                <p style={{fontSize:14,color:'var(--ash)',margin:'0 0 8px'}}>{fr?'Indiquez quand votre levain a été rafraîchi pour la dernière fois.':'Tell us when your starter was last fed.'}</p>
                <button data-bh-forward type="button" style={NEXT_CTA} onClick={()=>openSetupStep(customStarterStepId,true)}>{fr?'Votre levain →':'Your starter →'}</button>
              </div> : scheduleEditing ? null : customQuestionOnly && customDecisionPending && customOrganisationFlow.steps.some(step=>step.id!==9&&!stepAnswered(step,customOrganisationFlow.highestStep,customOrganisationFlow.steps)) ? undefined : !scheduleCandidateValid && recipeGenerated && !customQuestionOnly ? (customClashCardBar ? <></> : backToGoodPlanButton) : !scheduleCandidateValid ? <div style={{width:'100%'}}>
                {/* The way forward is never a button that only scrolls: the next step waits for a choice above. */}
                {customQuestionOnly?(customDecisionPending?<button data-bh-forward type="button" style={NEXT_CTA} onClick={()=>setDecisionSheet('generate')}>{customOrganisationFlow.generateLabel}</button>:<button data-bh-forward type="button" style={NEXT_CTA} onClick={()=>setPlanDetail(true)}>{fr?'Voir le planning':'See the plan'} →</button>):<p id="bh-plan-choice-hint" style={{fontSize:14,color:'var(--ash)',margin:'0 0 8px'}}>{customDecisionPending?(fr?'Choisissez une des options ci-dessus.':'Choose one of the options above.'):(fr?'Ajustez le planning ci-dessus pour continuer.':'Adjust the plan above to continue.')}</p>}
                {customQuestionOnly?null:<button data-bh-forward type="button" disabled aria-describedby="bh-plan-choice-hint" style={{...NEXT_CTA,opacity:0.55}}>{recipeGenerated?setupReturnLabel:customOrganisationFlow.steps.at(-1)?.id===9?customOrganisationFlow.generateLabel:`${customOrganisationFlow.steps.find(step=>step.id===nextCustomStep(9))?.chip ?? (fr?'Suivant':'Next')} →`}</button>}
              </div> : undefined}>
              {!styleKey ? (
                <NeedsStyleFirst fr={locale === 'fr'} onChoose={() => customFlow.onJump(1)} />
              ) : (
              planEdit||weekdayHost?null:<>{startNowProposalLine}{renderCustomScheduler(customStarterStepId !== null?'plan':'all')}</>
              )}
            </StepPage>

            {/* Prototype: one clear field per dough setting. */}
            <StepPage flow={customOrganisationFlow} id={10} backOverride={adjustOpen ? <button type="button" className="bh-back-action" data-adjust-back onClick={cancelAdjust}><BackLabel text={fr?'Retour à la recette':'Back to Recipe'}/></button> : undefined} nextOverride={adjustOpen && !yeastEntryBlocked ? <button data-bh-forward data-adjust-update type="button" style={NEXT_CTA} onClick={finishAdjust}>{setupReturnLabel}</button> : yeastEntryBlocked ? <button data-bh-forward type="button" disabled aria-describedby="bh-yeast-entry-note" style={{...NEXT_CTA,opacity:0.55}}>{recipeGenerated ? setupReturnLabel : fineTuneFinishes ? customOrganisationFlow.generateLabel : `${CUSTOM_STEPS.find(step=>step.id===nextCustomStep(10))?.chip ?? (fr?'Suivant':'Next')} →`}</button>
              : fineTuneFinishes ? <button data-bh-forward data-finetune-generate type="button" style={NEXT_CTA} onClick={finishFromFineTune}>{customOrganisationFlow.generateLabel}</button>
              : undefined}>
              {fineTuneFinishes && !planEdit && !weekdayHost && <div className="bh-plan-sheet-only">{renderCustomScheduler(customStarterStepId !== null?'plan':'all')}</div>}
              {/* Size, weight and the bread's flour basis are all set on Quantity, behind Adjust (14 Nov 2026). */}
              {/* Oven and mixing are asked once, on Equipment. */}
              {(() => {
                const style = styleKey ? ALL_STYLES[styleKey] : null;
                const zone = STYLE_HYDRATION_ZONES[styleKey!] ?? (breadProtocol ? {...FALLBACK_ZONE,classicMin:ALL_STYLES[styleKey!].hydration,classicMax:ALL_STYLES[styleKey!].hydration,name:ALL_STYLES[styleKey!].name} : FALLBACK_ZONE);
                const recommendation = styleKey && schedule && ovenType && yeastType ? calculateRecipe(styleKey, ovenType as OvenType, numItems, itemWeight, kitchenTemp, humidity, schedule, fridgeTemp, yeastType, 'custom', mixerType as MixerType, undefined, manualOil, manualSugar, flourChosen ? flourBlend : undefined, prefermentType, priorityOverride, prefermentFlourPct ?? prefPctDefault, manualSalt, targetDoughTemp, flourInFridge, wasteAllowance, prefGoesInFridge, feedToMixH, prefOffsetH || undefined, measuredFlourTemp, prefTempForBalance) : null;
                const recommendedHyd = recommendation?.hydration ?? style?.hydration ?? 64;
                // The suggested sum, with the flour the recipe uses (round 9 A): the hint and "Why this value?" read it.
                const hydSum = recommendedHydration(styleKey??'',ovenType as OvenType,kitchenTemp,humidity,recipeFlourBlend(styleKey??'','custom',flourChosen?flourBlend:undefined),mixerType ?? 'hand');
                const defaultTemp = styleKey ? ({neapolitan:23,contemporary:23,newyork:24,roman:25,pan:25,sourdough:24,brioche:22,pain_viennois:23,fougasse:25} as Record<string,number>)[styleKey] ?? 24 : 24;
                // Lean breads (no oil or sugar in the formula) don't offer them unless already set.
                const leanBread = bakeType==='bread' && !!style && (style.oil ?? 0)===0 && (style.sugar ?? 0)===0;
                // Round 42 (7): a style with oil or sugar by default, a value set, or the chip tapped shows the row; a style
                // that allows it otherwise offers "+ Oil" / "+ Sugar".
                const oilAllowed = !leanBread || manualOil!==undefined, sugarAllowed = !leanBread || manualSugar!==undefined;
                const showOil = oilAllowed && ((style?.oil ?? 0)>0 || (manualOil!==undefined&&manualOil!==(style?.oil ?? 0)) || !!ftOpen.oil);
                const showSugar = sugarAllowed && ((style?.sugar ?? 0)>0 || (manualSugar!==undefined&&manualSugar!==(style?.sugar ?? 0)) || !!ftOpen.sugar);
                const showWater = !!ftOpen.water || waterSource!=='room' || measuredWaterTemp!==undefined;
                const showTemps = !!ftOpen.temps || targetDoughTemp!==undefined || wastePct!==undefined || fridgeTemp!==6 || fridgeTimeH!==undefined || measuredFlourTemp!==undefined || measuredPrefermentTemp!==undefined;
                const fields = [
                  ...(!enrichedDirectOnly ? [
                    {group:'ingredient',label:fr?'Hydratation':'Hydration',aria:fr?'Hydratation, % de farine':'Hydration, % of flour',unit:'%',value:manualHydration ?? recommendedHyd,rec:recommendedHyd,min:zone.min,max:zone.max,step:0.5,set:setManualHydration,
                      // The one fact worth having beside the number: the style's classic range, and why the app moved off it.
                      hint:(()=>{const range=zone.classicMin===zone.classicMax?`${zone.classicMin}`:`${zone.classicMin}–${zone.classicMax}`;const outside=recommendedHyd>zone.classicMax+0.05||recommendedHyd<zone.classicMin-0.05;
                        // Name only what moved it (round 9 A: "…and your flour" with no flour in the sum).
                        const why=[hydSum.oven?(fr?'votre four':'your oven'):null,hydSum.kitchen?(fr?'votre cuisine':'your kitchen'):null,hydSum.flour?(fr?'votre farine':'your flour'):null].filter(Boolean) as string[];
                        const list=why.length>1?`${why.slice(0,-1).join(', ')} ${fr?'et':'and'} ${why.at(-1)}`:why[0];
                        return fr?`Classique pour ce style : ${range} %.${outside&&list?` ${formatPercent(recommendedHyd,locale)} ici pour ${list}.`:''}`:`Classic for this style: ${range}%.${outside&&list?` ${formatPercent(recommendedHyd,locale)} here for ${list}.`:''}`;})()},
                    {group:'ingredient',label:fr?'Sel':'Salt',aria:fr?'Sel, % de farine':'Salt, % of flour',unit:'%',value:manualSalt ?? style?.salt ?? 2.5,rec:style?.salt ?? 2.5,min:1.5,max:3.5,step:0.1,set:setManualSalt},
                    ...(!showOil ? [] : [{group:'ingredient',label:fr?'Huile':'Oil',aria:fr?'Huile, % de farine':'Oil, % of flour',unit:'%',value:manualOil ?? style?.oil ?? 0,rec:style?.oil ?? 0,min:0,max:styleKey==='pizza_romana'?ROLLED_OIL_MAX:10,step:0.5,set:setManualOil,
                      // Nothing to say about none; an amount gets what it does (and burning in a very hot oven).
                      hint:dryRolledDough(styleKey,manualHydration ?? recommendedHyd)&&(manualOil ?? style?.oil ?? 0)>=DRY_DOUGH_OIL_FROM?(fr?'Dans la farine, avant l’eau.':'Into the flour, before the water.'):(manualOil ?? style?.oil ?? 0)>0?unitText(oilGuidance(manualOil ?? style?.oil ?? 0,ovenType ?? '',styleKey ?? '',t),units):undefined}]),
                    ...(!showSugar ? [] : [{group:'ingredient',label:fr?'Sucre':'Sugar',aria:fr?'Sucre, % de farine':'Sugar, % of flour',unit:'%',value:manualSugar ?? style?.sugar ?? 0,rec:style?.sugar ?? 0,min:0,max:10,step:0.5,set:setManualSugar,
                      hint:(manualSugar ?? style?.sugar ?? 0)>0?unitText(sugarGuidance(manualSugar ?? style?.sugar ?? 0,ovenType ?? '',t).note,units):undefined}]),
                  ] : []),
                  {group:'process',label:fr?'Pâte après pétrissage':'Dough after mixing',aria:fr?`Température de la pâte après pétrissage, ${tempUnit(units)}`:`Dough temperature after mixing, ${tempUnit(units)}`,unit:tempUnit(units),temp:true,value:targetDoughTemp ?? defaultTemp,rec:defaultTemp,min:18,max:28,step:1,set:setTargetDoughTemp},
                  ...(totalFlourTarget===undefined?[{group:'process',label:fr?'Marge pour les pertes':'Extra for bowl loss',aria:fr?'Marge pour les pertes au pétrissage, % de la pâte':'Extra dough for bowl loss, % of the dough',unit:'%',value:wasteAllowance,rec:DEFAULT_WASTE_PCT,min:0,max:5,step:0.5,set:setWastePct}]:[]),
                ];
                const renderField = (field:typeof fields[number])=>{
                  // A temperature row shows and takes the baker's unit; the value is kept in °C.
                  const temp='temp' in field&&field.temp;
                  const shown=(c:number)=>temp?cToDisplay(c,units):Math.round(c*100)/100;
                  const stored=(n:number)=>temp?inputTempToC(n,units):n;
                  return <div key={field.aria}><label data-finetune-row style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,fontSize:16,marginBottom:'hint' in field&&field.hint?6:14}}><span data-finetune-label style={{minWidth:0}}>{field.label}</span>
                    {/* A decimal box in the locale's separator: « 2,2 % » in French, typed either way (round 9 S3). */}
                    <UnitInput decimal suffix={field.unit} label={field.aria} key={`${field.aria}:${field.value}:${units}`} defaultValue={formatDecimal(shown(field.value),fr)} onBlur={e=>{const n=parseDecimal(e.target.value);const next=Math.min(field.max,Math.max(field.min,stored(n)));if(e.target.value!==''&&Number.isFinite(n)&&Math.abs(shown(next)-shown(field.value))>1e-9)field.set(temp?Math.round(next*10)/10:next);else e.target.value=formatDecimal(shown(field.value),fr);}} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();e.currentTarget.blur();}}}/>
                  </label>
                  {'hint' in field&&field.hint&&<p data-field-hint style={{margin:'0 0 16px',fontSize:14,lineHeight:1.45,color:'var(--smoke)'}}>{field.hint}</p>}
                  {field.set===setManualHydration&&dryRolledDough(styleKey,field.value)&&(manualOil ?? style?.oil ?? 0)<DRY_DOUGH_OIL_FROM&&<p data-dry-dough-oil style={{margin:'0 0 4px',fontSize:14,lineHeight:1.45,color:'var(--ash)'}}>{fr?`Sous ${formatPercent(50,locale)}, il faut plus d’huile pour l’étaler. `:'Below 50%, it needs more oil to roll out. '}<button type="button" onClick={()=>setManualOil(DRY_DOUGH_OIL)} style={{minHeight:44,padding:0,border:0,background:'transparent',font:'inherit',fontWeight:500,color:'var(--terra)',cursor:'pointer'}}>{fr?`Mettre ${formatPercent(DRY_DOUGH_OIL,locale)} d’huile`:`Use ${DRY_DOUGH_OIL}% oil`}</button></p>}
                  {field.set===setManualHydration&&<div style={{marginBottom:16,fontSize:14}}>{/* Round 65 (review 21): the typed value is the box; the suggestion sits beside its Restore. */}{manualHydration!==undefined&&Math.abs(manualHydration-recommendedHyd)>0.005&&<span data-hydration-suggested style={{color:'var(--ash)'}}>{fr?`Conseillé ${formatPercent(recommendedHyd,locale)} · `:`Recommended ${formatPercent(recommendedHyd,locale)} · `}</span>}{manualHydration!==undefined&&Math.abs(manualHydration-recommendedHyd)>0.005&&<button type="button" data-hydration-reset aria-label={fr?`Rétablir les ${formatPercent(recommendedHyd,locale)} conseillés`:`Restore the recommended ${formatPercent(recommendedHyd,locale)}`} onClick={()=>setManualHydration(undefined)} style={{minHeight:44}}>{/* Round 61 (item 13): the reset names the suggestion, so a typed 72 % reads as above the 70 % suggested, with no new line. */}{fr?'Rétablir':'Restore'}</button>}<details><summary className="bh-chevron" style={{minHeight:44,cursor:'pointer'}}>{fr?'Pourquoi cette valeur ?':'Why this value?'}</summary>{(()=>{
                    // One line, as a sum: "Style 62% · oven +3 · flour +2 = 67%" (14 Nov 2026 audit), from the sum the recipe
                    // uses, with the flour the recipe uses (round 9 A: an unchosen flour added "+1" the recipe did not).
                    // Round 58 (2): how sure the flour's share is: a measured absorption (and whose sheet) or the type alone.
                    const basis=flourChosen?flourWaterBasis(flourBlend,locale):null;
                    // Round 61 (item 13): the sum in words, the home-oven ceiling said as a ceiling ("Your oven would add 4
                    // points, but in a home oven this dough stays at 70% at most."), never "+4 … → 70 %".
                    // Round 65 (review 20): aligned signed lines, the same numbers; the sentence stays the screen reader's.
                    const why=hydrationWhyRows(hydSum,recommendedHyd,locale,!!basis?.measured);
                    return <><div data-hydration-why role="group" aria-label={hydrationWhySentence(hydSum,recommendedHyd,locale,!!basis?.measured)} style={{display:'grid',gridTemplateColumns:'1fr auto',columnGap:16,margin:'6px 0 0',fontVariantNumeric:'tabular-nums',color:'var(--char)'}}>
                      {why.rows.map(row=><React.Fragment key={row.label}><span aria-hidden="true">{row.label}</span><span aria-hidden="true" style={{textAlign:'right'}}>{row.value}</span></React.Fragment>)}
                      {why.cap&&<span aria-hidden="true" style={{gridColumn:'1 / -1',color:'var(--ash)'}}>{why.cap}</span>}
                      <span aria-hidden="true" style={{borderTop:'1px solid var(--border)',paddingTop:4,marginTop:4,fontWeight:600}}>{fr?'Total':'Total'}</span><span aria-hidden="true" style={{borderTop:'1px solid var(--border)',paddingTop:4,marginTop:4,fontWeight:600,textAlign:'right'}}>{why.total}</span>
                    </div>
                      {basis&&<p data-hydration-w-note data-flour-water={basis.measured?'measured':'type'} style={{margin:'4px 0 0',color:'var(--smoke)'}}>{basis.line}</p>}</>;
                  })()}</details></div>}
                  </div>;};
                return <>

                  <h3 data-finetune-group="ingredients" style={{margin:'8px 0 12px',fontSize:13,fontWeight:650,letterSpacing:'.06em',textTransform:'uppercase' as const,color:'var(--smoke)'}}>{fr?'Ingrédients':'Ingredients'}</h3>
                  {fields.filter(field=>field.group==='ingredient').map(renderField)}
                  {yeastType==='sourdough' && (()=>{
                    // Starter % re-times the levain room-temperature bulk (Craig's curve);
                    // the fridge retard is not used to absorb it.
                    const flourG = recipe?.flour;
                    const recommendedPct = recipe?.sourdough && flourG ? Math.round(recipe.sourdough.starterGramsMid / flourG * 1000) / 10 : referenceStarterPct(kitchenTemp);
                    // The plan's value: the planner's raise as stored, not re-derived from rounded grams (18 Nov 2026 retention: 29.9 for 30).
                    const shownPct = starterPctOverride ?? autoStarterPct ?? recommendedPct;
                    return <div data-starter-override style={{marginBottom:18}}>
                      <label data-finetune-row style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,fontSize:16}}><span data-finetune-label style={{minWidth:0}}>{fr?'Levain':'Starter'}</span>
                        <UnitInput decimal suffix="%" label={fr?'Levain, % de farine':'Starter, % of flour'} key="starter" defaultValue={formatDecimal(shownPct,fr)} min={5} max={30} step={1}
                          onBlur={e=>{const n=parseDecimal(e.target.value);if(e.target.value===''||!Number.isFinite(n))return;const pct=Math.min(30,Math.max(5,Math.round(n*2)/2));if(starterPctOverride===undefined&&Math.abs(pct-shownPct)<0.25)return;setStarterPctOverride(pct);setPlanReplanPending(true);}}/>
                      </label>
                      <p style={{margin:'6px 0 0',fontSize:14,color:'var(--smoke)',lineHeight:1.45}}>{starterPctOverride!==undefined
                        ? (fr?'Le pointage suit cette quantité : moins de levain, pointage plus long.':'The rise follows this amount: less starter, longer rise.')
                        : levainLowered
                        ? (fr?'Réduit pour que la pâte pousse toute la nuit.':'Lowered so the dough can rise overnight.')
                        : autoStarterPct!==undefined
                        ? (fr?'Augmenté pour que le pointage tienne dans votre temps libre.':'Raised so the rise fits your free time.')
                        : (fr?'Calculé pour votre cuisine. Modifiez-le, le pointage suit.':'Set for your kitchen. Change it and the rise follows.')}</p>
                      {starterPctOverride!==undefined&&<button type="button" onClick={()=>{setStarterPctOverride(undefined);setPlanReplanPending(true);}} style={{minHeight:44,marginTop:6,padding:'8px 12px',border:'1px solid var(--border)',borderRadius:9,background:'var(--paper)',color:'var(--char)',fontSize:16,cursor:'pointer'}}>{fr?'Revenir à la quantité calculée':'Use the calculated amount'}</button>}
                    </div>;
                  })()}
                  {yeastType && yeastType!=='sourdough' && yeastEntryMethod && (()=>{
                    // Entered in the baker's own yeast; stored as IDY so a yeast change keeps the timing.
                    const conversion = YEAST_TYPES[yeastType]?.conversion ?? 1;
                    // Until the Custom plan exists the amount is "Set after timing", never another plan's.
                    // Round 23 (item 12): Fine-tune that creates the recipe has its planner mounted, so the amount is known there too.
                    const planReady = recipeGenerated || customPlanSeen || fineTuneFinishes;
                    // A poolish or biga (round 7): its own yeast (% of its flour) and the final dough's, each
                    // "Auto" until the baker types; under one "Yeast · instant dry" line so each label stays short.
                    const pref = prefermentType==='poolish'||prefermentType==='biga' ? prefermentType as FlourPreferment : null;
                    const prefName = pref==='biga' ? 'biga' : 'poolish';
                    const prefEntered = pref && prefYeastOverride?.type===pref ? prefYeastOverride.pct : undefined;
                    const prefAutoPct = pref && planReady && prefEntered===undefined && recipe?.preferment && recipe.preferment.prefFlour>0
                      ? recipe.preferment.prefYeastGramsIDY/recipe.preferment.prefFlour*100*conversion : undefined;
                    const prefIssue = pref && prefYeastIssue?.type===pref ? prefYeastIssue : null;
                    // Round 8 (S2): percentages with the locale's separator, durations in baker time (« 11 h 45 »).
                    const pctText=(value:number)=>bakerPct(value,fr);
                    // Round 13 (item 4): an offer that weighs what the calculated amount weighs (at the grams the recipe shows) is not offered.
                    const sameGrams=(a:number,b:number|null,flourG:number|undefined)=>b!==null&&(flourG&&flourG>0?formatYeastDose(flourG*a/100)===formatYeastDose(flourG*b/100):Math.abs(a-b)<0.005);
                    const secondaryButton:React.CSSProperties={minHeight:44,padding:'8px 12px',border:'1px solid var(--border)',borderRadius:9,background:'var(--paper)',color:'var(--char)',fontSize:16,cursor:'pointer'};
                    const clearPrefYeast=()=>{setPrefYeastIssue(null);if(prefYeastOverride!==undefined){setPrefYeastOverride(undefined);setPlanReplanPending(true);}};
                    const prefRow = pref && <div data-pref-yeast-override>
                      <p data-finetune-label data-yeast-heading style={{margin:'0 0 8px',fontSize:16}}>{yeastRowLabel(yeastType,fr)}</p>
                      <label data-finetune-row style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,fontSize:16,marginBottom:10}}><span data-finetune-label style={{minWidth:0}}>{fr?(pref==='biga'?'Dans la biga':'Dans le poolish'):`In the ${prefName}`}</span>
                        <UnitInput decimal suffix="%" width={120} label={fr?`Levure ${pref==='biga'?'de la biga':'du poolish'}, % de la farine ${pref==='biga'?'de la biga':'du poolish'}, ${(localName(YEAST_TYPES[yeastType]) ?? yeastType).toLowerCase()}`:`${pref==='biga'?'Biga':'Poolish'} yeast, % of the ${prefName} flour, ${(localName(YEAST_TYPES[yeastType]) ?? yeastType).toLowerCase()}`}
                          key={`pref-yeast:${pref}:${prefEntered ?? 'auto'}:${prefAutoPct ?? ''}:${prefIssue?`issue${prefIssue.shownPct}`:''}:${locale}`} defaultValue={prefIssue?formatDecimal(prefIssue.shownPct,fr):prefEntered!==undefined?formatDecimal(roundShownPct(prefEntered*conversion),fr):''} placeholder={autoPctPlaceholder(prefAutoPct,fr)}
                          aria-describedby={prefIssue?'bh-pref-yeast-note':undefined}
                          onBlur={e=>{
                            // An empty box is the calculated amount again (round 8, bug 1).
                            if(e.target.value.trim()===''){clearPrefYeast();return;}
                            const n=parseDecimal(e.target.value);if(!Number.isFinite(n))return;
                            const idy=Math.min(PREF_YEAST_MAX_PCT,Math.max(PREF_YEAST_MIN_PCT,n/conversion));
                            // Round 15 (item 3): a clamp is said, never silent (3 % in a biga: the field takes 2 % at most).
                            const clampedFrom=Math.abs(idy-n/conversion)>1e-9?Math.round(n*1000)/1000:undefined;
                            if(prefEntered===undefined&&recipe?.preferment&&recipe.preferment.prefFlour>0&&Math.abs(idy-recipe.preferment.prefYeastGramsIDY/recipe.preferment.prefFlour*100)<0.0005){setPrefYeastIssue(null);return;}
                            const pct=Math.round(idy*10000)/10000;
                            // A window the amount cannot take (or no time left before the mix) is not applied: said here, before any plan moves.
                            const availableH=planReady&&+startTime>Date.now()?(+startTime-Date.now())/3600000:Infinity;
                            const fit=prefYeastFit(pref,pct,availableH);
                            const shown=roundShownPct(idy*conversion);
                            // The nearest amount towards the calculated one that fits a window and gives a plan (round 9, S2: offered
                            // for every statement, as for the dough's own amount).
                            const calc=calcYeast?.pref?.type===pref?calcYeast?.pref.pct:undefined;
                            // Round 13 (item 6): a suggestion passes the same window check as an entry (prefYeastFit), so a cool-spot biga's
                            // "fits" and the amounts it accepts never contradict (1 % fresh accepted at 16 h, 1.5 % told "0.7 % fits").
                            // Round 15 (item 3): one window check per storage. A statement speaks of the storage the plan is on, and a
                            // suggestion is an amount that storage's window holds (planned there), never another storage's hours.
                            const storageNow=prefermentYeastStorages(pref,pref==='poolish'?poolishStorage:bigaStorage==='cool'?'room':bigaStorage,prefGoesInFridge,bigaCoolOffered(bigaStorage,kitchenTemp));
                            const stated=storageNow.includes(prefGoesInFridge)?prefGoesInFridge:storageNow[0];
                            const fitsShown=(v:number)=>{const p=Math.round(v/conversion*10000)/10000;const t=prefermentYeastTiming(pref,p,stated,prefYeastCtx(pref,stated));if(!t||t.min>availableH+1e-9)return false;const e=planReady?yeastEntryInput(conversion,p):null;return !e||!!entryPlanSearch(effectiveYeastOverride,e,undefined,{softNights:true});};
                            const nearest=()=>{
                              if(calc===undefined||Math.abs(calc*conversion-shown)<0.0005)return null;
                              const ref=Math.round(calc*conversion*1000)/1000;
                              const towards=nearestFittingShownPct(shown,ref,fitsShown);if(towards!==null)return towards;
                              // The calculated amount itself may be timed into the night as an entry (its window is narrower than the
                              // planner's): the typing steps between the typed amount and twice past the calculated one, nearest first.
                              // Round 17 (finding 3): every typing step from a quarter of the smaller to four times the larger, so a far
                              // amount (1.5 % or 0.1 % in a biga) still hears of the nearest one that fits.
                              const steps:number[]=[];const lo=Math.max(0.01,Math.min(shown,ref)/4),hi=Math.max(shown,ref)*4;
                              for(let v=lo;v<=hi&&steps.length<120;v*=1.06)steps.push(v<1?Math.round(v*100)/100:Math.round(v*10)/10);
                              return [...new Set(steps)].filter(v=>Math.abs(v-shown)>=0.0005&&v<=PREF_YEAST_MAX_PCT*conversion+1e-9).sort((a,b)=>Math.abs(Math.log(a/shown))-Math.abs(Math.log(b/shown))).find(fitsShown)??null;
                            };
                            if(!fit.fits){
                              // Round 17 (finding 3): the statement speaks of the storage the plan uses (`stated`), never of another
                              // storage's hours: its window's miss, else (its window holds the amount) the time it needs before the mix.
                              const miss=prefermentWindowMiss(pref,pct,stated,prefYeastCtx(pref,stated));
                              const there=miss?null:prefermentYeastTiming(pref,pct,stated,prefYeastCtx(pref,stated));
                              setPrefYeastIssue({type:pref,shownPct:shown,reason:miss?(miss.fast?'fast':'slow'):there?'time':'slow',hours:miss?miss.hours:there?there.min:fit.hours,inFridge:stated,suggestedShownPct:nearest(),clampedFrom});return;}
                            // Round 8 (bug 6): the planner's own search with this preferment window (and the final dough's
                            // amount), so a fresh or active-dry amount that would leave no plan is said here, not on the plan.
                            const entry=planReady?yeastEntryInput(conversion,pct):null;
                            // Night steps never refuse an amount (owner, 22 Nov 2026): the search that judges it lifts the night rule.
                            if(entry&&!entryPlanSearch(effectiveYeastOverride,entry,undefined,{softNights:true})&&entryPlanSearch(effectiveYeastOverride,yeastEntryInput(conversion,undefined)!,undefined,{softNights:true})){
                              // Busy times are named only when there are some and they are the reason (round 9, bug D).
                              const reason=entry.blocks.length&&entryPlanSearch(effectiveYeastOverride,entry,undefined,{ignoreBlocks:true,softNights:true})?'busy':'plan';
                              setPrefYeastIssue({type:pref,shownPct:shown,reason,hours:fit.timing.hours,inFridge:fit.timing.inFridge,suggestedShownPct:nearest(),clampedFrom});return;
                            }
                            if(clampedFrom!==undefined){setPrefYeastIssue({type:pref,shownPct:shown,reason:'max',hours:fit.timing.hours,inFridge:fit.timing.inFridge,suggestedShownPct:shown,clampedFrom});return;}
                            setPrefYeastIssue(null);setPrefYeastOverride({type:pref,pct});setPlanReplanPending(true);}}/>
                      </label>
                      {prefIssue&&(()=>{
                        const inPref=fr?(pref==='biga'?'dans la biga':'dans le poolish'):`in the ${prefName}`;
                        // Round 15 (item 3): one storage per statement, the one its hours were read for (the plan's), and its window only.
                        const place=prefIssue.inFridge?(fr?'au frigo':'in the fridge'):pref==='biga'?(fr?'dans un endroit frais':'in a cool spot'):(fr?'à température ambiante':'at room temperature');
                        const bounds=prefermentYeastBounds(pref,prefIssue.inFridge,prefYeastCtx(pref,prefIssue.inFridge).planMinH);
                        const takes=fr?`${pref==='biga'?'une biga':'un poolish'} y demande ${bounds.min} à ${bounds.max} h`:`a ${prefName} takes ${bounds.min}–${bounds.max} h there`;
                        const needs=Number.isFinite(prefIssue.hours)?(fr?`demande environ ${bakerHours(prefIssue.hours)} ${place}`:`needs about ${bakerHours(prefIssue.hours)} ${place}`):(fr?`demande plus de 72 h ${place}`:`needs more than 72 h ${place}`);
                        const past=fr?`est ${pref==='biga'?'passée':'passé'} après environ ${bakerHours(prefIssue.hours)} ${place}`:`is past its best after about ${bakerHours(prefIssue.hours)} ${place}`;
                        const clampLine=prefIssue.clampedFrom!==undefined?(fr?`${pctText(prefIssue.clampedFrom)} dépasse ce que ce champ accepte (${pctText(roundShownPct(PREF_YEAST_MAX_PCT*conversion))} au plus). `:`${pctText(prefIssue.clampedFrom)} is more than this field takes (${pctText(roundShownPct(PREF_YEAST_MAX_PCT*conversion))} at most). `):'';
                        // The calculated amount has its own button: never offered twice (round 11, item 8).
                        const calcShown=calcYeast?.pref?.type===pref?roundShownPct(calcYeast?.pref.pct*conversion):null;
                        const suggested=prefIssue.suggestedShownPct!==null&&sameGrams(prefIssue.suggestedShownPct,calcShown,recipe?.preferment?.prefFlour)?null:prefIssue.suggestedShownPct;
                        const fitsLine=suggested!==null?(fr?` ${pctText(suggested)} convient.`:` ${pctText(suggested)} fits.`):'';
                        const text=clampLine+(prefIssue.reason==='max'
                          ?(fr?`${pctText(prefIssue.shownPct)} ${inPref} convient.`:`${pctText(prefIssue.shownPct)} ${inPref} fits.`)
                          :prefIssue.reason==='fast'||prefIssue.reason==='slow'
                          ?(fr?`${pctText(prefIssue.shownPct)} ${inPref} ${prefIssue.reason==='fast'?past:needs} ; ${takes}.${fitsLine}`:`${pctText(prefIssue.shownPct)} ${inPref} ${prefIssue.reason==='fast'?past:needs}; ${takes}.${fitsLine}`)
                          :prefIssue.reason==='busy'
                          ?(fr?`Avec ${pctText(prefIssue.shownPct)} ${inPref}, chaque planning empiète sur vos moments occupés.${fitsLine}`:`With ${pctText(prefIssue.shownPct)} ${inPref}, every plan runs into your busy times.${fitsLine}`)
                          :prefIssue.reason==='plan'
                          ?(fr?`Avec ${pctText(prefIssue.shownPct)} ${inPref}, aucun planning ne tient avant votre cuisson.${fitsLine}`:`With ${pctText(prefIssue.shownPct)} ${inPref}, no plan fits before your bake.${fitsLine}`)
                          :(fr?`${pctText(prefIssue.shownPct)} ${inPref} demande environ ${bakerHours(prefIssue.hours)} ${place} avant le pétrissage ; votre pétrissage est dans ${countdownHours((+startTime-Date.now())/3600000)}.${fitsLine}`:`${pctText(prefIssue.shownPct)} ${inPref} needs about ${bakerHours(prefIssue.hours)} ${place} before the mix; your mix is in ${countdownHours((+startTime-Date.now())/3600000)}.${fitsLine}`));
                        return <div id="bh-pref-yeast-note" data-pref-yeast-issue role="status" className="bh-plan-notice" style={{margin:'0 0 10px'}}>
                          <p style={{margin:'0 0 10px',fontSize:15,lineHeight:1.5}}>{text}</p>
                          <div style={{display:'flex',flexWrap:'wrap',gap:8}}>
                            {suggested!==null&&<button type="button" data-use-suggested-pref-yeast style={secondaryButton} onClick={()=>{setPrefYeastIssue(null);setPrefYeastOverride({type:pref,pct:Math.round(suggested/conversion*10000)/10000});setPlanReplanPending(true);}}>{fr?`Utiliser ${pctText(suggested)}`:`Use ${pctText(suggested)}`}</button>}
                            <button type="button" data-use-calculated-pref-yeast style={secondaryButton} onClick={clearPrefYeast}>{fr?'Utiliser la quantité calculée':'Use the calculated amount'}</button>
                          </div>
                        </div>;
                      })()}
                      {!prefIssue&&prefYeastClearedLine(pref)}
                    </div>;
                    const shownPct = yeastPctOverride!==undefined ? yeastPctOverride*conversion : planReady ? (pref&&recipe&&recipe.flour>0?(recipeYeastTotal(recipe)??0)/recipe.flour*100:recipe?.yeast?.convertedPct) : undefined;
                    // Rounds 151, 153: with a poolish or biga the amount is the whole dough's, so it is never less than that holds.
                    const leastDough = pref&&recipe?.preferment&&recipe.flour>0 ? Math.max(0.02,Math.ceil(recipe.preferment.prefYeastGramsIDY/recipe.flour*1e4*conversion-1e-6)/100/conversion) : 0.02;
                    const yeastName = (localName(YEAST_TYPES[yeastType]) ?? yeastType).toLowerCase();
                    const entryIssue = yeastEntryIssue && eatTime && yeastEntryIssue.bakeAt===+eatTime ? yeastEntryIssue : null;
                    // Round 7 (owner): the box is empty until the baker types; it reads "Auto", or the
                    // plan's amount greyed ("0.18 · auto"), so the calculation is visibly the app's.
                    // Round 11 (item 8): the amount the recipe will use: while the plan waits to be re-derived (an amount just cleared),
                    // the calculated amount of the plan before it, not the one the waiting plan's times give.
                    const autoPct = yeastPctOverride===undefined && shownPct!==undefined ? (planReplanPending && calcYeast?.idyPct!==undefined ? calcYeast?.idyPct*conversion : shownPct) : undefined;
                    const clearYeast=()=>{setYeastEntryIssue(null);if(yeastPctOverride!==undefined){setYeastPctOverride(undefined);setPlanReplanPending(true);}};
                    // Round 15 (O2): the amount alone; its plan is derived from the current inputs (no knead remembered with it).
                    const applyYeast=(idy:number)=>{setYeastEntryIssue(null);setYeastPctOverride(idy);if(fridgeTimeH!==undefined){setFridgeTimeH(undefined);setFridgeTimeNote('fridgeCleared');}else setFridgeTimeNote(null);setPlanReplanPending(true);};
                    // One helper line, none while a statement shows (round 8, S3).
                    // Round 13 (item 7): "less yeast, longer rise" only when less than the calculated amount was entered.
                    const lessDough = yeastPctOverride!==undefined&&calcYeast?.idyPct!==undefined&&yeastPctOverride<calcYeast?.idyPct-1e-9
                      // Round 142 (Luca: "a longer rise" for a dough kneaded ten hours later, out of the fridge): only when it does start no later.
                      &&!(()=>{const mine=eatTime&&autoPlan?planEntryFor(blocks,eatTime):null;return !!mine&&+mine.times.start>+autoPlan!.times.start+60000;})();
                    // Round 17 (finding 6): "a longer biga" only when the plan's preferment is longer than the calculated plan's
                    // (a biga held at its storage's shortest window stays 24 h whatever the amount).
                    const lessPref = prefEntered!==undefined&&calcYeast?.pref?.type===pref&&prefEntered<calcYeast?.pref.pct-1e-9&&(!autoPlan||prefOffsetH>autoPlan.times.prefHours+0.01);
                    // Round 17 (finding 6): no "use the calculated amount" for an amount that weighs what the calculated one weighs.
                    // (The amount as typed and shown, to the thousandth: an amount the timing reads differently keeps its way back.)
                    const doughIsCalc = yeastPctOverride!==undefined&&calcYeast?.idyPct!==undefined&&Math.round(yeastPctOverride*conversion*1000)===Math.round(calcYeast.idyPct*conversion*1000);
                    // Round 21 (P): the night line's pair is Use x % / Keep; its Use weighing what the calculated amount weighs makes
                    // "Use the calculated amount" a second button for the same thing, so it goes.
                    const nightUseIsCalc = !!entryNight&&!entryNight.kept&&!!entryNight.offer&&!entryNight.offer.pref&&calcYeast?.idyPct!==undefined
                      &&sameGrams(entryNight.offer.shown,Math.round(calcYeast.idyPct*conversion*1000)/1000,recipe?.flour);
                    const prefIsCalc = prefEntered!==undefined&&calcYeast?.pref?.type===pref&&Math.round(prefEntered*conversion*1000)===Math.round(calcYeast.pref.pct*conversion*1000);
                    // Round 159 (owner: "if the time for the poolish is low, highlight it with a better option"): a typed amount ripe well before the
                    // calculated one works, and says what it costs; the calculated amount's own button is under it.
                    const shortPrefH = prefEntered!==undefined&&calcYeast?.pref?.type===pref&&prefEntered>calcYeast.pref.pct+1e-9&&autoPlan&&!planReplanPending&&autoPlan.times.prefHours-prefOffsetH>=2 ? autoPlan.times.prefHours : null;
                    const helper = entryIssue||prefIssue||entryNight||(pref&&prefYeastClearedLine(pref)) ? null : pref
                      ? (prefEntered!==undefined&&yeastPctOverride!==undefined
                        ? (lessDough&&lessPref?(fr?'Horaires recalculés pour ces doses : moins de levure, pousse plus longue.':'Times recalculated for these amounts: less yeast, a longer rise.'):(fr?'Horaires recalculés pour ces doses.':'Times recalculated for these amounts.'))
                        : prefEntered!==undefined
                        ? shortPrefH!==null?(fr?`${pref==='biga'?'Cette biga est prête':'Ce poolish est prêt'} en ${bakerHours(prefOffsetH)} : ça marche, avec moins de goût. La quantité calculée lui laisse ${bakerHours(shortPrefH)}.`:`This ${prefName} is ready in ${bakerHours(prefOffsetH)}: it works, with less flavour. The calculated amount gives it ${bakerHours(shortPrefH)}.`):(lessPref?(fr?`Horaires recalculés pour cette dose : moins de levure, ${pref==='biga'?'biga':'poolish'} plus long${pref==='biga'?'ue':''}.`:`Times recalculated for this amount: less yeast, a longer ${prefName}.`):(fr?'Horaires recalculés pour cette dose.':'Times recalculated for this amount.'))
                        : yeastPctOverride!==undefined
                        ? (lessDough?(fr?'Horaires recalculés pour cette dose : moins de levure, pousse plus longue.':'Times recalculated for this amount: less yeast, a longer rise.'):(fr?'Horaires recalculés pour cette dose.':'Times recalculated for this amount.'))
                        : (fr?`Nous les calculons pour votre planning. Saisissez les vôtres, les horaires suivent ; ${pref==='biga'?'celle de la biga':'celle du poolish'} est en % de sa propre farine.`:`We calculate both for your plan. Enter your own and the timing follows; the ${prefName} amount is a % of its own flour.`))
                      : yeastPctOverride!==undefined
                      ? (lessDough?(fr?'Les horaires suivent cette quantité : moins de levure, pousse plus longue.':'Your timing follows this amount: less yeast, longer rise.'):(fr?'Les horaires suivent cette quantité.':'Your timing follows this amount.'))
                      : (fr?'Nous la calculons pour votre planning. Saisissez la vôtre, les horaires suivent.':'We calculate it for your plan. Enter your own and the timing follows.');
                    return <div style={{marginBottom:18}}>{prefRow}<div data-yeast-override>
                      <label data-finetune-row style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,fontSize:16}}><span data-finetune-label style={{minWidth:0}}>{pref?(fr?'Au total':'In all'):yeastRowLabel(yeastType,fr)}</span>
                        <UnitInput decimal suffix="%" width={120} label={pref?(fr?`Levure au total, ${pref==='biga'?'biga comprise':'poolish compris'}, % de farine, ${yeastName}`:`Yeast in all, ${prefName} included, % of flour, ${yeastName}`):fr?`Levure, % de farine, ${yeastName}`:`Yeast, % of flour, ${yeastName}`} key={`yeast:${locale}`} defaultValue={entryIssue?formatDecimal(entryIssue.shownPct,fr):yeastPctOverride!==undefined&&shownPct!==undefined?formatDecimal(Math.round(shownPct*1000)/1000,fr):''} placeholder={autoPctPlaceholder(autoPct,fr)}
                          aria-describedby={entryIssue?'bh-yeast-entry-note':undefined}
                          onBlur={e=>{
                            // An empty box is the calculated amount again: the statement goes, the recipe follows (round 8, bug 1).
                            if(e.target.value.trim()===''){clearYeast();return;}
                            const n=parseDecimal(e.target.value);if(!Number.isFinite(n))return;
                            const idy=Math.min(2,Math.max(leastDough,n/conversion));
                            // Round 15 (item 3): a clamp is said, never silent.
                            const clampedFrom=Math.abs(idy-n/conversion)>1e-9?Math.round(n*1000)/1000:undefined;
                            if(clampedFrom===undefined&&recipe?.yeast&&yeastPctOverride===undefined&&Math.abs(idy-recipe.yeast.pct)<0.0005){setYeastEntryIssue(null);return;}
                            // An amount that gives no plan is not applied: say so here, before any plan moves. The check runs the
                            // plan's own timing and search (round 8, M2/bugs 3, 6, 7), for the final dough of a poolish or biga too.
                            const entry=eatTime&&+eatTime>Date.now()?yeastEntryInput(conversion):null;
                            const check=entry?checkYeastEntry(Math.round(idy*10000)/10000,entry):null;
                            if(check&&!check.fits){setYeastEntryIssue({shownPct:Math.round(idy*conversion*1000)/1000,bakeAt:+eatTime!,check,clampedFrom});return;}
                            if(check&&clampedFrom!==undefined){const shownIdy=Math.round(idy*conversion*1000)/1000;setYeastEntryIssue({shownPct:shownIdy,bakeAt:+eatTime!,check:{...check,fits:false,reason:'max',suggestedShownPct:shownIdy},clampedFrom});return;}
                            applyYeast(Math.round(idy*10000)/10000);}}/>
                      </label>
                      {entryIssue&&(()=>{
                        const {check}=entryIssue;
                        // Beside "Use the calculated amount", the calculated amount is not offered again (round 11, item 8).
                        const calcShown=calcYeast?.idyPct!==undefined?Math.round(calcYeast?.idyPct*conversion*1000)/1000:null;
                        const suggested=check.reason!=='time'&&check.suggestedShownPct!==null&&sameGrams(check.suggestedShownPct,calcShown,recipe?.flour)?null:check.suggestedShownPct;
                        const lim=entryIssue.clampedFrom!==undefined?Math.round((entryIssue.clampedFrom>entryIssue.shownPct?2:leastDough)*conversion*1000)/1000:null;
                        const clampLine=lim!==null&&entryIssue.clampedFrom!==undefined?pref&&entryIssue.clampedFrom<entryIssue.shownPct?(fr?`${pref==='biga'?'La biga':'Le poolish'} en contient déjà plus que ${pctText(entryIssue.clampedFrom)}. `:`The ${prefName} alone holds more than ${pctText(entryIssue.clampedFrom)}. `):(fr?`${pctText(entryIssue.clampedFrom)} ${entryIssue.clampedFrom>entryIssue.shownPct?'dépasse':'est sous'} ce que ce champ accepte (${pctText(lim)} au ${entryIssue.clampedFrom>entryIssue.shownPct?'plus':'moins'}). `:`${pctText(entryIssue.clampedFrom)} is ${entryIssue.clampedFrom>entryIssue.shownPct?'more':'less'} than this field takes (${pctText(lim)} at ${entryIssue.clampedFrom>entryIssue.shownPct?'most':'least'}). `):'';
                        const text=clampLine+(check.reason==='max'?(fr?`${pctText(entryIssue.shownPct)} convient.`:`${pctText(entryIssue.shownPct)} fits.`):'')+(check.reason==='max'?'':check.reason==='time'
                          ?(fr?`${pctText(entryIssue.shownPct)} ${check.neededH===null?'demande plus de 96 h':`demande environ ${bakerHours(check.neededH)}`} ; votre cuisson est dans ${countdownHours(check.availableH)}.${suggested!==null?` ${pctText(suggested)} convient.`:''}`
                            :`${pctText(entryIssue.shownPct)} ${check.neededH===null?'needs more than 96 h':`needs about ${bakerHours(check.neededH)}`}; your bake is in ${countdownHours(check.availableH)}.${suggested!==null?` ${pctText(suggested)} fits.`:''}`)
                          // Round 9 (bug D): busy times are named only when the baker has some and they are the reason.
                          :`${check.reason==='busy'
                            ?(fr?`Avec ${pctText(entryIssue.shownPct)}, chaque planning empiète sur vos moments occupés.`:`With ${pctText(entryIssue.shownPct)}, every plan runs into your busy times.`)
                            :check.reason==='fast'
                            ?(fr?`Avec ${pctText(entryIssue.shownPct)}, la pâte lève trop vite pour ses étapes.`:`With ${pctText(entryIssue.shownPct)}, the dough rises too fast for its steps.`)
                            :(fr?`Avec ${pctText(entryIssue.shownPct)}, aucun planning ne tient avant votre cuisson.`:`With ${pctText(entryIssue.shownPct)}, no plan fits before your bake.`)}${suggested!==null?(fr?` ${pctText(suggested)} convient.`:` ${pctText(suggested)} fits.`):''}`);
                        return <div id="bh-yeast-entry-note" data-yeast-entry-issue data-reason={check.reason ?? undefined} role="status" className="bh-plan-notice" style={{margin:'8px 0 0'}}>
                          <p style={{margin:'0 0 10px',fontSize:15,lineHeight:1.5}}>{text}</p>
                          <div style={{display:'flex',flexWrap:'wrap',gap:8}}>
                            {suggested!==null&&<button type="button" data-use-minimum-yeast style={secondaryButton} onClick={()=>applyYeast(Math.round(suggested/conversion*10000)/10000)}>{fr?`Utiliser ${pctText(suggested)}`:`Use ${pctText(suggested)}`}</button>}
                            {/* The amount's own problem gets the amount's answers; a later bake only when time is short (bug 6). */}
                            {check.reason==='time'
                              ?<button type="button" data-yeast-change-bake style={secondaryButton} onClick={()=>{setYeastEntryIssue(null);openSetupStep(9,true);}}>{fr?'Changer l’heure de cuisson':'Change bake time'}</button>
                              :<button type="button" data-ft-use-calculated-yeast style={secondaryButton} onClick={clearYeast}>{fr?'Utiliser la quantité calculée':'Use the calculated amount'}</button>}
                          </div>
                        </div>;
                      })()}
                      {/* Round 15 (O2): the same Use/Keep line as the editor, the Recipe and Preparation; kept, it still names the steps. */}
                      {!entryIssue&&!prefIssue&&entryNightView('finetune')}
                      {helper&&<p data-yeast-helper style={{margin:'6px 0 0',fontSize:14,color:'var(--smoke)',lineHeight:1.45}}>{helper}</p>}
                      {/* One "calculated amount" per field (round 8, S3): none beside a statement that already offers it. */}
                      {pref&&prefEntered!==undefined&&!prefIssue&&!prefIsCalc&&<button type="button" data-pref-yeast-reset onClick={clearPrefYeast} style={{...secondaryButton,marginTop:6,marginRight:8}}>{fr?(pref==='biga'?'Biga : quantité calculée':'Poolish : quantité calculée'):`${pref==='biga'?'Biga':'Poolish'}: use the calculated amount`}</button>}
                      {yeastPctOverride!==undefined&&!entryIssue&&!doughIsCalc&&!nightUseIsCalc&&<button type="button" data-ft-use-calculated-yeast onClick={clearYeast} style={{...secondaryButton,marginTop:6}}>{pref?(fr?'Total : quantité calculée':'In all: use the calculated amount'):fr?'Revenir à la quantité calculée':'Use the calculated amount'}</button>}
                    </div></div>;
                  })()}
                  {/* Round 42 (7): rarer rows on demand. Temperatures holds the dough after mixing, the fridge, the fridge time,
                      the bowl loss and the measured temperatures; Water the water source (and the ice method with a spiral). */}
                  {(()=>{const chips=[
                    ...(oilAllowed&&!showOil?[{k:'oil' as const,label:fr?'Huile':'Oil',name:fr?'Afficher l’huile':'Show oil'}]:[]),
                    ...(sugarAllowed&&!showSugar?[{k:'sugar' as const,label:fr?'Sucre':'Sugar',name:fr?'Afficher le sucre':'Show sugar'}]:[]),
                    ...(!showWater?[{k:'water' as const,label:fr?'Eau':'Water',name:fr?'Afficher l’eau':'Show water'}]:[]),
                    // Round 45 (5): every chip on one row from 320 px (the owner missed "+ Fridge & temperatures" on a second row):
                    // "Fridge" / « Frigo » on the chip, the full name read aloud and as the group's heading once open.
                    ...(!showTemps?[{k:'temps' as const,label:fr?'Frigo':'Fridge',name:fr?'Afficher le frigo et les températures':'Show fridge & temperatures'}]:[]),
                  ];return chips.length>0&&<div data-finetune-chips role="group" aria-label={fr?'Autres réglages':'More settings'} style={{display:'flex',flexWrap:'nowrap',gap:6,margin:'4px 0 16px'}}>
                    {chips.map(c=><button key={c.k} type="button" data-finetune-chip={c.k} aria-pressed={false} aria-label={c.name} onClick={()=>setFtOpen(o=>({...o,[c.k]:true}))} style={{minHeight:44,minWidth:44,padding:'0 10px',borderRadius:20,border:'1px solid var(--border)',background:'transparent',color:'var(--char)',font:'inherit',fontSize:14,fontWeight:500,whiteSpace:'nowrap',cursor:'pointer',flexShrink:0}}><span aria-hidden="true">+ </span>{c.label}</button>)}
                  </div>;})()}
                  {!kitchenAnswered && <KitchenSlider value={kitchenTemp} units={units} fr={fr} onChange={c=>{setKitchenTemp(c);confirmSetting('climate',c);setPlanReplanPending(true);}}/>}
                  {showTemps&&<>
                  <h3 data-finetune-group="process" style={{margin:'8px 0 12px',fontSize:13,fontWeight:650,letterSpacing:'.06em',textTransform:'uppercase' as const,color:'var(--smoke)'}}>{fr?'Frigo et températures':'Fridge & temperatures'}</h3>
                  {fields.filter(field=>field.group==='process').map(renderField)}
                  {/* "Inside the fridge" says where it is read (was a helper line, 20 Nov 2026 round 7). */}
                  <label data-finetune-row style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,fontSize:16,marginBottom:14}}><span data-finetune-label style={{minWidth:0}}>{fr?'Dans le frigo':'Inside the fridge'}</span>
                    <UnitInput data-fridge-temp suffix={tempUnit(units)} label={fr?`Température dans le frigo, près de la pâte, ${tempUnit(units)}`:`Temperature inside the fridge, near the dough, ${tempUnit(units)}`} key={`fridge:${units}`} decimal defaultValue={formatDecimal(Math.round(cToDisplay(fridgeTemp,units)*10)/10,fr)} onBlur={e=>{const n=parseDecimal(e.target.value);if(e.target.value===''||!Number.isFinite(n))return;const c=Math.min(15,Math.max(1,inputTempToC(n,units)));if(Math.abs(c-fridgeTemp)>0.01){setFridgeTemp(c);setPlanReplanPending(true);}}}/>
                  </label>
                  {/* Round 27 (H2): Custom's fridge time. Auto is today's plan; a time sets the cold retard and the yeast follows
                      the plan (the yeast model). An entered amount and a fridge time exclude each other, each saying so in one line. */}
                  {tab==='custom' && yeastType && yeastType!=='sourdough' && (prefermentType ?? 'none')==='none' && fridgeTimeOffered(styleKey) && mixerType && (()=>{
                    const timingIn = eatTime ? { bake: eatTime, blocks: [], kitchenTemp, preheatMin: planPreheatMin, exitLeadMin: exitLeadOnly, planLadder, mixerType: mixerType as MixerType, styleKey: styleKey!, numItems, itemWeight, mixingBatches: selectedMixingBatches, fridgeTemp, hydration: poolishInputs.hydrationPct ?? 65, doughTempC: targetDoughTemp, maxH: Math.max(0, (+eatTime - Date.now()) / 3600000) } : null;
                    const holds = (h: number) => !timingIn || !!fridgeTimeTiming(h, timingIn);
                    const longest = timingIn ? longestFittingFridgeTime(timingIn) : null;
                    const choose = (h: number | undefined) => {
                      setFridgeTimeH(h);
                      if (h !== undefined && yeastPctOverride !== undefined) { setYeastPctOverride(undefined); setYeastEntryIssue(null); setFridgeTimeNote('yeastCleared'); }
                      else setFridgeTimeNote(null);
                      setPlanReplanPending(true);
                    };
                    const lineStyle = { margin: '6px 0 0', fontSize: 14, color: 'var(--smoke)', lineHeight: 1.45 } as const;
                    return <div data-fridge-time style={{ marginBottom: 18 }}>
                      <label data-finetune-row style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, fontSize: 16 }}><span data-finetune-label style={{ minWidth: 0 }}>{fr ? 'Temps au frigo' : 'Fridge time'}</span>
                        <select aria-label={fr ? 'Temps au frigo' : 'Fridge time'} value={fridgeTimeH === undefined || yeastPctOverride !== undefined ? 'auto' : String(fridgeTimeH)} onChange={e => choose(e.target.value === 'auto' ? undefined : Number(e.target.value))}
                          style={{ minHeight: 44, padding: '8px 10px', fontSize: 16, border: '1px solid var(--border)', borderRadius: 8, background: 'var(--paper, #fff)', color: 'var(--char)' }}>
                          <option value="auto">Auto</option>
                          {FRIDGE_TIME_CHOICES.map(h => <option key={h} value={h}>{`${h} h`}</option>)}
                        </select>
                      </label>
                      {fridgeTimeH !== undefined && yeastPctOverride === undefined && !holds(fridgeTimeH) && <p data-fridge-time-nofit style={lineStyle}>
                        {fr ? `${fridgeTimeH} h au frigo ne tiennent pas avant votre cuisson.` : `${fridgeTimeH} h in the fridge doesn’t fit before your bake.`}{' '}
                        {longest !== null ? <button type="button" data-fridge-time-longest onClick={() => choose(longest)} style={{ minHeight: 44, padding: '8px 0', border: 0, background: 'transparent', font: 'inherit', color: 'var(--terra)', textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer' }}>{fr ? `Prendre ${longest} h, le plus long qui tient` : `Use ${longest} h, the longest that fits`}</button>
                          : (fr ? 'Aucun ne tient : le planning reste en Auto.' : 'None fits: the plan stays on Auto.')}
                      </p>}
                      {fridgeTimeNote === 'yeastCleared' && <p data-fridge-time-note style={lineStyle}>{fr ? 'Votre quantité de levure est effacée : le temps au frigo la fixe.' : 'Your yeast amount is cleared: the fridge time sets it.'}</p>}
                      {fridgeTimeNote === 'fridgeCleared' && <p data-fridge-time-note style={lineStyle}>{fr ? 'Temps au frigo revenu à Auto : votre quantité de levure fixe les horaires.' : 'Fridge time is back to Auto: your yeast amount sets the timing.'}</p>}
                    </div>;
                  })()}
                  <details style={{margin:'12px 0'}}><summary className="bh-chevron" style={{minHeight:44,cursor:'pointer'}}>{fr?'Températures mesurées · facultatif':'Measured temperatures · optional'}</summary><p id="measured-temp-hint" style={{margin:'4px 0 0',fontSize:14,lineHeight:1.45,color:'var(--smoke)'}}>{fr?'Laissez vide pour une estimation automatique.':'Leave blank for an automatic estimate.'}</p>
                    {[{label:fr?'Farine':'Flour',value:measuredFlourTemp,set:setMeasuredFlourTemp},...((prefermentType!=='none'||yeastType==='sourdough')?[{label:yeastType==='sourdough'||prefermentType==='levain'?(fr?'Levain':'Starter'):prefermentType==='biga'?'Biga':'Poolish',value:measuredPrefermentTemp,set:setMeasuredPrefermentTemp}]:[])].map(field=><label key={field.label} data-finetune-row style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,fontSize:16,margin:'12px 0'}}><span data-finetune-label style={{minWidth:0}}>{field.label}</span><UnitInput decimal suffix={tempUnit(units)} label={fr?`${field.label}, température mesurée, ${tempUnit(units)}`:`${field.label}, measured temperature, ${tempUnit(units)}`} key={`${field.label}:${units}`} defaultValue={field.value===undefined?'':formatDecimal(units==='imperial'?cToDisplay(field.value,units):Math.round(field.value*10)/10,fr)} placeholder="Auto" aria-describedby="measured-temp-hint" onBlur={e=>{if(e.target.value.trim()===''){field.set(undefined);return;}const n=parseDecimal(e.target.value);if(!Number.isFinite(n))return;
                      // Round 27 (H5): shown and typed in the baker's unit, kept in °C (unrounded, so a typed °F reads back as typed).
                      // Round 28: a decimal box, « 21,5 » in French as every Fine-tune number.
                      field.set(units==='imperial'?(n-32)*5/9:n);}}/></label>)}
                  </details>
                  </>}
                  {showWater&&<>
                  <h3 data-finetune-group="kitchen" style={{margin:'8px 0 12px',fontSize:13,fontWeight:650,letterSpacing:'.06em',textTransform:'uppercase' as const,color:'var(--smoke)'}}>{fr?'Eau':'Water'}</h3>
                  <label style={{display:'block',fontSize:16,margin:'12px 0 6px'}}>{locale==='fr'?'Origine de l’eau':'Water source'}
                    <select value={waterSource==='tap'?'measured':waterSource} onChange={e=>{setWaterSource(e.target.value as 'room'|'fridge'|'measured');setMeasuredWaterTemp(undefined);}} style={{display:'block',width:'100%',fontSize:16,padding:12,minHeight:44,marginTop:6,border:'1px solid var(--border)',borderRadius:9,background:'white',color:'var(--char)'}}>
                      <option value="room">{locale==='fr'?'Eau à température ambiante':'Room-temperature water'}</option>
                      <option value="fridge">{locale==='fr'?'Eau du réfrigérateur':'Water from the fridge'}</option>
                      <option value="measured">{locale==='fr'?'Température mesurée':'Measured temperature'}</option>
                    </select>
                  </label>
                  {(waterSource==='measured'||waterSource==='tap')&&<label style={{display:'block',fontSize:16,margin:'12px 0'}}>{locale==='fr'?'Température de l’eau':'Water temperature'} ({tempUnit(units)})
                    <input type="number" min={cToDisplay(0,units)} max={cToDisplay(60,units)} step="0.1" value={measuredWaterTemp===undefined?'':cToDisplay(measuredWaterTemp,units)} onChange={e=>setMeasuredWaterTemp(e.target.value===''?undefined:inputTempToC(Number(e.target.value),units))} style={{display:'block',width:'100%',fontSize:16,minHeight:44,padding:12,border:'1px solid var(--border)',borderRadius:9,marginTop:6}} />
                  </label>}
                  {mixerType==='spiral' && <label style={{display:'block',fontSize:16,margin:'12px 0'}}>{locale==='fr'?'Si un refroidissement est nécessaire':'When cooling is needed'}
                    <select value={waterMethod} onChange={e=>{setWaterMethod(e.target.value as 'direct'|'premelt');setSpiralIceConfirmed(false);}} style={{display:'block',width:'100%',fontSize:16,padding:12,minHeight:44,marginTop:6,border:'1px solid var(--border)',borderRadius:9,background:'white',color:'var(--char)'}}>
                      <option value="direct">{locale==='fr'?'Glace pendant le pétrissage':'Ice during mixing'}</option>
                      <option value="premelt">{locale==='fr'?'Faire fondre la glace dans l’eau avant':'Melt ice in the water first'}</option>
                    </select>
                    <small style={{display:'block',fontSize:14,lineHeight:1.5,marginTop:8}}>{locale==='fr'?'Vérifiez que votre pétrin accepte la glace.':'Check that your mixer allows ice.'}</small>
                  </label>}
                  </>}
                  {/* Only a value that differs from its recommendation calls for a reset (a tap through a field changes nothing). */}
                  {(fields.some(field=>Math.abs(field.value-field.rec)>1e-6)||yeastPctOverride!=null||prefYeastOverride!=null||starterPctOverride!=null)&&<button type="button" data-reset-finetune style={{minHeight:44,padding:'10px 12px',border:'1px solid var(--border)',borderRadius:9}} onClick={()=>{setManualHydration(undefined);if(yeastPctOverride!==undefined){setYeastPctOverride(undefined);setPlanReplanPending(true);}if(prefYeastOverride!==undefined){setPrefYeastOverride(undefined);setPrefYeastIssue(null);setPlanReplanPending(true);}if(starterPctOverride!==undefined){setStarterPctOverride(undefined);setPlanReplanPending(true);}setManualSalt(undefined);setManualOil(undefined);setManualSugar(undefined);setTargetDoughTemp(undefined);setWastePct(undefined);}}>{fr?'Rétablir les valeurs conseillées':'Reset recommended values'}</button>}
                </>;
              })()}
            </StepPage>

            {/* Precision section removed — merged into the dough step below */}

            {/* Generate now lives in the last page's nav bar (StepPage). */}
            </div>{/* end swipe container */}

            </div>{/* end setup tab */}

            {/* ── Bake plan tab content ── */}
            <div style={{ display: activeTab === 'plan' ? 'block' : 'none' }}>

              {/* Empty state */}
              {!recipeGenerated && (
                <div style={{ textAlign: 'center', padding: '48px 24px' }}>
                  <div style={{ fontSize: '32px', color: '#8A7F78' }}>◆</div>
                  <div style={{ fontSize: '14px', color: '#8A7F78', textAlign: 'center', marginTop: '12px' }}>
                    {t('generate.emptyBakePlan')}
                  </div>
                  <button type="button" style={{...NEXT_CTA,marginTop:16}} onClick={()=>openDestination('organisation')}>{fr?'Terminer mes choix':'Finish my choices'}</button>
                </div>
              )}

              {/* Recipe + Timeline */}
              {recipeGenerated && (
                <div style={{ marginTop: '16px' }}>
                  {(
                    <>
                      {!advancedRecipe ? (
                        <div style={{ background: 'var(--warm)', border: '1.5px solid var(--gold)', borderRadius: '16px', padding: '20px', textAlign: 'center', color: 'var(--terra)', fontSize: '14px' }}>
                          {t('results.computeError')}
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
                          <RecipeOutput
                            coolNote={coolNote} overnightNote={overnightNote}
                            mixerConfirmed={confirmed('mixer',mixerType)}
                            starterEvents={guideStarterEvents} sharedStarterFeed={sharedFeedNote} jarClash={jarClashLine} jarSteps={jarStepsNote} feedGrams={feedGrams} mixingTime={startTime}
                            
                            styleKey={styleKey ?? undefined}
                            waterSource={waterSource} onWaterSourceChange={value=>{setWaterSource(value);setMeasuredWaterTemp(undefined);}} measuredWaterTemp={measuredWaterTemp} onMeasuredWaterTempChange={setMeasuredWaterTemp} waterMethod={waterMethod} onWaterMethodChange={setWaterMethod} spiralIceConfirmed={spiralIceConfirmed} onSpiralIceConfirmedChange={setSpiralIceConfirmed} mixerCapacityG={customMixerCapacityG} mixingBatches={mixingBatches} onMixingBatchesChange={setMixingBatches}
                            ovenType={ovenType}
                            onEditSetup={openSetupReview}
                            bigaFlourNote={prefermentType==='biga'?bigaFlourLine:null} onSeePoolish={openPrefermentEdit} entryNote={entryVerdictNote} onGramsChange={setGramsAndPersist}
                            
                            onShare={shareCurrentSession}
                            result={advancedDisplayRecipe ?? advancedRecipe}
                            numItems={numItems}
                            itemWeight={itemWeight}
                            styleName={styleDisplayName(styleKey)}
                            mixerType={mixerType!}
                            kitchenTemp={kitchenTemp}
                            fridgeTemp={fridgeTemp}
                            fermEquivHours={schedule ? schedule.totalRTHours + schedule.totalColdHours * 0.18 : 0}
                            totalColdHours={schedule ? schedule.totalColdHours : 0}
                            mode={tab}
                            view={recipeView} onViewChange={setRecipeViewAndPersist}
                            bakeType={bakeType ?? 'pizza'}
                            prefermentType={prefermentType}
                            explicitFlour={flourChosen}
                            priorityOverride={priorityOverride}
                            onPriorityOverride={v => setPriorityOverride(v)}
                            flourBlend={flourBlend}
                            units={units}
                            wastePct={totalFlourTarget===undefined?wasteAllowance:0}
                            feedTime={feedTime}
                            feed2Time={feed2Time}
                            fridgeOutTime={fridgeOutTime}
                            starterPeakTime={starterPeakTime}
                            planningMode={planningMode}
                            usingPeak2={usingPeak2}
                            feedRatio={nextFeedRatio}
                            starterLocation={starterLocation}
                            starterTimesOnPlan={!!(eatTime && schedule && !isUnleavened)}
                          />
                          {whyRecipe()}
                          {executionClash && planClashText && <p data-plan-clash role="status" style={{margin:'0 0 8px',fontSize:15,color:'var(--char)'}}>{planClashText}</p>}
                          {entryNightView('recipe')}
                          {sameDayLine && <p data-same-day style={{margin:'0 0 8px',fontSize:15,color:'var(--char)'}}>{sameDayLine}</p>}
                                                    {eatTime && (schedule || planEdit) && !isUnleavened && <RecipePlanCard fr={fr} locale={locale} startAt={firstRecipeAction} startLabel={firstRecipeActionLabel} bakeAt={eatTime} bakeEnd={recipeBakeEnd} steps={recipePlanSteps} startKey={recipeStartKey} startBusy={recipeStartBusy} editable={planEditable} editing={preheatEdit?'preheat':planEdit==='pref'?'preferment':planEdit} onEditTime={key=>{if(key==='preheat'){setPlanEdit(null);setPreheatEdit(v=>!v);return;}setPreheatEdit(false);setPlanEdit(current=>{const next=key==='preferment'?'pref':'mix';return current===next?null:next;});}} editor={preheatEdit?preheatEditor:planEditor} notice={planNote?{key:planNote.key,node:planInlineNote}:null} notes={planRowNotes} readyAt={breadReadyAt} readyKind={breadServing?.kind} eatAt={pizzaEatAt} lastAt={pizzaLastAt??breadLastReadyAt} starterReady={starterReadyLine} takeOutWarm={takeOutWarm} busyLabelOf={planRowBusyLabel} foldTimes={recipeFoldTimes} foldBatches={schedule?.mixingBatches??1} moreLabel={planMoreLabel} onMore={()=>editRecipeTiming()} cue={planCueView} errands={recipeErrands} eatPlural={numItems>1}/>}{!(eatTime && (schedule || planEdit) && !isUnleavened)&&recipeErrands}{weekdaySheetHost}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {recipeFoot()}
              {/* How did it go? card */}
              {eatTime && new Date() > eatTime && (
                <div style={{ border: '1.5px solid var(--border)', borderRadius: '16px', background: 'var(--warm)', padding: '16px 16px', marginTop: '16px', marginBottom: '4px' }}>
                  <p style={{ margin: '0 0 10px', fontSize: '13px', fontWeight: 600, color: 'var(--char)' }}>{locale === 'fr' ? 'Comment s’est passée la fournée ?' : 'How did it go?'}</p>
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    <label htmlFor="bake-photo-input" style={{ width: '56px', height: '56px', borderRadius: '16px', border: '1.5px dashed var(--border)', background: bakePhotoUrl ? 'none' : 'var(--cream)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', overflow: 'hidden', flexShrink: 0 }}>
                      {bakePhotoUrl
                        ? <img src={bakePhotoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        : <span style={{ fontSize: '20px' }}></span>}
                      <input id="bake-photo-input" type="file" accept="image/*" capture="environment" style={{ display: 'none' }}
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const { compressImage, uploadPhoto } = await import('../lib/photoUpload');
                          const blob = await compressImage(file);
                          setBakePhotoUrl(URL.createObjectURL(blob));
                          if (user) {
                            let evId = bakeEventId;
                            if (!evId) {
                              const { upsertBakeEvent } = await import('../lib/supabase/saveBakeEvent');
                              const payload = buildSessionPayload();
                              evId = await upsertBakeEvent({ session: payload as SessionData });
                              if (evId) setBakeEventId(evId);
                            }
                            if (evId) await uploadPhoto(file, user.id, evId, 0);
                          }
                        }}
                      />
                    </label>
                    {!bakedDone ? (
                      <button
                        onClick={async () => {
                          setBakedDone(true);
                          if (user && bakeEventId) {
                            const { markBaked } = await import('../lib/supabase/saveBakeEvent');
                            await markBaked(bakeEventId);
                          }
                        }}
                        style={{ flex: 1, background: 'var(--sage)', border: 'none', color: '#fff', borderRadius: '12px', padding: '12px 0', fontSize: '13px', fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font-ui)' }}
                      >
                        {locale === 'fr' ? 'Marquer comme cuite' : 'Mark as baked'}
                      </button>
                    ) : (
                      <p style={{ flex: 1, fontSize: '13px', color: 'var(--sage)', fontWeight: 600, margin: 0 }}>{locale === 'fr' ? 'Cuisson terminée !' : 'Baked!'}</p>
                    )}
                  </div>
                </div>
              )}

              {!bakeTimeIsPast && (
                <div style={{ marginTop: '12px' }}>

                  {activeTab==='plan'&&recipeFooter}
                </div>
              )}

            </div>{/* end plan tab */}

            {/* ── Bake guide tab content ── */}
            <div style={{ display: (destination==='protocol'&&protocolView==='dough'||destination==='service'&&serviceView==='dough') ? 'block' : 'none' }}>
              {!recipeGenerated ? null : schedule && advancedRecipe && mixerType && (<>
                {/* Round 78: the summary sits at the top of "All steps"; a clash stays on the page above the step too. */}
                {destination==='protocol'&&eatTime&&prepOverview&&(executionClash&&!!planClashText||preparationBusy)&&<PreparationTimingSummary calendarOutdated={calendarOutdated} clash={executionClash&&!!planClashText||preparationBusy} clashText={planClashText??undefined} nightLine={entryNightView('preparation')} fr={fr} locale={locale} startAt={firstRecipeAction} startLabel={firstRecipeActionLabel} bakeAt={eatTime} helperAt={coveredFridgeRemovalAt} onAdjustTiming={()=>editRecipeTiming()} onAddToCalendar={addPlanToCalendar} afterMix={recordedMixAt!==undefined?{mixAt:recordedMixAt,onApply:moveBakeAfterMix,describe:describeBakeMove}:undefined}/>}
                <BakeGuide sectionLink={destination==='service'&&hasFillings&&bakeType==='pizza'&&!pizzaCardsView?<button type="button" className="bh-section-back" style={{margin:0}} onClick={prepareFillingsFromService}>{prepareFillingsLabel}</button>:undefined} ballsGoBack={!!ballsBackNote} backNote={ballsBackNote} ballsUsedH={ballsUsedH} strip={stepStrip} bakeName={bakeName||bakeAutoName} otherBakeDue={otherBakeDue} headNote={destination==='protocol'||destination==='service'?<>{planMovedNote}{ballsBackNote}{rescueCard}</>:null} toppingsRow={hasFillings?{title:fr?'Préparer les garnitures':bakeType==='pizza'?'Prepare the toppings':'Prepare the fillings',line:fr?`À tout moment ${toppingsBy}`:`Any time ${toppingsBy}`,done:toppingsDone,onPick:openToppingsPrep}:undefined}
                  bakeCount={pizzasBaked} pizzaDiameterCm={bakeType==='pizza'?ballDiameter:undefined} trayCm={trayGiven} onStarterCheck={fedAgain} takeOutNote={shortOutLine??undefined} measure={measure}
                  onStarterFed={event=>tickStarterFeed(event,true)} onStarterFedAt={(event,at)=>updateStarterAfterMissedFeed(at,event)} onStartNow={startNow} onMixDoneAt={at=>recordMixAt(at)} onNotYet={notYetFromPreparation} arrival={guideArrival} onArrived={arrived} onStepCount={setPrepStepCount} maestroFacts={maestroFactsLine} onStarterUnfed={event=>tickStarterFeed(event,false)} starterFedTimes={starterFedTimes} starterFeedRecords={shownFeedRecords}
                  preparationMade={!!execution&&!prefStarted} prefStarted={prefStarted} mixingMade={(!!mixExecution||execution?.method==='none')&&!mixStarted} mixStarted={mixStarted} mixAnswered={!!(mixExecution?.answer??(execution?.method==='none'&&execution.answer))} prefAnswered={!!(execution&&execution.method!=='none'&&execution.answer)} lateAnswering={!!rescue} onMixComplete={!isUnleavened?recordGuideMix:undefined} onMixStarted={at=>{if(at===undefined)recordGuideMix(true,true);else recordMixAt(at,true);}} onPreparationComplete={!isUnleavened&&yeastType!=='sourdough'&&prefermentType!=='none'?done=>{if(done&&execution?.started&&execution.method!=='none'){const next={...execution,started:undefined,stated:false};setExecution(next);saveSession(buildSessionPayload({execution:next}));}else if(done)markPreparationMade(plannedPreparationAt,true);else if(!mixExecution&&!undoStartNow('preferment'))undoRecord('pref');}:undefined}
                  onBackToRecipe={()=>openDestination('recipe')}
                  backSection={destination==='service'?{label:fr?'Retour à la préparation':'Back to Preparation',onClick:()=>{setProtocolView('dough');openDestination('protocol');}}:prepFromRecipe?{label:fr?'Retour à la recette':'Back to Recipe',onClick:()=>{pageScrollRestore.current=recipeScrollRef.current;openDestination('recipe');}}:{label:fr?'Retour aux courses':'Back to Shopping list',onClick:()=>openDestination('shopping')}}
                  onOverviewChange={setPrepOverview}
                  sheetSummary={eatTime?<PreparationTimingSummary calendarOutdated={calendarOutdated} clash={executionClash&&!!planClashText||preparationBusy} clashText={planClashText??undefined} nightLine={entryNightView('preparation')} fr={fr} locale={locale} startAt={firstRecipeAction} startLabel={firstRecipeActionLabel} bakeAt={eatTime} helperAt={coveredFridgeRemovalAt} onAdjustTiming={()=>editRecipeTiming()} onAddToCalendar={addPlanToCalendar} afterMix={recordedMixAt!==undefined?{mixAt:recordedMixAt,onApply:moveBakeAfterMix,describe:describeBakeMove}:undefined}/>:null} prepRangeText={eatTime?prepRange(roundToQuarter(firstRecipeAction),eatTime,locale):undefined}
                  onRepeat={repeatCurrentRecipe} resultNotes={resultNotes} onResultNotesChange={pageNotesChange} onSave={saveCurrentSession} onShare={shareCurrentSession} sessionSaved={sessionSaved && !!user} onBakedChange={setBakedDone} completionEnabled={!hasFillings} sharedOven={sharedOven}
                  progressScope={journalId} planUnaccepted={planUnaccepted} mixDoneAt={mixStarted?null:mixExecution?.actualAt??(execution?.method==='none'?execution.actualAt:null)} prefDoneAt={execution&&execution.method!=='none'&&!prefStarted?execution.actualAt:null} mixDoneStated={!!(mixExecution?.stated??(execution?.method==='none'&&execution.stated))} prefDoneStated={!!(execution&&execution.method!=='none'&&execution.stated)} bakeEnd={recipeBakeEnd}
                  onMixTimeChange={at=>{if(mixExecution||execution?.method!=='none')markMixMade(at);else markPreparationMade(at);}} onPrefTimeChange={markPreparationMade} previousNote={previousNote}
                  progressTarget={(destination==='protocol'&&protocolView==='dough'||destination==='service'&&serviceView==='dough')?guideProgressTarget:null} onClockStep={setGuideClock} shapingNote={shapingNote?{text:shapingNoteLine(shapingNote,bakeType!=='pizza',locale==='fr'),planned:shapingNote.planned}:null} starterReady={starterReadyLine} leftOut={(spell,now)=>schedule?leftOutShare(schedule,spell,now,doughHeq):NaN} lineBlocks={blocks} linePreferment={planLine.preferment}
                  phase={destination==='service'?'cooking':'preparation'} onRate={()=>setJournalRequest(v=>v+1)} ovenHeatMin={eatTime?preheatMinFor(eatTime,0):undefined} mixNowClash={yeastType==='sourdough'&&!mixExecution?mixNowClash:undefined} onOtherBake={requestSourdoughMixReplan} canMoveBake={moveMixAt!==undefined?bake=>!!bakeMoveFor(bake)?.move.ok:undefined} onMoveBake={moveMixAt!==undefined?moveBakeAfterMix:undefined}
                  active={destination==='protocol'&&protocolView==='dough'||destination==='service'&&serviceView==='dough'}
                  onNavigateToCooking={step=>{setServiceView('dough');openDestination('service',step?{step}:{});}}
                  onPrepareFillings={hasFillings?()=>{setProtocolView('fillings');openDestination('protocol');}:undefined}
                  onNavigateToPreparation={step=>{setProtocolView('dough');openDestination('protocol',step?{step}:{});}}
                  starterEvents={guideStarterEvents} sharedStarterFeed={sharedFeedNote} jarSteps={jarStepsNote} feedGrams={feedGrams} jarOut={jarOut}
                  ovenConstruction={ovenConstruction}
                  waterSource={waterSource} onWaterSourceChange={value=>{setWaterSource(value);setMeasuredWaterTemp(undefined);}} measuredWaterTemp={measuredWaterTemp} onMeasuredWaterTempChange={setMeasuredWaterTemp} waterMethod={waterMethod} onWaterMethodChange={setWaterMethod} spiralIceConfirmed={spiralIceConfirmed} onSpiralIceConfirmedChange={setSpiralIceConfirmed} mixerCapacityG={customMixerCapacityG} mixingBatches={mixingBatches} onMixingBatchesChange={setMixingBatches} fridgeTemp={fridgeTemp}
                  schedule={schedule}
                  mixerType={mixerType}
                  styleKey={styleKey ?? 'neapolitan'}
                  kitchenTemp={kitchenTemp}
                  numItems={numItems}
                  prefermentType={prefermentType}
                  oil={advancedRecipe.oil}
                  hydration={advancedRecipe.hydration}
                  ovenType={ovenType ?? undefined}
                  prefStartTime={prefStartTime}
                  feedTime={planningMode === 'last_fed' ? lastFedTime : null}
                  feed2Time={feed2Time}
                  fridgeOutTime={fridgeOutTime}
                  starterState={starterState}
                  starterMature={starterMature}
                  starterHasRye={starterHasRye}
                  usingPeak2={usingPeak2}
                  planningMode={planningMode}
                  feedRatio={nextFeedRatio}
                  starterLocation={starterLocation} levainBulkFactor={levainBulkFactor}
                  units={units}
                  locale={locale}
                  onNavigateToFillings={hasBreadFillings?()=>{setServiceView('fillings');openDestination('service');}:undefined}
                  fillingsActionLabel={bakeSandwichFamily(styleKey??'')==='tartine'?(fr?'Assembler mes tartines':'Assemble my toasts'):(fr?'Assembler mes sandwichs':'Assemble my sandwiches')}
                  pizzaActionLabel={hasFillings?(fr?'Commencer la cuisson des pizzas':'Start cooking the pizzas'):(fr?'Choisir mes pizzas':'Choose my pizzas')}
                  pizzasChosen={hasFillings}
                  onNavigateToPizzaParty={pizzaPartyEnabled ? ()=>{if(hasFillings){setServiceView('fillings');openDestination('service');}else openLateFillings();} : undefined}
                  recipe={advancedRecipe ?? null}
                  simpleMode={false}
                  addSeeds={addSeeds && styleKey === 'pain_levain'}
                />
                </>

              )}
            </div>{/* end guide tab */}

            {/* ── Pizza Party tab content ── */}
            {pizzaPartyEnabled && (
              <div style={{ display: companionVisible ? 'block' : 'none' }}>
                <PizzaParty
                  pizzaCm={bakeType==='pizza'&&styleKey&&!isPanPizzaStyle(styleKey)?ballDiameter:undefined} trayCm={trayGiven}
                  onAddBalls={ballsShaped&&!canReshape?undefined:count=>{if(doughIsMixed&&ballsShaped)openQuantityEdit();else chooseNumItems(count);}}
                  locale={locale}
                  maestroContext={buildMaestroContext({recipe, schedule, styleKey, numItems, hydration: recipe?.hydration ?? 0, kitchenTemp, prefermentType, ovenType, locale, units, measure})}
                  kitchenTemp={kitchenTemp} prefermentType={prefermentType}
                  countKnown={qtyChosen||!!recipeGenerated} tallyInBar
                  bakeTime={eatTime ?? new Date()} preheatLeadMin={pizzaPreheatLeadMin}
                  numItems={numItems}
                  styleKey={styleKey ?? undefined}
                  t={t}
                  activeTab={companionPhase}
                  onTabChange={openCompanionPhase}
                  onBackToRecipe={fillingsStep&&hasFillings?openToppingsStep:()=>openDestination('recipe')}
                  shoppingBackLabel={fillingsStep&&hasFillings?(bakeType==='pizza'?(numItems>1?(fr?'Retour à la carte des pizzas':'Back to Pizza menu'):(fr?'Retour aux pizzas':'Back to Pizzas')):(fr?'Retour aux garnitures':'Back to Fillings')):undefined}
                  onSelectionBack={backFromFillings} onSelectionDone={finishFillings}
                  selectionDoneLabel={fillingsDoneLabel} skipLabel={fillingsSkipLabel} selectionForward={fillingsForward} selectionBackLabel={fillingsReturn?.forward?(fr?'Retour à la recette':'Back to Recipe'):undefined}
                  directSelectionReturn={!!fillingsReturn}
                  onPrepProgress={setFillingsProgress} prepContinueLabel={prepContinueLabel} forward={sectionForward} prepBar={toppingsBar}
                  calmForward={calmForward} bakeLine={shopBakeLine} doughMixed={doughIsMixed} onCookBack={()=>openDestination('protocol')} cookBackLabel={fr?'Retour à la préparation':'Back to Preparation'} cookCards={cookCards}
                  active={companionVisible}
                  doughConfigured={recipeGenerated}
                  onHasSelection={setPizzasConfirmed}
                  bakeEventId={bakeEventId}
                  initialQtys={pizzaPartyQtys}
                  onQtysSnapshot={setPizzaPartyQtys}
                  getQtysRef={pizzaPartyGetQtysRef}
                  onGoToMyDough={openQuantityEdit}
                  ovenType={ovenType ?? undefined}
                  recipeIngredients={doughShoppingItems}
                  onRepeat={repeatCurrentRecipe} resultNotes={resultNotes} onResultNotesChange={pageNotesChange} onSave={saveCurrentSession}
                  onEnsureBakeEvent={async () => {
                    if (bakeEventId) return bakeEventId;
                    if (!user) return null;
                    const { upsertBakeEvent } = await import('../lib/supabase/saveBakeEvent');
                    const payload = buildSessionPayload();
                    const id = await upsertBakeEvent({ session: payload as SessionData });
                    if (id) setBakeEventId(id);
                    return id;
                  }}
                  sessionSaved={sessionSaved && !!user}
                  onBakedQtysChange={setBakedPartyQtys} onFinishBake={()=>setBakedDone(true)}
                  bakedQtys={bakedPartyQtys}
                  restoreToken={partyRestoreToken}
                  onShare={shareCurrentSession}
                />
              </div>
            )}

          </div>
        )}

      {bakeType==='bread' && (sandwichEnabled||destination==='shopping') && <div style={{display:companionVisible?'block':'none',paddingBottom:24}}>
        <SandwichParty bakeFillingsOnly onRepeat={repeatCurrentRecipe} resultNotes={resultNotes} onResultNotesChange={pageNotesChange} onSave={saveCurrentSession} onShare={shareCurrentSession} sessionSaved={sessionSaved && !!user} isFr={locale === 'fr'} styleKey={styleKey} snapshot={sandwichParty}
          calmForward={calmForward} bakeLine={shopBakeLine} onBackToRecipe={fillingsStep&&sandwichEnabled&&hasFillings?openToppingsStep:()=>openDestination('recipe')}
          backLabel={fillingsStep&&sandwichEnabled&&hasFillings?(fr?'Retour aux garnitures':'Back to Fillings'):undefined}
          onChange={setSandwichParty} phase={companionPhase==='bake'?'serve':companionPhase} onPhaseChange={openCompanionPhase} onSelectionBack={backFromFillings} onSelectionDone={finishFillings} selectionDoneLabel={fillingsDoneLabel} skipLabel={fillingsSkipLabel} selectionForward={fillingsForward} selectionBackLabel={fillingsReturn?.forward?(fr?'Retour à la recette':'Back to Recipe'):undefined} directSelectionReturn={!!fillingsReturn} onPrepProgress={setFillingsProgress} prepContinueLabel={prepContinueLabel} forward={sectionForward} prepBar={toppingsBar} active={companionVisible} hideNavigation doughConfigured={recipeGenerated} breadIngredients={recipeGenerated ? sandwichDoughIngredients : []} units={units} doughHelp={breadDoughHelp}
          onAdjustBread={openQuantityEdit} onMatchBreadCount={count=>{setNumItems(count);setQtyChosen(true);if(recipeGenerated)openQuantityEdit();}}
          availableDoughWeight={recipeGenerated ? ((tab === 'custom' ? advancedRecipe : recipe)?.totalDough ?? numItems * itemWeight) : undefined}
          numItems={numItems} />
      </div>}
      </div>{/* end validated task content */}
      </div>



      {/* ── Sign-in nudge toast ── */}
      {/* Confirmation qui nomme la fournée. Le doute venait d'un message qui
          ne disait pas de quoi il parlait. */}
      {/* Le rejeu est visible pendant qu'il se produit, et son échec est dit.
          Sinon le baker revient connecté, ne voit rien, et réappuie. */}
      {cloudSaveState !== 'idle' && (
        <div style={{
          position: 'fixed', bottom: `${bottomNavH + 12}px`, right: '16px',
          zIndex: 999, background: '#2B2420', color: 'var(--cream)',
          fontFamily: 'var(--font-ui)', fontSize: '14px',
          borderRadius: '16px', padding: '12px 16px', maxWidth: '280px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.3)', lineHeight: 1.4,
        }}>
          {cloudSaveState === 'saving'
            ? (locale === 'fr' ? 'Enregistrement de votre fournée…' : 'Saving your bake…')
            : (locale === 'fr'
                ? 'L’enregistrement n’est pas passé. Votre fournée est sur cet appareil — réessayez avec Enregistrer.'
                : 'That didn’t save. Your bake is on this device — try Save again.')}
        </div>
      )}

      {savedToCloudName && (
        <div
          onClick={() => setSavedToCloudName(null)}
          style={{
            position: 'fixed', bottom: `${bottomNavH + 12}px`, right: '16px',
            zIndex: 999, background: '#2B2420', color: 'var(--cream)',
            fontFamily: 'var(--font-ui)', fontSize: '14px',
            borderRadius: '16px', padding: '12px 16px', maxWidth: '280px',
            boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
            display: 'flex', alignItems: 'flex-start', gap: '12px',
            cursor: 'pointer', animation: 'fadeInUp 0.3s ease',
          }}
        >
          <span style={{ flex: 1, lineHeight: 1.4 }}>
            <b style={{ fontWeight: 600 }}>{savedToCloudName}</b>
            {locale === 'fr' ? ' enregistrée sur votre compte' : ' saved to your account'}
          </span>
          <span style={{ color: 'var(--smoke)', fontSize: '15px', lineHeight: 1, flexShrink: 0 }}>×</span>
        </div>
      )}

      {showSignInForSave && (
        <div
          onClick={() => setShowSignInForSave(false)}
          style={{
            position: 'fixed', bottom: `${bottomNavH + 12}px`, right: '16px',
            zIndex: 999, background: '#2B2420', color: 'var(--cream)',
            fontFamily: 'var(--font-ui)', fontSize: '14px',
            borderRadius: '16px', padding: '12px 16px', maxWidth: '280px',
            boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
            display: 'flex', alignItems: 'flex-start', gap: '12px',
            cursor: 'pointer', animation: 'fadeInUp 0.3s ease',
          }}
        >
          <span style={{ flex: 1, lineHeight: 1.4 }}>
            {locale === 'fr'
              ? 'Connectez-vous pour sauvegarder vos sessions'
              : 'Sign in to save your sessions'}
          </span>
          <span style={{ color: 'var(--smoke)', fontSize: '15px',
            lineHeight: 1, flexShrink: 0 }}>×</span>
        </div>
      )}



    </div>
    </YeastChoiceCtx.Provider>
  );
}

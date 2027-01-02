import { formatClock, usReader } from './utils/units';
import { formatDuration } from './utils/duration';
import { comparableW } from './utils/flourStrength';
import { starterBuild } from './utils/starterBuild';
import { BREAD_FERMENTATION_DEFAULTS, ROLL_LATE_BREADS, getBreadProtocol, breadActiveCookMinutes, breadPoachMinutes } from './utils/breadProfiles';
import { scheduledFoldMinutes } from './utils/scheduleFolds';
import { actionConflicts, busyHit, isDeepNight, findAvailabilityConflicts, isTimeBlocked, mainEdgesActive, isFridgeRemovalCovered, newNightHandsOn, nightHandsOn, nightScore, type AvailabilityAction, type AvailabilityConflict } from './utils/scheduleAvailability';
import { ENRICHED_FORMULAS, ENRICHMENT_WATER_FRACTIONS, type RecipeEnrichment } from './utils/enrichedFormulas';
import { yeastActivity, pathHeq, hoursToHeq, riseTarget, doseForHeq, yeastBudget, thermalTauH, type PathResult, type ThermalPhase } from './utils/yeastModel';
import { BLOCKER_SHAPED, selectBlockerShape, bedtimeBlock, bulkRetardMinShare, BULK_RETARD_MIN_SHARE, HOT_ROOM_MIN_IDY_PCT, SAME_DAY_LEVAIN_MIN_C, SHAPE_TRAITS, TRAY_PROOF_AFTER_COLD_H, optionalColdHours, selectPlanShape, shapeAllowed, trayProofAfterColdMs,
  type DoughShape, type FinalProofMode, type PlanLadder, type ShapeJudge } from './utils/planShapes';
export { bulkRetardMinShare, BULK_RETARD_MIN_SHARE, HOT_ROOM_MIN_IDY_PCT, SAME_DAY_LEVAIN_MIN_C, TRAY_PROOF_AFTER_COLD_H, type PlanLadder };
// ══════════════════════════════════════════
// BAKER HUB — Utils & Engine
// ══════════════════════════════════════════
// Contains:
//   1. Yeast Engine (Craig's formula)
//   2. Schedule Engine
//   3. Recipe Calculator
//   4. DDT Calculator
//   5. Oven/Mixer warnings
//   6. Time utilities
// ══════════════════════════════════════════

import {
  ALL_STYLES,
  BREAD_STYLES,
  PIZZA_STYLES,
  FLOUR_DATA,
  OVEN_TYPES,
  BREAD_OVEN_TYPES,
  MIXER_TYPES,
  kneadMinFor,
  autolyseMinFor,
  batchSlotMin,
  mixWindowMinFor,
  preMixAutolyseMinFor,
  YEAST_TYPES,
  computeBlendProfile,
  recipeFlourBlend,
  isLevainStyle,
  computePrefermentRecipe,
  PREFERMENT_TYPES,
  bigaCoolTempC,
  type OvenType,
  type BreadOvenType,
  type AnyOvenType,
  type MixerType,
  type YeastType,
  type StyleKey,
  type FlourBlend,
  type BlendProfile,
  type PrefermentType,
} from './data';

// ══════════════════════════════════════════
// 1. YEAST ENGINE
// ══════════════════════════════════════════
// One model (app/utils/yeastModel.ts, docs/YEAST-MODEL.md), all values
// instant dry yeast (IDY) % of flour:
//   dose = A · R · Heq^(−b),  Heq = ∫ r(T(t)) dt over the dough's temperature
//   path (mix at the target dough temperature, kitchen, cooling into the
//   fridge, warming out), r = cardinal-temperature activity relative to 25 °C,
//   R = rise target (doubled; smaller when the dough ends above 25–28 °C).
// It replaced the Craig-style room-temperature law, the separate cold law,
// the fridge Q10 and the tropical divisors (19 Nov 2026).
// ══════════════════════════════════════════

// Practical dose bounds. Modernist Pizza, Kitchen Manual pp.38 and 44,
// illustrates the range with distinct Neapolitan formulas: 0.04% instant
// yeast for the long room-temperature formula and 1% for the emergency
// formula. These are recipe cross-checks, not validation of every mixed
// temperature trajectory. The retained 0.05% floor is a product limit.
const YEAST_MIN_PCT   = 0.05;   // automatic estimate before an explicit override
const YEAST_MIN_GRAMS = 0.1;
/** Sugar (% of flour) from which a dough takes the fixed enriched yeast dose. */
export const ENRICHED_FIXED_SUGAR_PCT = 10;
/** Round 125 (Élise, Montréal: 0.8 g for a pain de mie shaped cold in the morning): the soft doughs that need the fridge take
 *  the fixed dose too, whatever their sugar. The model gave 0.24 %; overnight sandwich loaves use about 1.1 % (Seasons and
 *  Suppers: 9 g instant for 794 g flour, refrigerated), and 0.4 % only for a whole night at room temperature (Alexandra's
 *  Kitchen: 2 g for 500 g, 8–10 h then 2–3 h): milk, butter and sugar slow the yeast about threefold. */
const ENRICHED_FIXED_STYLES: ReadonlySet<string> = new Set(['pain_mie', 'pain_viennois']);
/** A rich dough whose commercial yeast is the fixed classic dose, whatever the kitchen (round 129: named once). */
export const fixedYeastDough = (styleKey: string, sugarPct: number): boolean => sugarPct >= ENRICHED_FIXED_SUGAR_PCT || ENRICHED_FIXED_STYLES.has(styleKey);
/** Fixed enriched dose, instant yeast % of flour (3 % fresh, 1.33 % active dry). */
export const ENRICHED_FIXED_IDY_PCT = 1;    // minimum weighable on 0.1g scale
const YEAST_RT_MAX_H  = 8;      // max RT hours before poolish recommended

/** Room-temperature windows the engine does not dose (the dough would not hold): a product rule, not kinetics. */
function overFermentsAtRoomTemp(hours: number, temp: number): boolean {
  return (hours >= 30 && temp >= 28) || (hours >= 36 && temp >= 25);
}

/** A temperature path without thermal lag: warm hours at the kitchen, cold hours at the fridge.
 * Used when no schedule is at hand (coarse checks, direct calls); recipes use doughThermalPath. */
export function simpleYeastPath(warmHours: number, kitchenTemp: number, coldHours: number, fridgeTemp: number): PathResult {
  const warm = Math.max(0, warmHours), cold = Math.max(0, coldHours);
  return { heq: warm * yeastActivity(kitchenTemp) + cold * yeastActivity(fridgeTemp), endC: warm > 0 || !(cold > 0) ? kitchenTemp : fridgeTemp };
}

/** Fraction of the fermentation target reached at the supplied dose (1 on
 * target). With a `path` (doughThermalPath) the hours and temperatures are
 * read from it; otherwise warm hours sit at the kitchen and cold hours at the fridge. */
export function fermentationBudget(dosePct: number, warmHours: number, kitchenTemp: number, coldHours: number, fridgeTemp: number, path?: PathResult): number {
  const p = path ?? simpleYeastPath(warmHours, kitchenTemp, coldHours, fridgeTemp);
  return yeastBudget(dosePct, p.heq, 'dough', riseTarget(p.endC));
}

// Warnings travel as keys, not sentences. They used to be English literals
// built in this file, which meant a French baker read them in English — and
// the parity check on fr.json could not catch it, because the strings never
// went through next-intl. The renderer also had to decide WHICH warnings to
// show by substring-matching that English ("poolish", "not recommended"), so
// rewording a warning silently changed whether it appeared at all.
export type YeastWarningKey =
  | 'poolishSuggestion'   // long RT window — a preferment would give more control
  | 'overFermentRT'       // RT window longer than the dough will hold
  | 'hotClimateRT'        // >4h at room temperature in a hot kitchen
  | 'fridgeWarm'          // fridge warmer than the 4C reference
  | 'osmoticStress'       // sweet dough — check yeast suitability
  | 'fermentationBudget' // dose limits leave the predicted fermentation outside its target
  | 'doseFloorRT';        // RT window longer than the dose can control at this batch size

export interface YeastWarning {
  key: YeastWarningKey;
  params?: Record<string, string | number>;
}

export interface YeastResult {
  pct: number;           // IDY % of flour
  grams: number;         // absolute grams for recipe flour weight
  convertedPct: number;  // % for selected yeast type
  convertedGrams: number;// grams for selected yeast type
  yeastType: YeastType;
  scaleNeeded: string;
  dilutionTip: { solutionG: number; waterG: number; waterInSolutionGrams?: number; remainingWaterGrams?: number } | null;
  hitMinFloor: boolean;  // dose under 0.5 g — needs a 0.1 g precision scale
  // Longest room-temperature window this batch can still be DOSED for, i.e.
  // where the required IDY stays above what a 0.1 g scale can weigh. Null when
  // the schedule has a cold phase (dose is set by the cold leg) or when the
  // window is already inside it. Below this, the floor clamps the dose upward
  // and the dough over-ferments no matter what the timings say — the one case
  // where climate has to adjust TIMING and not just yeast.
  maxDosableRTH: number | null;
  recommendPoolish: boolean;
  notRecommended: boolean;
  explanation: string;
  warnings: YeastWarning[];
  osmoticStress: boolean; // true for sweet dough
  /** Enriched dough (sugar >= 10 % of flour): fixed 1 % instant-yeast dose, not the model. */
  fixedEnrichedDose?: boolean;
}

// Existing UI instructs 1 g yeast + waterG water: stock mass is waterG + 1.
export function commercialDilution(doseGrams: number, availableWater = Infinity, limitGrams = 0.5) {
  if (!Number.isFinite(doseGrams) || doseGrams <= 0 || doseGrams >= limitGrams) return null;
  const waterG = 100;
  if (doseGrams * waterG > availableWater) return null;
  return {waterG, solutionG: doseGrams * (waterG + 1), waterInSolutionGrams: doseGrams * waterG, remainingWaterGrams: Number.isFinite(availableWater) ? availableWater - doseGrams * waterG : undefined};
}

export function recommendYeast(
  totalRTHours: number,
  kitchenTemp: number,
  totalColdHours: number,
  fridgeTemp: number,       // guided = 4, advanced = user input
  yeastType: YeastType,
  flour: number,            // grams — for absolute calculation
  priority: string | null,
  styleKey?: string,        // used to suppress false warnings for RT-only styles
  doseOverride?: number,    // Custom: the baker's IDY %; the plan is re-timed to it
  scheduledRTHours?: number, // room-temperature hours as the plan's steps show them
  path?: PathResult,        // the dough's temperature path (doughThermalPath); else simpleYeastPath
): YeastResult {
  const warnings: YeastWarning[] = [];
  let notRecommended = false;
  let recommendPoolish = false;
  let rec: number;

  const RT_ONLY_STYLES = new Set(['pan', 'roman', 'pain_seigle']);
  const isRTOnlyStyle = RT_ONLY_STYLES.has(styleKey ?? '');

  // One dose law over the whole path: warm and cold hours, cooling and
  // warming, all enter as equivalent hours at 25 °C. At a fixed bake time,
  // replacing warm hours with cold needs MORE yeast; extending the same plan
  // with extra cold time cannot.
  const yeastPath = path ?? simpleYeastPath(totalRTHours, kitchenTemp, totalColdHours, fridgeTemp);
  const rise = riseTarget(yeastPath.endC);
  if (totalRTHours > 0 && overFermentsAtRoomTemp(totalRTHours, kitchenTemp)) {
    notRecommended = true;
    warnings.push({key: 'overFermentRT', params: {hours: totalRTHours, temp: kitchenTemp}});
    rec = YEAST_MIN_PCT;
  } else {
    rec = doseForHeq(yeastPath.heq, 'dough', rise);
    if (!(totalColdHours > 0) && totalRTHours > YEAST_RT_MAX_H && !isRTOnlyStyle) {
      recommendPoolish = true;
      warnings.push({key: 'poolishSuggestion', params:{hours:YEAST_RT_MAX_H}});
    }
  }
  rec = Math.max(YEAST_MIN_PCT, rec);
  // Only explicit baker overrides alter the schedule-derived dose. Inferring
  // these from duration double-counted the short/long fermentation window.
  if (priority === 'flavor') rec *= 0.7;
  if (priority === 'speed') rec *= 1.8;
  rec = Math.min(1.5, rec);
  // A baker-entered amount replaces the derived one. The schedule is timed to
  // it upstream (fermentationHoursForYeast); the budget check below reports
  // any residual mismatch, e.g. when availability moved the mix.
  if (doseOverride !== undefined && Number.isFinite(doseOverride) && doseOverride > 0) rec = doseOverride;
  rec = Math.round(rec * 10000) / 10000;

  const budget = yeastBudget(rec, yeastPath.heq, 'dough', rise);
  if (priority !== 'speed' && priority !== 'flavor' && (budget > 1.1 || budget < 0.9)) {
    warnings.push({key: 'fermentationBudget', params: {percent: Math.round(budget * 100), direction: budget > 1 ? 'earlier' : 'later'}});
  }

  // Hot climate warnings — suppressed for styles that are intentionally RT-only.
  // Judged on the room-temperature time the plan's steps show, not on the
  // dose's cooling-adjusted warm exposure (which counts the dough's cooling
  // in the fridge as warm, and read "over 4 hours" beside steps of 3h35).
  if (kitchenTemp >= 28 && (scheduledRTHours ?? totalRTHours) > 4 && !isRTOnlyStyle) {
    warnings.push({ key: 'hotClimateRT', params: { temp: kitchenTemp } });
  }

  // No grams clamp. There used to be a hard 0.5 g floor here, and it was the
  // wrong instrument for the job in three ways.
  //
  // It over-dosed. A 300 g batch on a 48h retard wants 0.15 g and was given
  // 0.5 g — 3.3x — so the dough ran ahead of its own schedule. It bound on 9
  // of 12 common cold-retard cases.
  //
  // It made two shipped features unreachable. scaleNeeded's "precision scale"
  // branch fires below 0.5 g and dilutionTip fires below 0.1 g; with the dose
  // clamped at 0.5 g neither could ever run. (RecipeOutput's old warning
  // allowlist even matched on the words 'precision scale' and 'dilution',
  // which is why those terms never matched anything.)
  //
  // And it was fixed grams where the real limit scales with the batch.
  // YEAST_MIN_PCT (0.05% of flour) is the floor that belongs here: it already
  // prevents absurd readouts — 0.15 g on 300 g of flour, never 0.001 g — and
  // it scales, where 0.1 or 0.2 g would over-dose a small batch and be
  // meaningless for a large one.
  //
  // Small amounts are now MEASURED rather than inflated: below 0.1 g the
  // dilution tip carries them, and 1 g into 100 g of the dough's own water
  // turns 0.15 g of yeast into 15 g of liquid — weighable to +-0.3% on the
  // same 0.1 g scale.
  const rawGrams = flour * rec / 100;
  // Kept for the recipe card's precision-scale callout: true when the dose is
  // small enough to need a 0.1 g scale, which is what that card actually says.
  const hitMinFloor = rawGrams < 0.5;

  // Flag a room-temperature dose below scale resolution. Preserve the actual
  // dose and offer dilution; do not round up the yeast to make it weighable.
  //
  // It binds at small batches in hot kitchens — 300 g of flour at 35-38 C — and
  // not at 500 g and above, which is why it has stayed invisible. We report the
  // longest window this batch can still be dosed for rather than silently
  // handing back an over-yeasted plan.
  let maxDosableRTH: number | null = null;
  if (totalColdHours === 0 && rawGrams < YEAST_MIN_GRAMS && flour > 0) {
    // Same model; the path is scaled with the window (its start and lag held).
    const perHour = totalRTHours > 0 ? yeastPath.heq / totalRTHours : yeastActivity(kitchenTemp);
    for (let tenths = Math.round(totalRTHours * 10); tenths >= 5; tenths--) {
      const pct = overFermentsAtRoomTemp(tenths / 10, kitchenTemp) ? null : doseForHeq(perHour * tenths / 10, 'dough', rise);
      if (pct !== null && flour * pct / 100 >= YEAST_MIN_GRAMS) {
        maxDosableRTH = Math.floor(tenths / 10 * 4) / 4;   // report to the quarter hour
        break;
      }
    }
    warnings.push({ key: 'doseFloorRT', params: {
      hours: Math.round(totalRTHours * 10) / 10,
      temp: kitchenTemp,
      dosable: maxDosableRTH ?? 0,
    } });
  }

  // Convert to selected yeast type
  const conversion = YEAST_TYPES[yeastType]?.conversion ?? 1;
  const grams          = Math.round(rawGrams * 1000) / 1000;
  const convertedPct   = Math.round(rec * conversion * 10000) / 10000;
  const convertedGrams = Math.round(flour * convertedPct / 100 * 1000) / 1000;

  // Scale tip
  const scaleNeeded = convertedGrams < 0.5
    ? 'Precision scale (0.1g accuracy) required'
    : 'Standard kitchen scale is fine';

  // Dilution: 1 g of yeast into 100 g of THE DOUGH'S OWN WATER, giving
  // 0.01 g of yeast per gram of liquid. 0.15 g of yeast becomes 15 g of
  // solution, weighable to +-0.3% on a 0.1 g scale.
  //
  // The old arithmetic scaled the ratio instead of the volume: 0.07 g asked
  // the baker to dissolve 1 g of yeast in 1,430 g of water. Nobody has 1.4
  // litres of water in a pizza dough.
  //
  // Taking it from the dough's own water is the load-bearing half — added on
  // top it would change the hydration.
  const dilutionTip = commercialDilution(convertedGrams);

  let explanation = `Yeast is estimated for this dough's warm and refrigerated fermentation time at ${kitchenTemp}°C and ${fridgeTemp}°C.`;


  if (fridgeTemp > 8) {
    warnings.push({ key: 'fridgeWarm', params: { temp: fridgeTemp } });
  }

  return {
    pct: rec,
    grams,
    convertedPct,
    convertedGrams,
    yeastType,
    scaleNeeded,
    dilutionTip,
    hitMinFloor,
    maxDosableRTH,
    recommendPoolish,
    notRecommended,
    explanation,
    warnings,
    osmoticStress: false,
  };
}

// ══════════════════════════════════════════
// 2. SOURDOUGH MODEL
// ══════════════════════════════════════════

export interface SourdoughResult {
  starterPctMin: number;
  starterPctMax: number;
  starterGramsMin: number;
  starterGramsMax: number;
  // The amount the recipe actually calls for, rounded to 5 g. Computed here
  // because three places need the same number: the enthalpy balance below, the
  // recipe card (which subtracts half of it back out of flour and water for
  // display) and the bake guide's feed seeding. It was duplicated in the two
  // components and utils.ts now needs it too — three sites is the pattern the
  // multi-engine rule exists to prevent.
  starterGramsMid: number;
  bulkCues: string[];
  warning: string | null;
}

/** The engine's recommended starter band (% of flour) for a kitchen temperature. */
function starterBand(kitchenTemp: number): { min: number; max: number } {
  return kitchenTemp >= 28 ? { min: 10, max: 15 } : kitchenTemp >= 24 ? { min: 15, max: 20 } : { min: 20, max: 25 };
}

/** Recommended mid starter %, the recipe's without a choice. Reference for starterBulkFactor.
 * The same for every flour (21 Nov 2026): no source ties the inoculation to flour strength,
 * which sets how long a dough holds, not how fast it ferments. */
export function referenceStarterPct(kitchenTemp: number): number {
  const { min, max } = starterBand(kitchenTemp);
  return (min + max) / 2;
}

// Craig (TXCraig1, pizzamaking.com, Jan 2013): hours from mix to ready at
// 23.9 °C against starter as a fraction of flour, regressed on real doughs and
// tested on held-out 65/70 °F data. The Sourdough Journey timetables (2023, 60+
// controlled batches) agree within ~2 h across 5-20 %. Each halving of the
// starter adds about one doubling time.
function craigSourdoughHours(fraction: number): number {
  return -5.368 * Math.log(fraction) - 0.6014;
}

/** Multiplier on the levain room-temperature bulk for a baker-chosen starter %.
 * Exactly 1 without a choice. Craig extends his curve across temperature by a
 * growth-rate ratio, which cancels in this ratio; temperature enters through
 * the reference % (the engine's band for this kitchen) and the bulk it scales
 * (Q10 in sourdoughBulkH). Cold phases are not scaled: by the Gänzle et al.
 * (1998) growth curves Craig uses, an hour at 5 °C does about 5 % of an hour
 * at 24 °C, so a fridge retard cannot absorb an inoculation change. */
export function starterBulkFactor(starterPct: number | undefined, kitchenTemp: number): number {
  if (starterPct === undefined || !Number.isFinite(starterPct) || starterPct <= 0) return 1;
  const p = Math.max(5, Math.min(30, starterPct)) / 100;
  const p0 = referenceStarterPct(kitchenTemp) / 100;
  return Math.round(craigSourdoughHours(p) / craigSourdoughHours(p0) * 1000) / 1000;
}

/** Ceiling of a planner-chosen levain % (17 Nov 2026): the inoculation the planner
 * may raise to when the default bulk does not fit the baker's free time. */
export const AUTO_STARTER_MAX_PCT = 30;

/** Levain % the planner may try, smallest first, when the default bulk does not fit:
 * 2.5-point steps above the kitchen's reference % up to AUTO_STARTER_MAX_PCT. */
export function raisedStarterPcts(kitchenTemp: number): number[] {
  const reference = referenceStarterPct(kitchenTemp);
  const out: number[] = [];
  for (let pct = Math.floor(reference / 2.5 + 1e-9) * 2.5 + 2.5; pct <= AUTO_STARTER_MAX_PCT + 1e-9; pct += 2.5) out.push(pct);
  return out;
}

/** "Provided there is enough": a raised levain % is planned only when the last feed
 * (the levain build, sized as the recipe shows it: starterBuild) can be seeded. The
 * baker starts from the jar kept after a bake at the default amount (the recipe's
 * "keep the rest"); each earlier feed of the plan multiplies what there is by its
 * 1:R:R ratio, less the 10 % starterBuild leaves on the jar and utensils. */
export function raisedLevainFits(flour: number, kitchenTemp: number, feedToMixH: number | undefined,
  raisedPct: number, feedRatios: readonly number[]): boolean {
  if (!(flour > 0) || !(raisedPct > 0)) return false;
  const usual = sourdoughGuidance(kitchenTemp, flour);
  const usualBuild = starterBuild(usual.starterGramsMid, usual.starterGramsMax, 1);
  const raised = sourdoughGuidance(kitchenTemp, flour, undefined, raisedPct);
  let available = Math.max(usualBuild.keep, usualBuild.total - usual.starterGramsMid);
  const ratios = feedRatios.length ? feedRatios : [1];
  for (const ratio of ratios.slice(0, -1)) available *= 0.9 * (1 + 2 * ratio);
  return starterBuild(raised.starterGramsMid, raised.starterGramsMax, ratios[ratios.length - 1]).seed <= available;
}

/** Levain room-temperature bulk at the reference starter: 5 h at 22 °C, Q10 2. */
// Other levain styles (pain de seigle among them) use pain au levain's reference.
export function sourdoughBulkH(styleKey: string, kitchenTemp: number): number {
  const nativeSourdough = styleKey === 'pain_levain' || styleKey === 'sourdough';
  return (nativeSourdough ? ALL_STYLES[styleKey as StyleKey].bulkH : ALL_STYLES.pain_levain.bulkH) * Math.pow(2, (22 - Math.min(30, kitchenTemp)) / 10);
}

/** Round 115 (owner, 26 Dec 2026): "use the longer rise whenever the baker's time allows it". The longer warm bulk of a
 *  cool kitchen, as a multiplier on sourdoughBulkH: 1 from 24 °C up, where the modelled bulk (4.35 h) is within the
 *  published times (The Perfect Loaf: 4–4.5 h at 24 °C), growing by the same ratio for each degree below so that a 20 °C
 *  kitchen gets 7 h (The Perfect Loaf: 6–8 h in a kitchen around 20 °C). About 6.2 h at 21 °C, 7.9 at 19, 8.9 at 18: one
 *  smooth curve through two published points, on the short side of Alexandra Stafford's 8–10 h at 21 °C (50 % rise) and far
 *  under The Sourdough Journey's 11.5–13 h (a 75 % rise, the dough at the kitchen's temperature throughout; this dough
 *  leaves the bowl near 24 °C). Below 18 °C the ratio is held: no published point. The starter % scales it as today's. */
export const COOL_BULK_FROM_C = 24;
/** Round 120: a rise that lasts the night on the counter, with less levain, in a kitchen up to 21 °C. Published: Forkish
 *  (FWSY, Overnight Country Blonde: 12–15 h at about 21 °C with 12 % prefermented flour), King Arthur (Easy Everyday: about
 *  9 % starter, 15–16 h near 18 °C), The Pantry Mama (10 % up to 21 °C, 15–20 % in a cold room, overnight, shaped in the
 *  morning). The hours are the app's own (starterBulkFactor × coolBulkStretch). The shaped loaf then waits in the fridge:
 *  8–12 h (King Arthur), 8–16 h (The Perfect Loaf). Tried from the highest, the nearest to the usual amount. */
export const OVERNIGHT_RISE_MAX_C = 21, OVERNIGHT_SHAPED_COLD_MAX_H = 16;
export function overnightStarterPcts(kitchenTemp: number): number[] {
  return kitchenTemp <= OVERNIGHT_RISE_MAX_C ? [20, 17.5, 15, 12.5, 10, 7.5] : [];
}
const COOL_BULK_20_H = 7, COOL_BULK_HELD_C = 18;
export function coolBulkStretch(kitchenTemp: number): number {
  if (!(kitchenTemp < COOL_BULK_FROM_C)) return 1;
  const at20 = COOL_BULK_20_H / sourdoughBulkH('pain_levain', 20);
  return Math.pow(at20, (COOL_BULK_FROM_C - Math.max(COOL_BULK_HELD_C, kitchenTemp)) / (COOL_BULK_FROM_C - 20));
}

function sourdoughGuidance(
  kitchenTemp: number,
  flour: number,
  flourStrength?: number,
  starterPctOverride?: number,
): SourdoughResult {
  // Round 115 (A2): the time from the last feed to the mix does not change the starter % either. A 0.7–1.3 ratio did
  // (12 % to 23 % at 24 °C) while the plan's bulk stayed the one of the kitchen's reference %, so the dough and its
  // times disagreed; the ratio had no source. The recipe's % is now the % the bulk was planned for.
  let { min, max } = starterBand(kitchenTemp);

  // Flour strength does not change the starter % (21 Nov 2026): it sets how long
  // the dough holds (the bulk cues below), not how much leavening it needs.
  const isWeakFlour   = flourStrength !== undefined && flourStrength < 0.85;
  const isStrongFlour = flourStrength !== undefined && flourStrength > 1.15;

  const bulkCues = isWeakFlour
    ? [
        'Dough has grown 50–75% in volume',
        'Surface looks domed — stop before it jiggles freely',
        'Sides of container look slightly pulled away',
        'Smells pleasantly tangy, not strongly sour',
        'Weaker flour holds less — end the bulk at a smaller rise',
      ]
    : isStrongFlour
    ? [
        'Dough has grown 75–100% in volume',
        'Surface is domed and slightly bubbly',
        'Dough jiggles when you gently shake the container',
        'Sides of container look slightly pulled away',
        'Smells pleasantly tangy — strong flour can go longer',
      ]
    : [
        'Dough has grown 75–100% in volume',
        'Surface looks domed and slightly bubbly',
        'Dough jiggles when you shake the container',
        'Sides of container look slightly pulled away',
        'Smells pleasantly tangy, not alcoholic',
      ];

  const warning = kitchenTemp >= 28
    ? `At ${kitchenTemp}°C your starter is very active. ` +
      `Use the lower end of the range and watch the dough, not the clock.`
    : null;

  // A baker-chosen starter % replaces the range; the schedule's bulk is
  // stretched or shortened to it by starterBulkFactor.
  if (starterPctOverride !== undefined && Number.isFinite(starterPctOverride) && starterPctOverride > 0) {
    min = max = Math.max(5, Math.min(30, starterPctOverride));
  }
  const gramsMin = Math.round(flour * min / 100);
  const gramsMax = Math.round(flour * max / 100);

  return {
    starterPctMin: min,
    starterPctMax: max,
    starterGramsMin: gramsMin,
    starterGramsMax: gramsMax,
    // A single amount (baker-chosen %) is used as is: rounding it to 5 g
    // printed "Amount 63 g" beside "Use 65 g in the dough".
    starterGramsMid: gramsMin === gramsMax ? gramsMin : Math.round((gramsMin + gramsMax) / 2 / 5) * 5,
    bulkCues,
    warning,
  };
}

// ══════════════════════════════════════════
// 3. SCHEDULE ENGINE
// ══════════════════════════════════════════

export interface AvailabilityBlock {
  coveredActions?: import('./utils/scheduleAvailability').CoveredAction[];
  from: Date;
  to: Date;
  label: string;
  fridgeRemoval?: import('./utils/scheduleAvailability').FridgeRemovalArrangement;
  /** Bake straight from the fridge for this bake (ms): the shaped loaves stay
   *  in their cold proof until the oven heats. Read by buildSchedule only. */
  bakeFromFridge?: number;
  /** The shortest warm-up for this bake (ms): the dough leaves the fridge as late as the
   *  warm-up and the shortest final proof allow, the oven heating meanwhile (shortWarmupOption). */
  shortWarmup?: number;
}

export interface ScheduleResult {
  doughMethod?: 'yeasted' | 'unleavened';
  preparationInvalid?: boolean;
  activeCookMinutes?: number;
  /** TRIAL: a brioche shaped the evening before (eveningBrioche). */
  eveningShaped?: boolean;
  divisionMinutes?: number;
  /** Round 145: the shaped dough back in the fridge, its bake moved later (chillBack.ts). */
  chill?: { from: number; to: number };
  rollStart?: Date;
  requiredColdHours?: number;
  coldTimingConflict?: { requiredHours: number; actualHours: number };
  poachStart?: Date;
  poachMinutes?: number;
  /** Known hands-on work; passive rests are deliberately absent. */
  availabilityActions?: AvailabilityAction[];
  prefermentCooldownHours?: number;
  availabilityConflicts?: AvailabilityConflict[];
  /** Planned assistance only; this never marks the preparation action completed. */
  fridgeRemovalArranged?: boolean;
  mixingDurationH: number;
  /** Sequential use of one mixer; fermentation of early lots continues while later ones mix. */
  mixingBatches?: number;
  firstBatchReadyAt?: Date;
  batchMixWindows?: { start: Date; end: Date }[];
  /** Shared batch protocol cannot defer the first lot's prescribed fold until all lots finish. */
  batchTimingConflict?: { firstFoldAt: Date; mixingEnd: Date };
  bulkFermStart: Date;
  bulkFermHours: number;
  // Primary cold retard fields (backward compat for yeast engine)
  coldRetardStart: Date | null;
  coldRetardEnd: Date | null;
  coldRetardHours: number;
  finalProofStart: Date;
  finalProofHours: number;
  restRtHours: number;
  /** Round 112 (B2): minutes the Preheat step alone starts earlier for a shaped bread proofing in a hot kitchen (ovenPreheat.ts). */
  hotPreheatExtraMin?: number;
  preheatStart: Date;
  bakeStart: Date;
  totalRTHours: number;
  totalColdHours: number;
  wasAutoAdjusted: boolean;
  kitchenTemp: number;
  // Two-phase cold retard fields
  coldRetard1Start: Date | null;   // bulk cold start
  coldRetard1End: Date | null;     // bulk cold end / divide moment
  coldRetard2Start: Date | null;   // ball cold start (null if single-phase)
  coldRetard2End: Date | null;     // ball cold end (null if single-phase)
  divideBallTime: Date;            // when divide & ball happens
  rtWarmupStart: Date | null;      // tropical warmup start (null if single-phase)
  rtWarmupEnd: Date | null;        // tropical warmup end (null if single-phase)
  bulkConflict: null | { missingMin: number; suggestEarlierByMin: number; suggestedEarlierStart?: Date };
  // The dough has to leave the fridge before it can proof, and that moment is
  // pinned to the bake time, not to anything the solver chooses. When it lands
  // inside a busy window the schedule has already done all it can (it extends
  // the retard to the end of the last block, then clamps for the final proof),
  // so the only remaining move belongs to the baker: bake later. Recorded here
  // so the plan step can say so instead of staying silent.
  coldExitConflict: null | { at: Date; blockLabel: string; suggestedBake: Date };
  /** Set only when the style's own apprêt bound planned it (baguette, buildSchedule); absent on every other plan. */
  finalProofBound?: 'style';
  /** Round 53: a levain dough mixed and baked the same day at room temperature (sameDayLevainWindowH); absent otherwise. */
  sameDayRoom?: boolean;
  /** Round 59: on a plan whose balls take the time out (ballTimeOut), the room hours the generic bounds would have given. */
  genericRTHours?: number;
  /** Round 61e (item 4): a levain plan whose fridge time is a short spell a yeast dough would plan at room temperature
   *  (the window, not the style, set it; it bridges no busy time). Read and removed by the plan-shape selection. */
  shortColdSpell?: boolean;
  scheduleNote: string | null;
  /** Round 118: when the balls were really shaped and chilled, off the plan (lateShaping.ts); the planned fields stay. */
  recorded?: { shapedAt: Date; chilledAt: Date; plannedOut: Date; /** Round 155: left out to rise before its shaping, from this time. */ bulkOut?: Date };
}

function maxRTHours(kitchenTemp: number): number {
  if (kitchenTemp >= 28) return 2;
  if (kitchenTemp >= 25) return 4;
  if (kitchenTemp >= 22) return 6;
  return 8;
}

function maxFinalProofHours(kitchenTemp: number, hasColdRetard: boolean): number {
  // Balls from cold retard are already partially fermented — proof faster
  if (hasColdRetard) {
    if (kitchenTemp >= 28) return 1.0;
    if (kitchenTemp >= 25) return 1.5;
    if (kitchenTemp >= 22) return 2.5;
    return 3.5;
  }
  if (kitchenTemp >= 28) return 1.5;
  if (kitchenTemp >= 25) return 2.5;
  if (kitchenTemp >= 22) return 3.5;
  return 5;
}

/** Reference temperature of a style's `shapedProofH24` (°C). */
const SHAPED_PROOF_REF_C = 24;

/** Round 127 (Omar: a 3 h pita read "Bulk 5 min", then two hours shaped): a same-day dough at room temperature rises mostly
 * in bulk; its shaped pieces proof at most this long at 24 °C (hours to the bake), as the recipes they follow: America's Test
 * Kitchen, brioche sandwich loaves: about 1 h in bulk, about 1 h in the tin. Soft tins a little longer; thin breads less. */
const ROOM_SHAPED_PROOF_H24: Readonly<Record<string, number>> = {
  batbout: 0.75, fougasse: 0.75, kebab_bread: 1, pan_bagnat: 1, panuozzo: 1,
};

/** Round 131: a brioche's full rise is wanted, not demanded: where it puts the take-out in a busy time, buildSchedule tries
 *  the shorter ones (1 outside that search). */
let shorterProof = 1;
/** Round 159 (owner): the baker's own fridge for the overnight rise of an evening-shaped brioche (it was always 6 °C: a third
 *  less rise at 4 °C). Colder than 6 °C only: at 8 °C the sweep lost clear evening plans for a morning with half the rise. Set by the page and the automatic search from the fridge the baker entered; part of the schedule memo's key. */
let briocheFridgeC = 6;
export function setBriocheFridge(c: number): void { briocheFridgeC = Number.isFinite(c) ? Math.min(c, BALL_OUT_FRIDGE_C) : BALL_OUT_FRIDGE_C; }
/** TRIAL: the first rise (hours) and the shaping search of the blocker-shaped plan being built (selectBlockerShape). */
/** TRIAL (30 Dec 2026, owner): the evening shaping being built (eveningBrioche): shaped, into the fridge, out again. */
let eveningShape: { divide: number; back: number | null; out: number } | null = null;
let anyBusyIsBed = false; // round 151: a late dough's first rise may end at any busy time, not only a bedtime (`bedShape`)
let cutBulkH: number | null = null, shapeFirstFree = false, riseFloorH = 0.5;
/** TRIAL: plans built inside keep at least this first rise (hours; Infinity: the whole one). */
export function withFirstRiseFloor<T>(hours: number, run: () => T): T { const was = riseFloorH; riseFloorH = Math.max(0.5, hours); try { return run(); } finally { riseFloorH = was; } }

/** Longest final proof (apprêt) of a style's shaped pieces in this kitchen (hours).
 * A style with `shapedProofH24` (baguette, 20 Nov 2026 round 7) proofs at most that many
 * hours at 24 °C, converted to the kitchen by the yeast model's activity and rounded to the
 * quarter hour, never below the shortest final proof (1 h) nor above the generic bound.
 * Sources (docs/YEAST-MODEL.md §13): Hamelman 1–1.5 h at 24 °C; Grands Moulins de Paris
 * 30–60 min at 25 °C after a 12–14 h bulk retard at 4 °C; Bouabsa 45 min after 21 h cold;
 * King Arthur Pro slow-rise 1.5–2 h at 24 °C after a 10 °C bulk retard. The generic bound
 * (3.5 h after the fridge, 5 h without, at 20 °C) is a pizza-ball figure. Levain is not
 * covered (its own solver; levain loaves bake from the fridge).
 * The engine measures its proof bounds to the preheat start (the proof runs on while the oven
 * heats), so the returned bound is that apprêt minus the preheat, never below the shortest final
 * proof (1 h before the preheat): at 20 °C with a 45 min preheat, 1.25 h + 0.75 h = 2 h to the bake. */
export function styleMaxFinalProofHours(styleKey: string, kitchenTemp: number, hasColdRetard: boolean, isSourdough: boolean, preheatH = 0): number {
  const generic = maxFinalProofHours(kitchenTemp, hasColdRetard);
  const ref = isSourdough ? undefined : STYLE_FERM_DEFAULTS[styleKey]?.shapedProofH24 ?? (hasColdRetard ? undefined : ROOM_SHAPED_PROOF_H24[styleKey]);
  if (!ref) return generic;
  const toBakeH = Math.round(ref * shorterProof * yeastActivity(SHAPED_PROOF_REF_C) / yeastActivity(kitchenTemp) * 4) / 4;
  return Math.min(generic, Math.max(1, toBakeH - Math.max(0, preheatH)));
}

/** Round 59 (owner, 13 Dec 2026): time out of the fridge for cold-proofed pizza balls (`ballOutH24` in
 * STYLE_FERM_DEFAULTS: classic Neapolitan 2 h, contemporary 3 h; New York 2 h since round 106). The balls leave the fridge at its temperature and
 * warm towards the kitchen on Newton's law (the engine's piece τ, `thermalTauH` of the style's ball); the time out is
 * the one whose fermentation (the yeast model's r(T) integrated along that warming path, `pathHeq`) equals N hours
 * out of the fridge in a 24 °C kitchen on the same path, so 2 h (3 h) at 24 °C, longer in a cool kitchen, shorter in a
 * hot one. Minimum: the core reaches 13 °C (Modernist Cuisine, cold-proofing pizza dough: tempered "2 hours", to
 * "13°C / 55°F"; Lehmann, PMQ: at least 10 °C), never under 1 h (Forkish 60–90 min, Brick Oven Baker about 1 h); below
 * 16 °C, where 13 °C is not reached in a reasonable time, the minimum is the time out itself. Maximum: twice that
 * fermentation, never more than BALL_PROOF_MAX_H. N: Modernist's 2 h temper (classic), Gozney's canotto "around 3
 * hours" (contemporary). Measured from the take-out to the bake (the balls wait through the preheat). Quarter hours:
 * the time out to the nearest, the minimum up, the maximum down. Uses the engine's default fridge (6 °C): the time out
 * does not move with the fridge to the quarter hour between 3 and 8 °C (the reference rides the same path), and one
 * value keeps every planner of a bake in agreement. */
export const BALL_OUT_REF_C = 24;
export const BALL_STRETCH_C = 13;
export const BALL_WARM_MIN_KITCHEN_C = 16;
export const BALL_OUT_FRIDGE_C = 6;
export interface BallTimeOut { minH: number; targetH: number; maxH: number; warmH: number }
const ballOutCache = new Map<string, BallTimeOut | null>();
export function ballTimeOut(styleKey: string, kitchenTemp: number, isSourdough = false): BallTimeOut | null {
  const n = isSourdough ? undefined : STYLE_FERM_DEFAULTS[styleKey]?.ballOutH24;
  if (!n || !Number.isFinite(kitchenTemp)) return null;
  const key = `${styleKey}|${kitchenTemp}`;
  if (ballOutCache.has(key)) return ballOutCache.get(key)!;
  const style = PIZZA_STYLES[styleKey as keyof typeof PIZZA_STYLES];
  const tau = thermalTauH(style?.ballW ?? 260, style?.hydration ?? 62), tf = BALL_OUT_FRIDGE_C;
  const ref = pathHeq(tf, [{ hours: n, envC: BALL_OUT_REF_C, tauH: tau }]).heq;
  const solve = (heq: number) => hoursToHeq(heq, tf, kitchenTemp, tau, 48);
  const targetH = Math.max(1, Math.round(solve(ref) * 4) / 4);
  const warmRaw = kitchenTemp > BALL_STRETCH_C ? tau * Math.log((kitchenTemp - tf) / (kitchenTemp - BALL_STRETCH_C)) : Infinity;
  const minH = kitchenTemp < BALL_WARM_MIN_KITCHEN_C ? targetH : Math.min(targetH, Math.max(1, Math.ceil(warmRaw * 4 - 1e-9) / 4));
  const maxH = Math.max(targetH, Math.min(BALL_PROOF_MAX_H, Math.floor(solve(2 * ref) * 4 + 1e-9) / 4));
  // The warm-up shown before the final proof: the core's way to 13 °C (in a cool kitchen, to 3 °C below the room).
  const warmTo = kitchenTemp < BALL_WARM_MIN_KITCHEN_C ? kitchenTemp - 3 : BALL_STRETCH_C;
  const warmH = kitchenTemp - tf > 0.5 && kitchenTemp > warmTo ? Math.min(targetH, Math.max(0.25, Math.ceil(tau * Math.log((kitchenTemp - tf) / (kitchenTemp - warmTo)) * 4 - 1e-9) / 4)) : 0.25;
  const out = { minH, targetH, maxH, warmH };
  ballOutCache.set(key, out);
  return out;
}

function restRtMinutes(kitchenTemp: number): number {
  if (kitchenTemp >= 28) return 30;
  if (kitchenTemp >= 24) return 45;
  return 60;
}

function roundTo15(d: Date | null): Date | null {
  if (!d) return null;
  const r = new Date(d);
  const m = r.getMinutes();
  const rounded = Math.round(m / 15) * 15;
  if (rounded === 60) { r.setHours(r.getHours() + 1); r.setMinutes(0); }
  else r.setMinutes(rounded);
  r.setSeconds(0, 0);
  return r;
}

// ══════════════════════════════════════════
// PREFERMENT THERMAL MODEL + ENTHALPY DDT
// ══════════════════════════════════════════
// Why this exists: a fridge poolish/biga is 25–55% of the finished dough by
// mass. The classic 3-factor DDT rule (FDT×3 − flour − room − friction) has no
// preferment term, so it cannot see that a 6°C preferment drags the mix down by
// 4–8°C. The warm-up step was the (unmodelled, thermally token) patch for that.
// Here we model it properly: solve the water temperature from a real enthalpy
// balance, and only ask for warm-up when water alone cannot reach the target.

const CP_WATER = 4180;   // J/kg·K
const CP_FLOUR = 1800;   // J/kg·K (dry solids)

/** Target dough temperature by style. Hoisted so the warm-up solver can read it. */
export const TARGET_FDT: Record<string, number> = {
  focaccia: 24, bagel: 24, pita: 24, greek_pita: 24, kebab_bread: 24,
  batbout: 24, laffa: 24, piadina: 24, pan_bagnat: 24, ciabatta: 24, panuozzo: 23,
  neapolitan: 23, contemporary: 23, newyork: 24, roman: 25, pan: 25,
  sourdough: 24, pain_campagne: 24, pain_levain: 24,
  baguette: 24, pain_complet: 24, pain_seigle: 24, pain_au_seigle: 24,
  fougasse: 25, brioche: 22, pain_mie: 24, pain_viennois: 23,
};

export const WATER_TEMP_MIN = 2;
export const WATER_TEMP_MAX = 40;

/**
 * Lumped-capacitance time constant (minutes) for a covered preferment mass
 * warming in still air. Bi correction accounts for the core lagging the skin.
 * ~400 g → 130 min · ~600 g → 152 min · ~1000 g → 185 min.
 */
export function prefThermalTauMin(massG: number, prefHydrationPct: number): number {
  return thermalTauH(massG, prefHydrationPct) * 60;
}

/** Preferment temperature after `warmupH` at room temperature. */
export function prefTempAfterWarmup(
  massG: number, prefHydrationPct: number,
  fromTempC: number, roomTempC: number, warmupH: number,
): number {
  if (warmupH <= 0) return fromTempC;
  const tau = prefThermalTauMin(massG, prefHydrationPct);
  return roomTempC - (roomTempC - fromTempC) * Math.exp(-(warmupH * 60) / tau);
}

/**
 * Enthalpy-balance water temperature. Total flour/water are the WHOLE dough;
 * prefFlourG/prefWaterG are the portion already locked inside the preferment
 * at prefTempC. Returns the unclamped ideal and the dough temp actually
 * reachable once the water is clamped to [WATER_TEMP_MIN, WATER_TEMP_MAX].
 */
/**
 * Mixing heat for a mixer, in °C of dough temperature rise.
 *
 * rate x the mixing time the app itself prescribes. Keeping it derived means
 * changing a mixing instruction changes the thermal model with it, instead of
 * the two drifting apart. Returns a TRUE rise, to be ADDED WHOLE — never
 * divided by a factor count.
 *
 * Round 145 (owner, 1 Jan 2027): one measured value replaces the rate where the book gives it: Neapolitan in a stand
 * mixer leaves the bowl 6 °C warmer (Modernist Pizza, water at 21 °C, dough at 27 °C). No other style has one: the
 * rise does not follow the minutes (al taglio's 20 min heat half as much), so nothing is scaled.
 */
export const MEASURED_MIX_RISE_C: Readonly<Partial<Record<MixerType, Readonly<Record<string, number>>>>> = { stand: { neapolitan: 6 } };
export function mixerFrictionRiseC(mixerType: MixerType | undefined, styleKey?: string): number {
  const measured = styleKey ? MEASURED_MIX_RISE_C[mixerType ?? 'hand']?.[styleKey] : undefined;
  if (measured !== undefined) return measured;
  const m = MIXER_TYPES[mixerType ?? 'hand'];
  if (!m) return 1.6;   // hand-knead equivalent
  return m.frictionRiseCPerMin * m.kneadMin;
}

export function solveWaterTempEnthalpy(p: {
  targetFDT: number; kitchenTemp: number; flourTemp: number; friction: number;
  flourG: number; waterG: number; saltG: number;
  prefFlourG: number; prefWaterG: number; prefTempC: number;
}): { idealWaterTemp: number; waterTemp: number; doughTempC: number; freeWaterG: number } {
  const prefMass = p.prefFlourG + p.prefWaterG;
  const freeWater = p.waterG - p.prefWaterG;
  const cPref = prefMass > 0 ? prefMass * ((p.prefWaterG / prefMass) * CP_WATER + (p.prefFlourG / prefMass) * CP_FLOUR) : 0;
  const cDry = (p.flourG - p.prefFlourG + p.saltG) * CP_FLOUR;
  const cWater = Math.max(0, freeWater) * CP_WATER;
  const total = cPref + cDry + cWater;

  // (FDT − friction) · Σc = cPref·Tpref + cDry·Tkitchen + cWater·Twater
  const target = (p.targetFDT - p.friction) * total;
  const idealWaterTemp = cWater > 0
    ? (target - cPref * p.prefTempC - cDry * p.flourTemp) / cWater
    : WATER_TEMP_MAX;
  const waterTemp = Math.max(WATER_TEMP_MIN, Math.min(WATER_TEMP_MAX, idealWaterTemp));
  const doughTempC = total > 0
    ? (cPref * p.prefTempC + cDry * p.flourTemp + cWater * waterTemp) / total + p.friction
    : p.targetFDT;
  return { idealWaterTemp, waterTemp, doughTempC, freeWaterG: freeWater };
}

/**
 * SINGLE SOURCE OF TRUTH for "how long does the preferment need out of the
 * fridge before mixing". Returns 0 whenever water temperature alone can hit the
 * target dough temperature — which, at the flour percentages a fridge poolish
 * actually uses (20–30%), is almost always.
 *
 * Biga returns 0 by protocol: it goes straight from the fridge into the mix
 * (matches the shipped Bake Guide copy), and the water carries the temperature.
 *
 * Use only explicit recipe inputs here. Never feed solver-derived percentages
 * or durations back into the schedule that produced them.
 */
interface PrefermentThermalInputs {
  prefermentType: string;
  prefInFridge: boolean;
  styleKey: string;
  kitchenTemp: number;
  fridgeTemp: number;
  mixerType?: MixerType;
  targetDoughTemp?: number;
  prefermentFlourPct?: number;
  doughMassG?: number;
  hydrationPct?: number;
  flourTempC?: number;
}

export function requiredPrefWarmupH(o: PrefermentThermalInputs): number {
  return o.prefInFridge ? prefermentConditioningHours(o) : 0;
}

export function requiredPrefCooldownH(o: PrefermentThermalInputs): number {
  return o.prefInFridge ? 0 : prefermentConditioningHours(o);
}

function prefermentConditioningHours(o: PrefermentThermalInputs): number {
  if (o.prefermentType !== 'poolish') return 0;
  const fromTemp = o.prefInFridge ? o.fridgeTemp : o.kitchenTemp;
  const toTemp = o.prefInFridge ? o.kitchenTemp : o.fridgeTemp;

  const style = ALL_STYLES[o.styleKey as StyleKey];
  const hydPct = o.hydrationPct ?? style?.hydration ?? 62;
  const saltPct = style?.salt ?? 2.8;
  const prefHydPct = PREFERMENT_TYPES.poolish.hydration;      // 100
  const prefPct = (o.prefermentFlourPct ?? 25) / 100;
  const targetFDT = o.targetDoughTemp ?? TARGET_FDT[o.styleKey] ?? 24;
  const friction = mixerFrictionRiseC(o.mixerType, o.styleKey);

  const doughTotal = o.doughMassG ?? 1000;
  const flourG = doughTotal / (1 + hydPct / 100 + saltPct / 100);
  const waterG = flourG * (hydPct / 100);
  const saltG = flourG * (saltPct / 100);
  const prefFlourG = flourG * prefPct;
  const prefWaterG = prefFlourG * (prefHydPct / 100);
  // Three thermal time constants reach 95% of room temperature. Beyond
  // that, extra waiting offers little temperature change. The final water
  // balance must still show any target that is thermodynamically unreachable.
  const thermalHorizon = Math.ceil(3 * prefThermalTauMin(prefFlourG + prefWaterG, prefHydPct) / 60 * 4) / 4;
  if (waterG - prefWaterG <= 0) return thermalHorizon;

  for (let w = 0; w <= thermalHorizon + 1e-9; w += 0.25) {
    const prefTempC = prefTempAfterWarmup(
      prefFlourG + prefWaterG, prefHydPct, fromTemp, toTemp, w,
    );
    const { idealWaterTemp } = solveWaterTempEnthalpy({
      targetFDT, kitchenTemp: o.kitchenTemp, flourTemp: o.flourTempC ?? o.kitchenTemp, friction,
      flourG, waterG, saltG, prefFlourG, prefWaterG, prefTempC,
    });
    if (o.prefInFridge ? idealWaterTemp <= WATER_TEMP_MAX : idealWaterTemp >= WATER_TEMP_MIN) return w;
  }
  return thermalHorizon;
}

/** Existing supported lower bounds, also used by setup readiness windows. */
export const REQUIRED_COLD_MIN_HOURS: Readonly<Record<string, number>> = { brioche: 4, pain_mie: 4, pain_viennois: 3 };

const STYLE_FERM_DEFAULTS: Record<string, { coldH: number; rtH: number; coldHRequired?: boolean;
  /** Longest final proof of the shaped pieces, hours at 24 °C (styleMaxFinalProofHours). Used only by
   * buildSchedule's exit and proof bounds; coldH and rtH (and so the three-engine sweet spot) are unchanged. */
  shapedProofH24?: number;
  /** Round 59 (owner): the time out of the fridge of cold-proofed balls, as hours out of the fridge in a 24 °C kitchen
   *  (ballTimeOut: converted along the balls' warming path by the yeast model's r(T)). Used only by buildSchedule's
   *  exit bounds; coldH and rtH (and the three-engine sweet spot) are unchanged by it. */
  ballOutH24?: number;
  /** Round 27 (T1, owner): an OPTIONAL overnight cold retard (hours, at most) for a room-temperature style, used only
   *  when the baker has busy times and the window is longer than the style's room plan (no same-day plan fits there).
   *  coldH stays 0, so every other plan is unchanged. Kept in step with SchedulePicker.tsx and FermentChart.tsx. */
  optionalColdH?: number }> = {
  ...BREAD_FERMENTATION_DEFAULTS,
  // Pizza — sweet spot = coldH + rtH (where dough peaks at bake)
  // Round 59: balls out of the fridge for the fermentation of 2 h in a 24 °C kitchen (ballTimeOut; Modernist's temper).
  neapolitan:    { coldH: 24, rtH: 2, ballOutH24: 2 },           // sweet: 26h
  // Round 59 (owner): the contemporary Neapolitan (canotto): cold balls 24 h (Bosco, 5 Stagioni 12–36 h at 4 °C), room
  // time 3 h beside it (sources 2–7 h), out of the fridge for the fermentation of 3 h at 24 °C (Gozney's canotto:
  // "around 3 hours"). Kept in step with SchedulePicker.tsx and FermentChart.tsx.
  contemporary:  { coldH: 24, rtH: 3, ballOutH24: 3 },           // sweet: 27h
  // Round 106 (owner: "ok if temperature sensitive"): New York balls come out of the fridge for the fermentation of 2 h
  // in a 24 °C kitchen, as the classic Neapolitan's (ballTimeOut). Sources: J. Kenji López-Alt's New York-style dough
  // (Serious Eats): balls rest "at least 2 hours" at room temperature after the cold; Modernist Cuisine, cold-proofing
  // pizza dough: tempered 2 hours, or to 13 °C; Tom Lehmann (PMQ): tempered up to 2½ h, then usable for about 3 h (an
  // outer limit, not a target). coldH and rtH are unchanged (no three-engine change).
  newyork:       { coldH: 24, rtH: 2, ballOutH24: 2 },           // sweet: 26h
  pizza_romana:  { coldH: 24, rtH: 2 },                          // sweet: 26h — same window as neapolitan
  // Round 27 (T1): optional overnight cold up to 24 h, only with busy times (Bonci's teglia, Katie Parla's Rome: "budget
  // 12 to 24 hours for cold fermenting"; Detroit-style pan, Alexandra Stafford: "transfer the dough to the fridge for 24
  // to 48 hours").
  roman:         { coldH: 0,  rtH: 6, optionalColdH: 24 },       // RT only: sweet 6h
  pan:           { coldH: 0,  rtH: 5, optionalColdH: 24 },       // RT only: sweet 5h
  sourdough:     { coldH: 24, rtH: 4 },                          // sweet: 28h
  // Bread
  // Round 39 (owner decision A): the lean yeasted hearth loaves proof at most 1.25 h at 24 °C after shaping
  // (about 1¾ h to the bake at 19–20 °C), as baguette's apprêt (styleMaxFinalProofHours; CLAUDE.md round 39).
  pain_campagne: { coldH: 18, rtH: 3, shapedProofH24: 1.25 },    // sweet: 21h
  pain_levain:   { coldH: 16, rtH: 4 },                          // sweet: 20h
  baguette:      { coldH: 12, rtH: 2, shapedProofH24: 1.5 },     // sweet: 14h · apprêt ≤ 1.5 h at 24 °C (2 h at 20 °C)
  pain_complet:  { coldH: 12, rtH: 3, shapedProofH24: 1.25 },    // sweet: 15h
  pain_au_seigle: { ...BREAD_FERMENTATION_DEFAULTS.pain_au_seigle, shapedProofH24: 1.25 },
  pain_seigle:   { coldH: 0,  rtH: 5 },                          // RT only: sweet 5h
  fougasse:      { coldH: 8,  rtH: 2 },                          // sweet: 10h
  brioche:       { coldH: 8,  rtH: 2, coldHRequired: true, shapedProofH24: 2.25 },     // sweet: 10h
  pain_mie:      { coldH: 8,  rtH: 2, coldHRequired: true, shapedProofH24: 1.75 },     // sweet: 10h
  pain_viennois: { coldH: 6,  rtH: 2, coldHRequired: true, shapedProofH24: 1.5 },     // sweet: 8h
};

/** Lean shaped loaves that proof in the fridge and can bake straight from it
 *  (not pizza, not enriched doughs, not tin-baked rye). */
export const BAKE_FROM_FRIDGE_STYLES: ReadonlySet<string> = new Set(['baguette', 'pain_campagne', 'pain_levain', 'pain_complet', 'pain_au_seigle']);

/** Longest single fridge spell a near-minimum window is planned without (hours). */
export const SHORT_COLD_SPELL_MAX_H = 4;

/** Durations describe the returned event times, including proof during preheat.
 * Keep planning limits separate: a cap must never erase elapsed fermentation. */
function accountScheduleTime(schedule: ScheduleResult): ScheduleResult {
  const hours = (from: Date | null, to: Date | null) => from && to
    ? Math.max(0, (to.getTime() - from.getTime()) / 3600000) : 0;
  // A brief fridge visit cannot cool the dough meaningfully. Keep handling
  // times fixed, remove the appliance trip, and count that interval as warm.
  const shortFirst = schedule.coldRetard1Start && schedule.coldRetard1End
    && hours(schedule.coldRetard1Start, schedule.coldRetard1End) < 1;
  const shortSecond = schedule.coldRetard2Start && schedule.coldRetard2End
    && hours(schedule.coldRetard2Start, schedule.coldRetard2End) < 1;
  if (shortFirst || shortSecond) {
    schedule = {...schedule};
    if (shortFirst) {
      schedule.coldRetard1Start = null;
      schedule.coldRetard1End = null;
    }
    if (shortSecond) {
      schedule.finalProofStart = schedule.coldRetard2Start!;
      schedule.coldRetard2Start = null;
      schedule.coldRetard2End = null;
      schedule.rtWarmupStart = null;
      schedule.rtWarmupEnd = null;
    }
    schedule.coldRetardStart = schedule.coldRetard1Start ?? schedule.coldRetard2Start;
    schedule.coldRetardEnd = schedule.coldRetard2End ?? schedule.coldRetard1End;
    if (!schedule.coldRetardStart) {
      schedule.restRtHours = 0;
      schedule.coldExitConflict = null;
    }
  }
  const coldHours = schedule.coldRetard2Start
    ? hours(schedule.coldRetard1Start, schedule.coldRetard1End)
      + hours(schedule.coldRetard2Start, schedule.coldRetard2End)
    : hours(schedule.coldRetardStart, schedule.coldRetardEnd);
  return {
    ...schedule,
    bulkFermHours: hours(schedule.bulkFermStart, schedule.coldRetard1Start ?? schedule.divideBallTime),
    finalProofHours: hours(schedule.finalProofStart, schedule.bakeStart),
    restRtHours: schedule.restRtHours > 0
      ? hours(schedule.coldRetardEnd, schedule.finalProofStart) : 0,
    coldRetardHours: coldHours,
    totalColdHours: coldHours,
    // Includes handling between cold phases and warmup, not only named proof.
    totalRTHours: Math.max(0, hours(schedule.bulkFermStart, schedule.bakeStart) - coldHours),
  };
}

/** How a plan sizes its phases beyond the engine's own choice (buildSchedule's last argument):
 * a number is the previous plan's fridge-exit lead in minutes (Bake again, kept when that exit is free);
 * `{ rtScale }` is a baker-entered yeast amount's fit (round 8, owner D2): the commercial dough's bulk and
 * final-proof bound are scaled together so the knead stays near the calculated plan's and the fridge time
 * absorbs the difference (`enteredYeastTiming`). Sourdough ignores the fit. */
export type PlanShape = number | { rtScale: number; room?: boolean; proof?: boolean; oneTrip?: boolean;
  /** Round 131: the plan made for this bake, kept step by step while only the oven's steps follow the new bake: the last
   *  rise takes the difference (`holdForBake`). `rtScale` is 1 and unread. */
  held?: { bake: number; shape?: PlanShape; /** Round 149: ms the take-out still ahead, and what follows it, moves with the bake. */ out?: number };
  /** Round 145: with `held`, the shaped dough's spell back in the fridge (`chillBack`). */
  chill?: { from: number; to: number };
  /** Round 151: `shape`'s plan with its first rise ended in the fridge where a busy time starts (`earlyFridge`). */
  bed?: boolean; shape?: PlanShape };
/** Round 151 (owner, 2 Jan 2027; Amélie: a brioche 30 minutes late had "no plan", its dough due in the fridge 5 minutes
 *  after her bedtime; Camille: a sourdough mixed 50 minutes early was to be shaped at 0:45): a dough whose times moved
 *  keeps its bake when its first rise can end in the fridge as the busy time starts, once half of it has run
 *  (`BULK_RETARD_MIN_SHARE`: The Perfect Loaf, bulk fermentation retard; Hamelman, retarding during bulk); it is shaped
 *  after the busy time. Only the busy times decide, and only a dough already late or early asks for it: no plan made
 *  ahead is built so. */
export const bedShape = (shape: PlanShape | undefined): PlanShape => typeof shape === 'object' && shape.bed ? shape : { rtScale: 1, bed: true, ...(shape !== undefined ? { shape } : {}) };
/** Round 131 (Dan, Omar, Nadia: a dough already shaped, its bake moved 15 to 90 minutes, refused because the engine would
 *  have shaped it at another time): the same plan with its bake moved; no step before the oven changes. */
export function holdForBake(schedule: ScheduleResult, bake: Date, blocks: AvailabilityBlock[], out = 0): ScheduleResult {
  const by = +bake - +schedule.bakeStart;
  if (!by && !out) return schedule;
  // Round 149 (owner, 1 Jan 2027; Claire: a focaccia moved 20:00 → 21:15 at noon kept its 18:00 take-out, 3 h 15 out of the
  // fridge for the 2 h its yeast was weighed for): a take-out still to come moves too, with the shaping done as it comes out.
  const exit = schedule.coldRetardEnd ? +schedule.coldRetardEnd : Infinity;
  if (out && exit < Infinity) schedule = withLaterExit(schedule, exit, out);
  const move = <T extends Date | null | undefined>(d: T): T => (d ? new Date(+d + by) : d) as T;
  const OVEN = new Set(['preheat', 'poach', 'roll', 'bake']);
  const actions = (schedule.availabilityActions ?? []).map(a => OVEN.has(a.id) ? { ...a, at: move(a.at), ...(a.end ? { end: move(a.end) } : {}) } : { ...a, ...(a.fridgeRemovalBake !== undefined ? { fridgeRemovalBake: +bake } : {}) });
  return { ...schedule, preheatStart: move(schedule.preheatStart), bakeStart: new Date(+bake), poachStart: move(schedule.poachStart), rollStart: move(schedule.rollStart),
    finalProofHours: schedule.finalProofHours + by / 3600000, totalRTHours: schedule.totalRTHours + by / 3600000,
    coldExitConflict: null, availabilityActions: actions, availabilityConflicts: findAvailabilityConflicts(actions, blocks) };
}
const withLaterExit = (s: ScheduleResult, exit: number, out: number): ScheduleResult => {
  const late = <T extends Date | null | undefined>(d: T): T => (d && +d >= exit ? new Date(+d + out) : d) as T, h = out / 3600000, oven = new Set(['preheat', 'poach', 'roll', 'bake']);
  return { ...s, coldRetardEnd: late(s.coldRetardEnd), coldRetard1End: late(s.coldRetard1End), coldRetard2End: late(s.coldRetard2End), divideBallTime: late(s.divideBallTime),
    rtWarmupStart: late(s.rtWarmupStart), rtWarmupEnd: late(s.rtWarmupEnd), finalProofStart: late(s.finalProofStart),
    coldRetardHours: s.coldRetardHours + h, totalColdHours: s.totalColdHours + h, totalRTHours: s.totalRTHours - h, finalProofHours: s.finalProofHours - h,
    availabilityActions: s.availabilityActions?.map(a => oven.has(a.id) || +a.at < exit ? a : { ...a, at: new Date(+a.at + out), ...(a.end ? { end: new Date(+a.end + out) } : {}) }) };
};
const withChillBack = (chill: { from: number; to: number } | undefined, s: ScheduleResult): ScheduleResult => {
  if (!chill || !(chill.to > chill.from)) return s;
  const hours = (chill.to - chill.from) / 3600000;
  return { ...s, chill, totalColdHours: s.totalColdHours + hours, totalRTHours: Math.max(0, s.totalRTHours - hours), finalProofHours: Math.max(0, s.finalProofHours - hours) };
};
/** Bounds of an entered yeast's fit: half to twice the engine's room-temperature phases. */
export const RT_SCALE_MIN = 0.5, RT_SCALE_MAX = 2;
/** A proof fit (round 13) lengthens the time out of the fridge alone, up to three times the style's and within the
 * balls' maximum (ballTimeOut: twice the fermentation of their time out, never more than BALL_PROOF_MAX_H). */
export const PROOF_SCALE_MAX = 3;
/** The absolute ceiling of balls' time out of the fridge (round 59): the Pizza Napoletana TSG specification (Regulation
 * (EU) No 97/2010, annex: "a second rising phase lasting four to six hours", balls never chilled, at 25 °C) is the
 * longest published rise of shaped balls; a chilled ball's own maximum (ballTimeOut) is usually shorter. Modernist
 * Pizza tempers cold-proofed balls about 2 h; the AVPN disciplinare (2022, 2024) leaves the ball rise "di durata
 * variabile". */
export const BALL_PROOF_MAX_H = 6;
/** The Neapolitan styles (the TSG's and AVPN's subject): the proof fit is offered only for them. New York has a ball time
 * out too (round 106) but no source for a longer rise of its balls, so an entered amount scales its time out within the
 * balls' own minimum and maximum only. */
export const BALL_PROOF_STYLES = new Set(['neapolitan', 'contemporary']);
/** A baker-entered yeast amount timed on a room-temperature plan (round 9, bug I): no fridge, the bulk takes
 * the window (`enteredYeastTiming` with `roomPlans`, when the fridge cannot absorb the amount). */
export const ROOM_PLAN = { rtScale: 1, room: true } as const;
/** The longest room-temperature plan an entered amount is timed on: the Neapolitan disciplinare's 8–24 h at room
 * temperature (AVPN); beyond it a dough takes the fridge. */
export const ROOM_PLAN_MAX_H = 24;
/** Whether a commercial style may be planned without its fridge for an entered amount: it has a cold retard
 * to drop and none is required (enriched doughs keep theirs); levain has its own solver. */
export function roomPlanAllowed(styleKey: string): boolean {
  const ferm = STYLE_FERM_DEFAULTS[styleKey];
  return !!ferm && ferm.coldH > 0 && !ferm.coldHRequired && !REQUIRED_COLD_MIN_HOURS[styleKey] && !isLevainStyle(styleKey);
}
const isRoomShape = (shape: PlanShape | undefined): boolean => typeof shape === 'object' && !!shape && shape.room === true;

/** Round 27 (T1): the optional overnight cold (hours) of a room-temperature style (roman, pan): its `optionalColdH`
 *  when the baker has busy times and the mix-to-bake window is longer than the style's room plan (rtH + its plateau,
 *  the readiness window's own limit), else 0. */
export function overnightColdH(styleKey: string, busy: boolean, windowH: number, isSourdough = false): number {
  // Round 54: the plan-shape table's 'optionalCold' row (app/utils/planShapes.ts).
  return optionalColdHours({ styleKey, ferm: STYLE_FERM_DEFAULTS[styleKey], kitchenTemp: 0, isSourdough, busy, windowH });
}

/** Round 53 (owner): a levain dough mixed and baked the same day, all at room temperature, no fridge, as a FALLBACK in a
 *  hot kitchen: only where no plan with the style's cold fits the requested bake (the picker's last pass), from
 *  SAME_DAY_LEVAIN_MIN_C. Sources: The Perfect Loaf, same-day sourdough ("mix in the morning, and you bake in the late
 *  afternoon", dough at 26 °C, bulk 3.5 h, proof 2–4 h on the counter) and dough temperature (28–32 °C: "fermentation
 *  can move twice as fast"); Weekend Bakery (bulk 26 °C 3.5–4.5 h, 28 °C 3–3.5 h, 30 °C 2–3 h; room proof 26 °C 1–2 h,
 *  28 °C+ 45 min–1.5 h: "works well when you want to bake the same day"); The Sourdough Journey (26–28 °C "warm bulk");
 *  Hamelman's Vermont Sourdough (bulk 2.5 h, proof 2–2.5 h at room temperature, the retard optional). The bulk is the
 *  engine's own (sourdoughBulkH × starterBulkFactor, within those ranges); the levain % stays referenceStarterPct(T).
 *  The threshold and the condition are the plan-shape table's 'sameDayLevain' row (app/utils/planShapes.ts). */
/** Whether a levain style may take the same-day room plan in this kitchen: a levain style with a cold retard to drop. */
export function sameDayLevainAllowed(styleKey: string | null | undefined, kitchenTemp: number): boolean {
  return !!styleKey && shapeAllowed('sameDayLevain', { styleKey, ferm: STYLE_FERM_DEFAULTS[styleKey], kitchenTemp, isSourdough: true, levainStyle: isLevainStyle(styleKey) });
}
/** The same-day plan's shaped proof, hours from the end of shaping to the bake (it goes on while the oven heats):
 *  26–27 °C 1–2 h, from 28 °C 45 min–1.5 h (Weekend Bakery), planned at the middle. */
export function sameDayProofBandH(kitchenTemp: number): { min: number; mid: number; max: number } {
  return kitchenTemp >= 28 ? { min: 0.75, mid: 1.25, max: 1.5 } : { min: 1, mid: 1.5, max: 2 };
}
/** Hours from the mix to the bake of a same-day levain plan (the mix, the bulk, shaping, the proof band, never shorter
 *  than the preheat), or null where the style or kitchen takes no such plan. */
export function sameDayLevainWindowH(styleKey: string | null | undefined, kitchenTemp: number, starterFactor: number, preheatMin: number,
  mixerType: MixerType = 'hand', numItems?: number, mixingBatches = 1): { min: number; mid: number; max: number } | null {
  if (!styleKey || !sameDayLevainAllowed(styleKey, kitchenTemp)) return null;
  const batches = Number.isFinite(mixingBatches) ? Math.max(1, Math.min(100, Math.floor(mixingBatches))) : 1;
  const lead = mixWindowMinFor(mixerType, styleKey, batches) / 60
    + sourdoughBulkH(styleKey, kitchenTemp) * starterFactor + divisionMinutesFor(numItems) / 60;
  const band = sameDayProofBandH(kitchenTemp);
  const lo = Math.max(band.min, preheatMin / 60), hi = Math.max(band.max, lo);
  return { min: lead + lo, mid: lead + Math.min(hi, Math.max(lo, band.mid)), max: lead + hi };
}

function buildSchedulePhases(
  startTime: Date,
  eatTime: Date,
  availabilityBlocks: AvailabilityBlock[],
  kitchenTemp: number,
  preheatMin: number,
  mixerType: MixerType = 'hand',
  styleKey: string = 'neapolitan',
  mixingBatches = 1,
  numItems?: number,
  isSourdough = false,
  starterFactor = 1,
  fromFridge = false,
  planShape?: PlanShape,
  proofMode: FinalProofMode = 'style',
  hotPlan: HotPlan = 'engine',
  /** Round 59: read the balls' time out (ballTimeOut); false builds the plan with the generic bounds. */
  ballRule: boolean | 'apply' = true,
  /** Round 113: minutes of the divide-and-shape step (buildSchedule passes the style's own). */
  divisionMin = divisionMinutesFor(numItems),
): ScheduleResult {
  // Round 59: the balls' time out acts only on a plan whose shaped balls take a fridge spell. A plan the generic bounds
  // build without one (room temperature, the bulk chilled before shaping, a short spell rewritten) stays exactly that.
  // The ball plan carries the generic plan's room time (`genericRTHours`): the one-trip ladder's 'bulkCold' rung is
  // judged against it, since the shorter time out of the balls is not room time the bulk-chilled plan should beat.
  if (ballRule === true && ballTimeOut(styleKey, kitchenTemp, isSourdough)) {
    const args = [startTime, eatTime, availabilityBlocks, kitchenTemp, preheatMin, mixerType, styleKey,
      mixingBatches, numItems, isSourdough, starterFactor, fromFridge, planShape, proofMode, hotPlan] as const;
    const generic = buildSchedulePhases(...args, false, divisionMin);
    if (!generic.coldRetard2Start) return generic;
    const ball = buildSchedulePhases(...args, 'apply', divisionMin);
    ball.genericRTHours = generic.totalRTHours;
    return ball;
  }
  // A number is Bake again's fridge-exit lead; an object is a baker-entered yeast's fit, which sizes the
  // room-temperature phases of a commercial dough (rtScale) so the fridge absorbs the difference.
  const exitLeadMin = typeof planShape === 'number' ? planShape : undefined;
  const proofFit = typeof planShape === 'object' && !!planShape && planShape.proof === true && !isSourdough;
  const rtScale = typeof planShape === 'object' && planShape && !isSourdough && Number.isFinite(planShape.rtScale)
    ? proofFit ? Math.max(1, Math.min(PROOF_SCALE_MAX, planShape.rtScale)) : Math.max(RT_SCALE_MIN, Math.min(RT_SCALE_MAX, planShape.rtScale)) : 1;
  const bakeTime = new Date(eatTime.getTime() - preheatMin * 60000);
  // Elapsed mixing time is style-dependent (Modernist publishes it per style);
  // see kneadMinFor in data.ts. This drives WHEN bulk fermentation starts and
  // how long the Timeline's mixing block runs.
  //
  // It deliberately does NOT drive friction. mixerFrictionRiseC still uses the
  // mixer's flat kneadMin, because the rise is not proportional to elapsed
  // time across styles: al taglio runs ~20 min yet must come off the mixer
  // below 24 C from 21 C water — under 3 C of rise — because most of that time
  // is low speed either side of a 30 min autolyse, while Neapolitan's 11 min
  // to full development is a measured 6 C. One measured point and one
  // published constraint cannot calibrate a speed-weighted model, so water
  // temperature and ice are left exactly as they were.
  // The autolyse sits BETWEEN the initial and the final mix, so the window
  // from Start Dough to the beginning of bulk is mix + rest + mix. Both the
  // Timeline and the Bake Guide derive the mix start by subtracting
  // mixingDurationH from bulkFermStart, so folding it in here keeps all three
  // agreed — they disagreed once before, see the note at BakeGuide ~896.
  // Round 70 (2): with several batches each slot adds the changeover (`batchSlotMin`), so the rise starts after the last.
  const mixWindowMin = mixWindowMinFor(mixerType, styleKey, mixingBatches);
  // Preserve the exact preparation window; rounding bulk backwards silently
  // removes kneading and makes consumers infer a different mix start.
  const fermStart = new Date(startTime.getTime() + mixWindowMin * 60000);
  const mixingDurationH = mixWindowMin / 60;
  const preheatH = preheatMin / 60;

  const r15  = (d: Date) => roundTo15(d) as Date;
  const r15n = (d: Date | null) => roundTo15(d);

  function pushOutOfBlockers(t: Date, bks: AvailabilityBlock[]): Date {
    let result = new Date(t);
    let changed = true;
    let safety = 0;
    while (changed && safety++ < 10) {
      changed = false;
      for (const b of bks) {
        if (result >= b.from && result < b.to) {
          result = new Date(b.to);
          changed = true;
          break;
        }
      }
    }
    return result;
  }

  const totalWindowH = (eatTime.getTime() - startTime.getTime()) / 3600000;
  const restH = restRtMinutes(kitchenTemp) / 60;
  // maxFinalH computed after hasColdRetard is known — see below

  // ── Style-aware cold retard model ────────────────────────────
  const styleFerm = STYLE_FERM_DEFAULTS[styleKey] ?? { coldH: 0 };
  // Round 27 (T1): a room-temperature style's optional overnight cold, only with busy times and a window longer than
  // its room plan (overnightColdH); otherwise the style's own coldH, as before.
  const preferredColdH = styleFerm.coldH || overnightColdH(styleKey, availabilityBlocks.length > 0, (eatTime.getTime() - startTime.getTime()) / 3600000, isSourdough);
  const coldHRequired = styleFerm.coldHRequired === true;

  const isTropical = kitchenTemp >= 28;
  const isVeryHot  = kitchenTemp >= 30;

  // RT minimums (climate-aware)
  const minBulkRT  = isTropical ? 0.5 : 1.5;
  const minFinalRT = 1.0;
  const minTotalRT = minBulkRT + minFinalRT;
  // Round 28 (H3): a focaccia out of the fridge proofs in its tray at least TRAY_PROOF_AFTER_COLD_H before the bake
  // (Alexandra Stafford, overnight refrigerator focaccia: "Don't touch the dough again for 2 to 4 hours" after the
  // fridge; King Arthur's big and bubbly focaccia likewise rises in the pan after its cold rest). Other styles: none.
  // A tropical kitchen (≥ 28 °C) proofs faster: its plans keep the engine's warm-up and shortest proof.
  const minOutAfterColdMs = trayProofAfterColdMs({ styleKey, ferm: STYLE_FERM_DEFAULTS[styleKey], kitchenTemp, isSourdough });

  // CT maximization model
  let coldH: number;
  if (preferredColdH === 0) {
    coldH = 0;
  } else if (coldHRequired && isTropical) {
    // Never reduce below preferred for enriched doughs in tropical kitchens
    coldH = preferredColdH;
  } else if (totalWindowH >= preferredColdH + minTotalRT) {
    coldH = preferredColdH;
  } else if (totalWindowH > minTotalRT) {
    coldH = totalWindowH - minTotalRT;
  } else {
    coldH = 0;
  }

  const hasColdRetard = coldH > 0;
  const baseMaxFinalH = proofMode === 'generic' ? maxFinalProofHours(kitchenTemp, hasColdRetard)
    : styleMaxFinalProofHours(styleKey, kitchenTemp, hasColdRetard, isSourdough, preheatH);
  // An entered yeast's fit scales the final proof (never below the 1 h minimum, at most 2 h longer). A proof fit
  // (`proof`, round 13) puts the extra room time of less yeast in the final proof alone, up to 3×: the bulk keeps its
  // length, so its folds and the fridge entry stay where the calculated plan has them (B3's 0.1 % at 22 °C kneads
  // at the calculated 8:30pm and comes out of the fridge earlier the next day).
  // The proof fit's room time after the fridge (warm-up, final proof, the preheat the balls wait through) stays within
  // BALL_PROOF_MAX_H, the published second rising of Neapolitan balls (EU TSG 97/2010: 4–6 h at room temperature).
  const ballRoomCapH = Math.floor((BALL_PROOF_MAX_H - (kitchenTemp >= 30 ? 0.5 : 0.75) - preheatMin / 60) * 4) / 4;
  const maxFinalH = rtScale === 1 ? baseMaxFinalH
    : Math.max(1, proofFit ? Math.max(baseMaxFinalH, Math.min(ballRoomCapH, Math.round(baseMaxFinalH * rtScale * 4) / 4)) : Math.min(baseMaxFinalH + 2, Math.round(baseMaxFinalH * rtScale * 4) / 4));

  // Schedule note (first match wins)
  let scheduleNote: string | null = null;
  if (coldHRequired && isTropical) {
    scheduleNote = `Enriched dough needs the fridge at ${kitchenTemp}°C — cold retard locked in.`;
  } else if (hasColdRetard && coldH < preferredColdH) {
    scheduleNote = `Cold retard shortened to ${formatHoursSchedule(coldH)} to fit your window — flavour will still develop.`;
  } else if (!hasColdRetard && preferredColdH > 0) {
    scheduleNote = `Working within your window — pure room temperature fermentation.`;
  } else if (isTropical && !hasColdRetard) {
    scheduleNote = `Tropical kitchen — fermentation times adjusted for your climate.`;
  }

  // Warm-up and final proof durations (temp-aware)
  const rtWarmupH = isVeryHot ? 0.5 : 0.75; // 30min at ≥30°C, 45min at 28-29°C
  // Round 59 (owner): cold-proofed balls of a style with a ball time out (ballTimeOut) leave the fridge that long before
  // the bake (an entered amount's fit scales it within the balls' minimum and maximum; a proof fit only lengthens it), and
  // may come out as late as the minimum where busy times push the exit; their warm-up is the core's way to 13 °C. Only
  // the shaped spell's exit reads it (the bulk chilled before shaping keeps the generic bounds).
  const ballOut = ballRule ? ballTimeOut(styleKey, kitchenTemp, isSourdough) : null;
  const ballMinH = ballOut ? Math.max(ballOut.minH, preheatH) : 0;
  const ballOutH = !ballOut ? null : Math.max(ballMinH, rtScale === 1 ? ballOut.targetH
    : proofFit ? Math.max(ballOut.targetH, Math.min(ballOut.maxH, Math.round(ballOut.targetH * rtScale * 4) / 4))
    : Math.max(ballOut.minH, Math.min(ballOut.maxH, Math.round(ballOut.targetH * rtScale * 4) / 4)));

  // Initial bulk at RT (temp-aware)
  // Native levain styles carry a five-hour reference bulk at 22 °C. Keep
  // that independent of the commercial dough minimum. This temperature
  // adjustment is a planning estimate; the protocol still uses rise cues.
  // A baker-chosen starter % scales this bulk (starterBulkFactor, 1 by default).
  const commercialBulkH = cutBulkH ?? commercialFirstRiseH(kitchenTemp);
  const initialBulkH = isSourdough
    ? sourdoughBulkH(styleKey, kitchenTemp) * starterFactor
    : rtScale === 1 || proofFit ? commercialBulkH : Math.max(0.5, Math.round(commercialBulkH * rtScale * 4) / 4);

  const minCold1H = isTropical ? 2 : 4;
  const minCold2H = 2;
  const divideH = divisionMin / 60;
  const minTwoPhaseWindow = initialBulkH + minCold1H + divideH + minCold2H + minFinalRT + preheatH;
  // 'styleRoom' keeps a plan at room temperature; 'styleBulk' keeps the cold before shaping (buildSchedule).
  // Hot kitchen, one fridge spell (buildSchedule's hot ladder): 'shapeFirst' shapes at the end of the
  // warm bulk and the balls take the whole cold; 'bulkCold' keeps the cold before shaping.
  const shapeFirst = hotPlan === 'shapeFirst';
  const isTwoPhase = hasColdRetard && totalWindowH >= minTwoPhaseWindow
    && proofMode !== 'styleRoom' && proofMode !== 'styleBulk' && !SHAPE_TRAITS[hotPlan].noShapedSpell;

  // Filter blocks overlapping the fermentation window [fermStart, bakeTime)
  const relevantBlocks = availabilityBlocks
    .filter(b => b.from < bakeTime && b.to > fermStart)
    .sort((a, b) => a.from.getTime() - b.from.getTime());

  // A fridge spell that covers unavailable time is how the plan bridges it.
  const bridgesUnavailable = (from: Date, to: Date) => relevantBlocks.some(b => b.from < to && b.to > from);

  // Keep a physically ordered fallback when a short window cannot fit a cold
  // phase plus the required room-temperature proof. A duration clamp alone
  // would leave the proof timestamp after bake while reporting zero hours.
  const pureRoomTemperatureFallback = (note: string): ScheduleResult => {
    const displayFermStart = fermStart.getTime() > bakeTime.getTime() ? bakeTime : fermStart;
    const totalH = Math.max(0, (bakeTime.getTime() - displayFermStart.getTime()) / 3600000);
    const rtFinalMaxH = proofMode === 'generic' ? maxFinalProofHours(kitchenTemp, false)
      : styleMaxFinalProofHours(styleKey, kitchenTemp, false, isSourdough, preheatH);
    // The final proof never takes the whole window: in a cool kitchen its cap (5 h)
    // exceeded a short plan and left the dough no first rise before shaping.
    const finalProofH = Math.min(rtFinalMaxH, totalH > minTotalRT ? totalH - minBulkRT : totalH);
    const finalProofStart = new Date(Math.min(
      bakeTime.getTime(),
      displayFermStart.getTime() + Math.max(0, totalH - finalProofH) * 3600000,
    ));
    const divideBallTime = new Date(Math.min(
      bakeTime.getTime(),
      pushOutOfBlockers(finalProofStart, relevantBlocks).getTime(),
    ));
    return accountScheduleTime({
      mixingDurationH,
      bulkFermStart: displayFermStart,
      bulkFermHours: Math.max(0, (finalProofStart.getTime() - displayFermStart.getTime()) / 3600000),
      coldRetardStart: null,
      coldRetardEnd: null,
      coldRetardHours: 0,
      finalProofStart: new Date(Math.max(+displayFermStart, +r15(finalProofStart))),
      finalProofHours: finalProofH,
      restRtHours: 0,
      preheatStart: new Date(bakeTime),
      bakeStart: new Date(eatTime),
      totalRTHours: totalH,
      totalColdHours: 0,
      wasAutoAdjusted: false,
      kitchenTemp,
      coldRetard1Start: null,
      coldRetard1End: null,
      coldRetard2Start: null,
      coldRetard2End: null,
      divideBallTime: new Date(Math.max(+displayFermStart, +r15(divideBallTime))),
      rtWarmupStart: null,
      rtWarmupEnd: null,
      bulkConflict: null,
      coldExitConflict: null,
      scheduleNote: note,
    });
  };

  // Round 53: the same-day levain plan (sameDayLevainWindowH): the engine's warm bulk, shaping at its end, the shaped
  // dough proofs at room temperature to the bake; no fridge. A proof outside its band is not a valid plan.
  if (hotPlan === 'sameDay' && isSourdough) {
    const band = sameDayProofBandH(kitchenTemp);
    const lo = Math.max(band.min, preheatH), hi = Math.max(band.max, lo);
    const divideBallTime = new Date(Math.min(+bakeTime, Math.max(+fermStart, +r15(new Date(+fermStart + initialBulkH * 3600000)))));
    const finalProofStart = new Date(Math.min(+bakeTime, +divideBallTime + divideH * 3600000));
    const proofToBakeH = (+eatTime - +finalProofStart) / 3600000;
    const sameDay = accountScheduleTime({
      mixingDurationH,
      bulkFermStart: fermStart,
      bulkFermHours: 0,
      coldRetardStart: null,
      coldRetardEnd: null,
      coldRetardHours: 0,
      finalProofStart,
      finalProofHours: 0,
      restRtHours: 0,
      preheatStart: new Date(bakeTime),
      bakeStart: new Date(eatTime),
      totalRTHours: 0,
      totalColdHours: 0,
      wasAutoAdjusted: false,
      kitchenTemp,
      coldRetard1Start: null,
      coldRetard1End: null,
      coldRetard2Start: null,
      coldRetard2End: null,
      divideBallTime,
      rtWarmupStart: null,
      rtWarmupEnd: null,
      bulkConflict: null,
      coldExitConflict: null,
      scheduleNote: 'Same day, no fridge: your warm kitchen does the work.',
    });
    sameDay.sameDayRoom = true;
    // The bulk is never cut short to fit (shaping at its end), nor the proof outside its band.
    if (+divideBallTime < +fermStart + initialBulkH * 3600000 - 8 * 60000 || proofToBakeH < lo - 0.13 || proofToBakeH > hi + 0.13) sameDay.preparationInvalid = true;
    return sameDay;
  }

  // ── TWO-PHASE: Tropical AND cold retard AND window >= 16h ────
  if (isTwoPhase) {
    // Bulk fermentation is passive except for the guide's scheduled folds.
    // Preserve its modeled duration; canonical actions below check folds and
    // fridge entry, and the fixed-bake solver moves mixing when required.
    const bulkConflict: ScheduleResult['bulkConflict'] = null;
    const actualBulkH = initialBulkH;
    const coldRetard1Start = new Date(fermStart.getTime() + actualBulkH * 3600000);

    const earliestDivide = shapeFirst ? new Date(Math.ceil(+coldRetard1Start / 900000) * 900000)
      : new Date(coldRetard1Start.getTime() + minCold1H * 3600000);
    const latestDivide   = new Date(bakeTime.getTime() - (minCold2H + minFinalRT + preheatH) * 3600000);
    // Rule E1: shaping (long) must end by a busy time's start; the balls go into the fridge (quick) at its end,
    // which may be that start.
    const divideIsBlocked = (t: Date) => actionConflicts({ id: 'divide', at: t, end: new Date(+t + divideH * 3600000) }, relevantBlocks)
      || isTimeBlocked(+t + divideH * 3600000, relevantBlocks, true);
    // Cold time may be spent in portions for these developed pizza doughs.
    // Modernist Pizza Kitchen Manual pp.17,24,41 supports balling before cold
    // proof. Keep the existing bulk/folds and total cold budget. The 15-minute
    // floor separates the two fridge actions; it is not a maturation minimum.
    const flexibleColdSplit = ['neapolitan', 'contemporary', 'newyork', 'pizza_romana'].includes(styleKey);
    const searchDivideFrom = !shapeFirst && relevantBlocks.length && flexibleColdSplit && (shapeFirstFree || divideIsBlocked(r15(earliestDivide)))
      ? new Date(+coldRetard1Start + 15 * 60000) : earliestDivide;
    let divideBallTime: Date = earliestDivide;
    let availableDivide: Date | null = null;
    let constrainedExit: Date | null = null;
    const naturalExit = ballOutH !== null ? r15(new Date(+eatTime - ballOutH * 3600000)) : r15(new Date(+bakeTime - (rtWarmupH + maxFinalH) * 3600000));
    // The shortest warm-up (shortWarmupOption, a bake the baker chose so): the final proof
    // may run while the oven heats, so the exit is bounded by the warm-up before preheat and
    // the shortest final proof before the bake (round 6, Thomas: out at 19:00 after work).
    const shortWarmup = availabilityBlocks.some(block => block.shortWarmup === +eatTime);
    const maxExit = ballOutH !== null ? +eatTime - ballMinH * 3600000 : shortWarmup
      ? Math.min(+bakeTime - rtWarmupH * 3600000, +eatTime - (rtWarmupH + minFinalRT) * 3600000)
      : +bakeTime - (rtWarmupH + minFinalRT) * 3600000;
    // The first free exit from minExit: within a focaccia's tray proof when one is free (round 28, H3), else, as
    // before, any up to the shortest proof (work until 18:00 and dinner at 19:30 keep their 18:00 exit).
    const freeExit = (minExit: number): Date | null => {
      const tray = minOutAfterColdMs && !shortWarmup ? Math.min(maxExit, +eatTime - minOutAfterColdMs) : maxExit;
      for (const bound of tray < maxExit ? [tray, maxExit] : [maxExit])
        for (let at = Math.ceil(minExit / 900000) * 900000; at <= bound; at += 900000)
          if (!isTimeBlocked(at, relevantBlocks, true)) return new Date(at);
      return null;
    };
    if (searchDivideFrom.getTime() <= latestDivide.getTime()) {
      // With constraints, scan the actual quarter-hour timestamps returned below.
      // Shape and the second cold exit are one choice: a clear shaping slot is
      // not useful if it removes the minimum second cold or final proof.
      let scan = relevantBlocks.length ? new Date(Math.ceil(+searchDivideFrom / 900000) * 900000) : new Date(earliestDivide);
      while (scan.getTime() <= latestDivide.getTime()) {
        if (!divideIsBlocked(scan)) {
          // Retain this repair even if the final warming exit cannot fit.
          // A later conflict must not force shaping back into blocked hours.
          if (+scan + (divideH + minCold2H) * 3600000 <= +naturalExit) availableDivide ??= new Date(scan);
          if (!relevantBlocks.length) { divideBallTime = scan; break; }
          const minExit = Math.max(+naturalExit, +scan + (divideH + minCold2H) * 3600000);
          constrainedExit = freeExit(minExit);
          if (constrainedExit) { divideBallTime = scan; break; }
        }
        if (shapeFirst) break;   // shaping stays at the end of the bulk; a busy slot fails the plan upstream
        scan = new Date(scan.getTime() + 15 * 60000);
      }
    }
    // Shaping falls in unavailable time all the way to the latest useful moment
    // (an evening mix for a breakfast bake): shape earlier instead, before the
    // block, with a shorter first cold spell. Two hours chill the dough enough
    // to shape (one in a tropical kitchen); the shaped loaves then spend the
    // block in the fridge and the total cold time is unchanged or longer.
    if (!availableDivide && !constrainedExit && relevantBlocks.length && !shapeFirst) {
      const shortestCold1H = isTropical ? 1 : 2;
      for (let scan = new Date(Math.floor((+earliestDivide - 900000) / 900000) * 900000);
        +scan >= +coldRetard1Start + shortestCold1H * 3600000; scan = new Date(+scan - 900000)) {
        if (divideIsBlocked(scan)) continue;
        const minExit = Math.max(+naturalExit, +scan + (divideH + minCold2H) * 3600000);
        constrainedExit = freeExit(minExit);
        availableDivide = new Date(scan);
        divideBallTime = new Date(scan);
        break;
      }
      // Still no slot, and the loaf proofs shaped in the fridge and bakes from it:
      // shape at the end of bulk, with no bulk cold (bulk → shape → overnight cold
      // proof, the after-work levain plan: 17 Nov 2026 review). The shaped loaf
      // spends the block in the fridge; the cold spell becomes one, not shorter.
      const bulkEnd = new Date(Math.ceil(+coldRetard1Start / 900000) * 900000);
      if (!availableDivide && fromFridge && +bulkEnd + (divideH + minCold2H) * 3600000 <= +bakeTime && !divideIsBlocked(bulkEnd)) {
        availableDivide = new Date(bulkEnd);
        divideBallTime = new Date(bulkEnd);
      }
    }
    if (!constrainedExit && availableDivide) divideBallTime = availableDivide;
    const coldRetard1End = divideBallTime;

    const divideBallDurationH = divideH;

    // Phase 2 starts after divide & ball
    const coldRetard2Start = new Date(+r15(divideBallTime) + divideBallDurationH * 3600000);

    // Passive cold can overlap unavailable time. Only the joint action scan
    // above may move this exit; it preserves both cold phases and final proof.
    let coldRetard2End = constrainedExit ?? (ballOutH !== null ? new Date(naturalExit) : new Date(bakeTime.getTime() - rtWarmupH * 3600000 - maxFinalH * 3600000));
    const plannedExit = +coldRetard2End;
    // Where the exit may sit: after the shortest second cold spell, no later than the
    // shortest warm-up and final proof before the oven (maxExit), never earlier than the
    // longest final proof (naturalExit). Quarter-hour grid, blocker edges exclusive.
    const exitFits = (ms: number) => ms % 900000 === 0 && ms >= +naturalExit && ms <= maxExit
      && ms >= +coldRetard2Start + minCold2H * 3600000;
    // A bake planned again with the same kitchen keeps the time its dough spent out of the
    // fridge before the oven (18 Nov 2026 retention round 4, Thomas: one hour later, out at
    // 8:00 instead of 7:00 with the same 3 h, not a 4 h proof). Only when that exit is free:
    // the cold spell absorbs the later bake. Without a previous plan nothing changes.
    if (exitLeadMin !== undefined && Number.isFinite(exitLeadMin) && exitLeadMin > 0
      && (constrainedExit || !relevantBlocks.length) && !fromFridge) {
      const kept = Math.round((+eatTime - exitLeadMin * 60000) / 900000) * 900000;
      // Round 59: balls with a time out keep last time's lead anywhere within their minimum and maximum time out.
      const leadFits = (ms: number) => ballOut
        ? ms % 900000 === 0 && ms >= +eatTime - ballOut.maxH * 3600000 && ms <= maxExit && ms >= +coldRetard2Start + minCold2H * 3600000
        : exitFits(ms);
      if (leadFits(kept) && !isTimeBlocked(kept, relevantBlocks, true)) coldRetard2End = new Date(kept);
    }
    // The exit still falls in busy time (no free quarter between the longest and the
    // shortest final proof). An exit the baker already arranged for this very bake is kept
    // as it was (an existing bake is never re-timed); a new plan proposes the LATEST
    // workable exit, nearest the end of the busy time (18 Nov 2026 retention round 4:
    // 6:45 after a night ending at 7:00 for a 9:15 bake, not 4:15).
    // Only a plan that already has a real shaped cold spell: a window too short for one keeps its own handling.
    if (!constrainedExit && relevantBlocks.length && isTimeBlocked(coldRetard2End, relevantBlocks, true)
      && plannedExit >= +coldRetard2Start + minCold2H * 3600000) {
      const arranged = availabilityBlocks.map(block => block.fridgeRemoval)
        .find(removal => removal && removal.bake === +eatTime && Number.isFinite(removal.at));
      let free: number | null = null;
      for (let at = Math.ceil(+naturalExit / 900000) * 900000; at <= maxExit; at += 900000) {
        if (exitFits(at) && !isTimeBlocked(at, relevantBlocks, true)) { free = at; break; }
      }
      const latest = Math.floor(maxExit / 900000) * 900000;
      if (arranged && arranged.at % 900000 === 0 && arranged.at >= +coldRetard2Start + minCold2H * 3600000 && arranged.at <= maxExit) coldRetard2End = new Date(arranged.at);
      else if (free !== null) coldRetard2End = new Date(free);
      else if (exitFits(latest)) coldRetard2End = new Date(latest);
    }
    const wasAutoAdjusted = +r15(divideBallTime) !== +r15(earliestDivide) || (constrainedExit != null && +constrainedExit !== +naturalExit)
      || +coldRetard2End !== plannedExit;

    // Safety: phase 2 end must not precede start
    if (coldRetard2End.getTime() < coldRetard2Start.getTime()) {
      coldRetard2End = new Date(coldRetard2Start.getTime());
    }

    // Bake straight from the fridge (lean shaped loaves): the cold proof runs
    // until the oven heats, and the preheat is the loaves' only warm time.
    const straightFromFridge = fromFridge && +bakeTime - +coldRetard2Start >= minCold2H * 3600000;
    if (straightFromFridge) coldRetard2End = new Date(bakeTime);

    const rtWarmupStart = straightFromFridge ? null : coldRetard2End;
    const rtWarmupEnd = straightFromFridge ? null : ballOut
      ? new Date(Math.max(+coldRetard2End, Math.min(+coldRetard2End + ballOut.warmH * 3600000, +bakeTime)))
      : new Date(coldRetard2End.getTime() + rtWarmupH * 3600000);

    if (rtWarmupEnd && rtWarmupEnd.getTime() > bakeTime.getTime()) {
      return pureRoomTemperatureFallback(
        'Not enough time for the planned cold phases — room-temperature timing shown; bake later for the full plan.',
      );
    }

    const finalProofStart = rtWarmupEnd ?? coldRetard2End;
    const actualFinalProofH = Math.min(
      maxFinalH,
      Math.max(0, (eatTime.getTime() - finalProofStart.getTime()) / 3600000)
    );

    const coldRetard1Hours = Math.max(0,
      (coldRetard1End.getTime() - coldRetard1Start.getTime()) / 3600000
    );
    const coldRetard2Hours = Math.max(0,
      (coldRetard2End.getTime() - coldRetard2Start.getTime()) / 3600000
    );
    const totalColdHours = coldRetard1Hours + coldRetard2Hours;
    // Same rule as the single fridge spell below: two short spells near the
    // minimum window add handling, not cold. (A levain plan's two spells: see the single spell's mark below.)
    if (!coldHRequired && !isTropical && !isSourdough && coldH < preferredColdH
      && !bridgesUnavailable(coldRetard1Start, coldRetard2End) && totalColdHours < SHORT_COLD_SPELL_MAX_H + 0.25) {
      return pureRoomTemperatureFallback('Working within your window — pure room temperature fermentation.');
    }

    // A short shaped cold spell in free time only adds two fridge trips (shape,
    // fridge, out again two hours later). Keep the bulk in the fridge until it
    // would have come out and shape then; the proof that follows is the same.
    // Tropical kitchens keep the shaped cold spell: it holds the dough in range.
    if (!straightFromFridge && !isTropical && coldRetard2Hours > 0 && coldRetard2Hours < SHORT_COLD_SPELL_MAX_H
      && !bridgesUnavailable(coldRetard2Start, coldRetard2End)) {
      const exit = r15(new Date(Math.max(+coldRetard2End, +eatTime - (restH + maxFinalH) * 3600000)));
      const proofFrom = new Date(+exit + restH * 3600000);
      if (+exit > +coldRetard1Start && !isTimeBlocked(exit, relevantBlocks, true) && !divideIsBlocked(exit) && +proofFrom < +bakeTime) {
        const coldHours = (+exit - +r15(coldRetard1Start)) / 3600000;
        const proofH = Math.min(maxFinalH, Math.max(0, (+eatTime - +proofFrom) / 3600000));
        return accountScheduleTime({
          mixingDurationH,
          bulkFermStart: fermStart,
          bulkFermHours: actualBulkH,
          coldRetardStart: r15(coldRetard1Start),
          coldRetardEnd: exit,
          coldRetardHours: coldHours,
          finalProofStart: r15(proofFrom),
          finalProofHours: proofH,
          restRtHours: restH,
          preheatStart: new Date(bakeTime),
          bakeStart: new Date(eatTime),
          totalRTHours: actualBulkH + proofH,
          totalColdHours: coldHours,
          wasAutoAdjusted,
          kitchenTemp,
          coldRetard1Start: r15(coldRetard1Start),
          coldRetard1End: exit,
          coldRetard2Start: null,
          coldRetard2End: null,
          divideBallTime: exit,
          rtWarmupStart: null,
          rtWarmupEnd: null,
          bulkConflict,
          coldExitConflict: null,
          scheduleNote,
        });
      }
    }

    return accountScheduleTime({
      mixingDurationH,
      bulkFermStart: fermStart,
      bulkFermHours: actualBulkH,
      // Backward compat: map to two-phase ends
      coldRetardStart: r15(coldRetard1Start),
      coldRetardEnd: r15(coldRetard2End),
      coldRetardHours: totalColdHours,
      finalProofStart: straightFromFridge ? new Date(bakeTime) : r15(finalProofStart),
      finalProofHours: actualFinalProofH,
      restRtHours: 0,
      preheatStart: new Date(bakeTime),
      bakeStart: new Date(eatTime),
      totalRTHours: actualBulkH + (straightFromFridge ? 0 : rtWarmupH) + actualFinalProofH,
      totalColdHours,
      wasAutoAdjusted,
      kitchenTemp,
      // Two-phase fields
      coldRetard1Start: r15(coldRetard1Start),
      coldRetard1End: r15n(coldRetard1End),
      coldRetard2Start,
      coldRetard2End: straightFromFridge ? new Date(bakeTime) : r15n(coldRetard2End),
      divideBallTime: r15(divideBallTime),
      rtWarmupStart: r15n(rtWarmupStart),
      rtWarmupEnd: r15n(rtWarmupEnd),
      bulkConflict,
      coldExitConflict: null,
      scheduleNote,
    });
  }

  // ── SINGLE PHASE ─────────────────────────────────────────────

  // ── PURE RT: no cold retard for this style ───────────────────
  if (!hasColdRetard || proofMode === 'styleRoom' || hotPlan === 'room') {
    return pureRoomTemperatureFallback(scheduleNote ?? 'Room-temperature fermentation fits this window.');
  }

  // ── SINGLE-PHASE COLD RETARD: style-driven coldH ─────────────
  // Structure: Mix → initial bulk RT → Cold Retard (coldH) → Rest RT → Final Proof → Preheat → Bake
  const INITIAL_BULK_H = initialBulkH;

  // Do not truncate passive bulk when an availability block starts. Fold
  // points and the fridge transfer are checked by canonical availability.
  const bulkConflict: ScheduleResult['bulkConflict'] = null;
  // Round 28 (B2): a levain bulk finished in the fridge at bedtime ('bulkRetard', Simple's ladder, tried last): the
  // room-temperature bulk ends where the first busy time starts (the night, a quick step on its edge, rule E1) when at
  // least BULK_RETARD_MIN_SHARE of it has run, and the bulk goes on slowly in the fridge until shaping (a bulk retard:
  // The Perfect Loaf, "Bulk fermentation retard": end the warm bulk early and refrigerate overnight; Hamelman,
  // Bread, retarding during bulk). Persona 11: mix 7:30pm at 20 °C, into the fridge 11:00pm (was 1:45am).
  const retardBulkH = hotPlan === 'bulkRetard' && isSourdough ? (() => {
    const earliest = +fermStart + INITIAL_BULK_H * BULK_RETARD_MIN_SHARE * 3600000, natural = +fermStart + INITIAL_BULK_H * 3600000;
    // Bedtime: a night busy time (the Nights preset, a baker's own night, or any busy time starting 21:00–24:00).
    const bed = relevantBlocks.filter(b => anyBusyIsBed || bedtimeBlock(b)).map(b => +b.from)
      .filter(from => from >= earliest && from < natural).sort((a, b) => a - b)[0];
    return bed === undefined ? null : (bed - +fermStart) / 3600000;
  })() : null;
  const actualBulkH = retardBulkH ?? INITIAL_BULK_H;

  const coldRetardStart = new Date(fermStart.getTime() + actualBulkH * 3600000);

  // Target cold retard end based on style coldH; clamp to not crowd preheat
  let coldRetardEnd = new Date(coldRetardStart.getTime() + coldH * 3600000);
  const hardMaxColdEnd = new Date(bakeTime.getTime() - (restH + maxFinalH) * 3600000);
  if (coldRetardEnd.getTime() > hardMaxColdEnd.getTime()) {
    coldRetardEnd = new Date(hardMaxColdEnd.getTime());
  }

  // Blocks can extend cold retard end, but not past bakeTime - restH
  let wasAutoAdjusted = false;
  if (relevantBlocks.length > 0) {
    const lastBlockEnd = new Date(Math.max(...relevantBlocks.map(b => b.to.getTime())));
    // A focaccia keeps its tray proof when the dough can come out then (round 28, H3); in busy time, the old exit.
    const plainMaxColdEnd = bakeTime.getTime() - restH * 3600000;
    const trayEnd = minOutAfterColdMs ? Math.min(plainMaxColdEnd, eatTime.getTime() - minOutAfterColdMs) : plainMaxColdEnd;
    const maxColdEnd = new Date(trayEnd < plainMaxColdEnd && Math.min(lastBlockEnd.getTime(), plainMaxColdEnd) > trayEnd
      && isTimeBlocked(trayEnd, relevantBlocks, true) ? plainMaxColdEnd : trayEnd);
    if (lastBlockEnd.getTime() > coldRetardEnd.getTime()) {
      coldRetardEnd = new Date(Math.min(lastBlockEnd.getTime(), maxColdEnd.getTime()));
      wasAutoAdjusted = true;
    }
  }

  // Safety: end must not precede start
  if (coldRetardEnd.getTime() < coldRetardStart.getTime()) {
    coldRetardEnd = new Date(coldRetardStart.getTime());
  }

  if (coldRetardEnd.getTime() + restH * 3600000 > bakeTime.getTime()) {
    return pureRoomTemperatureFallback(
      'Not enough time for the planned cold phase — room-temperature timing shown; bake later for the full plan.',
    );
  }

  // A window near the minimum leaves only a short fridge spell between bulk and
  // shaping (2–4 h). On the engine's thermal trajectory the dough barely cools
  // in that time, so it adds handling and nothing else: ferment at room
  // temperature instead. Kept for tropical kitchens (cold keeps the dough
  // within limits there), required-cold doughs, sourdough (its own solver) and
  // a fridge spell that bridges unavailable time; long windows keep their full cold.
  // A levain plan is marked instead (round 61e, item 4): the plan-shape selection takes its room plan only where the
  // levain bulk and proof still fit and nothing the plan promised is lost (selectPlanShape, 'levainShortCold').
  const shortOneSpell = !coldHRequired && !isTropical && coldH < preferredColdH && !bridgesUnavailable(coldRetardStart, coldRetardEnd)
    && (coldRetardEnd.getTime() - coldRetardStart.getTime()) / 3600000 < SHORT_COLD_SPELL_MAX_H + 0.25;
  if (shortOneSpell && !isSourdough) {
    return pureRoomTemperatureFallback('Working within your window — pure room temperature fermentation.');
  }

  // Did the clamp leave the exit inside a block anyway? With work until 18:00
  // and a bake at 18:00 no exit can clear it — the dough must come out before
  // it bakes. Rule E1: the take-out is a quick step, free on either edge.
  let coldExitConflict: ScheduleResult['coldExitConflict'] = null;
  {
    const exitMs = coldRetardEnd.getTime();
    const hit = relevantBlocks.find(b => busyHit({ id: 'cold-out', at: coldRetardEnd }, +b.from, +b.to));
    if (hit) {
      // Earliest bake whose exit clears the window: the block ends, then the
      // dough still needs its rest and proof. Rounded up to the quarter hour
      // the rest of the app speaks in.
      const raw = hit.to.getTime() + restH * 3600000;
      const q = 15 * 60000;
      coldExitConflict = {
        at: new Date(exitMs),
        blockLabel: hit.label,
        suggestedBake: new Date(Math.ceil(raw / q) * q),
      };
    }
  }

  const actualColdH = Math.max(0,
    (coldRetardEnd.getTime() - coldRetardStart.getTime()) / 3600000
  );

  const finalProofStart = new Date(coldRetardEnd.getTime() + restH * 3600000);
  // Final proof runs to actual bake time (eatTime), not preheat start.
  // Preheat overlaps with the end of final proof — baker starts oven while dough finishes.
  const finalProofH = Math.min(
    maxFinalH,
    Math.max(0, (eatTime.getTime() - finalProofStart.getTime()) / 3600000)
  );

  // Moving shaping beyond the final proof cannot resolve a clash. Keep the
  // viable shaping time so the baker can cover it or choose a later bake.
  const nextAvailableDivision = pushOutOfBlockers(coldRetardEnd, relevantBlocks);
  const divideBallTime = +nextAvailableDivision + divisionMin * 60000 + minFinalRT * 3600000 <= +eatTime
    ? nextAvailableDivision : coldRetardEnd;

  return accountScheduleTime({
    mixingDurationH,
    bulkFermStart: fermStart,
    bulkFermHours: actualBulkH,
    coldRetardStart: r15(coldRetardStart),
    coldRetardEnd: r15(coldRetardEnd),
    coldRetardHours: actualColdH,
    finalProofStart: r15(finalProofStart),
    finalProofHours: finalProofH,
    restRtHours: restH,
    preheatStart: new Date(bakeTime),
    bakeStart: new Date(eatTime),
    totalRTHours: actualBulkH + finalProofH,
    totalColdHours: actualColdH,
    wasAutoAdjusted,
    kitchenTemp,
    coldRetard1Start: r15(coldRetardStart),
    coldRetard1End: r15(coldRetardEnd),
    coldRetard2Start: null,
    coldRetard2End: null,
    divideBallTime: r15(divideBallTime),
    rtWarmupStart: null,
    rtWarmupEnd: null,
    bulkConflict,
    coldExitConflict,
    scheduleNote,
    ...(shortOneSpell && isSourdough ? { shortColdSpell: true } : {}),
  });
}

// ══════════════════════════════════════════
// 4. RECIPE CALCULATOR
// ══════════════════════════════════════════

/** Existing guide budget, shared by the planner and all consumers. */
/** Shared visible proof/relaxation bounds: never overlap division. */
export function finalProofWindow(schedule: ScheduleResult, numItems = 4): { start: Date; end: Date; hours: number } {
  const rawStart = schedule.rtWarmupStart ?? schedule.coldRetardEnd ?? schedule.finalProofStart;
  const divisionEnd = +schedule.divideBallTime + (schedule.divisionMinutes ?? divisionMinutesFor(numItems)) * 60000;
  // Round 26 (H6): with no fridge between the shaping and the proof, the shaped dough rises from the end of the
  // shaping; "Shape 15:00 (15 min) / Apprêt 16:00" left 45 minutes nobody could place. The plan is unchanged.
  const roomGap = !schedule.rtWarmupStart && !schedule.coldRetardEnd && !schedule.coldRetard2End && +rawStart > divisionEnd;
  const start = new Date(roomGap ? divisionEnd : Math.max(+rawStart, divisionEnd));
  const end = schedule.rollStart ?? schedule.poachStart ?? schedule.bakeStart;
  return { start, end, hours: Math.max(0, (+end - +start) / 3600000) };
}

/** Minutes of a style's divide-and-shape step where 15 cannot hold its own steps (round 113, owner 26 Dec 2026): a
 *  baguette is divided, pre-shaped, rested and shaped, and the rest alone is at least 15 minutes (King Arthur, Classic
 *  Baguettes: "15 minutes (or for up to 1 hour)"; The Perfect Loaf, sourdough baguettes: 35). */
/** Round 145 (owner, 1 Jan 2027): the country and sourdough loaves too: pre-shaped, rested 20 minutes (Modernist Bread, hand-mixed
 *  sourdough) to 30 (The Perfect Loaf, weekday sourdough), then shaped. */
const STYLE_DIVISION_MIN: Readonly<Record<string, number>> = { baguette: 30, pain_campagne: 30, pain_levain: 30, pain_complet: 30, pain_au_seigle: 30 };
let usualShaping = false;
/** Runs `fn` with every style's divide-and-shape step at the usual minutes: the automatic plan's search picks the knead
 *  it always picked (round 113: searched with the longer step, 27 of 11,232 swept baguette plans moved to a knead with
 *  one more night step), and buildSchedule then gives that knead the longer step where it costs nothing. */
export function withUsualShaping<T>(fn: () => T): T {
  const previous = usualShaping; usualShaping = true;
  try { return fn(); } finally { usualShaping = previous; }
}
/** Minutes to divide and shape: 15 (a style's own with `styleKey`), and 2 more for each piece after the fourth. */
export function divisionMinutesFor(numItems = 4, styleKey?: string): number {
  return ((styleKey ? STYLE_DIVISION_MIN[styleKey] : undefined) ?? 15) + 2 * Math.max(0, (Number.isFinite(numItems) ? Math.floor(numItems) : 4) - 4);
}


/** Local hour-of-day test for hands-on steps the plan must not newly put at night (22:00–07:00).
 * A step the baker declared that time free for is not counted: they entered their own night (a ' night'
 * block, the sleep preset) and the step falls outside every busy time they entered. */
const NIGHT_FROM_H = 22, NIGHT_TO_H = 7;
function nightActionIds(schedule: ScheduleResult, blocks: AvailabilityBlock[]): Set<string> {
  // The clock night keeps main's test (a step's start); the baker's own busy times read rule E1 (busyHit).
  const ownNight = blocks.some(block => block.label?.endsWith(' night'));
  const free = (action: AvailabilityAction) => ownNight && !blocks.some(block => busyHit(action, +block.from, +block.to));
  return new Set((schedule.availabilityActions ?? [])
    .filter(action => { const h = action.at.getHours(); return (h >= NIGHT_FROM_H || h < NIGHT_TO_H) && !free(action); })
    .map(action => action.id));
}

/** How a plan uses the fridge: the plan-shape table's shapes (app/utils/planShapes.ts, DoughShape). */
type HotPlan = DoughShape;

/** Fridge spells in a plan: the bulk's and the shaped dough's (accountScheduleTime drops a spell under 1 h). */
export function fridgeSpellCount(schedule: ScheduleResult): number {
  return (schedule.coldRetard1Start ? 1 : 0) + (schedule.coldRetard2Start ? 1 : 0)
    || (schedule.coldRetardStart && schedule.totalColdHours > 0 ? 1 : 0);
}

/** The measures the plan-shape selection judges a candidate with (planShapes.ts ShapeJudge). */
function shapeJudge(blocks: AvailabilityBlock[], kitchenTemp: number): ShapeJudge {
  return {
    night: plan => nightActionIds(plan, blocks),
    conflicts: plan => plan.availabilityConflicts?.length ?? 0,
    spells: fridgeSpellCount,
    roomDoseOk: room => doseForHeq(simpleYeastPath(room.totalRTHours, kitchenTemp, 0, 6).heq, 'dough', riseTarget(kitchenTemp)) >= HOT_ROOM_MIN_IDY_PCT,
    mainEdges: mainEdgesActive,
  };
}

/** Speed only: within one search (`run`) the same dough schedule is built once. The key holds every input, the busy
 *  times by identity, and the module's own search settings. */
let scheduleMemo: { plans: Map<string, ScheduleResult>; blocks: Map<AvailabilityBlock[], number> } | null = null;
export function withScheduleMemo<T>(run: () => T): T {
  if (scheduleMemo) return run();
  scheduleMemo = { plans: new Map(), blocks: new Map() };
  try { return run(); } finally { scheduleMemo = null; }
}
/** Build canonical phases, then describe only work with an existing time budget.
 * Which shape the plan takes (no fridge, one trip, two trips, the same-day levain plan, a style's own apprêt, an
 * entered amount's room or one-trip plan) is chosen by the plan-shape table's one selection path (round 54,
 * `selectPlanShape` in app/utils/planShapes.ts); the rules and their sources are the table's rows. */
export function buildSchedule(
  startTime: Date, eatTime: Date, availabilityBlocks: AvailabilityBlock[],
  kitchenTemp: number, preheatMin: number, mixerType: MixerType = 'hand',
  styleKey: string = 'neapolitan', numItems?: number, requestedMixingBatches = 1,
  isSourdough = isLevainStyle(styleKey),
  starterFactor = 1,
  /** Minutes from the final fridge exit to the bake that the previous plan of this bake had
   *  (Bake again); kept when that exit is free. Undefined: the engine's own exit. An object is an
   *  entered yeast's fit (PlanShape). */
  exitLeadMin?: PlanShape,
  /** Which plans may take one fridge trip (PlanLadder): 'hot' the hot-kitchen ladder (default, Custom),
   *  'all' every kitchen (Simple), 'off' the engine's plan shape (a bake under way when it shipped). */
  planLadder: PlanLadder = 'hot',
): ScheduleResult {
  const memo = scheduleMemo;
  if (memo) {
    let id = memo.blocks.get(availabilityBlocks); if (id === undefined) { id = memo.blocks.size; memo.blocks.set(availabilityBlocks, id); }
    const key = [+startTime, +eatTime, id, kitchenTemp, preheatMin, mixerType, styleKey, numItems, requestedMixingBatches, isSourdough, starterFactor, JSON.stringify(exitLeadMin), planLadder,
      shorterProof, cutBulkH, shapeFirstFree, riseFloorH, usualShaping, mainEdgesActive(), styleKey === 'brioche' ? briocheFridgeC : '', eveningShape ? JSON.stringify(eveningShape) : ''].join('|');
    const known = memo.plans.get(key); if (known) return { ...known };
    scheduleMemo = null;
    try { const built = buildSchedule(startTime, eatTime, availabilityBlocks, kitchenTemp, preheatMin, mixerType, styleKey, numItems, requestedMixingBatches, isSourdough, starterFactor, exitLeadMin, planLadder); memo.plans.set(key, built); return { ...built }; } finally { scheduleMemo = memo; }
  }
  if (typeof exitLeadMin === 'object' && exitLeadMin?.held) return withChillBack(exitLeadMin.chill, holdForBake(buildSchedule(startTime, new Date(exitLeadMin.held.bake), availabilityBlocks, kitchenTemp, preheatMin,
    mixerType, styleKey, numItems, requestedMixingBatches, isSourdough, starterFactor, exitLeadMin.held.shape, planLadder), eatTime, availabilityBlocks, exitLeadMin.held.out));
  if (typeof exitLeadMin === 'object' && exitLeadMin?.bed) {
    const plain = () => buildSchedule(startTime, eatTime, availabilityBlocks, kitchenTemp, preheatMin, mixerType, styleKey, numItems, requestedMixingBatches, isSourdough, starterFactor, exitLeadMin.shape, planLadder);
    const was = plain(), clashes = (p: ScheduleResult) => p.availabilityConflicts?.length ?? 0;
    if (!clashes(was) || !(STYLE_FERM_DEFAULTS[styleKey]?.coldH > 0)) return was;
    const better = (p: ScheduleResult) => !p.preparationInvalid && p.totalColdHours > 0 && clashes(p) < clashes(was) && fridgeSpellCount(p) <= Math.max(1, fridgeSpellCount(was));
    if (isSourdough) {
      anyBusyIsBed = true;
      let one: ScheduleResult;
      try { one = buildScheduleOnce(startTime, eatTime, availabilityBlocks, kitchenTemp, preheatMin, mixerType, styleKey, numItems, requestedMixingBatches, true, starterFactor, undefined, 'style', 'bulkRetard', true, divisionMinutesFor(numItems)); } finally { anyBusyIsBed = false; }
      return better(one) ? one : was;
    }
    let best = was;
    const full = commercialFirstRiseH(kitchenTemp);
    for (let h = full - 0.25; h >= full * BULK_RETARD_MIN_SHARE - 1e-9; h -= 0.25) {
      cutBulkH = h;
      try { const cut = plain(); if (better(cut) && clashes(cut) < clashes(best)) best = cut; } finally { cutBulkH = null; }
      if (!clashes(best)) break;
    }
    return best;
  }
  const build = (divisionMin: number) => buildScheduleShaped(startTime, eatTime, availabilityBlocks, kitchenTemp, preheatMin,
    mixerType, styleKey, numItems, requestedMixingBatches, isSourdough, starterFactor, exitLeadMin, planLadder, divisionMin);
  const usual = divisionMinutesFor(numItems), own = divisionMinutesFor(numItems, styleKey);
  if (styleKey === 'brioche' && shorterProof === 1 && availabilityBlocks.length) {
    const whole = (scale: number) => { shorterProof = scale; try { return buildSchedule(startTime, eatTime, availabilityBlocks, kitchenTemp, preheatMin, mixerType, styleKey, numItems, requestedMixingBatches, isSourdough, starterFactor, exitLeadMin, planLadder); } finally { shorterProof = 1; } };
    let best = whole(1.0001);
    for (const scale of [0.85, 0.7]) {
      if (!best.availabilityConflicts?.length) break;
      const next = whole(scale);
      if (!next.preparationInvalid && next.availabilityConflicts!.length < best.availabilityConflicts.length) best = next;
    }
    if (exitLeadMin !== undefined || planLadder === 'off') return best;
    return eveningBrioche(best, availabilityBlocks, kitchenTemp, () => { shorterProof = 1.0001; try { return buildSchedule(startTime, eatTime, [], kitchenTemp, preheatMin, mixerType, styleKey, numItems, requestedMixingBatches, isSourdough, starterFactor, undefined, planLadder); } finally { shorterProof = 1; } },
      shape => { eveningShape = shape; shorterProof = 1.0001; try { return build(usual); } finally { eveningShape = null; shorterProof = 1; } });
  }
  const plan = build(usual);
  if (own === usual || usualShaping) return plan;
  // Round 113 (owner's condition): the style's own shaping time stands only where it costs the baker nothing: no new
  // clash, no hands-on step newly between 22:00 and 07:00 nor pushed past 23:00, no newly invalid preparation and the
  // same fridge spells, the dough out of the fridge at the same time (to the minutes the step gained): the longer step
  // is the same plan, never another one (a 16 °C plan had come out 1 h 45 before the bake instead of 3 h 30).
  // Elsewhere the plan with the usual 15 minutes stands, whole.
  const longer = build(own), night = nightActionIds(plan, availabilityBlocks);
  const steps = (p: ScheduleResult) => { const n = newNightHandsOn(p.availabilityActions ?? [], availabilityBlocks); return { night: n.length, deep: n.filter(a => isDeepNight(a)).length }; };
  const now = steps(plan), then = steps(longer);
  // The night line's own reading too (nightHandsOn: after 22:00, so a step moved from 22:00 to 22:15 is a night step gained).
  const said = (p: ScheduleResult) => nightHandsOn(p.availabilityActions ?? [], availabilityBlocks).length;
  const out = (p: ScheduleResult) => +(p.coldRetard2End ?? p.coldRetardEnd ?? 0);
  return (!longer.preparationInvalid || !!plan.preparationInvalid)
    && !!longer.coldRetard2Start === !!plan.coldRetard2Start // round 145: shaped on the same side of the night
    && (longer.availabilityConflicts?.length ?? 0) <= (plan.availabilityConflicts?.length ?? 0)
    && [...nightActionIds(longer, availabilityBlocks)].every(id => night.has(id)) && then.night <= now.night && then.deep <= now.deep && said(longer) <= said(plan)
    && fridgeSpellCount(longer) === fridgeSpellCount(plan) && Math.abs(out(longer) - out(plan)) <= (own - usual) * 60000 ? longer : plan;
}

/** TRIAL (30 Dec 2026, owner; not to be merged without his yes): a brioche whose morning is too short for its rise is shaped
 *  the evening before and spends the night in its tin in the fridge (The Clever Carrot, overnight loaf; Alexandra Cooks,
 *  overnight brioche buns; King Arthur's hotline: "either way will work"). The rise is counted from the shaping to the oven
 *  with the yeast model: on the counter in the evening, slowly in the fridge, then in the morning. */
export const EVENING_BRIOCHE = { reachH: 22,
  /** Only a morning that gives less than this share of the full rise. */ below: 0.75,
  /** The share the evening plan must give: under it nothing is gained, over it the loaf could collapse overnight. */ min: 0.85, max: 1.15,
  /** Longest rise on the counter before the fridge, hours (King Arthur's hotline: an hour or two after shaping). */ counterH: 2,
  /** Least time on the counter in the morning, hours (King Arthur's hotline: at least an hour). */ morningH: 1,
  /** The dough is chilled this long before it is shaped, so the butter is firm (REQUIRED_COLD_MIN_HOURS). */ chillH: 4,
  /** Least night in the fridge, hours. */ nightH: 4,
} as const;
const BRIOCHE_LOAF_TAU_H = 2;
const briocheHeq = (kitchenTemp: number, eveningH: number, fridgeH: number, morningH: number): number =>
  pathHeq(briocheFridgeC, [{ hours: eveningH, envC: kitchenTemp, tauH: BRIOCHE_LOAF_TAU_H }, { hours: fridgeH, envC: briocheFridgeC, tauH: BRIOCHE_LOAF_TAU_H },
    { hours: morningH, envC: kitchenTemp, tauH: BRIOCHE_LOAF_TAU_H }].filter(x => x.hours > 0)).heq;
/** The full rise out of the fridge, hours: the plan with nothing in the way, at most the style's own rise and its hour of
 *  rest (a long window without busy times takes the dough out earlier than it needs). */
const briocheFullH = (full: ScheduleResult, kitchenTemp: number): number => Math.min((+full.bakeStart - +(full.coldRetardEnd ?? full.bakeStart)) / 3600000, styleMaxFinalProofHours('brioche', kitchenTemp, true, false, 0) + 1);
/** The share of the full rise a brioche plan gives from its last shaping to the oven (`full`: the plan with nothing in the way). */
export function briocheRiseShare(plan: ScheduleResult, full: ScheduleResult, kitchenTemp: number): number {
  const hours = (a: Date | null | undefined, b: Date | null | undefined) => a && b ? Math.max(0, (+b - +a) / 3600000) : 0;
  const need = briocheHeq(kitchenTemp, 0, 0, briocheFullH(full, kitchenTemp));
  const got = plan.coldRetard2Start && plan.coldRetard2End
    ? briocheHeq(kitchenTemp, hours(plan.divideBallTime, plan.coldRetard2Start), hours(plan.coldRetard2Start, plan.coldRetard2End), hours(plan.coldRetard2End, plan.bakeStart))
    : briocheHeq(kitchenTemp, 0, 0, hours(plan.coldRetardEnd, plan.bakeStart));
  return need > 0 ? got / need : 1;
}
function eveningBrioche(plan: ScheduleResult, blocks: AvailabilityBlock[], kitchenTemp: number, whole: () => ScheduleResult,
  build: (shape: { divide: number; back: number | null; out: number }) => ScheduleResult): ScheduleResult {
  // A plan that already shapes in the evening stands unless a step of it falls in a busy time (baked at 8:00, taken out at 5:45).
  const clash = !!plan.availabilityConflicts?.length || !!plan.preparationInvalid;
  if (!plan.coldRetard1Start || !plan.coldRetardEnd || (plan.coldRetard2Start && !clash)) return plan;
  const full = whole(), Q = 900000, H = 3600000, R = EVENING_BRIOCHE;
  if (!full.coldRetardEnd || (!plan.coldRetard2Start && briocheRiseShare(plan, full, kitchenTemp) >= R.below)) return plan;
  const need = briocheHeq(kitchenTemp, 0, 0, briocheFullH(full, kitchenTemp));
  const inAt = +plan.coldRetard1Start, bake = +plan.bakeStart, shapeMs = (plan.divisionMinutes ?? 15) * 60000;
  const free = (at: number, id: string, end?: number) => !blocks.some(b => busyHit({ id, at: new Date(at), ...(end ? { end: new Date(end) } : {}) }, +b.from, +b.to));
  const night = nightActionIds(plan, blocks);
  const keeps = (next: ScheduleResult) => !next.preparationInvalid && !next.availabilityConflicts?.length && [...nightActionIds(next, blocks)].every(id => night.has(id));
  // Up already: the dough simply comes out earlier, one trip, as long before the oven as its rise needs.
  let best = plan;
  if (!plan.coldRetard2Start) for (let out = Math.ceil((bake - briocheFullH(full, kitchenTemp) * H) / Q) * Q; out < +plan.coldRetardEnd; out += Q) {
    if (out < inAt + R.chillH * H || !free(out, 'divide', out + shapeMs)) continue;
    const next = build({ divide: out, back: null, out });
    if (keeps(next)) { best = next; break; }
  }
  if (!plan.coldRetard2Start && briocheRiseShare(best, full, kitchenTemp) >= R.below) return best;
  // The night: the last busy time the loaf can sleep through between its shaping and the morning.
  const beds = blocks.filter(b => +b.from >= inAt + R.chillH * H && +b.from < bake && +b.to <= bake - R.morningH * H && +b.to - +b.from >= R.nightH * H);
  const bed = beds.length ? beds.reduce((a, b) => +b.from > +a.from ? b : a) : null;
  if (!bed) return best;
  const tries: { divide: number; back: number; out: number; off: number }[] = [];
  for (let divide = Math.ceil((inAt + R.chillH * H) / Q) * Q; divide + shapeMs <= +bed.from; divide += Q) {
    if (!free(divide, 'divide', divide + shapeMs)) continue;
    for (let back = Math.ceil((divide + shapeMs) / Q) * Q; back <= Math.min(+bed.from, divide + shapeMs + R.counterH * H); back += Q) {
      if (!free(back, 'cold-in-2')) continue;
      for (let out = Math.floor((bake - R.morningH * H) / Q) * Q; out >= +bed.to; out -= Q) {
        if (!free(out, 'cold-out-2')) continue;
        const share = briocheHeq(kitchenTemp, (back - divide) / H, (out - back) / H, (bake - out) / H) / need;
        if (share >= R.min && share <= R.max) tries.push({ divide, back, out, off: Math.abs(share - 1) });
      }
    }
  }
  tries.sort((a, b) => Math.round(a.off * 20) - Math.round(b.off * 20) || (a.back - a.divide) - (b.back - b.divide) || b.divide - a.divide);
  for (const t of tries.slice(0, 12)) {
    const next = build(t);
    if (!keeps(next)) continue;
    // Round 139 (owner, 31 Dec 2026; four bakers found 1 h to 1 h 15 out of the fridge short): the same evening, out as early
    // as the morning allows, never past the most the loaf may rise nor longer than its full rise out of the fridge. The
    // model's credit for the fridge hours is its least certain part, so the free morning is used first.
    for (let out = Math.max(+bed.to, Math.ceil((bake - briocheFullH(full, kitchenTemp) * H) / Q) * Q); out < t.out; out += Q) {
      if (!free(out, 'cold-out-2') || briocheHeq(kitchenTemp, (t.back - t.divide) / H, (out - t.back) / H, (bake - out) / H) / need > R.max) continue;
      const longer = build({ divide: t.divide, back: t.back, out });
      if (keeps(longer)) return { ...longer, eveningShaped: true };
    }
    return { ...next, eveningShaped: true };
  }
  return best;
}

/** A yeast dough's first rise before the fridge, hours (the engine's own values). */
export const commercialFirstRiseH = (kitchenTemp: number): number => kitchenTemp >= 30 ? 0.5 : kitchenTemp >= 28 ? 0.75 : 1.5;

function buildScheduleShaped(
  startTime: Date, eatTime: Date, availabilityBlocks: AvailabilityBlock[],
  kitchenTemp: number, preheatMin: number, mixerType: MixerType, styleKey: string, numItems: number | undefined,
  requestedMixingBatches: number, isSourdough: boolean, starterFactor: number, exitLeadMin: PlanShape | undefined,
  planLadder: PlanLadder, divisionMin: number,
): ScheduleResult {
  const buildWith = (ball: boolean) => (mode: FinalProofMode, hot: HotPlan = 'engine') => buildScheduleOnce(startTime, eatTime, availabilityBlocks, kitchenTemp, preheatMin,
    mixerType, styleKey, numItems, requestedMixingBatches, isSourdough, starterFactor, exitLeadMin, mode, hot, ball, divisionMin);
  // A shaped fridge spell the baker chose for this bake (bake from the fridge, the shortest warm-up, an
  // arranged take-out, Bake again's exit lead) is kept: only the plan that keeps the shaped spell may replace it.
  const shapedSpellChosen = (typeof exitLeadMin === 'number' && Number.isFinite(exitLeadMin) && exitLeadMin > 0)
    || availabilityBlocks.some(block => block.bakeFromFridge === +eatTime || block.shortWarmup === +eatTime || block.fridgeRemoval?.bake === +eatTime);
  const select = (ball: boolean) => selectPlanShape({
    styleKey, ferm: STYLE_FERM_DEFAULTS[styleKey], kitchenTemp, isSourdough, scope: planLadder, shapedSpellChosen,
    roomAllowed: roomPlanAllowed(styleKey),
    bedtime: isSourdough && availabilityBlocks.some(b => bedtimeBlock(b) && +b.from >= +startTime && +b.from < +eatTime),
    ...(BLOCKER_SHAPED.has(styleKey) && !isSourdough && planLadder !== 'off' && typeof exitLeadMin !== 'object' ? { // an entered amount's fit keeps its own shapes
      blockerShape: (engine: ScheduleResult, j: Parameters<typeof selectBlockerShape>[3]) => {
        const out = ballTimeOut(styleKey, kitchenTemp), full = commercialFirstRiseH(kitchenTemp);
        return selectBlockerShape(engine, b => { cutBulkH = b.bulkH; shapeFirstFree = b.firstFree;
          try { return buildWith(ball)('style', b.shape); } finally { cutBulkH = null; shapeFirstFree = false; } },
          { bakeAt: +eatTime, maxOutH: out?.maxH ?? 0, minOutH: out?.minH ?? 0, fullBulkH: full, minBulkH: riseFloorH, shortSpellH: SHORT_COLD_SPELL_MAX_H, longestBulkH: kitchenTemp < 28 && typeof exitLeadMin !== 'object' ? 2 : full, mayCut: riseFloorH < full && typeof exitLeadMin !== 'object', keepShapedSpell: shapedSpellChosen }, j);
      } } : {}),
    enteredRoom: isRoomShape(exitLeadMin),
    enteredOneTrip: typeof exitLeadMin === 'object' && !!exitLeadMin?.oneTrip,
    // Round 53: a levain window no longer than the same-day room plan's (hot kitchen, sameDayLevainWindowH) is that plan.
    sameDayFits: () => {
      if (breadPoachMinutes(styleKey, numItems)) return false;
      const sameDayW = sameDayLevainWindowH(styleKey, kitchenTemp, starterFactor, preheatMin, mixerType, numItems, requestedMixingBatches);
      return !!sameDayW && (+eatTime - +startTime) / 3600000 <= sameDayW.max + 0.25;
    },
    styleBoundH: () => styleMaxFinalProofHours(styleKey, kitchenTemp, true, false, 0),
  }, buildWith(ball), shapeJudge(availabilityBlocks, kitchenTemp));
  const plan = select(true);
  // Round 59 (owner, night rule D4): the balls' time out never adds a hands-on step between 22:00 and 07:00 the baker did
  // not declare free (`newNightHandsOn`): where its plan has more than the plan with the generic bounds (main's), that
  // plan stands (the guard of rule E1 and of the one-trip ladder: a candidate is taken only without more night steps).
  if (!ballTimeOut(styleKey, kitchenTemp, isSourdough)) return plan;
  const main = select(false);
  const night = (p: ScheduleResult) => newNightHandsOn(p.availabilityActions ?? [], availabilityBlocks).length;
  return night(plan) > night(main) ? main : plan;
}

function buildScheduleOnce(
  startTime: Date, eatTime: Date, availabilityBlocks: AvailabilityBlock[],
  kitchenTemp: number, preheatMin: number, mixerType: MixerType = 'hand',
  styleKey: string = 'neapolitan', numItems?: number, requestedMixingBatches = 1,
  isSourdough = isLevainStyle(styleKey),
  starterFactor = 1,
  /** Minutes from the final fridge exit to the bake that the previous plan of this bake had
   *  (Bake again); kept when that exit is free. Undefined: the engine's own exit. Or an entered yeast's fit. */
  exitLeadMin?: PlanShape,
  proofMode: FinalProofMode = 'style',
  hotPlan: HotPlan = 'engine',
  /** Round 59: read the balls' time out (ballTimeOut); false builds the plan with the generic bounds. */
  ballRule = true,
  divisionMin = divisionMinutesFor(numItems),
): ScheduleResult {
  const mixingBatches = Number.isFinite(requestedMixingBatches) ? Math.max(1, Math.min(100, Math.floor(requestedMixingBatches))) : 1;
  const poachMinutes = breadPoachMinutes(styleKey, numItems);
  const fermentationEnd = poachMinutes ? new Date(+eatTime - poachMinutes * 60000) : eatTime;
  // Poaching ends fermentation. For bagels only, derive the dough phases up
  // to that action; the selected oven time remains unchanged.
  // Levain loaves bake straight from the cold proof (Modernist Bread; 17 Nov 2026 review: three
  // hours on a 19 °C counter after a 12-hour cold proof was the slip). Commercial lean loaves still
  // take it only as a repair around busy times.
  const fromFridge = !poachMinutes && BAKE_FROM_FRIDGE_STYLES.has(styleKey)
    && (isSourdough || availabilityBlocks.some(block => block.bakeFromFridge === +eatTime));
  let schedule = buildSchedulePhases(startTime, fermentationEnd, availabilityBlocks, kitchenTemp, poachMinutes ? 0 : preheatMin, mixerType, styleKey, mixingBatches, numItems, isSourdough, isSourdough ? starterFactor : 1, fromFridge, poachMinutes ? undefined : exitLeadMin, proofMode, hotPlan, ballRule, divisionMin);
  if (eveningShape && schedule.coldRetard1Start) {
    const at = (ms: number) => new Date(ms), { divide, back, out } = eveningShape;
    // `back` null: one stay, out (and shaped) earlier in the same free morning.
    schedule = back === null ? accountScheduleTime({ ...schedule, coldRetard1End: at(out), coldRetardEnd: at(out), divideBallTime: at(out), finalProofStart: at(out + schedule.restRtHours * 3600000), coldExitConflict: null })
      : accountScheduleTime({ ...schedule, coldRetard1End: at(divide), divideBallTime: at(divide), coldRetard2Start: at(back), coldRetard2End: at(out), coldRetardEnd: at(out),
      rtWarmupStart: at(out), rtWarmupEnd: at(out), finalProofStart: at(out), restRtHours: 0, coldExitConflict: null });
  }
  schedule.divisionMinutes = divisionMin;
  const requiredCold = REQUIRED_COLD_MIN_HOURS[styleKey] ?? 0;
  if (requiredCold) {
    // This is the existing supported recipe's minimum cold budget, not a universal
    // biological minimum for every enriched dough. Validate final timestamps.
    schedule.requiredColdHours = requiredCold;
    if (schedule.totalColdHours + 1e-9 < requiredCold) {
      schedule.preparationInvalid = true;
      schedule.coldTimingConflict = { requiredHours: requiredCold, actualHours: schedule.totalColdHours };
      schedule.scheduleNote = `Not enough time: this recipe requires ${requiredCold}h of cold rest; the plan only provides ${formatHoursSchedule(schedule.totalColdHours)}. Start earlier or bake later.`;
    }
  }
  if (!schedule.coldTimingConflict && schedule.scheduleNote?.startsWith('Cold retard shortened')) {
    schedule.scheduleNote = schedule.totalColdHours > 0
      ? `Cold retard shortened to ${formatHoursSchedule(schedule.totalColdHours)} to fit your window — flavour will still develop.`
      : 'No cold rest fits this window; room-temperature timing shown.';
  }
  if (getBreadProtocol(styleKey)?.method !== 'unleavened' && !schedule.coldRetard2Start) {
    const divisionEnd = new Date(+schedule.divideBallTime + schedule.divisionMinutes * 60000);
    if (+schedule.finalProofStart < +divisionEnd) {
      schedule.finalProofStart = new Date(Math.min(+divisionEnd, +schedule.bakeStart));
      schedule.finalProofHours = Math.max(0, (+schedule.bakeStart - +schedule.finalProofStart) / 3600000);
    }
    if (+divisionEnd >= +fermentationEnd) schedule.preparationInvalid = true;
    if (!schedule.coldRetardStart) schedule.bulkFermHours = Math.max(0, (+schedule.divideBallTime - +schedule.bulkFermStart) / 3600000);
  }
  if (ROLL_LATE_BREADS.has(styleKey)) {
    // Greek pita is divided, relaxed, then rolled/docked immediately before
    // cooking. Keep the existing total fermentation window; allocate the
    // covered relaxation explicitly instead of a generic shaped proof.
    const rollMinutes = Math.max(10, Math.ceil((numItems ?? 4) * 2));
    schedule.rollStart = new Date(+eatTime - rollMinutes * 60000);
    schedule.finalProofStart = new Date(+schedule.rollStart - 15 * 60000);
    schedule.divideBallTime = new Date(+schedule.finalProofStart - schedule.divisionMinutes * 60000);
    schedule.finalProofHours = 15 / 60;
    schedule.bulkFermHours = Math.max(0, (+schedule.divideBallTime - +schedule.bulkFermStart) / 3600000);
    if (+schedule.divideBallTime <= +schedule.bulkFermStart) schedule.preparationInvalid = true;
  }
  if (poachMinutes) {
    schedule.poachStart = fermentationEnd;
    schedule.poachMinutes = poachMinutes;
    schedule.bakeStart = new Date(eatTime);
    schedule.preheatStart = new Date(Math.min(+eatTime - preheatMin * 60000, +fermentationEnd));
    schedule.finalProofHours = Math.max(0, (+fermentationEnd - +schedule.finalProofStart) / 3600000);
    schedule.totalRTHours = Math.max(0, (+fermentationEnd - +schedule.bulkFermStart) / 3600000 - schedule.totalColdHours);
    schedule.preparationInvalid = schedule.preparationInvalid || +fermentationEnd - +startTime < BREAD_FERMENTATION_DEFAULTS.bagel.minTotalFermH * 3600000
      || +schedule.bulkFermStart >= +fermentationEnd || +schedule.divideBallTime >= +fermentationEnd
      || +schedule.divideBallTime > +schedule.finalProofStart;
  }
  if (getBreadProtocol(styleKey)?.method === 'unleavened') {
    // Piadina relaxes; it does not ferment. Preserve the requested cooking
    // time and do not create a yeast dose or a fictional maturity window.
    const mixEnd = new Date(+startTime + kneadMinFor(mixerType, styleKey) * mixingBatches * 60000);
    Object.assign(schedule, {
      doughMethod: 'unleavened', preparationInvalid: +eatTime - +startTime < (45 + (mixingBatches - 1) * kneadMinFor(mixerType, styleKey)) * 60000 || +eatTime - +startTime > 2 * 3600000 + (mixingBatches - 1) * kneadMinFor(mixerType, styleKey) * 60000, bulkFermStart: mixEnd, bulkFermHours: 0,
      finalProofStart: mixEnd, finalProofHours: 0,
      restRtHours: Math.max(0, (+eatTime - 10 * 60000 - +mixEnd) / 3600000),
      totalRTHours: 0, totalColdHours: 0, divideBallTime: new Date(+eatTime - 10 * 60000),
      rollStart: new Date(+eatTime - 10 * 60000), divisionMinutes: 10,
      preheatStart: new Date(+eatTime - preheatMin * 60000), bakeStart: new Date(eatTime),
      scheduleNote: 'Unleavened dough: covered rest before rolling and cooking.',
    });
  }
  const actions: AvailabilityAction[] = [];
  const activeMin = kneadMinFor(mixerType, styleKey);
  const restMin = autolyseMinFor(mixerType, styleKey);
  const batchMinutes = activeMin + restMin;
  // Round 70 (2): each batch starts one slot (kneading, rest, changeover) after the one before.
  const slotMinutes = batchSlotMin(mixerType, styleKey, mixingBatches);
  schedule.mixingBatches = mixingBatches;
  schedule.firstBatchReadyAt = new Date(+startTime + batchMinutes * 60000);
  schedule.batchMixWindows = Array.from({length:mixingBatches}, (_,index) => ({
    start:new Date(+startTime + index * slotMinutes * 60000),
    end:new Date(+startTime + (index * slotMinutes + batchMinutes) * 60000),
  }));
  for (const [index, window] of schedule.batchMixWindows.entries()) {
    // Keep first-lot canonical ids; later lots get unique keys so previews and
    // conflict explanations cannot accidentally point back to the first lot.
    const mixId = index === 0 ? 'mix' : `mix-batch-${index + 1}`;
    const preRest=preMixAutolyseMinFor(mixerType,styleKey);
    if(preRest>0&&index===0){
      // Combining flour and water is a 2-minute job: start it on a 5-minute mark
      // (never later than the full rest allows) instead of 7:13–7:15.
      const autolyseAt=Math.floor((+startTime-(preRest+2*mixingBatches)*60000)/300000)*300000;
      actions.push({id:'autolyse',at:new Date(autolyseAt),end:new Date(autolyseAt+2*mixingBatches*60000)});
    }
    const finishId = index === 0 ? 'mix-finish' : `mix-finish-batch-${index + 1}`;
    if (activeMin > 0) {
      const initialMin = restMin > 0 ? Math.min(activeMin, mixerType === 'spiral' ? 3 : 2) : activeMin;
      actions.push({ id: mixId, at: window.start, end: new Date(+window.start + initialMin * 60000) });
      if (restMin > 0 && activeMin > initialMin) actions.push({
        id: finishId, at: new Date(+window.start + (initialMin + restMin) * 60000), end: window.end,
      });
    } else actions.push({id:mixId,at:window.start});
  }
  if (schedule.doughMethod !== 'unleavened' && mixingBatches > 1) {
    // One shared formula: account for the earliest finished lot's full room
    // exposure instead of pretending fermentation waits for the final mix.
    // No model coefficients change; the guide discloses shared timing.
    schedule.totalRTHours += (mixingBatches - 1) * slotMinutes / 60;
  }
  if (+schedule.bulkFermStart > +schedule.finalProofStart || +schedule.bulkFermStart >= +schedule.bakeStart)
    schedule.preparationInvalid = true;
  const foldMinutes = scheduledFoldMinutes(schedule.bulkFermHours, styleKey);
  let foldDelayMs = 0;
  if (mixingBatches > 1 && foldMinutes.length && schedule.doughMethod !== 'unleavened') {
    const firstFoldAt = new Date(+schedule.firstBatchReadyAt + foldMinutes[0] * 60000);
    if (+firstFoldAt < +schedule.bulkFermStart) {
      // The baker cannot fold the first lot while still mixing a later one:
      // every fold waits until the last mix is done, keeping the same spacing.
      foldDelayMs = +schedule.bulkFermStart - +firstFoldAt;
      // Round 70 (2): each batch waits only as long as its own first fold falls inside the mixing (the last batch's
      // folds follow its own mix); the last batch's last fold is the one that must end before the bulk does.
      const lastFoldAt = +schedule.batchMixWindows[mixingBatches - 1].end + foldMinutes[foldMinutes.length - 1] * 60000
        + Math.max(0, +schedule.bulkFermStart - (+schedule.batchMixWindows[mixingBatches - 1].end + foldMinutes[0] * 60000));
      const bulkEnd = +(schedule.coldRetard1Start ?? schedule.divideBallTime);
      if (lastFoldAt >= bulkEnd) {
        foldDelayMs = 0;
        schedule.batchTimingConflict = {firstFoldAt, mixingEnd:schedule.bulkFermStart};
        schedule.preparationInvalid = true;
      }
    }
  }
  for (const [batchIndex, window] of schedule.batchMixWindows.entries()) {
    foldMinutes.forEach((minutes, index) => {
      actions.push({ id: `fold-${index + 1}${batchIndex ? `-batch-${batchIndex + 1}` : ''}`,
        at: new Date(+window.end + minutes * 60000 + Math.min(foldDelayMs, Math.max(0, +schedule.bulkFermStart - (+window.end + foldMinutes[0] * 60000)))) });
    });
  }
  const point = (id: string, at: Date | null) => { if (at) actions.push({ id, at }); };
  point('cold-in', schedule.coldRetard1Start);
  point('cold-out', schedule.coldRetard1End);
  actions.push({ id: 'divide', at: schedule.divideBallTime,
    end: new Date(+schedule.divideBallTime + schedule.divisionMinutes! * 60000),
  });
  point('cold-in-2', schedule.coldRetard2Start);
  point('cold-out-2', schedule.coldRetard2End);
  // This acknowledgement changes availability only. Keep all phase timestamps
  // and solver scans identical; bulk removal followed by balling is not eligible.
  const finalRemoval = actions.find(action => action.id === 'cold-out-2');
  if (finalRemoval && schedule.coldRetard2Start
    && +schedule.divideBallTime + schedule.divisionMinutes! * 60000 <= +schedule.coldRetard2Start
    && +schedule.coldRetard2Start < +finalRemoval.at && +finalRemoval.at < +schedule.bakeStart) {
    finalRemoval.fridgeRemovalBake = +schedule.bakeStart;
  }
  if (schedule.poachStart) actions.push({ id: 'poach', at: schedule.poachStart, end: schedule.bakeStart });
  if (schedule.rollStart) actions.push({ id: 'roll', at: schedule.rollStart!, end: new Date(eatTime) });
  point('preheat', schedule.preheatStart);
  const activeCookMinutes = breadActiveCookMinutes(styleKey, numItems);
  if (activeCookMinutes) {
    schedule.activeCookMinutes = activeCookMinutes;
    actions.push({ id: 'bake', at: schedule.bakeStart, end: new Date(+schedule.bakeStart + activeCookMinutes * 60000) });
  } else point('bake', schedule.bakeStart);
  schedule.availabilityActions = actions;
  schedule.availabilityConflicts = findAvailabilityConflicts(actions, availabilityBlocks);
  if (schedule.coldExitConflict && !schedule.availabilityConflicts.some(conflict => conflict.action.id === 'cold-out')) {
    schedule.coldExitConflict = null;
  }
  if (finalRemoval?.fridgeRemovalBake !== undefined) {
    const overlapping = availabilityBlocks.filter(block => busyHit(finalRemoval, +block.from, +block.to));
    schedule.fridgeRemovalArranged = overlapping.length > 0 && overlapping.every(block => isFridgeRemovalCovered(finalRemoval, block));
  }
  return schedule;
}

/** A longer preheat the baker chose on the plan ("more preheat" last time) moves the Preheat
 *  step alone. The dough's times come from the oven's own preheat (18 Nov 2026 retention
 *  round 4: a 30 min longer preheat had moved the take-out 30 min earlier and lengthened
 *  the final rise to 2.5 h at 30 °C). */
export function withLongerPreheat(schedule: ScheduleResult, eatTime: Date, extraMin: number, blocks: AvailabilityBlock[]): ScheduleResult {
  if (!(extraMin > 0) || !Number.isFinite(extraMin)) return schedule;
  const at = new Date(Math.min(+schedule.preheatStart, +eatTime) - extraMin * 60000);
  const actions = (schedule.availabilityActions ?? []).map(action => action.id === 'preheat' ? { ...action, at } : action);
  return { ...schedule, preheatStart: at, availabilityActions: actions, availabilityConflicts: findAvailabilityConflicts(actions, blocks) };
}

/** The two storage intervals describe bulk and shaped dough independently.
 * Either interval can be absent when a short refrigerator visit was removed. */
export function hasCoherentScheduleShape(schedule: ScheduleResult, start: Date): boolean {
  const bake = +schedule.bakeStart;
  const ordered = schedule.doughMethod === 'unleavened'
    ? [start, schedule.bulkFermStart, schedule.divideBallTime, schedule.bakeStart]
    : [start, schedule.bulkFermStart, schedule.divideBallTime, schedule.finalProofStart, schedule.bakeStart];
  if (ordered.some((at,index) => !Number.isFinite(+at) || (index > 0 && +at < +ordered[index-1]))) return false;
  if (schedule.poachStart && (+schedule.finalProofStart > +schedule.poachStart || +schedule.divideBallTime >= +schedule.poachStart)) return false;
  const stages = [[schedule.coldRetard1Start,schedule.coldRetard1End],[schedule.coldRetard2Start,schedule.coldRetard2End]];
  for (const [from,to] of stages) {
    if (!from && !to) continue;
    if (!from || !to || !Number.isFinite(+from) || !Number.isFinite(+to)
      || +from < +schedule.bulkFermStart || +to > bake || +to - +from < 3600000) return false;
  }
  if (schedule.coldRetard1End && +schedule.coldRetard1End > +schedule.divideBallTime) return false;
  if (schedule.coldRetard2Start && +schedule.coldRetard2Start < +schedule.divideBallTime) return false;
  if (schedule.coldRetard2End && +schedule.coldRetard2End > +schedule.finalProofStart) return false;
  return (schedule.availabilityActions ?? []).every(action =>
    Number.isFinite(+action.at) && +action.at <= bake
    && (!action.end || (+action.end >= +action.at && +action.end <= bake + (action.id === 'bake' ? schedule.activeCookMinutes ?? 0 : 0) * 60000)));
}

export interface ScheduleRepairInput {
  isSourdough?: boolean;
  startTime: Date;
  eatTime: Date;
  availabilityBlocks: AvailabilityBlock[];
  kitchenTemp: number;
  preheatMin: number;
  mixerType?: MixerType;
  numItems?: number;
  mixingBatches?: number;
  styleKey?: string;
  /** Levain bulk multiplier for a baker-chosen starter % (starterBulkFactor). */
  starterFactor?: number;
  /** The previous plan's fridge-exit lead, or an entered yeast's fit (buildSchedule exitLeadMin, PlanShape). */
  exitLeadMin?: PlanShape;
  /** One-trip ladder scope (buildSchedule planLadder): 'all' for a Simple bake. */
  planLadder?: PlanLadder;
  /** Supply the planning clock explicitly for reproducible candidate checks. */
  now?: Date;
  allowStartShift?: boolean;
  /** Candidate mix window for the selected method, expressed as absolute time. */
  mixWindow?: (bake: Date) => {from: Date; to: Date};
  /** Method-specific constraints are checked for every candidate, not only the first. */
  acceptCandidate?: (candidate: { startTime: Date; eatTime: Date; schedule: ScheduleResult }) => boolean;
}
export interface ScheduleRepair {
  startTime: Date;
  eatTime: Date;
  schedule: ScheduleResult;
  kind: 'start' | 'bake';
}

/** An explicit proposal only: callers must never apply it without a user action.
 * Validates known dough actions, not untimed preferment work or starter biology.
 * Callers must additionally validate their selected preferment/starter plan.
 */
export function findScheduleRepair(input: ScheduleRepairInput): ScheduleRepair | null {
  const { startTime, eatTime, availabilityBlocks, kitchenTemp, preheatMin } = input;
  const mixer = input.mixerType ?? 'hand', style = input.styleKey ?? 'neapolitan';
  const now = +(input.now ?? new Date());
  if (![+startTime, +eatTime, now, kitchenTemp, preheatMin].every(Number.isFinite)
      || +startTime < now || +startTime >= +eatTime || preheatMin < 0) return null;
  const build = (start: Date, bake: Date) => buildSchedule(start, bake, availabilityBlocks, kitchenTemp, preheatMin, mixer, style, input.numItems, input.mixingBatches, input.isSourdough, input.starterFactor ?? 1, input.exitLeadMin, input.planLadder);
  const original = build(startTime, eatTime);
  const valid = (schedule: ScheduleResult, start: Date, bake: Date) =>
    +schedule.bakeStart === +bake && hasCoherentScheduleShape(schedule, start)
    && !(STYLE_FERM_DEFAULTS[style]?.coldHRequired && !schedule.coldRetardStart)
    && !schedule.availabilityConflicts?.length && !schedule.bulkConflict && !schedule.coldExitConflict
    && !(schedule.availabilityActions ?? []).some(action => +action.at < now)
    && !schedule.preparationInvalid && (input.acceptCandidate?.({startTime:start, eatTime:bake, schedule}) ?? true);
  if (valid(original,startTime,eatTime)) return null;
  const quarter = 15 * 60000;
  const duration = +eatTime - +startTime;
  const searchAtBake = (bake: Date): ScheduleRepair | null => {
    const later = +bake !== +eatTime;
    const preferredStart = +bake - duration;
    const bounds = input.mixWindow?.(bake);
    const earliest = Math.max(now + 1, bounds ? +bounds.from : preferredStart - 12 * 3600000);
    const latest = Math.min(+bake - 1, bounds ? +bounds.to : preferredStart + 12 * 3600000);
    if (earliest > latest) return null;
    const availableStart = (start: Date) => +start > now && +start < +bake && !isTimeBlocked(start,availabilityBlocks)
      && (!bounds || (+start >= +bounds.from && +start <= +bounds.to));
    // Retain the baker's preparation time when a later bake alone clears the conflict.
    if (later && availableStart(startTime)) {
      const schedule = build(startTime,bake);
      if (valid(schedule,startTime,bake)) return {startTime,eatTime:bake,schedule,kind:'bake'};
    }
    if (input.allowStartShift === false) return null;
    const first = Math.ceil(earliest / quarter) * quarter, last = Math.floor(latest / quarter) * quarter;
    if (first > last) return null;
    const center = Math.min(last, Math.max(first, Math.round(preferredStart / quarter) * quarter));
    const maxShift = Math.max(center - first, last - center) / quarter;
    for (let step = 0; step <= maxShift; step++) {
      for (const direction of step === 0 ? [0] : [-1, 1]) {
        const start = new Date(center + direction * step * quarter);
        if (+start < first || +start > last || +start === +startTime || !availableStart(start)) continue;
        const schedule = build(start, bake);
        if (valid(schedule,start,bake)) return {startTime:start,eatTime:bake,schedule,kind:later?'bake':'start'};
      }
    }
    return null;
  };
  for (let step = 0; step <= 72 * 4; step++) {
    const bake = new Date(+eatTime + step * quarter);
    if (isTimeBlocked(bake,availabilityBlocks) || isTimeBlocked(new Date(+bake - preheatMin * 60000),availabilityBlocks,true)) continue;
    const candidate = searchAtBake(bake);
    if (candidate) return candidate;
  }
  return null;
}

/** The dough's temperature path from the mix to the bake, as equivalent hours
 * at 25 °C (yeastModel.pathHeq). The dough leaves the mixer at its target
 * temperature and relaxes towards the kitchen; in the fridge it cools as the
 * mass it is then (the bulk batch for the first cold spell, a piece for the
 * second) and each piece warms back at its own rate. Thermal time constants
 * are the engine's lumped estimate (thermalTauH); temperatures are relaxed
 * exponentially, not measured. warmHours/coldHours are the plan's own room and
 * fridge hours (no thermal correction: the path carries it). */
export function doughThermalPath(schedule: ScheduleResult, count: number, weight: number, hydration: number,
  kitchenTemp: number, fridgeTemp: number, doughTempC: number): PathResult & { warmHours: number; coldHours: number } {
  const batches = Math.max(1, schedule.batchMixWindows?.length ?? 1);
  const bulkTau = thermalTauH(Math.ceil(Math.max(1, count) / batches) * weight, hydration);
  const pieceTau = thermalTauH(weight, hydration);
  const start = +schedule.bulkFermStart, end = +schedule.bakeStart;
  // Recorded off the plan (lateShaping.ts): the balls' own times. A bulk shaped as it comes out stayed cold until then.
  const real = schedule.recorded, bulkOut = real && schedule.coldRetard1End && +schedule.divideBallTime - +schedule.coldRetard1End <= 300000 ? real.bulkOut ?? real.shapedAt : schedule.coldRetard1End;
  const divideAt = bulkOut && !real?.bulkOut ? +bulkOut : +(real?.shapedAt ?? schedule.divideBallTime);
  const cold = [[schedule.coldRetard1Start, bulkOut], [real?.chilledAt ?? schedule.coldRetard2Start, schedule.coldRetard2End]]
    .filter(([from, to]) => from && to && +to > +from).map(([from, to]) => [+from!, +to!] as const).concat(schedule.chill ? [[schedule.chill.from, schedule.chill.to] as const] : []);
  const cuts = new Set<number>([start, end]);
  for (const [from, to] of cold) { cuts.add(from); cuts.add(to); }
  if (Number.isFinite(divideAt)) cuts.add(divideAt);
  const points = [...cuts].filter(t => t >= start && t <= end).sort((x, y) => x - y);
  const phases: ThermalPhase[] = [];
  for (let i = 0; i + 1 < points.length; i++) {
    const from = points[i], to = points[i + 1];
    if (!(to > from)) continue;
    const mid = (from + to) / 2;
    const inFridge = cold.some(([a, b]) => mid > a && mid < b);
    // The first cold spell holds the bulk (it is divided when it comes out); otherwise pieces after the divide.
    const firstCold = cold.length > 0 && schedule.coldRetard1Start && mid > +schedule.coldRetard1Start && bulkOut && mid < +bulkOut;
    const tau = firstCold || mid < divideAt ? bulkTau : pieceTau;
    phases.push({ hours: (to - from) / 3600000, envC: inFridge ? fridgeTemp : kitchenTemp, tauH: tau });
  }
  const result = pathHeq(doughTempC, phases);
  return { ...result, warmHours: schedule.totalRTHours, coldHours: schedule.totalColdHours };
}

export interface RecipeResult {
  saltPct?: number;
  protocolIssue?: 'method' | 'equipment' | 'timing';
  flourParts?: { key: string; name: string; nameFr: string; grams: number; pct: number }[];
  /** Round 57 (1): grams of the mixing water held back as Water 2, added only if the dough holds (absent: none). */
  waterReserve?: number;
  /** Round 52 (A): grams of each flourParts entry that go into the poolish or biga (the strongest flour first); absent: the first flour carries it. */
  prefFlourParts?: number[];
  enrichment?: RecipeEnrichment;
  flour: number;
  water: number;
  salt: number;
  yeast: YeastResult | null;       // null for sourdough
  sourdough: SourdoughResult | null;
  oil: number;
  sugar: number;
  waterTemp: number;
  thermal?: {
    idealWaterTemp: number;
    doughTempC: number;
    freeWaterG: number;
    targetDoughTemp: number;
    /** True when the ideal water temperature is outside the practical 2–40 °C range. */
    waterWasClamped: boolean;
    prefermentCooldownHours?: number;
    /** Signed achieved dough temperature minus the requested target (°C). */
    doughTempResidualC: number;
  };
  hydration: number;
  totalDough: number;
  autoPriority: string | null;     // what the engine chose automatically
  wastePct?: number;               // mixing loss buffer applied
  targetDoughTemp?: number;        // DDT used for water temp calculation
  blendProfile?: BlendProfile;
  preferment?: {
    prefFlour: number;
    prefWater: number;
    prefYeastGrams: number;
    prefYeastGramsIDY: number;
    prefYeastType: string;
    finalFlour: number;
    finalWater: number;
    fermentHoursMin: number;
    fermentHoursMax: number;
    cold: boolean;
    schedule: string;
    scheduleFr: string;
    /** The final dough's own yeast (selected yeast / IDY): the direct-dough need of the
     * dough's path from the mix to the bake (yeast model). */
    finalYeastGrams?: number;
    finalYeastGramsIDY?: number;
    /** A poolish whose dose (held at the product floor, or dosed for a shorter window) peaks
     * more than its usable time before the mix: the planner's poolish levers act on it. */
    pastPeak?: boolean;
  } | null;
}

/** Mix-to-bake hours at which a chosen IDY dose meets the fermentation target.
 * Inverts the same budget recommendYeast uses, through the real schedule
 * builder and the dough's temperature path, so the planned timing and the dose
 * agree by construction. `budget` 1 is the target; 1.1 / 0.9 bound the
 * readiness window. The budget is not monotone in the window: a plan long
 * enough to take a cold retard ferments less than a slightly shorter
 * room-temperature one (the fridge mostly holds), so the scan collects every
 * window where the budget rises through the target and returns the one nearest
 * `nearH` (default: the style's own window, cold + room hours), within `maxH`.
 * Returns null when no window up to 96 h (or `maxH`) reaches the target. */
interface FermentationTimingInput {
  bake: Date; blocks: AvailabilityBlock[]; kitchenTemp: number; preheatMin: number;
  mixerType: MixerType; styleKey: string; numItems: number; itemWeight: number;
  mixingBatches: number; fridgeTemp: number; hydration: number; budget?: number; exitLeadMin?: PlanShape; planLadder?: PlanLadder;
  /** Dough temperature at the mix (°C); the style's target dough temperature by default. */
  doughTempC?: number;
  /** Longest window considered (hours), e.g. the time left before the bake. */
  maxH?: number;
  /** Preferred window when several reach the target (hours). */
  nearH?: number;
}

/** Windows (mix-to-bake hours) where the budget of a dose rises through each target: one scan of the
 * budget curve on a 1 h grid, each crossing refined by bisection. */
function budgetCrossings(modelIdyPct: number, o: FermentationTimingInput, targets: number[]): { roots: number[][]; minimum: number; maximum: number } | null {
  const doughTempC = o.doughTempC ?? TARGET_FDT[o.styleKey] ?? 24;
  const reached = (hours: number) => {
    try {
      const schedule = buildSchedule(new Date(+o.bake - hours * 3600000), o.bake, o.blocks, o.kitchenTemp, o.preheatMin, o.mixerType, o.styleKey, o.numItems, o.mixingBatches, false, 1, o.exitLeadMin, o.planLadder);
      const path = doughThermalPath(schedule, o.numItems, o.itemWeight, o.hydration, o.kitchenTemp, o.fridgeTemp, doughTempC);
      const b = fermentationBudget(modelIdyPct, path.warmHours, o.kitchenTemp, path.coldHours, o.fridgeTemp, path);
      return Number.isFinite(b) ? b : -Infinity;
    } catch { return -Infinity; }
  };
  const minimum = 2 + o.preheatMin / 60, maximum = Math.min(96, o.maxH ?? 96);
  if (!(modelIdyPct > 0) || !(maximum >= minimum)) return null;
  const roots = targets.map(() => [] as number[]);
  const first = reached(minimum);
  targets.forEach((t, i) => { if (first >= t) roots[i].push(minimum); });
  let prevH = minimum, prev = first;
  const step = 1;
  for (let h = Math.min(maximum, minimum + step); ; h = Math.min(maximum, h + step)) {
    const cur = reached(h);
    targets.forEach((t, i) => {
      if (prev < t && cur >= t) {
        let lo = prevH, hi = h;
        for (let k = 0; k < 20; k++) { const mid = (lo + hi) / 2; if (reached(mid) >= t) hi = mid; else lo = mid; }
        roots[i].push(hi);
      }
    });
    prevH = h; prev = cur;
    if (h >= maximum) break;
  }
  return { roots, minimum, maximum };
}

function nearestWindow(roots: number[], near: number, maximum: number): number | null {
  if (!roots.length) return null;
  const best = roots.reduce((x, y) => Math.abs(y - near) < Math.abs(x - near) ? y : x);
  return Math.min(maximum, Math.round(best * 4) / 4);
}

/** Mix-to-bake hours at which a chosen IDY dose meets the fermentation target.
 * Inverts the same budget recommendYeast uses, through the real schedule
 * builder and the dough's temperature path, so the planned timing and the dose
 * agree by construction. `budget` 1 is the target; 1.1 / 0.9 bound the
 * readiness window. The budget is not monotone in the window: a plan long
 * enough to take a cold retard ferments less than a slightly shorter
 * room-temperature one (the fridge mostly holds), so the scan collects every
 * window where the budget rises through the target and returns the one nearest
 * `nearH` (default: the style's own window, cold + room hours), within `maxH`.
 * Returns null when no window up to 96 h (or `maxH`) reaches the target. */
export function fermentationHoursForYeast(modelIdyPct: number, o: FermentationTimingInput): number | null {
  const scan = budgetCrossings(modelIdyPct, o, [o.budget ?? 1]);
  if (!scan) return null;
  const style = STYLE_FERM_DEFAULTS[o.styleKey];
  const near = o.nearH ?? (style ? style.coldH + style.rtH : scan.roots[0][0] ?? 0);
  return nearestWindow(scan.roots[0], near, scan.maximum);
}

/** The window for a dose and its readiness band from one scan: the centre as
 * fermentationHoursForYeast gives it, and the 1.1 / 0.9 crossings nearest it. */
export function fermentationWindowForYeast(modelIdyPct: number, o: FermentationTimingInput): { center: number; from: number; to: number } | null {
  const scan = budgetCrossings(modelIdyPct, o, [1, 1.1, 0.9]);
  if (!scan) return null;
  const style = STYLE_FERM_DEFAULTS[o.styleKey];
  const center = nearestWindow(scan.roots[0], o.nearH ?? (style ? style.coldH + style.rtH : scan.roots[0][0] ?? 0), scan.maximum);
  if (center === null) return null;
  const from = nearestWindow(scan.roots[1], center, scan.maximum) ?? center;
  const to = nearestWindow(scan.roots[2], center, scan.maximum) ?? center;
  return { center, from: Math.max(from, center), to: Math.min(to, center) };
}

export interface EnteredYeastTiming { center: number; from: number; to: number; shape?: { rtScale: number; room?: boolean; proof?: boolean; oneTrip?: boolean } }

/** Timing for a baker-entered amount (round 8, owner D2): keep the knead near the calculated plan's and
 * let the fridge absorb the difference. `anchorH` is the calculated plan's mix-to-bake window. At that
 * window the room-temperature phases are scaled (`PlanShape` rtScale, bulk and final-proof bound together,
 * ½–2×) until the budget meets the target; the cold spell takes what is left. Used only when the plan at the
 * anchor has a cold phase, the scaled plan keeps one, and it adds no busy-time clash. When no scale within
 * the bounds (on a 0.05 grid) meets the target within 5 %, or every such plan adds a clash, it is
 * fermentationWindowForYeast nearest the anchor (else the style's window): the established inversion.
 * Callers build every schedule with the returned shape (buildSchedule's last argument). An `exitLeadMin`
 * that is already a fit (the page solved it) is kept: only the band around the anchor is read with it. */
export function enteredYeastTiming(modelIdyPct: number, o: FermentationTimingInput & { anchorH?: number; prefStartH?: number; oneTrip?: boolean; fitFirst?: boolean }): EnteredYeastTiming | null {
  const { anchorH, prefStartH, oneTrip, fitFirst, ...input } = o;
  const anchored = anchorH !== undefined && Number.isFinite(anchorH);
  // A room-temperature timing the page already chose (ROOM_PLAN): its window nearest the anchor, kept.
  if (isRoomShape(input.exitLeadMin)) {
    const room = fermentationWindowForYeast(modelIdyPct, { ...(anchored ? { ...input, nearH: anchorH } : input), maxH: Math.min(input.maxH ?? 96, ROOM_PLAN_MAX_H) });
    return room ? { ...room, shape: { ...ROOM_PLAN } } : null;
  }
  // Round 9 (bug I): when the engine's plans give no window within `maxH` (the time left), the
  // room-temperature plans are read (window nearest the anchor, else the style's). The statement and the
  // re-timing both read this one timing.
  const plain = (): EnteredYeastTiming | null => {
    const engine = fermentationWindowForYeast(modelIdyPct, anchored ? { ...input, nearH: anchorH } : input);
    if (!roomPlanAllowed(input.styleKey)) return engine;
    const style = STYLE_FERM_DEFAULTS[input.styleKey];
    const near = anchored ? anchorH! : style ? style.coldH + style.rtH : engine?.center ?? 0;
    const room = fermentationWindowForYeast(modelIdyPct, { ...input, exitLeadMin: ROOM_PLAN, nearH: near, maxH: Math.min(input.maxH ?? 96, ROOM_PLAN_MAX_H) });
    // The engine's plans first (a fridge spell once the window allows one); a room plan only when they have no
    // window within the time considered (`maxH`: the time left). A nearer room window must not replace an engine
    // plan that fits (Thomas, 20 °C, 0.13 %: the room window fell in his night).
    if (!room || engine) return engine;
    return { ...room, shape: { ...ROOM_PLAN } };
  };
  const maximum = Math.min(96, input.maxH ?? 96), minimum = 2 + input.preheatMin / 60;
  if (!(modelIdyPct > 0) || !anchored) return plain();
  const h0 = Math.round(anchorH * 4) / 4;
  const doughTempC = input.doughTempC ?? TARGET_FDT[input.styleKey] ?? 24;
  const target = input.budget ?? 1;
  const tolerance = 0.1 * target + 1e-9;
  // The readiness band around the anchor (round 13): the quarter hours on either side, up to 6 h, whose plan with this fit
  // keeps a cold phase and a budget within the tolerance. The budget is not monotone across the room/cold switch, so the
  // nearest crossings (fermentationWindowForYeast) could enclose room-temperature plans at 130 % (B3's kept 0.14 %).
  const inBand = (shape: { rtScale: number; proof?: boolean }, h: number) => {
    try {
      const s = buildSchedule(new Date(+input.bake - h * 3600000), input.bake, input.blocks, input.kitchenTemp, input.preheatMin, input.mixerType,
        input.styleKey, input.numItems, input.mixingBatches, false, 1, shape, input.planLadder);
      if (!(s.totalColdHours > 0)) return false;
      const path = doughThermalPath(s, input.numItems, input.itemWeight, input.hydration, input.kitchenTemp, input.fridgeTemp, doughTempC);
      const b = fermentationBudget(modelIdyPct, path.warmHours, input.kitchenTemp, path.coldHours, input.fridgeTemp, path);
      return Number.isFinite(b) && Math.abs(b - target) <= tolerance;
    } catch { return false; }
  };
  const bandAroundAt = (shape: { rtScale: number; proof?: boolean }, hc: number): EnteredYeastTiming => {
    let from = hc, to = hc;
    while (from + 0.25 <= Math.min(maximum, hc + 6) + 1e-9 && inBand(shape, from + 0.25)) from += 0.25;
    while (to - 0.25 >= Math.max(minimum, hc - 6) - 1e-9 && inBand(shape, to - 0.25)) to -= 0.25;
    // The anchor alone is a window no search accepts (from must precede to): give it the quarter hour before (round 13:
    // B3's 0.17 % at lunch was within the band at the calculated knead and had no plan).
    return { center: hc, from: Math.min(from > to ? from : to + 0.25, maximum), to, shape };
  };
  const bandAround = (shape: { rtScale: number; proof?: boolean }): EnteredYeastTiming => bandAroundAt(shape, h0);
  if (typeof input.exitLeadMin === 'object' && input.exitLeadMin) {
    const fixed = { rtScale: input.exitLeadMin.rtScale, ...(input.exitLeadMin.proof ? { proof: true } : {}), ...(input.exitLeadMin.oneTrip ? { oneTrip: true } : {}) };
    if (h0 < minimum || h0 > maximum) return fermentationWindowForYeast(modelIdyPct, { ...input, nearH: anchorH });
    // The anchor must sit inside the readiness band with this fit (else the amount is timed elsewhere).
    if (!inBand(fixed, h0)) { const band = fermentationWindowForYeast(modelIdyPct, { ...input, nearH: h0, budget: undefined }); return band ? { ...band, shape: fixed } : null; }
    return bandAround(fixed);
  }
  if (h0 < minimum || h0 > maximum) return plain();
  const solveAt = (hAt: number): EnteredYeastTiming | 'plain' | 'nofit' => {
    const start = new Date(+input.bake - hAt * 3600000);
    const build = (shape?: PlanShape) => buildSchedule(start, input.bake, input.blocks, input.kitchenTemp, input.preheatMin, input.mixerType,
      input.styleKey, input.numItems, input.mixingBatches, false, 1, shape, input.planLadder);
    // The fit with the fewest steps between 22:00 and 07:00 not declared free (`newNightHandsOn`) is taken first, so the
    // knead stays at the calculated one without night steps when such a fit exists. When no fit clears the busy times, a
    // fit whose steps fall only in the baker's own nights is still one (decision O1: those are night steps, named), taken
    // when it has fewer night steps than the established timing (`plain`) at its best placement.
    let ownNightsSoft = false;
    const clashes = (s: ScheduleResult) => (s.availabilityConflicts ?? []).filter(c => !ownNightsSoft || !c.block.label?.endsWith(' night')).length;
    // Night steps of a plan kneaded `h` hours before the bake, its preferment's start included (round 13: the sweep's two
    // poolish plans gained a night step the dough's steps alone did not show).
    const nightOf = (s: ScheduleResult, h: number) => nightScore([...(s.availabilityActions ?? []),
      ...(prefStartH ? [{ id: 'preferment', at: new Date(+input.bake - (h + prefStartH) * 3600000) }] : [])], input.blocks);
    const nightSteps = (s: ScheduleResult) => nightOf(s, hAt);
    let base: ScheduleResult;
    try { base = build(); } catch { return 'plain'; }
    if (!(base.totalColdHours > 0)) return 'plain';
    const budgetAt = (shape: { rtScale: number; proof?: boolean }) => {
      try {
        const s = build(shape);
        const path = doughThermalPath(s, input.numItems, input.itemWeight, input.hydration, input.kitchenTemp, input.fridgeTemp, doughTempC);
        const b = fermentationBudget(modelIdyPct, path.warmHours, input.kitchenTemp, path.coldHours, input.fridgeTemp, path);
        return { s, b: Number.isFinite(b) ? b : NaN };
      } catch { return { s: null, b: NaN }; }
    };
    const usable = (s: ScheduleResult | null): s is ScheduleResult => !!s && s.totalColdHours > 0 && clashes(s) <= clashes(base) && !s.preparationInvalid;
    // Every 0.05 step of the scale, within the readiness band (round 11, D2: ±10 %, the band the plan's dough is judged
    // ready in; 5 % moved B3's 0.1 % knead by 13 h): fewest night steps, then the scaled bulk-and-proof fit before a proof
    // fit, then the budget nearest the target, then the scale nearest 1.
    type Fit = { shape: { rtScale: number; proof?: true; oneTrip?: true }; night: number; family: number; gap: number };
    const scaled = new Map<string, ReturnType<typeof budgetAt>>();
    const fit = (): Fit | null => {
      let best: Fit | null = null;
      const consider = (shape: Fit['shape'], family: number) => {
        const id = JSON.stringify(shape);
        if (!scaled.has(id)) scaled.set(id, budgetAt(shape));
        const { s, b } = scaled.get(id)!;
        if (!Number.isFinite(b) || !usable(s)) return;
        const gap = Math.abs(b - target);
        if (gap > tolerance) return;
        const next: Fit = { shape, night: nightSteps(s), family, gap };
        const key = (f: Fit) => [f.night, f.family, f.gap, Math.abs(f.shape.rtScale - 1)];
        const a = key(next), c = best ? key(best) : null;
        if (!c) { best = next; return; }
        for (let i = 0; i < a.length; i++) {
          if (Math.abs(a[i] - c[i]) <= 1e-9) continue;
          if (a[i] < c[i]) best = next;
          return;
        }
      };
      const trip = oneTrip ? { oneTrip: true as const } : {};
      for (let k = Math.round(RT_SCALE_MIN * 20); k <= Math.round(RT_SCALE_MAX * 20); k++) consider({ rtScale: k / 20, ...trip }, 0);
      if (BALL_PROOF_STYLES.has(input.styleKey)) for (let k = 21; k <= Math.round(PROOF_SCALE_MAX * 20); k++) consider({ rtScale: k / 20, proof: true, ...trip }, 1);
      return best;
    };
    let chosen = fit();
    if (!chosen && input.blocks.some(b => b.label?.endsWith(' night'))) {
      ownNightsSoft = true;
      const soft = fit();
      ownNightsSoft = false;
      if (!soft) return 'nofit';
      // The established timing's fewest night steps over its window (quarter hours within the time left, no other clash).
      const other = plain();
      let otherNight = Infinity;
      for (let h = other ? Math.ceil(other.to * 4) / 4 : Infinity; other && h <= Math.min(other.from, maximum) + 1e-9; h += 0.25) {
        try {
          const s = buildSchedule(new Date(+input.bake - h * 3600000), input.bake, input.blocks, input.kitchenTemp, input.preheatMin, input.mixerType,
            input.styleKey, input.numItems, input.mixingBatches, false, 1, other.shape ?? input.exitLeadMin, input.planLadder);
          if (s.preparationInvalid || (s.availabilityConflicts ?? []).some(c => !c.block.label?.endsWith(' night'))) continue;
          otherNight = Math.min(otherNight, nightOf(s, h));
        } catch { /* not buildable at this window */ }
      }
      // `fitFirst` (entryPlan's extra candidate): the fit in the baker's nights even when the established timing looks lighter,
      // as that timing's count does not check the preferment (a poolish ripe for a mix in the night is not a plan).
      if (!fitFirst && otherNight < soft.night) return other ?? 'plain';
      chosen = soft;
    }
    if (!chosen) return 'nofit';
    return bandAroundAt(chosen.shape, hAt);
  };
  const atAnchor = solveAt(h0);
  if (atAnchor === 'plain') return plain();
  if (atAnchor !== 'nofit') return atAnchor;
  // Round 27 (H2, the entered-yeast jump: 0.12 % needed 52 h or more, 0.13 % at most 32 h). No fit at the calculated
  // knead: the nearest longer window where one does (an hour at a time, up to 48 h), so an amount a little lower moves
  // the knead a little earlier instead of to the style's far window. A faster amount keeps the established timing. A
  // window can fit only when the slowest and the fastest room-temperature scale bracket the target (the budget rises
  // with the scale); only those are solved. Else the established timing.
  const budgets = (h: number) => {
    const at = (rtScale: number) => {
      try {
        const sched = buildSchedule(new Date(+input.bake - h * 3600000), input.bake, input.blocks, input.kitchenTemp, input.preheatMin, input.mixerType,
          input.styleKey, input.numItems, input.mixingBatches, false, 1, { rtScale }, input.planLadder);
        if (!(sched.totalColdHours > 0) || sched.preparationInvalid) return NaN;
        const path = doughThermalPath(sched, input.numItems, input.itemWeight, input.hydration, input.kitchenTemp, input.fridgeTemp, doughTempC);
        return fermentationBudget(modelIdyPct, path.warmHours, input.kitchenTemp, path.coldHours, input.fridgeTemp, path);
      } catch { return NaN; }
    };
    const lo = at(RT_SCALE_MIN), hi = at(BALL_PROOF_STYLES.has(input.styleKey) ? Math.max(RT_SCALE_MAX, PROOF_SCALE_MAX) : RT_SCALE_MAX);
    return { lo, hi, fits: Number.isFinite(lo) && Number.isFinite(hi) && lo <= target + tolerance && hi >= target - tolerance };
  };
  const bracketed = (h: number) => budgets(h).fits;
  const bracketedBelow = (h: number) => { const b = budgets(h); return Number.isFinite(b.hi) && b.hi < target - tolerance; };
  // Only for an amount slower than the fit at the knead (its budget there below the target at the warmest scale).
  if (!bracketedBelow(h0)) return plain();
  for (let d = 1; d <= 48; d++) for (const h of [h0 + d]) {
    if (h < minimum || h > maximum || !bracketed(h)) continue;
    const found = solveAt(h);
    if (found !== 'plain' && found !== 'nofit') return found;
  }
  return plain();
}

/** Fridge time (round 27, H2, Custom only): the baker's own cold-retard target. Auto (null) is today's plan. */
export const FRIDGE_TIME_CHOICES = [24, 48, 72] as const;
/** The styles a fridge time is offered for: lean commercial doughs with a cold retard (enriched doughs keep their
 *  overnight rule; room-temperature-only styles, rye and levain have none to set). */
export function fridgeTimeOffered(styleKey: string | null | undefined): boolean {
  const style = styleKey ? STYLE_FERM_DEFAULTS[styleKey] : undefined;
  return !!style && style.coldH > 0 && !style.coldHRequired && !isLevainStyle(styleKey!) && styleKey !== 'pain_seigle' && styleKey !== 'pain_au_seigle';
}
/** The plan window (mix to bake, hours) whose dough spends about `coldH` hours in the fridge, and a band of 12 h
 *  either side so the bake time and the baker's busy times (and night rule) come first, the fridge time last
 *  (owner's priority). The yeast follows the plan through the yeast model. Null when the window does not fit in
 *  `maxH` (the time left) or the style's plan has no cold phase there. */
export function fridgeTimeTiming(coldH: number, o: FermentationTimingInput): EnteredYeastTiming | null {
  const maximum = Math.min(96, o.maxH ?? 96), minimum = 2 + o.preheatMin / 60;
  let w = coldH + 6;
  for (let i = 0; i < 8; i++) {
    let cold: number;
    try {
      const sched = buildSchedule(new Date(+o.bake - w * 3600000), o.bake, [], o.kitchenTemp, o.preheatMin, o.mixerType, o.styleKey, o.numItems, o.mixingBatches, false, 1, o.exitLeadMin, o.planLadder);
      cold = sched.totalColdHours;
    } catch { return null; }
    if (!(cold > 0)) return null;
    const gap = coldH - cold;
    if (Math.abs(gap) < 0.125) break;
    w += gap;
  }
  w = Math.round(w * 4) / 4;
  if (!(w <= maximum + 1e-9) || w < minimum) return null;
  return { center: w, from: Math.min(maximum, w + 12), to: Math.max(minimum, w - 12) };
}
/** The longest fridge time whose window fits in `maxH` (the "longest that fits" offer), or null. */
export function longestFittingFridgeTime(o: FermentationTimingInput): number | null {
  for (const h of [...FRIDGE_TIME_CHOICES].reverse()) if (fridgeTimeTiming(h, o)) return h;
  return null;
}

/** The "bake straight from the fridge" variant of a plan whose final fridge exit
 * falls in unavailable time, when it applies: the final room-temperature proof
 * after the cold proof is replaced by the oven's preheat. Offered only when the
 * dough still meets its fermentation target: the dose that times the usual plan
 * (budget 1 on the engine's thermal trajectory) must reach at least 0.9 — the
 * readiness window's lower bound — when the loaves stay cold until the preheat.
 * Returns null when the style, the plan shape or the budget rules it out. */
export function bakeFromFridgeOption(o: {
  start: Date; bake: Date; blocks: AvailabilityBlock[]; kitchenTemp: number; preheatMin: number;
  mixerType: MixerType; styleKey: string; numItems: number; itemWeight: number; mixingBatches: number;
  fridgeTemp: number; hydration: number; isSourdough?: boolean; starterFactor?: number; exitLeadMin?: PlanShape; planLadder?: PlanLadder;
  /** Dough temperature at the mix (°C); the style's target dough temperature by default. */
  doughTempC?: number;
}): { exitAt: Date; budget: number; blocks: AvailabilityBlock[] } | null {
  if (!BAKE_FROM_FRIDGE_STYLES.has(o.styleKey) || !o.blocks.length || +o.bake <= +o.start) return null;
  const plain = o.blocks.map(({ bakeFromFridge: _ignored, ...block }) => block);
  const build = (blocks: AvailabilityBlock[]) => buildSchedule(o.start, o.bake, blocks, o.kitchenTemp, o.preheatMin, o.mixerType, o.styleKey, o.numItems, o.mixingBatches, o.isSourdough ?? isLevainStyle(o.styleKey), o.starterFactor ?? 1, o.exitLeadMin, o.planLadder);
  const base = build(plain);
  if (!base.coldRetard2Start || !base.coldRetard2End || !base.rtWarmupStart) return null;
  const exit = base.coldRetard2End;
  const holder = Math.max(0, plain.findIndex(block => busyHit({ id: 'cold-out-2', at: exit }, +block.from, +block.to)));
  const marked = plain.map((block, index) => index === holder ? { ...block, bakeFromFridge: +o.bake } : block);
  const variant = build(marked);
  if (!variant.coldRetard2End || +variant.coldRetard2End !== +variant.preheatStart || variant.rtWarmupStart || variant.preparationInvalid) return null;
  if (findAvailabilityConflicts(variant.availabilityActions ?? [], plain).length) return null;
  const doughTempC = o.doughTempC ?? TARGET_FDT[o.styleKey] ?? 24;
  const basePath = doughThermalPath(base, o.numItems, o.itemWeight, o.hydration, o.kitchenTemp, o.fridgeTemp, doughTempC);
  const variantPath = doughThermalPath(variant, o.numItems, o.itemWeight, o.hydration, o.kitchenTemp, o.fridgeTemp, doughTempC);
  // The dose that times the usual plan exactly, read on the variant's path.
  const dose = Math.min(1.5, doseForHeq(basePath.heq, 'dough', riseTarget(basePath.endC)));
  const budget = fermentationBudget(dose, variantPath.warmHours, o.kitchenTemp, variantPath.coldHours, o.fridgeTemp, variantPath);
  return budget >= 0.9 ? { exitAt: new Date(variant.coldRetard2End), budget, blocks: marked } : null;
}

/** The bake that takes the dough out of the fridge when the baker is free again and bakes after the
 * shortest workable warm-up (round 6, Thomas: kneaded Thursday 21:00, 20 °C, work 9:00–19:00; the
 * exit for a 20:30 bake fell at 17:45). The exit is the end of the busy time holding the planned one;
 * the bake follows after the warm-up and the shortest final proof (rtWarmupH + 1 h), never before the
 * warm-up ends ahead of the preheat. The mix and every earlier step stay; null when that plan does not
 * hold (another clash, the exit not reached, an invalid preparation) or would not bake earlier than
 * `before` (the later bake already offered). */
export function shortWarmupOption(o: {
  start: Date; bake: Date; blocks: AvailabilityBlock[]; kitchenTemp: number; preheatMin: number;
  mixerType: MixerType; styleKey: string; numItems: number; mixingBatches: number;
  isSourdough?: boolean; starterFactor?: number; before?: Date; planLadder?: PlanLadder;
}): { bake: Date; exitAt: Date; warmMin: number; blocks: AvailabilityBlock[] } | null {
  if (!o.blocks.length || +o.bake <= +o.start) return null;
  const plain = o.blocks.map(({ shortWarmup: _ignored, ...block }) => block);
  const sourdough = o.isSourdough ?? isLevainStyle(o.styleKey);
  const build = (bake: Date, blocks: AvailabilityBlock[]) => buildSchedule(o.start, bake, blocks, o.kitchenTemp, o.preheatMin, o.mixerType, o.styleKey, o.numItems, o.mixingBatches, sourdough, o.starterFactor ?? 1, undefined, o.planLadder);
  const base = build(o.bake, plain);
  if (!base.coldRetard2End || !base.rtWarmupStart || base.preparationInvalid) return null;
  const holder = plain.findIndex(block => busyHit({ id: 'cold-out-2', at: base.coldRetard2End! }, +block.from, +block.to));
  if (holder < 0) return null;
  // The first free quarter at or after the end of that busy time (edges exclusive).
  let exit = Math.ceil(+plain[holder].to / 900000) * 900000;
  for (let guard = 0; guard < 96 && isTimeBlocked(exit, plain, true); guard++) exit += 900000;
  const warmH = o.kitchenTemp >= 30 ? 0.5 : 0.75;
  // Round 59: balls with a time out come out at least their minimum before the bake (ballTimeOut), the oven heating meanwhile.
  const ball = ballTimeOut(o.styleKey, o.kitchenTemp, sourdough);
  const bakeMs = Math.ceil((ball ? exit + Math.max(ball.minH * 3600000, o.preheatMin * 60000)
    : Math.max(exit + (warmH + 1) * 3600000, exit + warmH * 3600000 + o.preheatMin * 60000)) / 900000) * 900000;
  if (bakeMs <= +o.bake || (o.before && bakeMs >= +o.before)) return null;
  const bake = new Date(bakeMs);
  const marked = plain.map((block, index) => index === holder ? { ...block, shortWarmup: bakeMs } : block);
  const variant = build(bake, marked);
  if (variant.preparationInvalid || !variant.coldRetard2End || +variant.coldRetard2End !== exit || !variant.rtWarmupStart) return null;
  if (findAvailabilityConflicts(variant.availabilityActions ?? [], plain).length) return null;
  return { bake, exitAt: new Date(exit), warmMin: Math.round((bakeMs - exit) / 60000), blocks: marked };
}

/** The suggested hydration as a sum: style baseline + oven + kitchen climate + flour type, never below
 * the style's workable minimum. One source for the recipe (calculateRecipe) and the Fine-tune "Why this
 * value?" line (22 Nov 2026 round 9 A: the line added a flour the recipe was not made with, 72 % vs 71 %).
 * Pass the blend the recipe uses (recipeFlourBlend), or its profile. W does not enter it (#151). */
/** Round 57 (1, owner): bassinage, a reserve of the water ("Water 2") added at the end of mixing only if the dough
 *  holds. The Perfect Loaf (dough hydration): hold back "somewhere between 5-10% (usually 10%)", more with an unknown
 *  flour; add it once the gluten has begun to develop; if the dough is "incredibly wet, slack, and sloppy", leave it
 *  out. King Arthur (winter to summer yeast baking): in hot, humid weather "reduce the liquid … by up to 10%". 8 % of
 *  the water sits inside both: at 65 % hydration, Water 1 alone is about 60 %, the 2–3 points a summer cut takes
 *  (the miller's advice in the beginner thread the owner saw: "−2 to −3 % in summer"). Given to a dough of 65 % or
 *  more (what a beginner's hands find hard) that is kneaded by hand (Simple always) or mixed in a kitchen at 26 °C
 *  or more; for those doughs it replaces the automatic −2 of a hot or very humid kitchen: the recipe keeps the full
 *  water and the reserve is the margin. Every other dough keeps the −2. */
export const WATER_RESERVE_SHARE = 0.08;
export const WATER_RESERVE_MIN_HYDRATION = 65;
export const WATER_RESERVE_HOT_C = 26;
export function waterReserveApplies(hydration: number, mixerType: MixerType | undefined, kitchenTemp: number): boolean {
  return hydration >= WATER_RESERVE_MIN_HYDRATION - 1e-9 && (mixerType === 'hand' || kitchenTemp >= WATER_RESERVE_HOT_C);
}

/** Round 60 (g, FB C13: a KitchenAid at 68 % with no water held back): a mixer-kneaded dough above 65 % keeps a
 *  Water 2 too (The Perfect Loaf: hold back 5–10 %, add it once the gluten has begun to develop). Recipe only: the
 *  hydration sum (`recommendedHydration`) keeps its rule for mixers, so the total water is unchanged. */
export function mixerReserveApplies(hydration: number, mixerType: MixerType | undefined): boolean {
  return hydration > WATER_RESERVE_MIN_HYDRATION + 1e-9 && (mixerType === 'stand' || mixerType === 'spiral');
}

/** Round 59: the highest suggested hydration of a style in a home oven (standard, stone or steel), % of flour. */
export const HOME_OVEN_MAX_HYDRATION: Readonly<Record<string, number>> = { contemporary: 70 };

export function recommendedHydration(
  styleKey: string,
  ovenType: AnyOvenType,
  kitchenTemp: number,
  humidity: string,
  blend?: FlourBlend | BlendProfile | null,
  /** Round 57: with the kneading, a dough that takes a water reserve keeps the full water (no hot −2). */
  mixerType?: MixerType,
): { style: number; oven: number; kitchen: number; flour: number; floor: number; total: number; reserve: boolean; cap?: number } {
  const s = ALL_STYLES[styleKey as StyleKey];
  const ovenData = (ovenType in OVEN_TYPES)
    ? OVEN_TYPES[ovenType as OvenType]
    : BREAD_OVEN_TYPES[ovenType as BreadOvenType];
  const style = s?.hydration ?? 64;
  const HYDRATION_FLOOR: Record<string, number> = {
    focaccia: 70, bagel: 55, pita: 58, greek_pita: 62, kebab_bread: 60,
    batbout: 60, laffa: 62, piadina: 48, pan_bagnat: 58, ciabatta: 72, panuozzo: 60,
    neapolitan: 56, contemporary: 65, newyork: 58, roman: 70, pan: 68,
    sourdough: 58, pain_campagne: 68, pain_levain: 70,
    baguette: 65, pain_complet: 68, pain_seigle: 70, pain_au_seigle: 64,
    fougasse: 68, brioche: 52, pain_mie: 55, pain_viennois: 52,
  };
  // Enriched or high-oil styles: fat retains moisture, so oven environment
  // matters less. Apply half the oven hydration delta, rounded to nearest integer.
  // Scientific basis: Modernist Bread Vol. 6 — fat coats gluten strands and
  // reduces water absorption sensitivity to baking environment.
  const ENRICHED_STYLES = new Set(['pan', 'fougasse', 'brioche', 'pain_mie', 'pain_viennois']);
  const ovenDelta = ovenData?.hydrationDelta ?? 0;
  const oven = ENRICHED_STYLES.has(styleKey) || ['focaccia', 'piadina', 'pan_bagnat', 'laffa'].includes(styleKey)
    ? Math.round(ovenDelta / 2) : ovenDelta;
  // Climate is a physical reality, not a UI mode concept.
  const climate = kitchenTemp >= 28 || humidity === 'very-humid' ? -2 : kitchenTemp <= 18 ? 2 : 0;
  const profile = !blend ? null : 'flour1' in blend ? computeBlendProfile(blend) : blend;
  const flour = profile ? Math.max(-5, Math.min(8, profile.hydrationDelta)) : 0;
  // Never go below the style's minimum workable hydration.
  const floor = HYDRATION_FLOOR[styleKey] ?? 55;
  // Round 59 (owner): the contemporary Neapolitan in a home oven (standard, stone or steel) stays at 70 % at most: the
  // home recipes found are at 65–71 % (Sammarco 65, Rossopomodoro LAB 67–71, Forkish 70), and by hand the water reserve
  // keeps Water 1 near 65 %. `cap` says when it acted.
  const homeCap = ovenType === 'home_oven_standard' || ovenType === 'home_oven_steel' ? HOME_OVEN_MAX_HYDRATION[styleKey] : undefined;
  const sum = (kitchen: number) => { let t = style + oven + kitchen; if (profile) t = Math.round((t + flour) * 10) / 10; t = Math.max(floor, t); return homeCap !== undefined ? Math.min(homeCap, t) : t; };
  const capped = (kitchen: number) => homeCap !== undefined && sum(kitchen) < Math.max(floor, profile ? Math.round((style + oven + kitchen + flour) * 10) / 10 : style + oven + kitchen) - 1e-9 ? { cap: homeCap } : {};
  // Round 57 (1): a dough that takes the water reserve keeps the full water; the reserve is its margin.
  const full = sum(Math.max(0, climate));
  // Batch merge: in a hot or very humid kitchen the reserve replaces the −2 only where the full sum sits those 2 points
  // above the floor; else Water 1 could not leave room for a reserve (`waterReserveGrams` → 0: pan at 69 % over its
  // 68 % floor) and the dough would lose the −2 with no reserve in its place. Such doughs keep today's rule.
  const reserveRoom = climate >= 0 || full - floor >= -climate;
  if (mixerType !== undefined && reserveRoom && waterReserveApplies(full, mixerType, kitchenTemp) && !ENRICHED_FORMULAS[styleKey as keyof typeof ENRICHED_FORMULAS]) {
    return { style, oven, kitchen: Math.max(0, climate), flour, floor, total: full, reserve: true, ...capped(Math.max(0, climate)) };
  }
  return { style, oven, kitchen: climate, flour, floor, total: sum(climate), reserve: false, ...capped(climate) };
}

/** Round 57 (1): the grams of the mixing water held back as Water 2 (0 when none): 8 % of the dough's water, to the
 *  5 g, never taking Water 1 below the style's workable minimum, never more than the mixing water, at least 10 g. */
export function waterReserveGrams(waterG: number, mixingWaterG: number, flourG: number, floorPct: number): number {
  const byShare = Math.round(waterG * WATER_RESERVE_SHARE / 5) * 5;
  const aboveFloor = Math.floor(Math.max(0, waterG - flourG * floorPct / 100) / 5) * 5;
  const g = Math.min(byShare, aboveFloor, Math.floor(mixingWaterG * 0.5 / 5) * 5);
  return g >= 10 ? g : 0;
}

export function calculateRecipe(
  styleKey: StyleKey,
  ovenType: AnyOvenType,
  numItems: number,
  itemWeight: number,
  kitchenTemp: number,
  humidity: string,
  schedule: ScheduleResult,
  fridgeTemp: number,
  yeastType: YeastType,
  mode: 'simple' | 'custom',
  mixerType: MixerType = 'hand',           // needed for DDT friction factor
  manualHydration?: number,                // custom mode only
  manualOil?: number,                      // custom mode only
  manualSugar?: number,                    // custom mode only
  flourBlend?: FlourBlend,                 // custom mode only
  prefermentType?: PrefermentType,         // custom mode only
  manualPriorityOverride?: string | null,  // custom mode only
  flourPctOverride?: number,               // custom mode only
  manualSalt?: number,                     // custom mode only
  targetDoughTemp?: number,                // custom mode only — overrides TARGET_FDT
  flourInFridge?: boolean,                 // custom mode only — flour temp = 4°C vs kitchenTemp
  wastePct?: number,                       // mixing loss buffer (bowl loss), % of the total dough
  prefGoesInFridgeOverride?: boolean,      // custom mode only — from SchedulePicker
  feedToMixH?: number,                     // unused since round 115 (A2); kept for the callers' argument order
  prefActualHours?: number,                // actual planned preferment window (prefOffsetH)
  measuredFlourTemp?: number,              // measured temperature at mixing, °C
  measuredPrefermentTemp?: number,         // measured poolish, biga or levain temperature, °C
  totalFlourTarget?: number,               // bread: total formula flour, preferment included
  yeastPctOverride?: number,               // custom: the (final) dough's IDY % of flour chosen by the baker; with a poolish/biga, the final dough's own yeast (round 7)
  starterPctOverride?: number,             // custom, levain: starter % of flour chosen by the baker
  prefYeastPctOverride?: number,           // custom, poolish/biga: the preferment's IDY % of ITS flour chosen by the baker (round 7)
): RecipeResult {
  const s = ALL_STYLES[styleKey];
  const oven = (ovenType in OVEN_TYPES)
    ? OVEN_TYPES[ovenType as OvenType]
    : BREAD_OVEN_TYPES[ovenType as BreadOvenType];
  if (!s || !oven) throw new Error('Unknown style or oven');

  // Blend styles (batbout, pain de campagne…) carry their own flours until the
  // baker chooses another in Custom.
  flourBlend = recipeFlourBlend(styleKey, mode, flourBlend);
  const blendProfile: BlendProfile | null = flourBlend
    ? computeBlendProfile(flourBlend)
    : null;

  const breadProtocol = getBreadProtocol(styleKey);
  const unleavened = breadProtocol?.method === 'unleavened';
  const methodKey = yeastType === 'sourdough' ? 'levain' : prefermentType ?? 'none';
  const protocolIssue = breadProtocol && schedule.preparationInvalid ? 'timing' as const
    : breadProtocol && !breadProtocol.equipment.includes(ovenType) ? 'equipment' as const
    : breadProtocol && !breadProtocol.supportedMixers.includes(mixerType) ? 'method' as const
    : breadProtocol && !unleavened && !breadProtocol.supportedPreferments.includes(methodKey as 'none' | 'poolish' | 'biga' | 'levain') ? 'method' as const : undefined;
  if (unleavened) prefermentType = 'none';
  const enrichedFormula = ENRICHED_FORMULAS[styleKey as keyof typeof ENRICHED_FORMULAS];
  const unsupportedEnrichedMethod = !!enrichedFormula && (yeastType === 'sourdough' || !!prefermentType && prefermentType !== 'none');
  // Published direct-dough formula, explicitly marked if a legacy method is incompatible.
  if (enrichedFormula) { prefermentType = 'none'; if (yeastType === 'sourdough') yeastType = 'instant'; }
  // Hydration: the baker's exact value in Custom, else the suggested sum (recommendedHydration).
  // Round 57: no kneading given (Simple's null) is kneading by hand, as Simple assumes; every caller then agrees.
  const kneading: MixerType = mixerType ?? 'hand';
  const hydrationSum = recommendedHydration(styleKey, ovenType, kitchenTemp, humidity, blendProfile, kneading);
  const hydration0 = hydrationSum.total;
  let hydration: number = mode === 'custom' && manualHydration !== undefined ? manualHydration : hydration0;

  if (unleavened && !(mode === 'custom' && manualHydration !== undefined)) hydration = s.hydration;
  if (enrichedFormula) hydration = enrichedFormula.water + enrichedFormula.milk * ENRICHMENT_WATER_FRACTIONS.milk + enrichedFormula.eggs * ENRICHMENT_WATER_FRACTIONS.eggs + enrichedFormula.butter * ENRICHMENT_WATER_FRACTIONS.butter;
  // Salt
  const saltPct = enrichedFormula ? enrichedFormula.salt : mode === 'custom' && manualSalt !== undefined
    ? manualSalt
    : s.salt;

  // Oil and sugar
  const oil = enrichedFormula ? 0 : mode === 'custom' && manualOil !== undefined
    ? manualOil
    : oven.forceOil !== null ? oven.forceOil : s.oil;

  const sugar = enrichedFormula ? enrichedFormula.sugar : mode === 'custom' && manualSugar !== undefined
    ? manualSugar
    : oven.forceSugar !== null ? oven.forceSugar : s.sugar;

  // Quantities — apply waste buffer if set (any mode since 20 Nov 2026: the page defaults it to
  // 1.5 % for every bake, doughAllowance.ts; undefined here still means none)
  const wasteMult = wastePct !== undefined && wastePct > 0
    ? 1 + wastePct / 100
    : 1;
  let totalDough = Math.round(numItems * itemWeight * wasteMult);
  const hydPct = (enrichedFormula ? enrichedFormula.water : hydration) / 100;
  const ingredientRatio = 1 + hydPct + (enrichedFormula ? (enrichedFormula.milk + enrichedFormula.eggs + enrichedFormula.butter) / 100 : 0) + (saltPct + Math.max(0, oil) + Math.max(0, sugar)) / 100;
  const fixedFlour = styleKey in BREAD_STYLES && Number.isFinite(totalFlourTarget) && totalFlourTarget! >= 50 && totalFlourTarget! <= 25000 ? Math.round(totalFlourTarget!) : undefined;
  let flour = fixedFlour ?? Math.round(totalDough / ingredientRatio);
  let water = 0;
  let salt = 0;
  let oilG = 0;
  let sugarG = 0;

  // Water temperature — DDT (Desired Dough Temperature).
  // FDT varies by style: extensible doughs target lower, enriched higher.
  // flourTemp ≈ kitchenTemp (flour stored at room temperature).
  // The solve itself happens AFTER the preferment is computed — see below —
  // because a cold preferment is 25–55% of the dough mass and the classic
  // 3-factor rule has no term for it.
  const targetFDT = (mode === 'custom' && targetDoughTemp !== undefined)
    ? targetDoughTemp
    : TARGET_FDT[styleKey] ?? 24;
  const flourTemp = typeof measuredFlourTemp === 'number' && Number.isFinite(measuredFlourTemp)
    ? measuredFlourTemp
    : flourInFridge ? fridgeTemp : kitchenTemp;
  const frictionRiseC = mixerFrictionRiseC(mixerType, styleKey);

  // Yeast or sourdough
  let yeast: YeastResult | null = null;
  let sourdough: SourdoughResult | null = null;
  let directNeedIDY: number | undefined;   // whole-dough IDY need — feeds preferment dosing

  const autoPriority = null;
  const effectivePriority = manualPriorityOverride ?? null;

  const prefInFridge = prefGoesInFridgeOverride !== undefined
    ? prefGoesInFridgeOverride
    : prefermentType === 'biga' || (prefermentType === 'poolish' && kitchenTemp >= 26);
  let preferment: ReturnType<typeof computePrefermentRecipe> | null = null;

  // Hours a flour preferment spends warming up after the fridge (fridge poolish) or
  // chilling before the mix (room-temperature poolish in a warm kitchen): its
  // temperature path, for the yeast model, and its temperature at the mix, for the DDT.
  const prefConditioningHours = (prefermentType === 'poolish' || prefermentType === 'biga') ? (prefInFridge ? requiredPrefWarmupH({
    prefermentType: prefermentType as string,
    prefInFridge, styleKey, kitchenTemp, fridgeTemp,
    mixerType, prefermentFlourPct: flourPctOverride, doughMassG: numItems * itemWeight,
    hydrationPct: manualHydration ?? s.hydration, flourTempC: flourTemp,
    targetDoughTemp: mode === 'custom' ? targetDoughTemp : undefined,
  }) : prefermentType === 'poolish' ? schedule.prefermentCooldownHours ?? 0 : 0) : 0;

  // Yeast is an additional ingredient; preferment flour/water are already
  // included in the totals. Re-evaluate the existing dosing rules as flour
  // settles, rather than adding yeast on top of the requested batch weight.
  for (let pass = 0; pass < 4; pass++) {
    water = Math.round(flour * hydPct);
    salt = Math.round(flour * saltPct / 100);
    oilG = oil > 0 ? Math.round(flour * oil / 100) : 0;
    sugarG = sugar > 0 ? Math.round(flour * sugar / 100 * 10) / 10 : 0;
    yeast = null;
    sourdough = null;
    directNeedIDY = undefined;

    if (!unleavened && yeastType === 'sourdough') {
      sourdough = sourdoughGuidance(kitchenTemp, flour, blendProfile?.fermToleranceMultiplier, starterPctOverride);
    } else if (!unleavened) {
      const path = doughThermalPath(schedule, numItems, itemWeight, hydration, kitchenTemp, fridgeTemp, targetFDT);
      yeast = recommendYeast(
        path.warmHours,
        kitchenTemp,
        path.coldHours,
        fridgeTemp,
        yeastType,
        flour,
        effectivePriority,
        styleKey,
        yeastPctOverride !== undefined && (!prefermentType || prefermentType === 'none' || prefermentType === 'poolish' || prefermentType === 'biga')
          ? yeastPctOverride : undefined,
        schedule.totalRTHours,
        path,
      );
      // Flour tolerance reaches the yeast only through the plan (21 Nov 2026,
      // owner): a stronger flour gets a longer cold retard, and the model's
      // dose for those longer hours is already smaller. At a fixed schedule
      // the dose does not depend on the flour; dividing it again by the
      // tolerance counted the flour twice.

      // Enriched doughs (sugar >= 10 % of flour, brioche; pain de mie and viennois, round 125): a fixed dose of
      // 1 % instant yeast of flour replaces the temperature model, which gives
      // about 0.3 % and has no calibration for sugar. French brioche recipes use
      // 15-20 g fresh yeast per 500 g flour (3-4 %, i.e. 1-1.3 % instant), sugar
      // above ~5-6 % measurably slows yeast, and no published curve gives a
      // correction factor, so the classic dose is used as it stands. Only the
      // amount changes; the schedule stays the engine's. A baker-entered amount
      // in Custom still wins. The budget comparison measures the model dose,
      // so its "ready early" note does not apply here.
      if (yeast && fixedYeastDough(styleKey, sugar) && yeastPctOverride === undefined) {
        const conversion = YEAST_TYPES[yeastType]?.conversion ?? 1;
        const pct = ENRICHED_FIXED_IDY_PCT;
        const convertedPct = Math.round(pct * conversion * 10000) / 10000;
        const convertedGrams = Math.round(flour * convertedPct / 100 * 1000) / 1000;
        yeast = {
          ...yeast,
          pct,
          grams: Math.round(flour * pct / 100 * 1000) / 1000,
          convertedPct,
          convertedGrams,
          hitMinFloor: flour * pct / 100 < 0.5,
          maxDosableRTH: null,
          scaleNeeded: convertedGrams < 0.5 ? 'Precision scale (0.1g accuracy) required' : 'Standard kitchen scale is fine',
          warnings: yeast.warnings.filter(w => w.key !== 'fermentationBudget' && w.key !== 'doseFloorRT'),
          fixedEnrichedDose: true,
        };
      }
      // Sugar concentration, strain and water availability all affect leavening.
      // A universal 20% dose increase at 2% flour-basis sugar isn't warranted.
      // The fixed enriched dose above already accounts for its sugar.
      if (yeast && sugar > 5 && !yeast.fixedEnrichedDose) {
        yeast = {...yeast, osmoticStress:true, warnings:[...yeast.warnings,{key:'osmoticStress'}]};
      }
      // Whole-dough leavening requirement (direct-engine IDY grams), captured
      // BEFORE any preferment reduction — this is what the preferment must
      // ultimately deliver, and drives fraction-independent preferment dosing.
      directNeedIDY = yeast ? yeast.grams : undefined;

      // The need of the dough's path from the mix to the bake. With a poolish or
      // biga it is the whole dough's yeast, the preferment's included (`finalDoughYeast`,
      // rounds 151 and 153; docs/YEAST-MODEL.md §6).
    }

    // Compute preferment recipe — climate-aware
    preferment = (yeastType !== 'sourdough' && prefermentType && prefermentType !== 'none' && prefermentType !== 'levain')
      ? computePrefermentRecipe(
          prefermentType, flour, water,
          kitchenTemp, fridgeTemp, prefInFridge,
          flourPctOverride,
          yeastType,
          prefActualHours,
          directNeedIDY,
          prefInFridge ? { warmupH: prefConditioningHours } : { cooldownH: prefConditioningHours },
          prefermentType === 'poolish' || prefermentType === 'biga' ? prefYeastPctOverride : undefined,
        )
      : null;

    // Do not change the pending sourdough model: starter flour and water
    // remain part of the formula totals, not an additional yeast mass.
    const addedYeast = yeastType === 'sourdough' ? 0
      : preferment ? preferment.prefYeastGrams + (preferment.finalYeastGrams ?? 0) : yeast?.convertedGrams ?? 0;
    if (fixedFlour !== undefined) { totalDough = Math.round(flour * ingredientRatio + addedYeast); break; }
    const nextFlour = Math.round((totalDough - addedYeast) / ingredientRatio);
    if (nextFlour === flour || pass === 3) break;
    flour = nextFlour;
  }

  // ── DDT solve ────────────────────────────────────────────────
  // ONE model for every dough: an enthalpy balance over the masses actually
  // in the bowl. The classic 3-factor rule that used to run here is gone.
  //
  // Why it had to go. It weights flour, room air and water a third each.
  // Room air is not in the bowl, and the real thermal split at 60%
  // hydration is water 58% / flour+salt 42%. Those two errors cancel only
  // when the room sits near the target dough temperature — the bakery
  // condition the rule was calibrated in — and they do not cancel in a 30°C
  // tropical kitchen, which is a case this app exists to get right.
  //
  // It also divided the mixer constant by three. That constant is a TRUE
  // temperature rise (MIXER_TYPES.frictionRiseC, validated against King
  // Arthur's published measurement), so every direct dough was getting about
  // a third of the mixing heat it really gets and the water came out warm.
  //
  // A preferment is always declared, cold or at room temperature: its water
  // is locked inside it and is not free water to steer the dough with.
  const isFlourPref = prefermentType === 'poolish' || prefermentType === 'biga';
  let prefTempC = kitchenTemp;
  let prefermentCooldownHours = 0;
  if (isFlourPref && preferment) {
    const prefHydPct = PREFERMENT_TYPES[prefermentType as PrefermentType].hydration;
    const conditioningHours = prefConditioningHours;
    if (!prefInFridge) prefermentCooldownHours = conditioningHours;
    // A cool-spot biga (D1) goes into the mix at the cool spot's temperature.
    const roomPrefC = prefermentType === 'biga' ? bigaCoolTempC(kitchenTemp) : kitchenTemp;
    prefTempC = prefTempAfterWarmup(
      preferment.prefFlour + preferment.prefWater, prefHydPct,
      prefInFridge ? fridgeTemp : roomPrefC, prefInFridge ? kitchenTemp : fridgeTemp, prefermentType === 'biga' && !prefInFridge ? 0 : conditioningHours,
    );
  }
  // The levain's flour and water are ALREADY inside `flour` and `water` — the
  // recipe card proves it by subtracting half the starter back out of each for
  // display and printing "+ Xg via the starter = Yg total". So the balance was
  // not missing mass, it had that mass in the wrong bucket: without this,
  // half the starter's weight in water was solved as if it arrived at the cold
  // water temperature, when a ripe levain goes in at room temperature.
  //
  // kitchenTemp, not fridgeTemp, even for a fridge starter: the sourdough plan
  // emits fridge_out ahead of the mix by warmupH, so a levain that reaches the
  // bowl defaults to room temperature. A measured temperature overrides that
  // assumption for the actual ingredient going into the bowl.
  //
  // The preferment channel is a single bucket, so this only applies when there
  // is no poolish or biga — the same guard the recipe card uses for sdActive.
  const levainForBalance = preferment == null ? sourdough : null;
  const levainInBalance = levainForBalance != null;
  const levainHalfG = levainForBalance != null
    ? Math.round(levainForBalance.starterGramsMid / 2)
    : 0;

  const thermal = solveWaterTempEnthalpy({
    targetFDT, kitchenTemp, flourTemp, friction: frictionRiseC,
    flourG: flour, waterG: water, saltG: salt,
    prefFlourG: levainInBalance ? levainHalfG : (preferment && isFlourPref ? preferment.prefFlour : 0),
    prefWaterG: levainInBalance ? levainHalfG : (preferment && isFlourPref ? preferment.prefWater : 0),
    prefTempC: typeof measuredPrefermentTemp === 'number' && Number.isFinite(measuredPrefermentTemp)
      ? measuredPrefermentTemp
      : levainInBalance ? kitchenTemp : prefTempC,
  });
  const waterTemp = thermal.waterTemp;
  const enrichment: RecipeEnrichment | undefined = enrichedFormula ? {
    milk: Math.round(flour * enrichedFormula.milk / 100),
    eggs: Math.round(flour * enrichedFormula.eggs / 100),
    butter: Math.round(flour * enrichedFormula.butter / 100),
    waterEquivalent: 0,
    waterFractions: ENRICHMENT_WATER_FRACTIONS,
    sourceUrl: enrichedFormula.sourceUrl, formulaVersion: enrichedFormula.formulaVersion,
    unsupportedMethod: unsupportedEnrichedMethod,
    note: enrichmentNote(styleKey, !!yeast?.fixedEnrichedDose, enrichedFormula.eggs > 0),
  } : undefined;
  if (enrichment) enrichment.waterEquivalent = water + enrichment.milk * .87 + enrichment.eggs * .75 + enrichment.butter * .16;
  // All flour-strength, preferment and sugar modifiers have now settled.
  if (yeast) yeast = {...yeast, dilutionTip: commercialDilution(yeast.convertedGrams, water)};

  let flourParts: RecipeResult['flourParts'];
  let prefFlourParts: number[] | undefined;
  if (flourBlend) {
    const hasSecond = !!flourBlend.flour2 && flourBlend.ratio1 < 100;
    const hasThird = hasSecond && !!flourBlend.flour3 && flourBlend.ratio2 !== undefined
      && flourBlend.ratio1 + flourBlend.ratio2 < 100;
    const components = [
      { key: flourBlend.flour1, pct: hasSecond ? flourBlend.ratio1 : 100, custom: flourBlend.brandProduct },
      ...(hasSecond ? [{ key: flourBlend.flour2!, pct: hasThird ? flourBlend.ratio2! : 100 - flourBlend.ratio1, custom: flourBlend.customFlour2Name }] : []),
      ...(hasThird ? [{ key: flourBlend.flour3!, pct: 100 - flourBlend.ratio1 - flourBlend.ratio2!, custom: flourBlend.customFlour3Name }] : []),
    ];
    if (preferment && preferment.prefFlour > 0 && components.length > 1) {
      // Round 52 (3, owner): the blend is the baker's choice for the whole dough: each flour is its chosen share of the
      // total flour (80/20 asked read 84/16 when the blend was applied to the final dough only).
      // Round 52 (A, owner): the poolish or biga takes the STRONGEST flour of the blend (highest W, stated or estimated;
      // else the type's tolerance, then protein) up to that flour's share, the rest from the next strongest, and so on
      // (a biga wants W > 300: Giorilli; Zaghini). The final dough takes the rest of each flour.
      let remaining = flour;
      const grams = components.map((part, index) => { const g = index === components.length - 1 ? remaining : Math.round(flour * part.pct / 100); remaining -= g; return g; });
      // Round 55 (Montréal): one comparable strength per flour (`comparableW`: a stated W, else the W its protein reads
      // on one estimator, else the type's), so a 13.3 % bread flour with no W ranks above a 12.5 % pizza 00.
      const wOf = [flourBlend.w1 ?? flourBlend.wOverride, flourBlend.w2, flourBlend.w3];
      const sourceOf = [flourBlend.w1Source, flourBlend.w2Source, flourBlend.w3Source];
      const manual = flourBlend as FlourBlend & { manualFlour1?: { protein?: number }; manualFlour2?: { protein?: number }; manualFlour3?: { protein?: number } };
      const proteinOf = [manual.manualFlour1?.protein, manual.manualFlour2?.protein, manual.manualFlour3?.protein];
      const strength = (index: number) => { const d = FLOUR_DATA[components[index].key]; return [comparableW({ key: components[index].key, w: wOf[index], source: sourceOf[index], name: components[index].custom, protein: proteinOf[index] }), d.fermTolerance ?? 1, d.protein ?? 0]; };
      const order = components.map((_, i) => i).sort((p, q) => { const a = strength(p), b = strength(q); return b[0] - a[0] || b[1] - a[1] || b[2] - a[2] || p - q; });
      prefFlourParts = components.map(() => 0);
      let need = Math.round(preferment.prefFlour);
      for (const i of order) { const take = Math.min(need, grams[i]); prefFlourParts[i] = take; need -= take; if (need <= 0) break; }
      flourParts = components.map((part, index) => {
        const definition = FLOUR_DATA[part.key];
        return { key: part.key, name: part.custom ?? definition.name, nameFr: part.custom ?? definition.nameFr, grams: grams[index], pct: part.pct };
      });
    } else {
    const primaryFlour = preferment?.prefFlour ?? (sourdough ? Math.round(sourdough.starterGramsMid / 2) : 0);
    const addedFlour = flour - primaryFlour;
    let remaining = addedFlour;
    flourParts = components.map((part, index) => {
      const grams = index === components.length - 1 ? remaining : Math.round(addedFlour * part.pct / 100);
      remaining -= grams;
      const definition = FLOUR_DATA[part.key];
      return { key: part.key, name: part.custom ?? definition.name, nameFr: part.custom ?? definition.nameFr, grams: grams + (index === 0 ? primaryFlour : 0), pct: primaryFlour ? (grams + (index === 0 ? primaryFlour : 0)) / flour * 100 : part.pct };
    });
    }
  }

  // Round 57 (1): the water reserve (Water 2) for a dough that takes one, from the water mixed in the bowl (the final
  // dough's with a preferment, less the levain's water with a starter). The DDT balance above counts all the water at
  // one temperature: both waters are prepared together at the water line's temperature.
  const mixingWater = preferment ? preferment.finalWater : sourdough ? water - (sourdough.starterGramsMid - Math.round(sourdough.starterGramsMid / 2)) : water; // recipeStages levainSplit
  const waterReserve = !enrichment && !unleavened && (waterReserveApplies(hydration, kneading, kitchenTemp) || mixerReserveApplies(hydration, kneading))
    ? waterReserveGrams(water, mixingWater, flour, hydrationSum.floor) : 0;
  return {
    ...(waterReserve > 0 ? { waterReserve } : {}),
    flour, water, salt, saltPct, yeast, sourdough, enrichment, protocolIssue, flourParts, ...(prefFlourParts ? { prefFlourParts } : {}),
    oil: oilG, sugar: sugarG,
    waterTemp, thermal: enrichment ? undefined : {
      idealWaterTemp: thermal.idealWaterTemp,
      doughTempC: thermal.doughTempC,
      freeWaterG: thermal.freeWaterG,
      targetDoughTemp: targetFDT,
      prefermentCooldownHours,
      waterWasClamped: Math.abs(thermal.idealWaterTemp - thermal.waterTemp) > 0.1,
      doughTempResidualC: thermal.doughTempC - targetFDT,
    }, hydration, totalDough,
    autoPriority,
    wastePct: wastePct !== undefined && wastePct > 0 ? wastePct : undefined,
    targetDoughTemp: mode === 'custom' && targetDoughTemp !== undefined ? targetDoughTemp : undefined,
    blendProfile: blendProfile ?? undefined,
    preferment,
  };
}

/** Short provenance note for an enriched formula, in both languages. */
function enrichmentNote(styleKey: string, fixedDose: boolean, eggs: boolean): { en: string; fr: string } {
  const ownRatios = styleKey === 'pain_mie';
  const en = [
    ownRatios ? 'Sandwich-loaf ratios: half water, half milk, butter and a little sugar; direct commercial-yeast version.' : 'Published ingredient ratios; direct commercial-yeast version.',
    fixedDose ? 'Yeast is the usual enriched-dough amount; timing is the app’s estimate, not the source schedule.' : 'Yeast and timing are app estimates, not the source schedule.',
    `Hydration includes estimated water in ${eggs ? 'milk, eggs and butter' : 'milk and butter'}.`,
    'Ingredient temperatures are not modelled.',
    ...(eggs ? ['Weigh eggs without shells; egg wash is separate.'] : []),
  ];
  const fr = [
    ownRatios ? 'Proportions du pain de mie : moitié eau, moitié lait, beurre et un peu de sucre ; version directe à levure boulangère.' : 'Proportions publiées ; version directe à levure boulangère.',
    fixedDose ? 'Levure à la dose habituelle des pâtes enrichies ; durées estimées par l’application, différentes du planning source.' : 'Levure et durées estimées par l’application, différentes du planning source.',
    `Hydratation incluant l’eau estimée ${eggs ? 'du lait, des œufs et du beurre' : 'du lait et du beurre'}.`,
    'Températures de ces ingrédients non modélisées.',
    ...(eggs ? ['Pesez les œufs sans coquille ; dorure à part.'] : []),
  ];
  return { en: en.join(' '), fr: fr.join(' ') };
}

function prefermentLeadHours(prefermentType: PrefermentType): number {
  if (prefermentType === 'none') return 0;
  const p = PREFERMENT_TYPES[prefermentType];
  return 'fermentHoursMax' in p ? p.fermentHoursMax : 0;
}

// ══════════════════════════════════════════
// 5. OVEN / MIXER WARNINGS
// ══════════════════════════════════════════

export function ovenHydrationWarning(
  ovenType: OvenType,
  hydration: number
): string | null {
  if (ovenType === 'pizza_oven') {
    if (hydration > 65) return `${hydration}% is high for a pizza oven. Traditional Neapolitan uses 60–63% at 450°C+.`;
    if (hydration < 58) return `${hydration}% is quite low. Minimum 58% recommended for workable dough.`;
  }
  if (ovenType === 'electric_pizza' && hydration > 68) {
    return `${hydration}% is on the high side for an electric pizza oven. Consider 63–66%.`;
  }
  if (ovenType === 'home_oven_steel' && hydration < 63) {
    return `${hydration}% may produce a dry crust in a home oven. Consider 65–70%.`;
  }
  if (ovenType === 'home_oven_standard' && hydration < 65) {
    return `${hydration}% may be too low for a standard oven. Consider 67–72%.`;
  }
  return null;
}

export function ovenOilWarning(
  ovenType: OvenType,
  oil: number
): string | null {
  if ((ovenType === 'pizza_oven' || ovenType === 'electric_pizza') && oil > 0) {
    return `Oil in dough is not recommended at 450°C+ — it may burn before the crust is cooked.`;
  }
  return null;
}

export function mixerHydrationWarning(
  mixerType: MixerType,
  hydration: number
): string | null {
  const mixer = MIXER_TYPES[mixerType];
  if (hydration > mixer.maxHydration) {
    return `${hydration}% hydration is challenging with a ${mixer.name}. ` +
      `${mixerType === 'hand'
        ? 'Use wet hands and a bench scraper.'
        : 'Add water gradually and scrape the bowl often.'}`;
  }
  return null;
}

// ══════════════════════════════════════════
// 6. TIME UTILITIES
// ══════════════════════════════════════════

// A planned step's time, on the plan's 15-minute grid (see roundToQuarter in utils/units).
export function formatPlanTime(d: Date, locale?: string): string {
  if (!(d instanceof Date) || isNaN(d.getTime())) return '—';
  return formatTime(new Date(Math.round(+d / 900000) * 900000), locale);
}

export function formatTime(d: Date, locale?: string): string {
  if (!(d instanceof Date) || isNaN(d.getTime())) return '—';
  const fr = locale === 'fr';
  const days = fr
    ? ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.']
    : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  // A weekday alone is ambiguous once a plan spans more than a week (a
  // fridge-kept starter): from six days away the date is added.
  // By calendar day (round 26, H6): two folds of one bake read alike ("Rabat 1 · sam. 10h00" stood beside
  // "Rabat 2 · sam. 5 déc. 10h30" when the six days ran out between them).
  const midnight = (ms: number) => { const x = new Date(ms); x.setHours(0, 0, 0, 0); return +x; };
  if (Math.abs(Math.round((midnight(+d) - midnight(Date.now())) / 86400000)) >= 6) {
    const months = fr
      ? ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']
      : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    // Round 48 (4): an American reader reads the month first ("Sun Dec 13").
    if (!fr && usReader()) return `${days[d.getDay()]} ${months[d.getMonth()]} ${d.getDate()} ${formatClock(d, locale ?? 'en')}`;
    return `${days[d.getDay()]} ${d.getDate()} ${months[d.getMonth()]} ${formatClock(d, locale ?? 'en')}`;
  }
  return `${days[d.getDay()]} ${formatClock(d, locale ?? 'en')}`;
}

function toDateTimeLocal(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:00`;
}

function formatHoursSchedule(h: number): string {
  const r = Math.round(h * 4) / 4;
  const w = Math.floor(r);
  const f = r - w;
  if (f === 0)    return `${w}h`;
  if (f === 0.25) return `${w}h15`;
  if (f === 0.5)  return `${w}h30`;
  if (f === 0.75) return `${w}h45`;
  return `${r}h`;
}

export function hoursLabel(h: number, locale = 'en'): string {
  return formatDuration(h, locale);
}

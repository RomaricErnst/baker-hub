'use client';
import { YeastTypeButton } from './YeastChoice';
import { poolishCoolingAt } from '../utils/poolishCoolingAt';
import { starterBuild, starterFeedLabelFor } from '../utils/starterBuild';
import { peakAround } from '../utils/peakTime';
import { starterStepShownTime, inventedStarterHistory } from '../utils/sharedStarter';
import type { StarterEvent } from './SchedulePicker';
import { recommendedFlourName, flourProductName } from '../lib/flourGuidance';
import { prefersBroiler } from '../utils/ovenWords';
import { batchDecimals, mixingBatchPlan, splitAmount } from '../utils/mixingBatches';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { RECIPE_VIEW_KEY, freshYeastMeasure, yeastSpoonDilution, cupsLine, cupsNote, displayVolume, flourCups, iceCubes, isCupKind, measureOf, starterCups, volumeShown, volumeText, type MeasureMode, type RecipeView, type VolumeKind } from '../utils/kitchenMeasures';
import { useTranslations, useLocale } from 'next-intl';
import { commercialDilution, type RecipeResult, type YeastResult, type YeastWarningKey } from '../utils';
import { YEAST_TYPES, PREFERMENT_TYPES, MIXER_TYPES, FLOUR_DATA, type PrefermentType, type FlourBlend } from '../data';
import StarterDestinations from './StarterDestinations';
import { type UnitSystem, displayWeight, displayWeightSplit, displaySaltWeight, displayTemp, formatPercent, formatBakeDateTime, formatPlanClock, roundToQuarter, weightUnits, unitText } from '../utils/units';
import PlanNav from './PlanNav';
import WaterPreparation, { waterSplit, waterGuideLine, waterSteps, type WaterSource, type WaterSettingsProps } from './WaterPreparation';
import { formatPrefermentDose, formatYeastDose, prefermentDilution } from '../utils/prefermentDose';
import { needsScaleHelp, yeastSpoonMeasure, setPercent, DILUTION_BASE_YEAST_G, SCALE_HELP_BELOW_G } from '../utils/yeastMeasure';
import { getBreadProtocol } from '../utils/breadProfiles';
import { eggCountLabel } from '../utils/breadNames';
import { prefermentFlourByPart } from '../utils/recipeStages';
import { recipeStages, stageYeastDoses, levainSplit, levainPlannedPct, type RecipeStage, type StageRow } from '../utils/recipeStages';

interface RecipeOutputProps extends WaterSettingsProps {
  /** Round 60 (d): Fine-tune's verdict on a typed yeast amount the recipe does not use, kept as one line of the note. */
  entryNote?: string | null;
  /** Round 60 (i, audit): one tap where the weights first appear (the Menu keeps the setting).
   *  Round 63 (item 4): an imperial reader's weights alone, grams or ounces (temperatures stay the setting's). */
  onGramsChange?: (grams: boolean) => void;
  afterIngredients?: ReactNode;
  mixerConfirmed?: boolean;
  mixingBatches?: number;
  mixerCapacityG?: number;
  onMixingBatchesChange?: (count: number) => void;
  waterSource?: WaterSource;
  onWaterSourceChange?: (source: WaterSource) => void;
  result: RecipeResult;
  numItems: number;
  itemWeight: number;
  styleName: string;
  styleKey?: string;
  mixerType: string;
  kitchenTemp: number;
  fridgeTemp?: number;
  fermEquivHours: number;
  totalColdHours?: number;
  mode?: 'simple' | 'custom';
  /** Round 41 (1): what the list adds to the weights, the "+ %" and "+ Cups" chips in its header (remembered per
   *  device). Weight is always the main figure. Without `onViewChange` no chips are shown. */
  view?: RecipeView;
  onViewChange?: (view: RecipeView) => void;
  /** Round 41 (2): "Adjust %" under Total while % is on (Simple): Fine-tune for the recipe on screen. */
  onAdjustPct?: () => void;
  /** Round 41 (2): after an adjustment, "Adjusted · Undo" under the list. */
  onUndoAdjust?: (() => void) | null;
  /** Preserve the selected flour identity independently of presentation mode. */
  explicitFlour?: boolean;
  bakeType?: 'pizza' | 'bread';
  ovenType?: string | null;
  prefermentType?: PrefermentType;
  priorityOverride?: string | null;
  onPriorityOverride?: (p: string | null) => void;
  saveStatus?: 'idle' | 'saving' | 'saved' | 'error';
  onSave?: () => void;
  wastePct?: number;
  flourBlend?: FlourBlend;
  units?: UnitSystem;
  starterEvents?: StarterEvent[];
  /** Another live bake builds its levain from the same feed (one jar, two bakes; page.tsx sharedFeedNote). */
  sharedStarterFeed?: SharedFeedNote | null;
  /** Round 66: no shared feed, and the other bake uses the jar while this plan feeds it (jarClashWith): one quiet line. */
  jarClash?: string | null;
  /** Round 66: the jar follows another bake until its mix (jarHandoverFor): its feeds before then, with that bake's amounts. */
  jarSteps?: { before: number; need: { mid: number; max: number } } | null;
  mixingTime?: Date;
  feedTime?: Date | null;
  feed2Time?: Date | null;
  fridgeOutTime?: Date | null;
  starterPeakTime?: Date | null;
  planningMode?: 'last_fed' | 'know_peak';
  usingPeak2?: boolean;
  feedRatio?: 1 | 2 | 4 | 5 | 10;
  starterLocation?: 'rt' | 'fridge';
  /** Round 43: Your plan's Bake Line carries the starter's times and its ready band, so the starter card keeps
   *  its grams, the feeds' amounts and its "Ready when" line only. */
  starterTimesOnPlan?: boolean;
  onEditSetup?: () => void;
  /** Round 57 (3): a biga flour under W 300, said once under the biga stage, with the way to the poolish (no primary). */
  bigaFlourNote?: string | null;
  onSeePoolish?: () => void;
  onShare?: () => void;
}

// ── Helpers ──────────────────────────────────
function wStr(n: number): string {
  if (n <= 0) return '0 g';
  if (n < 1) return `${Math.max(0.1, parseFloat(n.toFixed(1)))} g`;
  // Keep one decimal below 10g — rounding 4.7g yeast to "5 g" here while the
  // mixing order says "4.7g" made the two cards disagree.
  if (n < 10) return `${parseFloat(n.toFixed(1))} g`;
  const rounded = Math.round(n);
  return `${rounded >= 1000 ? rounded.toLocaleString() : rounded} g`;
}

// ── Theme tokens for dark card ────────────────
const D = {
  line:   'rgba(156, 130, 72,0.16)',   // gold-tinted dividers — warm, not cold
  muted:  'var(--char)',  // readable ingredient labels
  sub:    'var(--char)',  // secondary / column headers
};

// The yeast and flour info dots lived here. Flour's guidance is actionable
// ("using plain flour? switch to Custom") and now shows as the row's own
// caption. Yeast's was a principle rather than a fact about that number —
// "less yeast, more time" — repeated on two rows of a table you cook from. It
// belongs with the protocol, not in the ingredient list.

// ── Ingredient row ─────────────────────────────
// Custom shows baker's % in a true column (round 7, owner): right-aligned, tabular figures, at the same x
// on every row of the whole dough and of each stage. Fixed px tracks (not em) so the smaller stage rows
// line up with the whole dough. Simple has no % column at all.
/** How the baker measures, for the volume lines (round 31, design pass B). */
const MeasureCtx = createContext<{ simple: boolean; measure: MeasureMode; cups: boolean; units: UnitSystem; locale: string }>({ simple: false, measure: 'scale', cups: false, units: 'metric', locale: 'en' });
const PctColumn = createContext(false);
/** The stage breakdown's rows: a size smaller than the whole dough's. */
const CompactRows = createContext(false);
const PCT_COL_PX = 64;
const GRAMS_COL_PX = 80;
const rowColumns = (pctCol: boolean) => pctCol ? `minmax(0,1fr) ${PCT_COL_PX}px ${GRAMS_COL_PX}px` : 'minmax(0,1fr) auto';

function PctHeader({ fr }: { fr: boolean }) {
  // Over the two columns; the % label may be wider than its track and runs leftwards, never wrapping.
  return <div data-pct-header style={{ display: 'grid', gridTemplateColumns: rowColumns(true), gap: '0 12px', padding: '0 .1rem', fontSize: 12, color: 'var(--smoke)', fontFamily: 'var(--font-ui)' }}>
    <span />
    <span style={{ display: 'flex', justifyContent: 'flex-end', whiteSpace: 'nowrap' }}>{fr ? '% de farine' : '% of flour'}</span>
    <span style={{ display: 'flex', justifyContent: 'flex-end', whiteSpace: 'nowrap' }}>{fr ? 'Poids' : 'Weight'}</span>
  </div>;
}

function TotalRow({ label, grams, bowl }: { label: string; grams: string; bowl?: string | null }) {
  const pctCol = useContext(PctColumn);
  return <div data-total-dough style={{ display: 'grid', gridTemplateColumns: rowColumns(pctCol), gap: '0 12px', alignItems: 'center', padding: '12px .1rem 0' }}>
    <div style={{ gridColumn: pctCol ? '1 / 3' : undefined, fontSize: '12px', color: D.muted, textTransform: 'uppercase', letterSpacing: '.06em', fontFamily: 'var(--font-ui)' }}>{label}</div>
    <div style={{ fontFamily: 'var(--font-ui)', fontSize: '18px', lineHeight: 1.2, fontWeight: 700, color: 'var(--gold-text)', textAlign: 'right', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>{grams}</div>
    {/* Round 65 (review 15): the bowl allowance on the total itself ("including 13 g for the bowl"), not a line above. */}
    {bowl && <div data-total-bowl style={{ gridColumn: '1 / -1', fontSize: 13, color: D.muted, textAlign: 'right' }}>{bowl}</div>}
  </div>;
}

/** Round 32 (1): in the % column's fixed weight track, an amount with a spoon and a weight ("3 tsp table salt · 18 g",
 *  imperial salt) did not fit 80 px and widened the page by 56 px; it stacks: the spoons, then the salt's name and the
 *  grams on small lines, each inside the track. Any other amount is shown as it is. */
function StackedAmount({ text }: { text: string }) {
  const parts = text.split(' · ');
  if (parts.length !== 2) return <>{text}</>;
  const m = /^(.*?(?:tsp|c\.\u00a0à café|c\. à café))\s+(.+)$/.exec(parts[0]);
  const lines = m ? [m[2], parts[1]] : [parts[1]];
  return <span data-stacked-amount style={{ display: 'inline-block', whiteSpace: 'normal', overflowWrap: 'anywhere', maxWidth: '100%' }}>
    <span style={{ display: 'block' }}>{m ? m[1] : parts[0]}</span>
    {lines.map((l, i) => <span key={i} style={{ display: 'block', fontSize: 12, fontWeight: 400, color: 'var(--smoke)' }}>{l}</span>)}
  </span>;
}

function IngRow({
  label, sub, grams, highlight = false, range = false, advancedPct, noPct = false, wideSub = false, vol, volG,
}: {
  /** The volume of this ingredient (design pass B): a grey line in Simple, and without a scale the amount itself. */
  vol?: VolumeKind;
  volG?: number;
  label: React.ReactNode;
  sub?: React.ReactNode;
  grams: string;
  /** Legacy: the % now comes from advancedPct, in Custom only. */
  pct?: string;
  highlight?: boolean;
  range?: boolean;
  advancedPct?: string;
  noPct?: boolean;
  /** The sub line spans the whole row, so a panel opened from it is not squeezed beside the amount. */
  wideSub?: boolean;
}) {
  const pctCol = useContext(PctColumn);
  const compact = useContext(CompactRows);
  const m = useContext(MeasureCtx);
  // Round 41 (1): weight is always the main figure. With the Cups chip on, a bulk row (flour, water, milk, starter)
  // carries "≈ 5 cups" (none under 15 g); without it, Simple's water keeps its ml line. Spoon items (salt, oil,
  // sugar) keep their spoon line only.
  const cupRow = !!vol && isCupKind(vol);
  const cupLine = cupRow && m.cups && volG !== undefined ? cupsLine(vol, volG, m.units, m.locale) : null;
  const volLine = cupRow
    ? (m.cups ? cupLine : vol !== 'flour' && vol !== 'starter' && volG !== undefined && volumeShown(vol, m) ? volumeText(vol, volG, m.units, m.locale) : null)
    : vol && volG !== undefined && volumeShown(vol, m) ? volumeText(vol, volG, m.units, m.locale) : null;
  if (volLine) {
    const line = cupLine ? <span data-vol data-cups style={{display:'block'}}>{volLine}</span> : <span data-vol style={{display:'block'}}>{volLine}</span>;
    sub = sub ? <>{line}{sub}</> : line;
  }
  const subEl = sub ? (
          <div style={{
            fontSize: '12px',
            color: 'var(--smoke)',
            fontFamily: 'var(--font-ui)',
            marginTop: '.1rem',
            lineHeight: 1.5,
            ...(wideSub ? {gridColumn:'1 / -1'} : {}),
          }}>
            {sub}
          </div>
        ) : null;
  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: rowColumns(pctCol),
      gap: '0 12px',
      alignItems: 'center',
      // Round 67 (04): the weight first at a kitchen scale (18 px bold, tabular), names 16 px, % 14 px; 1 px less padding
      // keeps the table's height.
      padding: compact ? '8px .1rem' : '11px .1rem',
      borderBottom: `1px solid ${D.line}`,
    }}>
      <div style={{ minWidth: 0 }}>
        <div style={{
          fontSize: compact ? '14px' : '16px', lineHeight: compact ? undefined : 1.4,
          fontWeight: highlight ? 600 : 400,
          color: highlight ? 'var(--char)' : D.muted,
          letterSpacing: '.02em',
        }}>
          {label}
        </div>
        {!wideSub && subEl}
      </div>
      {pctCol && <span data-pct style={{ fontSize: compact ? 13 : 14, fontWeight: 400, color: 'var(--smoke)', textAlign: 'right', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', fontFamily: 'var(--font-ui)' }}>{!noPct && advancedPct ? advancedPct : ''}</span>}
      <span data-grams style={{
        fontFamily: 'var(--font-ui)',
        fontSize: range ? '.82rem' : compact ? '15px' : '18px', lineHeight: 1.2,
        fontWeight: compact ? 600 : 700,
        color: 'var(--char)',
        textAlign: 'right',
        whiteSpace: 'nowrap',
        fontVariantNumeric: 'tabular-nums',
      }}>{pctCol ? <StackedAmount text={grams} /> : grams}</span>
      {wideSub && subEl}

    </div>
  );
}

// ── Info cards (light) ────────────────────────
function InfoCard({
  icon, title, body, level = 'info',
}: {
  icon: string;
  title: string;
  body: React.ReactNode;
  level?: 'info' | 'warn' | 'alert' | 'good' | 'poolish';
}) {
  const THEMES = {
    info:    { bg: '#EEF2FA', border: '#C4CDE0', titleColor: '#3A4A6A', bodyColor: 'var(--ash)' },
    warn:    { bg: 'var(--warm)', border: 'var(--gold)', titleColor: 'var(--char)', bodyColor: 'var(--ash)' },
    alert:   { bg: 'var(--warm)', border: 'var(--gold)', titleColor: 'var(--terra)', bodyColor: 'var(--ash)' },
    good:    { bg: 'var(--warm)', border: 'var(--sage)', titleColor: 'var(--sage)', bodyColor: 'var(--ash)' },
    poolish: { bg: '#FDFBF2', border: '#E8D890', titleColor: '#6A5A10', bodyColor: '#4A3A10' },
  };
  const th = THEMES[level];
  return (
    <div style={{
      border: `1.5px solid ${th.border}`,
      borderRadius: '16px',
      padding: '12px 16px',
      background: th.bg,
    }}>
      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '4px' }}>
        <span style={{ fontSize: '15px' }}>{icon}</span>
        <span style={{ fontSize: '13px', fontWeight: 600, color: th.titleColor }}>{title}</span>
      </div>
      <div style={{ fontSize: '12px', color: th.bodyColor, lineHeight: 1.6, paddingLeft: '24px' }}>
        {body}
      </div>
    </div>
  );
}



// ── Starter prep card ─────────────────────────
type SharedFeedNote = { at: number; seed: number; flour: number; water: number; ratio: number; keep: number; otherName?: string;
  /** Round 66: the leading bake's levain, which sizes the jar's feeds before the shared one on both bakes. */
  jarNeed?: { mid: number; max: number };
  /** Round 66: "the pizza dough", where this bake's levain goes. */
  dough?: string;
  /** Round 69 (04): where the shared final feed goes, in bake order: each dough's levain, then what stays in the jar. */
  dests?: { label: string; grams: number; keep?: true }[] };
/** The jar's rest after the dough takes its levain; with a shared feed, after both bakes (round 23, item 3). */
function jarRestLine(fr: boolean, grams: string, shared: boolean): string {
  return shared
    ? (fr ? `Après les deux fournées, il reste ${grams} dans le bocal` : `After both bakes, ${grams} stays in the jar`)
    : (fr ? `Gardez le reste dans le bocal (${grams}) pour la prochaine fois` : `Keep the rest in the jar (${grams}) for next time`);
}
function StarterPrepCard({
  sourdough, feedTime, feed2Time, fridgeOutTime, starterEvents = [], sharedStarterFeed, jarClash, jarSteps, mixingTime,
  starterPeakTime, planningMode, usingPeak2,
  feedRatio, starterLocation, locale, simple = false, timesOnPlan = false,
}: {
  /** Round 43: the times are on Your plan's line; the card lists the feeds' amounts without them. */
  timesOnPlan?: boolean;
  /** Simple says a feed in plain words (round 31, design D): "equal weights of starter, flour and water". */
  simple?: boolean;
  sourdough: { starterGramsMid: number; starterGramsMin: number; starterGramsMax: number } | null;
  starterEvents?: StarterEvent[];
  sharedStarterFeed?: SharedFeedNote | null;
  jarClash?: string | null;
  /** Round 66: the jar follows another bake until its mix (jarHandoverFor): its feeds before then, with that bake's amounts. */
  jarSteps?: { before: number; need: { mid: number; max: number } } | null;
  mixingTime?: Date;
  feedTime?: Date | null;
  feed2Time?: Date | null;
  fridgeOutTime?: Date | null;
  starterPeakTime?: Date | null;
  planningMode?: 'last_fed' | 'know_peak';
  usingPeak2?: boolean;
  feedRatio?: number;
  starterLocation?: string;
  locale: string;
}) {
  if (!sourdough) return null;
  const isFr = locale === 'fr';
  // The app's one date format (EN 12 h, FR 24 h), never the browser's US default.
  const fmtFull = (d: Date) => formatBakeDateTime(d, locale);
  // The peak on the plan's 15-minute grid, as the starter card and the strip write it (peakTime.ts).
  const fmtPeakFull = (d: Date) => formatBakeDateTime(roundToQuarter(d), locale);
  // Canonical saved solver events survive reload and pair each feed with its own peak.
  // Independent legacy scalar props are only a fallback for older sessions.
  // An assumed last feed (Simple starter answer) is not a fact the baker gave.
  // Nor a past fridge spell dated from an estimated or assumed feed (round 9, N: "Refrigerate · Wed 18 Nov").
  const events = starterEvents.filter(event => (event.kind !== 'last_fed' || (event.isActive && !event.assumed)) && !inventedStarterHistory(event)).slice().sort((a,b) => +a.time-+b.time);
  const hasSchedule = !!(events.length || feedTime || starterPeakTime);
  const finalCycle = events.filter(event=>event.kind==='pre_mix' || event.kind==='refresh' || event.kind==='known_peak' || event.kind==='last_fed').at(-1);
  const predictedPeak = finalCycle?.bellPeakTime ?? (finalCycle?.kind==='known_peak' ? finalCycle.time : starterPeakTime);
  // Compare the minutes the baker sees, so 7:45 vs 7:50 reads as 5 min.
  const peakGapMinutes = mixingTime && predictedPeak ? Math.round(+mixingTime / 60000) - Math.round(+predictedPeak / 60000) : null;
  const build = starterBuild(sourdough.starterGramsMid, sourdough.starterGramsMax, feedRatio ?? 1);
  // One jar, two bakes (round 8, S6): what stays in the jar once both doughs have taken theirs.
  const starterLeft = sharedStarterFeed ? sharedStarterFeed.keep : Math.max(build.keep, build.total - sourdough.starterGramsMid);
  // Round 32 (6): without a scale the feed reads in cups and spoons, as the recipe's rows do.
  const m = useContext(MeasureCtx);
  const noScale = m.measure === 'noScale';
  const cupsOf = (kind: 'starter' | 'flour', g: number) => kind === 'flour' ? flourCups(g, m.units, locale) : starterCups(g, m.units, locale);
  // Round 42 (9): weight first with Cups on; the cups follow it.
  const jarAmount = (g: number) => noScale ? `${g} g (≈ ${starterCups(g, m.units, locale)})` : `${g} g`;
  function describeFeed(ratio = feedRatio ?? 1, at?: Date) {
    // One jar, two bakes (round 66): a feed of the jar before the shared one is the leading bake's, with its amounts on
    // both bakes (one number per feed).
    const jar = sharedStarterFeed?.jarNeed && at && +at < sharedStarterFeed.at ? sharedStarterFeed.jarNeed
      : jarSteps && at && +at < jarSteps.before ? jarSteps.need : null;
    const {seed, flour, water, total} = jar ? starterBuild(jar.mid, jar.max, ratio) : starterBuild(sourdough!.starterGramsMid, sourdough!.starterGramsMax, ratio);
    const how = ratio === 1 ? (isFr ? 'Même poids de levain, farine et eau' : 'Equal weights of starter, flour and water')
      : (isFr ? `${ratio} fois plus de farine et d’eau que de levain` : `${ratio} times as much flour and water as starter`);
    if (noScale) {
      const parts = isFr ? `≈ ${cupsOf('starter', seed)} de levain + ${cupsOf('flour', flour)} de farine + ${displayVolume(water, 'water', m.units, locale)} d’eau`
        : `≈ ${cupsOf('starter', seed)} starter + ${cupsOf('flour', flour)} flour + ${displayVolume(water, 'water', m.units, locale)} water`;
      const weights = isFr ? `${simple ? how : `1:${ratio}:${ratio}`} · ${seed} g de levain + ${flour} g de farine + ${water} g d’eau = ${total} g`
        : `${simple ? how : `1:${ratio}:${ratio}`} · ${seed} g starter + ${flour} g flour + ${water} g water = ${total} g`;
      return <>{weights}<span data-feed-cups style={{display:'block'}}>{parts}</span></>;
    }
    void simple; void total;
    return feedParts(seed, flour, water, ratio);
  }
  // Round 69 (04): a feed's parts on one short line under its name and total ("Final feed · 408 g"): "136 g each · starter,
  // flour and water" at 1:1:1, else "1:2:2 · 60 g starter, 120 g flour, 120 g water".
  function feedParts(seed: number, flour: number, water: number, ratio: number) {
    if (ratio === 1 && seed === flour && flour === water) return isFr ? `${seed} g de chaque · levain, farine et eau` : `${seed} g each · starter, flour and water`;
    return isFr ? `1:${ratio}:${ratio} · ${seed} g de levain, ${flour} g de farine, ${water} g d’eau` : `1:${ratio}:${ratio} · ${seed} g starter, ${flour} g flour, ${water} g water`;
  }
  /** The feed's weight, said once beside its name. */
  function feedTotal(ratio = feedRatio ?? 1, at?: Date) {
    if (sharedStarterFeed && at && +at === sharedStarterFeed.at) return sharedStarterFeed.seed + sharedStarterFeed.flour + sharedStarterFeed.water;
    const jar = sharedStarterFeed?.jarNeed && at && +at < sharedStarterFeed.at ? sharedStarterFeed.jarNeed
      : jarSteps && at && +at < jarSteps.before ? jarSteps.need : null;
    return (jar ? starterBuild(jar.mid, jar.max, ratio) : starterBuild(sourdough!.starterGramsMid, sourdough!.starterGramsMax, ratio)).total;
  }
  /** The shared feed's own parts (the sum of both doughs' builds). */
  const sharedParts = (note: SharedFeedNote) => noScale
    ? <>{feedParts(note.seed, note.flour, note.water, note.ratio)}<span data-feed-cups style={{display:'block'}}>{isFr ? `≈ ${cupsOf('starter', note.seed)} de levain + ${cupsOf('flour', note.flour)} de farine + ${displayVolume(note.water, 'water', m.units, locale)} d’eau` : `≈ ${cupsOf('starter', note.seed)} starter + ${cupsOf('flour', note.flour)} flour + ${displayVolume(note.water, 'water', m.units, locale)} water`}</span></>
    : feedParts(note.seed, note.flour, note.water, note.ratio);
  const feedLine = (event: StarterEvent) => sharedStarterFeed && +event.time === sharedStarterFeed.at ? sharedParts(sharedStarterFeed) : describeFeed(event.feedingRatio, event.time);
  // The first of several feeds reads "First feed" on this card (review: "First feed · 204 g"); the last, "Final feed".
  const shownFeeds = events.filter(event => ['refresh','intermediate_refresh','pre_mix'].includes(event.kind) && !(timesOnPlan && event.isPast));
  const feedName = (event: StarterEvent) => shownFeeds.length > 1 && event === shownFeeds[0] && event.kind !== 'pre_mix' ? (isFr ? 'Premier rafraîchi' : 'First feed')
    : starterFeedLabelFor(event, events, isFr) ?? eventLabels[event.kind];
  // Round 69 (04): where the levain goes: each dough's amount, then what stays in the jar (shared: both bakes, in bake order).
  const dests = sharedStarterFeed?.dests ?? [{ label: isFr ? 'Dans la pâte' : 'In the dough', grams: sourdough.starterGramsMid },
    { label: isFr ? 'Reste dans le bocal' : 'Keep in the jar', grams: starterLeft, keep: true as const }];
  const destList = <StarterDestinations dests={dests} amount={jarAmount}/>;
  const eventLabels: Record<string,string> = isFr
    ? {last_fed:'Dernier rafraîchi',refresh:'Rafraîchir',intermediate_refresh:'Rafraîchir',pre_mix:'Rafraîchi final',fridge_in:'Mettre au frigo',fridge_out:'Sortir du frigo',known_peak:'Pic observé / renseigné'}
    : {last_fed:'Last feed',refresh:'Feed',intermediate_refresh:'Feed',pre_mix:'Final feed',fridge_in:'Refrigerate',fridge_out:'Remove from fridge',known_peak:'Observed / stated peak'};
  // Round 65 (style pilot): hairline rows, step names at 16 px, times 16 px semibold in the brand brown.
  const rowStyle = {
    display: 'flex' as const,
    flexDirection: 'column' as const,
    gap: '.15rem',
    borderTop: '1px solid var(--border)',
    paddingTop: 8,
  };
  const labelStyle = {
    fontSize: '16px',
    fontFamily: 'var(--font-ui)',
    color: 'var(--char)',
  };
  const valueStyle = {
    fontSize: '16px',
    fontWeight: 600,
    fontFamily: 'var(--font-ui)',
    color: 'var(--terra)',
    fontVariantNumeric: 'tabular-nums' as const,
  };
  const noteStyle = {
    fontSize: '14px',
    color: 'var(--ash)',
    fontFamily: 'var(--font-ui)',
  };

  return (
    <div style={{
      background: 'var(--cream)',
      borderRadius: '16px',
      border: '1.5px solid var(--border)',
      padding: '16px 20px',
      marginTop: '16px',
      display: 'flex',
      flexDirection: 'column',
      gap: '12px',
    }}>
      {/* Round 69 (04): no amount line above the feeds: the levain's destinations follow the final feed below ("In the dough
          140 g", "Keep in the jar 128 g"); the card's first word is its first step. Without a schedule they lead. */}
      {!hasSchedule && destList}

      {/* Round 66: the other bake uses the jar while this plan feeds it (no shared feed was possible). */}
      {jarClash && <div data-jar-clash style={{fontSize:14,color:'var(--ash)'}}>{jarClash}</div>}

      {/* Scheduled timeline */}
      {hasSchedule && (
        <div style={{ display:'flex', flexDirection:'column', gap: '8px' }}>
          {timesOnPlan && shownFeeds.map((event,index) => <div style={rowStyle} key={`${event.kind}:${index}`} data-starter-feed-row>
            <div style={labelStyle}>{feedName(event)} · <span style={{fontWeight:600,fontVariantNumeric:'tabular-nums'}}>{jarAmount(feedTotal(event.feedingRatio, event.time))}</span></div>
            <div style={{...noteStyle,fontSize:14,color:'var(--char)'}} data-starter-feed-line>{feedLine(event)}</div>
          </div>)}
          {!timesOnPlan && events.length > 0 && events.map((event,index) => <div style={rowStyle} key={`${event.kind}:${index}`}>
            <div style={labelStyle}>{['refresh','intermediate_refresh','pre_mix'].includes(event.kind) ? <>{feedName(event)} · <span style={{fontWeight:600,fontVariantNumeric:'tabular-nums'}}>{jarAmount(feedTotal(event.feedingRatio, event.time))}</span></> : (starterFeedLabelFor(event, events, isFr) ?? eventLabels[event.kind])}</div>
            {/* Fridge steps on the plan's quarter-hour grid (round 8, S8: "8:02am"). */}
            <div style={valueStyle}>{fmtFull(starterStepShownTime(event))}</div>
            {/* The feed shared with another bake: one feed, both amounts (round 8, S6). */}
            {['refresh','intermediate_refresh','pre_mix'].includes(event.kind) && <div style={noteStyle} data-starter-feed-line>{feedLine(event)}</div>}
            {event.bellPeakTime && event.kind !== 'known_peak' && <div style={noteStyle}>{isFr ? 'Pic de ce rafraîchi ' : 'This feed peaks '}{peakAround(event.bellPeakTime, isFr, { day: true })}</div>}
            {['fridge_in','fridge_out'].includes(event.kind) && event.cardNote && <div style={noteStyle}>{event.cardNote}</div>}
          </div>)}
          {!timesOnPlan && !events.length && feedTime && planningMode !== 'know_peak' && (
            <div style={rowStyle}>
              <div style={labelStyle}>
                {usingPeak2
                  ? (isFr ? 'Premier rafraîchi' : 'Feed 1')
                  : (isFr ? 'Rafraîchir' : 'Feed')}
              </div>
              <div style={valueStyle}>{fmtFull(feedTime)}</div>
              <div style={noteStyle}>
                {describeFeed()}
              </div>
            </div>
          )}
          {!timesOnPlan && !events.length && fridgeOutTime && starterLocation === 'fridge' && (
            <div style={rowStyle}>
              <div style={labelStyle}>
                {isFr ? 'Sortir du frigo' : 'Remove from fridge'}
              </div>
              <div style={valueStyle}>{fmtFull(fridgeOutTime)}</div>
            </div>
          )}
          {!timesOnPlan && !events.length && usingPeak2 && feed2Time && (
            <div style={rowStyle}>
              <div style={labelStyle}>
                {isFr ? 'Deuxième rafraîchi' : 'Feed 2'}
              </div>
              <div style={valueStyle}>{fmtFull(feed2Time)}</div>
              <div style={noteStyle}>
                {isFr
                  ? 'Rafraîchi destiné à cette fournée'
                  : 'Active feed for this bake'}
              </div>
            </div>
          )}
          {!timesOnPlan && !events.length && starterPeakTime && (
            <div style={rowStyle}>
              <div style={labelStyle}>
                {isFr ? 'Pic' : 'Peak'}
              </div>
              <div style={valueStyle}>{fmtFull(starterPeakTime)}</div>
            </div>
          )}
          {destList}
          {!timesOnPlan && mixingTime && <div style={rowStyle}><div style={labelStyle}>{isFr ? 'Incorporer au pétrissage' : 'Use when mixing'}</div><div style={valueStyle}>{fmtFull(mixingTime)}</div><div style={noteStyle}>{predictedPeak && peakGapMinutes !== null && (Math.abs(peakGapMinutes)<=30
            // "At" only when the times agree; a mix a few minutes off the peak is "near" it (18 Nov 2026 retention).
            ? (peakGapMinutes===0 ? (isFr ? `Au pic estimé (${fmtPeakFull(predictedPeak)}).` : `At its estimated peak (${fmtPeakFull(predictedPeak)}).`)
              : (isFr ? `Près du pic estimé (${fmtPeakFull(predictedPeak)}).` : `Near its estimated peak (${fmtPeakFull(predictedPeak)}).`))
            : peakGapMinutes<0
            ? (isFr ? `Un peu avant le pic estimé (${fmtPeakFull(predictedPeak)}) : encore en train de monter.` : `A little before its estimated peak (${fmtPeakFull(predictedPeak)}): still rising.`)
            : (isFr ? `Un peu après le pic estimé (${fmtPeakFull(predictedPeak)}) : pas encore retombé.` : `A little after its estimated peak (${fmtPeakFull(predictedPeak)}): not yet collapsed.`))}</div></div>}
        </div>
      )}

      {/* One ready list */}
      <div data-starter-ready style={{fontSize:14,color:'var(--ash)'}}>
        <strong>{isFr ? 'Prêt quand : ' : 'Ready when: '}</strong>{isFr ? 'doublé, bombé, plein de bulles, odeur doucement acidulée.' : 'doubled, domed, full of bubbles, smelling mildly sour.'}
      </div>

      {/* Post-mix maintenance. Not with a shared feed (round 11): the jar still serves the other bake, and the line
          above already says what stays in it. */}
      {!sharedStarterFeed && <div style={{
        ...noteStyle,
        paddingTop: '8px',
        borderTop: '1px solid var(--border)',
        lineHeight: 1.5,
      }}>
        {/* Round 32 (5): a counter starter stays on the counter; only a fridge-kept one goes back. */}
        {/* Round 60 (g, FB C8 "bake once a week, feed every day?"): the jar between bakes, in the same line. */}
        {starterLocation === 'rt'
          ? (isFr ? 'Après avoir prélevé votre levain, rafraîchissez le reste. Entre deux fournées, gardez-le au frigo et rafraîchissez-le chaque semaine.' : 'After taking your starter, feed what remains. Between bakes, keep it in the fridge and feed it weekly.')
          : isFr
          ? 'Après avoir prélevé votre levain, rafraîchissez le reste et remettez-le au frigo ; entre deux fournées, rafraîchissez-le chaque semaine.'
          : 'After taking your starter, feed what remains and return it to the fridge; between bakes, feed it weekly.'}
      </div>}
    </div>
  );
}

// ── Component ─────────────────────────────────
export default function RecipeOutput({
  result, numItems, itemWeight, styleName, styleKey, mixerType, kitchenTemp, fridgeTemp = 6, fermEquivHours, totalColdHours = 0, mode = 'simple', view = { pct: false, cups: false }, onViewChange, onAdjustPct, onUndoAdjust, bakeType = 'pizza', ovenType = null, prefermentType,
  saveStatus, onSave, wastePct, flourBlend, explicitFlour = false, units,
  starterEvents, sharedStarterFeed, jarClash, jarSteps, mixingTime, feedTime, feed2Time, fridgeOutTime, starterPeakTime, planningMode, usingPeak2, feedRatio, starterLocation, starterTimesOnPlan = false,
  entryNote = null, onGramsChange, afterIngredients, mixerConfirmed=false, onEditSetup, bigaFlourNote, onSeePoolish, onShare, measuredWaterTemp, onMeasuredWaterTempChange, waterMethod, onWaterMethodChange, spiralIceConfirmed, onSpiralIceConfirmedChange, mixerCapacityG, mixingBatches, onMixingBatchesChange, waterSource, onWaterSourceChange,
}: RecipeOutputProps) {
  const t = useTranslations();
  const locale = useLocale();
  const u = units ?? 'metric';
  const [viewEverSet] = useState(() => { try { return typeof window === 'undefined' || !!localStorage.getItem(RECIPE_VIEW_KEY); } catch { return true; } });
  // The % column: always in Custom, in Simple with the "+ %" chip (round 41, item 1; round 37's toggle before it).
  const pctView = mode === 'custom' || (view.pct && !!onViewChange);
  const measure = measureOf(view);
  const [viewSaid, setViewSaid] = useState('');
  // Round 42 (5): the Simple sourdough's whole formula is a third view chip; the yeast's "?" opens how to measure it.
  const [formulaOn, setFormulaOn] = useState(false);
  const [yeastHelpOpen, setYeastHelpOpen] = useState(false);
  const wStr = (g: number) => displayWeight(g, u, locale);
  // Salt under an ounce stays in grams (round 27, H5).
  const sStr = (g: number) => displaySaltWeight(g, u, locale);
  // Imperial salt is measured in table-salt spoons (round 29 H1): one note for kosher salt, where the salt line is.
  const inOz = weightUnits(u) === 'imperial';
  const saltNote = inOz ? <span data-salt-note>{t('recipeOutput.kosherSaltNote')}</span> : undefined;
  const formatTimeLabel = (date: Date) => formatBakeDateTime(date,locale);
  const pctStr = (n:number) => n>0&&n<1
    ? n.toLocaleString(locale,{maximumSignificantDigits:2})+(locale==='fr'?' %':'%')
    : formatPercent(n,locale);

  const [showDilution, setShowDilution] = useState(false);
  const [prefWeighOpen, setPrefWeighOpen] = useState(false);

  // Batch splitting — auto-triggered when total dough exceeds mixer default capacity
  const mixerMaxG   = (MIXER_TYPES as Record<string, { maxDoughG?: number }>)[mixerType]?.maxDoughG ?? 9999;
  const totalDoughG = result.totalDough;
  const [batchIndex, setBatchIndex] = useState(0);
  const batchPlan = mixingBatchPlan(result, mixerType, mixingBatches, batchIndex, mixerCapacityG);
  // Hand mixing has no fixed load: the plan stays one dough and the guide carries the advice.
  const needsBatches = batchPlan.suggested > 1;
  // effectiveBatches can be 1 if baker overrides — no Math.max constraint
  const effectiveBatches = batchPlan.count;
  // The mixer as a sentence names it: "your stand mixer", « votre robot pâtissier ».

  const { flour, water, salt, yeast, sourdough, oil, sugar, waterTemp, hydration, totalDough } = result;
  const enrichment = result.enrichment;
  const breadProtocol = getBreadProtocol(styleKey ?? '');
  // A warm kitchen whose water line asks for cooler water (round 26, H6: brioche at 31 °C had no word on its eggs, the
  // dough's main liquid): the eggs and milk go in cold, straight from the fridge, as the water line says for the water.
  const coldLiquids = !!enrichment && kitchenTemp >= 26 && typeof waterTemp === 'number' && waterTemp < kitchenTemp - 2;
  const coldNote = locale === 'fr' ? 'froids, sortis du réfrigérateur' : 'cold, straight from the fridge';
  const enrichmentRows = enrichment ? (['milk','eggs','butter'] as const).filter(key => enrichment[key] > 0).map(key => <IngRow key={key} label={({milk:locale === 'fr' ? 'Lait' : 'Milk',eggs:locale === 'fr' ? 'Œufs sans coquille' : 'Eggs, without shells',butter:locale === 'fr' ? 'Beurre' : 'Butter'})[key]} grams={wStr(enrichment[key])} vol={key === 'milk' ? 'milk' : undefined} volG={enrichment[key]} sub={key === 'eggs' ? (coldLiquids ? `${eggCountLabel(enrichment[key], locale === 'fr')} · ${coldNote}` : eggCountLabel(enrichment[key], locale === 'fr')) : key === 'milk' && coldLiquids ? (locale === 'fr' ? 'froid, sorti du réfrigérateur' : coldNote) : undefined} advancedPct={pctView ? pctStr(enrichment[key] / flour * 100) : undefined} />) : null;
  // Sourdough starter accounting: half the starter is flour, half water
  // (100% hydration). Subtract from the main-dough amounts so the card's
  // total actually tallies. Preferment mode has its own accounting already.
  const sdMid  = sourdough ? sourdough.starterGramsMid : 0;
  const sdHalf = sourdough ? Math.round(sdMid / 2) : 0;
  const sdActive = !!sourdough && result.preferment == null;
  const flourMain = sdActive ? flour - sdHalf : flour;
  // The starter's flour is half of it rounded, its water the rest, so the two add up to the starter (levainSplit).
  const waterMain = sdActive ? water - levainSplit(sdMid).water : water;
  // Keep the buying identity beside its ingredient, not in a distant footer.
  // Only the optional explanation is collapsed; stage/starter quantities below
  // retain their existing accounting and custom blends keep their own names.
  const showSelectedFlour = mode === 'custom' || explicitFlour;
  const guidedFlourGuidance = !showSelectedFlour && styleKey
    ? <span>{recommendedFlourName(styleKey, locale, prefersBroiler())}</span> : undefined;

  // Per-batch: final dough ingredients only.
  // When preferment active: poolish/biga added whole, yeast excluded (already in preferment).
  const hasPref = result.preferment != null;
  const pf = result.preferment;
  const poolishTotalG = hasPref
    ? Math.round((pf?.prefFlour ?? 0) + (pf?.prefWater ?? 0) + (pf?.prefYeastGrams ?? 0))
    : 0;
  const batchFlour = hasPref ? (pf?.finalFlour ?? flour) : flour;
  const batchWater = hasPref ? (pf?.finalWater ?? water) : water;
  const flourPerBatch = batchPlan.portion.flour;
  const waterPerBatch = batchPlan.portion.water;
  const saltPerBatch = batchPlan.portion.salt;
  const poolishPerBatch = hasPref ? batchPlan.portion.preferment : null;
  const yeastPerBatch = batchPlan.portion.yeast || null;
  const batchDoughG = result.totalDough;

  const yeastInfo = yeast as YeastResult | null;
  // Translated yeast name — data.ts names are English-only ("Fresh Yeast"
  // showed untranslated on the FR recipe card)
  const yeastTypeName = yeastInfo
    ? (() => {
        try {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          return (t as any)(`recipe.yeastNames.${yeastInfo.yeastType}`) as string;
        } catch {
          return YEAST_TYPES[yeastInfo.yeastType]?.name ?? yeastInfo.yeastType;
        }
      })()
    : '';

  // Baker's percentages (relative to flour)
  // The hydration the baker set (76 %), not the one rounded grams compute back to (75.9 %).
  const waterPct  = setPercent(water, flour, 0) || Math.round(water / flour * 1000) / 10;
  const saltPct = result.saltPct ?? Math.round(salt / flour * 1000) / 10;
  // Oil and sugar grams are rounded for the scale; show the percentage that
  // was set, not the one the rounded grams compute back to (3 %, not 3.1 %).
  const oilPct    = setPercent(oil, flour, 0);
  const sugarPct  = setPercent(sugar, flour, 1);

  // Computed ingredient total (excl. starter)
  const ingredientTotal = flour + water + salt
    + (yeastInfo ? yeastInfo.convertedGrams : 0)
    + oil + sugar + (enrichment ? enrichment.milk + enrichment.eggs + enrichment.butter : 0);

  const itemLabel = numItems === 1 ? 'ball / loaf' : numItems <= 4 ? 'balls' : 'pieces';

  const isSpiral = mixerType === 'spiral';
  // The water line says how to get the temperature without a thermometer. Only ice has steps
  // worth a toggle. Kneading equipment stays silent here: Simple assumes hand kneading (its
  // effect on the water is a couple of degrees), and Custom sets the equipment explicitly.
  const waterGuide = (grams: number) => waterGuideLine({waterGrams:grams,targetTemp:waterTemp,kitchenTemp,fridgeTemp,source:waterSource,measuredWaterTemp,waterMethod,idealWaterTemp:result.thermal?.idealWaterTemp,directIceSupported:mixerType==='spiral',locale,units:u,noScale:measure==='noScale'?{water:g=>displayVolume(g,'water',u,locale),ice:g=>iceCubes(g,locale)}:undefined});
  // Round 65 (owner, 15 Dec): the water is one total, then at most two numbered steps, only what applies: how to reach the
  // temperature ("Mix 436 g water at 31 °C + 54 g ice — let it melt", the fridge/room split, or its feel) and, with a
  // Water 2, "Start with 465 g · keep 25 g back, add only if the dough holds". No amount said twice, no fold-out. Without
  // a scale, or with a measured water source, the established line and its "how to get it" stay.
  const waterSub = (grams: number, help: React.ReactNode, extra?: React.ReactNode, mixingG?: number, tempOnly = false) => {
    const entered = waterSource === 'tap' || waterSource === 'measured';
    if (measure === 'noScale' || entered) {
      const guide = waterGuide(grams);
      return <><span data-water-temp>{guide.text}</span>{guide.help && <> · <details data-water-help style={{display:'inline'}}><summary style={{display:'inline-flex',alignItems:'center',minHeight:44,cursor:'pointer',color:'var(--terra)'}}>{locale === 'fr' ? 'comment l’obtenir ▾' : 'how to get it ▾'}</summary>{extra}{help}</details></>}{!guide.help && extra}{mixingG !== undefined && reserveLine(mixingG)}</>;
    }
    const ws = waterSteps({waterGrams:grams,targetTemp:waterTemp,kitchenTemp,fridgeTemp,source:waterSource,measuredWaterTemp,waterMethod,idealWaterTemp:result.thermal?.idealWaterTemp,directIceSupported:mixerType==='spiral',locale,units:u});
    const fr = locale === 'fr';
    const [kept, start] = mixingG !== undefined ? waterParts(mixingG) : ['', ''];
    const reserveStep = mixingG !== undefined && reserve > 0 ? reserveWords(start, kept) : null;
    type WStep = { text: string; attr: Record<string, string> };
    const steps: WStep[] = [];
    if (ws.step) steps.push({ text: ws.step, attr: { 'data-water-temp': '' } });
    if (reserveStep) steps.push({ text: reserveStep, attr: { 'data-water-reserve': '' } });
    return <>
      {/* Round 85 (coordinator): the total and temperature are the row's secondary detail, in the small grey of every row's
          sub-line ("At 4°C", like the poolish water's "At room temperature"), never a heading above the actions. */}
      <span data-water-total {...(ws.step ? {} : { 'data-water-temp': '' })} style={{display:'block'}}>{tempOnly ? (fr ? `À ${displayTemp(waterTemp,u,locale)}` : `At ${displayTemp(waterTemp,u,locale)}`) : ws.total}</span>
      {steps.length > 0 && <ol data-water-steps style={{listStyle:'none',margin:'4px 0 0',padding:0,display:'grid',gap:4}}>{steps.map((st, i) => <li key={i} style={{display:'flex',gap:8,fontSize:15,color:'var(--char)'}}>
        {steps.length > 1 && <span aria-hidden="true" style={{fontWeight:700,color:'var(--terra)',minWidth:12}}>{i + 1}</span>}<span {...st.attr}>{st.text}</span></li>)}</ol>}
      {extra}
    </>;
  };
  // Round 57 (1): bassinage. The reserve (Water 2) is prepared with the rest at the water line's temperature and goes in
  // at the end of mixing, only if the dough holds.
  const reserve = result.waterReserve ?? 0;
  // Round 72 (8): this batch's share of the reserve, as Preparation splits each batch (306 g = 268 + 38, 305 g = 268 + 37).
  const finalMixWater = result.preferment ? result.preferment.finalWater : result.sourdough ? result.water - (result.sourdough.starterGramsMid - Math.round(result.sourdough.starterGramsMid / 2)) : result.water;
  const batchReserve = reserve > 0 && finalMixWater > 0 ? Math.min(waterPerBatch, Math.round(reserve * waterPerBatch / finalMixWater)) : 0;
  // Round 85 (owner A): every batch's water and hold-back, as Preparation splits them, to say when the per-batch hold-back
  // does not add up to the whole reserve (2 × 38 g for 75 g: rounding, kept equal; the batch line says so).
  const batchWaters = Array.from({ length: Math.max(1, batchPlan.count) }, (_, i) => splitAmount(batchPlan.totals.water, batchPlan.count, i, batchDecimals('water', batchPlan.totals.water, batchPlan.count)));
  const batchRounded = reserve > 0 && finalMixWater > 0 && batchPlan.count > 1
    && batchWaters.reduce((sum, w) => sum + Math.min(w, Math.round(reserve * w / finalMixWater)), 0) !== reserve;
  const reserveIf = locale === 'fr' ? 'seulement si la pâte tient' : 'only if the dough holds';
  // Round 65 (review 09/10): two short numbered parts of the same water, the temperature (1, the water line) then the
  // split (2): "2 · Start with 412 g; hold back 35 g, only if the dough holds" (no Water 1/Water 2 amounts twice).
  // Round 67 (12): the two parts add up to the water's total as shown (the reserve rounded, the start the remainder).
  const waterParts = (mixingG: number) => displayWeightSplit(mixingG, reserve, u, locale);
  // Round 85 (owner A): one set of words for the reserve wherever the water is split: "Start with 537 g. Hold back 75 g. Add
  // only if the dough holds." / « Commencez avec 537 g. Gardez 75 g de côté. Ajoutez-les seulement si la pâte tient. »
  function reserveWords(start: string, kept: string) {
    return locale === 'fr' ? `Commencez avec ${start}. Gardez ${kept} de côté. Ajoutez-les ${reserveIf}.` : `Start with ${start}. Hold back ${kept}. Add ${reserveIf}.`;
  }
  const reserveLine = (mixingG: number) => reserve > 0 ? <span data-water-reserve style={{display:'block'}}>{reserveWords(waterParts(mixingG)[1], waterParts(mixingG)[0])}</span> : null;
  const waterSubNode = <WaterPreparation readOnly waterGrams={waterMain} targetTemp={waterTemp} kitchenTemp={kitchenTemp} fridgeTemp={fridgeTemp} locale={locale} units={u} source={waterSource} onSourceChange={onWaterSourceChange} measuredWaterTemp={measuredWaterTemp} onMeasuredWaterTempChange={onMeasuredWaterTempChange} waterMethod={waterMethod} onWaterMethodChange={onWaterMethodChange} spiralIceConfirmed={spiralIceConfirmed} onSpiralIceConfirmedChange={onSpiralIceConfirmedChange} targetDoughTemp={result.thermal?.targetDoughTemp} achievedDoughTempC={result.thermal?.doughTempC} waterWasClamped={result.thermal?.waterWasClamped} idealWaterTemp={result.thermal?.idealWaterTemp} directIceSupported={mixerType === 'spiral' && oil === 0 && sugar === 0 && !!styleKey && !['brioche','pain_mie','pain_viennois'].includes(styleKey)} />;
  const finalDoughWaterSubNode = <WaterPreparation readOnly waterGrams={result.preferment?.finalWater ?? waterMain} targetTemp={waterTemp} kitchenTemp={kitchenTemp} fridgeTemp={fridgeTemp} locale={locale} units={u} source={waterSource} onSourceChange={onWaterSourceChange} measuredWaterTemp={measuredWaterTemp} onMeasuredWaterTempChange={onMeasuredWaterTempChange} waterMethod={waterMethod} onWaterMethodChange={onWaterMethodChange} spiralIceConfirmed={spiralIceConfirmed} onSpiralIceConfirmedChange={onSpiralIceConfirmedChange} targetDoughTemp={result.thermal?.targetDoughTemp} achievedDoughTempC={result.thermal?.doughTempC} waterWasClamped={result.thermal?.waterWasClamped} idealWaterTemp={result.thermal?.idealWaterTemp} directIceSupported={mixerType === 'spiral' && oil === 0 && sugar === 0 && !!styleKey && !['brioche','pain_mie','pain_viennois'].includes(styleKey)} />;

  // One rule (utils/yeastMeasure): every dry dose in spoon range gets a spoon
  // measure, and every dose under 1 g gets the weighing help beside it.
  // Round 48 (3): with Cups on, fresh yeast has its spoon too ("≈ ¼ cube (42 g)"), and a dose no spoon reaches reads as
  // a dilution in spoons (the scale's dilution is not offered without a scale).
  const spoonFor = (dose:number,type:string) => measure === 'noScale' && type === 'fresh' ? freshYeastMeasure(dose,locale) : yeastSpoonMeasure(dose,type,locale);
  const spoonDilutionFor = (dose:number,type:string) => measure === 'noScale' && !spoonFor(dose,type) ? yeastSpoonDilution(dose,type,u,locale) : null;
  const yeastSpoon = yeastInfo && spoonFor(yeastInfo.convertedGrams,yeastInfo.yeastType);
  const needsPrecision = !!yeastInfo && needsScaleHelp(yeastInfo.convertedGrams);
  const dilutionTip = yeastInfo && needsPrecision ? commercialDilution(yeastInfo.convertedGrams,waterMain,SCALE_HELP_BELOW_G) : yeastInfo?.dilutionTip;
  // The dilution water comes out of the LIQUID water; ice on the water line stays as it is.
  const mainIceG = waterSplit({waterGrams:waterMain,targetTemp:waterTemp,kitchenTemp,fridgeTemp,source:waterSource,measuredWaterTemp,waterMethod,idealWaterTemp:result.thermal?.idealWaterTemp,
    directIceSupported:mixerType === 'spiral' && oil === 0 && sugar === 0 && !!styleKey && !['brioche','pain_mie','pain_viennois'].includes(styleKey)})?.ice ?? 0;
  const prefermentSpoon = pf && (spoonFor(pf.prefYeastGrams,pf.prefYeastType ?? 'instant') || spoonDilutionFor(pf.prefYeastGrams,pf.prefYeastType ?? 'instant'));
  const prefermentDoseDilution = pf && needsScaleHelp(pf.prefYeastGrams) ? prefermentDilution(pf.prefYeastGrams,pf.prefWater,SCALE_HELP_BELOW_G) : null;
  // Everything is weighed; a dose too small to weigh says so on its own line
  // too (with the spoon size when there is one), so line and card agree.
  function measureHint(spoon:string|null|undefined,tooSmall:boolean) {
    return [spoon, tooSmall ? t('recipeOutput.weighOrDilute') : ''].filter(Boolean).join(' · ');
  }
  // Round 37 (5): "how to weigh it" is a scale method; without a scale it is not offered.
  const smallDoseShown = measure !== 'noScale' && !!yeastInfo && !hasPref && !!(yeastInfo.hitMinFloor || needsPrecision || dilutionTip);
  // Round 42 (5): the row reads the weight and its spoon ("1 g · ≈ ⅓ tsp") and a small "?": the weighing help and
  // the other yeasts' amounts open from it. Fresh yeast shows on the row only when it is the baker's yeast.
  const yeastSub = yeastInfo ? (yeastSpoon || spoonDilutionFor(yeastInfo.convertedGrams,yeastInfo.yeastType) || undefined) : undefined;
  // Round 71 (owner): the other yeasts' amounts are the yeast sheet's (YeastTypeSheet), opened from the type's name.

  const sachetDilutionNote = null;
  const kitchenGrams = (grams: number) => grams >= 10 ? Math.round(grams) : Math.round(grams * 10) / 10;

  // Allowlist approach: only keep warnings about structural issues, never temperature context
  // Which warnings earn a card here. This was a substring allowlist over the
  // warning's English text — 'precision scale', 'poolish', 'not recommended',
  // 'dilution' — and three of those four terms no longer matched anything
  // any warning said, so display depended on wording rather than intent.
  //
  // 'overFermentRT' stays out because the notRecommended card already says it.
  //
  // 'fridgeWarm' is IN as of this change. It had been dark for months, not by
  // decision but because the old substring allowlist never matched its
  // wording. It fires only above 8 C, so it cannot nag the 6 C default, and
  // above 8 C cold fermentation genuinely becomes unpredictable — the baker
  // typed that number themselves, so it is their data and it is actionable.
  const WARN_SHOWN: YeastWarningKey[] = [
    'poolishSuggestion', 'hotClimateRT', 'doseFloorRT', 'fridgeWarm', 'fermentationBudget', 'osmoticStress',
  ];

  // Simple has no preferment choice, so the poolish suggestion would lead nowhere.
  const filteredWarnings = yeastInfo
    ? yeastInfo.warnings.filter(w => WARN_SHOWN.includes(w.key) && !(mode === 'simple' && w.key === 'poolishSuggestion'))
    : [];

  // Suppress explanation if it's purely temperature context
  const EXPLANATION_BLOCKLIST = [
    'kitchen', 'warm', 'hot', 'cool', 'cold', '°c', 'reduced',
    'yeast activity', 'temperature', 'ferment faster', 'ferment more',
  ];
  const showExplanation = yeastInfo
    ? !EXPLANATION_BLOCKLIST.some(term => yeastInfo.explanation.toLowerCase().includes(term))
    : false;

  if (result.protocolIssue) return <section role="alert"><h2>{locale === 'fr' ? 'Réglages à ajuster' : 'Adjust these settings'}</h2><p>{result.protocolIssue === 'equipment' ? (locale === 'fr' ? 'Choisissez un matériel adapté à ce pain.' : 'Choose suitable equipment for this bread.') : result.protocolIssue === 'timing' ? (locale === 'fr' ? 'Prévoyez le temps de mélange, de repos et de façonnage avant cuisson.' : 'Allow time for mixing, resting and shaping before cooking.') : (locale === 'fr' ? 'Cette méthode de levée n’est pas prise en charge pour ce pain.' : 'This leavening method is not supported for this bread.')}</p>{onEditSetup && <button type="button" onClick={onEditSetup} style={{minHeight:44}}>{locale === 'fr' ? 'Modifier les réglages' : 'Edit setup'}</button>}</section>;

  if (enrichment?.unsupportedMethod) return <section role="alert"><h2>{locale === 'fr' ? 'Méthode non prise en charge' : 'Unsupported method'}</h2><p>{locale === 'fr' ? 'Cette formule enrichie nécessite une levure commerciale, sans préferment. Modifiez le choix de levure dans les réglages puis recalculez.' : 'This enriched formula requires commercial yeast without preferment. Update the leavening choice in setup and recalculate.'}</p>{onEditSetup && <button type="button" onClick={onEditSetup}>{locale === 'fr' ? 'Modifier les réglages' : 'Edit setup'}</button>}</section>;

  // How to measure a small yeast dose: opens under the yeast row ("how to weigh it").
  const prefDoseBody = pf && measure !== 'noScale' && needsScaleHelp(pf.prefYeastGrams) ? (<div data-weigh-note style={{background:'var(--cream)',borderRadius:12,padding:'12px 14px',marginTop:6,fontSize:13,lineHeight:1.55,color:'var(--ash)'}}>
            <strong style={{display:'block',color:'var(--char)',fontWeight:600}}>{t('recipeOutput.precisionScaleTitle')}</strong>
            {t('recipeOutput.precisionScaleBody', { amount: formatPrefermentDose(pf.prefYeastGrams,locale) })}
            {(() => {
              const dilution = prefermentDoseDilution;
              if (!dilution) return null;
              const yeastName = t(`recipe.yeastNames.${pf.prefYeastType ?? 'instant'}`).toLowerCase();
              const f = (g:number)=>formatPrefermentDose(g,locale);
              return <p style={{ margin: '8px 0 0' }}>{locale === 'fr'
                ? `Ou mélangez ${DILUTION_BASE_YEAST_G} g de ${yeastName} avec ${DILUTION_BASE_YEAST_G*99} g d’eau. Remuez juste avant de prélever ${f(dilution.solutionGrams)} de ce mélange pour le préferment. Cette portion contient ${f(pf.prefYeastGrams)} de levure et ${f(dilution.waterInSolutionGrams)} d’eau : ajoutez seulement ${f(dilution.remainingWaterGrams)} d’eau supplémentaire au préferment. Jetez le reste du mélange. L’eau de la pâte finale ne change pas.${u==='imperial'?' '+t('recipeOutput.dilutionInGrams'):''}`
                : `Or mix ${DILUTION_BASE_YEAST_G} g of ${yeastName} with ${DILUTION_BASE_YEAST_G*99} g water. Stir just before taking ${f(dilution.solutionGrams)} of this mixture for the preferment. This portion contains ${f(pf.prefYeastGrams)} yeast and ${f(dilution.waterInSolutionGrams)} water: add only ${f(dilution.remainingWaterGrams)} more water to the preferment. Discard the leftover mixture. Final-dough water stays unchanged.${u==='imperial'?' '+t('recipeOutput.dilutionInGrams'):''}`}</p>;
            })()}
          </div>) : null;
  const smallDoseBody = yeastInfo ? (<div data-small-dose style={{display:'flex',flexDirection:'column',gap:10,marginTop:6}}>
          {/* One neutral note (14 Nov 2026 audit: a yellow and a blue box beside the amount). */}
          {(needsPrecision || yeastInfo.hitMinFloor || dilutionTip) && <div data-weigh-note style={{background:'var(--cream)',borderRadius:12,padding:'12px 14px',display:'flex',flexDirection:'column',gap:10,fontSize:13,lineHeight:1.55,color:'var(--ash)'}}>
            {yeastInfo.hitMinFloor && !needsPrecision && <p style={{margin:0}}>{t('recipeOutput.precisionScaleMin')}</p>}
            {needsPrecision && <p style={{margin:0}}><strong style={{display:'block',color:'var(--char)',fontWeight:600}}>{t('recipeOutput.precisionScaleTitle')}</strong>{t('recipeOutput.precisionScaleBody', { amount: formatYeastDose(yeastInfo.convertedGrams, locale) })}</p>}
            {dilutionTip && <p style={{margin:0}}><strong style={{display:'block',color:'var(--char)',fontWeight:600}}>{t('recipeOutput.dilutionTitle')}</strong>{t('recipeOutput.dilutionBody', {
                yeastG: DILUTION_BASE_YEAST_G,
                waterG: dilutionTip.waterG * DILUTION_BASE_YEAST_G,
                // Kitchen-scale precision: whole grams from 10 g, one decimal below.
                solutionG: kitchenGrams(dilutionTip.solutionG),
                waterInSolutionG: kitchenGrams(dilutionTip.waterInSolutionGrams ?? dilutionTip.solutionG * 100 / 101),
                remainingWaterG: kitchenGrams((dilutionTip.remainingWaterGrams ?? waterMain - dilutionTip.solutionG * 100 / 101) - mainIceG),
              })+(mainIceG>0?' '+t('recipeOutput.dilutionIce',{iceG:mainIceG}):'')
                // Imperial bakers read the water line in ounces: say that this method stays in grams.
                +(inOz?' '+t('recipeOutput.dilutionInGrams')+' '+t('recipeOutput.dilutionRemainingImperial',{grams:kitchenGrams((dilutionTip.remainingWaterGrams ?? waterMain - dilutionTip.solutionG * 100 / 101) - mainIceG),ounces:displayWeight((dilutionTip.remainingWaterGrams ?? waterMain - dilutionTip.solutionG * 100 / 101) - mainIceG,'imperial',locale)}):'')}</p>}
          </div>}

  </div>) : null;

  // ── The recipe by stage (round 7, owner's order) ──────────────────────────
  // The whole dough first (the overall formula, baker's % in Custom only), then a smaller breakdown of
  // what to weigh at each stage: the poolish or biga (or the levain build), then the final dough. The
  // stages add up to the whole dough; a direct dough has the whole dough only.
  const stagedPref = !!pf && !!prefermentType && prefermentType !== 'none';
  const staged = stagedPref || sdActive;
  // With a jar shared with another bake, this dough's levain comes from the shared feed, at its ratio (round 20, item 4:
  // the pizza showed its own 1:1:1 build beside the bread's 1:4:4 feed for both).
  const stages = staged ? recipeStages(result, sharedStarterFeed?.ratio ?? feedRatio ?? 1) : [];
  const yeastDoses = pf ? stageYeastDoses([pf.prefYeastGrams, pf.finalYeastGrams ?? 0], locale) : null;
  const custom = mode === 'custom';
  const pctOf = (g: number) => pctView ? pctStr(Math.round(g / flour * 1000) / 10) : undefined;
  const pctOfExact = (g: number) => pctView ? pctStr(g / flour * 100) : undefined;
  const parts = result.flourParts ?? [];
  const flourName = (index: number) => { const part = parts[index]; return part ? flourProductName(locale === 'fr' ? part.nameFr : part.name, locale) : t('recipeOutput.ingredientFlour'); };
  // One named flour reads by its name; the guided default reads "Flour".
  const singleFlourLabel = showSelectedFlour && parts.length === 1 ? flourName(0) : t('recipeOutput.ingredientFlour');
  const prefName = prefermentType ? PREFERMENT_TYPES[prefermentType]?.name ?? '' : '';
  const prefYeastLabel = pf ? t(`recipe.yeastNames.${pf.prefYeastType ?? 'instant'}`) : '';
  const totalDoughLabel = inOz ? wStr(totalDough) : `${totalDough.toLocaleString(locale === 'fr' ? 'fr-FR' : 'en-US')} g`;
  const bowlG = wastePct !== undefined && wastePct > 0 ? Math.round(totalDough * wastePct / (100 + wastePct)) : 0;
  const bowlLine = bowlG > 0 ? (locale === 'fr' ? `dont ${wStr(bowlG)} pour le bol` : `including ${wStr(bowlG)} for the bowl`) : null;
  const levainBuild = sourdough ? starterBuild(sourdough.starterGramsMid, sourdough.starterGramsMax, sharedStarterFeed?.ratio ?? feedRatio ?? 1) : null;
  // One jar, two bakes: the jar's rest after both doughs, the amount the starter card gives (round 9, N: 61 g here, 122 g there).
  const starterLeft = sharedStarterFeed ? sharedStarterFeed.keep : sourdough && levainBuild ? Math.max(levainBuild.keep, levainBuild.total - sourdough.starterGramsMid) : 0;

  const wholeDoughRows = <>
    {/* Several flours with a preferment: one Flour line at 100 %, each flour under it in grams (round 52: the grams are
        the chosen blend of the whole flour; the poolish or biga takes the first flour, the final dough the rest). */}
    {parts.length > 1 && showSelectedFlour
      ? <IngRow label={t('recipeOutput.ingredientFlour')} grams={wStr(flour)} advancedPct={pctView ? formatPercent(100, locale) : undefined}
          sub={<span data-flour-parts style={{display:'flex',flexDirection:'column'}}>{parts.map((part, index) => <span key={`${part.key}-${index}`}>{flourName(index)} · {wStr(part.grams)}</span>)}</span>} />
      : <IngRow label={singleFlourLabel} grams={wStr(flour)} advancedPct={pctView ? formatPercent(100, locale) : undefined} sub={guidedFlourGuidance} vol="flour" volG={flour} />}
    <IngRow label={t('recipeOutput.ingredientWater')} grams={wStr(water)} advancedPct={pctView ? pctStr(waterPct) : undefined} vol="water" volG={water} />
    <IngRow label={t('recipeOutput.ingredientSalt')} grams={sStr(salt)} advancedPct={pctView ? pctStr(saltPct) : undefined} sub={saltNote} vol="salt" volG={salt} />
    {pf && yeastDoses && yeastDoses.shownTotal > 0 && <IngRow label={prefYeastLabel} grams={yeastDoses.total} advancedPct={pctOfExact(pf.prefYeastGrams + (pf.finalYeastGrams ?? 0))} />}
    {oil > 0 && <IngRow label={t('recipeOutput.ingredientOil')} grams={wStr(oil)} advancedPct={pctView ? pctStr(oilPct) : undefined} vol="oil" volG={oil} />}
    {sugar > 0 && <IngRow label={t('recipeOutput.ingredientSugar')} grams={wStr(sugar)} advancedPct={pctView ? pctStr(sugarPct) : undefined} vol="sugar" volG={sugar} />}
    <TotalRow label={t('recipeOutput.totalDough')} grams={totalDoughLabel} bowl={bowlLine} />
  </>;

  // Simple sourdough reads one list, what goes in the bowl (round 31, design D1); the stages stay in Custom.
  const simpleSourdough = mode === 'simple' && !!sourdough && sdActive;
  const lastStarterFeed = starterEvents?.filter(e => ['pre_mix', 'refresh', 'intermediate_refresh'].includes(e.kind) && (!mixingTime || +e.time <= +mixingTime)).sort((a, b) => +a.time - +b.time).at(-1);
  const stageTitle = (key: RecipeStage['key']) => key === 'final' ? t('recipeOutput.finalDoughTitle')
    : key === 'levain' ? (locale === 'fr' ? 'Rafraîchi du levain' : 'Levain build') : prefName;
  const stageRow = (stage: RecipeStage, row: StageRow, index: number) => {
    const key = `${stage.key}-${row.kind}-${row.part ?? ''}-${index}`;
    switch (row.kind) {
      case 'flour': return <IngRow key={key} label={row.part !== undefined ? flourName(row.part) : singleFlourLabel} grams={wStr(row.grams)} advancedPct={stage.key === 'levain' ? undefined : pctOf(row.grams)} vol="flour" volG={row.grams} />;
      case 'water':
        if (stage.key === 'preferment') return <IngRow key={key} label={t('recipeOutput.ingredientWater')} grams={wStr(row.grams)} advancedPct={pctOf(row.grams)} sub={t('recipeOutput.atRoomTemp')} />;
        if (stage.key === 'levain') return <IngRow key={key} label={t('recipeOutput.ingredientWater')} grams={wStr(row.grams)} vol="water" volG={row.grams} />;
        // Round 85 (owner A, supersedes round 57's Water 1 / Water 2 rows here): one Water row with the final dough's total
        // and its %, the target temperature, then the two actions in order: (1) how to prepare all of it (the ice mix, the
        // fridge/room split or its feel; none when there is nothing to prepare) and (2) "Start with 537 g. Hold back 75 g.
        // Add only if the dough holds." The amounts are this stage's own water (the poolish's water is its own row). The
        // actions span the row (`wideSub`), so "Water · 40.1 % · 612 g" stays one line above them.
        if (reserve > 0 && !enrichment) return <IngRow key={key} label={t('recipeOutput.ingredientWater')} grams={wStr(row.grams)} advancedPct={pctOf(row.grams)} sub={waterSub(row.grams, stagedPref ? finalDoughWaterSubNode : waterSubNode, undefined, row.grams, true)} wideSub vol="water" volG={row.grams} />;
        return <IngRow key={key} label={t('recipeOutput.ingredientWater')} grams={wStr(row.grams)} advancedPct={pctOf(row.grams)} sub={!enrichment ? waterSub(row.grams, stagedPref ? finalDoughWaterSubNode : waterSubNode) : undefined} vol="water" volG={row.grams} />;
      case 'salt': return <IngRow key={key} label={t('recipeOutput.ingredientSalt')} grams={sStr(row.grams)} advancedPct={pctView ? pctStr(saltPct) : undefined} vol="salt" volG={row.grams} />;
      case 'oil': return <IngRow key={key} label={t('recipeOutput.ingredientOil')} grams={wStr(row.grams)} advancedPct={pctView ? pctStr(oilPct) : undefined} vol="oil" volG={row.grams} />;
      case 'sugar': return <IngRow key={key} label={t('recipeOutput.ingredientSugar')} grams={wStr(row.grams)} advancedPct={pctView ? pctStr(sugarPct) : undefined} vol="sugar" volG={row.grams} />;
      case 'yeast': {
        const dose = yeastDoses?.parts[stage.key === 'preferment' ? 0 : 1] ?? formatYeastDose(row.grams, locale);
        if (stage.key === 'preferment' && pf) {
          // Round 8 (S1): the column stays the whole dough's flour (it adds up); Custom adds the preferment's own
          // share, as the baker types it in Fine-tune ("0.1% of the poolish flour").
          const ownShare = custom && pf.prefFlour > 0 ? (() => {
            const pct = row.grams / pf.prefFlour * 100;
            const shown = pct < 0.1 ? Math.round(pct * 1000) / 1000 : Math.round(pct * 100) / 100;
            const value = locale === 'fr' ? `${String(shown).replace('.', ',')}\u202f%` : `${shown}%`;
            return locale === 'fr' ? `${value} de la farine ${prefermentType === 'biga' ? 'de la biga' : 'du poolish'}` : `${value} of the ${prefName.toLowerCase()} flour`;
          })() : null;
          const hint = measureHint(prefermentSpoon,false);
          return <IngRow key={key} label={prefYeastLabel} grams={dose} advancedPct={pctOfExact(row.grams)}
          sub={prefDoseBody ? <>{ownShare && <span data-pref-own-share>{ownShare} · </span>}{prefermentSpoon && <span>{prefermentSpoon} · </span>}<details data-yeast-help style={{display:'inline'}} onToggle={e=>setPrefWeighOpen(e.currentTarget.open)}><summary style={{display:'inline',padding:'13px 0',margin:'-13px 0',cursor:'pointer',color:'var(--terra)',listStyle:'none'}}>{prefWeighOpen?t('recipeOutput.weighOrDilute').replace('▾','▴'):t('recipeOutput.weighOrDilute')}</summary>{prefDoseBody}</details></> : (ownShare || hint) ? <>{ownShare && <span data-pref-own-share>{ownShare}</span>}{ownShare && hint ? ' · ' : ''}{hint}</> : undefined}
          wideSub={!!prefDoseBody} />;
        }
        return <IngRow key={key} label={prefYeastLabel} grams={dose} advancedPct={pctOfExact(row.grams)} />;
      }
      case 'preferment': return <IngRow key={key} highlight label={prefermentType === 'biga' ? (locale === 'fr' ? 'Toute la biga' : 'All the biga') : (locale === 'fr' ? `Tout le ${prefName.toLowerCase()}` : `All the ${prefName.toLowerCase()}`)} grams={wStr(Math.round(row.grams))} advancedPct={pctOf(row.grams)} />;
      case 'starter':
        if (stage.key === 'levain') {
          // A shared feed builds this levain at the jar's ratio, and says with which bake (round 23, item 3: the
          // follower read "feed 1:1:1" over 19 / 76 / 76 g, which is 1:4:4).
          const r = sharedStarterFeed?.ratio ?? feedRatio ?? 1;
          const withOther = sharedStarterFeed?.otherName ? (locale === 'fr' ? ` · en commun avec ${sharedStarterFeed.otherName}` : ` · shared with ${sharedStarterFeed.otherName}`) : '';
          if (mode === 'simple') return <IngRow key={key} label={locale === 'fr' ? 'Levain de votre pot' : 'Starter from your jar'} grams={wStr(row.grams)} vol="starter" volG={row.grams} sub={(r === 1 ? (locale === 'fr' ? 'même poids de levain, farine et eau' : 'equal weights of starter, flour and water') : (locale === 'fr' ? `${r} fois plus de farine et d’eau que de levain` : `${r} times as much flour and water as starter`)) + withOther} />;
          return <IngRow key={key} label={locale === 'fr' ? 'Levain de votre pot' : 'Starter from your jar'} grams={wStr(row.grams)} sub={locale === 'fr' ? `Levain liquide · 100 % d’hydratation · rafraîchi 1:${r}:${r}${withOther}` : `Liquid starter · 100% hydration · feed 1:${r}:${r}${withOther}`} />;
        }
        // Simple sourdough (round 31, design D): the starter as the baker sees it, bubbly, with the feed it comes from.
        if (simpleSourdough) {
          const fed = lastStarterFeed ? (locale === 'fr' ? `Issu du rafraîchi de ${formatPlanClock(starterStepShownTime(lastStarterFeed), locale)}. ` : `From the feed at ${formatPlanClock(starterStepShownTime(lastStarterFeed), locale)}. `) : '';
          const keepLine = sharedStarterFeed ? jarRestLine(locale === 'fr', wStr(starterLeft), true) + '.' : (locale === 'fr' ? `Gardez le reste (${wStr(starterLeft)}) dans le pot.` : `Keep the rest (${wStr(starterLeft)}) in the jar.`);
          return <IngRow key={key} highlight label={locale === 'fr' ? 'Levain, bien actif' : 'Starter, bubbly'} grams={wStr(row.grams)} sub={`${fed}${keepLine}`} vol="starter" volG={row.grams} />;
        }
        // The levain's % is the % it was sized from (round 9, S4): its grams are rounded to 5 g, so grams ÷ flour moved
        // with the flour's weight (15.9 % Manitoba, 16.5 % all-purpose) though no flour changes the starter.
        return <IngRow key={key} highlight label={locale === 'fr' ? 'Levain' : 'Levain'} grams={wStr(row.grams)} advancedPct={pctView && sourdough ? pctStr(levainPlannedPct(sourdough)) : pctOf(row.grams)} sub={jarRestLine(locale === 'fr', wStr(starterLeft), !!sharedStarterFeed)} vol="starter" volG={row.grams} />;
    }
  };
  const chillAt = stagedPref && mixingTime ? poolishCoolingAt(mixingTime, result) : null;
  const stagesSection = staged ? (
    // Visually secondary: smaller rows under the whole dough, one block per stage, in the order it is made.
    <section data-recipe-stages aria-label={locale === 'fr' ? 'Par étape' : 'By stage'} style={{display:'flex',flexDirection:'column',gap:24,marginTop:12}}>
      {stages.map(stage => <div key={stage.key} data-stage={stage.key}>
        <h3 style={{ fontFamily: 'var(--font-ui)', fontSize: '15px', fontWeight: 600, color: 'var(--char)', margin: '0 0 2px' }}>{stageTitle(stage.key)}</h3>
        <CompactRows.Provider value>
          {stage.rows.map((row, index) => stageRow(stage, row, index))}
        </CompactRows.Provider>
        {stage.key === 'preferment' && prefermentType === 'biga' && bigaFlourNote && <p data-biga-flour-note style={{margin:'8px 0 0',fontSize:14,color:'var(--ash)'}}>{bigaFlourNote}{onSeePoolish && <>{' '}<button type="button" data-biga-see-poolish onClick={onSeePoolish} style={{minHeight:44,padding:'10px 4px',border:0,background:'transparent',font:'inherit',fontSize:14,color:'var(--terra)',textDecoration:'underline',textUnderlineOffset:3,cursor:'pointer'}}>{locale === 'fr' ? 'Voir le poolish' : 'See the poolish'}</button></>}</p>}
        {stage.key === 'preferment' && chillAt && <p style={{margin:'8px 0 0',fontSize:14,color:'var(--ash)'}}>{t('recipeOutput.chillPoolishAt',{time:formatTimeLabel(chillAt)})}</p>}
      </div>)}
    </section>
  ) : null;

  // Round 41 (1): one view control in the list's header. Two toggle chips, 44 px, aria-pressed; on, a cream fill and a
  // brown border (never a filled brown button: one primary per screen). Custom always has its % column, so only Cups.
  // Round 68 (08): off, they read as quiet text buttons (no outline), so the "Ingredients" heading leads; 44 px kept.
  const fr = locale === 'fr';
  const setView = (next: RecipeView, said: string) => { onViewChange?.(next); setViewSaid(said); };
  const chip = (on: boolean, label: string, name: string, onTap: () => void, key: string) => <button key={key} type="button" data-view-chip={key} aria-pressed={on} aria-label={name} onClick={onTap}
    style={{minHeight:44,minWidth:44,padding:'0 10px',borderRadius:20,border:on?'1.5px solid var(--terra)':'1px solid transparent',background:on?'var(--cream)':'transparent',color:on?'var(--char)':'var(--terra)',font:'inherit',fontSize:14,fontWeight:on?600:500,whiteSpace:'nowrap',cursor:'pointer',fontVariantNumeric:'tabular-nums'}}>
    <span aria-hidden="true">{on ? '✓ ' : '+ '}{label}</span>
  </button>;
  const viewChips = onViewChange ? <div data-view-chips style={{display:'flex',gap:6,flex:'0 0 auto',alignItems:'center',marginLeft:'auto'}}>
    {mode === 'simple' && chip(view.pct, '%', fr ? 'Afficher les pourcentages du boulanger' : 'Show baker’s percentages',
      () => setView({...view, pct: !view.pct}, view.pct ? (fr ? 'Pourcentages masqués' : 'Percentages hidden') : (fr ? 'Pourcentages affichés' : 'Percentages shown')), 'pct')}
    {chip(view.cups, fr ? 'Tasses' : 'Cups', fr ? 'Afficher les tasses, approximatives' : 'Show cups, approximate',
      () => setView({...view, cups: !view.cups}, view.cups ? (fr ? 'Tasses masquées' : 'Cups hidden') : (fr ? 'Tasses affichées' : 'Cups shown')), 'cups')}
    {simpleSourdough && chip(formulaOn, fr ? 'Formule' : 'Formula', fr ? 'Afficher la formule complète' : 'Show the whole formula',
      () => { setFormulaOn(v => !v); setViewSaid(formulaOn ? (fr ? 'Formule masquée' : 'Formula hidden') : (fr ? 'Formule affichée' : 'Formula shown')); }, 'formula')}
    <span className="bh-visually-hidden" aria-live="polite" data-view-said>{viewSaid}</span>
  </div> : null;
  const quietLink: React.CSSProperties = {minHeight:44,padding:'10px 0',border:0,background:'transparent',font:'inherit',fontSize:14,color:'var(--terra)',textDecoration:'underline',textUnderlineOffset:3,cursor:'pointer'};
  const afterList = <>
    {pctView && mode === 'simple' && onAdjustPct && <div data-adjust-pct-row style={{display:'flex',justifyContent:'flex-end',margin:'-14px 0 0'}}>
      <button type="button" data-adjust-pct onClick={onAdjustPct} style={quietLink}>{fr ? 'Ajuster les %' : 'Adjust %'}</button>
    </div>}
    {onUndoAdjust && <p data-adjusted style={{margin:'-8px 0 0',fontSize:14,color:'var(--ash)'}}>
      {fr ? 'Ajusté' : 'Adjusted'}{' · '}<button type="button" data-adjust-undo onClick={onUndoAdjust} style={quietLink}>{fr ? 'Annuler' : 'Undo'}</button>
    </p>}
    {/* Round 48 (3): one quiet hint for a reader who may have no scale (a US reader, imperial units) and has never
        touched the view chips; it goes for good once either chip is used. Not shown in metric (scales are usual). */}
    {!view.cups && onViewChange && u === 'imperial' && !viewEverSet && <p data-cups-hint style={{margin:'-8px 0 0',fontSize:14,color:'var(--ash)'}}>
      {fr ? 'Pas de balance ? ' : 'No scale? '}<button type="button" onClick={() => setView({...view, cups: true}, fr ? 'Tasses affichées' : 'Cups shown')} style={quietLink}>{fr ? 'Afficher les tasses' : 'Show cups'}</button>
    </p>}
    {view.cups && onViewChange && <p data-cups-note style={{margin:'-8px 0 0',fontSize:13,lineHeight:1.5,color:'var(--smoke)'}}>{cupsNote(u, locale)}</p>}
  </>;
  return (
    <MeasureCtx.Provider value={{ simple: mode === 'simple', measure, cups: view.cups && !!onViewChange, units: u, locale }}>
    <div className="bh-recipe-output" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

      {/* ── Compact header row ───────────────────── */}
      {/* The first ingredient row sits as close under this heading as the plan's under its own (16 Nov 2026). */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, flexWrap: simpleSourdough ? 'wrap' : undefined,
        padding: '0 .1rem', marginBottom: '-12px',
      }}>
        <div style={{ flex: '1 1 auto', minWidth: 0 }}>
          {/* A section of the Recipe page: the site's section-title style, under the bake's title. */}
          <h2 id="bh-whole-dough-title" className="bh-section-title" style={{ margin: '0 0 .2rem' }}>
            {simpleSourdough ? (locale === 'fr' ? 'Ce qui va dans le saladier' : 'What goes in the bowl') : staged ? (locale === 'fr' ? 'Pâte complète' : 'Whole dough') : (locale === 'fr' ? 'Ingrédients' : 'Ingredients')}
          </h2>
          {/* Round 60 (i, audit: an en-US reader started in ounces and °F and did not know where to change it): one quiet
              tap to grams where the weights first appear; after it, the way back for the rest of the visit. */}
          {/* Round 63 (item 4): the switch turns the WEIGHTS only ("Show grams" / "Show ounces"); temperatures and inches
              stay the reader's setting, so grams with °F is one tap (the switch used to turn °C on too). */}
          {onGramsChange && u === 'imperial' && <button type="button" data-units-toggle onClick={() => onGramsChange(inOz)}
            style={{minHeight:44,padding:'10px 0',border:0,background:'transparent',font:'inherit',fontSize:14,color:'var(--terra)',textDecoration:'underline',textUnderlineOffset:3,cursor:'pointer'}}>
            {inOz ? (fr ? 'Afficher en grammes' : 'Show grams') : (fr ? 'Afficher en onces' : 'Show ounces')}</button>}
          {/* The recipe is the recipe: timing lives in Preparation. */}
        </div>
        {viewChips}
      </div>

      {/* Round 31, item 10: an oven bread has no line here ("This bread's shaping and baking are in Preparation…" added nothing). */}
      {breadProtocol && (breadProtocol.method === 'unleavened' || breadProtocol.cooking === 'boil-bake' || breadProtocol.cooking === 'griddle') && <p style={{fontSize:15,lineHeight:1.5,margin:0}}>{breadProtocol.method === 'unleavened'
        ? (locale === 'fr' ? 'Sans levure : un repos couvert détend la pâte avant de l’abaisser.' : 'Unleavened: a covered rest relaxes the dough before rolling.')
        : breadProtocol.cooking === 'boil-bake'
          ? (locale === 'fr' ? 'Prévoyez une casserole pour le pochage, puis une plaque pour la cuisson au four.' : 'Have a pan ready for poaching, then a baking tray for the oven.')
          : breadProtocol.cooking === 'griddle'
            ? (locale === 'fr' ? 'Cuisson à la poêle ou sur une plaque : gardez les pains cuits couverts pour qu’ils restent souples.' : 'Cook on a skillet or griddle; keep cooked breads covered to stay soft.')
            : null}</p>}

      <PctColumn.Provider value={pctView}>
      {simpleSourdough ? <>
        <section data-bowl-list aria-labelledby="bh-whole-dough-title">
          {stages.find(stage => stage.key === 'final')?.rows.map((row, index) => stageRow(stages.find(stage => stage.key === 'final')!, row, index))}
        </section>
        {<div data-whole-formula hidden={!formulaOn} style={{marginTop:4}}>
          <section data-whole-dough aria-label={locale === 'fr' ? 'Pâte complète' : 'Whole dough'}>{wholeDoughRows}</section>
          {stagesSection}
        </div>}
      </> : staged ? <>
        <section data-whole-dough aria-labelledby="bh-whole-dough-title">
          {pctView && <PctHeader fr={locale === 'fr'} />}
          {wholeDoughRows}
        </section>
        {stagesSection}
      </> : <>
        {pctView && <PctHeader fr={locale === 'fr'} />}
        {/* Direct dough: the whole dough only. */}
        <div>

          {result.flourParts?.length ? result.flourParts.map((part, index) => { const grams = part.grams - (sdActive && index === 0 ? sdHalf : 0); return <IngRow key={`${part.key}-${index}`} label={flourProductName(locale === 'fr' ? part.nameFr : part.name,locale)} grams={wStr(grams)} noPct={sdActive} pct={pctStr(grams / flour * 100)} highlight advancedPct={pctView && !sdActive ? pctStr(grams / flour * 100) : undefined} />; }) : <IngRow
            label={t('recipeOutput.ingredientFlour')}
            grams={wStr(flourMain)}
            vol="flour" volG={flourMain}
            noPct={sdActive}
            pct="100%"
            highlight
            advancedPct={pctView ? formatPercent(100, locale) : undefined}
            sub={showSelectedFlour && flourBlend ? (() => {
              const f1 = FLOUR_DATA[flourBlend.flour1];
              const f1DisplayName = (flourBlend.brandProduct ? flourProductName(flourBlend.brandProduct,locale) : undefined) ?? (locale === 'fr' ? f1.nameFr : f1.name);
              const f1Weight = Math.round(flourMain * flourBlend.ratio1 / 100);
              if (!flourBlend.flour2 || flourBlend.ratio1 >= 100) {
                return <span style={{ fontFamily: 'var(--font-ui)', fontSize: '12px', color: 'var(--smoke)' }}>{f1DisplayName}</span>;
              }
              const f2 = FLOUR_DATA[flourBlend.flour2];
              const hasF3 = !!flourBlend.flour3 && flourBlend.ratio2 !== undefined && (100 - flourBlend.ratio1 - flourBlend.ratio2) > 0;
              const p2 = hasF3 ? flourBlend.ratio2! : 100 - flourBlend.ratio1;
              const p3 = hasF3 ? 100 - flourBlend.ratio1 - p2 : 0;
              const f2Weight = hasF3 ? Math.round(flourMain * p2 / 100) : flourMain - f1Weight;
              const f3Weight = hasF3 ? flourMain - f1Weight - f2Weight : 0;
              const f3 = hasF3 ? FLOUR_DATA[flourBlend.flour3!] : null;
              return (
                <span style={{ fontFamily: 'var(--font-ui)', fontSize: '12px', color: 'var(--smoke)' }}>
                  {flourBlend.ratio1}% {f1DisplayName} ({wStr(f1Weight)})
                  {' · '}
                  {formatPercent(p2, locale)} {flourBlend.customFlour2Name ?? (locale === 'fr' ? f2.nameFr : f2.name)} ({wStr(f2Weight)})
                  {hasF3 && f3 && <>{' · '}{formatPercent(p3, locale)} {flourBlend.customFlour3Name ?? (locale === 'fr' ? f3.nameFr : f3.name)} ({wStr(f3Weight)})</>}
                </span>
              );
            })() : <>
              {guidedFlourGuidance}
              {sdActive && (
              <span style={{ display: 'block', fontFamily: 'var(--font-ui)', fontSize: '12px', color: 'var(--smoke)' }}>
                {locale === 'fr' ? `+ ${wStr(sdHalf)} de farine apportés par le levain, soit ${wStr(flour)} au total` : `+ ${wStr(sdHalf)} flour from the starter, ${wStr(flour)} in total`}
              </span>
              )}
            </>}
          />}
          {/* Round 85: with a reserve the two actions span the row, as in Custom's final dough (the sentences are longer). */}
          {water > 0 && <IngRow label={t('recipeOutput.ingredientWater')} grams={wStr(sdActive ? waterMain : water)} vol="water" volG={sdActive ? waterMain : water} noPct={sdActive} pct={pctStr(waterPct)} wideSub={reserve > 0 && !enrichment} sub={
            !enrichment ? <>{waterSub(waterMain, waterSubNode, sdActive ? <span style={{display:'block'}}>{locale === 'fr' ? `${wStr(sdHalf)} d’eau sont déjà dans le levain indiqué ci-dessous.` : `${wStr(sdHalf)} water is already in the starter shown below.`}</span> : undefined, sdActive ? waterMain : water)}</> : undefined} advancedPct={pctView ? pctStr(waterPct) : undefined} />}
          {mode==='custom' && flourBlend?.flour2 && <p className="bh-key-detail">{[flourBlend.flour1,flourBlend.flour2,flourBlend.flour3].filter(Boolean).map((key,index)=>{
            const ratio=index===0?flourBlend.ratio1:index===1?(flourBlend.flour3?flourBlend.ratio2??0:100-flourBlend.ratio1):100-flourBlend.ratio1-(flourBlend.ratio2??0);
            const flourType=FLOUR_DATA[key as keyof typeof FLOUR_DATA];
            return ratio>0 ? `${locale==='fr'?flourType.nameFr:flourType.name} ${formatPercent(ratio,locale)}` : null;
          }).filter(Boolean).join(' · ')} ({locale==='fr'?'farine ajoutée au pétrissage':'flour added at mixing'})</p>}
          {enrichmentRows}
          {enrichment && (styleKey === 'brioche' || styleKey === 'pain_viennois') && <p data-egg-wash style={{margin:'8px 0 0',fontSize:14,color:'var(--smoke)'}}>{locale === 'fr' ? 'Pour la dorure (facultatif) : 1 œuf battu' : 'For the egg wash (optional): 1 beaten egg'}</p>}
          <IngRow label={t('recipeOutput.ingredientSalt')}  grams={sStr(salt)}  pct={pctStr(saltPct)} noPct={sdActive} advancedPct={pctView ? pctStr(saltPct) : undefined} sub={saltNote} vol="salt" volG={salt} />

          {yeastInfo && (
            <IngRow
              label={<YeastTypeButton name={yeastTypeName} fr={locale === 'fr'} />}
              sub={<>{yeastSub && <span>{yeastSub} </span>}{smallDoseShown && <button type="button" data-yeast-help aria-expanded={yeastHelpOpen} aria-label={locale === 'fr' ? 'Comment mesurer la levure' : 'How to measure the yeast'} onClick={() => setYeastHelpOpen(v => !v)}
                style={{display:'inline-flex',alignItems:'center',justifyContent:'center',minWidth:44,minHeight:44,padding:0,margin:'-12px -10px',border:0,background:'transparent',font:'inherit',cursor:'pointer',verticalAlign:'middle'}}><span aria-hidden="true" style={{display:'inline-flex',alignItems:'center',justifyContent:'center',width:22,height:22,borderRadius:11,border:yeastHelpOpen?'1.5px solid var(--terra)':'1px solid var(--border)',background:yeastHelpOpen?'var(--cream)':'transparent',color:'var(--terra)',fontSize:13,fontWeight:600}}>?</span></button>
                }{smallDoseShown && <span data-yeast-help-body hidden={!yeastHelpOpen} style={{display:yeastHelpOpen?'block':'none'}}>{smallDoseBody}</span>}</>}
              wideSub={yeastHelpOpen && smallDoseShown}
              grams={formatYeastDose(yeastInfo.convertedGrams, locale)}
              pct={pctStr(yeastInfo.convertedPct)}
              advancedPct={pctView ? pctStr(yeastInfo.convertedPct) : undefined}
            />
          )}

          {/* Round 8 (owner D3): no "Adjust yeast dose" (flavour/speed) on the Recipe in Custom: Custom sets its
              yeast in Fine-tune. Simple never showed it. */}

          {sachetDilutionNote && (
            <div style={{ padding: '.2rem .1rem 4px', borderBottom: `1px solid ${D.line}` }}>
              <button
                onClick={() => setShowDilution(v => !v)}
                style={{
                  background: 'none', border: 'none', cursor: 'pointer', padding: 0,
                  fontSize: '12px', color: 'var(--char)',
                  fontFamily: 'var(--font-ui)', textDecoration: 'underline',
                  textUnderlineOffset: '2px',
                }}
              >
                {showDilution ? t('recipeOutput.dilutionHide') : t('recipeOutput.dilutionShow')}
              </button>
              {showDilution && (
                <div style={{ fontFamily: 'var(--font-ui)', fontSize: '12px', color: 'var(--char)', marginTop: '4px', lineHeight: 1.55 }}>
                  {sachetDilutionNote}
                </div>
              )}
            </div>
          )}

          {sourdough && (
            <IngRow
              label={t('recipeOutput.starterLabel')}
              sub={mode === 'simple' ? undefined : locale === 'fr' ? 'Levain liquide · 100 % d’hydratation' : 'Liquid starter · 100% hydration'}
              grams={wStr(sdMid)}
              vol="starter" volG={sdMid}
              // Same weight styling as every other ingredient; the % sits beside it in Custom.
              // The % of the weight shown, not the range it was chosen from.
              noPct={sdActive}
              advancedPct={pctView ? pctStr(Math.round(sdMid / flour * 1000) / 10) : undefined}
            />
          )}

          {oil > 0 && (
            <IngRow label={t('recipeOutput.ingredientOil')} grams={wStr(oil)} pct={pctStr(oilPct)} noPct={sdActive} advancedPct={pctView ? pctStr(oilPct) : undefined} vol="oil" volG={oil} />
          )}

          {sugar > 0 && (
            <IngRow label={t('recipeOutput.ingredientSugar')} grams={wStr(sugar)} pct={pctStr(sugarPct)} noPct={sdActive} advancedPct={pctView ? pctStr(sugarPct) : undefined} vol="sugar" volG={sugar} />
          )}

          {/* TOTAL DOUGH row */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '0 24px', alignItems: 'center', padding: '12px .1rem 0', marginTop: '.1rem' }}>
            <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--char)', fontFamily: 'var(--font-ui)' }}>
              {t('recipeOutput.totalDough')}
            </div>
            <div style={{ fontFamily: 'var(--font-ui)', fontSize: '15px', fontWeight: 700, color: 'var(--gold-text)', textAlign: 'right', whiteSpace: 'nowrap' }}>
              {inOz ? wStr(totalDough) : `${totalDough.toLocaleString(locale === 'fr' ? 'fr-FR' : 'en-US')} g`}
            </div>
            {bowlLine && <div data-total-bowl style={{ gridColumn: '1 / -1', fontSize: 13, color: 'var(--smoke)', textAlign: 'right' }}>{bowlLine}</div>}

          </div>
        </div>
      </>}
      </PctColumn.Provider>
      {afterList}
      {afterIngredients}

      {/* The fermentation container question is gone: nothing used its answer (14 Nov 2026). */}

      {/* ── Batch splitting callout ──────────────────────────────── */}
      {(needsBatches || effectiveBatches > 1) && (
        // Round 72 (8): one quiet row that opens in place ("Mix in 2 batches ▾" / « Pétrir en 2 fois ▾ »); Preparation gives the
        // batch amounts in full. The mixer's limit (round 70 (2)) is said inside.
        <details data-mix-batches style={{ margin: 0 }}>
          <summary className="bh-chevron" style={{ minHeight: 44, display: 'flex', alignItems: 'center', cursor: 'pointer', fontSize: 15, color: 'var(--terra)' }}>{locale === 'fr' ? `Pétrir en ${effectiveBatches} fois` : `Mix in ${effectiveBatches} batches`}</summary>
          <div style={{ fontSize: '12px', color: '#5A4A10', lineHeight: 1.65, fontFamily: 'var(--font-ui)', margin: '4px 0 8px' }}>
            {hasPref
              // Round 70 (2): a mixer type does not tell its rated load: ask the baker to check it, per batch.
              ? <>{t('recipeOutput.largeBatchFinalDough', { weight: wStr(Math.round(batchDoughG / Math.max(1, effectiveBatches))), n: effectiveBatches })}</>
              : <>{t('recipeOutput.largeBatchTotal', { weight: wStr(Math.round(totalDoughG / Math.max(1, effectiveBatches))), n: effectiveBatches })}</>
            }
          </div>
          {batchPlan.overCapacity && <p role="alert">{locale === 'fr' ? 'Cette pétrissée dépasse la capacité indiquée du pétrin.' : 'This batch exceeds the stated mixer capacity.'}</p>}
          {effectiveBatches > 1 && <label data-batch-picker style={{display:'inline-flex',alignItems:'center',gap:8,minHeight:44}}>{locale === 'fr' ? 'Afficher la pétrissée' : 'Show batch'} <select value={batchPlan.active} onChange={e=>setBatchIndex(Number(e.target.value))} style={{minHeight:44,minWidth:64,padding:'8px 10px',fontSize:16,border:'1px solid var(--border)',borderRadius:8,background:'var(--paper, #fff)',color:'var(--char)'}}>{Array.from({length:effectiveBatches},(_,i)=><option key={i} value={i}>{i+1} / {effectiveBatches}</option>)}</select></label>}
          {/* Per-batch breakdown */}
          <div style={{ background: 'white', borderRadius: '16px', padding: '12px 16px', border: '1px solid #E8D890', marginBottom: '12px' }}>
            {/* Round 55 (Montréal: "(2 × ~792 G)"): no capitals, so a unit stays a unit. */}
            <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--smoke)', fontFamily: 'var(--font-ui)', marginBottom: '8px' }}>
              {hasPref ? t('recipeOutput.batchHeader', { n: effectiveBatches, weight: wStr(Math.round(batchDoughG / effectiveBatches)) }) : t('recipeOutput.batchHeaderSimple', { n: effectiveBatches, weight: wStr(Math.round(totalDoughG / effectiveBatches)) })}
            </div>
            {[
              ...(poolishPerBatch !== null ? [{
                label: prefermentType === 'biga' ? t('recipeOutput.ingredientBiga') : t('recipeOutput.ingredientPoolish'),
                value: wStr(Math.round(poolishPerBatch)),
                highlight: false,
                isTotal: false,
              }] : []),
              // Round 55 (Montréal): a blend's flours each on their own row, as the guide's batch table has them.
              ...(() => {
                const parts = result.flourParts && result.flourParts.length > 1 ? result.flourParts : null;
                if (!parts) return [{ label: hasPref ? t('recipeOutput.flourFinalDough') : t('recipe.flour'), value: wStr(Math.round(flourPerBatch)), highlight: false, isTotal: false }];
                const pref = hasPref ? prefermentFlourByPart(result) : parts.map(() => 0);
                const finals = parts.map((p, i) => Math.max(0, p.grams - (pref[i] ?? 0)));
                const sum = finals.reduce((a, b) => a + b, 0) || 1;
                let left = Math.round(flourPerBatch);
                return parts.map((p, i) => { const g = i === parts.length - 1 ? left : Math.round(flourPerBatch * finals[i] / sum); left -= g;
                  return { label: `${locale === 'fr' ? p.nameFr : p.name}${hasPref ? (locale === 'fr' ? ' (pâte finale)' : ' (final dough)') : ''}`, value: wStr(g), highlight: false, isTotal: false }; }).filter(row => row.value !== wStr(0));
              })(),
              // Round 70 (10): with a reserve the batch's water reads as Preparation gives it. Round 85 (owner A): the batch's
              // total first, then the split, "306 g each · 268 g now + 38 g held" ("each" only when every batch has it).
              { label: hasPref ? t('recipeOutput.waterFinalDough') : t('recipe.water'), value: reserve > 0 ? (() => { const [held, now] = displayWeightSplit(Math.round(waterPerBatch), batchReserve, u, locale);
                  const each = batchWaters.every(w => w === batchWaters[0]);
                  return locale === 'fr' ? `${wStr(Math.round(waterPerBatch))}${each ? ' chacune' : ''} · ${now} maintenant + ${held} en réserve` : `${wStr(Math.round(waterPerBatch))}${each ? ' each' : ''} · ${now} now + ${held} held`; })() : wStr(Math.round(waterPerBatch)), highlight: false, isTotal: false },
              { label: t('recipe.salt'), value: sStr(Math.round(saltPerBatch)), highlight: false, isTotal: false },
              ...(yeastPerBatch !== null ? [{
                label: yeastTypeName || (locale === 'fr' ? 'Levure' : 'Yeast'),
                value: formatYeastDose(yeastPerBatch,locale),
                highlight: false,
                isTotal: false,
              }] : []),
              ...(['starter','oil','sugar','milk','eggs','butter'] as const).filter(key=>batchPlan.portion[key]>0).map(key=>({label:({milk:locale==='fr'?'Lait':'Milk',eggs:locale==='fr'?'Œufs sans coquille':'Eggs, without shells',butter:locale==='fr'?'Beurre':'Butter',starter:locale==='fr'?'Levain':'Starter',oil:locale==='fr'?'Huile':'Oil',sugar:locale==='fr'?'Sucre':'Sugar'})[key],value:wStr(batchPlan.portion[key]),highlight:false,isTotal:false})),
              { label: t('recipeOutput.batchTotal'), value: wStr(Math.round(batchPlan.total)), highlight: true, isTotal: true },
            ].map((row, i) => (
              <div key={i} style={{
                display: 'flex', justifyContent: 'space-between',
                fontSize: '12px', fontFamily: 'var(--font-ui)',
                color: row.isTotal ? '#3D3530' : '#3D3530',
                padding: '.12rem 0',
                borderTop: row.isTotal ? '1px solid #E8D890' : 'none',
                paddingTop: row.isTotal ? '.4rem' : '.12rem',
                marginTop: row.isTotal ? '.2rem' : 0,
              }}>
                <span style={{ fontWeight: row.isTotal ? 600 : 400 }}>{row.label}</span>
                <span style={{ fontWeight: 600 }}>{row.value}</span>
              </div>
            ))}
          </div>
          {/* Round 85 (owner A): the batch amounts are the ones to follow when the batches are mixed apart; when the hold-back
              is rounded per batch (2 × 38 g for 75 g), the line says the batch amounts are rounded. */}
          {effectiveBatches > 1 && <p data-batch-follow style={{ margin: '0 0 12px', fontSize: 13, lineHeight: 1.5, color: 'var(--ash)' }}>{locale === 'fr'
            ? `Si vous pétrissez séparément, suivez les quantités par pétrissée.${batchRounded ? ' Elles sont arrondies.' : ''}`
            : `If mixing separately, follow the batch amounts throughout.${batchRounded ? ' They are rounded.' : ''}`}</p>}
        </details>
      )}



      {/* ── Yeast details ───────────────────────────
          Hidden in preferment mode: all commercial yeast lives in the
          poolish/biga there, so callouts based on the main-dough yeast
          amount would contradict the preferment card. */}
      {/* Small preferment yeast dose: the help opens under the yeast row in the stage (16 Nov 2026). */}
      {/* Round 85 (E): drawn only with something in it (empty, it added the column's 20 px gap above the errands). */}
      {yeastInfo && !hasPref && (yeastInfo.notRecommended || filteredWarnings.length > 0 || !!entryNote) && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>

          {/* The small-dose help now opens under the yeast row itself. */}

          {/* No poolish card on a direct dough (round 9 S1): its "use the amounts shown" pointed at amounts
              this recipe does not have; the direct-dough note (poolishSuggestion) says what is actionable. */}

          {/* Not recommended warning */}
          {yeastInfo.notRecommended && (
            <InfoCard
              icon=""
              level="alert"
              title={t('recipeOutput.notRecommendedTitle')}
              body={t('recipeOutput.notRecommendedBody')}
            />
          )}

          {/* Filtered warnings */}
          {/* One note, however many observations (round 20, item 10: two "Note" boxes stacked above the plan). */}
          {(filteredWarnings.length > 0 || entryNote) && (
            <InfoCard icon="" level="warn" title={t('recipeOutput.watchOut')}
              body={unitText([...filteredWarnings.map(w => t(`yeastWarnings.${w.key}`, w.params)), ...(entryNote ? [entryNote] : [])].join(' '), u)} />
          )}
        </div>
      )}
      {entryNote && !(yeastInfo && !hasPref) && <div data-entry-verdict><InfoCard icon="" level="warn" title={t('recipeOutput.watchOut')} body={entryNote} /></div>}

      {/* ── Sourdough guidance ────────────────────── */}
      {sourdough && (
        <details><summary className="bh-chevron" style={{minHeight:44,cursor:'pointer'}}>{locale === 'fr' ? 'Préparer le levain' : 'Prepare the starter'}</summary>

          {/* One amount line and one ready list, in the card below. The pointage
              signs live in the Pointage step of Preparation. */}
          {/* ── Starter preparation card ──────────── */}
          <StarterPrepCard
            simple={mode === 'simple'}
            sourdough={sourdough}
            starterEvents={starterEvents}
            sharedStarterFeed={sharedStarterFeed}
            jarClash={jarClash}
            jarSteps={jarSteps}
            mixingTime={mixingTime}
            feedTime={feedTime}
            feed2Time={feed2Time}
            fridgeOutTime={fridgeOutTime}
            starterPeakTime={starterPeakTime}
            planningMode={planningMode}
            usingPeak2={usingPeak2}
            feedRatio={feedRatio}
            starterLocation={starterLocation}
            timesOnPlan={starterTimesOnPlan}
            locale={locale}
          />

        </details>
      )}

      {/* PlanNav used to render here (quiet variant, above the protocol
          timeline). Since the protocol moved to its own tab, page.tsx's
          cta variant right below would duplicate it — removed. */}

    </div>
    </MeasureCtx.Provider>
  );
}

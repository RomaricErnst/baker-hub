'use client';
import { trayShapeTitle } from '../utils/breadNames';
import { prefermentFlourByPart } from '../utils/recipeStages';
import { useState, useMemo } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import {
  type AvailabilityBlock,
  type ScheduleResult,
  formatPlanTime,
  hoursLabel,
  finalProofWindow,
} from '../utils';
import { kneadMinFor, isLevainStyle, autolyseMinFor, preMixAutolyseMinFor, type MixerType } from '../data';
import { StepIcon, IconProof } from './StepIcons';
import { formatPrefermentDose } from '../utils/prefermentDose';
import LearnModal from './LearnModal';
import { poolishCoolingAt } from '../utils/poolishCoolingAt';
import { getBreadProtocol, ROLL_LATE_BREADS, rollTitle } from '../utils/breadProfiles';
import { displayTemp, storedUnits } from '../utils/units';

interface TimelineProps {
  schedule: ScheduleResult;
  blocks: AvailabilityBlock[];
  preheatMin: number;
  startTime: Date;
  eatTime: Date;
  mixerType: MixerType;
  styleKey: string;
  oil: number;
  hydration: number;
  numItems: number;
  feedTime?: Date | null;
  kitchenTemp?: number;
  onStartBaking?: () => void;
  prefStartTime?: Date | null;
  prefermentType?: string;
  prefGoesInFridge?: boolean;
  prefRemoveFromFridgeTime?: Date | null;
  bakeType?: string;
  recipe?: import('../utils').RecipeResult | null;
}

// ── Step kinds ────────────────────────────────
export type StepKind = 'feed_starter' | 'make_preferment' | 'mixing' | 'autolyse' | 'bulk_ferm' | 'divide_ball' | 'final_proof' | 'cold' | 'rest_rt' | 'rt_warmup' | 'preheat' | 'poach' | 'eat';

interface TimelineStep {
  kind: 'step';
  id: string;
  stepKind: StepKind;
  time: Date;
  label: string;
  tip?: string;
  icon?: string;
  iconKey: string;
  durationH: number | null;
  coldBlocks?: AvailabilityBlock[];
}

// ── Visual themes per step kind ───────────────
export const THEME: Record<StepKind, {
  dot: string; ring: string; line: string;
  pill: string; pillText: string;
  cardBg?: string; cardBorder?: string;
}> = {
  feed_starter:    { dot: '#6A7FA8', ring: 'rgba(106,127,168,0.1)', line: '#C4CDE0', pill: '#EEF2FA', pillText: '#3A5A8A', cardBg: '#EEF2FA', cardBorder: '#C4CDE0' },
  make_preferment: { dot: '#C4A030', ring: 'rgba(196,160,48,0.12)', line: '#E8D890', pill: '#FDFBF2', pillText: '#7A5A10', cardBg: '#FDFBF2', cardBorder: '#E8D890' },
  mixing:      { dot: 'var(--ash)',    ring: 'rgba(61,53,48,.1)',    line: 'var(--border)', pill: 'var(--cream)',  pillText: 'var(--ash)' },
  // Same neutral family as mixing — it is part of the mixing sequence, not a
  // fermentation phase, and should not compete with bulk for attention.
  autolyse:    { dot: 'var(--smoke)',  ring: 'rgba(140,133,128,.1)', line: 'var(--border)', pill: 'var(--cream)',  pillText: 'var(--ash)' },
  bulk_ferm:   { dot: 'var(--terra)',  ring: 'rgba(107, 68, 35,.1)',   line: 'var(--gold)',       pill: 'var(--warm)',      pillText: 'var(--terra)', cardBg: '#FEF8F5', cardBorder: 'var(--gold)' },
  divide_ball: { dot: '#8A6A4A',       ring: 'rgba(138,106,74,.1)',  line: '#D4B898',       pill: '#FDF4EA',      pillText: '#6A3A10' },
  final_proof: { dot: '#7A8C6E',       ring: 'rgba(122,140,110,.1)', line: '#C8D4BA',       pill: '#F2F5EF',      pillText: '#4A5A44', cardBg: '#F5F7F2', cardBorder: '#C8D4BA' },
  cold:        { dot: '#6A7FA8',       ring: 'rgba(106,127,168,.1)', line: '#C4CDE0',       pill: '#EEF2FA',      pillText: '#3A5A8A', cardBg: '#EEF2FA', cardBorder: '#C4CDE0' },
  rest_rt:     { dot: '#B87850',       ring: 'rgba(184,120,80,.1)',  line: '#DDB898',       pill: '#FDF0E8',      pillText: '#7A3A10', cardBg: '#FDF4EE', cardBorder: '#DDB898' },
  rt_warmup:   { dot: '#B87850',       ring: 'rgba(184,120,80,.1)',  line: '#DDB898',       pill: '#FDF0E8',      pillText: '#7A3A10', cardBg: '#FDF4EE', cardBorder: '#DDB898' },
  poach:       { dot: 'var(--terra)', ring: 'rgba(107,68,35,.1)', line: 'var(--border)', pill: 'var(--cream)', pillText: 'var(--terra)' },
  preheat:     { dot: '#C4A030',       ring: 'rgba(196,160,48,.12)', line: '#E8D890',       pill: '#FDFBF2',      pillText: '#7A5A10' },
  eat:         { dot: '#5A9A50',       ring: 'rgba(90,154,80,.1)',   line: 'transparent',   pill: '#F2FAF0',      pillText: '#3A6A30' },
};

function proofWindow(schedule: ScheduleResult, numItems = 4) {
  const window = finalProofWindow(schedule, numItems);
  return { start: window.start, durationH: window.hours };
}

// ── Build timeline steps ──────────────────────
export function buildItems(
  schedule: ScheduleResult,
  blocks: AvailabilityBlock[],
  startTime: Date,
  eatTime: Date,
  preheatMin: number,
  mixerType: MixerType,
  numItems: number,
  feedTime?: Date | null,
  kitchenTemp?: number,
  isSourdough?: boolean,
  prefStartTime?: Date | null,
  prefermentType?: string,
  prefGoesInFridge?: boolean,
  prefRemoveFromFridgeTime?: Date | null,
  hydration?: number,
  oil?: number,
  t: (key: string, params?: Record<string, string | number>) => string = (k) => k,
  bakeType?: string,
  // Mixing time is style-dependent — see kneadMinFor. Optional so callers that
  // predate it still compile; they fall back to the mixer's flat base.
  styleKey?: string,
  locale = 'en',
  itemWeight?: number,
  chillPoolishAt?: Date | null,
): TimelineStep[] {
  const items: TimelineStep[] = [];
  const profile = getBreadProtocol(styleKey ?? '');
  const lang = locale === 'fr' ? 'fr' : 'en';
  if (profile?.method === 'unleavened') return [
    {kind:'step',id:'mixing',stepKind:'mixing',time:startTime,label:t('timeline.steps.mixing'),iconKey:'mix',durationH:schedule.mixingDurationH},
    {kind:'step',id:'rest',stepKind:'rest_rt',time:schedule.bulkFermStart,label:lang === 'fr' ? 'Repos couvert' : 'Covered rest',tip:profile.proof[lang].join(' '),iconKey:'proof',durationH:schedule.restRtHours},
    {kind:'step',id:'divide',stepKind:'divide_ball',time:schedule.divideBallTime ?? schedule.finalProofStart,label:lang === 'fr' ? 'Diviser et abaisser' : 'Divide and roll',iconKey:'divide',durationH:(schedule.divisionMinutes ?? 10)/60},
    {kind:'step',id:'preheat',stepKind:'preheat',time:schedule.preheatStart,label:lang === 'fr' ? 'Chauffer la poêle' : 'Heat the griddle',iconKey:'preheat',durationH:preheatMin/60},
    {kind:'step',id:'eat',stepKind:'eat',time:schedule.bakeStart,label:lang === 'fr' ? 'Cuire à la poêle' : 'Cook on the griddle',iconKey:'bake',durationH:schedule.activeCookMinutes ? schedule.activeCookMinutes / 60 : null},
  ];

  // 0a — Make Poolish / Biga (when prefStartTime provided)
  if (prefStartTime && (prefermentType === 'poolish' || prefermentType === 'biga')) {
    const isPoolish = prefermentType === 'poolish';
    items.push({
      kind: 'step', id: 'make_preferment', stepKind: 'make_preferment',
      time: prefStartTime,
      label: isPoolish ? t('timeline.prefSteps.makePoolish') : t('timeline.prefSteps.makeBiga'),
      iconKey: 'preferment',
      tip: isPoolish
        ? (prefGoesInFridge
            ? t('timeline.prefSteps.tipPoolishFridge')
            : t('timeline.prefSteps.tipPoolishRT'))
        : t('timeline.prefSteps.tipBiga'),
      durationH: null,
    });
  }

  if (prefermentType==='poolish' && chillPoolishAt) {
    items.push({kind:'step', id:'preferment-cold-in', stepKind:'cold', time:chillPoolishAt,
      label:lang==='fr'?'Réfrigérer le poolish':'Chill the poolish', iconKey:'cold', durationH:null,
      tip:lang==='fr'?'Couvrez le poolish et réfrigérez-le jusqu’au pétrissage.':'Cover and chill the poolish until mixing time.'});
  }
  // 0a2 — Remove Poolish / Biga from Fridge (fridge protocol only)
  if (prefGoesInFridge && prefRemoveFromFridgeTime && prefStartTime &&
      (prefermentType === 'poolish' || prefermentType === 'biga')) {
    const temp = kitchenTemp ?? 20;
    // Removal time comes from the engine (utils.requiredPrefWarmupH) — it is no
    // longer nudged around here. Two policies used to fight: this file silently
    // pushed removal past a blocker (shortening the warm-up without telling
    // anyone) while the plan card asked the baker to move Start Dough. The
    // solver now scores warm-up clearance itself, and taking a container out of
    // the fridge is a five-second action that does not need a free window.
    const removeTime = new Date(prefRemoveFromFridgeTime);
    // Duration = time until Mix & Knead starts (not until bulk ferm starts).
    // The poolish is used at mix time — it warms during mixing, not after.
    const mixStartMs = schedule.bulkFermStart.getTime() - (schedule.mixingDurationH ?? 0.25) * 3600000;
    const warmupHRaw = (mixStartMs - removeTime.getTime()) / 3600000;
    const warmupH = Math.max(0, Math.round(warmupHRaw * 4) / 4); // round to nearest 15 min
    // Zero warm-up for a poolish means it goes from fridge straight into the
    // mix (water temperature carries the dough to target) — no step to show.
    if (prefermentType === 'biga' || warmupH > 0) {
      items.push({
        kind: 'step', id: 'remove_pref_fridge', stepKind: 'mixing',
        time: removeTime,
        label: prefermentType === 'biga' ? t('timeline.prefSteps.removeBiga') : t('timeline.prefSteps.removePoolish'),
        iconKey: 'preferment',
        tip: prefermentType === 'biga'
          ? t('timeline.prefSteps.tipRemoveBiga')
          : t('timeline.prefSteps.tipRemovePoolish', {
              dur: hoursLabel(warmupH, locale), temp: displayTemp(temp, storedUnits(), locale),
            }),
        durationH: warmupH > 0 ? warmupH : null,
      });
    }
  }

  // 0b — Feed Starter (sourdough only, when feedTime provided)
  if (feedTime && isSourdough) {
    const temp = kitchenTemp ?? 20;
    const tip = temp >= 28
      ? t('timeline.prefSteps.tipFeedHot', { temp: displayTemp(temp, storedUnits(), locale) })
      : temp >= 24
      ? t('timeline.prefSteps.tipFeedWarm', { temp: displayTemp(temp, storedUnits(), locale) })
      : t('timeline.prefSteps.tipFeedRT');
    items.push({
      kind: 'step', id: 'feed_starter', stepKind: 'feed_starter',
      time: feedTime,
      label: t('timeline.prefSteps.feedStarter'),
      icon: '',
      iconKey: 'starter',
      tip,
      durationH: null,
    });
  }
  const kneadMin = kneadMinFor(mixerType, styleKey);
  const autolyseMin = autolyseMinFor(mixerType, styleKey);
  const isTwoPhase = schedule.coldRetard2Start !== null;

  // Divide & ball duration
  const extraBalls = Math.max(0, numItems - 4);
  const divideMin  = schedule.divisionMinutes ?? 15 + 2 * extraBalls;
  const divideH    = divideMin / 60;

  // Bulk ferm tip — dynamic based on bulkFermHours
  function bulkFermTip(bulkH: number): string {
    if (bulkH >= 2) return t('timeline.bulkTips.long');
    if (bulkH >= 1) return t('timeline.bulkTips.medium');
    if (bulkH >= 0.5) return t('timeline.bulkTips.short');
    return t('timeline.bulkTips.veryShort');
  }

  // Divide & ball tip
  function divideBallTip(): string {
    const _bread = bakeType === 'bread';
    let tip = styleKey==='focaccia' ? (lang==='fr'?'Étalez la pâte dans la plaque huilée et couvrez-la pour l’apprêt.':'Spread the dough in the oiled tray and cover it for the final proof.') : _bread && numItems===1 ? (lang==='fr'?'Façonnez le pâton et couvrez-le pour l’apprêt.':'Shape the loaf and cover it for the final proof.') : t(_bread ? 'timeline.divideTipBread' : 'timeline.divideTip', { n: numItems, plural: numItems !== 1 ? 's' : '' });
    if (schedule.coldRetard1Start) {
      tip += t(_bread ? 'timeline.divideTipColdBread' : 'timeline.divideTipCold');
    }
    if (schedule.kitchenTemp >= 30 && schedule.coldRetard1Start) {
      tip += t('timeline.divideTipWarm');
    }
    const h = hydration ?? 0;
    const o = oil ?? 0;
    if (h >= 70) {
      if (o > 0) {
        tip += ' — Lightly oiled hands work best for this enriched dough. Coat your hands and the proofing container with neutral oil — never flour, which hydrates instantly and makes things stickier.';
      } else if (h >= 75) {
        tip += ` — At ${h}% hydration, sticky is normal. Keep a bowl of water nearby and wet your hands before handling — never use bench flour. Use a bench scraper to lift pieces. Move quickly and with confidence.`;
      } else {
        tip += ` — Wet hands prevent sticking at this hydration. Keep a small bowl of water nearby and dip your hands before each touch. Avoid bench flour — it hydrates instantly and makes things worse.`;
      }
    }
    return profile ? profile.shaping[lang].join(' ').replaceAll('{count}', String(numItems)).replaceAll('{weight}', String(Math.round(itemWeight ?? profile.portions.weight))) : tip;
  }

  // 1 — Mix & Knead
  const preRest=preMixAutolyseMinFor(mixerType,styleKey);
  if(preRest>0) items.push({kind:'step',id:'pre-mix-autolyse',stepKind:'autolyse',time:new Date(+startTime-(preRest+2*(schedule.mixingBatches??1))*60000),label:lang==='fr'?'Autolyse · farine et eau':'Autolyse · flour and water',icon:'',iconKey:'mix',durationH:(preRest+2*(schedule.mixingBatches??1))/60,tip:lang==='fr'?'Mélanger chaque lot 2 min dans un récipient séparé, puis couvrir au moins 30 min. Ajouter la levure ou le levain et le sel à l’heure de pétrissage de chaque lot.':'Combine each batch for 2 minutes in a separate container, then cover for at least 30 minutes. Add yeast or starter and salt at each batch’s mixing time.'});
  items.push({
    kind: 'step', id: 'mixing', stepKind: 'mixing',
    time: startTime,
    label: t('timeline.steps.mixing'),
    icon: '',
    iconKey: 'mix',
    // No tip here: the full mixing walkthrough renders right below on the
    // Protocole tab — repeating a one-liner above it was redundant (tester).
    durationH: kneadMin > 0 ? kneadMin / 60 : null,
  });

  // 1b — Autolyse. Its own step rather than padding the mixing block: the
  // baker does nothing for half an hour, and hiding that inside something
  // labelled "Mix" misreports the one part of it that is a wait.
  if (autolyseMin > 0) {
    items.push({
      kind: 'step', id: 'autolyse', stepKind: 'autolyse',
      time: new Date(startTime.getTime() + Math.round(kneadMin / 2) * 60000),
      label: t('timeline.steps.autolyse'),
      icon: '',
      iconKey: 'bulk',
      tip: t('timeline.tips.autolyse'),
      durationH: autolyseMin / 60,
    });
  }

  // 2 — Bulk Fermentation
  if (schedule.bulkFermHours > 0) {
    items.push({
      kind: 'step', id: 'bulk_ferm', stepKind: 'bulk_ferm',
      time: schedule.bulkFermStart,
      label: t('timeline.steps.bulkFerm'),
      icon: '',
      iconKey: 'bulk',
      tip: bulkFermTip(schedule.bulkFermHours),
      durationH: schedule.bulkFermHours,
    });
  }

  if (isTwoPhase) {
    // ── TWO-PHASE SEQUENCE ──────────────────────────────────────

    // 3 — Cold Retard 1 (bulk cold)
    if (schedule.coldRetard1Start && schedule.coldRetard1End) {
      const cold1DurationH = Math.max(0,
        (schedule.coldRetard1End.getTime() - schedule.coldRetard1Start.getTime()) / 3600000
      );
      const coldBlocks1 = blocks
        .filter(b => b.from < schedule.coldRetard1End! && b.to > schedule.coldRetard1Start!)
        .sort((a, b) => a.from.getTime() - b.from.getTime());
      items.push({
        kind: 'step', id: 'cold_1', stepKind: 'cold',
        time: schedule.coldRetard1Start,
        label: t('timeline.steps.coldBulk'),
        icon: '',
        iconKey: 'cold',
        tip: t('timeline.coldTips.bulk'),
        durationH: cold1DurationH,
        coldBlocks: coldBlocks1,
      });
    }

    // 4 — Divide & Ball (at divideBallTime)
    items.push({
      kind: 'step', id: 'divide_ball', stepKind: 'divide_ball',
      time: schedule.divideBallTime,
      label: trayShapeTitle(styleKey, numItems, lang === 'fr') ?? (ROLL_LATE_BREADS.has(styleKey ?? '') ? (lang === 'fr' ? 'Diviser et bouler' : 'Divide and round') : bakeType==='bread'&&numItems===1 ? (lang==='fr'?'Façonnage':'Shape the loaf') : t(bakeType === 'bread' ? 'timeline.steps.divideShape' : 'timeline.steps.divideBall')),
      icon: '',
      iconKey: 'divide',
      tip: divideBallTip(),
      durationH: divideH,
    });

    // 5 — Cold Retard 2 (balls cold)
    if (schedule.coldRetard2Start && schedule.coldRetard2End) {
      const cold2DurationH = Math.max(0,
        (schedule.coldRetard2End.getTime() - schedule.coldRetard2Start.getTime()) / 3600000
      );
      const coldBlocks2 = blocks
        .filter(b => b.from < schedule.coldRetard2End! && b.to > schedule.coldRetard2Start!)
        .sort((a, b) => a.from.getTime() - b.from.getTime());
      items.push({
        kind: 'step', id: 'cold_2', stepKind: 'cold',
        time: schedule.coldRetard2Start,
        label: t(bakeType === 'bread' ? 'timeline.steps.coldShaped' : 'timeline.steps.coldBalls'),
        icon: '',
        iconKey: 'cold',
        tip: t(bakeType === 'bread' ? 'timeline.coldTips.shaped' : 'timeline.coldTips.balls'),
        durationH: cold2DurationH,
        coldBlocks: coldBlocks2,
      });
    }

    // rt_warmup merged into Final Proof step below

  } else {
    // ── SINGLE-PHASE SEQUENCE ───────────────────────────────────

    // 3 — Cold Retard (whole dough mass goes in fridge first)
    if (schedule.coldRetard1Start && schedule.coldRetard1End) {
      const coldDurationH = Math.max(0,
        (schedule.coldRetard1End.getTime() - schedule.coldRetard1Start.getTime()) / 3600000
      );
      const coldBlocks = blocks
        .filter(b => b.from < schedule.coldRetard1End! && b.to > schedule.coldRetard1Start!)
        .sort((a, b) => a.from.getTime() - b.from.getTime());
      items.push({
        kind: 'step', id: 'cold', stepKind: 'cold',
        time: schedule.coldRetard1Start,
        label: t('timeline.steps.coldBulk'),
        icon: '',
        iconKey: 'cold',
        tip: t('timeline.coldTips.single'),
        durationH: coldDurationH,
        coldBlocks,
      });
    }

    // rest_rt merged into Final Proof step below

    // 5 — Divide & Ball (after rest)
    items.push({
      kind: 'step', id: 'divide_ball', stepKind: 'divide_ball',
      time: schedule.divideBallTime,
      label: trayShapeTitle(styleKey, numItems, lang === 'fr') ?? (ROLL_LATE_BREADS.has(styleKey ?? '') ? (lang === 'fr' ? 'Diviser et bouler' : 'Divide and round') : bakeType==='bread'&&numItems===1 ? (lang==='fr'?'Façonnage':'Shape the loaf') : t(bakeType === 'bread' ? 'timeline.steps.divideShape' : 'timeline.steps.divideBall')),
      icon: '',
      iconKey: 'divide',
      tip: divideBallTip(),
      durationH: divideH,
    });
  }

  const { start: finalProofStepStart, durationH: finalProofStepDuration } = proofWindow(schedule, numItems);
  if (finalProofStepDuration > 0 || schedule.finalProofHours > 0) {
    items.push({
      kind: 'step', id: 'final_proof', stepKind: 'final_proof',
      time: finalProofStepStart ?? schedule.finalProofStart,
      label: ROLL_LATE_BREADS.has(styleKey ?? '') ? (lang === 'fr' ? 'Détendre les pâtons, couverts' : 'Relax the portions, covered') : t('timeline.steps.finalProof'),
      icon: '⏰',
      iconKey: 'proof',
      tip: profile ? profile.proof[lang].join(' ') : schedule.coldRetardStart
        ? t(bakeType === 'bread' ? 'timeline.finalProofTipsBread.withCold' : 'timeline.finalProofTips.withCold')
        : t(bakeType === 'bread' ? 'timeline.finalProofTipsBread.withoutCold' : 'timeline.finalProofTips.withoutCold'),
      durationH: finalProofStepDuration,
    });
  }

  if (ROLL_LATE_BREADS.has(styleKey ?? '') && schedule.rollStart) items.push({
    kind:'step', id:'roll', stepKind:'divide_ball', time:schedule.rollStart,
    label:rollTitle(styleKey ?? '', lang === 'fr'), iconKey:'divide',
    durationH:(+schedule.bakeStart - +schedule.rollStart)/3600000,
  });

  // Preheat Oven
  items.push({
    kind: 'step', id: 'preheat', stepKind: 'preheat',
    time: schedule.preheatStart,
    label: profile?.cooking === 'griddle' ? (lang === 'fr' ? 'Chauffer la poêle' : 'Heat the griddle') : t('timeline.steps.preheat'),
    icon: '',
    iconKey: 'preheat',
    tip: profile ? profile.preheat[lang].join(' ') : preheatMin >= 45
      ? t('timeline.preheatTips.long', { min: preheatMin })
      : t('timeline.preheatTips.short', { min: preheatMin }),
    durationH: preheatMin / 60,
  });

  if (profile?.cooking === 'boil-bake' && schedule.poachStart) items.push({
    kind:'step', id:'poach', stepKind:'poach', time:schedule.poachStart,
    label:lang === 'fr' ? 'Pocher les bagels' : 'Poach the bagels', iconKey:'preheat',
    tip:profile.cookingSteps[lang][0], durationH:(schedule.poachMinutes ?? 0)/60,
  });

  // Bake & Eat!
  items.push({
    kind: 'step', id: 'eat', stepKind: 'eat',
    time: schedule.bakeStart,
    label: profile?.cooking === 'griddle' ? (lang === 'fr' ? 'Cuire à la poêle' : 'Cook on the griddle') : profile?.cooking === 'boil-bake' ? (schedule.poachStart ? (lang === 'fr' ? 'Cuire les bagels au four' : 'Bake the bagels') : (lang === 'fr' ? 'Pocher puis cuire' : 'Poach, then bake')) : t('timeline.steps.eat'),
    icon: '',
    iconKey: 'bake',
    tip: profile ? (profile.cooking === 'boil-bake' && schedule.poachStart ? profile.cookingSteps[lang].slice(1) : profile.cookingSteps[lang]).join(' ') : bakeType === 'bread' ? t('timeline.eatTipBread') : t('timeline.eatTipPizza'),
    durationH: schedule.activeCookMinutes ? schedule.activeCookMinutes / 60 : null,
  });

  return items;
}

// ── Build phase summary ───────────────────────
interface Phase {
  label: string;
  icon: string;
  iconKey: string;
  durationH: number;
  stepKind: StepKind;
}

export function buildPhases(schedule: ScheduleResult, preheatMin: number, t: (key: string, params?: Record<string, string | number>) => string = (k) => k, numItems = 4, locale = 'en'): Phase[] {
  const phases: Phase[] = [
    { label: t('timeline.phaseLabels.mixing'), icon: '', iconKey: 'mix', durationH: schedule.mixingDurationH || 5 / 60, stepKind: 'mixing' },
  ];

  if (schedule.doughMethod === 'unleavened') {
    phases.push({label:locale === 'fr' ? 'Repos couvert' : 'Covered rest',icon:'',iconKey:'proof',durationH:schedule.restRtHours,stepKind:'rest_rt'});
    return phases;
  }

  if (schedule.bulkFermHours > 0) {
    phases.push({ label: t('timeline.phaseLabels.bulkFerm'), icon: '', iconKey: 'bulk', durationH: schedule.bulkFermHours, stepKind: 'bulk_ferm' });
  }

  if (schedule.coldRetardHours > 0) {
    phases.push({ label: t('timeline.phaseLabels.coldRetard'), icon: '', iconKey: 'cold', durationH: schedule.coldRetardHours, stepKind: 'cold' });
  }

  // Use the same wall-clock window as the detailed step, also for saved plans.
  const totalProofPhaseH = proofWindow(schedule, numItems).durationH;
  if (totalProofPhaseH > 0) {
    phases.push({ label: t('timeline.phaseLabels.finalProof'), icon: '⏰', iconKey: 'proof', durationH: totalProofPhaseH, stepKind: 'final_proof' });
  }

  return phases;
}

// ── ⓘ badge ───────────────────────────────────
function InfoBadge({ term, onOpen }: { term: string; onOpen: (t: string) => void }) {
  return (
    <button
      onClick={e => { e.stopPropagation(); onOpen(term); }}
      style={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        marginLeft: '.3rem',
        width: '16px', height: '16px', borderRadius: '50%',
        border: '1.5px solid var(--terra)', color: 'var(--terra)',
        background: 'transparent', cursor: 'pointer',
        fontSize: '11px', fontWeight: 700, lineHeight: 1,
        flexShrink: 0, verticalAlign: 'middle',
        padding: 0,
      }}
    >
      i
    </button>
  );
}

// ── Component ─────────────────────────────────
export default function Timeline({
  schedule, blocks, preheatMin, startTime, eatTime, mixerType, styleKey, oil, hydration, numItems, feedTime, kitchenTemp, onStartBaking, prefStartTime, prefermentType, prefGoesInFridge, prefRemoveFromFridgeTime, bakeType, recipe,
}: TimelineProps) {
  const [learnTerm, setLearnTerm] = useState<string | null>(null);
  const t = useTranslations();
  const _fmtLocale = useLocale();

  const isSourdough = isLevainStyle(styleKey);

  // Memoized — rebuilding every render made rapid state changes janky
  // (one observed full renderer freeze during fast scroll + re-render)
  // Baker-facing times live on the quarter grid — 15:22 is engine precision,
  // not kitchen time. Snap down, same convention as the Guide.
  const displayStartTime = (() => {
    const d = new Date(startTime);
    d.setMinutes(Math.floor(d.getMinutes() / 15) * 15, 0, 0);
    return d;
  })();

  const items = useMemo(
    () => buildItems(schedule, blocks, displayStartTime, eatTime, preheatMin, mixerType, numItems, feedTime, kitchenTemp, isSourdough, prefStartTime, prefermentType, prefGoesInFridge, prefRemoveFromFridgeTime, hydration, oil, t, bakeType, styleKey, _fmtLocale, recipe ? recipe.totalDough / Math.max(1,numItems) : undefined,poolishCoolingAt(schedule,recipe)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [schedule, blocks, displayStartTime, eatTime, preheatMin, mixerType, numItems, feedTime, kitchenTemp, isSourdough, prefStartTime, prefermentType, prefGoesInFridge, prefRemoveFromFridgeTime, hydration, oil, bakeType, styleKey, _fmtLocale, recipe],
  );
  const phases = useMemo(() => buildPhases(schedule, preheatMin, t, numItems, _fmtLocale),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [schedule, preheatMin, numItems, _fmtLocale]);

  const lastStepId = items[items.length - 1]?.id;

  return (
    <div>

      {/* ── Header ─────────────────────────────── */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        marginBottom: '20px',
      }}>
        <div>
          <div style={{
            fontFamily: 'var(--font-ui)', fontSize: '17px',
            fontWeight: 700, color: 'var(--char)',
          }}>
            {t('timeline.bakingProtocol')}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--smoke)', marginTop: '.1rem', fontFamily: 'var(--font-ui)' }}>
            {formatPlanTime(displayStartTime, _fmtLocale)} → {formatPlanTime(eatTime, _fmtLocale)}
            {' · '}{hoursLabel((eatTime.getTime() - displayStartTime.getTime()) / 3600000, _fmtLocale)} {_fmtLocale === 'fr' ? 'au total' : 'total'}
          </div>
          {/* Quick-bake honesty note — short windows silently produced an
              express plan with no hint that it trades flavour for speed */}
          {(eatTime.getTime() - startTime.getTime()) / 3600000 <= 8 && (
            <div style={{
              marginTop: '12px', padding: '12px 16px',
              background: '#FDFBF2', border: '1px solid #E8D890',
              borderRadius: '8px', fontSize: '12px', color: '#7A5A10',
              lineHeight: 1.55,
            }}>
              {t('timeline.quickBakeNote')}
            </div>
          )}
        </div>

        {/* Start Bake Guide button removed — baker uses tab navigation instead */}
      </div>

      {/* Auto-adjust banner removed — the app adapting to your kitchen is the promise, not a warning. */}

      {/* ── Phase summary ──────────────────────── */}
      <div style={{
        display: 'flex', gap: '8px',
        overflowX: 'auto', paddingBottom: '4px',
        marginBottom: '32px',
        msOverflowStyle: 'none',
      }}>
        {phases.map((phase, i) => {
          const th = THEME[phase.stepKind];
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 0, flexShrink: 0 }}>
              <div style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center',
                padding: '8px 12px',
                border: `1.5px solid ${th.cardBorder ?? th.line}`,
                borderRadius: '16px',
                background: th.cardBg ?? 'var(--warm)',
                minWidth: '90px',
              }}>
                <span style={{ width: '22px', height: '22px', marginBottom: '.2rem',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: 'var(--char)' }}>
                  <StepIcon iconKey={phase.iconKey} size={20} />
                </span>
                <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--char)', textAlign: 'center', marginBottom: '4px', lineHeight: 1.3 }}>
                  {phase.label}
                </span>
                <span style={{
                  fontFamily: 'var(--font-ui)', fontSize: '11px',
                  background: th.pill, color: th.pillText,
                  borderRadius: '8px', padding: '.15rem 8px',
                }}>
                  {hoursLabel(phase.durationH, _fmtLocale)}
                </span>
              </div>

              {/* Connector arrow */}
              {i < phases.length - 1 && (
                <div style={{
                  width: '16px', flexShrink: 0,
                  textAlign: 'center', color: 'var(--border)',
                  fontSize: '11px',
                }}>
                  →
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* ── Timeline ───────────────────────────── */}
      <div>
        {items.map((item) => {
          const th = THEME[item.stepKind];
          const isLast = item.id === lastStepId;

          return (
            <div key={item.id} style={{ display: 'flex', gap: '16px', alignItems: 'stretch' }}>

              {/* Time column */}
              <div style={{
                width: '72px', flexShrink: 0,
                textAlign: 'right', paddingTop: '.1rem',
                fontFamily: 'var(--font-ui)',
                fontSize: '11px', color: 'var(--smoke)',
                lineHeight: 1.4,
              }}>
                {formatPlanTime(item.time, _fmtLocale)}
              </div>

              {/* Dot + line column */}
              <div style={{
                width: '20px', flexShrink: 0,
                display: 'flex', flexDirection: 'column', alignItems: 'center',
              }}>
                {/* Dot */}
                <div style={{
                  width: '14px', height: '14px',
                  borderRadius: '50%',
                  background: th.dot,
                  flexShrink: 0,
                  boxShadow: `0 0 0 4px ${th.ring}`,
                  marginTop: '.05rem',
                }} />
                {/* Line to next item */}
                {!isLast && (
                  <div style={{
                    flex: 1, width: '2px',
                    background: th.line,
                    minHeight: '24px',
                    marginTop: '3px',
                  }} />
                )}
              </div>

              {/* Content */}
              <div style={{ flex: 1, paddingBottom: isLast ? 0 : '1.25rem' }}>
                {/* Label row */}
                <div style={{
                  display: 'flex', justifyContent: 'space-between',
                  alignItems: 'center', gap: '8px',
                  marginBottom: '4px',
                }}>
                  <div style={{
                    fontWeight: 600, fontSize: '14px', color: 'var(--char)',
                    display: 'flex', alignItems: 'center', gap: '8px',
                  }}>
                    <span style={{ width: '18px', height: '18px', flexShrink: 0,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: th.dot }}>
                      <StepIcon iconKey={item.iconKey} size={16} />
                    </span>
                    <span>{item.label}</span>
                    {item.stepKind === 'bulk_ferm' && (
                      <InfoBadge term="bulk_fermentation" onOpen={setLearnTerm} />
                    )}
                  </div>

                  {item.durationH !== null && (
                    <span style={{
                      fontFamily: 'var(--font-ui)',
                      fontSize: '11px',
                      background: th.pill,
                      color: th.pillText,
                      borderRadius: '8px',
                      padding: '.18rem 8px',
                      flexShrink: 0,
                    }}>
                      {hoursLabel(item.durationH, _fmtLocale)}
                    </span>
                  )}
                </div>

                {/* Preferment ingredient quantities */}
                {item.id === 'make_preferment' && recipe?.preferment && (() => {
                  const { prefFlour, prefWater, prefYeastGrams } = recipe.preferment!;
                  const parts = [
                    // Round 52 (A): with a blend, the flours it takes (the strongest first).
                    recipe.flourParts && recipe.flourParts.length > 1
                      ? prefermentFlourByPart(recipe).map((g, i) => ({ g, name: recipe.flourParts![i].name })).filter(x => x.g > 0).sort((x, y) => y.g - x.g).map(x => `${Math.round(x.g)}g ${x.name}`).join(' + ')
                      : `${Math.round(prefFlour)}g flour`,
                    `${Math.round(prefWater)}g water`,
                    prefYeastGrams > 0 ? `${formatPrefermentDose(prefYeastGrams)} yeast` : null,
                  ].filter(Boolean).join(' · ');
                  return (
                    <div style={{ fontFamily: 'var(--font-ui)', fontSize: '12px', color: 'var(--smoke)', marginBottom: '8px' }}>
                      {parts}
                    </div>
                  );
                })()}

                {item.stepKind === 'final_proof' && schedule.fridgeRemovalArranged && schedule.coldRetard2End && <p style={{fontSize:14,color:'var(--smoke)'}}>{formatPlanTime(schedule.coldRetard2End, _fmtLocale)} · {_fmtLocale === 'fr' ? 'Sortie du réfrigérateur prévue' : 'Fridge removal arranged'}</p>}

                {/* Tip — hidden entirely for steps that carry none */}
                {(item.tip || item.stepKind === 'rest_rt' || item.stepKind === 'final_proof') && (
                <div style={{
                  fontSize: '12px', color: 'var(--smoke)',
                  lineHeight: 1.6,
                }}>
                  {item.id === 'remove_pref_fridge'
                    ? item.tip
                    : item.stepKind === 'rest_rt'
                    ? <>{t(bakeType === 'bread' ? 'timeline.restRtTipBread' : 'timeline.restRtTip')}</>
                    : item.stepKind === 'final_proof'
                    ? schedule.coldRetard2Start !== null
                      ? <>{t(bakeType === 'bread' ? 'timeline.finalProofCoveredBread' : 'timeline.finalProofCovered')}<InfoBadge term="poke_test" onOpen={setLearnTerm} /></>
                      : <>{t(bakeType === 'bread' ? 'timeline.finalProofShapeBread' : 'timeline.finalProofShape')}<InfoBadge term="poke_test" onOpen={setLearnTerm} /></>
                    : item.stepKind === 'divide_ball'
                    ? <>{item.tip}</>
                    : item.tip}
                </div>
                )}


                {/* Step sub-label */}
                {(item.stepKind === 'cold' || item.stepKind === 'bulk_ferm' || item.stepKind === 'final_proof' || item.stepKind === 'rest_rt' || item.stepKind === 'rt_warmup') && th.cardBg && (
                  <div style={{
                    marginTop: '8px',
                    display: 'flex', gap: '8px', alignItems: 'center',
                    fontSize: '11px',
                    color: th.pillText,
                    fontFamily: 'var(--font-ui)',
                  }}>
                    <span style={{
                      width: '6px', height: '6px', borderRadius: '50%',
                      background: th.dot, flexShrink: 0,
                    }} />
                    {item.stepKind === 'cold' && `${formatPlanTime(item.time, _fmtLocale)} → ${_fmtLocale === 'fr' ? "jusqu'\u00e0" : 'ends at'} ${formatPlanTime(new Date(item.time.getTime() + (item.durationH ?? 0) * 3600000), _fmtLocale)}`}
                    {item.stepKind === 'bulk_ferm' && t('timeline.blockLabels.bulkFerm', { dur: hoursLabel(item.durationH ?? 0, _fmtLocale) })}
                    {item.stepKind === 'final_proof' && t('timeline.blockLabels.finalProof', { dur: hoursLabel(schedule.finalProofHours, _fmtLocale) })}
                    {item.stepKind === 'rest_rt' && item.id !== 'remove_pref_fridge' && t('timeline.blockLabels.roomTemp', { dur: hoursLabel(item.durationH ?? 0, _fmtLocale) })}
                    {item.id === 'remove_pref_fridge' && item.durationH && item.durationH > 0 && t('timeline.blockLabels.warmup', { dur: hoursLabel(item.durationH ?? 0, _fmtLocale) })}
                    {item.stepKind === 'rt_warmup' && t('timeline.blockLabels.rtWarmup', { dur: hoursLabel(item.durationH ?? 0, _fmtLocale) })}
                  </div>
                )}
              </div>

            </div>
          );
        })}
      </div>

      {learnTerm && (
        <LearnModal term={learnTerm} onClose={() => setLearnTerm(null)} />
      )}
    </div>
  );
}

// Round 72 sweep (not part of npm test), item 6: Simple plans with the equipment the baker chose in an earlier bake (oven by
// family, kneading, the style's last flour; the yeast since round 71). Main = round 71 (741a6618) Simple inputs; this branch
// = applySimpleCarry. A first-timer is byte-identical; a returning baker gets Customize's inputs (every preset confirmed).
// Run: TZ=Asia/Singapore node tests/round72-carry-sweep.cjs
const fs = require('node:fs'), path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const resolveFile = Module._resolveFilename;
Module._resolveFilename = function (request, ...args) { return resolveFile.call(this, request.endsWith('/auditedPizzaRecipes') ? path.join(__dirname, '../app/lib/auditedPizzaRecipes.ts') : request.startsWith('@/') ? path.join(__dirname, '..', request.slice(2)) : request, ...args); };
require('./load-production.cjs');
require.extensions['.tsx'] = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true }, fileName: f }).outputText, f);
require.extensions['.ts'] = require.extensions['.tsx'];
const sp = require('../app/components/SchedulePicker.tsx'), U = require('../app/utils.ts'), D = require('../app/data.ts');
const { leanBreadPreheatMin } = require('../app/utils/leanBreadBake.ts');
const { getBreadProtocol } = require('../app/utils/breadProfiles.ts');
const { simpleUsualOvenFor, usualOvenFor } = require('../app/utils/usualOven.ts');
const { newNightHandsOn, findAvailabilityConflicts } = require('../app/utils/scheduleAvailability.ts');
const NOW = Date.parse('2026-12-07T04:00:00Z');
const pizza = ['neapolitan', 'newyork', 'pizza_romana', 'roman', 'pan'], bread = ['baguette', 'pain_complet', 'focaccia', 'ciabatta', 'pita', 'fougasse'];

function run(family, styleKey, T, i, bakeH, blocks, mode) {
  const blend = i.flour ? { flour1: i.flour, flour2: null, ratio1: 100 } : undefined;
  const pool = family === 'bread' ? D.BREAD_OVEN_TYPES : D.OVEN_TYPES;
  const base = pool[i.oven]?.preheatMin ?? 30;
  const preheat = family === 'bread' ? leanBreadPreheatMin(styleKey, i.oven, base) : base;
  const strength = D.recipeFlourStrength(styleKey, mode, blend);
  const ladder = mode === 'simple' ? 'all' : 'hot';
  const c = { now: NOW, styleKey, kitchenTemp: T, fridgeTemp: i.fridge, flourStrength: strength, tang: 'balanced', preheatMin: preheat, preheatExtraMin: 0, planLadder: ladder, mixerType: i.mixer, numItems: 4, mixingBatches: 1, prefermentType: 'none', poolishStorage: 'auto', bigaStorage: 'auto', prefOffsetH: 0, prefInFridge: false, targetDoughTemp: 24 };
  const bake = new Date(NOW + bakeH * 3600000);
  const p = sp.automaticCommercialPlan(c, blocks, bake, {});
  if (!p.times) return { plan: 'none', all: 'none', fits: false, nights: 0 };
  const s = U.buildSchedule(p.times.start, bake, blocks, T, preheat, i.mixer, styleKey, 4, 1, false, 1, undefined, ladder);
  let r = null;
  try { r = U.calculateRecipe(styleKey, i.oven, 4, family === 'bread' ? 300 : 260, T, 'normal', s, i.fridge, i.yeast, mode, i.mixer, undefined, undefined, undefined, blend, 'none'); } catch (e) { r = { err: String(e) }; }
  const plan = JSON.stringify([+p.times.start, (s.availabilityActions ?? []).map(a => a.id + '@' + +a.at)]);
  return { fits: !findAvailabilityConflicts((s.availabilityActions ?? []).filter(a => +a.at >= NOW), blocks, NOW).length && +s.bakeStart === +bake, nights: newNightHandsOn(s.availabilityActions ?? [], blocks).length, plan, all: JSON.stringify({ plan, water: r?.water, flour: r?.flour, yeast: r?.yeast?.grams, yeastType: r?.yeast?.yeastType ?? i.yeast, wt: r?.waterTemp, hyd: r?.hydration }) };
}

const STD = family => family === 'bread' ? 'standard_bread' : 'home_oven_standard';
const fit = (styleKey, i) => { const pr = getBreadProtocol(styleKey); return !pr || (pr.equipment.includes(i.oven) && pr.supportedMixers.includes(i.mixer)); };
// Simple's inputs on main (round 71, page.tsx chooseMode('simple')): the profile's usual oven when not standard, else the
// standard oven; hand kneading; the last picked yeast (round 71); no chosen flour; 6 °C or the profile's fridge.
function simpleMain(family, last, prof) {
  return { oven: simpleUsualOvenFor(prof, family) ?? STD(family), mixer: 'hand', yeast: last?.yeast ?? 'instant', fridge: prof?.fridgeTemp ?? 6, flour: null };
}
// This branch (round 72 (6), applySimpleCarry): the profile's oven keeps priority; else last time's chosen oven, mixer and
// the flour last chosen for this style; the yeast as main; the fridge as main.
function simpleNow(family, last, prof, styleKey) {
  const usual = simpleUsualOvenFor(prof, family), profOven = usualOvenFor(prof, family);
  const lastOven = family === 'bread' ? last?.ovenBread : last?.ovenPizza;
  const pr = getBreadProtocol(styleKey);
  const oven = usual ?? profOven ?? (lastOven && (!pr || pr.equipment.includes(lastOven)) ? lastOven : STD(family));
  const mixer = last?.mixer && (!pr || pr.supportedMixers.includes(last.mixer)) ? last.mixer : 'hand';
  return { oven, mixer, yeast: last?.yeast ?? 'instant', fridge: prof?.fridgeTemp ?? 6, flour: last?.flour ?? null };
}
// Customize, every preselection confirmed (round 35 + 46): the profile's oven before last time's, last time's mixer, yeast,
// fridge and the style's last flour.
function customNow(family, last, prof) {
  const lastOven = family === 'bread' ? last?.ovenBread : last?.ovenPizza;
  return { oven: usualOvenFor(prof, family) ?? lastOven ?? STD(family), mixer: last?.mixer ?? 'hand', yeast: last?.yeast ?? 'instant', fridge: prof?.fridgeTemp ?? last?.fridgeTemp ?? 6, flour: last?.flour ?? null };
}
const out = {};
function tally(name, a, b) {
  const t = out[name] ??= { cases: 0, identical: 0, planIdentical: 0, recipeChanged: 0, planChanged: 0, fitsMain: 0, fitsNow: 0, lostFits: 0, nightsMain: 0, nightsNow: 0, moreNights: 0 };
  t.cases++; t.fitsMain += +a.fits; t.fitsNow += +b.fits; if (a.fits && !b.fits) t.lostFits++; t.nightsMain += a.nights; t.nightsNow += b.nights; if (b.nights > a.nights) t.moreNights++; if (a.all === b.all) t.identical++; else t.recipeChanged++;
  if (a.plan === b.plan) t.planIdentical++; else t.planChanged++;
}
for (const family of ['pizza', 'bread']) {
  const ovens = Object.keys(family === 'bread' ? D.BREAD_OVEN_TYPES : D.OVEN_TYPES).filter(o => o !== 'griddle');
  const flours = family === 'bread' ? [null, 'bread', 'wholemeal'] : [null, 'pizza00', 'manitoba'];
  for (const styleKey of family === 'bread' ? bread : pizza) for (const T of [18, 24, 30]) for (const bakeH of [10, 24, 48]) {
    for (const blocks of [[], [{ from: new Date(NOW + 15 * 3600000), to: new Date(NOW + 23 * 3600000), label: 'Monday night' }]]) {
      const R = (i, mode) => run(family, styleKey, T, i, bakeH, blocks, mode);
      // 1. A first-timer (no last bake, no profile): Simple byte-identical to main.
      { const a = simpleMain(family, null, null), b = simpleNow(family, null, null, styleKey); tally('firstTimerSimple', R(a, 'simple'), R(b, 'simple')); }
      // 2. A first-timer with a profile usual oven: unchanged (the profile's oven had priority and still has).
      for (const oven of ovens) { const prof = family === 'bread' ? { ovenTypeBread: oven } : { ovenTypePizza: oven };
        const a = simpleMain(family, null, prof), b = simpleNow(family, null, prof, styleKey); if (!fit(styleKey, a) || !fit(styleKey, b)) continue;
        tally(oven === STD(family) ? 'profileStandardOven' : 'profileOtherOven', R(a, 'simple'), R(b, 'simple')); }
      // 3. A returning baker whose last Custom bake chose an oven, a mixer, a yeast and a flour: Simple now plans with them,
      //    and its plan equals Customize's with every preset confirmed (the fridge set at 6 °C on both).
      for (const oven of ovens) for (const mixer of ['hand', 'stand', 'spiral']) for (const flour of flours) {
        const last = { [family === 'bread' ? 'ovenBread' : 'ovenPizza']: oven, mixer, yeast: 'instant', fridgeTemp: 6, flour };
        const a = simpleMain(family, last, null), b = simpleNow(family, last, null, styleKey), c = customNow(family, last, null);
        if (!fit(styleKey, b) || !fit(styleKey, c)) continue;
        tally('returningSimple', R(a, 'simple'), R(b, 'simple'));
        const t = out.simpleEqualsCustomize ??= { cases: 0, samePlan: 0, sameInputs: 0 };
        t.cases++; if (R(b, 'simple').plan === R(c, 'simple').plan) t.samePlan++; if (JSON.stringify(b) === JSON.stringify(c)) t.sameInputs++;
      }
    }
  }
}
console.log(JSON.stringify(out, null, 1));

// Round 35 sweep (not part of npm test): what a new bake is planned with, on main (64f41a8d) and on this branch, for a
// first-timer, a Simple baker whose last bake used fresh or active dry yeast (and another fridge), a Simple baker whose
// profile names a usual oven (an Ooni-type pizza oven, a standard oven…) and a Custom baker who confirms every preset.
// The inputs each version derives are written out below (main: page.tsx selectBakeType/chooseMode at 64f41a8d; this
// branch: the same functions after round 35); the plan and recipe are the engine's for those inputs.
// Run: TZ=Asia/Singapore node tests/round35-carry-sweep.cjs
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
const NOW = Date.parse('2026-12-07T04:00:00Z');
const pizza = ['neapolitan', 'newyork', 'pizza_romana', 'roman', 'pan'], bread = ['baguette', 'pain_complet', 'focaccia', 'ciabatta', 'pita', 'fougasse'];

function run(family, styleKey, T, i, bakeH, blocks, mode) {
  const pool = family === 'bread' ? D.BREAD_OVEN_TYPES : D.OVEN_TYPES;
  const base = pool[i.oven]?.preheatMin ?? 30;
  const preheat = family === 'bread' ? leanBreadPreheatMin(styleKey, i.oven, base) : base;
  const strength = D.recipeFlourStrength(styleKey, mode, undefined);
  const ladder = mode === 'simple' ? 'all' : 'hot';
  const c = { now: NOW, styleKey, kitchenTemp: T, fridgeTemp: i.fridge, flourStrength: strength, tang: 'balanced', preheatMin: preheat, preheatExtraMin: 0, planLadder: ladder, mixerType: i.mixer, numItems: 4, mixingBatches: 1, prefermentType: 'none', poolishStorage: 'auto', bigaStorage: 'auto', prefOffsetH: 0, prefInFridge: false, targetDoughTemp: 24 };
  const bake = new Date(NOW + bakeH * 3600000);
  const p = sp.automaticCommercialPlan(c, blocks, bake, {});
  if (!p.times) return { plan: 'none', all: 'none' };
  const s = U.buildSchedule(p.times.start, bake, blocks, T, preheat, i.mixer, styleKey, 4, 1, false, 1, undefined, ladder);
  let r = null;
  try { r = U.calculateRecipe(styleKey, i.oven, 4, family === 'bread' ? 300 : 260, T, 'normal', s, i.fridge, i.yeast, mode, i.mixer, undefined, undefined, undefined, undefined, 'none'); } catch (e) { r = { err: String(e) }; }
  const plan = JSON.stringify([+p.times.start, (s.availabilityActions ?? []).map(a => a.id + '@' + +a.at)]);
  return { plan, all: JSON.stringify({ plan, water: r?.water, flour: r?.flour, yeast: r?.yeast?.grams, yeastType: r?.yeast?.yeastType ?? i.yeast, wt: r?.waterTemp, hyd: r?.hydration }) };
}

const STD = family => family === 'bread' ? 'standard_bread' : 'home_oven_standard';
const fit = (styleKey, i) => { const pr = getBreadProtocol(styleKey); return !pr || (pr.equipment.includes(i.oven) && pr.supportedMixers.includes(i.mixer)); };
// Simple's inputs. Main: the profile's oven, mixer, yeast and fridge, else last time's yeast and fridge, else the defaults.
function simpleMain(family, last, prof) {
  const pOven = usualOvenFor(prof, family);
  return { oven: pOven ?? STD(family), mixer: prof?.mixerType ?? 'hand', yeast: prof?.yeastType ?? last?.yeast ?? 'instant', fridge: prof?.fridgeTemp ?? last?.fridgeTemp ?? 6 };
}
// This branch: the usual oven only when not standard (a standard one is the default), hand kneading, instant, 6 °C or the profile's.
function simpleNow(family, last, prof) {
  return { oven: simpleUsualOvenFor(prof, family) ?? STD(family), mixer: 'hand', yeast: 'instant', fridge: prof?.fridgeTemp ?? 6 };
}
// Custom, every preselection confirmed. Main: profile before last time for oven, mixer and yeast; profile fridge, else last.
function customMain(family, last, prof) {
  const lastOven = family === 'bread' ? last?.ovenBread : last?.ovenPizza;
  return { oven: usualOvenFor(prof, family) ?? lastOven ?? STD(family), mixer: prof?.mixerType ?? last?.mixer ?? 'hand', yeast: prof?.yeastType ?? last?.yeast ?? 'instant', fridge: prof?.fridgeTemp ?? last?.fridgeTemp ?? 6 };
}
// This branch: the usual oven before last time's; kneading and yeast from last time only (the profile holds neither).
function customNow(family, last, prof) {
  const lastOven = family === 'bread' ? last?.ovenBread : last?.ovenPizza;
  return { oven: usualOvenFor(prof, family) ?? lastOven ?? STD(family), mixer: last?.mixer ?? 'hand', yeast: last?.yeast ?? 'instant', fridge: prof?.fridgeTemp ?? last?.fridgeTemp ?? 6 };
}

const out = {};
function tally(name, a, b) {
  const t = out[name] ??= { cases: 0, identical: 0, planIdentical: 0, recipeChanged: 0, planChanged: 0, instantNow: 0 };
  t.cases++; if (a.all === b.all) t.identical++; else t.recipeChanged++;
  if (a.plan === b.plan) t.planIdentical++; else t.planChanged++;
}
for (const family of ['pizza', 'bread']) {
  const ovens = Object.keys(family === 'bread' ? D.BREAD_OVEN_TYPES : D.OVEN_TYPES).filter(o => o !== 'griddle');
  for (const styleKey of family === 'bread' ? bread : pizza) for (const T of [18, 24, 30]) for (const bakeH of [10, 24, 48]) {
    for (const blocks of [[], [{ from: new Date(NOW + 15 * 3600000), to: new Date(NOW + 23 * 3600000), label: 'Monday night' }]]) {
      const R = (i, mode) => run(family, styleKey, T, i, bakeH, blocks, mode);
      // 1. A first-timer: no last bake, no profile.
      { const a = simpleMain(family, null, null), b = simpleNow(family, null, null); tally('firstTimerSimple', R(a, 'simple'), R(b, 'simple')); }
      { const a = customMain(family, null, null), b = customNow(family, null, null); tally('firstTimerCustom', R(a, 'custom'), R(b, 'custom')); }
      // 2. Simple, last bake with fresh or active dry yeast (fridge 4 or 8 °C): now instant at 6 °C.
      for (const yeast of ['fresh', 'active_dry']) for (const fridgeTemp of [4, 8]) {
        const last = { yeast, fridgeTemp, kitchenTemp: T };
        const a = simpleMain(family, last, null), b = simpleNow(family, last, null);
        tally('simpleLastYeast', R(a, 'simple'), R(b, 'simple'));
        if (b.yeast === 'instant' && a.yeast !== 'instant') out.simpleLastYeast.instantNow++;
      }
      // 3. Simple with a profile usual oven that is not standard (pizza oven = Ooni and the like), and 4. a standard one.
      for (const oven of ovens) {
        const prof = family === 'bread' ? { ovenTypeBread: oven } : { ovenTypePizza: oven };
        const a = simpleMain(family, null, prof), b = simpleNow(family, null, prof);
        if (!fit(styleKey, a) || !fit(styleKey, b)) continue;
        tally(oven === STD(family) ? 'simpleProfileStandardOven' : 'simpleProfileOtherOven', R(a, 'simple'), R(b, 'simple'));
      }
      // 5. Custom, every preselection confirmed: last time's oven/mixer/yeast/fridge, with and without a profile oven.
      for (const oven of ovens) for (const mixer of ['hand', 'stand']) for (const yeast of ['instant', 'fresh']) for (const prof of [null, family === 'bread' ? { ovenTypeBread: STD(family) } : { ovenTypePizza: 'pizza_oven' }]) {
        const last = { [family === 'bread' ? 'ovenBread' : 'ovenPizza']: oven, mixer, yeast, fridgeTemp: 5, kitchenTemp: T };
        const a = customMain(family, last, prof), b = customNow(family, last, prof);
        if (!fit(styleKey, a) || !fit(styleKey, b)) continue;
        tally('customConfirmAll', R(a, 'custom'), R(b, 'custom'));
      }
      // 5b. Custom confirm-all where an old profile also named a mixer and a yeast (no longer read): last time's are used.
      { const last = { mixer: 'hand', yeast: 'instant', fridgeTemp: 6, kitchenTemp: T }, prof = { mixerType: 'stand', yeastType: 'fresh' };
        const a = customMain(family, last, prof), b = customNow(family, last, prof);
        if (fit(styleKey, a) && fit(styleKey, b)) tally('customOldProfileMixerYeast', R(a, 'custom'), R(b, 'custom')); }
    }
  }
}
console.log(JSON.stringify(out, null, 1));

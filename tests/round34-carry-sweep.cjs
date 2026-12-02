// Round 34 sweep (not part of npm test): a Simple baker whose last bake had another oven, mixer or flour now gets the
// first-timer's plan and recipe. Run: TZ=Asia/Singapore node tests/round34-carry-sweep.cjs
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
const NOW = Date.parse('2026-12-07T04:00:00Z');
const pizza = ['neapolitan','newyork','pizza_romana','roman','pan'], bread = ['baguette','pain_complet','focaccia','ciabatta','pita','fougasse'];
const flours = { pizza: [null, { flour1: 'manitoba', flour2: null, ratio1: 100 }, { flour1: 'bread', flour2: null, ratio1: 100 }], bread: [null, { flour1: 'allpurpose', flour2: null, ratio1: 100 }, { flour1: 'wholemeal', flour2: null, ratio1: 100 }] };
function run(family, styleKey, T, oven, mixer, flour, bakeH, blocks) {
  const pool = family === 'bread' ? D.BREAD_OVEN_TYPES : D.OVEN_TYPES;
  const base = pool[oven]?.preheatMin ?? 30;
  const preheat = family === 'bread' ? leanBreadPreheatMin(styleKey, oven, base) : base;
  const strength = D.recipeFlourStrength(styleKey, 'custom', flour ?? undefined);
  const c = { now: NOW, styleKey, kitchenTemp: T, fridgeTemp: 6, flourStrength: strength, tang: 'balanced', preheatMin: preheat, preheatExtraMin: 0, planLadder: 'all', mixerType: mixer, numItems: 4, mixingBatches: 1, prefermentType: 'none', poolishStorage: 'auto', bigaStorage: 'auto', prefOffsetH: 0, prefInFridge: false, targetDoughTemp: 24 };
  const bake = new Date(NOW + bakeH * 3600000);
  const p = sp.automaticCommercialPlan(c, blocks, bake, {});
  if (!p.times) return 'none';
  const s = U.buildSchedule(p.times.start, bake, blocks, T, preheat, mixer, styleKey, 4, 1, false, 1, undefined, 'all');
  let r = null;
  try { r = U.calculateRecipe(styleKey, oven, 4, family === 'bread' ? 300 : 260, T, 'normal', s, 6, 'instant', 'custom', mixer, undefined, undefined, undefined, flour ?? undefined, 'none'); } catch (e) { r = { err: String(e) }; }
  return JSON.stringify({ start: +p.times.start, acts: (s.availabilityActions ?? []).map(a => a.id + '@' + +a.at), water: r?.water, flour: r?.flour, yeast: r?.yeast?.grams, wt: r?.waterTemp, hyd: r?.hydration });
}
let total = 0, changed = 0, planChanged = 0; const byCause = { oven: 0, mixer: 0, flour: 0 };
for (const family of ['pizza', 'bread']) {
  const def = family === 'bread' ? 'standard_bread' : 'home_oven_standard';
  const ovens = Object.keys(family === 'bread' ? D.BREAD_OVEN_TYPES : D.OVEN_TYPES).filter(o => o !== def && o !== 'griddle');
  for (const styleKey of family === 'bread' ? bread : pizza) for (const T of [18, 24, 30]) for (const bakeH of [10, 24, 48]) {
    const blocksSet = [[], [{ from: new Date(NOW + 15 * 3600000), to: new Date(NOW + 23 * 3600000), label: 'Monday night' }]];
    for (const blocks of blocksSet) {
      const first = run(family, styleKey, T, def, 'hand', null, bakeH, blocks);
      for (const oven of [def, ...ovens]) for (const mixer of ['hand', 'stand']) for (const flour of flours[family]) {
        if (oven === def && mixer === 'hand' && !flour) continue;
        const protocol = require('../app/utils/breadProfiles.ts').getBreadProtocol(styleKey);
        if (protocol && (!protocol.equipment.includes(oven) || !protocol.supportedMixers.includes(mixer))) continue;
        total++;
        const carried = run(family, styleKey, T, oven, mixer, flour, bakeH, blocks);
        const pl=x=>{try{const o=JSON.parse(x);return JSON.stringify([o.start,o.acts]);}catch{return x;}}; if (pl(carried)!==pl(first)) planChanged++;
        if (carried !== first) { changed++; if (oven !== def) byCause.oven++; else if (mixer !== 'hand') byCause.mixer++; else byCause.flour++; }
      }
    }
  }
}
console.log(JSON.stringify({ lastBakesWithOtherEquipmentOrFlour: total, simplePlanOrRecipeNowDifferent: changed, planTimesDifferent: planChanged, firstDifferenceFrom: byCause }));

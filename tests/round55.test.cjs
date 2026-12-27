// 8 Dec 2026 round 55 (CLAUDE.md, round 55): the fifth fresh retest (Bangkok, Montréal, Sydney) and the owner's
// decisions on the flour page and the Custom navigation.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { utils } = require('./load-production.cjs');
process.env.TZ = process.env.TZ || 'UTC';
const ts = require('typescript');
require.extensions['.tsx'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true }, fileName: filename }).outputText, filename);
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const { comparableW, wFromProtein } = require('../app/utils/flourStrength.ts');
const { buildMaestroContext } = require('../app/utils/maestroContext.ts');

const RH = 'Robin Hood Best for Bread · Homestyle White';
const sophie = (first) => first === 'caputo'
  ? { flour1: 'pizza00', w1: 270, wOverride: 270, w1Source: 'typical', brandProduct: 'Caputo Pizzeria', flour2: 'bread', w2: 260, w2Source: 'typical', customFlour2Name: RH, ratio1: 70 }
  : { flour1: 'bread', w1: 260, wOverride: 260, w1Source: 'typical', brandProduct: RH, flour2: 'pizza00', w2: 270, w2Source: 'typical', customFlour2Name: 'Caputo Pizzeria', ratio1: 30 };
const recipeFor = (blend, pref = 'poolish') => {
  const schedule = utils.buildSchedule(new Date('2026-12-11T12:00Z'), new Date('2026-12-12T17:30Z'), [], 20, 60, 'stand', 'neapolitan');
  return utils.calculateRecipe('neapolitan', 'home_oven_steel', 6, 260, 20, 'normal', schedule, 4, 'instant', 'custom', 'stand', undefined, undefined, undefined, blend, pref, null, 20, undefined, undefined, false, 1.5, false, undefined, 12);
};

test('P1.2: one comparable strength: a stated W, else the W the protein reads on one estimator, else the type', () => {
  assert.equal(wFromProtein(12.5), 280);
  assert.equal(wFromProtein(13.3), 317);
  assert.ok(wFromProtein(11) < wFromProtein(12) && wFromProtein(12) < wFromProtein(13) && wFromProtein(13) < wFromProtein(14.5));
  // Montréal: the 13.3 % Canadian bread flour (catalogue "W ~260", a type guess) ranks above Caputo Pizzeria (12.5 %, "W ~270").
  const caputo = comparableW({ key: 'pizza00', w: 270, source: 'typical', name: 'Caputo Pizzeria' });
  const rh = comparableW({ key: 'bread', w: 260, source: 'typical', name: RH });
  assert.ok(rh > caputo, `${rh} > ${caputo}`);
  // A stated W stays the flour's W; rye keeps its type.
  assert.equal(comparableW({ key: 'pizza00', w: 320, source: 'manual', name: 'Caputo Pizzeria' }), 320);
  assert.equal(comparableW({ key: 'rye', w: 160, source: 'typical', name: 'Rye' }), 160);
});

test('P1.2: Sophie\'s 70/30 poolish takes the bread flour, whichever flour the blend starts from; the whole dough keeps 70/30', () => {
  for (const first of ['caputo', 'rh']) {
    const r = recipeFor(sophie(first));
    const rhIndex = r.flourParts.findIndex(p => p.name === RH);
    assert.equal(r.prefFlourParts[rhIndex], Math.min(r.flourParts[rhIndex].grams, Math.round(r.preferment.prefFlour)), JSON.stringify([r.flourParts, r.prefFlourParts]));
    const total = r.flourParts.reduce((s, p) => s + p.grams, 0);
    assert.equal(total, r.flour);
    assert.ok(Math.abs(r.flourParts[rhIndex].grams / r.flour * 100 - 30) < 0.2);
  }
});

test('P1.2: Maestro reads each stage\'s flours and the rule that keeps the blend', () => {
  const recipe = recipeFor(sophie('caputo'));
  const ctx = buildMaestroContext({ recipe, schedule: null, styleKey: 'neapolitan', numItems: 6, hydration: 65, kitchenTemp: 20, prefermentType: 'poolish', locale: 'fr', units: 'metric' });
  assert.match(ctx, /FLOUR BY STAGE: whole dough \d+g Caputo Pizzeria \(70%\) \+ \d+g Robin Hood[^;]*\(30%\); poolish \d+g Robin Hood/);
  assert.match(ctx, /final dough \d+g Caputo Pizzeria \+ \d+g Robin Hood/);
  assert.match(ctx, /the blend of the whole dough is the same whichever flour goes into the poolish/);
});

const page = read('app/[locale]/page.tsx');
const guide = read('app/components/BakeGuide.tsx');
const picker = read('app/components/SchedulePicker.tsx');
const L = require('../app/utils/bakeLine.ts');
const { riseFitText, riseNote } = require('../app/utils/riseBand.ts');
const { planChanges } = require('../app/utils/planChanges.ts');
const { keyPlanEvents } = require('../app/utils/planCalendar.ts');
const { styleSpeedTag } = require('../app/utils/styleSpeed.ts');
const { assessScheduleDraft } = require('../app/utils/scheduleDraft.ts');
const H = 3600000;

test('P0 flour page: tags read against the plan; no millers sentence; rise is the first filter; no Rye shortcut', () => {
  assert.equal(riseFitText('days', 'en'), 'Holds 2–3 days in the fridge');
  assert.equal(riseFitText('overnight', 'en', 'days'), 'Holds less than your plan');
  assert.equal(riseFitText('days', 'en', 'days'), 'Fits your 2–3 day plan');
  assert.equal(riseFitText('days', 'fr', 'overnight'), 'Convient à votre planning d’une nuit');
  assert.doesNotMatch(riseNote('day', 'en') + riseNote('days', 'fr'), /millers|meuniers/);
  const browser = read('app/components/FlourCatalogueBrowser.tsx');
  assert.doesNotMatch(browser, /setType\('rye'\)/);
  assert.ok(browser.indexOf('const controls=<>\n {riseChips&&<div data-rise-chips') > 0, 'the rise chips open the folded Filters');
  assert.match(browser, /filtersActive&&<button type="button" data-filters-clear/);
  assert.match(browser, /found===1\?\(fr\?'résultat':'result'\)/); // round 90: saved flours count among the results
});

test('P1.1: the starter search builds each dough draft once and skips a mix inside a busy time; one budget per replan', () => {
  const cache = new Map();
  const input = { start: new Date('2026-12-16T12:00Z'), bake: new Date('2026-12-18T12:00Z'), blocks: [], kitchenTemp: 29, preheatMin: 30, mixerType: 'hand', styleKey: 'sourdough', isSourdough: true,
    from: new Date('2026-12-16T00:00Z'), to: new Date('2026-12-17T00:00Z'), now: Date.parse('2026-12-12T13:00Z'), methodValid: true, planLadder: 'all' };
  const a = assessScheduleDraft(input), b = assessScheduleDraft(input, cache), c = assessScheduleDraft(input, cache);
  assert.equal(JSON.stringify(a), JSON.stringify(b));
  assert.equal(JSON.stringify(b), JSON.stringify(c));
  assert.equal(cache.size, 1);
  assert.match(picker, /if\(!covers&&findAvailabilityConflicts\(\[\{id:'mix',at:new Date\(mix\),end:new Date\(mix\+1\)\}\],candidateBlocks,now\)\.length\)continue;/);
  assert.match(picker, /const REPLAN_SEARCH_BUDGET_MS = 4000;/);
  assert.match(picker, /if\(searchDeadlineRef\.current!=null&&performance\.now\(\)>searchDeadlineRef\.current\)return null;/);
});

test('P1.3: an early fridge tick moves the dough there, "since" its tick; the bulk is named; batch folds kept', () => {
  const at = s => new Date(Date.parse(s + 'Z'));
  const model = L.buildBakeLine({ locale: 'en', start: at('2026-12-11T16:30'), startKey: 'mix', steps: [{ key: 'cold-in-2', at: at('2026-12-11T19:00'), label: 'In' }, { key: 'cold-out-2', at: at('2026-12-12T07:15'), label: 'Out' }],
    bakeAt: at('2026-12-12T12:30'), actions: [{ id: 'mix', at: at('2026-12-11T16:30') }, { id: 'cold-in-2', at: at('2026-12-11T19:00') }, { id: 'cold-out-2', at: at('2026-12-12T07:15') }] });
  const next = { key: 'cold-out-2', label: 'Out', at: Date.parse('2026-12-12T07:15Z') };
  const now = Date.parse('2026-12-11T18:52Z');
  assert.match(L.nowState(model, now, next, 'en').text, /^Rising/);
  const early = L.nowState(model, now, next, 'en', { early: { at: Date.parse('2026-12-11T19:00Z'), since: now } });
  assert.match(early.text, /^In the fridge since/);
  assert.match(L.nowState(model, now, next, 'fr', { early: { at: Date.parse('2026-12-11T19:00Z'), since: now } }).text, /^Au frigo depuis/);
  assert.match(guide, /\/\^fold-\\d\+\(-batch-\\d\+\)\?\$\/\.test\(f\)/);
  const { stripSegments } = require('../app/components/BakeLine.tsx');
  assert.equal(stripSegments(model, 'fr')[0].label.split(' ')[0], 'Pointage');
});

test('P1.3: mid-mix the bar names the starter and salt; the late question waits for the mix to end; cooking button follows the clock', () => {
  assert.match(guide, /title: isSourdough \? \(l === 'fr' \? 'Levain et sel' : 'Add starter and salt'\)/);
  assert.match(guide, /const lateAfterMs = finishLeadH !== undefined \? onTimeMs\(finishLeadH, lateMixAfterH !== undefined \? lateMixAfterH - 0\.25 : 0\) : RECORDED_ON_PLAN_MS;/); // round 118 (4): the mix's own end plus 15 minutes
  // Round 81, retired: the section footer of rounds 46–76 (the code this pinned) is gone; Preparation (round 78) and Baking & serving (round 81) are direct guides, their bar is ‹ Previous / Next ›. assert.match(guide, /'data-cook-next-step': String\(target\.step\)/);
});

test('P1.5/P2: one name per step (tray, into the fridge), FR pétrissée, plain starter words', () => {
  const ev = keyPlanEvents([{ id: 'cold-out-2', at: new Date('2026-12-13T07:30Z') }], false, { tray: true });
  assert.equal(ev.find(e => e.key === 'cold-out-2').label, 'Take the tray out of the fridge');
  const fold = keyPlanEvents([{ id: 'fold-1', at: new Date('2026-12-11T17:15Z') }, { id: 'fold-2', at: new Date('2026-12-11T17:45Z') }, { id: 'fold-1-batch-2', at: new Date('2026-12-11T17:20Z') }, { id: 'fold-2-batch-2', at: new Date('2026-12-11T17:50Z') }], true);
  assert.ok(!fold.some(e => /fournée|lot/i.test(e.label)), JSON.stringify(fold.map(e => e.label)));
  assert.equal(styleSpeedTag('pain_levain', { fr: false }).text, 'Needs a starter');
  assert.match(picker, /Your starter won’t be at its best by \$\{fmtCardHM\(pendingEatTime,false\)\}\./);
  const en = JSON.parse(read('messages/en.json')), fr = JSON.parse(read('messages/fr.json'));
  assert.equal(en.bakeGuide.stepTitles.coldRetard, 'Dough into the fridge');
  assert.equal(fr.bakeGuide.stepTitles.coldRetard, 'Mettre la pâte au réfrigérateur');
});

test('P1.6/P1.7: total yeast with a preferment; the restored plan is the plan the baker has; title, starter feed, preferment', () => {
  const at = s => Date.parse(s + 'Z');
  const base = { steps: [], bake: at('2026-12-12T18:00'), yeastG: 1.6, yeastTotal: true, yeastStages: { pref: '0.2 g', final: '1.4 g', name: 'poolish' } };
  const after = { ...base, bake: at('2026-12-12T12:30'), yeastG: 1.8, yeastStages: { pref: '0.2 g', final: '1.55 g', name: 'poolish' } };
  const fr = planChanges(base, after, 'fr').map(c => c.text);
  assert.ok(fr.includes('levure au total 1,8 g (au lieu de 1,6 g)'), fr.join(' | '));
  assert.match(page, /if\(!acceptedSnapRef\.current&&recipeGenerated&&!protocolStale&&!planRegenPending\.current&&currentPlanSnap&&acceptedPlan&&eatTime&&acceptedPlan\.bakeAt===\+eatTime/);
  assert.match(page, /if \(eatTime && !bakeName\.trim\(\) && \(nameHour === undefined \|\| recipeGenerated\)\) setNameHour\(eatTime\.getHours\(\)\);/);
  assert.match(page, /if\(record\.actualAt<=now&&now-record\.actualAt<=24\*3600000/);
  assert.doesNotMatch(page, /why: first === last \? 'last' : 'fits'/);
});

// Round 27 (30 Nov 2026): the rest of the final-test findings and the owner's decisions after round 26.
// S1 is swept through the real picker (tests/roundtrip, round 27 report); these are the pure parts. Singapore clock.
process.env.TZ = 'Asia/Singapore';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript'), Module = require('node:module');
const resolve = Module._resolveFilename;
Module._resolveFilename = function (r, ...x) { return resolve.call(this, r.startsWith('@/') ? path.join(__dirname, '..', r.slice(2)) : r, ...x); };
const compile = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true }, fileName: f }).outputText, f);
require.extensions['.ts'] = compile; require.extensions['.tsx'] = compile;
const NOW = Date.parse('2026-12-07T12:00:00+08:00'); // Monday noon
const RealDate = Date;
global.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } };
const original = Module._load;
Module._load = function (id, ...args) { if (id === '@anthropic-ai/sdk') return { __esModule: true, default: class { messages = { create: async () => { throw new Error('no model'); } } } }; return original.call(this, id, ...args); };
const route = require('../app/api/bake-coach/route.ts');
Module._load = original;
const utils = require('../app/utils.ts');
const av = require('../app/utils/scheduleAvailability.ts');
const sp = require('../app/components/SchedulePicker.tsx');
const fc = require('../app/components/FermentChart.tsx');
const units = require('../app/utils/units.ts');
const lean = require('../app/utils/leanBreadBake.ts');
const pacing = require('../app/utils/partyPacing.ts');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const H = 3600000;
const SG = s => new Date(s + '+08:00');
const presets = (work, nights) => ({ sleep: { enabled: nights, from: '23:00', to: '07:00' }, work: { enabled: work, from: '09:00', to: '18:00' } });

test('T1: Roman tray and pan pizza get an optional overnight cold, in step in all three engines, only with busy times', () => {
  // Multi-engine rule: utils.ts and SchedulePicker.tsx STYLE_FERM_DEFAULTS and FermentChart.tsx, one value each.
  const source = read('app/utils.ts');
  for (const style of ['roman', 'pan']) {
    assert.match(source, new RegExp(`${style}:\\s+\\{ coldH: 0,\\s+rtH: \\d, optionalColdH: 24 \\}`));
    assert.equal(sp.STYLE_FERM_DEFAULTS[style].optionalColdH, 24);
    assert.equal(fc.OPTIONAL_OVERNIGHT_COLD_H[style], 24);
    assert.equal(sp.STYLE_FERM_DEFAULTS[style].coldH, 0, 'coldH unchanged: every other plan stays as it was');
  }
  assert.equal(utils.overnightColdH('roman', false, 27), 0, 'no busy times: room temperature, as before');
  assert.equal(utils.overnightColdH('roman', true, 10), 0, 'within the room plan: as before');
  assert.equal(utils.overnightColdH('roman', true, 27), 24);
  assert.equal(utils.overnightColdH('neapolitan', true, 27), 0, 'cold styles keep their own cold');
  const bake = SG('2026-12-09T19:30:00'), start = new Date(+bake - 26 * H);
  const free = utils.buildSchedule(start, bake, [], 22, 45, 'hand', 'roman', 2, 1, false, 1, undefined, 'all');
  assert.equal(free.totalColdHours, 0);
  const blocks = av.profileBlocksForBake(new Date(NOW), bake, presets(true, true));
  const busy = utils.buildSchedule(start, bake, blocks, 22, 45, 'hand', 'roman', 2, 1, false, 1, undefined, 'all');
  assert.ok(busy.totalColdHours > 18 && busy.totalColdHours <= 24, `${busy.totalColdHours}`);
  // The yeast is re-solved on the cold path: well above the 0.05 % floor (a 26 h room plan sat on it).
  const dose = s => utils.calculateRecipe('roman', 'home_oven_standard', 2, 700, 22, 'normal', s, 6, 'instant', 'simple', 'hand').yeast.pct;
  assert.equal(dose(free), 0.05);
  assert.ok(dose(busy) > 0.12 && dose(busy) < 0.25, `${dose(busy)}`);
  // The readiness window reaches back to the evening before only with busy times.
  const w = busy => sp.commercialReadinessWindow({ ...sp.STYLE_FERM_DEFAULTS.roman, styleKey: 'roman', busy, flourStrength: 1, kitchenTemp: 22, preheatMin: 45, totalWindowH: 60 });
  assert.equal(w(false).from, 11);
  assert.equal(w(true).from, sp.OVERNIGHT_FROM_H);
});

test('T1: a weekday Roman tray dinner around a 9–6 job and nights is planned the evening before', () => {
  // 8:30pm: out of the fridge at 6:00pm when work ends (a quick step on its edge), proofed in the tray while the oven heats.
  // (7:30pm leaves 1 h 30 after work: the final exit falls in work, one step, the shortest warm-up's case.)
  const bake = SG('2026-12-09T20:30:00');
  const blocks = av.profileBlocksForBake(new Date(NOW), bake, presets(true, true));
  const ctx = { now: NOW, styleKey: 'roman', kitchenTemp: 22, fridgeTemp: 6, flourStrength: 1, tang: 'balanced', preheatMin: 45, preheatExtraMin: 0,
    planLadder: 'all', mixerType: 'hand', numItems: 2, mixingBatches: 1, prefermentType: 'none', poolishStorage: 'auto', bigaStorage: 'auto', prefOffsetH: 0, prefInFridge: false, targetDoughTemp: 24 };
  const p = sp.automaticCommercialPlan(ctx, blocks, bake, {});
  assert.ok(p.times, p.kind);
  const s = utils.buildSchedule(p.times.start, bake, blocks, 22, 45, 'hand', 'roman', 2, 1, false, 1, undefined, 'all');
  const acts = (s.availabilityActions ?? []).filter(a => +a.at >= NOW);
  assert.deepEqual(av.findAvailabilityConflicts(acts, blocks, NOW).map(c => c.action.id), []);
  assert.deepEqual(av.newNightHandsOn(acts, blocks).map(a => a.id), []);
  assert.ok(s.totalColdHours > 0 && +p.times.start < +SG('2026-12-09T09:00:00'), 'mixed the evening before');
});

test('T2: the clash sheet states the plan\'s own time out of the fridge; a shorter warm-up says it is shorter', () => {
  const src = read('app/components/SchedulePicker.tsx');
  assert.match(src, /this plan takes your dough out of the fridge at \$\{[^}]+\} \(\$\{lead\} before\)/);
  assert.match(src, /ce plan sort la pâte du réfrigérateur à \$\{[^}]+\} \(\$\{lead\} avant\)/);
  assert.match(src, /a shorter warm-up, \$\{warm\}/);
  assert.match(src, /réchauffage plus court, \$\{warm\}/);
  assert.doesNotMatch(src, /needs to leave the fridge/);
});

test('H2: a fridge time sets the cold retard; the window must fit; an entered amount reaches its windows continuously', () => {
  const bake = SG('2026-12-12T18:30:00');
  const o = { bake, blocks: [], kitchenTemp: 22, preheatMin: 45, mixerType: 'stand', styleKey: 'neapolitan', numItems: 6, itemWeight: 260, mixingBatches: 1, fridgeTemp: 6, hydration: 60, planLadder: 'hot' };
  for (const h of utils.FRIDGE_TIME_CHOICES) {
    const t = utils.fridgeTimeTiming(h, { ...o, maxH: 120 });
    assert.ok(t && t.from > t.center && t.to < t.center, `${h}`);
    const s = utils.buildSchedule(new Date(+bake - t.center * H), bake, [], 22, 45, 'stand', 'neapolitan', 6, 1, false, 1, undefined, 'hot');
    assert.ok(Math.abs(s.totalColdHours - h) <= 0.5, `${h}: ${s.totalColdHours}`);
  }
  assert.equal(utils.fridgeTimeTiming(72, { ...o, maxH: 40 }), null, 'a window the bake cannot hold');
  assert.equal(utils.longestFittingFridgeTime({ ...o, maxH: 40 }), 24);
  assert.equal(utils.longestFittingFridgeTime({ ...o, maxH: 20 }), null);
  for (const style of ['roman', 'brioche', 'pain_levain', 'sourdough', 'pain_seigle']) assert.equal(utils.fridgeTimeOffered(style), false, style);
  for (const style of ['neapolitan', 'newyork', 'baguette']) assert.equal(utils.fridgeTimeOffered(style), true, style);
  // The jump (report H2: 0.12 % dry yeast needed 52 h or more, 0.13 % at most 32 h): a slightly lower amount moves the
  // knead a little earlier, never to the style's far window.
  let previous = 0;
  const centres = [];
  for (const ady of [0.13, 0.125, 0.12, 0.115, 0.11, 0.105, 0.1, 0.09]) {
    const t = utils.enteredYeastTiming(Math.round(ady / 1.33 * 10000) / 10000, { ...o, anchorH: 26, maxH: 150 });
    assert.ok(t && t.center >= previous, `${ady}: ${t && t.center} after ${previous}`);
    assert.ok(t.center - previous <= 12 || previous === 0, `${ady}: from ${previous} to ${t.center}`);
    previous = t.center; centres.push(t.center);
  }
  // Round 59: the balls' shorter time out leaves less room time at each knead, so each amount needs about 3 h more (43 h).
  assert.ok(centres[2] <= 43, `0.12 % reaches a window by 43 h: ${centres}`);
});

test('H3: Maestro gets the step\'s own facts, and they win', () => {
  assert.equal(route.stepFactsPrompt(''), '');
  assert.equal(route.stepFactsPrompt(undefined), '');
  const p = route.stepFactsPrompt('Bake · upper-middle rack · preheat 45 min at 250 °C');
  assert.match(p, /upper-middle rack/);
  assert.match(p, /The step's facts win/);
  assert.ok(route.stepFactsPrompt('x'.repeat(5000)).length < 2100, 'clipped');
  const guide = read('app/components/BakeGuide.tsx');
  assert.match(guide, /'Ask about this step'/);
  assert.match(guide, /'Poser une question sur cette étape'/);
});

test('H4/H7: busy times belong to the person; repeating ones carry under their own name; rule B without them', () => {
  const bake = SG('2026-12-10T19:30:00');
  const base = av.profileBlocksForBake(new Date(NOW), bake, presets(true, true));
  assert.deepEqual(av.personBlocksForBake(new Date(NOW), bake, presets(true, true), [], []), base, 'rule B: exactly the presets');
  const sleep = { id: 's', label: 'Sleep', repeat: 'daily', from: '09:00', to: '16:00' };
  const once = { id: 'o', label: 'Dinner', repeat: 'once', from: '2026-12-09T19:00', to: '2026-12-09T22:00' };
  const custom = av.customBlocksForBake(new Date(NOW), bake, [sleep, once]);
  assert.ok(custom.filter(b => b.label === 'Sleep').length >= 3);
  assert.ok(custom.every(b => b.label !== 'Sleep' || new Date(b.from).getHours() === 9 && new Date(b.to).getHours() === 16));
  assert.equal(custom.filter(b => b.label === 'Dinner').length, 1);
  const weekdays = av.customBlocksForBake(new Date(NOW), SG('2026-12-13T12:00:00'), [{ ...sleep, repeat: 'weekdays' }]);
  assert.ok(weekdays.every(b => { const d = new Date(b.from).getDay(); return d >= 1 && d <= 5; }));
  // Another live bake's hands-on time: steps closer than 30 min join; the bake holds its oven window.
  const other = av.otherBakeBusyBlocks([{ id: 'mixing', time: +SG('2026-12-09T15:00:00') }, { id: 'divide', time: +SG('2026-12-09T17:00:00') }, { id: 'eat', time: +SG('2026-12-09T19:30:00') }],
    +SG('2026-12-09T19:30:00'), +SG('2026-12-09T21:00:00'), 'Pizza night · other bake', NOW);
  assert.deepEqual(other.map(b => [new Date(b.from).getHours(), new Date(b.to).getHours()]), [[15, 15], [17, 17], [19, 21]]);
  assert.equal(sp.namedBusy('Sleep', false), 'during “Sleep”');
  assert.equal(sp.namedBusy('Sommeil', true), 'pendant « Sommeil »');
  assert.equal(sp.namedBusy('Pizza night · other bake', false), 'during your other bake, Pizza night');
});

test('H5: en-US starts in imperial; salt never in ounces (round 29: table-salt teaspoons with grams)', () => {
  assert.equal(units.defaultUnits('en-US'), 'imperial');
  assert.equal(units.defaultUnits('en-GB'), 'metric');
  assert.equal(units.defaultUnits('fr-FR'), 'metric');
  assert.equal(units.displaySaltWeight(27, 'imperial', 'en'), '4 ½ tsp table salt · 27 g');
  assert.equal(units.displaySaltWeight(13.5, 'imperial', 'en'), '2 ¼ tsp table salt · 14 g');
  assert.equal(units.displaySaltWeight(8.4, 'imperial', 'en'), '1 ⅜ tsp table salt · 8 g');
  assert.equal(units.displaySaltWeight(40, 'imperial', 'en'), '6 ⅝ tsp table salt · 40 g');
  assert.equal(units.displaySaltWeight(27, 'metric', 'en'), '27 g');
  assert.match(lean.guideWeightText('Add salt (17 g)', 'imperial', 'en'), /17 g/);
  assert.match(lean.guideWeightText('Flour (600 g)', 'imperial', 'en'), /oz/);
});

test('Party: from 6 pizzas a bake order and a pace', () => {
  const pizza = (id, ovenTemp, n) => ({ id, ovenTemp, ingredients: Array.from({ length: n }, () => ({})), name: { en: id, fr: id } });
  const few = [{ pizza: pizza('a', 'high', 2), qty: 5 }];
  assert.equal(pacing.partyPacing(few, 'pizza_oven'), null);
  const many = [{ pizza: pizza('nutella', 'mid', 2), qty: 2 }, { pizza: pizza('diavola', 'mid', 4), qty: 4 }, { pizza: pizza('marinara', 'high', 3), qty: 6 }];
  const p = pacing.partyPacing(many, 'pizza_oven', new Set(['nutella']));
  // Round 60 (f, FB C11): a pizza oven takes one pizza at a time: about 2 min each, 12 pizzas, about 24 min.
  assert.equal(p.wave, 1); assert.equal(p.waveMin, 2); assert.equal(p.waves, 12); assert.equal(p.totalMin, 24);
  assert.deepEqual(p.order.map(e => e.pizza.id), ['marinara', 'diavola', 'nutella']);
  assert.equal(pacing.pacingLine(p, false), 'One at a time, about 2 min each');
  assert.equal(pacing.pacingLine(p, true), 'Une à la fois, environ 2 min chacune');
  const home = pacing.partyPacing(many, 'home_oven_steel', new Set(['nutella']));
  assert.equal(home.wave, 1);
  assert.equal(pacing.pacingLine(home, false), 'One at a time, about 10 min each');
});

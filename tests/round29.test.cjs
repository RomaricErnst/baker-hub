// Round 29 (30 Nov 2026): last findings before launch. Pure parts; the solver changes (B1, H3) are swept through the
// real picker (tests/roundtrip, round 29 sweeps in CLAUDE.md) and walked in tests/mobile/round29.spec.cjs.
process.env.TZ = 'Asia/Singapore';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript'), Module = require('node:module');
const resolve = Module._resolveFilename;
Module._resolveFilename = function (r, ...x) { return resolve.call(this, r.startsWith('@/') ? path.join(__dirname, '..', r.slice(2)) : r, ...x); };
const compile = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true }, fileName: f }).outputText, f);
require.extensions['.ts'] = compile; require.extensions['.tsx'] = compile;
const NOW = Date.parse('2026-11-30T11:30:00+08:00'); // Monday, at work
const RealDate = Date;
global.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } };
const lean = require('../app/utils/leanBreadBake.ts');
const flour = require('../app/lib/flourGuidance.ts');
const u = require('../app/utils.ts');
const units = require('../app/utils/units.ts');
const shared = require('../app/utils/sharedStarter.ts');
const page = fs.readFileSync(path.join(__dirname, '../app/[locale]/page.tsx'), 'utf8');
const guide = fs.readFileSync(path.join(__dirname, '../app/components/BakeGuide.tsx'), 'utf8');
const picker = fs.readFileSync(path.join(__dirname, '../app/components/SchedulePicker.tsx'), 'utf8');
const profiles = require('../app/utils/breadProfiles.ts');
const at = s => new Date(s + '+08:00');

test('H1: imperial salt reads as table-salt teaspoons with grams, in every place; metric unchanged', () => {
  // 1 tsp table salt = 6 g (King Arthur, Wild Yeast), on the ⅛ tsp grid.
  assert.equal(units.TABLE_SALT_G_PER_TSP, 6);
  assert.equal(units.displaySaltWeight(7, 'imperial', 'en'), '1 ⅛ tsp table salt · 7 g');
  assert.equal(units.displaySaltWeight(19, 'imperial', 'en'), '3 ⅛ tsp table salt · 19 g');
  assert.equal(units.displaySaltWeight(18, 'imperial', 'en'), '3 tsp table salt · 18 g');
  assert.equal(units.displaySaltWeight(2, 'imperial', 'en'), '⅜ tsp table salt · 2 g');
  assert.equal(units.displaySaltWeight(19, 'imperial', 'fr'), '3 ⅛\u00a0c. à café de sel fin · 19\u202fg');
  assert.equal(units.displaySaltWeight(19, 'metric', 'en'), '19 g');
  assert.equal(units.displaySaltWeight(40, 'metric', 'en'), '40 g');
  for (const g of [3, 7, 19, 28, 40, 75]) assert.doesNotMatch(units.displaySaltWeight(g, 'imperial', 'en'), /oz/);
  assert.equal(units.eighthSpoons(1.25), '1 ¼');
  assert.equal(units.eighthSpoons(0.05), '⅛');
  // Guide texts, either word order; other ingredients unchanged; metric unchanged.
  assert.equal(lean.guideWeightText('Add salt (17 g).', 'imperial', 'en'), 'Add salt (2 ⅞ tsp table salt · 17 g).');
  assert.equal(lean.guideWeightText('Add 19 g salt and mix.', 'imperial', 'en'), 'Add 3 ⅛ tsp table salt · 19 g and mix.');
  assert.equal(lean.guideWeightText('Add 40 g of salt.', 'imperial', 'en'), 'Add 6 ⅝ tsp table salt · 40 g.');
  assert.equal(lean.guideWeightText('Add 600 g flour.', 'imperial', 'en'), 'Add 21.2 oz flour.');
  assert.equal(lean.guideWeightText('Add 19 g salt.', 'metric', 'en'), 'Add 19 g salt.');
  // Preparation's "Use now" list, the shopping list and the recipe all go through displaySaltWeight.
  assert.match(guide, /key==='salt' \? displaySaltWeight\(grams,u,l\)/);
  const shopping = require('../app/lib/doughShopping.ts');
  assert.match(fs.readFileSync(path.join(__dirname, '../app/lib/doughShopping.ts'), 'utf8'), /displaySaltWeight\(Math\.round\(recipe\.salt\), units, locale\)/);
  assert.ok(shopping);
  // One kosher-salt note where the salt line is, imperial only; EN and FR strings.
  const en = require('../messages/en.json'), fr = require('../messages/fr.json');
  assert.equal(en.recipeOutput.kosherSaltNote, 'Using kosher salt? Diamond Crystal: about double the spoons; weigh it if you can.');
  assert.ok(fr.recipeOutput.kosherSaltNote);
  assert.match(fs.readFileSync(path.join(__dirname, '../app/components/RecipeOutput.tsx'), 'utf8'), /const saltNote = inOz \?/); // round 63 (item 4): the note follows the weights shown (none once an imperial reader reads grams)
});

test('H1: US bakers read US flour names; everyone else is unchanged', () => {
  assert.equal(flour.recommendedFlourName('newyork', 'en', true), 'Bread flour (12.5%+ protein)');
  assert.equal(flour.recommendedFlourName('newyork', 'en'), 'Strong bread flour (13% protein or more)');
  assert.equal(flour.recommendedFlourName('newyork', 'fr', true), 'Farine de blé panifiable forte (13 % de protéines ou plus)');
  assert.equal(flour.recommendedFlourName('pain_complet', 'en', true), 'Whole wheat flour');
  assert.equal(flour.recommendedFlourName('pain_mie', 'en', true), 'All-purpose flour, not self-rising');
  for (const style of ['newyork', 'sourdough', 'pain_levain', 'brioche', 'pain_campagne', 'unknown'])
    assert.doesNotMatch(flour.recommendedFlourName(style, 'en', true), /Strong (white )?bread|self-raising|Wholemeal|Plain white/);
  assert.equal(flour.flourShoppingName('newyork', 'en', 'simple', undefined, true, true), 'Bread flour (12.5%+ protein)');
  assert.match(page, /flourShoppingName\([^)]*prefersBroiler\(\)\)/);
});

test('H2: one preheat value, on the plan grid; the dough is planned with the oven’s own figure', () => {
  // The page shows the preheat on the quarter hour: 20 min → 30 min, moved by withLongerPreheat (the Preheat step alone).
  // Round 113: the same figure for any bake time (`preheatMinFor`), so a moved bake is judged on the plan it gives.
  // Round 31, item 7: a traditional oven's longer fire joins the chosen extra (the larger of the two).
  assert.match(page, /return basePreheatMin >= 15 \? Math\.ceil\(\(basePreheatMin \+ Math\.max\(chosenMin, traditionalExtraMin\)\) \/ 15\) \* 15/);
  assert.match(page, /withLongerPreheat\(plan, eatTime, shownPreheatExtraMin, blocks\)/);
  const bake = at('2026-12-05T13:00'), start = at('2026-12-04T20:30');
  const plan = u.buildSchedule(start, bake, [], 22, 20, 'hand', 'focaccia', 1, 1, false, 1, undefined, 'all');
  assert.equal(+plan.preheatStart, +at('2026-12-05T12:40'));
  const shown = u.withLongerPreheat(plan, bake, 10, []);
  assert.equal(+shown.preheatStart, +at('2026-12-05T12:30'));
  // Only the preheat moved.
  const strip = s => (s.availabilityActions ?? []).filter(a => a.id !== 'preheat').map(a => [a.id, +a.at]);
  assert.deepEqual(strip(shown), strip(plan));
  // The tray position is named (King Arthur, Big and Bubbly Focaccia: racks in the upper and lower thirds, bake on the lower rack).
  const foc = profiles.getBreadProtocol ? profiles.getBreadProtocol('focaccia') : null;
  const text = JSON.stringify(foc ?? fs.readFileSync(path.join(__dirname, '../app/utils/breadProfiles.ts'), 'utf8'));
  assert.match(text, /rack in the lower third/);
  assert.match(text, /grille au tiers inférieur/);
});

test('H3: a fridge starter’s take-out before its first feed is one of its steps, judged like the others', () => {
  const night = { from: at('2026-12-03T23:00'), to: at('2026-12-04T07:00'), label: 'Thursday night' };
  const events = [
    { kind: 'last_fed', time: at('2026-11-23T05:00') },
    { kind: 'intermediate_refresh', time: at('2026-12-04T07:00') },
    { kind: 'pre_mix', time: at('2026-12-04T21:30') },
  ];
  // The plan shows a take-out at 5:30am (the feed less the 1 h 30 warm-up at 22 °C) …
  const shown = shared.withStarterTakeOut(events, true, 1.5, NOW, false);
  const out = shown.find(e => e.kind === 'fridge_out');
  assert.equal(+out.time, +at('2026-12-04T05:30'));
  // … inside the night: the solver and the S1 ranking count it now (starterHandsOnActions with the take-out).
  assert.ok(night.from <= out.time && out.time < night.to);
  assert.match(picker, /function implicitTakeOutMs/);
  assert.match(picker, /starterHandsOnActions\(events,now,starterTakeOut\)/);
});

test('B1: a counter starter days ahead has the fridge hold with the refresh after a busy time', () => {
  assert.match(picker, /Path B with the refresh after work \(round 29, B1\)/);
  // Its refresh rises with the rest from the last feed to it, on the card and in scoring alike.
  assert.match(picker, /fridgeHoldRefreshStretch: stretch/);
  assert.match(picker, /const holdStretch = _fridgeHoldRefreshStretch \?\? refreshStretch/);
});

test('Polish: an alternative that keeps as many busy steps is not offered', () => {
  assert.match(picker, /const removesCause=\(c:SuggestedTargets\[number\],clashes:number\)=>!c\.assistance\|\|!clashes\|\|c\.assistance<clashes/);
  assert.match(picker, /\.filter\(c=>removesCause\(c,simpleConflicts\.length\)\)/);
});

test('Polish: My bakes lists one row per earlier plan', () => {
  const store = new Map();
  global.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
  global.crypto = global.crypto ?? require('node:crypto').webcrypto;
  const session = require('../app/lib/session.ts');
  const base = { version: 1, bakeType: 'pizza', styleKey: 'newyork', numItems: 4, itemWeight: 320, eatTime: +at('2026-12-05T13:00') };
  // The screen's copy and the stored draft differ by a field: both were archived on Replace.
  store.set('bh_local_bakes_v1', JSON.stringify([
    { id: 'a', session: { ...base, savedAt: 2, recipeGenerated: true } },
    { id: 'b', session: { ...base, savedAt: 1, recipeGenerated: true, resultNotes: '' } },
    { id: 'c', session: { ...base, styleKey: 'neapolitan', savedAt: 3 } },
  ]));
  assert.equal(session.localBakes().length, 3);
  assert.deepEqual(session.listedLocalBakes().map(r => r.id), ['a', 'c']);
});

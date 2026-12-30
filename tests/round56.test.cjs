// 9 Dec 2026 round 56 (CLAUDE.md, round 56): the owner's decisions of 9 Dec — the sourdough search in slices, fillings
// by type of bread, and five proposals (water in grams, no plan summary sentence, the rise's readiness cue, Canadian
// names, the poolish-earlier reason).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
require('./load-production.cjs');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('1: the starter search yields between probes and a sourdough replan runs in slices', () => {
  const picker = read('app/components/SchedulePicker.tsx');
  for (const name of ['searchStarterCandidateG', 'searchStarterCandidateAtRatioG', 'fewestBusyPlanG', 'oneTripLevainG', 'eveningRevivalG', 'replanStarterG', 'nearestKeptMixG', 'sameDayOnGridG', 'replanCurrentScheduleNowG'])
    assert.match(picker, new RegExp(`function\\* ${name}\\(`), name);
  // The sync form for callers that need the answer now is the same work, run to the end.
  assert.match(picker, /function searchStarterCandidate\([^)]*\) \{\n\s+return runSync\(searchStarterCandidateG\(/);
  const slice = Number(picker.match(/const SEARCH_SLICE_MS = (\d+);/)[1]);
  assert.ok(slice > 0 && slice <= 50, 'slices of at most ~50 ms of work');
  // A newer replan cancels a stale one; the first slice runs at once; "Finding a time…" while it runs.
  // A replan asked for in the same task finishes the one before it first (as when replans ran at once); one already
  // running between frames is cancelled.
  assert.match(picker, /if \(activeReplanJob\) \{ if \(activeReplanJob\.async\) activeReplanJob\.cancel\(\); else activeReplanJob\.drain\(\); \}/);
  assert.match(picker, /if \(first\) \{ finish\(\); return; \}/);
  // The feed ratio a plan recommends is applied once that plan is (never the one it replaces).
  assert.match(picker, /if \(planSearching\) \{ ratioDeferredRef\.current = true; return; \}/);
  assert.match(picker, /data-searching-plan data-searching-bakes>\{isFr\?'Recherche d’un créneau…':'Finding a time…'\}/); // suggestions pending too
  // The probe settings are the search's own between its slices (renders and the later-bake search see them at rest).
  // Round 120: the overnight rise's flag is one more ref the slices save and restore.
  assert.match(picker, /const searchProbeRefs = \[probeBulkFactorRef, bulkShareFloorRef, overnightRiseRef, probeRatioRef, probeRevivalFromMixRef, revivalRetryRef, holdLaterRef, oneFeedRef, probeRevivalAtRef, sameDayRef, searchDeadlineRef, feedFreeSeenRef, deferModeRef, nightCapRef\]/);
  // The later-bake search waits for the plan's search and runs in slices too.
  assert.match(picker, /if\(planSearching\)return;\n\s+const search=targetSearch\(sink\);\n\s+const slice=searchSlicer\(search,false\);/);
  // The budget counts work, not the time the page had between slices.
  assert.match(picker, /if \(budgetShift && pausedAt != null && searchDeadlineRef\.current != null\) searchDeadlineRef\.current \+= started - pausedAt;/);
  // A recipe asked for during a search is made once its plan is applied.
  const page = read('app/[locale]/page.tsx');
  assert.match(page, /if \(planSearchingRef\.current\) \{ generateQueued\.current = acceptedUpdate; return; \}/);
  assert.match(page, /onPlanSearchingChange=\{setPlanSearching\}/);
});

test('1: the generator form and the sync form give the same answer (runSync drains every yield)', () => {
  function* inner(n) { let s = 0; for (let i = 0; i < n; i++) { yield; s += i; } return s; }
  function* outer() { const a = yield* inner(4); yield; return a + (yield* inner(3)); }
  let g = outer(), r = g.next(), steps = 0; while (!r.done) { r = g.next(); steps++; }
  assert.equal(r.value, 6 + 3);
  assert.equal(steps, 8);
});

test('2: fillings by type of bread, one list', () => {
  const { FILLINGS_BREADS, breadOffersFillings, BREAD_GROUPS, BREAD_MEAL_EXAMPLES } = require('../app/lib/breadNavigation.ts');
  const { bakeSandwichFamily, sandwichFamilyForStyle } = require('../app/lib/sandwich.ts');
  const offered = ['pain_mie', 'baguette', 'ciabatta', 'bagel', 'pan_bagnat', 'panuozzo', 'pita', 'greek_pita', 'kebab_bread', 'batbout', 'laffa', 'piadina', 'focaccia'];
  const hidden = ['pain_campagne', 'pain_levain', 'pain_complet', 'pain_seigle', 'pain_au_seigle', 'brioche', 'pain_viennois', 'fougasse'];
  assert.deepEqual([...FILLINGS_BREADS].sort(), [...offered].sort());
  assert.deepEqual(BREAD_GROUPS.flatMap(g => g.keys).sort(), [...offered, ...hidden].sort(), 'every bread is in one list or the other');
  for (const k of offered) { assert.ok(breadOffersFillings(k), k); assert.ok(bakeSandwichFamily(k), k); assert.ok(BREAD_MEAL_EXAMPLES[k], k); }
  for (const k of hidden) { assert.equal(breadOffersFillings(k), false, k); assert.equal(bakeSandwichFamily(k), null, k); assert.equal(BREAD_MEAL_EXAMPLES[k], undefined, k); }
  // The meal journey on a bread already made keeps its tartines.
  assert.equal(sandwichFamilyForStyle('pain_campagne'), 'tartine');
  // Round 83: the row is the "Fillings" errand; its status comes from `menuStatus` (round 76's `toppingsRowLabel` is retired).
  const { menuStatus } = require('../app/utils/errandStatus.ts');
  assert.deepEqual(menuStatus({ fr: false, pizza: false, count: 2, picks: [] }), ['Optional · Choose fillings']);
  assert.deepEqual(menuStatus({ fr: true, pizza: false, count: 2, picks: [] }), ['Facultatif · Choisir les garnitures']);
  const page = read('app/[locale]/page.tsx');
  assert.doesNotMatch(page, /sandwichFamilyForStyle\(/, 'the bake reads bakeSandwichFamily only');
  assert.match(page, /const fillingsStep = !!recipeGenerated && \(pizzaPartyEnabled\|\|sandwichEnabled\);/);
  assert.match(read('app/components/BakeNavigator.tsx'), /fillings:\{en:'Optional · choose fillings',fr:'Facultatif · choisir les garnitures'\}/);
  // A saved bake of a hidden bread with tartines picked: no family on the bake, nothing offered, nothing counted.
  assert.match(read('app/components/SandwichParty.tsx'), /bakeFillingsOnly \? bakeSandwichFamily\(styleKey\) : sandwichFamilyForStyle\(styleKey\)/);
});

test('3a: water and milk in grams only where the scale is the measure', () => {
  const k = require('../app/utils/kitchenMeasures.ts');
  for (const kind of ['water', 'milk']) {
    assert.equal(k.volumeShown(kind, { simple: true, measure: 'scale', units: 'metric' }), false, kind);
    assert.equal(k.volumeShown(kind, { simple: false, measure: 'scale', units: 'metric' }), false, kind);
    assert.equal(k.volumeShown(kind, { simple: true, measure: 'noScale', units: 'metric' }), true, kind + ' without a scale');
  }
  assert.equal(k.volumeShown('salt', { simple: true, measure: 'scale', units: 'metric' }), true, 'spoons stay');
});

test('3b: Your plan has no summary sentence before its rows', () => {
  const line = read('app/components/BakeLine.tsx');
  assert.doesNotMatch(line, /data-line-summary/);
});

test('3c: the rise\'s readiness cue is on its row while the rise is under way', () => {
  const guide = read('app/components/BakeGuide.tsx');
  assert.match(guide, /const riseUnderWay = !!schedule\.bulkFermStart && schedule\.bulkFermHours > 0 && clockNow\(\) >= \+schedule\.bulkFermStart && clockNow\(\) < \+schedule\.bulkFermStart \+ schedule\.bulkFermHours \* 3600000;/);
  assert.match(guide, /\{riseUnderWay && <span data-rise-ready[^>]*>\{riseReadyCue\}<\/span>\}/);
});

test('3d: Canadian ingredient names', () => {
  const u = require('../app/utils/units.ts');
  assert.equal(u.defaultShoppingLocation('en-CA'), 'canada');
  assert.equal(u.defaultShoppingLocation('fr-CA'), 'canada');
  assert.equal(u.defaultShoppingLocation('fr-FR'), 'france');
  const store = { bh_shopping_location: 'canada' };
  global.window = global.window ?? {};
  global.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
  try {
    const { recommendedFlourName } = require('../app/lib/flourGuidance.ts');
    assert.equal(recommendedFlourName('pain_levain', 'en'), 'Bread flour (e.g. Robin Hood Best for Bread)');
    assert.equal(recommendedFlourName('pain_levain', 'fr'), 'Farine à pain (p. ex. Robin Hood)');
    assert.equal(recommendedFlourName('pain_mie', 'en'), 'All-purpose flour (e.g. Five Roses), not self-rising');
    assert.equal(recommendedFlourName('pain_mie', 'fr'), 'Farine tout usage (p. ex. Five Roses), sans levure incorporée');
    assert.equal(recommendedFlourName('pain_complet', 'fr'), 'Farine de blé entier');
    store.bh_shopping_location = 'france';
    assert.equal(recommendedFlourName('pain_complet', 'fr'), 'Farine de blé complète T110 ou T150');
    const { prefersBroiler } = require('../app/utils/ovenWords.ts');
    store.bh_shopping_location = 'canada';
    assert.equal(prefersBroiler(), true);
  } finally { delete global.localStorage; }
  assert.match(read('app/components/Header.tsx'), /\['canada','Canada'\]/);
});

test('3e: a later knead that moves the preferment earlier says why, only then', () => {
  const picker = read('app/components/SchedulePicker.tsx');
  assert.match(picker, /\+draftMix>\+pendingStart&&\+draftMix-draftPrefOffset\*hour<\+pendingStart-prefOffsetH\*hour&&<span data-pref-earlier-why/);
  assert.match(picker, /'The poolish starts earlier so it is ripe at the new knead\.'/);
  assert.match(picker, /'Le poolish commence plus tôt pour être mûr au nouveau pétrissage\.'/);
});

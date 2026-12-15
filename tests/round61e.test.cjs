// Round 61e (14 Dec 2026, engine; owner-approved scope): (1) Custom's bedtime bulk retard, gated on a bedtime busy time in
// the window; (2) starter times on the quarter hour, judged where shown; (3) covers follow their step within the busy
// time; (4) a levain plan's short fridge spell dropped as a yeast dough's is. Pure parts here; the solver changes are
// swept through the real picker (tests/roundtrip; Round 61e in CLAUDE.md) and walked in tests/mobile/round61e.spec.cjs.
process.env.TZ = 'Asia/Singapore';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { utils } = require('./load-production.cjs');
const shapes = require('../app/utils/planShapes.ts');
const av = require('../app/utils/scheduleAvailability.ts');
const picker = fs.readFileSync(path.join(__dirname, '../app/components/SchedulePicker.tsx'), 'utf8');
const page = fs.readFileSync(path.join(__dirname, '../app/[locale]/page.tsx'), 'utf8');
const H = 3600000;
const d = (day, h, m = 0) => new Date(2026, 11, day, h, m);
const presets = (sleep, work) => ({ sleep: { enabled: sleep, from: '23:00', to: '07:00' }, work: { enabled: work, from: '08:30', to: '18:30' } });
const now = d(14, 12);
const levain = (mix, bake, blocks, temp, pct, ladder) =>
  utils.buildSchedule(mix, bake, blocks, temp, 45, 'hand', 'pain_levain', 1, 1, true, utils.starterBulkFactor(pct, temp), undefined, ladder);
const night = (s, blocks) => av.newNightHandsOn(s.availabilityActions ?? [], blocks).length;
const clash = (s, blocks) => av.findAvailabilityConflicts(s.availabilityActions ?? [], blocks).length;

test('item 1: the bulk retard row is Simple\'s, and Custom\'s only with a bedtime busy time in the window', () => {
  const ctx = { styleKey: 'pain_levain', ferm: { coldH: 12, rtH: 4 }, kitchenTemp: 21, isSourdough: true };
  assert.equal(shapes.shapeAllowed('bulkRetard', { ...ctx, scope: 'all' }), true);
  assert.equal(shapes.shapeAllowed('bulkRetard', { ...ctx, scope: 'hot' }), false);
  assert.equal(shapes.shapeAllowed('bulkRetard', { ...ctx, scope: 'hot', bedtime: true }), true);
  assert.equal(shapes.shapeAllowed('bulkRetard', { ...ctx, scope: 'off', bedtime: true }), false);
  assert.equal(shapes.shapeAllowed('bulkRetard', { ...ctx, isSourdough: false, scope: 'hot', bedtime: true }), false);
  assert.equal(shapes.bedtimeBlock({ from: d(18, 23), label: 'Sat night' }), true);
  assert.equal(shapes.bedtimeBlock({ from: d(18, 22), label: 'Late' }), true);
  assert.equal(shapes.bedtimeBlock({ from: d(18, 8, 30), label: 'Work · Fri' }), false);
});

test('item 1: Dana planned Thursday, Custom: mix Fri 7:15pm, the bulk into the fridge at 11:00pm, shaped at 7:00, no clash', () => {
  const bake = d(19, 10);
  const blocks = av.profileBlocksForBake(d(17, 19, 30), bake, presets(true, true));
  const mix = d(18, 19, 15);
  const custom = levain(mix, bake, blocks, 21, undefined, 'hot');
  assert.equal(+custom.coldRetardStart, +d(18, 23));
  assert.equal(custom.coldRetard2Start, null);
  assert.equal(clash(custom, blocks), 0);
  assert.equal(night(custom, blocks), 0);
  // The same plan as Simple's (round 28 B2).
  assert.deepEqual(JSON.stringify(custom), JSON.stringify(levain(mix, bake, blocks, 21, undefined, 'all')));
});

test('item 1: without a bedtime busy time Custom plans exactly as before (no bulk-cold fallback)', () => {
  for (const [p, temp, win] of [[presets(false, false), 19, 16], [presets(false, true), 21, 20], [presets(false, false), 16, 24]]) {
    const bake = d(19, 10), mix = new Date(+bake - win * H);
    const blocks = av.profileBlocksForBake(now, bake, p);
    const s = levain(mix, bake, blocks, temp, undefined, 'hot');
    // The engine's own shape: never a bulk ended at a bedtime, and no bulk-cold ladder rung in Custom.
    assert.ok(!(s.coldRetardStart && s.coldRetard2Start === null && +s.coldRetardStart < +s.bulkFermStart + (s.bulkFermHours - 0.01) * H));
  }
});

test('item 4: Dana\'s Sat 6:45pm bake (30 % levain, 21 °C): no 1-hour fridge spell, the bulk runs on, shaped at 1:00pm', () => {
  const mix = d(19, 7, 45), bake = d(19, 18, 45);
  const blocks = av.profileBlocksForBake(d(14, 19, 30), bake, presets(true, true));
  for (const ladder of ['all', 'hot']) {
    const s = levain(mix, bake, blocks, 21, 30, ladder);
    assert.equal(s.totalColdHours, 0, ladder);
    assert.equal(s.coldRetardStart, null, ladder);
    assert.equal(+s.divideBallTime, +d(19, 13), ladder);
    assert.equal(s.shortColdSpell, undefined, 'the mark never leaves the selection');
    assert.equal(clash(s, blocks), 0);
    assert.equal(night(s, blocks), 0);
    // The levain bulk is not cut short (the modelled bulk at 30 %).
    const modelled = utils.sourdoughBulkH('pain_levain', 21) * utils.starterBulkFactor(30, 21);
    assert.ok(s.bulkFermHours >= modelled - 8 / 60, `bulk ${s.bulkFermHours} vs ${modelled}`);
  }
});

test('item 4: a short spell that bridges a busy time keeps the fridge; a yeast dough keeps its own rule', () => {
  const bake = d(19, 18, 45), mix = d(19, 7, 45);
  // A busy time across the spell: the fridge holds the dough while the baker is away.
  const away = [{ from: d(19, 12), to: d(19, 14), label: 'Lunch out' }];
  const kept = levain(mix, bake, away, 21, 30, 'all');
  assert.ok(kept.totalColdHours > 0);
  // The selection's acceptance: a room plan that cuts the bulk short is refused.
  const judge = { night: () => new Set(), conflicts: () => 0, spells: () => 1, roomDoseOk: () => true, mainEdges: () => false };
  const plan = { bulkFermHours: 5, totalColdHours: 1, preparationInvalid: false };
  assert.equal(shapes.levainShortColdPlan(plan, () => ({ bulkFermHours: 4.5, totalColdHours: 0 }), judge), plan);
  assert.equal(shapes.levainShortColdPlan(plan, () => ({ bulkFermHours: 6.5, totalColdHours: 0 }), judge), plan, 'no more warm bulk than bulk + fridge');
  const room = { bulkFermHours: 5.5, totalColdHours: 0 };
  assert.equal(shapes.levainShortColdPlan(plan, () => room, judge), room);
  assert.equal(shapes.levainShortColdPlan(plan, () => room, { ...judge, conflicts: p => (p === room ? 1 : 0) }), plan, 'no new clash');
  assert.equal(shapes.levainShortColdPlan(plan, () => room, { ...judge, night: p => new Set(p === room ? ['divide'] : []) }), plan, 'no new night step');
  assert.equal(shapes.levainShortColdPlan(plan, () => ({ ...room, preparationInvalid: true }), judge), plan);
  assert.equal(shapes.shapeAllowed('levainShortCold', { styleKey: 'pain_levain', ferm: { coldH: 12, rtH: 4 }, kitchenTemp: 28, isSourdough: true }), false, 'hot kitchens keep the cold');
});

test('item 3: a cover follows its step within the same busy time, never into another, never beyond the steps kept', () => {
  const night1 = { from: d(18, 23), to: d(19, 7), label: 'Fri night' };
  const night2 = { from: d(19, 23), to: d(20, 7), label: 'Sat night' };
  const kept = [{ id: 'cold-in', at: +d(19, 1) }, { id: 'fold-3', at: +d(18, 23, 30) }];
  const blocks = [{ ...night1, coveredActions: kept }, night2];
  const conflicts = actions => av.findAvailabilityConflicts(actions, blocks).map(c => c.action.id);
  // As kept: covered.
  assert.deepEqual(conflicts([{ id: 'cold-in', at: d(19, 1) }, { id: 'fold-3', at: d(18, 23, 30) }]), []);
  // Sam: Start Dough +30 min moves every step 30 min: still inside the same night, still covered.
  assert.deepEqual(conflicts([{ id: 'cold-in', at: d(19, 1, 30) }, { id: 'fold-3', at: d(19, 0) }]), []);
  // A step that was free when the baker chose Keep is not covered by moving in.
  assert.deepEqual(conflicts([{ id: 'fold-4', at: d(19, 0, 30) }]), ['fold-4']);
  // Into another busy time: not covered there.
  assert.deepEqual(conflicts([{ id: 'cold-in', at: d(20, 1) }]), ['cold-in']);
  // A shared id covers no more steps than were kept in that busy time.
  const starter = [{ ...night1, coveredActions: [{ id: 'starter-feed', at: +d(18, 23, 15) }] }];
  const feeds = [{ id: 'starter-feed', at: d(18, 23, 45) }, { id: 'starter-feed', at: d(19, 5) }];
  assert.equal(av.findAvailabilityConflicts(feeds, starter).length, 1);
  // An exact cover is used by its own step first.
  assert.deepEqual(av.findAvailabilityConflicts([{ id: 'starter-feed', at: d(19, 5) }, { id: 'starter-feed', at: d(18, 23, 15) }], starter).map(c => +c.action.at), [+d(19, 5)]);
  // One step at a time (the page's plan rows).
  assert.equal(av.stepCovered(blocks, { id: 'cold-in', at: d(19, 2) }), true);
  assert.equal(av.stepCovered(blocks, { id: 'cold-in', at: d(20, 2) }), false);
  // No covers: the same answer as before.
  assert.deepEqual(av.findAvailabilityConflicts([{ id: 'cold-in', at: d(19, 1) }], [night1]).map(c => c.action.id), ['cold-in']);
  assert.match(page, /const coveredRow=\(key:string,at:Date\)=>coveredAt\.has\(\+at\)\|\|stepCovered\(blocks,/);
});

test('item 2: starter times from a peak sit on the quarter hour and are judged there (Path B mix, fridge-in)', () => {
  assert.match(picker, /function quarterStarterStepMs\(ms: number\): number \{/);
  assert.match(picker, /function quarterMixNearPeakMs\(peakMs: number\): number \{/);
  // Path B: generated, filtered and scored at the pre-mix peak as before; the winner's mix on a quarter beside it.
  assert.match(picker, /const pHBF {2}= \(bakeMs - peakT\.getTime\(\)\) \/ 3600000;\n {10}const mHBF {2}= pHBF;/);
  // Round 62 (b): every family's winner goes through shownMixHBF; Path B keeps its own line.
  assert.match(picker, /function shownMixHBF\(cand: Candidate\): number \{/);
  assert.match(picker, /if \(cand\.isFridgeHoldPath\) return \(bakeMs - quarterMixNearPeakMs\(bakeMs - cand\.mixHBF \* 3600000\)\) \/ 3600000;/);
  assert.match(picker, /const shown = winnerMixHBF\(best\); if \(shown !== best\.mixHBF\) best = \{ \.\.\.best, mixHBF: shown \};/);
  assert.match(picker, /if \(inBlocker\(shownMixHBF\(cand\)\)\) return false;/);
  assert.match(picker, /const fridgeInMs {2}= quarterStarterStepMs\(refreshPeakMs\);/);
  // The fridge-in's hold is read at the peak, as before; only the step's time is on the grid.
  assert.match(picker, /const holdH = \(fridgeOutMs - refreshPeakMs\) \/ 3600000;/);
  assert.match(picker, /const holdH = \(fridgeOutMs - fridgeInPeakMs\) \/ 3600000;/);
  // The refresh after work (round 29 B1) and the fridge starter's refresh peak likewise.
  assert.match(picker, /const fridgeInPeakMs = r \+ adjPeakH \* stretch \* 3600000;\n\s+const fridgeInMs = quarterStarterStepMs\(fridgeInPeakMs\);/);
  assert.match(picker, /const fridgeInMs = refreshPeaks\.length > 0 \? quarterStarterStepMs\(fridgeInPeakMs\) : fridgeInPeakMs;/);
  // Rounding never moves a step into a busy time or the night when the other quarter beside the peak stays out.
  assert.match(picker, /return bad\(near\) && !bad\(other\) \? other : near;/);
  assert.match(picker, /: quarterMixWeight\(other\) < quarterMixWeight\(near\) \? other : near;/);
  assert.match(picker, /const inWindow = \(mix: number\) =>/);
  // The shown time is the same nearest quarter (starterStepShownTime → roundToQuarter).
  const units = require('../app/utils/units.ts');
  assert.equal(+units.roundToQuarter(d(15, 6, 59)), +d(15, 7));
  assert.equal(+units.roundToQuarter(d(18, 7, 14)), +d(18, 7, 15));
});

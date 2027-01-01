// 7 Dec 2026 round 50 (CLAUDE.md, round 50): the third fresh retest (Toulouse, Chicago, Melbourne).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
require('./load-production.cjs');
const ts = require('typescript');
require.extensions['.tsx'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true }, fileName: filename }).outputText, filename);
process.env.TZ = process.env.TZ || 'UTC';
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const guide = read('app/components/BakeGuide.tsx');
const picker = read('app/components/SchedulePicker.tsx');
const page = read('app/[locale]/page.tsx');
const L = require('../app/utils/bakeLine.ts');
const { planChanges } = require('../app/utils/planChanges.ts');
const { pacingLine } = require('../app/utils/partyPacing.ts');
const { focacciaTray } = require('../app/utils/breadNames.ts');
const K = require('../app/utils/kitchenMeasures.ts');
const flour = require('../app/lib/flourGuidance.ts');
const { stripLayout } = require('../app/components/BakeLine.tsx');
const H = 3600000;
const at = s => new Date(Date.parse(s + 'Z'));

test('2: the requested day is searched first (default plans, then its levers); a budget cut keeps a same-day lever', () => {
  // The scan of the requested day runs before the rest of the near bakes, then that day's levers.
  assert.match(picker, /yield\* scan\('day'\);\n(?:[^\n]*\n){3}      sameDayLever=yield\* leverOnDay\(0,found\[0\]\);/); // round 51 (4): the lever phase is timed apart
  assert.match(picker, /if\(!found\.length\)yield\* scan\('rest'\);/);
  // A cut search still offers the same-day lever first.
  // Round 149: through `finish`, which then looks for the nearest earlier bake.
  assert.match(picker, /finish\(lever\?\[lever,\.\.\.plain\.filter\(c=>\+c\.bake!==\+lever\.bake\)\.slice\(0,1\)\]:plain/);
  // A suggestion's line is drawn at the levain % it was found with.
  assert.match(picker, /c\.starter\?\(c\.cool\?\.factor\?\?c\.levers\?\.factor\?\?baseBulkFactor\(\)\):solverBulkFactor\(\)/);
});

test('3: the button follows the clock: the due action (a fold included), "Then" when its card is open; the bar agrees', () => {
  // Round 52 (1): no "Then" on the due card, folds current until the next hands-on moment (tests/round52.test.cjs).
  assert.match(guide, /if \(fold && \(!next \|\| fold\.at <= next\.at\)\) return \{ title: fold\.title, at: fold\.at, step: fold\.step, cooking: false, fold: true, id: fold\.id \};/);
  assert.match(page, /const clockNext = guideClock \? \(guideClock\.action===false&&guideClock\.nextAction \? guideClock\.nextAction : \{title:guideClock\.title,at:guideClock\.at,cooking:guideClock\.cooking\}\) : null;/); // round 95: the step's section rides along
  // Landing scrolls to Now; finished days fold under their header. Round 78: Preparation lands on the due step itself
  // (the direct guide), scrolled to the page's top, the arrival focus kept on the page title.
  // Round 102: the due page an arrival opens (`resolveArrival`), scrolled the same way.
  assert.match(guide, /scrollOnlyRef\.current = true; goDirect\(o\.page\);/);
  // The scroll keeps the arrival focus on the title; the early-tick question is Preparation's only, and the last
  // Preparation step open leads on to the toppings or the oven.
  assert.match(guide, /if \(!scrollOnly\) el\.focus\(\{ preventScroll: true \}\);/);
  assert.match(guide, /stepPhase === 'preparation' && at !== undefined && at - clockNow\(\) > EARLY_TICK_ASK_MS/);
  assert.match(guide, /steps behind you/);
});

test('4: a tick more than 30 minutes early asks once, inline', () => {
  assert.match(guide, /const EARLY_TICK_ASK_MS = 30 \* 60000;/);
  assert.match(guide, /`Not yet \(\$\{when\}\)\. Tick anyway\?`/);
  assert.match(guide, /`Pas encore \(\$\{when\}\)\. Cocher quand même \?`/);
  assert.match(guide, /data-early-tick-yes/);
});

// Round 61 (item 14): clash times floored to the quarter (a step inside a night never reads as its end).
test('5: option cards and See which carry their day; one name per step; Back to the recommended time', () => {
  // Round 68 (03): an option leads with its day and time alone; Keep's words are its acknowledgement.
  // Round 69 (03): the option's full date and its time on the right (whenRow).
  assert.match(picker, /return whenRow\(simpleSuggestion\.bake,\{'data-suggest-when':''\}\);/);
  assert.match(picker, /\{whenRow\(pendingEatTime,\{'data-keep-when':''\}\)\}/); // round 69 (03): Keep's date, the time on the right
  assert.match(picker, /\{simpleConflictName\(conflict\.action\)\} · \{optionWhen\(new Date\(Math\.floor\(\+conflict\.action\.at\/900000\)\*900000\)\)\}/);
  assert.match(picker, /preferment: prefermentType==='biga' \? \['Préparer la biga', 'Make Biga'\]/);
  assert.match(read('app/components/ScheduleKeyTimings.tsx'), /\(recommended\)`/);
  // Round 81, retired: the section footer of rounds 46–76 (the code this pinned) is gone; Preparation (round 78) and Baking & serving (round 81) are direct guides, their bar is ‹ Previous / Next ›. assert.match(guide, /`Now \$\{nowDay\}\$\{formatClock\(new Date\(now\), l\)\} · nothing to do until \$\{until\}`/);
});

test('6: the shopping line in words (round 64: no first step in brackets, the first key time says it)', () => {
  // Round 76: after the destination, "Shopping list · Shop by Thu evening ›" (the weekday shortens first on a narrow screen).
  assert.match(page, /`Shop by \$\{short\} evening`/);
  assert.doesNotMatch(page, /\(first step: \$\{stepWhen\}/);
  assert.doesNotMatch(page, /\(première étape : \$\{stepWhen\}/);
});

test('7: a biga\'s long wait is one block with its days, the busy times shaded inside it', () => {
  const blocks = [
    { label: 'Wednesday night', from: at('2026-12-09T23:00'), to: at('2026-12-10T06:30') },
    { label: 'Work · Thu, Dec 10', from: at('2026-12-10T08:30'), to: at('2026-12-10T17:00') },
    { label: 'Thursday night', from: at('2026-12-10T23:00'), to: at('2026-12-11T06:30') },
    { label: 'Work · Fri, Dec 11', from: at('2026-12-11T08:30'), to: at('2026-12-11T17:00') },
  ];
  const model = L.buildBakeLine({ locale: 'en', start: at('2026-12-09T17:30'), startKey: 'preferment', steps: [{ key: 'mix', at: at('2026-12-11T17:00'), label: 'Start Dough' }],
    bakeAt: at('2026-12-12T19:00'), actions: [{ id: 'mix', at: at('2026-12-11T17:00') }], blocks, preferment: { at: at('2026-12-09T17:30'), name: 'Biga' } });
  const parts = model.gaps[0].parts;
  assert.equal(parts.length, 1, JSON.stringify(parts.map(p => p.busyLabel)));
  assert.equal(parts[0].busyLabel, 'Biga · Wed 5:30pm → Fri 5:00pm');
  assert.equal(parts[0].busyNote, 'nothing to do');
  assert.equal(parts[0].shades.length, 4);
  assert.deepEqual(parts[0].shades.map(x => x.kind), ['sleep', 'work', 'sleep', 'work']);
});

test('8: yeast stage changes are named; a starter moved by half a day for a small bake change says why', () => {
  const base = { steps: [{ key: 'preferment', label: 'Make Biga', at: +at('2026-12-09T17:00') }], bake: +at('2026-12-12T19:00'), yeastG: 3.6, yeastTotal: true,
    yeastStages: { pref: '0.7 g', final: '2.9 g', name: 'biga' } };
  const after = { ...base, steps: [{ key: 'preferment', label: 'Make Biga', at: +at('2026-12-09T17:30') }], yeastG: 3.71, yeastStages: { pref: '0.76 g', final: '2.95 g', name: 'biga' } };
  const texts = planChanges(base, after, 'en').map(c => c.text);
  // Round 55 (Montréal): with a preferment the line names the total (the whole dough's row), then the preferment's own.
  assert.ok(texts.includes('total yeast 3.7 g (was 3.6 g)'), texts.join(' | '));
  assert.ok(texts.includes('yeast in the biga 0.76 g (was 0.7 g)'), texts.join(' | '));
  assert.ok(!texts.some(t => /^yeast 2\.95/.test(t)));
  const fr = planChanges(base, after, 'fr').map(c => c.text);
  assert.ok(fr.some(t => /^levure au total 3,7 g \(au lieu de 3,6 g\)$/.test(t)), fr.join(' | '));
  const s0 = { steps: [{ key: 'starter-out', label: 'Take starter out', at: +at('2026-12-14T06:30') }], bake: +at('2026-12-16T19:30') };
  const s1 = { steps: [{ key: 'starter-out', label: 'Take starter out', at: +at('2026-12-14T18:15') }], bake: +at('2026-12-16T20:30') };
  const moved = planChanges(s0, s1, 'en').map(c => c.text);
  assert.ok(moved.some(t => /Take starter out .* \(was .*\), so the starter is ready when you’re free$/.test(t)), moved.join(' | '));
  // The shopping list uses the Recipe's figure for a preferment's yeast.
  assert.match(read('app/lib/doughShopping.ts'), /stageYeastDoses\(\[recipe\.preferment\.prefYeastGrams, recipe\.preferment\.finalYeastGrams \?\? 0\], locale\)\.total/);
});

test('9: strip segments in proportion to time, each wide enough for its short word; Now said once', () => {
  const segs = [{ key: 'pref', kind: 'room', place: 'pref', from: 0, to: 48 * H, label: 'Biga 48 h' },
    { key: 's0', kind: 'room', place: 'room', from: 48 * H, to: 50.75 * H, label: 'Room 2 h 45' },
    { key: 's1', kind: 'fridge', place: 'fridge', from: 50.75 * H, to: 70.75 * H, label: 'Fridge 20 h' },
    { key: 's2', kind: 'out', place: 'out', from: 70.75 * H, to: 74 * H, label: 'Out 3 h 15' },
    { key: 'oven', kind: 'oven', place: 'oven', from: 74 * H, to: 74 * H + 60000, label: '' }];
  const layout = stripLayout(segs, 330, l => l.length * 6.5);
  const w = layout.map(l => l.x1 - l.x0);
  assert.ok(Math.abs(layout[4].x1 - 330) < 0.01);
  assert.ok(w[0] > w[2] && w[2] > w[1], JSON.stringify(w)); // longer is wider
  assert.ok(layout.slice(0, 4).every(l => l.showLabel || l.short), JSON.stringify(layout));
  const strip = read('app/components/BakeLine.tsx');
  // Round 114: now is a dot on the strip's top edge, so it never crosses a word and no word moves aside.
  assert.doesNotMatch(strip, /\[fr \? 'Maintenant' : 'Now', left/);
});

test('10–11: flour, tray, cups, pacing, US names', () => {
  assert.match(page, /data-flour-default-next/);
  // Round 86 (D): the hand entry is one route, "By type or W" beside the search (data-flour-manual); the empty state offers Clear search.
  assert.match(read('app/components/FlourCatalogueBrowser.tsx'), /data-flour-manual/);
  assert.match(read('app/data.ts'), /name: 'Home oven \+ stone or steel'/);
  assert.match(focacciaTray(950, 19, true), /^Plaque d’environ 23 × 33 cm · huilez-la/);
  assert.equal(K.cupsNote('metric', 'en'), 'Spoon the flour into the cup and level it: about 127 g each.' /* round 150 */);
  assert.equal(K.cupsNote('metric', 'fr'), 'Versez la farine à la cuillère, puis arasez\u00a0: environ 127\u00a0g par tasse.');
  const p = { wave: 1, waveMin: 10, waves: 8, totalMin: 80, order: [] };
  assert.equal(pacingLine(p, false, 'home_oven_steel'), 'One at a time, about 10 min each on steel, 12 on a stone, reheating included');
  assert.equal(flour.recommendedFlourName('pain_levain', 'en', true), 'Bread flour (12.5%+ protein)');
  assert.doesNotMatch(flour.recommendedFlourName('pain_campagne', 'en', true), /French/);
  assert.match(guide, /styleKey === 'focaccia' \? \(l === 'fr' \? 'la focaccia' : 'the focaccia'\)/);
  assert.match(read('app/components/SandwichParty.tsx'), /\(familyId!=='tartine'\|\|total>0\)/);
});

test('owner A: a fridge starter comes out when the night ends; its first feed follows the warm-up', () => {
  const { planIntermediateFeeds } = require('../app/utils/starterPeak.ts');
  const start = Date.parse('2026-11-27T15:00:00Z'), next = Date.parse('2026-11-29T15:00:00Z'), now = Date.parse('2026-11-27T19:00:00Z');
  const plain = planIntermediateFeeds(start, next, 12, 1, 6, now);
  // The clock night: a first feed at 7:00 would need the starter out at 5:30.
  const clock = { warmupH: 1.5, nightEnd: ms => { const d = new Date(ms); if (d.getHours() < 7) { d.setHours(7, 0, 0, 0); return +d; } return null; } };
  const moved = planIntermediateFeeds(start, next, 12, 1, 6, now, 1, false, clock);
  assert.equal(new Date(plain[0]).getHours(), 7);
  assert.equal(new Date(moved[0]).getHours() * 60 + new Date(moved[0]).getMinutes(), 8 * 60 + 30);
  // Out of the night nothing moves (Rule B); a later feed in the chain is never moved by it.
  const never = { warmupH: 1.5, nightEnd: () => null };
  assert.deepEqual(planIntermediateFeeds(start, next, 12, 1, 6, now, 1, false, never), plain);
  assert.deepEqual(moved.slice(1), plain.slice(1).filter(ms => moved.includes(ms)));
  // The baker's own night: out when it ends (6:00), fed after the warm-up (7:30).
  const own = { warmupH: 1.5, nightEnd: ms => { const d = new Date(ms); if (d.getHours() < 6 || d.getHours() >= 22) { const e = new Date(ms); if (e.getHours() >= 22) e.setDate(e.getDate() + 1); e.setHours(6, 0, 0, 0); return +e; } return null; } };
  const ownMoved = planIntermediateFeeds(start, next, 12, 1, 6, now, 1, false, own);
  assert.equal(new Date(ownMoved[0]).getHours() * 60 + new Date(ownMoved[0]).getMinutes(), 7 * 60 + 30);
  assert.match(read('app/components/SchedulePicker.tsx'), /function firstFeedTakeOut\(\): FirstFeedTakeOut \| undefined \{/);
});

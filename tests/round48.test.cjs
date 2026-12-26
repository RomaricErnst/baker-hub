// 6 Dec 2026 round 48 (CLAUDE.md, round 48): the fresh retest after round 47. Display and guidance only: plans unchanged.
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
const page = read('app/[locale]/page.tsx');
const L = require('../app/utils/bakeLine.ts');
const U = require('../app/utils/units.ts');
const K = require('../app/utils/kitchenMeasures.ts');
const { focacciaTray } = require('../app/utils/breadNames.ts');

test('2: Next step is measured against the step the bar names; a load never restores an old card', () => {
  // Round 81, retired: the section footer of rounds 46–76 (the code this pinned) is gone; Preparation (round 78) and Baking & serving (round 81) are direct guides, their bar is ‹ Previous / Next ›. assert.match(guide, /const barStep = !guideMark \|\| guideMark\.cooking \? 0 : markAction \? guideMark\.step : nextActionStep/);
  // Round 78: Preparation always opens on a step (the direct guide); the two-hour rule for opening nothing is gone.
  assert.doesNotMatch(guide, /LANDING_OPEN_AHEAD_MS/);
  // Round 102: the 30-minute rule lives with the arrival (`resolveArrival`: a return or a reload keeps the card only
  // within it, unticked and not behind a due step); it was a constant of the guide's landing effect.
  assert.match(fs.readFileSync(path.join(__dirname, '../app/utils/guideArrival.ts'), 'utf8'), /SHORT_AWAY_MS = 30 \* 60000/);
  assert.match(page, /text:`\$\{fr\?'Maintenant\\u00a0: ':'Now: '\}\$\{barStepTitle\(title\)\}`/); // Round 114: `dueLine`
});

test('3: no scale: fresh yeast in cube fractions or crumbled spoons; a tiny dose as a dilution in spoons', () => {
  assert.equal(K.freshYeastMeasure(10.5, 'en'), '≈ ¼ cube (42 g)');
  assert.equal(K.freshYeastMeasure(21, 'fr'), '≈ ½ de cube (42 g)');
  assert.equal(K.freshYeastMeasure(3.4, 'fr'), '≈ ¾ c. à café émiettée');
  assert.equal(K.freshYeastMeasure(0.3, 'en'), '');
  const d = K.yeastSpoonDilution(0.3, 'fresh', 'metric', 'en');
  assert.ok(d.startsWith('No scale: stir ') && d.includes('cube of fresh yeast into 1 cup of water; use 1') && /tbsp of it/.test(d), d);
  assert.match(K.yeastSpoonDilution(0.3, 'instant', 'imperial', 'fr'), /^Sans balance : délayez 1 c\. à café rase de levure dans 1 tasse d’eau/);
  assert.equal(K.yeastSpoonDilution(5, 'instant', 'metric', 'en'), null); // spooned directly
});

test('4: midnight; quarter grid; US and UK readers (only in a browser)', () => {
  const mid = new Date(2026, 11, 12, 0, 0);
  assert.equal(U.formatClock(mid, 'en'), 'midnight');
  assert.equal(U.formatClock(mid, 'fr'), 'minuit');
  assert.equal(U.formatClock(new Date(2026, 11, 12, 0, 15), 'en'), '12:15am');
  assert.equal(U.usReader(), false); // no window in Node: never the browser's guess
  assert.equal(U.dayMonth(new Date(2026, 11, 13, 18), 'en'), 'Sun 13 Dec');
  assert.equal(U.gasMark(230), 8);
  assert.equal(U.ukOvenText('Heat the oven to 230°C with a rack'), 'Heat the oven to 230°C (210°C fan, gas mark 8) with a rack');
  assert.equal(U.ukOvenText('usually 250–275 °C / 480–525 °F'), 'usually 250–275 °C / 480–525 °F');
  assert.equal(U.fahrenheitFirst('usually 250–275 °C / 480–525 °F'), 'usually 480–525 °F / 250–275 °C');
  assert.match(guide, /const d = new Date\(Math\.round\(at \/ 900000\) \* 900000\);/); // Not yet on the grid
});

test('6, 8, 9: shared busy days are one row; sleep and work hatched apart; no zero-length "nothing to do"', () => {
  const t = (d, h, m = 0) => new Date(2026, 11, d, h, m);
  const blocks = [];
  for (let d = 6; d <= 11; d++) blocks.push({ from: t(d, 23), to: t(d + 1, 7), label: `${['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday'][d - 6]} night` });
  for (let d = 7; d <= 11; d++) blocks.push({ from: t(d, 9), to: t(d, 18), label: `Work · ${d}` });
  const model = L.buildBakeLine({ locale: 'en', start: t(6, 10, 15), startKey: 'starter-feed-1', startLabel: 'Feed the starter',
    steps: [{ key: 'starter-fridge_in-1', at: t(6, 21, 30), label: 'Starter into the fridge' }, { key: 'starter-fridge_out-1', at: t(11, 21, 15), label: 'Take starter out' }, { key: 'mix', at: t(12, 7), label: 'Start Dough' }],
    bakeAt: t(13, 18, 30), actions: [], blocks });
  const labels = model.gaps.flatMap(g => g ? g.parts.filter(p => p.busyLabel).map(p => `${p.busyLabel} · ${p.busyNote ?? ''}`) : []);
  assert.ok(labels.some(l => /^Sun 6 – Fri 11 Dec · starter rests in the fridge · nothing to do until Fri 9:15pm$/.test(l)), labels.join(' | '));
  assert.equal(L.lineBusyKind('Monday night'), 'sleep');
  assert.equal(L.lineBusyKind('Work · Mon, Dec 7'), 'work');
  const one = L.buildBakeLine({ locale: 'en', start: t(6, 20), startKey: 'mix', startLabel: 'Start Dough', steps: [{ key: 'out', at: t(7, 7), label: 'Take out' }], bakeAt: t(7, 9), actions: [], blocks: [{ from: t(6, 23), to: t(7, 7), label: 'Sunday night' }] });
  const notes = one.gaps.flatMap(g => g ? g.parts.map(p => p.busyNote).filter(Boolean) : []);
  assert.deepEqual(notes, []);
  const scaled = L.horizontalLine(one, { width: 300, blocks: [{ from: t(6, 23), to: t(7, 7), label: 'Sunday night' }] });
  assert.equal(scaled.busy[0].kind, 'sleep');
  assert.equal(L.busyStepsLine(one, [{ from: t(6, 23), to: t(7, 7), label: 'Sunday night' }, { from: t(7, 8), to: t(7, 8, 30), label: 'Work · x' }], 'en', undefined, 0), 'No steps while you sleep or at work');
});

test('11: the focaccia tray by its dough, its oil on top of the dough’s own', () => {
  assert.equal(focacciaTray(700, 19, false), 'Tray about 20 × 30 cm (8 × 12 in) · oil it with about 1 tbsp olive oil, on top of the dough’s own oil.');
  assert.match(focacciaTray(950, 19, true), /^Plaque d’environ 23 × 33 cm · huilez-la avec environ 2 c\. à soupe d’huile d’olive, en plus de celle de la pâte\.$/);
});

test('7: the strip keeps a word on every segment; the preferment keeps its name', () => {
  const { stripLayout } = require('../app/components/BakeLine.tsx');
  const segs = [{ key: 'pref', kind: 'room', place: 'pref', from: 0, to: 9 * 3600000, label: 'Poolish 9 h' },
    { key: 's0', kind: 'room', place: 'room', from: 9 * 3600000, to: 11.75 * 3600000, label: 'Room 2 h 45' },
    { key: 's1', kind: 'fridge', place: 'fridge', from: 11.75 * 3600000, to: 30 * 3600000, label: 'Fridge 18 h 15' },
    { key: 's2', kind: 'out', place: 'out', from: 30 * 3600000, to: 35 * 3600000, label: 'Out 5 h' },
    { key: 'oven', kind: 'oven', place: 'oven', from: 35 * 3600000, to: 35 * 3600000 + 60000, label: '' }];
  const layout = stripLayout(segs, 280, l => l.length * 6.5);
  assert.ok(layout.slice(0, 4).every(l => l.showLabel || l.short), JSON.stringify(layout));
  const pref = layout[0]; if (!pref.showLabel) assert.equal(pref.short, 'Poolish');
});

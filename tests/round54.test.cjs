// Round 54 (8 Dec 2026): one plan-shape model (app/utils/planShapes.ts). A restructuring only: the table and its
// selection path give exactly the shapes the special cases gave (the sweeps vs main are in CLAUDE.md, Round 54).
process.env.TZ = 'Asia/Singapore';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript'), Module = require('node:module');
const resolve = Module._resolveFilename;
Module._resolveFilename = function (r, ...x) { return resolve.call(this, r.startsWith('@/') ? path.join(__dirname, '..', r.slice(2)) : r, ...x); };
const compile = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true }, fileName: f }).outputText, f);
require.extensions['.ts'] = compile; require.extensions['.tsx'] = compile;
const shapes = require('../app/utils/planShapes.ts');
const utils = require('../app/utils.ts');
const sp = require('../app/components/SchedulePicker.tsx');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('every row of the table names its stage, a condition and a source', () => {
  const ids = new Set();
  for (const row of shapes.PLAN_SHAPES) {
    assert.ok(row.id && !ids.has(row.id), row.id); ids.add(row.id);
    assert.equal(typeof row.when, 'function', row.id);
    assert.ok(row.source.length > 20, row.id);
    if (row.stage === 'ladder') assert.ok(row.shape && row.accept, row.id);
  }
  assert.throws(() => shapes.shapeAllowed('nope', {}));
});

test('the ladder rows give the one-trip ladder of rounds 8, 9 and 28, in order', () => {
  // The rule the table replaced (utils.ts hotKitchenLadder, main f7bc0257), kept here as the reference.
  const reference = (ferm, T, sourdough, scope) => {
    const hot = T >= 28;
    if (scope === 'off' || !ferm || !(ferm.coldH > 0)) return [];
    if (sourdough) return scope === 'all' ? ['shapeFirst', 'bulkCold', 'bulkRetard'] : [];
    if (!hot && scope !== 'all') return [];
    return ferm.coldHRequired ? ['bulkCold'] : hot ? ['room', 'shapeFirst', 'bulkCold'] : ['shapeFirst', 'bulkCold'];
  };
  let n = 0;
  for (const [styleKey, ferm] of Object.entries(sp.STYLE_FERM_DEFAULTS)) for (const T of [16, 22, 27, 28, 31, 35]) for (const sourdough of [false, true])
    for (const scope of ['hot', 'all', 'off']) for (const chosen of [false, true]) {
      const got = shapes.ladderFor({ styleKey, ferm, kitchenTemp: T, isSourdough: sourdough, scope, shapedSpellChosen: chosen }).map(r => r.shape);
      const want = reference(ferm, T, sourdough, scope).filter(s => !chosen || s === 'shapeFirst');
      assert.deepEqual(got, want, `${styleKey} ${T} ${sourdough} ${scope} ${chosen}`); n++;
    }
  assert.ok(n > 1000);
});

test('the rows behind the exported helpers keep their answers', () => {
  assert.equal(utils.overnightColdH('roman', true, 27), 24);
  assert.equal(utils.overnightColdH('roman', true, 10), 0);
  assert.equal(utils.overnightColdH('roman', false, 27), 0);
  assert.equal(utils.overnightColdH('roman', true, 27, true), 0);
  assert.equal(utils.overnightColdH('neapolitan', true, 27), 0);
  assert.equal(sp.overnightReachH('fougasse', { coldH: 8, rtH: 2 }), 18);
  assert.equal(sp.overnightReachH('pan', { coldH: 0, rtH: 5, optionalColdH: 24 }), 27);
  assert.equal(sp.overnightReachH('pain_seigle', { coldH: 0, rtH: 5, optionalColdH: 24 }), null);
  assert.equal(sp.overnightReachH(undefined, { coldH: 8, rtH: 2 }), null);
  assert.equal(sp.OVERNIGHT_FROM_H, shapes.OVERNIGHT_FROM_H);
  assert.equal(utils.SAME_DAY_LEVAIN_MIN_C, shapes.SAME_DAY_LEVAIN_MIN_C);
  assert.ok(utils.sameDayLevainAllowed('pain_levain', 26) && !utils.sameDayLevainAllowed('pain_levain', 25) && !utils.sameDayLevainAllowed(null, 30));
  assert.equal(utils.TRAY_PROOF_AFTER_COLD_H, shapes.TRAY_PROOF_AFTER_COLD_H);
  assert.equal(shapes.trayProofAfterColdMs({ styleKey: 'focaccia', kitchenTemp: 22 }), 2 * 3600000);
  assert.equal(shapes.trayProofAfterColdMs({ styleKey: 'focaccia', kitchenTemp: 28 }), 0);
  assert.equal(shapes.trayProofAfterColdMs({ styleKey: 'neapolitan', kitchenTemp: 22 }), 0);
});

test('buildSchedule chooses its shape through the one selection path; the old special cases are gone', () => {
  const src = read('app/utils.ts');
  // Round 59: one selection path, run once more with the generic bounds only to guard the balls' time out (night rule).
  assert.match(src, /const select = \(ball: boolean\) => selectPlanShape\(/);
  for (const gone of ['function hotKitchenLadder', 'function simplerHotPlan', 'function styleBoundPlan', 'function keepsMainPlan', "styleKey === 'baguette'"])
    assert.ok(!src.includes(gone), gone);
  assert.match(read('app/components/SchedulePicker.tsx'), /shapeAllowed\('levainOneTripMix'/);
});

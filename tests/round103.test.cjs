// Round 103 (batch B): an accepted plan stays put. With an entered yeast amount the plan's shape was re-derived from
// the wall clock on every load (verification claim 4: three plans for one accepted recipe, clock only). The shape and
// knead the plan was accepted with are saved with the entry (app/utils/acceptedEntry.ts) and read back while the inputs
// and the knead are those it was saved for.
process.env.TZ = 'Asia/Singapore';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript'), Module = require('node:module');
const resolve = Module._resolveFilename;
Module._resolveFilename = function (r, ...x) { return resolve.call(this, r.startsWith('@/') ? path.join(__dirname, '..', r.slice(2)) : r, ...x); };
const compile = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true }, fileName: f }).outputText, f);
require.extensions['.ts'] = compile; require.extensions['.tsx'] = compile;
const utils = require('../app/utils.ts');
const Y = require('../app/utils/yeastEntry.ts');
const A = require('../app/utils/acceptedEntry.ts');
const sp = require('../app/components/SchedulePicker.tsx');

const H = 3600000;
const SG = s => new Date(s + '+08:00');
const page = fs.readFileSync(path.join(__dirname, '..', 'app/[locale]/page.tsx'), 'utf8');

// Custom Neapolitan, 6 × 260 g, 22 °C, spiral, no busy times, bake Sat 19:00; 0.15 % typed on Wed 21:00.
const bake = SG('2027-01-16T19:00:00'), created = +SG('2027-01-13T21:00:00');
const inputs = { kitchenTemp: 22, fridgeTemp: 6, styleKey: 'neapolitan', mixerType: 'spiral', numItems: 6, itemWeight: 260, batches: 1, preheat: 45, planLadder: 'hot' };
const entryInput = now => {
  const ctx = { now, styleKey: 'neapolitan', kitchenTemp: 22, fridgeTemp: 6, flourStrength: 1, tang: 'balanced', preheatMin: 45, preheatExtraMin: 0, planLadder: 'hot', mixerType: 'spiral',
    numItems: 6, mixingBatches: 1, prefermentType: 'none', poolishStorage: 'auto', bigaStorage: 'auto', prefOffsetH: 0, prefInFridge: false, targetDoughTemp: 24 };
  const base = { bake, blocks: [], kitchenTemp: 22, preheatMin: 45, mixerType: 'spiral', styleKey: 'neapolitan', numItems: 6, itemWeight: 260, mixingBatches: 1, fridgeTemp: 6, hydration: 65,
    planLadder: 'hot', doughTempC: 24, now, conversion: 1 };
  const p = sp.automaticCommercialPlan(ctx, [], bake, {});
  return { ...base, anchorH: p.times ? (+bake - +p.times.start) / H : undefined };
};
// What the page derived on every load before this round (exitLeadMin): the builder's shape, else the timing's.
const derive = (idy, now) => () => { const o = entryInput(now); const plan = Y.entryPlan(idy, o); return plan ? plan.shape : Y.entryPlanShape(idy, o); };
const build = (mix, shape) => JSON.stringify(utils.buildSchedule(new Date(mix), bake, [], 22, 45, 'spiral', 'neapolitan', 6, 1, false, 1, shape, 'hot'));
const keyOf = (yeast, more = {}) => A.acceptedEntryKey({ yeast, pref: null, bake: +bake, blocks: [], ...inputs, ...more });

test('a fresh entry gets the plan the one builder gives it, as before', () => {
  const plan = Y.entryPlan(0.15, entryInput(created));
  assert.ok(plan);
  const r = A.resolveEntryShape(null, keyOf(0.15), +plan.times.start, +bake, derive(0.15, created));
  assert.equal(r.kept, false);
  assert.deepEqual(r.shape, plan.shape);
  assert.equal(build(+plan.times.start, r.shape), build(+plan.times.start, plan.shape));
});

test('same entry, clock advanced, reload: the same plan (it changed by itself before)', () => {
  const plan = Y.entryPlan(0.15, entryInput(created));
  const mix = +plan.times.start;
  const saved = { key: keyOf(0.15), mix, ...(plan.shape !== undefined ? { shape: plan.shape } : {}) };
  const accepted = build(mix, plan.shape);
  let drifted = 0;
  for (let i = 0; i < 20; i++) {
    const now = created + i * 3.5 * H; // Wed 21:00 to Sat 15:30, past the knead and the fridge
    const r = A.resolveEntryShape(saved, keyOf(0.15), mix, +bake, derive(0.15, now));
    assert.equal(r.kept, true);
    assert.equal(build(mix, r.shape), accepted, `clock ${new Date(now).toISOString()}`);
    // The clock-only derivation this round replaces: it gives the accepted knead another plan as time passes.
    let before; try { before = build(mix, derive(0.15, now)()); } catch { before = null; }
    if (before !== accepted) drifted++;
  }
  assert.ok(drifted > 0, 'the case reproduces the drift');
  // Through a saved session and back.
  const restored = A.normalizeAcceptedEntry(JSON.parse(JSON.stringify(saved)));
  assert.deepEqual(restored, saved);
  assert.equal(A.resolveEntryShape(restored, keyOf(0.15), mix, +bake, () => { throw new Error('not derived'); }).kept, true);
});

test('a changed input, or a time recorded off plan, derives the plan afresh', () => {
  const plan = Y.entryPlan(0.15, entryInput(created));
  const mix = +plan.times.start, saved = { key: keyOf(0.15), mix, shape: plan.shape };
  const fresh = () => ({ rtScale: 1 });
  for (const key of [keyOf(0.16), keyOf(0.15, { kitchenTemp: 24 }), keyOf(0.15, { numItems: 4 }), keyOf(0.15, { planLadder: 'all' }),
    A.acceptedEntryKey({ yeast: 0.15, pref: null, bake: +bake + H, blocks: [], ...inputs }),
    A.acceptedEntryKey({ yeast: 0.15, pref: null, bake: +bake, blocks: [{ from: SG('2027-01-15T09:00:00'), to: SG('2027-01-15T18:00:00'), label: 'Work' }], ...inputs })])
    assert.equal(A.resolveEntryShape(saved, key, mix, +bake, fresh).kept, false);
  // The busy times' covers are the plan's own, not an input.
  const night = { from: SG('2027-01-15T23:00:00'), to: SG('2027-01-16T07:00:00'), label: 'Friday night' };
  assert.equal(A.acceptedEntryKey({ yeast: 0.15, blocks: [night] }), A.acceptedEntryKey({ yeast: 0.15, blocks: [{ ...night, coveredActions: [{ id: 'cold-in', at: 1 }] }] }));
  // A knead moved in the editor is another plan; a mix recorded within 15 minutes is the plan's own step; beyond, not.
  assert.equal(A.resolveEntryShape(saved, saved.key, mix + 15 * 60000, +bake, fresh).kept, false);
  assert.equal(A.resolveEntryShape(saved, saved.key, mix + 7 * 60000, +bake, fresh, { recordedMixAt: mix + 7 * 60000 }).kept, true);
  assert.equal(A.resolveEntryShape(saved, saved.key, mix + 15 * 60000, +bake, fresh, { recordedMixAt: mix + 15 * 60000 }).kept, true);
  assert.equal(A.resolveEntryShape(saved, saved.key, mix + 40 * 60000, +bake, fresh, { recordedMixAt: mix + 40 * 60000 }).kept, false);
  assert.equal(A.resolveEntryShape(saved, null, mix, +bake, fresh).kept, false);
});

test('no room-temperature plan beyond the 24 h cap', () => {
  const mix34 = +bake - 34 * H, mix10 = +bake - 10 * H;
  assert.equal(A.shapeWithinRoomCap(utils.ROOM_PLAN, mix34, +bake, undefined), undefined);
  assert.deepEqual(A.shapeWithinRoomCap(utils.ROOM_PLAN, mix10, +bake, undefined), utils.ROOM_PLAN);
  assert.deepEqual(A.shapeWithinRoomCap(utils.ROOM_PLAN, +bake - utils.ROOM_PLAN_MAX_H * H, +bake, undefined), utils.ROOM_PLAN);
  assert.deepEqual(A.shapeWithinRoomCap({ rtScale: 1.4 }, mix34, +bake, undefined), { rtScale: 1.4 });
  // Derived past the planned knead (the "Room temp · 34 h" form): the room shape is not applied to the old knead.
  const r = A.resolveEntryShape(null, keyOf(0.1), mix34, +bake, () => utils.ROOM_PLAN, { fallback: 180 });
  assert.equal(r.shape, 180);
  assert.equal(utils.buildSchedule(new Date(mix34), bake, [], 22, 45, 'spiral', 'neapolitan', 6, 1, false, 1, r.shape, 'hot').totalColdHours > 0, true);
});

test('automatic plans never read it; one builder; the saved field is the entry\'s only', () => {
  // No entered amount: the shape is Bake again's lead, exactly as before (the round-63 matrix is unchanged).
  assert.match(page, /if \(effectiveYeastOverride === undefined \|\| !yeastEntryBase\) return \{ shape: exitLeadOnly, kept: false \};/);
  assert.match(page, /const exitLeadMin = entryShapeNow\.shape;/);
  // The derivation is still entryPlan's (cachedEntryPlan → entryPlan), nothing else builds an entered amount's plan.
  assert.match(page, /const plan = cachedEntryPlan\(effectiveYeastOverride, o\);\n\s+return plan \? plan\.shape : entryPlanShape\(effectiveYeastOverride, o\);/);
  // Saved with the entry, restored with the bake, never carried to Bake again.
  assert.match(page, /\.\.\.\(yeastPctOverride !== undefined && acceptedEntry \? \{acceptedEntry\} : \{\}\)/);
  assert.match(page, /setAcceptedEntry\(normalizeAcceptedEntry\(session\.acceptedEntry\)\)/);
  assert.match(page, /setAcceptedEntry\(rb \? null : normalizeAcceptedEntry\(snap\.acceptedEntry\)\)/);
  // A re-derivation in place of a saved plan is said by the existing line.
  assert.match(page, /setChangeBase\(acceptedSnapRef\.current\);setPlanMoved\(\{from:acceptedEntry\.mix,to:next\.mix\}\);/);
  assert.equal(A.normalizeAcceptedEntry({ key: 'k', mix: 'x' }), null);
  assert.equal(A.normalizeAcceptedEntry({ key: 'k', mix: 1, shape: 'room' }), null);
  assert.deepEqual(A.normalizeAcceptedEntry({ key: 'k', mix: 1, shape: { rtScale: 1.45, oneTrip: true, extra: 1 } }), { key: 'k', mix: 1, shape: { rtScale: 1.45, oneTrip: true } });
});

// Round 113, part 1: one rule for late steps and moved bakes (app/utils/remainingPlan.ts), each persona's case as a row.
process.env.TZ = 'Europe/Brussels';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript'), Module = require('node:module');
const resolve = Module._resolveFilename;
Module._resolveFilename = function (r, ...x) { return resolve.call(this, r.startsWith('@/') ? path.join(__dirname, '..', r.slice(2)) : r, ...x); };
const compile = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true }, fileName: f }).outputText, f);
require.extensions['.ts'] = compile; require.extensions['.tsx'] = compile;
const U = require('../app/utils.ts'), R = require('../app/utils/remainingPlan.ts'), E = require('../app/utils/bakeExecution.ts'), G = require('../app/utils/guideProgress.ts');
const D = require('../app/utils/directGuide.ts'), S = require('../app/utils/readinessSigns.ts');
const { YEAST_DOSE_B } = require('../app/utils/yeastModel.ts'), { newNightHandsOn, isDeepNight } = require('../app/utils/scheduleAvailability.ts');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const page = read('app/[locale]/page.tsx'), guide = read('app/components/BakeGuide.tsx');
const MIN = 60000, H = 3600000, CET = s => Date.parse(s + '+01:00');
const nights = actions => { const n = newNightHandsOn(actions, []); return { steps: n.length, wakeUps: n.filter(a => isDeepNight(a)).length }; };

// Lucas's dough (p7): Neapolitan 6 × 260 g, 21 °C, by hand, poolish Fri 7:00, mix Fri 6:00pm, bake Sat 8:00pm.
const POOLISH = CET('2027-01-15T07:00'), MIX = CET('2027-01-15T18:00'), BAKE = CET('2027-01-16T20:00');
const build = (mix, bake, shape, extra = 0) => U.withLongerPreheat(U.buildSchedule(new Date(mix), new Date(bake), [], 21, 60, 'hand', 'neapolitan', 6, 1, false, 1, shape, 'hot'), new Date(bake), extra, []);
const recipeFor = plan => U.calculateRecipe('neapolitan', 'home_oven_standard', 6, 260, 21, 'normal', plan, 6, 'instant', 'custom', 'hand');
const yeast = plan => recipeFor(plan).yeast.convertedGrams;
const WINDOW = { min: 9.5, max: 13 };
const prefermentAt = (at, steps) => R.remainingPlan({ step: 'preferment', at, planned: { mix: MIX, bake: BAKE }, doughMs: BAKE - MIX, prefWindow: WINDOW,
  check: (mix, bake) => ({ ok: +mix - at >= WINDOW.min * H && +mix - at <= WINDOW.max * H, actions: build(+mix, +bake).availabilityActions }), nights, allowedNights: { ...nights(build(MIX, BAKE).availabilityActions), ...(steps ? { steps } : {}) } });
/** A dough mixed at `at` with the yeast of the plan it was weighed for. */
const mixedAt = (at, used = yeast(build(MIX, BAKE)), bakeAt = BAKE) => R.remainingPlan({ step: 'mix', at, planned: { mix: MIX, bake: bakeAt }, doughMs: BAKE - MIX, prefWindow: null,
  check: (mix, bake) => { const plan = build(+mix, +bake), need = yeast(plan); const ok = E.recordedYeastFits(used, need, YEAST_DOSE_B); return { ok, early: !ok && used > need, actions: plan.availabilityActions }; },
  nights, allowedNights: nights(build(at, bakeAt).availabilityActions) });

test('R1, R4 · p7 finding 1: a poolish made at 10:00 for 7:00 moves the mix to the nearest its window allows; dinner stays', () => {
  // Round 132: the balls go in at 22:04 there (they were shaped at 1:45am), a little past 22:00, so the page asks again
  // with such a step allowed (`prefermentRule`): the same mix, dinner kept.
  assert.equal(prefermentAt(CET('2027-01-15T10:00')), null);
  const plan = prefermentAt(CET('2027-01-15T10:00'), Infinity);
  assert.deepEqual(plan, { mix: CET('2027-01-15T19:30'), bake: BAKE, sameBake: true, ok: true });
  // An hour late the planned mix is still in the window: nothing moves.
  assert.deepEqual(prefermentAt(CET('2027-01-15T08:00')), { mix: MIX, bake: BAKE, sameBake: true, ok: true });
  // "Done just now" records on the five minutes its label shows, and a start is on the same ones: the same fact.
  assert.equal(R.startedAt(CET('2027-01-15T10:03'), 'preferment'), CET('2027-01-15T10:00'));
  // Every way in: the record, the rescue card, the preview's first step and "Reset remaining times" ask `prefermentRule`.
  assert.match(page, /onPlan\?\{mix:from\.mix,bake:from\.bake,sameBake:true,ok:true\}:prefermentRule\(at,from\)/);
  assert.match(page, /if\(kind==='preferment'\)return commercialMethod==='none'\?null:prefermentRule\(at,from,true\);/); // round 117: "Not yet" always finds a bake (lastResort)
  assert.match(page, /const kept=prefermentRule\(at,planPoint\(\)\)/);
  assert.equal((page.match(/remainingRule=\{execution&&execution\.method!=='none'&&!mixExecution\?\(bake:Date\)=>prefermentRule\(execution\.actualAt,/g) || []).length, 2);
  assert.match(read('app/components/SchedulePicker.tsx'), /const rest=!isSourdough&&remainingRule\?remainingRule\(pendingEatTime\):null;/);
});

test('R1: a time changed later starts from the plan before the record, never from the plan it moved', () => {
  assert.match(page, /return recorded&&kept\?\{\.\.\.kept,bake:bakeWanted\(kept\)\}:planPoint\(\);/);
  // Round 114: the undo is on the step ("Done · Undo"), no longer on the Recipe's card.
  assert.match(page, /if\(mixExecution\|\|execution\?\.method==='none'\)undoRecord\('mix'\);/);
  const point = { mix: MIX, bake: BAKE, prefH: 11, extra: 0 };
  const saved = { key: 'k', mixed: true, mix: MIX + H, bake: BAKE, shape: { rtScale: 1.2 }, before: { pref: point }, asked: BAKE };
  assert.deepEqual(R.normalizeRemainingPlan(JSON.parse(JSON.stringify(saved))), saved);
  assert.equal(R.normalizeRemainingPlan({ key: 'k', mix: 'x', bake: BAKE }), null);
  // The shape holds for that plan only: another mix, bake or input derives it afresh.
  assert.deepEqual(R.remainingShape(saved, 'k', MIX + H, BAKE), { shape: { rtScale: 1.2 } });
  assert.equal(R.remainingShape({ ...saved, mixed: undefined }, 'k', MIX + H, BAKE), null); // a preferment only: the plan derives its shape
  for (const [key, mix, bake] of [['other', MIX + H, BAKE], ['k', MIX, BAKE], ['k', MIX + H, BAKE + H], [null, MIX + H, BAKE]]) assert.equal(R.remainingShape(saved, key, mix, bake), null);
});

test('R4: a dough mixed late keeps dinner while its yeast is in the band; else the nearest later bake; never an earlier one', () => {
  const late = mixedAt(MIX + 50 * MIN);
  assert.equal(late.sameBake, true); assert.equal(late.bake, BAKE);
  // A tenth less yeast in the bowl: at 8:00pm it is out of the band, at 8:45pm, the first later quarter hour in it, it works.
  const used = yeast(build(MIX, BAKE)) * 0.9, need = b => yeast(build(MIX + 50 * MIN, b)), fits = b => E.recordedYeastFits(used, need(b), YEAST_DOSE_B);
  assert.deepEqual([0, 15, 30, 45].map(m => fits(BAKE + m * MIN)), [false, false, false, true]);
  assert.deepEqual(mixedAt(MIX + 50 * MIN, used), { mix: MIX + 50 * MIN, bake: BAKE + 45 * MIN, sameBake: false, ok: true });
  // Too much yeast: a later bake cannot help and an earlier one is never proposed. The bake stays, marked as not in band.
  assert.deepEqual(mixedAt(MIX, yeast(build(MIX, BAKE)) * 1.6), { mix: MIX, bake: BAKE, sameBake: true, ok: false });
});

test('R2: the past is fixed, whatever moves after it', () => {
  const at = (id, t) => ({ id, at: new Date(t) });
  const old = [at('mix', 0), at('fold-1', 1 * H), at('divide', 3 * H), at('cold-in-2', 3.25 * H), at('cold-out-2', 20 * H), at('preheat', 22 * H), at('bake', 23 * H)];
  const swap = (id, t) => old.map(a => a.id === id ? at(id, t) : a);
  const done = [3.25 * H], now = 10 * H;
  assert.equal(R.pastBroken(old, swap('cold-out-2', 21 * H), done, now), null);          // still to come: it moves
  assert.equal(R.pastBroken(old, swap('divide', 2.75 * H), done, now), 'done');           // p3: "Shaped at 9:30" for 9:45
  assert.equal(R.pastBroken(old, old.filter(a => a.id !== 'fold-1'), done, now), 'done'); // a fold that vanished from the list
  assert.equal(R.pastBroken(old, [...old, at('fold-2', 2 * H)], done, now), 'done');      // a step added behind the last one done
  assert.equal(R.pastBroken(old, swap('cold-out-2', 9 * H), done, now), 'past');          // none appears in the past
  assert.equal(R.pastBroken(old, swap('cold-out-2', 21 * H), done, 20.5 * H), null);      // due, not ticked: the balls may stay in
});

test('R2, R3 · p3 finding 1: a typed yeast\'s bake moved after the mix keeps the steps done and comes back exactly', () => {
  const mix = MIX, bake = BAKE, shape = { rtScale: 1.2 }, plan = build(mix, bake, shape), now = CET('2027-01-16T10:00');
  const times = p => p.availabilityActions.map(a => [a.id, +a.at]);
  const inFridge = plan.availabilityActions.filter(a => a.id.startsWith('cold-in')).pop(), done = [mix, +inFridge.at];
  const base = { bake, extra: 0, shape };
  const move = (old, to) => R.moveBake({ old: old.availabilityActions, done, now, choices: R.bakeMoveChoices({ base, bake: to, now, done, old: old.availabilityActions, preheatMin: 60 }), build: c => build(mix, to, c.shape, c.extra), fine: () => true });
  const later = move(plan, bake + H);
  assert.ok(later.ok); assert.deepEqual(later.shape, shape);
  assert.deepEqual(times(later.plan).filter(([, t]) => t <= +inFridge.at), times(plan).filter(([, t]) => t <= +inFridge.at));
  const back = move(later.plan, bake);
  assert.ok(back.ok); assert.deepEqual(times(back.plan), times(plan)); assert.deepEqual(JSON.stringify(back.plan), JSON.stringify(plan));
  // One object is shown, checked and applied.
  assert.match(page, /const move=\(!found\.ok\|\|!found\.fine\)&&effectiveYeastOverride!==undefined\?/);
  assert.equal((page.match(/bakeMoveFor\(bake/g) || []).length, 4); // round 130: the guide asks the same object before offering a time
  assert.match(page, /const buildPlan = \(mix: Date, bake: Date, shape: PlanShape \| undefined/);
});

test('R2: a take-out and a preheat already done keep their times; due and not done they may still move', () => {
  const plan = build(MIX, BAKE), acts = plan.availabilityActions, exit = +acts.filter(a => a.id.startsWith('cold-out')).pop().at, preheat = +acts.find(a => a.id === 'preheat').at;
  const move = (done, now, to) => R.moveBake({ old: acts, done, now, choices: R.bakeMoveChoices({ base: { bake: BAKE, extra: 0 }, bake: to, now, done, old: acts, preheatMin: 60 }), build: c => build(MIX, to, c.shape, c.extra), fine: () => true });
  const at = (m, re) => +m.plan.availabilityActions.filter(a => re.test(a.id)).pop().at;
  const out = move([exit], exit + 10 * MIN, BAKE + 45 * MIN);
  assert.ok(out.ok); assert.equal(at(out, /^cold-out/), exit); assert.equal(at(out, /^preheat/), preheat + 45 * MIN);
  const hot = move([exit, preheat], preheat + 10 * MIN, BAKE + 30 * MIN);
  assert.ok(hot.ok); assert.equal(at(hot, /^cold-out/), exit); assert.equal(at(hot, /^preheat/), preheat);
  const still = move([MIX], exit + 10 * MIN, BAKE + 2 * H);
  assert.ok(still.ok); assert.ok(at(still, /^cold-out/) > exit);
});

test('R2 · p7 finding 3: "the rest of the balls" is what the take-out asked for when it was ticked', () => {
  const exit = CET('2027-01-16T18:45'), bake = CET('2027-01-16T21:45'), end = bake + H;
  assert.ok(S.waitingBalls({ exit, bake, bakeEnd: end, maxH: 3.5 }).staggerMin > 0); // what added "7:15pm · the rest" at 9:20pm
  assert.equal(S.ballsRestKey(exit), `rest:${exit}`);
  // Read from its record before the ticks are in state: the first render of a reopened bake has the same steps as the next.
  assert.match(guide, /if \(loadedProgressKey !== progressKey && ballsWait\) \{ try \{ ticks = JSON\.parse\(localStorage\.getItem\(progressKey \+ ':at'\)/);
  assert.match(guide, /const found = ballsWait && schedule\.coldRetard2End \? ticks\[ballsRestKey\(\+schedule\.coldRetard2End\)\] : undefined;/);
  assert.match(guide, /if \(ballsWait && kept !== undefined\) ballsWait\.staggerMin = kept > 0 \? kept : null;/);
  // A ticked fold is done too.
  assert.match(read('app/lib/localJournal.ts'), /export function guideDoneTimes\(id: string\)/);
  assert.match(page, /return id\?guideDoneTimes\(id\):\[\];/);
  assert.match(guide, /if \(next\.has\(s\)\) map\[key\] = ballsWait\?\.staggerMin \?\? 0; else delete map\[key\];/);
});

test('R5 · p7 finding 2: no advice against the change just made, none while the balls are still good at the bake', () => {
  const say = (o, fr = false) => R.doughAdvice({ verdict: 'early', moved: 'later', ballsGoodUntil: null, bake: BAKE, ...o }, fr);
  assert.equal(say({ ballsGoodUntil: BAKE + H }), null);
  assert.equal(say({ ballsGoodUntil: BAKE - H }), 'The dough will be ready before the bake time: check it earlier.');
  assert.equal(say({}, true), 'La pâte sera prête avant l’heure de cuisson\u00a0: surveillez-la plus tôt.');
  for (const verdict of ['early', 'late', 'none']) for (const moved of ['earlier', 'later', null]) for (const fr of [false, true]) {
    const line = say({ verdict, moved }, fr);
    assert.doesNotMatch(line, /bake earlier|avancez/);
    if (verdict === 'late' && moved === 'earlier') assert.doesNotMatch(line, /later|retardez/);
  }
});

test('R6 · p6 finding 1: a mix is on time until its planned end, plus 15 minutes', () => {
  // The knead of 8:30–9:15pm, ticked at 9:14pm.
  const start = CET('2027-01-15T20:30'), tick = CET('2027-01-15T21:14');
  assert.ok(tick - start <= R.onTimeMs(0.75)); assert.ok(start + 61 * MIN - start > R.onTimeMs(0.75));
  assert.equal(R.onTimeMs(), 15 * MIN);                 // a preferment or a feed: as before
  assert.equal(R.onTimeMs(0.5, 0.5), 75 * MIN);         // an autolyse is part of the mix
  assert.deepEqual(E.lateAnswer(null, start, tick, false, R.onTimeMs(0.75)), {});
  assert.deepEqual(E.lateAnswer(null, start, start + 2 * H, false, R.onTimeMs(0.75)), { answer: true });
  assert.match(guide, /<LateDoneChoice justStarted=.* onTime=\{clockNow\(\) - at <= lateAfterMs\}/);
});

test('p1 finding 1: a mix started late has one honest duration on the plan\'s grid', () => {
  const q = t => Math.round(t / (15 * MIN)) * 15 * MIN, tap = CET('2027-01-15T19:10');
  const shown = start => { const plan = build(start, BAKE); const finish = plan.availabilityActions.find(a => a.id === 'mix-finish'); return [(q(+plan.bulkFermStart) - q(start)) / MIN, finish ? (q(+finish.at) - q(start)) / MIN : null]; };
  assert.deepEqual(shown(tap), [30, 30]);                               // 7:15pm · 30 min holding a 30 min rest and the kneading
  assert.deepEqual(shown(R.startedAt(tap, 'mix')), shown(MIX));         // as the plan's own mix
  assert.deepEqual(shown(MIX), [45, 30]);
});

test('p7 finding 4, rule A: what the baker started stays under way until the tick; the clock only moves on', () => {
  const steps = o => [{ step: 1, at: 0, action: true, done: true, phase: 'preparation', asks: 'poolish' }, { step: 2, at: 10 * H, action: true, done: false, mix: true, phase: 'preparation', ...o },
    { step: 3, at: 10.75 * H, action: false, done: false, phase: 'preparation' }, { step: 4, at: 13 * H, action: true, done: false, phase: 'preparation' }];
  const started = steps({ started: true, holdUntil: 11 * H });
  assert.deepEqual(G.clockMark(started, 10.8 * H), { step: 2, kind: 'now', held: false }); // the step is Now, unticked, on Home and on its page
  assert.equal(G.clockMark(started, 11.1 * H).step, 3);                                    // the first fold's time: the clock leads
  assert.equal(G.missedMixStep(started, 12 * H), null);                                    // said to be started: never "Did you mix the dough?"
  assert.equal(G.missedKeyStep([{ step: 1, at: 0, action: true, done: false, started: true, asks: 'poolish' }], H), null);
  const first = [{ ...started[1], step: 1 }, started[2], started[3]];
  assert.equal(G.clockMark(first, 10.8 * H).step, 1);                                      // with nothing ticked at all
});

test('p1 finding 5: a fold is no longer "now" in the last quarter hour before the shaping', () => {
  const fold = CET('2027-01-15T20:45'), shape = CET('2027-01-15T21:45');
  assert.equal(D.foldStillDue(fold, CET('2027-01-15T21:15'), [], [shape], H), true);
  assert.equal(D.foldStillDue(fold, CET('2027-01-15T21:30'), [], [shape], H), false);
  assert.equal(D.foldStillDue(fold, CET('2027-01-15T21:44'), [], [shape], H), false);
  // A fold planned just before a step keeps its own quarter hour; without a step the hour stands.
  assert.equal(D.foldStillDue(fold, fold + 10 * MIN, [], [fold + 20 * MIN], H), true);
  assert.equal(D.foldStillDue(fold, fold + 59 * MIN, [], [], H), true);
  assert.equal(D.foldStillDue(fold, fold + 31 * MIN, [fold + 30 * MIN], [shape], H), false);
});

test('one rule: the case-by-case searches and judges are gone from the page', () => {
  for (const gone of ['findLaterBakeStartingNow', 'remainingValidFor', 'remainingPlanFor', 'mixStartedOnly', 'PREF_STARTED_MS']) assert.ok(!page.includes(gone), gone);
  // Round 115: the one builder takes the plan's bulk, the page's by default (a moved bake may give the longer one up).
  assert.match(page, /bulkFactor = levainBulkFactor\): ScheduleResult =>/);
  assert.match(page, /\(yeastType==='sourdough'\|\|prefermentType==='levain'\), bulkFactor, shape, planLadder\)/);
});

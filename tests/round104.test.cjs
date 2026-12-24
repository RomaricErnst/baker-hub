// Round 104 (batch B): late and missed steps, one calm answer, in place.
process.env.TZ = 'Asia/Singapore';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript'), Module = require('node:module');
const resolve = Module._resolveFilename;
Module._resolveFilename = function (r, ...x) { return resolve.call(this, r.startsWith('@/') ? path.join(__dirname, '..', r.slice(2)) : r, ...x); };
const compile = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true }, fileName: f }).outputText, f);
require.extensions['.ts'] = compile; require.extensions['.tsx'] = compile;
const utils = require('../app/utils.ts');
const E = require('../app/utils/bakeExecution.ts');
const G = require('../app/utils/guideProgress.ts');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const page = read('app/[locale]/page.tsx'), guide = read('app/components/BakeGuide.tsx'), picker = read('app/components/SchedulePicker.tsx'), status = read('app/components/BakeStartStatus.tsx');
const MIN = 60000, H = 3600000;

test('"I\'m starting now" is a start, not a finish, for the mix\'s own length', () => {
  const at = Date.UTC(2026, 11, 18, 11, 10), lead = 40 * MIN;
  assert.equal(E.mixStartedOnly({ actualAt: at, started: true }, lead, at + 1 * MIN), true);
  assert.equal(E.mixStartedOnly({ actualAt: at, started: true }, lead, at + 39 * MIN), true);
  assert.equal(E.mixStartedOnly({ actualAt: at, started: true }, lead, at + 40 * MIN), false); // then it reads as any recorded mix
  assert.equal(E.mixStartedOnly({ actualAt: at }, lead, at + 1 * MIN), false);                 // "Done", "Finished mixing just now"
  assert.equal(E.mixStartedOnly(undefined, lead, at), false);
  assert.equal(E.mixStartedOnly({ actualAt: at, started: true }, 0, at + 4 * MIN), true);      // never shorter than 5 minutes
  // The page: the start-now paths mark it, the guide reads the step as not done, a tick clears it.
  // Round 110 (1.2): the rescue card's start of a poolish or biga is a start too (`prefBegun`).
  assert.match(page, /const exec=\{\.\.\.startNowExec\(at,mix,fresh\)!,\.\.\.\(commercialMethod==='none'\|\|prefBegun\?\{started:true\}:\{\}\)\};/);
  assert.match(page, /mixingMade=\{\(!!mixExecution\|\|execution\?\.method==='none'\)&&!mixStarted\} mixStarted=\{mixStarted\}/);
  assert.match(page, /else if\(execution\?\.method==='none'&&execution\.started\)\{\s*const next=\{\.\.\.execution,started:undefined\}/);
  assert.match(status, /\(onStarted\?\?onMade\)\(Date\.now\(\)\)/);
  assert.match(guide, /started && !done && direct\.status !== 'preview' \? \(fr \? 'Commencé' : 'Started'\)/);
});

test('"Not yet" answers in place: one card, never the bake-time page; Simple is offered no other method', () => {
  // Both "Not yet" handlers of a commercial dough open the card; only its no-plan fallback leads to the bake time.
  assert.match(page, /function requestRemainingMixPlan\(\) \{\s*if\(mixExecution\)return;\s*if\(yeastType==='sourdough'\)\{requestSourdoughMixReplan\(\);return;\}\s*openRescue\(/);
  assert.match(page, /if\(commercialMethod&&yeastType!=='sourdough'\)\{openRescue\(commercialMethod==='none'\?'mix':'preferment'\);return;\}/);
  assert.match(page, /function rescueToBakeTime\(\)\{setRescue\(null\);setReplanRequested\(true\);editRecipeTiming\(\);\}/);
  // Judged by round 72's start-now checks; nothing recorded before the button.
  assert.match(page, /if\(startNowValid\(at,new Date\(at\),eatTime\)\|\|lateStartKeepsBake\(at\)\)return \{mix:at,bake:\+eatTime,sameBake:true/);
  // The late-start rule: the baker's yeast in band on the plan from now, no clash or night step the accepted plan lacked.
  assert.match(page, /return !!fresh&&!fresh\.protocolIssue&&recordedYeastFits\(recipe\.yeast\?\.convertedGrams,fresh\.yeast\?\.convertedGrams,YEAST_DOSE_B\);/);
  assert.match(page, /if\(findAvailabilityConflicts\(planActions\(acts,\[\],at\),blocks,at\)\.some\(c=>!clashWas\.has\(c\.action\.id\)\)\)return false;/);
  assert.match(page, /if\(newNightHandsOn\(acts,blocks\)\.some\(a=>!nightWas\.has\(a\.id\)&&!startStep\(a\)\)\)return false;/);
  assert.match(page, /const found=search\(nightsOf\)\?\?search\(actions=>nightsOf\(actions\.filter\(a=>!isStart\(a\)\)\)\);/);
  assert.match(page, /const isStart=\(a:\{id:string;at:Date\}\)=>Math\.abs\(\+a\.at-at\)<=60000&&\(a\.id==='preferment'\|\|a\.id==='mix'\|\|a\.id==='autolyse'\);/);
  assert.match(page, /Start now · \$\{meal\}/);
  assert.match(status, /\{fr\?'Pas encore':'Not yet'\}/);
  assert.match(picker, /const methods=mode==='simple'\?allMethods\.filter\(method=>method==='none'\|\|method===prefermentType\):allMethods;/);
});

test('moving the bake after the mix: the engine keeps a take-out already done (exit lead), the fridge unchanged', () => {
  const mix = new Date(2026, 11, 17, 20, 0), bake = new Date(2026, 11, 18, 19, 30), later = new Date(+bake + 45 * MIN);
  const build = (b, lead) => utils.buildSchedule(mix, b, [], 22, 45, 'hand', 'neapolitan', 4, 1, false, 1, lead, 'all');
  const exitOf = s => +s.availabilityActions.filter(a => a.id.startsWith('cold-out')).pop().at;
  const before = build(bake), moved = build(later), kept = build(later, Math.round((+later - exitOf(before)) / MIN));
  assert.notEqual(exitOf(moved), exitOf(before));           // rebuilt from the mix alone, the take-out moves with the bake
  assert.equal(exitOf(kept), exitOf(before));               // with the lead it stays where the baker did it
  assert.equal(kept.totalColdHours, before.totalColdHours);
  for (const id of ['mix', 'fold-1', 'divide', 'cold-in-2']) {
    const a = before.availabilityActions.find(x => x.id === id), b = kept.availabilityActions.find(x => x.id === id);
    if (a) assert.equal(+b.at, +a.at, id);
  }
  // The page: done steps are read from the guide's own snapshot; a bake that would move one is not applied.
  assert.match(page, /const kept=old\.filter\(a=>a\.id!=='bake'&&\+a\.at<=last\+60000\);/);
  assert.match(page, /if\(found&&!found\.ok\)\{warnRefusedApply\('remaining-timing','steps done would move'\);return false;\}/);
  assert.match(page, /if\(pinned\)setExitLead\(pinned\);\s*if\(found\?\.ok&&found\.pinPreheat\)setPreheatExtraMin\(found\.extra\);/);
  // The sentence is read from the two plans; "the dough is fine" only when the remaining plan is valid.
  assert.match(page, /const fine=remainingValidFor\(bake,found\.lead\);/);
});

test('Home asks about the mix until the next action is due; a forgotten fold gets one line', () => {
  const t = Date.UTC(2026, 11, 17, 12, 0);
  const steps = [{ step: 1, at: t, mix: true, action: true, done: false, phase: 'preparation' }, { step: 2, at: t + 40 * MIN, action: false, done: false, phase: 'preparation' },
    { step: 3, at: t + 150 * MIN, action: true, done: false, phase: 'preparation' }];
  assert.equal(G.missedMixStep(steps, t + 70 * MIN).step, 1);                           // the rise (a wait) does not end it
  assert.equal(G.missedMixStep(steps, t + 70 * MIN, undefined, [t + 75 * MIN]).step, 1);
  assert.equal(G.missedMixStep(steps, t + 75 * MIN, undefined, [t + 75 * MIN]).step, 1); // round 110 (owner, 24 Dec 2026): until the baker answers; a later step's time no longer ends it (a fold due ended it)
  assert.equal(G.missedMixStep(steps, t + 150 * MIN).step, 1);                         // nor does the next action step
  // Due on the quarter-hour grid, as the guide and the bar read it: a fold planned at :06 is shown, and due, at :00
  // (round52's levain: Fold 1 at 8:06pm, Home at 8:05pm still asked about the mix and its card opened the mix page).
  assert.equal(G.missedMixStep(steps, t + 59 * MIN, undefined, [t + 66 * MIN]).step, 1);
  assert.equal(G.missedMixStep(steps, t + 60 * MIN, undefined, [t + 66 * MIN]).step, 1);
  assert.equal(G.missedMixStep(steps, t + 65 * MIN, undefined, [t + 66 * MIN]).step, 1);
  assert.equal(G.missedMixStep(steps.map(s => s.step === 3 ? { ...s, at: t + 156 * MIN } : s), t + 150 * MIN).step, 1);
  assert.equal(G.missedMixStep(steps.map(s => s.step === 3 ? { ...s, at: t + 156 * MIN } : s), t + 149 * MIN).step, 1);
  assert.equal(G.missedMixStep(steps.map(s => s.step === 2 ? { ...s, done: true } : s), t + 70 * MIN), null); // answered by a later tick
  // Round 110 (1.1): only for a fold still ahead of the last tick (`foldActions`).
  assert.match(guide, /riseUnderWay && clockNow\(\) - f\.at > RECORDED_ON_PLAN_MS && foldActions\.some\(x => x\.id === f\.id\) && <p data-fold-late/);
  assert.match(guide, /'Sautez-le, ou faites-le maintenant\.' : 'Skip it, or do it now\.'/);
});

test('"Not yet" never proposes a bake earlier than the planned one: the nearest later bake', () => {
  const S = require('../app/utils/startNow.ts');
  // The round-92 fixture's shape: a direct dough planned 36 h 30 ahead, 20 minutes late; a start now plans only for
  // bakes 10 to 14 h away (the same evening) or 36 h 30 to 40 h away. The same evening is earlier than the plan: never offered.
  const at = +new Date(2026, 11, 21, 7, 20), planned = +new Date(2026, 11, 22, 19, 30);
  const hours = bake => (bake - at) / H;
  const check = (mix, bake) => ({ valid: +mix === at && ((hours(+bake) >= 10 && hours(+bake) <= 14) || (hours(+bake) >= 36.5 && hours(+bake) <= 40)), actions: [{ id: 'mix', at: mix }] });
  const none = () => ({ steps: 0, wakeUps: 0 });
  // The search this card used before went to the same evening.
  assert.ok(S.findBakeStartingNow({ at, requestedBake: planned, doughMs: planned - (at - 20 * MIN), prefWindow: null, check, nights: none, allowedNights: none() }).bake < planned);
  const later = S.findLaterBakeStartingNow({ at, plannedBake: planned, doughMs: 36.5 * H, prefWindow: null, check, nights: none, allowedNights: none() });
  assert.equal(later.bake, +new Date(2026, 11, 22, 20, 0)); // the first quarter hour after the plan that plans (36 h 40 from now)
  assert.equal(later.mix, at);
  // Nothing later plans: no offer (the card then leads to the bake time), never an earlier bake.
  assert.equal(S.findLaterBakeStartingNow({ at, plannedBake: planned, doughMs: 36.5 * H, prefWindow: null, check: (mix, bake) => ({ valid: hours(+bake) <= 14, actions: [] }), nights: none, allowedNights: none() }), null);
  // Never between 11pm and 7am; the night rule is the caller's (`nights` against `allowedNights`).
  const anyTime = S.findLaterBakeStartingNow({ at, plannedBake: +new Date(2026, 11, 22, 22, 50), doughMs: 30 * H, prefWindow: null, check: () => ({ valid: true, actions: [] }), nights: none, allowedNights: none() });
  assert.equal(anyTime.bake, +new Date(2026, 11, 23, 7, 0));
  assert.equal(S.findLaterBakeStartingNow({ at, plannedBake: planned, doughMs: 30 * H, prefWindow: null, check: () => ({ valid: true, actions: [{ id: 'cold-in', at: new Date(at) }] }), nights: a => ({ steps: a.length, wakeUps: 0 }), allowedNights: none() }), null);
  // A preferment started now: its mix anywhere in its own window.
  const pref = S.findLaterBakeStartingNow({ at, plannedBake: planned, doughMs: 12 * H, prefWindow: { min: 24, max: 58 }, check: (mix, bake) => ({ valid: +bake - +mix >= 10 * H, actions: [] }), nights: none, allowedNights: none() });
  assert.ok(pref.bake > planned && pref.mix >= at + 24 * H && pref.mix <= at + 58 * H);
});

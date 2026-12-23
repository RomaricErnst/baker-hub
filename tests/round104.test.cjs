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
  assert.match(page, /const exec=\{\.\.\.startNowExec\(at,mix,fresh\)!,\.\.\.\(commercialMethod==='none'\?\{started:true\}:\{\}\)\};/);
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
  assert.match(page, /if\(startNowValid\(at,new Date\(at\),eatTime\)\)return \{mix:at,bake:\+eatTime,sameBake:true/);
  assert.match(page, /const found=findBakeStartingNow\(at\)\?\?findBakeStartingNowAt\(\{at,requestedBake:\+eatTime,/);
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
  assert.equal(G.missedMixStep(steps, t + 75 * MIN, undefined, [t + 75 * MIN]), null);  // a fold due does
  assert.equal(G.missedMixStep(steps, t + 150 * MIN), null);                            // the next action step does
  assert.equal(G.missedMixStep(steps.map(s => s.step === 2 ? { ...s, done: true } : s), t + 70 * MIN), null); // answered by a later tick
  assert.match(guide, /riseUnderWay && clockNow\(\) - f\.at > RECORDED_ON_PLAN_MS && <p data-fold-late/);
  assert.match(guide, /'Sautez-le, ou faites-le maintenant\.' : 'Skip it, or do it now\.'/);
});

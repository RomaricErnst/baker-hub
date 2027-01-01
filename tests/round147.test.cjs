// Round 147 (1 Jan 2027, owner "Yes"): the levain fed a second time, no false "ready" for a counter starter, and pain
// viennois kneaded 15 minutes by hand.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const compile = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true }, fileName: f }).outputText, f);
require.extensions['.ts'] = compile; require.extensions['.tsx'] = compile;
const { secondFeedPeak, restStretchFactor } = require('../app/utils/starterPeak.ts');
const { shiftStarterPlanAfterSecondFeed } = require('../app/utils/bakeExecution.ts');
const { kneadMinFor } = require('../app/data.ts');
const H = 3600000, t = s => Date.parse(s);

test('a second feed half a day after the first rises by its own rest, not by the week before', () => {
  // 20 °C, a week in the fridge: the first feed's 12 h 30 is an 8 h 20 rise with the longest rest stretch.
  const adj = 12.5 / 1.5, first = t('2027-01-08T19:30:00Z'), at = t('2027-01-09T08:15:00Z');
  const peak = secondFeedPeak(first, first + 12.5 * H, first - 196 * H, true, at);
  assert.ok(Math.abs((peak - at) / H - adj * restStretchFactor(12.75, adj, adj * 1.8)) < 1e-6);
  assert.ok(Math.abs((peak - at) / H - 9.58) < 0.02);
  // Three hours after the first the starter is still waking: the first rise stays.
  assert.equal(secondFeedPeak(first, first + 12.5 * H, first - 196 * H, true, first + 3 * H), first + 15.5 * H);
  // A feed that had no rest stretch keeps its bare rise behind the ladder.
  assert.ok(Math.abs(secondFeedPeak(first, first + 8 * H, first - 9 * H, false, first + 10 * H) - (first + 18 * H + 8 * 0.05 * H)) < 1);
});

test('the mix follows the peak of the second feed, and the first becomes the feed before it', () => {
  const first = new Date('2027-01-08T19:30:00Z'), mix = t('2027-01-09T07:45:00Z'), at = t('2027-01-09T08:20:00Z');
  const events = [{ kind: 'last_fed', time: new Date(+first - 196 * H) }, { kind: 'pre_mix', time: first, bellPeakTime: new Date(+first + 12.5 * H) }];
  const moved = shiftStarterPlanAfterSecondFeed(events, events[1], at, mix, undefined, () => 'free');
  const peak = +moved.events[1].bellPeakTime;
  assert.equal(+moved.events[0].time, +first);
  assert.equal(+moved.events[1].time, at);
  assert.ok(Math.abs((mix + moved.mixShiftMs - peak) - (mix - (+first + 12.5 * H))) <= 7.5 * 60000);
  assert.ok(moved.fits && !moved.busy);
  // A third feed reads the second (its bare rise is known to one step of the ladder).
  const third = shiftStarterPlanAfterSecondFeed(moved.events, moved.events[1], at + 12 * H, mix + moved.mixShiftMs, undefined, () => 'free');
  assert.ok(Math.abs((+third.events[1].bellPeakTime - at) / H - 12 - 12.5 / 1.5 * 1.05) < 1);
  assert.equal(shiftStarterPlanAfterSecondFeed(events, events[1], +first + 10 * 60000, mix), null);
});

test('a counter starter is never called ready by a fridge step the plan does not show', () => {
  assert.doesNotMatch(fs.readFileSync('app/components/SchedulePicker.tsx', 'utf8'), /Peak 1 Fridge candidates/);
});

test('pain viennois by hand is kneaded 15 minutes', () => {
  assert.equal(kneadMinFor('hand', 'pain_viennois'), 15);
});

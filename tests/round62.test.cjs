// Round 62 (14 Dec 2026, sourdough engine; owner-approved direction): a counter starter's depletion is judged at its
// first planned feed, not at the moment of planning, once the bake is more than three days away. The feed chain is
// placed back from the levain build in the baker's free time (planFeedChainBack); (b) the remaining off-grid Start Dough
// times of a counter starter go on the quarter hour. Pure parts here; the solver is swept through the real picker
// (tests/roundtrip, Round 62 in CLAUDE.md) and walked in tests/mobile/round62.spec.cjs.
process.env.TZ = 'Asia/Singapore';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const peak = require('../app/utils/starterPeak.ts');
const av = require('../app/utils/scheduleAvailability.ts');
const picker = fs.readFileSync(path.join(__dirname, '../app/components/SchedulePicker.tsx'), 'utf8');
const about = fs.readFileSync(path.join(__dirname, '../app/[locale]/how-it-works/HowItWorksDetail.tsx'), 'utf8');
const H = 3600000;
const d = (day, h, m = 0) => +new Date(2026, 11, day, h, m);
// Dana: work 8:30–18:30 on weekdays, nights 23:00–7:00; planned Monday 14 Dec 7:30pm for Saturday 19 Dec 10:00.
const presets = { sleep: { enabled: true, from: '23:00', to: '07:00' }, work: { enabled: true, from: '08:30', to: '18:30' } };
const now = d(14, 19, 30);
const blocks = av.profileBlocksForBake(new Date(now), new Date(d(19, 10)), presets);
const free = ms => !av.isTimeBlocked(ms, blocks);
// 21 °C: 5.5 × 2.8^0.3 h from a 1:1:1 feed to its peak; a 1:r:r feed × (1 + 0.5 ln r); depleted after 1.8 × that.
const rise = r => 5.5 * Math.pow(2.8, 0.3) * (1 + 0.5 * Math.log(r));
const chain = (lastFed, build, r, count = 2, isFree = free) =>
  peak.planFeedChainBack(lastFed, build, rise(r) * 1.25, count, rise(r), now, { free: isFree, troughH: rise(r) * 1.8 });
const clock = ms => new Date(ms).toString().slice(0, 21);

test('refresh by rest: deferred when the counter starter will have rested longer than its trough by its build; never at 28 °C and above', () => {
  assert.equal(peak.DEFER_DEPLETION_FROM_H, undefined, 'no distance constant');
  assert.match(picker, /function starterDepletionDeferred\(bakeTime: Date\): boolean \{\s+if \(planningMode !== 'last_fed' \|\| !lastFedTime \|\| starterLocation !== 'rt' \|\| kitchenTemp >= 28 \|\| deferModeRef\.current === 'off'\) return false;/);
  assert.match(picker, /const troughH = getStarterTroughH\(kitchenTemp, starterMature, styleKey \?\? 'neapolitan'\) \* ryeF \* ratioMult;/);
  assert.match(picker, /return buildMs > Date\.now\(\) && \(buildMs - lastFedTime\.getTime\(\)\) \/ 3600000 > troughH;/);
  assert.match(picker, /if \(starterDepletionDeferred\(bakeTime\)\) \{/);
  assert.match(picker, /depletionDeferred: true/);
  // The trough the rule reads is the shared model's (FermentChart getStarterTroughH: 1.8 × the rise).
  assert.ok(Math.abs(rise(1) * 1.8 - 5.5 * Math.pow(2.8, 0.3) * 1.8) < 1e-9);
});

test('night rule (binding): a deferred plan with more undeclared night steps than main\'s gives way', () => {
  assert.match(picker, /function planNightSteps\(c:ReturnType<typeof evaluateStarterCandidate>,candidateBlocks:AvailabilityBlock\[\]\):number\{/);
  assert.match(picker, /if\(deferredNight>mainNight\)\{/);
  assert.match(picker, /if \(_deferred && nightCapRef\.current != null && candidateNightSteps\(cand\) > nightCapRef\.current\) return false;/);
  assert.match(picker, /if \(winnerNight > mainNight\) \{/);
});

// Each refresh waits for the peak of the feed before it: the first after the rest rises with the rest stretch.
const peaksInOrder = (lastFed, feeds, build, r) => {
  const all = [...feeds, build];
  return feeds.every((t, i) => {
    const stretch = i === 0 ? peak.restStretchFactor((t - lastFed) / H, rise(r), rise(r) * 1.8) : 1;
    return t + rise(r) * stretch * H <= all[i + 1] + 900000;
  });
};

test('Dana, 1:2:2: two refreshes in her free time, each after the peak of the one before, before the Friday 8:15am build', () => {
  const feeds = chain(d(13, 19, 30), d(18, 8, 15), 2);
  // The first rises 1.5 × as long after four days on the counter (about 15 h): Wednesday 10:45pm, before her 23:00
  // night, peaks Thursday afternoon; the second Thursday 7:45pm, after work.
  assert.deepEqual(feeds.map(clock), [d(16, 22, 45), d(17, 19, 45)].map(clock));
  for (const t of feeds) assert.ok(free(t), clock(t));
  assert.ok(peaksInOrder(d(13, 19, 30), feeds, d(18, 8, 15), 2));
  // The same chain whenever the starter was last fed (Sunday evening or Monday 8:00): the state now does not matter.
  assert.deepEqual(chain(d(14, 8), d(18, 8, 15), 2), feeds);
});

test('with no busy times the refreshes are in the waking day, on the quarter hour, each after the peak before it', () => {
  const feeds = chain(d(13, 19, 30), d(18, 8, 15), 2, 2, () => true);
  const q = 900000;
  assert.equal(feeds.length, 2);
  assert.ok(peaksInOrder(d(13, 19, 30), feeds, d(18, 8, 15), 2));
  for (const t of feeds) { const h = new Date(t).getHours(); assert.ok(h >= 7 && h <= 22); assert.equal(t % q, 0); }
});

test('no free time at the regular cadence (the night before a mid-morning build): the latest free time before it, within the trough or 12 h', () => {
  // 1:1:1 at 21 °C rises in about 7 h 30: one to 1.5 rises before a 10:15 build is 23:00–2:45, the night.
  const build = d(18, 10, 15);
  const feeds = chain(d(13, 19, 30), build, 1, 2, () => true);
  assert.equal(clock(feeds.at(-1)), clock(d(17, 22, 45)));
  assert.ok((build - feeds.at(-1)) / H <= Math.max(rise(1) * 1.8, 12));
});

test('a single refresh is the first feed after the rest: it must peak by the build, else there is no chain', () => {
  // 1:2:2 with room for one refresh only (count 1): after a four-day rest it rises 1.5 × as long (about 15 h), so it
  // would have to be fed Thursday afternoon, at work: no chain, and the solver then has no plan from this build.
  assert.deepEqual(chain(d(13, 19, 30), d(18, 8, 15), 2, 1), []);
  // With the afternoon free it is moved back so that it peaks by the build.
  const one = chain(d(13, 19, 30), d(18, 8, 15), 2, 1, () => true);
  assert.equal(one.length, 1);
  const stretch = peak.restStretchFactor((one[0] - d(13, 19, 30)) / H, rise(2), rise(2) * 1.8);
  assert.equal(stretch, 1.5);
  assert.ok(one[0] + rise(2) * stretch * H <= d(18, 8, 15) + 900000);
});

test('a chain never places a feed before now, in a busy time or in the night', () => {
  // The build tomorrow morning: only refreshes still ahead.
  const soon = chain(d(13, 19, 30), d(15, 8, 15), 2);
  for (const t of soon) { assert.ok(t > now); assert.ok(free(t)); }
  // Every hour busy: none.
  assert.deepEqual(chain(d(13, 19, 30), d(18, 8, 15), 2, 2, () => false), []);
});

test('the forward placement is untouched without a chain (rule B: fridge starters, near bakes)', () => {
  const a = peak.planIntermediateFeeds(d(14, 19, 45), d(18, 8, 15), rise(1) * 1.25, 0, rise(1), now, 1.35, false, undefined);
  const b = peak.planIntermediateFeeds(d(14, 19, 45), d(18, 8, 15), rise(1) * 1.25, 0, rise(1), now, 1.35, false, undefined, undefined);
  assert.deepEqual(a, b);
  assert.equal(a.length, 2);
  assert.ok(a.every(t => t > d(14, 19, 45) && t < d(16, 12)), 'placed forward from the start');
});

test('the solver: a deferred starter gets no feed "now", keeps a refresh before a build after a long rest, and judges a pinned mix on its ready band', () => {
  assert.match(picker, /&& !_deferred \/\/ round 62: no refresh "now" days before the bake/);
  assert.match(picker, /function deferredNeedsRefresh\(/);
  assert.equal((picker.match(/if \(deferredNeedsRefresh\(enriched, troughH(?:_r)?\)\) return;/g) ?? []).length, 2);
  assert.match(picker, /const _pinBandFeeds = _deferred && !!targetMixTime && manualFeed2Ref\.current == null;/);
  assert.match(picker, /const _pinBandFeeds_r = _deferred && !!targetMixTime && manualFeed2Ref\.current == null;/);
});

test('night rule: the deferred chain never feeds in an undeclared night, and the build only when no daytime build has the starter ready', () => {
  assert.match(picker, /function deferredNightFeed\(ms: number\): boolean \{\s+return newNightHandsOn\(\[\{ id: 'starter-feed', at: new Date\(ms\) \}\], effectiveBlocks\)\.length > 0;/);
  assert.match(picker, /free: \(ms: number\) => !inBlockerMs\(ms\) && !deferredNightFeed\(ms\)/);
  assert.match(picker, /if \(_deferred && !cand\.isFridgeHoldPath\) \{\s+const key = nextMajorFeedMs \+ '\|' \+ ratioMult_for;/);
  assert.match(picker, /if \(_nightBuilds && candidates\.some\(c => c\.sscore === 2 && candidateValid\(c\)\)\) break;/);
  assert.match(picker, /if \(_nightBuilds_r && candidates_r\.some\(c => c\.sscore === 2 && candidateValid\(c\)\)\) break;/);
  // The rule itself: 22:00–07:00 is the night unless the baker declared their own (then free time outside it is theirs).
  const at = (h, m = 0) => ({ id: 'starter-feed', at: new Date(2026, 11, 17, h, m) });
  assert.equal(av.newNightHandsOn([at(21, 45), at(7)], []).length, 0);
  assert.equal(av.newNightHandsOn([at(22), at(22, 45), at(6, 45)], []).length, 3);
  assert.equal(av.newNightHandsOn([at(22, 45)], blocks).length, 0, 'before her own 23:00 night');
});

test('night rule: among equal clear winners of a deferred plan, the mix whose dough has the fewest night or busy steps', () => {
  assert.match(picker, /if \(foundValid && _deferred && !targetMixTime\) \{\s+const DEFERRED_NIGHT_SCORE_BAND = 40;/);
  assert.match(picker, /if \(w < weight\) \{ weight = w; best = cand; \}/);
});

test('(b) every winner\'s mix goes on a quarter hour that keeps its pill and stays out of busy times', () => {
  assert.match(picker, /function mixQuarters\(cand: Candidate\): number\[\] \{\s+\/\/ Owner decision 2[^\n]*\n\s+if \(starterLocation === 'rt' && kitchenTemp >= 28\) return \[\];/);
  assert.match(picker, /if \(inBlocker\(hbf\) \|\| starterScore\(hbf, cand\.peakHBF\) < cand\.sscore\) return false;\s+return roomBand\(\{ \.\.\.cand, mixHBF: hbf \}, adjPeakH\)\.sscore >= cand\.sscore;/);
  // Judged on the nearest qualifying quarter (cheap, every candidate); the winner may take the other for its dough.
  assert.match(picker, /function shownMixHBF\(cand: Candidate\): number \{\s+if \(targetMixTime\) return cand\.mixHBF;/);
  assert.match(picker, /const shown = winnerMixHBF\(best\); if \(shown !== best\.mixHBF\) best = \{ \.\.\.best, mixHBF: shown \};/);
});

test('(c) the time editor walks a fitting run from a plan that fits, and from one that does not takes the fitting time nearest the request', () => {
  assert.match(picker, /const fromFit=!!starterPreview\?\.valid\|\|id!=='mix';/);
  assert.match(picker, /if\(evaluateStarter\(pinsFor\(id,probeAt\)\)\.valid\)bounded=probeAt;\s+else if\(fromFit\)break;/);
});

test('no diagnostics left in the picker', () => {
  assert.doesNotMatch(picker, /DBG62|__dbg\b|__s1\b/);
});

test('About states the rule in both languages', () => {
  assert.match(about, /Below 28 °C, a starter kept on the counter that will have passed its depletion point by the feed for the dough is not fed right away/);
  assert.match(about, /Sous 28 °C, un levain gardé sur le plan de travail qui aura dépassé son épuisement au rafraîchi pour la pâte n’est pas rafraîchi tout de suite/);
});

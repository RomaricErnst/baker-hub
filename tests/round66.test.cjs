// Round 66 (16 Dec 2026): one jar for two sourdough bakes (T2, Dana), the feed titles (owner wording), and a suggested
// bake that is the plan choosing it gives (O2, outside mobile review). Pure parts here; the solver is walked through the
// real picker in tests/roundtrip/one-jar.mjs and swept in CLAUDE.md (Round 66); the page in tests/mobile/round66.spec.cjs.
process.env.TZ = 'America/Denver';
require('./load-production.cjs');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const ss = require('../app/utils/sharedStarter.ts');
const sb = require('../app/utils/starterBuild.ts');
const gt = require('../app/utils/guideTitles.ts');
const av = require('../app/utils/scheduleAvailability.ts');
const bn = require('../app/utils/breadNames.ts');
const picker = fs.readFileSync(path.join(__dirname, '../app/components/SchedulePicker.tsx'), 'utf8');
const page = fs.readFileSync(path.join(__dirname, '../app/[locale]/page.tsx'), 'utf8');
const H = 3600000;
const at = (d, h, m = 0) => +new Date(2026, 11, d, h, m);
const now = at(21, 20);
// Dana's loaf: pre-mix feed Fri 7:30am (1:2:2), peak Fri 7:14pm, mix Fri 7:15pm; planned first.
const loafEvents = [
  { kind: 'intermediate_refresh', time: new Date(at(23, 22, 45)) }, { kind: 'intermediate_refresh', time: new Date(at(24, 18, 30)) },
  { kind: 'pre_mix', time: new Date(at(25, 7, 30)), bellPeakTime: new Date(1798251261780) }];
const loaf = { id: 'loaf', name: 'the loaf', feedAt: at(25, 7, 30), peakAt: 1798251261780, mixAt: at(25, 19, 15), ratio: 2, need: { mid: 85, max: 101 }, createdAt: 1, events: loafEvents,
  feeds: [{ at: at(23, 22, 45), ratio: 2 }, { at: at(24, 18, 30), ratio: 2 }, { at: at(25, 7, 30), ratio: 2 }] };

test('feed titles: every planned feed is "Feed the starter", the one before mixing "Final feed"; old titles still translate', () => {
  for (const kind of ['refresh', 'intermediate_refresh']) {
    assert.equal(sb.starterFeedRoleLabel(kind, false), 'Feed the starter');
    assert.equal(sb.starterFeedRoleLabel(kind, true), 'Rafraîchir le levain');
  }
  assert.equal(sb.starterFeedRoleLabel('pre_mix', false), 'Final feed');
  assert.equal(sb.starterFeedRoleLabel('pre_mix', true), 'Rafraîchi final');
  assert.equal(gt.translateGuideTitle('Final feed', 'fr'), 'Rafraîchi final');
  assert.equal(gt.translateGuideTitle('Rafraîchi final', 'en'), 'Final feed');
  assert.equal(gt.translateGuideTitle('Intermediate feed', 'fr'), 'Rafraîchi intermédiaire');
  assert.equal(gt.translateGuideTitle('Last feed before mixing', 'fr'), 'Rafraîchir avant le pétrissage');
  assert.doesNotMatch(picker, /'Last feed before mixing'|Intermediate feed/);
});

test('jar feeds: the other bakes\' pre-mix feeds still ahead; a mix in that feed\'s ready window shares it', () => {
  const feeds = ss.jarFeedsAhead([loaf], now);
  assert.deepEqual(feeds.map(f => [f.at, f.ratio, f.id]), [[loaf.feedAt, 2, 'loaf']]);
  assert.deepEqual(ss.jarFeedsAhead([loaf], at(25, 8)), [], 'a feed already done is not offered');
  assert.equal(ss.mixSharesJarFeed(at(25, 19), feeds[0]), true);
  assert.equal(ss.mixSharesJarFeed(at(25, 17), feeds[0]), true, 'up to the band before the peak');
  assert.equal(ss.mixSharesJarFeed(at(25, 21, 30), feeds[0]), false);
  assert.equal(ss.mixSharesJarFeed(at(26, 7), feeds[0]), false);
});

test('a shared feed at the very time of the other bake\'s: the bake planned first leads; both cards read one amount per feed', () => {
  const pizza = { id: 'a-pizza', name: 'the pizzas', feedAt: loaf.feedAt, peakAt: loaf.peakAt, mixAt: at(25, 19), ratio: 2, need: { mid: 110, max: 121 }, createdAt: 2 };
  const fromPizza = ss.sharedStarterFeedFor(pizza, [loaf], now), fromLoaf = ss.sharedStarterFeedFor(loaf, [pizza], now);
  assert.equal(fromPizza.leads, false, 'the pizza (planned second, id sorting first) follows');
  assert.equal(fromLoaf.leads, true);
  assert.deepEqual(fromPizza.leaderNeed, loaf.need, 'the jar\'s earlier feeds are sized by the loaf');
  assert.equal(fromPizza.build.total, fromLoaf.build.total);
  assert.match(ss.sharedFeedLine(fromPizza, false, g => `${g} g`), /^Feed 1:2:2 for both bakes · 300 g: 135 g for the loaf, 165 g for the pizzas$/);
});

test('handover: the jar follows the other bake until its mix, this plan after; else one quiet clash for the bake planned second', () => {
  // A pizza whose own levain feed comes after the loaf's mix, its feeds before it matching the loaf's within an hour.
  const own = { feeds: [{ at: at(23, 23), ratio: 2 }, { at: at(24, 18, 45), ratio: 2 }, { at: at(25, 8), ratio: 2 }, { at: at(25, 21, 30), ratio: 2 }], mixAt: at(26, 7), createdAt: 2 };
  const handover = ss.jarHandoverFor(own, [loaf], now);
  assert.deepEqual(handover, { otherId: 'loaf', until: loaf.mixAt });
  const events = [{ kind: 'last_fed', time: new Date(at(20, 20)) }, ...own.feeds.map((f, i) => ({ kind: i === 3 ? 'pre_mix' : 'intermediate_refresh', time: new Date(f.at) }))];
  const shown = ss.starterEventsWithHandover(events, handover, loafEvents);
  assert.deepEqual(shown.map(e => [e.kind, +e.time, !!e.jar]), [
    ['last_fed', at(20, 20), false], ['intermediate_refresh', at(23, 22, 45), true], ['intermediate_refresh', at(24, 18, 30), true],
    ['pre_mix', at(25, 7, 30), true], ['pre_mix', at(25, 21, 30), false]]);
  assert.equal(ss.jarHandoverFor({ ...own, createdAt: 0 }, [loaf], now), null, 'never on the bake planned first');
  assert.equal(ss.jarHandoverFor({ ...own, feeds: own.feeds.map((f, i) => i === 2 ? { ...f, at: at(25, 10) } : f) }, [loaf], now), null, 'its last feed 2.5 h off');
  // Dana before round 66: the pizza's own chain a day earlier (Tue/Wed/Thu), mixed Thu 7:15pm inside the loaf's jar span.
  const clash = ss.jarClashWith({ feeds: [at(22, 22, 45), at(23, 18, 30), at(24, 7, 30)], mixAt: at(24, 19, 15), createdAt: 2 }, [loaf], now);
  assert.deepEqual(clash, { name: 'the loaf', until: loaf.mixAt, feedAt: at(24, 7, 30) });
  assert.equal(ss.jarClashWith({ feeds: [at(25, 21, 30)], mixAt: at(26, 7), createdAt: 2 }, [loaf], now), null, 'after the loaf\'s mix: no clash');
  assert.equal(ss.jarClashWith({ feeds: [at(24, 7, 30)], mixAt: at(24, 19, 15), createdAt: 0 }, [loaf], now), null, 'the bake planned first says nothing');
  assert.match(page, /\$\{name\} uses this jar until \$\{until\}; this plan feeds it \$\{at\}\./);
});

test('the other bake\'s busy times by its own steps: long steps for their minutes on the quarter hour, quick touches free', () => {
  const steps = [{ id: 'autolyse', at: at(25, 18, 40), end: at(25, 18, 42) }, { id: 'mix', at: at(25, 19, 15), end: at(25, 19, 17) }, { id: 'mix-finish', at: at(25, 19, 47), end: at(25, 19, 51) },
    { id: 'fold-1', at: at(25, 20, 21) }, { id: 'cold-in', at: at(25, 23) }, { id: 'cold-out', at: at(26, 7) }, { id: 'divide', at: at(26, 7), end: at(26, 7, 15) }, { id: 'preheat', at: at(26, 9, 15) }, { id: 'bake', at: at(26, 10) }];
  const blocks = av.otherBakeHandsOnBlocks(steps, at(26, 10), at(26, 10, 45), 'Sourdough loaf · other bake', now);
  assert.deepEqual(blocks.map(b => [+b.from, +b.to]), [[at(25, 18, 30), at(25, 18, 45)], [at(25, 19, 15), at(25, 19, 30)], [at(25, 19, 45), at(25, 20)], [at(26, 7), at(26, 7, 15)], [at(26, 10), at(26, 10, 45)]]);
  assert.ok(blocks.every(b => av.isOtherBakeBlock(b)));
  // The page saves the steps with the plan and hands them, with the feed, to the planner (never to a bake without one).
  assert.match(page, /handsOn:schedule\.availabilityActions\.map/);
  assert.match(page, /const jarFeeds = yeastType==='sourdough' \? jarFeedsWithBusy\(\) : NO_JAR_FEEDS;/);
});

test('the planner prefers a shared feed only beside another sourdough bake, never over a pin, and keeps the night rule', () => {
  assert.match(picker, /if\(jarFeeds\.length&&planningMode==='last_fed'&&Object\.keys\(overrides\)\.length===0&&completedMixAt===undefined&&!execution&&!keptStarterPlan&&!holdStarterPct&&!replanRequested\)\{/);
  assert.match(picker, /&&c\.probe\.result\.starterEvents\.some\(e=>e\.kind==='pre_mix'&&\+e\.time===j\.at\)&&nightFrom\(c,j\.at,blocks\)<=limit;/);
  assert.match(picker, /jarFeeds = NO_JAR_FEEDS/);
});

test('O2: a suggested sourdough bake is searched as choosing it replans it (the lighter run-up)', () => {
  assert.match(picker, /const checked=found0\?\.valid\?yield\* lighterRunUpG\(found0,\{mix:null,feed:null,refresh:null\},candidateBlocks,false,bake,false\):found0;/);
  assert.match(picker, /return yield\* lighterRunUpG\(plan,pins,candidateBlocks,preserveStorage,candidateBake,holdRatio\);/);
});

test('names inside the shared line: "the loaf" for a bread without its own name', () => {
  assert.equal(bn.jarBakeName('pain_levain', 1, false, 'bread'), 'the loaf');
  assert.equal(bn.jarBakeName('pain_levain', 1, true, 'bread'), 'le pain');
  assert.equal(bn.jarBakeName('sourdough', 4, false, 'pizza'), 'the pizzas');
  assert.equal(bn.jarBakeName('baguette', 2, false, 'bread'), 'the baguettes');
  assert.equal(bn.jarBakeName('pain_campagne', 1, false, 'bread', 'Campagne'), 'Campagne', 'the baker\'s own name first');
});

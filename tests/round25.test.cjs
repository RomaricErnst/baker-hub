// Round 25 (29 Nov 2026): sourdough alternatives use the requested bake's levers. Priya: sourdough pizza, 26 °C, fridge
// starter, Fri 27 Nov 7pm → bake Sat 7:30pm, Nights 23:00–7:00. The engine pieces the Saturday 10:00pm suggestion
// rests on, and the search's contract in SchedulePicker. The search itself runs through the real picker in
// tests/roundtrip/alternatives.mjs (CI) and the phone spec tests/mobile/round25.spec.cjs.
process.env.TZ = 'Asia/Singapore';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {utils}=require('./load-production.cjs');
const {findAvailabilityConflicts,newNightHandsOn}=require('../app/utils/scheduleAvailability.ts');
const H=3600000;
const SG=s=>new Date(s+'+08:00');
const nights=[];
for(let d=27;d<=29;d++)nights.push({from:SG(`2026-11-${d}T23:00`),to:SG(`2026-11-${d+1}T07:00`),label:'Sleep night'});
const dough=(mix,bake,pct)=>utils.buildSchedule(SG(mix),SG(bake),nights,26,45,'hand','sourdough',4,1,true,pct==null?1:utils.starterBulkFactor(pct,26),undefined,'all');
const source=fs.readFileSync(path.join(__dirname,'../app/components/SchedulePicker.tsx'),'utf8');

test('Saturday 10:00pm: kneaded at 7:00am on waking with 30 % levain, every dough step clear of her night',()=>{
 const s=dough('2026-11-28T07:00','2026-11-28T22:00',30);
 assert.equal(+s.bakeStart,+SG('2026-11-28T22:00'));
 assert.deepEqual(findAvailabilityConflicts(s.availabilityActions,nights).map(c=>c.action.id),[]);
 assert.deepEqual(newNightHandsOn(s.availabilityActions.filter(a=>a.id!=='bake'),nights).map(a=>a.id),[],'no undeclared night step');
 // The raise shortens the warm bulk; it is the lever, not the time.
 const usual=dough('2026-11-28T07:00','2026-11-28T22:00',null);
 assert.ok(s.bulkFermHours<usual.bulkFermHours,`bulk ${s.bulkFermHours} < ${usual.bulkFermHours}`);
});

test('the raise is offered only with enough starter: a 1:2:2 build seeds 30 % from the jar a default bake keeps, a 1:1:1 does not',()=>{
 const pcts=utils.raisedStarterPcts(26);
 assert.ok(pcts.length&&pcts.every(p=>p>utils.referenceStarterPct(26)&&p<=utils.AUTO_STARTER_MAX_PCT));
 assert.ok(utils.raisedLevainFits(620,26,undefined,30,[2]),'30 % with a 1:2:2 build');
 assert.ok(!utils.raisedLevainFits(620,26,undefined,30,[1]),'not a single 1:1:1 build');
});

test('the search: default plan first at every bake, levers only before its suggestion, at most two, never a night step',()=>{
 const search=source.slice(source.indexOf('const targetSearch=useMemo('),source.indexOf('// Each cover action updates validation immediately.'));
 // The established search at each bake is unchanged: the default levain %, no ratio passes.
 assert.match(search,/yield\* searchStarterCandidateG\(\{mix:null,feed:null,refresh:null\},candidateBlocks,false,bake\);/); // round 56: in slices
 // The lever scan runs after it, only on bakes before its first suggestion, the requested day then the next.
 // Round 50 (2): the requested day's default plans first, then its levers, then the rest of the scan; the next day's
 // levers after it, only before the default search's first suggestion.
 assert.ok(search.indexOf("sameDayLever=yield* leverOnDay(0,found[0])")>search.indexOf("yield* scan('day')"),'same-day levers after its default plans');
 assert.ok(search.indexOf("yield* leverOnDay(1,first)")>search.indexOf('const plain='),'next-day levers after the default search');
 assert.match(search,/\(!first\|\|\+bake<\+first\.bake\)/);
 assert.match(search,/return first&&\+first\.bake!==\+lever\.bake\?\[lever,first\]:\[lever\];/);
 // Never a suggestion with an undeclared night step, the default search's included.
 assert.match(search,/checked\?\.valid&&!starterPlanNightSteps\(checked,candidateBlocks\)\.length/);
 // The "steps need someone" fallback too: never with a step in the night.
 assert.match(search,/if\(count&&!starterPlanNightSteps\(withRules,candidateBlocks\)\.length\)\{assisted=candidate;/);
 // The levers in the requested bake's order: the fallback passes at the default %, then the raise, smallest first,
 // only with canRaiseStarterPct (no baker-entered %), never while the % is held, stopped where the starter runs out.
 const fn=source.slice(source.indexOf('function* starterLeversAt('),source.indexOf('const [repairRevision,setRepairRevision]'));
 assert.ok(fn.indexOf('probe(baseFactor,false)')<fn.indexOf('for(const pct of raisedStarterPcts(kitchenTemp))'));
 // Round 53: past the raised levain (or where it does not apply) the last lever is the hot kitchen's same-day plan.
 assert.match(fn,/if\(!canRaiseStarterPct\|\|holdStarterPct\|\|!styleKey\|\|!candidateBlocks\.length\|\|planningMode!=='last_fed'\)\{yield;return yield\* sameDay\(\);\}/); // round 56: in slices
 assert.match(fn,/if\(!canRaiseStarterPct\(pct,ratios\)\)break;/);
 assert.match(fn,/yield\* searchStarterCandidateG\(pins,candidateBlocks,false,bake,true,holdRatio\)/); // round 56: in slices
});

test('one short line says what changed, in English and French',()=>{
 for(const s of ["isFr?`rafraîchi ${r}${when}`:`feed ${r}${when}`","isFr?'un peu plus de levain':'a little more levain'","' la veille au soir':h<12?' la veille au matin':' la veille'","' the evening before':h<12?' the morning before':' the day before'"])
  assert.ok(source.includes(s),s);
 // The sheet: the lever bake first, then the default one; the Custom list the same.
 // Round 143: also two when a soft dough's full rise comes before the nearest bake.
 // Round 26: the same list, with options giving the same plan made one.
 // Round 149: then the nearest earlier bake of the day.
 assert.match(source,/const sheetSuggestions=\[\.\.\.\(simpleSuggestion\?\(simpleSuggestion\.levers\|\|simpleSuggestion\.fullRise\?suggestedTargets\.slice\(0,2\):\[simpleSuggestion\]\):\[\]\),\.\.\.\(earlierTarget/);
 assert.match(source,/data-suggest-levers>\{leverLine\(candidate\)\}/);
 // Choosing it plans at the raised % it was found with.
 // Round 115: or at the bulk a cool kitchen's plan prefers (candidate.cool).
 assert.match(source,/probeBulkFactorRef\.current=candidate\.cool\?\.factor\?\?candidate\.levers\?\.factor\?\?/);
 assert.match(source,/if\(pct!==null\)onAutoStarterPctChange\?\.\(pct\);/);
});

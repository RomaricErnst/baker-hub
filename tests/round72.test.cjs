// Round 72 (17 Dec 2026): the outside reviewer's live walkthrough "recovery and reliability", owner-approved items 1–9.
const {test}=require('node:test'),a=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),Module=require('node:module');
const resolve=Module._resolveFilename;
Module._resolveFilename=function(r,...x){return resolve.call(this,r.startsWith('@/')?path.join(__dirname,'..',r.slice(2)):r,...x);};
const compile=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true},fileName:f}).outputText,f);
require.extensions['.ts']=compile;require.extensions['.tsx']=compile;
process.env.TZ='Asia/Singapore';
const utils=require('../app/utils.ts');
const sp=require('../app/components/SchedulePicker.tsx');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const page=read('app/[locale]/page.tsx'),guide=read('app/components/BakeGuide.tsx'),recipeOut=read('app/components/RecipeOutput.tsx'),shop=read('app/components/ToppingSelector.tsx');
const en=JSON.parse(read('messages/en.json')),fr=JSON.parse(read('messages/fr.json'));
const S=s=>new Date(Date.parse(s+'+08:00'));
// The reviewer's bake: Contemporary Neapolitan, 10 × 260 g, 18 °C, stand mixer (2 batches), room-temperature poolish,
// bake Thu 31 Dec 7:30pm, poolish Wed 30 Dec 7:00am, mix 4:30pm.
const win=sp.commercialPrefermentWindow('poolish',false,18,'contemporary',6);
const started=(now,mix,bake=S('2026-12-31T19:30'))=>{const real=Date.now;Date.now=()=>+now;try{return sp.validateConfirmedBake({prefermentFlourPct:30,doughMassG:2600,hydrationPct:70,flourTempC:18,
  execution:{method:'poolish',actualAt:+now,recordedAt:+now,inFridge:false,prefHours:(+mix-+now)/3600000,prefWindow:win,recipe:{}},start:mix,bake,blocks:[],kitchenTemp:18,fridgeTemp:6,
  styleKey:'contemporary',flourStrength:1,preheatMin:45,planLadder:'hot',mixerType:'stand',numItems:10,mixingBatches:2}).valid;}finally{Date.now=real;}};

test('1: the reviewer\'s start 14 days early cannot keep the plan nor move the mix: too early, nothing recorded first', () => {
  // (c): the poolish at the tap (Thu 17 Dec 10:30am) with the planned mix would ferment 318 h ("Poolish · 326 h 30").
  a.equal(started(S('2026-12-17T10:30'),S('2026-12-30T16:30')),false);
  // No mix within the poolish's own window keeps the 31 Dec bake.
  for(let h=win.min;h<=win.max;h+=0.25)a.equal(started(S('2026-12-17T10:30'),new Date(+S('2026-12-17T10:30')+h*3600000)),false,`${h} h`);
  // (a): started at 4:00am on the day, the poolish runs 12 h 30 (within 9.5–13 h) and the mix stays at 4:30pm.
  a.equal(started(S('2026-12-30T04:00'),S('2026-12-30T16:30')),true);
  // (b): started the evening before (10:00pm), the planned mix is outside the window, an earlier one is not.
  a.equal(started(S('2026-12-29T22:00'),S('2026-12-30T16:30')),false);
  a.ok([...Array(15).keys()].some(i=>started(S('2026-12-29T22:00'),new Date(+S('2026-12-30T07:30')+i*900000))));
  // A bake time starting now exists (the bake-time search's rules).
  a.equal(started(S('2026-12-17T10:30'),S('2026-12-17T20:15'),S('2026-12-18T08:30')),true);
});

test('1: "I\'m starting now" asks the page first; the three cases; Undo restores the bake as it was', () => {
  a.match(guide,/\{fr \? 'Je commence maintenant' : 'I’m starting now'\}/);
  a.match(guide,/if \(onStartNow\) \{ onStartNow\(\); return; \}/);
  a.match(page,/onStartNow=\{startNow\}/);
  // (a) the plan holds: recorded with the plan's amounts for that timing, said in the plan line.
  a.match(page,/if\(startNowValid\(at,startTime,eatTime\)\)\{recordStartNow\(at,startTime,eatTime\);return;\}/);
  a.match(page,/setChangeBase\(acceptedSnapRef\.current\);setPlanMoved\(\{from:\+startTime,to:\+start/);
  // (b) the revised plan first, (c) too early: Keep my plan / Find a bake time starting now; nothing recorded before.
  a.match(page,/setStartNowAsk\(\{kind:'revised',step:'preferment'/);
  a.match(page,/setStartNowAsk\(\{kind:'early',step:request\.kind,at,plannedAt:request\.plannedAt,find:findBakeStartingNow\(at\)\}\)/);
  a.match(page,/'Too early for this bake'/);a.match(page,/'Trop tôt pour cette fournée'/);
  a.match(page,/'Keep my plan'/);a.match(page,/'Find a bake time starting now'/);
  // Undo: the whole session before the tap, for the step that was recorded.
  a.match(page,/applySession\(kept\.session\);saveSession\(kept\.session\);/);
  a.match(page,/else if\(!mixExecution&&!undoStartNow\('preferment'\)\)/);
  a.match(page,/if\(undoStartNow\('mix'\)\)return;/);
  a.match(page,/if\(!done&&undoStartNow\('feed'\)\)return;/);
});

test('2: a shared final feed reads the same destination list in Preparation as on the Recipe; no "204 g for"', () => {
  a.doesNotMatch(guide,/shared\.line/);
  a.match(guide,/\{shared\?\.dests && <StarterDestinations dests=\{shared\.dests\}/);
  a.match(recipeOut,/<StarterDestinations dests=\{dests\} amount=\{jarAmount\}\/>/);
  a.doesNotMatch(page,/line:sharedFeedLine\(/);
  a.match(page,/`shared final feed · \$\{sharedFeedFlour\.flour\} g flour for both bakes, \$\{own\} g on this list`/);
  a.match(page,/`rafraîchi final commun · \$\{sharedFeedFlour\.flour\} g de farine pour les deux fournées, \$\{own\} g sur cette liste`/);
  const mc=require('../app/utils/maestroContext.ts');
  const ctx=mc.buildMaestroContext({recipe:{flour:500,salt:10,totalDough:900,wastePct:1.5,sourdough:{starterGramsMid:120}},schedule:null,styleKey:'pain_levain',numItems:2,hydration:72,kitchenTemp:22,prefermentType:'levain',locale:'en',
    sharedFeed:{total:408,dests:[{label:'9:00am loaves',grams:120},{label:'10:15am loaves',grams:120},{label:'Keep in the jar',grams:168}]}});
  a.match(ctx,/SHARED FINAL FEED \(one feed for two bakes\): 408 g made; it goes: 9:00am loaves 120 g, 10:15am loaves 120 g, Keep in the jar 168 g\./);
});

test('3: baking paper only if rated for the heat; bread: out after 5 min, never left in until the steam tray', () => {
  a.match(en.bakeGuide.bake.homeStandard.steps[0].note,/only paper rated for your oven’s heat/);
  a.match(en.bakeGuide.bake.homeStandard.watchFor.at(-1),/well-floured board or upside-down tray/); // round 124: the way without paper is in Tips
  a.match(fr.bakeGuide.bake.homeStandard.steps[0].note,/seulement un papier qui supporte la chaleur de votre four/);
  a.match(en.bakeGuide.bake.homeStandard.steps[4].note,/paper out, 1–2 min under the broiler\/grill/); // the grill only with the paper out (kept)
  const {leanBreadBake}=require('../app/utils/leanBreadBake.ts');
  for(const oven of ['standard_bread','home_oven_stone_bread']){
    const text=JSON.stringify(leanBreadBake('pain_campagne',800,oven,1).bake);
    a.match(text,/baking paper rated for this heat eases the transfer; slide it out quickly after 5 min and shut the door \(else go without\)/);
    a.match(text,/retirez-le vite après 5 min/);a.doesNotMatch(text,/with the steam tray|avec la lèchefrite/);
  }
  a.equal(en.bakeGuide.bake.stoneBread.steps[4].bold,'Remove steam tray — bake 20–25 min more');
  a.match(en.bakeGuide.bake.stoneBread.steps[2].note,/rated for this heat, slid out after 5 min/);
  a.match(read('app/components/pizzaParty/BakeTab.tsx'),/only paper rated for this heat; otherwise on a well-floured board/);
});

test('4: two mixer batches: the guide shows the engine\'s minutes (21 min, 4:43pm, the rise 4:51pm, folds 5:08pm and 5:21pm)', () => {
  const plan=utils.buildSchedule(S('2026-12-30T16:30'),S('2026-12-31T19:30'),[],18,45,'stand','contemporary',10,2,false,1,undefined,'off'/* round 132: the engine's own two stages */);
  a.equal(Math.round(plan.mixingDurationH*60),21);
  a.deepEqual(plan.batchMixWindows.map(w=>+w.start),[+S('2026-12-30T16:30'),+S('2026-12-30T16:43')]);
  a.equal(+plan.bulkFermStart,+S('2026-12-30T16:51'));
  const folds=plan.availabilityActions.filter(x=>x.id.startsWith('fold-')).map(x=>+x.at);
  a.deepEqual(folds,[+S('2026-12-30T17:08'),+S('2026-12-30T17:21')]);
  // Shown as they are (the quarter grid read 4:30pm · 15 min, rise 4:45pm, both folds 5:00pm).
  a.match(guide,/const batchTimes = \(schedule\.batchMixWindows\?\.length \?\? 0\) > 1;/);
  a.match(guide,/exactTime=\{batchTimes&&!showAutolyseStart\}/);a.match(guide,/exactTime=\{batchTimes\} noteClosedOnly/);
  a.match(guide,/formatClock\(new Date\(batchTimes \? f\.at : Math\.round\(f\.at \/ 900000\) \* 900000\), _fmtLocale\)/);
  a.match(guide,/if \(!exactTime\) duration = shownDuration/);
});

test('5: different pizzas over the count open the choice; the same pizza is trimmed; a dietary filter keeps the pick', () => {
  a.match(shop,/const removeExtra = \(\) => \{ if \(Object\.values\(qtys\)\.filter\(q => q > 0\)\.length > 1\) \{ setRemoveChoice\(true\); setSummarySheetOpen\(true\); \} else setAllQtys\(trimPicks\(qtys, numItems\)\); \};/);
  a.match(shop,/'Choose which pizza to remove'/);a.match(shop,/'Choisissez la pizza à retirer'/);
  a.match(shop,/'1 selected pizza doesn’t match this filter'/);a.match(shop,/'1 pizza choisie ne correspond pas à ce filtre'/);
  a.match(shop,/const setAllQtys = \(next: Qty\) => \{ setPickAnnounce\(''\);/);
  const party=read('app/components/PizzaParty.tsx');
  a.match(party,/setRemoveRequest\(Date\.now\(\)\); onTabChange\('pick'\);/);
});

test('6: Simple plans with the equipment the baker chose before; a fresh profile is unchanged', () => {
  a.match(page,/if \(key === 'simple'\) applySimpleCarry\(\);/);
  a.match(page,/function applySimpleCarry\(\) \{\n    const carry = lastCustomCarryRef\.current;\n    if \(!carry\) return;/);
  // The profile's oven keeps priority, and a choice made for this bake stays.
  a.match(page,/!profileFields\.has\('oven'\) && !\(ovenType && confirmed\('oven', ovenType\)\)/);
});

test('7: the pizza-oven pointer is the Recipe\'s quiet line (Simple, assumed oven); the guide has none', () => {
  // Round 105: the pointer is gone (the bake-time page states the oven, "Change" sets it in one tap).
  a.doesNotMatch(page,/ovenCustomizeHint|data-oven-customize/);
  a.match(page,/assumedOvenLine\(ovenType, fr\)/);
  a.doesNotMatch(guide,/data-oven-customize|ovenCustomize/);
});

test('8: the Recipe collapses the batches into one row; each batch\'s water parts add up to its own water', () => {
  a.match(recipeOut,/<details data-mix-batches/);a.match(recipeOut,/`Pétrir en \$\{effectiveBatches\} fois` : `Mix in \$\{effectiveBatches\} batches`/);
  a.match(recipeOut,/const batchReserve = reserve > 0 && finalMixWater > 0 \? Math\.min\(waterPerBatch, Math\.round\(reserve \* waterPerBatch \/ finalMixWater\)\) : 0;/);
  // 306 g and 305 g of a 611 g final water with 75 g held back: 268 + 38 and 268 + 37.
  const share=w=>Math.min(w,Math.round(75*w/611));
  a.deepEqual([306,305].map(w=>[w-share(w),share(w)]),[[268,38],[268,37]]);
  a.equal(share(306)+share(305),75);
  a.match(guide,/key: `water\$\{part \+ 1\}`/);
});

test('9: a later bake says when it is eaten: "Bake 10:15am · Slice ~2:00pm", a party\'s last pizza', () => {
  a.match(page,/servedAtFor\(slot\)\?`\$\{fr\?'Cuire':'Bake'\} \$\{at\(slot\)\} · \$\{servedAtFor\(slot\)\}`/);
  a.match(page,/`\$\{fr\?'tranches':'Slice'\} ~\$\{formatClock\(times\.slice,locale/); // round 112 (A2): the one slice-time function, `breadTimes`
  a.match(page,/`\$\{fr\?'dernière':'last'\} ~\$\{formatClock/);
  a.match(read('app/components/SchedulePicker.tsx'),/data-suggest-when data-suggest-served>\{isFr\?`Cuire \$\{simpleTimeLabel/);
});

test('1 (coordinator): "Find a bake time starting now" offers the requested hour on the earliest day it plans; else the earliest', () => {
  const {findBakeStartingNow}=require('../app/utils/startNow.ts');
  const av=require('../app/utils/scheduleAvailability.ts');
  const nights=acts=>{const n=av.newNightHandsOn(acts,[]);return {steps:n.length,wakeUps:n.filter(x=>av.isDeepNight(x)).length};};
  const plan=utils.buildSchedule(S('2026-12-30T16:30'),S('2026-12-31T19:30'),[],18,45,'stand','contemporary',10,2,false,1,undefined,'off'/* round 132: the engine's own two stages */);
  const allowed=nights(plan.availabilityActions); // the plan on screen: 3 steps after 22:00, no wake-up
  a.deepEqual(allowed,{steps:3,wakeUps:0});
  const find=now=>{const real=Date.now;Date.now=()=>+now;try{return findBakeStartingNow({at:+now,requestedBake:+S('2026-12-31T19:30'),doughMs:27*3600000,prefWindow:win,nights,allowedNights:allowed,budgetMs:60000,
    check:(mix,bake)=>{const r=sp.validateConfirmedBake({prefermentFlourPct:30,doughMassG:2600,hydrationPct:70,flourTempC:18,execution:{method:'poolish',actualAt:+now,recordedAt:+now,inFridge:false,prefHours:(+mix-+now)/3600000,prefWindow:win,recipe:{}},start:mix,bake,blocks:[],kitchenTemp:18,fridgeTemp:6,styleKey:'contemporary',flourStrength:1,preheatMin:45,planLadder:'hot',mixerType:'stand',numItems:10,mixingBatches:2});return {valid:r.valid,actions:r.schedule?.availabilityActions??[]};}});}finally{Date.now=real;}};
  // Poolish started Tue 29 Dec 7:00am: 7:30pm the next day plans like the bake on screen (same hour, same night steps).
  const tue=find(S('2026-12-29T07:00'));
  a.deepEqual([tue.sameHour,tue.bake,tue.mix],[true,+S('2026-12-30T19:30'),+S('2026-12-29T16:30')]);
  // The reviewer's tap (Thu 17 Dec 10:30): 7:30pm plans on no day without shaping in the night (Fri 7:30pm puts the take-out
  // and shaping at 1:45–2:15am), so the earliest bake that plans without a wake-up: Fri 18 Dec 10:30am.
  const thu=find(new Date(+S('2026-12-17T10:30')+6000));
  // Round 132: shaped before the night, 7:30pm the next day now plans.
  a.equal(thu.sameHour,true);a.equal(thu.bake,+S('2026-12-18T19:30'));
  a.match(page,/findBakeStartingNowAt\(\{at,requestedBake:\+eatTime/);
});

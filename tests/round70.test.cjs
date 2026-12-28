// Round 70 (16 Dec 2026): the outside review "Can I trust the next tap?" (BakerHub-Edge-Cases, 320 × 480), owner-approved
// items 1–10, and the owner's addition A/B (Preparation previews until its first step is due; the Recipe is the plan,
// Preparation the live guide).
const {test}=require('node:test'),a=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {utils}=require('./load-production.cjs');
process.env.TZ='UTC';
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const en=JSON.parse(read('messages/en.json')),fr=JSON.parse(read('messages/fr.json'));

test('1 (urgent): the home-oven pizza comes off its paper after 2 min; the grill never with paper', () => {
  const steps=en.bakeGuide.bake.homeStandard.steps,frSteps=fr.bakeGuide.bake.homeStandard.steps;
  a.match(steps[2].bold,/pull the paper out after 2 min/);
  a.match(frSteps[2].bold,/retirez le papier après 2 min/);
  a.match(steps[4].note,/paper out, 1–2 min under the broiler\/grill/);
  a.match(frSteps[4].note,/papier retiré, 1 à 2 min sous le gril/);
  a.doesNotMatch(JSON.stringify(en.bakeGuide.bake.homeStandard),/paper and all/);
  const tab=read('app/components/pizzaParty/BakeTab.tsx');
  a.doesNotMatch(tab,/paper and all|avec son papier\./);
  a.match(tab,/pull the paper out after 2 min, once the base has set/);
  // The cooking view's standard-oven lines name the grill only with the paper out.
  for (const m of tab.matchAll(/'[^']*(?:broil|sous le gril)[^']*'/g)) if (/STANDARD|upper-middle|médiane-haute/.test(m[0])) a.match(m[0],/paper out|papier retiré/);
  a.match(read('app/utils/maestroContext.ts'),/pulls the paper out after about 2 minutes[^']*Never suggest the grill\/broiler while the paper is in/);
});

test('1: bread on a hot tray or stone takes paper only as a transfer aid, then out; fougasse bakes on an oiled tray', () => {
  const {leanBreadBake}=require('../app/utils/leanBreadBake.ts');
  for (const oven of ['standard_bread','home_oven_stone_bread']) {
    const card=leanBreadBake('pain_campagne',800,oven,1);
    const text=JSON.stringify(card.bake);
    // Round 72 (3): the paper comes out after 5 min (parchment is rated about 220 °C), never with the steam tray at 20 min.
    a.match(text,/slide it out quickly after 5 min/);a.match(text,/retirez-le vite après 5 min/);a.doesNotMatch(text,/pull it out with the steam tray|retirez-le avec la lèchefrite/);
  }
  const pot=JSON.stringify(leanBreadBake('pain_campagne',800,'dutch_oven',1).bake);
  a.match(pot,/Remove the lid and the paper/);a.match(pot,/Retirez le couvercle et le papier/);
  const fougasse=JSON.stringify(leanBreadBake('fougasse',400,'standard_bread',1));
  a.match(fougasse,/Keep the fougasse on its oiled tray/);a.doesNotMatch(fougasse,/lined tray|releases from the paper/);
  a.match(JSON.stringify(leanBreadBake('fougasse',400,'home_oven_stone_bread',1).bake),/pull the paper out after 5 min/);
});

test('2: mixer batches take their kneading and a changeover each; one batch is unchanged', () => {
  const D=require('../app/data.ts');
  a.equal(D.mixWindowMinFor('stand','neapolitan',1),11);
  a.equal(D.mixWindowMinFor('stand','neapolitan',2),11+5+11);
  a.equal(D.mixWindowMinFor('hand','neapolitan',2),D.batchSlotMin('hand','neapolitan',2)*2,'hand halves need no changeover');
  const start=new Date('2026-12-18T16:30:00Z'),bake=new Date('2026-12-19T19:30:00Z');
  const two=utils.buildSchedule(start,bake,[],18,45,'stand','contemporary',10,2);
  // Two consecutive batches of 8 min: the rise starts once the second has finished (16:51), not at 16:45.
  a.equal(two.mixingDurationH*60,21);
  a.equal(+two.batchMixWindows[1].end,+two.bulkFermStart);
  a.ok(+two.bulkFermStart>=+new Date('2026-12-18T16:51:00Z'));
  for (const act of two.availabilityActions.filter(x=>/^fold/.test(x.id))) a.ok(+act.at>=+two.bulkFermStart,'no fold before the last batch is mixed');
  // The Recipe asks the baker to check the mixer, per batch; the guide gives the dough's cue before the minutes.
  a.equal(en.recipeOutput.largeBatchTotal,'Check your mixer’s limit · {n} × {weight}');
  a.equal(fr.recipeOutput.largeBatchTotal,'Vérifiez la limite de votre robot · {n} × {weight}');
  a.match(read('app/components/BakeGuide.tsx'),/until smooth and stretchy, about \$\{kneadMinFor\('stand',styleKey\)\} min/);
});

test('3: several pizzas from one oven read first and last out', () => {
  const page=read('app/[locale]/page.tsx');
  // Round 76 (owner): the Bake row's sub-line, "Pizzas out ~7:35–7:50pm" / « Pizzas prêtes vers 19h35–19h50 », shorter
  // where the column is narrow.
  a.match(page,/\[`Pizzas out ~\$\{range\}`,`Out ~\$\{range\}`\]/);
  a.match(page,/\[`Pizzas prêtes vers \$\{range\}`,`Prêtes vers \$\{range\}`,`Prêtes \$\{range\}`\]/);
  a.match(page,/const pizzaLastAt = pizzaEatAt&&eatTime&&pizzasBaked>1/);
});

test('4: a tray or stone takes two loaves together; a Dutch oven one at a time, with the second load and its slice time', () => {
  const L=require('../app/utils/leanBreadBake.ts'),O=require('../app/utils/ovenWindow.ts');
  a.equal(L.breadOvenLoads('pain_campagne','dutch_oven',2),2);
  a.equal(L.breadOvenLoads('pain_campagne','standard_bread',2),1);
  a.equal(L.breadOvenLoads('baguette','dutch_oven',2),1,'a baguette bakes on a tray');
  a.equal(L.nextLoadMinutes('pain_campagne',900,'dutch_oven',2),50+10);
  a.equal(L.nextLoadMinutes('pain_campagne',900,'standard_bread',2),null);
  a.equal(O.ovenBusyMinutes('bread','pain_campagne',2,'dutch_oven',900),60+50);
  a.equal(O.ovenBusyMinutes('bread','pain_campagne',2,'dutch_oven'),45,'without a weight, as before');
  a.equal(O.ovenBusyMinutes('bread','pain_campagne',2,'standard_bread',900),45);
  const tray=JSON.stringify(L.leanBreadBake('pain_campagne',900,'standard_bread',2).bake.en);
  a.match(tray,/Turn each loaf out/);a.match(tray,/Slide both loaves together onto the hot tray/);
  a.match(read('app/[locale]/page.tsx'),/`Ready to slice ~\$\{shown\} · last loaf ~\$\{l\}`/); // round 76 wording
});

test('5: the ready band names the starter\'s use time; the autolyse row says when the starter goes in', () => {
  const P=require('../app/utils/peakTime.ts');
  const band={from:+new Date(2026,11,26,15,50),to:+new Date(2026,11,26,18,20)};
  a.equal(P.readyLabel(P.readyHours(band),false),'ready ~4–6pm');
  const use=+new Date(2026,11,26,18,15);
  a.equal(P.readyLabel(P.readyHours(band,use),false),'ready ~4–6:15pm');
  a.equal(P.readyLabel(P.readyHours(band,use),true),'prêt ~16h–18h15');
  a.equal(P.readyLabel(P.readyHours(band,+new Date(2026,11,26,17,0)),false),'ready ~4–6pm','a use inside the hours changes nothing');
  a.match(read('app/[locale]/page.tsx'),/`Flour \+ water · \$\{formatClock\(roundToQuarter\(startTime\),locale\)\} starter`/);
  a.match(read('app/components/ScheduleKeyTimings.tsx'),/`Earliest \$\{formatPlanClock/);
});

test('6: a no-fit sourdough search keeps the next day as a fallback; other bakes collapse to one line', () => {
  const sp=read('app/components/SchedulePicker.tsx');
  a.match(sp,/sink\.nextDay=yield\* withCoolBulk\(\{start:checked\.probe\.start,bake:nextDay/);
  a.match(sp,/found\.length\?found\.slice\(0,3\):sink\.nextDay\?\[sink\.nextDay\]/);
  a.match(sp,/data-other-bakes-collapsed/);
  // Round 93 (owner's design): the line reads "1 other bake scheduled" and opens in place (tests/round93.test.cjs).
  a.match(sp,/`\$\{quiet\.length\} other bake\$\{many \? 's' : ''\} scheduled`/);
  a.match(read('app/[locale]/page.tsx'),/data-preview-clashes/);
});

test('A/B: Preparation is a preview until its first step is due; the Recipe\'s link says it is followed there', () => {
  const g=read('app/components/BakeGuide.tsx'),page=read('app/[locale]/page.tsx');
  a.match(g,/const guidePreview = !!phase && !!guideMark && !guideMark\.started && Number\.isFinite\(previewFirstAt\)/);
  // Round 71: the start always with its day (startDayClock), today included.
  a.match(g,/`Preview · starts \$\{start\}`/);a.match(g,/`Aperçu · début \$\{start\}`/);a.match(g,/const start = startDayClock\(/);
  a.match(g,/`Live · \$\{lead\}: \$\{target\.title\}/);a.match(g,/`En cours · \$\{lead\} : \$\{target\.title\}/);
  // Round 81, retired: the section footer of rounds 46–76 (the code this pinned) is gone; Preparation (round 78) and Baking & serving (round 81) are direct guides, their bar is ‹ Previous / Next ›. a.match(g,/'Next step ↓'/);a.match(g,/'Étape suivante ↓'/);
  a.match(g,/!preview && !planPreview && !batchCompletion && \(!held \|\| !!direct\) && !lateHere && \(action \?\? !passive\) && part !== 'wait' && lateAsk === null && !earlyAsk && \(\(\) =>/); // round 114: one control, placed by the page
  a.match(g,/\{!guidePreview && <input type="checkbox" checked=\{done\} onChange=\{\(\) => toggleFold/,'no fold ticks in preview');
  a.match(page,/oneLineCta\(`\$\{\(fr\?'Préparation':'Preparation'\)\} →`\)/); // round 76: the Recipe's own button
  // (8) before the oven's time, Baking & serving previews; the take-out says its time.
  a.match(g,/At \$\{formatPlanClock\(exit, _fmtLocale\)\}, take/);
  // Round 81, retired: Baking & serving's "Preview baking" button (round 70, 8) is gone; it is a direct guide whose first page is Preheat. a.match(g,/'Preview baking'/);
});

test('9: pizzas counted before the bake time do not end the bake; Finish bake or Undo say it', () => {
  const {BAKED_COUNTS_FROM_MS}=require('../app/utils/pizzaPicks.ts');
  a.equal(BAKED_COUNTS_FROM_MS,3600000);
  a.match(read('app/[locale]/page.tsx'),/if \(eatTime && Date\.now\(\) < \+eatTime - BAKED_COUNTS_FROM_MS\) return;/);
  const tab=read('app/components/pizzaParty/BakeTab.tsx');
  a.match(tab,/data-finish-bake/);a.match(tab,/data-undo-baked/);
});

test('10: shop amounts never under what the pizzas use; one pizza is singular; counts say their limit', () => {
  const {shopGrams}=require('../app/utils/shopAmount.ts');
  a.equal(shopGrams(160),175,'two 80 g tomato portions');
  a.equal(shopGrams(80),80);
  a.equal(shopGrams(202.5),225);
  a.ok([12,57,99,140,260,980,1234].every(x=>shopGrams(x)>=x));
  const cov=read('app/components/pizzaParty/SelectionCoverage.tsx');
  a.match(cov,/pizza\$\{planned===1\?'':'s'\} chosen/);a.match(cov,/'one dough ball'/); // round 114: "3 of 4 pizzas chosen"
  const q=read('app/components/PrototypeQuantityPicker.tsx');
  a.match(q,/`\$\{countMax\} max per bake`/);a.match(q,/data-count-hint/);
  a.match(read('app/components/ToppingSelector.tsx'),/data-fix-over-pick/);
  // Round 85 (owner A): the batch's water first, then the split ("306 g each · 268 g now + 38 g held").
  a.match(read('app/components/RecipeOutput.tsx'),/ · \$\{now\} now \+ \$\{held\} held`/);
  // Round 87 (owner C): "Fine for this plan: 9 h 30 poolish + 27 h dough" is gone (27 h was mix-to-bake, not fridge time);
  // the tag names the dough's own fridge hours (tests/round87.test.cjs).
  a.match(read('app/utils/durationEvidence.ts'),/`Estimated to hold this plan · fridge \$\{plan\}`/);
});

test('2: a longer batch mix never adds a night step where a plan without it exists (the plan starts earlier)', () => {
  const ts=require('typescript'),Module=require('node:module'),resolve=Module._resolveFilename;
  Module._resolveFilename=function(r,...x){return resolve.call(this,r.startsWith('@/')?path.join(__dirname,'..',r.slice(2)):r,...x);};
  const compile=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true},fileName:f}).outputText,f);
  require.extensions['.ts']=compile;require.extensions['.tsx']=compile;
  const sp=require('../app/components/SchedulePicker.tsx'),av=require('../app/utils/scheduleAvailability.ts');
  const now=Date.parse('2026-12-14T10:00:00Z'),bake=new Date(now+30*36e5);
  const nightSteps=batches=>{
    const ctx={now,styleKey:'pain_campagne',kitchenTemp:30,fridgeTemp:6,flourStrength:1,tang:'balanced',preheatMin:45,preheatExtraMin:0,planLadder:'all',mixerType:'stand',numItems:10,mixingBatches:batches,prefermentType:'none',poolishStorage:'auto',bigaStorage:'auto',prefOffsetH:0,prefInFridge:false,targetDoughTemp:24};
    const p=sp.automaticCommercialPlan(ctx,[],bake,{});
    const s=utils.buildSchedule(p.times.start,bake,[],30,45,'stand','pain_campagne',10,batches,false,1,undefined,'all');
    a.ok(!s.preparationInvalid);
    return av.newNightHandsOn((s.availabilityActions||[]).filter(x=>+x.at>=now),[]).length;
  };
  a.equal(nightSteps(1),0);
  a.equal(nightSteps(3),0);
});

test('A (owner, 16 Dec 22:58): the preview\'s first step offers Start now, recorded at the tap; nothing else ticks', () => {
  const g=read('app/components/BakeGuide.tsx');
  // Round 72 (1): the page judges the start first (onStartNow); the step's own record is its fallback.
  a.match(g,/planPreview && previewStart && !done && \(action \?\? !passive\) && <button type="button" data-preview-start onClick=\{\(\) => \{ if \(onStartNow\) \{ onStartNow\(\); return; \} const t = Date\.now\(\); if \(onDoneAt\) onDoneAt\(t\); else onDone\(\); \}\}/);
  a.match(g,/\.\.\.SECONDARY_CTA, width: 'auto', minHeight: 44/);
  a.match(g,/\{fr \? 'Je commence maintenant' : 'I’m starting now'\}/); // round 72 (1)
  a.match(g,/previewStart: s === previewFirstStep/);
  // Step done stays hidden in a preview.
  // Round 82: a wait shown as part of a page has no control (`part !== 'wait'`).
  a.match(g,/!preview && !planPreview && !batchCompletion && \(!held \|\| !!direct\) && !lateHere && \(action \?\? !passive\) && part !== 'wait' && lateAsk === null && !earlyAsk && \(\(\) =>/); // round 114: one control, placed by the page
});

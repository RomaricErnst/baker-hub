// Batch D (24 Dec 2026): round 106's science and bake-day advice, and leftovers. CLAUDE.md, "Batch D".
process.env.TZ='Asia/Singapore';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {utils}=require('./load-production.cjs');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const R=require('../app/utils/readinessSigns.ts'),M=require('../app/utils/maestroContext.ts');
const H=3600000;

test('A: New York balls take the time out of the fridge, by kitchen temperature; coldH and rtH unchanged',()=>{
  const src=read('app/utils.ts');
  a.match(src,/newyork:\s*\{ coldH: 24, rtH: 2, ballOutH24: 2 \}/);
  a.match(read('app/components/SchedulePicker.tsx'),/newyork:\s*\{ coldH: 24, rtH: 2, preferredColdH: 48, minColdH: 12, minTotalFermH: 8\s*\}/);
  // Longer in a cool kitchen, shorter in a hot one, never under an hour.
  const out=T=>utils.ballTimeOut('newyork',T).targetH;
  a.deepEqual([16,18,20,22,24,26,28,30,32,35].map(out),[2.75,2.5,2.25,2.25,2,2,1.75,1.75,1.5,1.5]);
  for(let T=14;T<=35;T++){const o=utils.ballTimeOut('newyork',T);a.ok(o.minH>=1&&o.minH<=o.targetH&&o.targetH<=o.maxH&&o.maxH<=utils.BALL_PROOF_MAX_H,`${T}`);}
  // The plan: 20 °C, a steel's 60 min preheat (persona 5: the balls were out 5 h 15): out 2 h 15 before the bake.
  const start=new Date('2026-12-12T16:00:00+08:00'),bake=new Date('2026-12-13T18:00:00+08:00');
  const s=utils.buildSchedule(start,bake,[],20,60,'hand','newyork',4,1,false,1,undefined,'all');
  a.equal((+s.bakeStart-+s.coldRetard2End)/H,2.25);
  // The yeast is the plan's own: more of it than the 5 h 15 plan called for (0.15 %), within the automatic bounds.
  const y=utils.calculateRecipe('newyork','home_oven_steel',4,320,20,'normal',s,6,'instant','simple','hand').yeast.pct;
  a.ok(y>0.15&&y<0.3,`IDY ${y}`);
  // The night rule of the ball time out holds for New York too: never more undeclared night steps than the generic plan.
  a.match(src,/return night\(plan\) > night\(main\) \? main : plan;/);
});

test('B: the single feed of a fridge starter states the readiness sign; other plans do not',()=>{
  const ev=(kind,h,extra={})=>({kind,time:new Date(Date.UTC(2026,11,10)+h*H),...extra});
  const single=[ev('last_fed',-190),ev('fridge_in',-190),ev('fridge_out',2),ev('pre_mix',3)];
  a.equal(R.singleFridgeFeed(single,'fridge'),single[3]);
  a.equal(R.singleFridgeFeed(single,'rt'),null,'a counter starter');
  a.equal(R.singleFridgeFeed([ev('last_fed',-190),ev('intermediate_refresh',1),ev('pre_mix',13)],'fridge'),null,'a revival feed before the build');
  a.equal(R.singleFridgeFeed([ev('last_fed',-190),ev('refresh',1)],'fridge'),null,'no build');
  a.equal(R.singleFridgeFeed([ev('last_fed',-190),ev('pre_mix',3,{jar:true})],'fridge'),null,'the other bake\'s jar feed');
  a.equal(R.singleFridgeFeed([ev('refresh',-300),ev('last_fed',-190),ev('pre_mix',3)],'fridge')?.kind,'pre_mix','feeds before the last recorded one do not count');
  a.equal(R.singleFridgeFeed(undefined,'fridge'),null);
  a.equal(R.singleFeedSign(false),'Ready when it has doubled and domes. Still flat at mixing time? Feed it once more and wait for the dome.');
  a.match(R.singleFeedSign(true),/^Prêt quand il a doublé et forme un dôme\. Encore plat à l’heure du pétrissage\u00a0\? Rafraîchissez-le une fois de plus/);
  a.doesNotMatch(R.singleFeedSign(true),/nourri|repas/i);
  // Net text: the sign replaces the pre-mix question, and is shorter.
  a.ok(R.singleFeedSign(false).length<'Has the starter risen and filled with bubbles? Check whether it is still rising, at its peak or already falling.'.length);
  const guide=read('app/components/BakeGuide.tsx');
  a.match(guide,/event === onlyFeed && !shared && !jarNeed \? \{bold: singleFeedSign\(l === 'fr'\), note: ''\}/);
  // The solver is untouched by this batch: its age answers end at "A week+", so no boundary separates a longer rest.
  a.match(read('app/components/SchedulePicker.tsx'),/\{ id: 'week',\s+en: 'A week\+',\s+fr: 'Une semaine\+' \},\n\s+\] as/);
});

test('C: the rise check, only for a levain dough shaped after the fridge with a cut bulk or a kitchen below 21 °C',()=>{
  a.equal(R.COOL_BULK_CHECK_C,21);
  const base={isSourdough:true,shapedAfterCold:true,kitchenTemp:24,bulkH:4.25,fullBulkH:4.25};
  a.equal(R.bulkRiseCheck(base),false,'a warm kitchen, the bulk run in full');
  a.equal(R.bulkRiseCheck({...base,kitchenTemp:20.5}),true,'below 21 °C');
  a.equal(R.bulkRiseCheck({...base,kitchenTemp:21}),false);
  a.equal(R.bulkRiseCheck({...base,bulkH:3.25,fullBulkH:5.3}),true,'cut short at bedtime');
  a.equal(R.bulkRiseCheck({...base,bulkH:4.2}),false,'a few minutes are not a cut');
  a.equal(R.bulkRiseCheck({...base,kitchenTemp:19,isSourdough:false}),false,'a yeast dough');
  a.equal(R.bulkRiseCheck({...base,kitchenTemp:19,shapedAfterCold:false}),false,'shaped before the cold');
  a.equal(R.bulkRiseCheck({...base,fullBulkH:undefined}),false);a.equal(R.bulkRiseCheck({...base,fullBulkH:undefined,kitchenTemp:19}),true);
  // Round 113: the line names a shaping time the plan holds (laterShapingAt; tests/round113-science.test.cjs).
  a.equal(R.bulkRiseCheckLine(false,'4:00pm'),'Not risen by about half? Leave it out and shape at 4:00pm.');
  a.match(R.bulkRiseCheckLine(true,'16h00'),/gonflé de moitié/);
  // The engine's bedtime retard is what the cut detects: persona 11 (20 °C, work and nights, bake Wed 8:30pm).
  const d=(day,h,m=0)=>new Date(2026,11,day,h,m);
  const blocks=[];for(const day of [14,15,16]){blocks.push({from:d(day,8,30),to:d(day,18,30),label:'Work · Weekdays'});blocks.push({from:d(day,23),to:d(day+1,7),label:'Sleep night'});}
  const s=utils.buildSchedule(d(15,19,15),d(16,20,30),blocks,20,45,'hand','pain_levain',1,1,true,1,undefined,'all');
  const full=utils.sourdoughBulkH('pain_levain',20);
  if(s.bulkFermHours+0.25<=full)a.equal(R.bulkRiseCheck({isSourdough:true,shapedAfterCold:true,kitchenTemp:24,bulkH:s.bulkFermHours,fullBulkH:full}),true);
  const guide=read('app/components/BakeGuide.tsx');
  a.match(guide,/const riseLater = bulkExit && bulkRiseCheck\(/);
  a.match(read('app/[locale]/page.tsx'),/starterLocation=\{starterLocation\} levainBulkFactor=\{levainBulkFactor\}/);
});

test('D: balls that wait: until when they stay good, and a staggered take-out when the bake runs past it',()=>{
  const exit=Date.parse('2026-12-19T17:15:00+08:00'),bake=exit+2.25*H;
  const maxH=utils.ballTimeOut('neapolitan',21).maxH;a.equal(maxH,3.25);
  // Four pizzas: the last is out well inside the limit.
  const few=R.waitingBalls({exit,bake,bakeEnd:bake+0.75*H,maxH});
  a.deepEqual(few,{useBy:exit+3.25*H,staggerMin:null});
  const clock=x=>`${x.getHours()}:${String(x.getMinutes()).padStart(2,'0')}`,dur=h=>`${Math.round(h*60)} min`;
  a.equal(R.waitingBallsLine(few,bake+0.75*H,clock,dur,false),'The balls stay good to stretch until 20:30.');
  a.equal(R.waitingBallsLine(few,bake+0.75*H,clock,dur,true),'Les pâtons restent bons à étaler jusqu’à 20:30.');
  // Persona 4: ten pizzas, 19:30 to 21:10, all out at 17:15 (3 h 55 for the last, over the 3 h 15 limit).
  const party=R.waitingBalls({exit,bake,bakeEnd:bake+(100/60)*H,maxH});
  a.equal(party.staggerMin,45);
  a.equal(R.waitingBallsLine(party,bake+(100/60)*H,clock,dur,false),'Your last pizza bakes around 21:10: take half the balls out now, the rest 45 min later.');
  // Round 110 (3.4): the guide gives the take-out's time, and the line names the rest by its clock time.
  a.equal(R.waitingBallsLine(party,bake+(100/60)*H,clock,dur,false,bake-2*H),`Your last pizza bakes around 21:10: take half the balls out, the rest at ${clock(new Date(bake-2*H+45*60000))}.`);
  a.equal(R.ballsRestAt(bake-2*H,45),bake-2*H+45*60000);
  a.match(R.waitingBallsLine(party,bake+(100/60)*H,clock,dur,true),/^Dernière pizza vers 21:10\u00a0: sortez la moitié des pâtons maintenant, le reste 45 min plus tard\.$/);
  // With the stagger the last ball is out the time out plus half the bake: inside the limit here.
  a.ok(2.25+100/60/2<=maxH);
  // A style without a ball time out has no line.
  a.equal(R.waitingBalls({exit,bake,bakeEnd:bake+3*H,maxH:utils.ballTimeOut('pizza_romana',21)?.maxH}),null);
});

test('D: dry yeast in spoons: one conversion, the ⅛ teaspoon grid, stated in About',()=>{
  const Y=require('../app/utils/yeastMeasure.ts');
  a.equal(Y.YEAST_G_PER_TSP,7/2.25);
  // Persona 1: 1.2 g and 1.3 g read two different spoons on two days; persona 5: 0.9 g read "≈ ¼ tsp" (13 % under).
  a.equal(Y.yeastSpoonMeasure(1.2,'instant','fr'),'≈ ⅜ c. à café');a.equal(Y.yeastSpoonMeasure(1.3,'instant','fr'),'≈ ⅜ c. à café');
  a.equal(Y.yeastSpoonMeasure(0.9,'instant','en'),'a heaped ¼ tsp');
  // Every spoon named is within 12 % of the dose unless it says scant or heaped.
  for(let g=0.35;g<=6;g+=0.05){const s=Y.yeastSpoonMeasure(g,'instant','en');a.ok(s,`${g}`);
    if(s.startsWith('≈')){const whole=Number((s.match(/≈ (\d)/)||[])[1]||0),glyph=(s.match(/[⅛¼⅜½⅝¾⅞]/)||[])[0],tsp=whole+(glyph?'⅛¼⅜½⅝¾⅞'.indexOf(glyph)+1:0)/8;a.ok(Math.abs(g/Y.YEAST_G_PER_TSP-tsp)<=tsp*0.12+1e-9,`${g} ${s}`);}}
  const about=read('app/[locale]/how-it-works/yeastModelSection.tsx');
  a.match(about,/\['Dry yeast in spoons', '3\.1 g per teaspoon', 'Published: King Arthur’s ingredient weight chart \(instant yeast, 2¼ teaspoons = 7 g\); shown to the nearest ⅛ teaspoon'\]/);
  a.match(about,/\['Levure sèche en cuillères', '3,1 g par cuillère à café'/);
  a.equal((7/2.25).toFixed(1),'3.1');
});

test('D: Ask reads who asks and the rise so far, and answers a missing ingredient inside this bake',()=>{
  const route=read('app/api/bake-coach/route.ts');
  a.match(route,/Never answer with a different recipe, style or dough/);a.match(route,/\$\{THIS_BAKE_RULES\}/);
  const start=new Date('2026-12-18T18:00:00+08:00'),bake=new Date('2026-12-19T19:30:00+08:00');
  const s=utils.buildSchedule(start,bake,[],22,45,'hand','neapolitan',4,1,false,1,undefined,'all');
  const at=h=>new Date(+start+h*H);
  a.match(M.maestroRiseSoFar(s,at(-2),'en'),/^the dough is not mixed yet; the mix is planned /);
  const early=M.maestroRiseSoFar(s,at(1.5),'en');
  a.match(early,/^mixed \d+ min ago|^mixed 1 h/);a.match(early,/in its bulk rise \(before shaping\), at room temperature/);
  const cold=M.maestroRiseSoFar(s,at(12),'en');
  a.match(cold,/by the plan the dough is now shaped, in the fridge, since \d+:\d\d[ap]m \(\d+ h(?: \d+ min)? so far, of \d+ h/);
  a.match(M.maestroRiseSoFar(s,at(12),'fr'),/since \d+h\d\d /);
  a.match(M.maestroRiseSoFar(s,new Date(+bake+H),'en'),/^the bake time has come/);
  a.equal(M.maestroRiseSoFar(null,at(1),'en'),null);
  const r=utils.calculateRecipe('neapolitan','home_oven_standard',4,260,22,'normal',s,6,'instant','simple','hand');
  const ctx=M.buildMaestroContext({recipe:r,schedule:s,styleKey:'neapolitan',numItems:4,hydration:r.hydration,kitchenTemp:22,now:at(12),mode:'simple'});
  a.match(ctx,/RISE SO FAR \(the plan's clock at the moment of the question, not something seen\): mixed /);
  a.match(ctx,/BAKER: follows the plan as the app gave it/);
  // Without the moment of the question (Pizza Party's box) the context is as before.
  const plain=M.buildMaestroContext({recipe:r,schedule:s,styleKey:'neapolitan',numItems:4,hydration:r.hydration,kitchenTemp:22});
  a.doesNotMatch(plain,/RISE SO FAR|BAKER:/);
  // The slow-after-the-fridge answer: King Arthur's one or two feedings, doubling within 6 to 8 hours.
  const faq=require('../app/lib/guideFaq.ts').GUIDE_FAQ.starter.at(-1);
  a.match(faq.a.en,/once or twice at room temperature.*doubles within 6 to 8 hours/);a.match(faq.a.fr,/Rafraîchissez-le une ou deux fois/);
});

test('E: the salt row, the rebake button and the fillings\' temperatures',()=>{
  const shop=read('app/lib/doughShopping.ts');
  a.match(shop,/name: fr \? 'Sel fin' : 'Table salt'/);
  const journal=read('app/components/BakeJournal.tsx');
  a.match(journal,/data-journal-rebake style=\{NEXT_CTA\} onClick=\{rebake\} aria-label=\{t\('rebake', \{ date: nextWeekLabel \}\)/);
  const RT=require('../app/utils/readerText.ts');
  a.equal(RT.readerText('Bake at 180°C for about 10–15 minutes. Keep at 4°C or below.','en','imperial'),'Bake at 355°F for about 10–15 minutes. Keep at 39°F or below.');
  a.equal(RT.readerText('Bake at 180°C.','en','metric'),'Bake at 180°C.');
  a.equal(RT.readerText('Enfournez à 180 °C.','fr','imperial'),'Enfournez à 180 °C.');
  a.equal((read('app/components/SandwichParty.tsx').match(/\{instruction\(step\.instruction\)\}/g)||[]).length,3);
  // The phone suite's shared default: its readers shop where their language says (one place, the config).
  const cfg=read('playwright.mobile.config.cjs');
  a.match(cfg,/function shopWhereTheLanguageSays\(\)/);a.match(cfg,/'\*\*\/batchD\.spec\.cjs'/);
});

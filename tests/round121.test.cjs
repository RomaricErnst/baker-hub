// Round 121, 28 Dec 2026: faults found by the sixth run of the eight bakers. CLAUDE.md, "Round 121".
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const prod=require('./load-production.cjs');
const ts=require('typescript');
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,filename);
require.extensions['.tsx']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true,jsx:ts.JsxEmit.ReactJSX}}).outputText,filename);
const Module=require('node:module'),resolve=Module._resolveFilename;
Module._resolveFilename=function(request,...args){return resolve.call(this,(n=>n.endsWith('/auditedPizzaRecipes')?n+'.ts':n)(request.startsWith('@/')?path.join(__dirname,'..',request.slice(2)):request),...args);};
const L=require('../app/utils/bakeLine.ts'),{stripSegments}=require('../app/components/BakeLine.tsx'),S=require('../app/utils/servingTime.ts');
const {flourTolerance,FLOUR_DATA}=require('../app/data.ts'),{toppingMultiplier}=require('../app/lib/toppingDatabase.ts');
const t=s=>new Date('2026-12-19T'+s+':00+08:00'),words=(m,l)=>stripSegments(m,l).map(s=>s.label.replace(/\s/g,' '));

test('1: a stronger flour never gets less tolerance than a weaker one because its W is an estimate',()=>{
  const bread=flourTolerance('bread',260,'typical'),lancelot=flourTolerance('bread',310,'typical'),ap=flourTolerance('allpurpose',200,'typical'),zero=flourTolerance('pizza00',200,'typical');
  a.equal(bread,1);a.equal(lancelot,1);a.equal(ap,0.9);a.equal(zero,1);a.ok(ap<bread&&bread>=zero);
  for(const k of ['manitoba','strong00','rye','wholemeal','semolina'])a.equal(flourTolerance(k,400,'typical'),FLOUR_DATA[k].fermTolerance,k);
  a.equal(flourTolerance('bread',260,'manual'),1.04,'a stated W is read as before');
});

test('2: a drizzle is one drizzle on any size; grams still follow the New York area',()=>{
  a.equal(toppingMultiplier({qtyPerPizza:{amount:1,unit:'drizzle'}},'newyork'),1);
  a.ok(toppingMultiplier({qtyPerPizza:{amount:80,unit:'g'}},'newyork')>1.3);
});

test('3: a long mix is its own stretch: the strip adds up from the start to the oven',()=>{
  const model=L.buildBakeLine({locale:'en',start:t('11:45'),startKey:'mix',startLabel:'Start Dough',steps:[{key:'divide',at:t('16:15'),label:'Shape'},{key:'preheat',at:t('19:00'),label:'Preheat'}],
    bakeAt:t('20:00'),bakeEnd:t('20:50'),actions:[{id:'autolyse',at:t('11:45')},{id:'mix',at:t('12:15')},{id:'mix-finish',at:t('12:35'),end:t('12:45')},{id:'divide',at:t('16:15')}]});
  a.deepEqual(words(model,'en').slice(0,2),['Mixing 1 h','Bulk 3 h 30']);a.deepEqual(words(model,'fr').slice(0,2),['Pétrissage 1 h','Pointage 3 h 30']);
  const segs=stripSegments(model,'en');for(let i=1;i<segs.length;i++)a.equal(segs[i].from,segs[i-1].to);
});

test('4: a loaf is out when its bake step says, on the 5-minute grid',()=>{
  const x=S.breadTimes('pain_levain',900,t('11:00')),cook=S.breadCookMinutes('pain_levain',900);
  a.ok(+x.out-+t('11:00')-cook*60000<300000&&+x.out>=+t('11:00')+cook*60000);
});

test('5: the levain build is the plan\'s own final feed',()=>{
  const {finalFeedRatio}=require('../app/utils/starterBuild.ts'),e=(kind,time,feedingRatio)=>({kind,time:t(time),feedingRatio});
  const events=[e('refresh','08:00',1),e('pre_mix','12:00',4),e('fridge_in','13:00'),e('pre_mix','20:00',2)];
  a.equal(finalFeedRatio(events,t('18:00')),4);a.equal(finalFeedRatio([e('last_fed','08:00',1)],t('18:00')),undefined);a.equal(finalFeedRatio(null),undefined);
});

test('6: a chilled bulk shaped late came out when it was shaped',()=>{
  const {withRecordedShaping}=require('../app/utils/lateShaping.ts');
  const plan={divideBallTime:t('07:00'),coldRetard1End:t('07:00'),coldRetard2Start:t('07:15'),coldRetard2End:t('17:45'),bakeStart:t('20:00'),finalProofStart:t('18:30'),totalColdHours:18,totalRTHours:4,
    availabilityActions:[{id:'cold-out',at:t('07:00')},{id:'divide',at:t('07:00'),end:t('07:15')},{id:'cold-in-2',at:t('07:15')},{id:'cold-out-2',at:t('17:45')}]};
  const {plan:p}=withRecordedShaping(plan,{shaped:+t('08:10'),chilled:+t('08:10')},{heq:()=>1,minOutH:1,maxOutH:4,busy:()=>false});
  a.deepEqual(p.availabilityActions.map(x=>[x.id,+x.at]),[['cold-out',+t('08:10')],['divide',+t('08:10')],['cold-in-2',+t('08:10')],['cold-out-2',+t('17:45')]]);
});

test('7: late take-outs and overnight levain: what the pages say',()=>{
  const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),guide=read('app/components/BakeGuide.tsx');
  a.match(guide,/data-balls-out onClick=\{\(\) => yes\(\)\}/);a.match(guide,/yes\(true\); if \(onMoveBake/);
  a.match(read('app/utils/lateShaping.ts'),/at - exit > RECORDED_ON_PLAN_MS && at < \+plan\.bakeStart \? at : null/); // round 152: one reader, the strip's too
  a.match(read('app/components/SchedulePicker.tsx'),/levers\.pct!==null&&kitchenTemp>OVERNIGHT_RISE_MAX_C/);
});

test('8: baking paper is on the list where the tray bakes round pizzas; a US reader buys parchment paper',()=>{
  const page=fs.readFileSync(path.join(__dirname,'..','app/[locale]/page.tsx'),'utf8');
  a.match(page,/\(!ovenType \|\| ovenType === 'home_oven_standard'\) && styleKey !== 'pan' && styleKey !== 'roman'\) \{ const n/);
  const {usEnglish}=require('../app/utils/units.ts');a.equal(usEnglish('Baking paper','en',true),'Parchment paper');a.equal(usEnglish('Baking paper','en',false),'Baking paper');
});

test('9: the list holds the ice of the water line and the peel\'s semolina; Home counts what is baked',()=>{
  const page=fs.readFileSync(path.join(__dirname,'..','app/[locale]/page.tsx'),'utf8');
  a.match(page,/if \(iceG > 0\) items\.push\(\{ tickKey: 'dough_ice'/);a.match(page,/\{id:'ice', name:fr\?'Glaçons':'Ice cubes', grams:doughIceG\(cr\)\}/);
  a.match(page,/ovenType === 'home_oven_steel' \|\| ovenType === 'pizza_oven'\) && styleKey !== 'pan'/);
  a.match(page,/if \(baked > 0 && baked < of && row\.entry\.eatTime != null && row\.entry\.eatTime <= now\) count = bakedCountLabel/);
});

test('round 155 (Sam): no "Shaped 3 min" stretch on the bake line',()=>{
  const row=(k,at)=>({keys:[k],at:+t(at),label:k}),model={mixEnd:+t('11:20'),shapeEnd:+t('13:27'),spells:[{kind:'room',from:+t('11:00'),to:+t('13:30')},{kind:'fridge',from:+t('13:30'),to:+t('18:00')},{kind:'out',from:+t('18:00'),to:+t('20:00')}],rows:[row('divide','13:00'),{...row('bake','20:00'),bake:true}]};
  a.ok(!stripSegments(model,'en').some(s=>/^Shaped/.test(s.label)));
});

// Round 145 (1 Jan 2027). Engine, each approved by the owner that day: a shaped loaf or tray back in the fridge under 115 % of
// its rise; the one measured kneading heat (Neapolitan, stand mixer, 6 °C); 30 minutes to divide and shape the country and
// sourdough loaves; a richer pain viennois.
process.env.TZ='Asia/Bangkok';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {utils}=require('./load-production.cjs');
const C=require('../app/utils/chillBack.ts'),{lineSpells}=require('../app/utils/bakeLine.ts');
const H=3600000,D=(d,h)=>new Date(2027,0,d,Math.floor(h),(h%1)*60);
const loaf=(o)=>C.chillBack({from:+D(5,14),startC:24,plannedBake:+D(5,16.5),planned:[],kitchenTemp:24,fridgeTemp:6,massG:900,hydrationPct:65,now:+D(5,14),bake:+D(5,19),...o});

test('a loaf just shaped can wait in the fridge; half risen, or in a hot kitchen for long, it cannot',()=>{
  const just=loaf({});a.ok(just&&just.share<=1.15&&just.share>0.95,JSON.stringify(just));
  a.equal(loaf({now:+D(5,15.25),bake:+D(5,21.5)}),null,'half risen, five hours later');
  a.equal(loaf({kitchenTemp:31,startC:31,plannedBake:+D(5,15.5),now:+D(5,15),bake:+D(5,19)}),null,'31 °C');
});
test('never over sixteen hours, under one, before the shaping, for an earlier bake, nor while the plan has it in the fridge',()=>{
  a.equal(loaf({bake:+D(6,12)}),null);
  a.equal(loaf({bake:+D(5,16.75),now:+D(5,16)}),null);
  a.equal(loaf({now:+D(5,13)}),null);a.equal(loaf({bake:+D(5,16)}),null);
  a.equal(loaf({planned:[{from:+D(5,13.9),to:+D(5,15)}]}),null);
});
test('the limit is the share itself, for any size, kitchen and hour',()=>{
  let some=0;
  for(const T of [18,22,26,30])for(const g of [300,900,1400])for(const done of [0,.5,1,2])for(const later of [1,2,4,8]){
    const o={kitchenTemp:T,startC:T,massG:g,now:+D(5,14+done),bake:+D(5,16.5)+later*H},r=loaf(o);
    if(r){some++;a.ok(r.share<=C.CHILL_BACK_MAX_SHARE+1e-9);a.ok(r.chill.to-r.chill.from>=H);}
  }
  a.ok(some>20,String(some));
});
test('the plan keeps every step done, moves the oven and counts the fridge',()=>{
  const mix=D(5,10),bake=D(5,16.5),later=D(5,19),plan=utils.buildSchedule(mix,bake,[],24,30,'hand','focaccia',1,1,false,1,undefined,'all');
  const chill={from:+D(5,14),to:+D(5,18.5)},s=utils.buildSchedule(mix,later,[],24,30,'hand','focaccia',1,1,false,1,{rtScale:1,held:{bake:+bake},chill},'all');
  a.equal(+s.bakeStart,+later);a.equal(+s.divideBallTime,+plan.divideBallTime);a.equal(s.totalColdHours,plan.totalColdHours+4.5);
  a.deepEqual(s.chill,chill);a.equal(+s.preheatStart-+plan.preheatStart,2.5*H);
  const acts=C.withChillActions(s),spells=lineSpells({actions:acts,bakeAt:later,bakeEnd:null,preferment:null,locale:'en'});
  a.ok(spells.some(x=>x.kind==='fridge'&&x.from===chill.from&&x.to===chill.to));a.equal(C.withChillActions(plan),plan.availabilityActions);
});
test('never a dead end: too late even for the fridge says what to do',()=>{
  const src=fs.readFileSync(path.join(__dirname,'..','app/[locale]/page.tsx'),'utf8');
  a.match(src,/Too late for this dough, even in the fridge\. Bake as planned and warm it for the meal\./);
});
test('kneading heat: the measured value where the book gives one, the rate everywhere else',()=>{
  a.equal(utils.mixerFrictionRiseC('stand','neapolitan'),6);
  for(const s of ['contemporary','sourdough','newyork','baguette','pain_campagne',undefined])a.ok(Math.abs(utils.mixerFrictionRiseC('stand',s)-4.8)<1e-9,String(s));
  a.ok(Math.abs(utils.mixerFrictionRiseC('hand','neapolitan')-1.6)<1e-9);a.ok(Math.abs(utils.mixerFrictionRiseC('spiral','neapolitan')-7.7)<1e-9);
});
test('country and sourdough loaves: 30 minutes, never at a cost',()=>{
  const nights=[4,5,6].map(d=>({from:D(d,23),to:D(d+1,7),label:'Sleep night'}));let long=0,kept=0;
  for(const st of ['pain_campagne','pain_levain','pain_complet','pain_au_seigle'])for(const T of [18,22,26,30])for(const w of [8,14,20,28])for(const b of [[],nights]){
    const bake=D(6,12),args=[new Date(+bake-w*H),bake,b,T,45,'hand',st,2,1,st==='pain_levain',1,undefined,'all'],s=utils.buildSchedule(...args),u=utils.withUsualShaping(()=>utils.buildSchedule(...args));
    if(s.divisionMinutes===30)long++;else kept++;
    a.ok((s.availabilityConflicts?.length??0)<=(u.availabilityConflicts?.length??0));a.equal(!!s.coldRetard2Start,!!u.coldRetard2Start);
  }
  a.ok(long>kept,`${long} ${kept}`);
});
test('pain viennois: butter 15, sugar 8, salt 1.8, milk 60',()=>{
  const {ENRICHED_FORMULAS:F}=require('../app/utils/enrichedFormulas.ts'),v=F.pain_viennois;
  a.deepEqual([v.butter,v.sugar,v.salt,v.milk,v.eggs,v.water],[15,8,1.8,60,0,0]);
});

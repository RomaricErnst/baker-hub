// Round 151 (2 Jan 2027, owner): a biga's yeast is part of the dough's total; a dough mixed late or early keeps its bake by
// ending its first rise in the fridge as the busy time starts, once half of it has run.
process.env.TZ='UTC';
const {test}=require('node:test'),a=require('node:assert/strict');
const {utils:u,data:d}=require('./load-production.cjs');
const {recipeStages}=require('../app/utils/recipeStages.ts'),{recipeYeastTotal}=require('../app/utils/prefermentDose.ts');
const H=3600000,start=new Date('2026-12-09T08:00Z');
const recipe=(hours,T,pref,pct,extra={})=>{const s=u.buildSchedule(start,new Date(+start+hours*H),[],T,45,'hand','neapolitan',4,1,false);
  return u.calculateRecipe('neapolitan','home_oven_standard',4,260,T,'normal',s,6,'fresh','custom','hand',undefined,undefined,undefined,undefined,pref,undefined,pct,undefined,undefined,undefined,0,true,undefined,pref==='poolish'?18:48,undefined,undefined,undefined,extra.total,undefined,extra.biga);};
test('a biga dough holds the yeast of the same direct dough, the biga’s included',()=>{
  for(const h of [8,24,30,48])for(const T of [18,22,27])for(const pct of [20,35,50,60]){
    const direct=recipe(h,T,'none').yeast.convertedPct,r=recipe(h,T,'biga',pct),p=r.preferment,total=recipeYeastTotal(r)/r.flour*100,own=p.prefYeastGrams/r.flour*100;
    if(own>=direct*.9){a.equal(p.finalYeastGrams,0,`${h} h ${T} °C ${pct} %`);a.ok(!recipeStages(r).find(s=>s.key==='final').rows.some(x=>x.kind==='yeast'),'no 0 g row');}
    else{a.ok(Math.abs(total-direct)<.003,`${h} h ${T} °C ${pct} %: ${total} against ${direct}`);a.ok(p.finalYeastGrams>0);}
  }
});
test('a poolish keeps its rule; a biga already made keeps its yeast and the final dough takes the rest',()=>{
  const p=recipe(24,22,'poolish',30);a.ok(Math.abs(p.preferment.finalYeastGramsIDY-p.yeast.grams)<1e-9);
  const r=recipe(24,22,'biga',40),made={prefYeastGrams:r.preferment.prefYeastGrams*1.3,prefYeastGramsIDY:r.preferment.prefYeastGramsIDY*1.3};
  const k=d.withMadeYeast(r.preferment,made,'biga',r.yeast);
  a.equal(k.prefYeastGrams,made.prefYeastGrams);a.ok(Math.abs(k.prefYeastGrams+k.finalYeastGrams-r.yeast.convertedGrams)<1e-9);
  a.equal(d.withMadeYeast(p.preferment,made,'poolish',p.yeast).finalYeastGrams,p.preferment.finalYeastGrams);
});
const at=(day,h)=>new Date(Date.parse('2026-12-11T00:00Z')+day*24*H+h*H);
const sleep=[{from:at(0,23),to:at(1,7),label:'Friday night'}],clashes=p=>p.availabilityConflicts?.length??0;
const plan=(style,mix,bake,T,shape,blocks=sleep,n=4)=>u.buildSchedule(at(0,mix),at(1,bake),blocks,T,30,'hand',style,n,1,d.isLevainStyle(style),1,shape,'all');
test('a brioche mixed 30 minutes late goes in the fridge at bedtime, same bake (Amélie)',()=>{
  const was=plan('brioche',20.75,12.75,20,undefined,sleep,1),late=plan('brioche',21.25,12.75,20,undefined,sleep,1),bed=plan('brioche',21.25,12.75,20,u.bedShape(undefined),sleep,1);
  a.equal(clashes(was),0);a.ok(clashes(late)>0);a.equal(clashes(bed),0);
  a.equal(+bed.bakeStart,+at(1,12.75));a.ok(bed.bulkFermHours>=.75&&bed.bulkFermHours>=late.bulkFermHours/2);
});
test('a sourdough mixed early is not shaped in the night (Camille)',()=>{
  let seen=0;for(const T of [18,20,22])for(const mix of [17,17.5,18,18.5,19]){const p=plan('pain_levain',mix,11,T);if(!clashes(p))continue;const b=plan('pain_levain',mix,11,T,u.bedShape(undefined));if(clashes(b))continue;seen++;
    a.equal(+b.coldRetardStart,+at(0,23));a.ok(b.bulkFermHours>=p.bulkFermHours/2-.01);a.ok(+b.divideBallTime>=+at(1,7));}
  a.ok(seen>2);
});
test('only the busy times ask for it: without one, or without a clash, the plan is the same',()=>{
  for(const style of ['brioche','newyork','pain_levain','focaccia','neapolitan'])for(const mix of [17,19,21])for(const T of [20,26]){
    a.deepEqual(plan(style,mix,13,T,u.bedShape(undefined),[]),plan(style,mix,13,T,undefined,[]));
    const p=plan(style,mix,13,T);if(!clashes(p))a.deepEqual(plan(style,mix,13,T,u.bedShape(undefined)),p);
  }
});

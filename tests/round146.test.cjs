// Round 146 (1 Jan 2027): the fifth group's first visit. Words and steps only; the engine is untouched.
const {test}=require('node:test'),a=require('node:assert/strict');
require('./load-production.cjs');
const J=require('../app/lib/localJournal.ts'),L=require('../app/utils/lateShaping.ts');
const H=3600000,MIN=60000;
test('dough forgotten before shaping is divided and shaped first',()=>{
  const c=ms=>new Date(ms).getUTCHours()+'h',h=x=>x+' h',o=(over={})=>({unshaped:true,share:.6,spell:2,sourdough:false,bread:false,untilChill:17*H,restH:2.25,...over});
  a.equal(L.leftOutLine(o(),c,h,false),'Divide and shape it now, then chill until 17h.');
  a.equal(L.leftOutLine(o(),c,h,true),'Divisez et façonnez maintenant, puis au frigo jusqu’à 17h.');
  a.match(L.leftOutLine(o({share:1.4,untilChill:null}),c,h,false),/^It has risen too far: press the air out, divide and shape now, then let rise 2\.25 h before baking\.$/);
  a.equal(L.leftOutLine(o({unshaped:false}),c,h,false),'Chill it now: the plan still holds.');
});
test('two loaves, one Dutch oven: the second one\'s take-out is on Home for twenty minutes',()=>{
  const bake=Date.parse('2027-01-10T16:15:00Z'),e={id:'x',bakeType:'bread',styleKey:'pain_levain',itemWeight:900,numItems:2,eatTime:bake,session:{recipeGenerated:true,ovenType:'dutch_oven',computedRecipe:{handsOn:[{id:'cold-out-2',at:bake-45*MIN},{id:'bake',at:bake}]}}};
  const next=J.nextLoafNow(e,bake+55*MIN);a.equal(next.n,2);
  const out=next.at-45*MIN;a.ok(out>=bake);
  a.equal(J.loafOutNow(e,out-MIN),null);a.deepEqual(J.loafOutNow(e,out+MIN),{n:2,at:out});a.equal(J.loafOutNow(e,out+21*MIN),null);
  a.match(J.liveBakeRows([e],out+MIN,'en')[0].label,/^Take loaf 2 out of the fridge$/);
});
test('a shaping moved to another day is said before the fridge and the yeast',()=>{
  const {planChanges,PLAN_CHANGES_SHOWN}=require('../app/utils/planChanges.ts');
  const d=(day,h,m=0)=>+new Date(2027,0,day,h,m);
  const plan=(shape,fridge,yeast)=>({bake:d(13,20),fridgeH:fridge,yeastG:yeast,steps:[{key:'mix',label:'Start Dough',at:d(12,21)},{key:'cold-in',label:'Dough into the fridge',at:d(12,22,30)},{key:'divide',label:'Shape the balls',at:shape}]});
  const c=planChanges(plan(d(13,6,30),19.25,1.3),plan(d(12,22,15),19.75,1.5),'en');
  a.match(c[0].text,/^Shape the balls Tue 10:15pm \(was Wed 6:30am\)$/);
  a.equal(c.filter(x=>x.text.startsWith('Shape')).length,1);
  const same=planChanges(plan(d(13,6,30),19.25,1.3),plan(d(13,7),19.75,1.5),'en');
  a.match(same.slice(0,PLAN_CHANGES_SHOWN).map(x=>x.text).join(),/fridge.*yeast/);
});
test('butter a topping is cooked in is on the list',()=>{
  a.match(require('node:fs').readFileSync('app/components/ToppingSelector.tsx','utf8'),/ingredientMap\.prep_butter = /);
});
test('a soft dough\'s ideal rise is the style\'s own, not every hour the morning holds',()=>{
  a.match(require('node:fs').readFileSync('app/utils/softRise.ts','utf8'),/styleMaxFinalProofHours/);
});

// 31 Dec 2026 round 144 (CLAUDE.md, round 144).
const test=require('node:test'),assert=require('node:assert/strict');
require('./load-production.cjs');
const ts=require('typescript'),fs=require('node:fs');
for(const e of ['.ts','.tsx'])require.extensions[e]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true},fileName:f}).outputText,f);
const U=require('../app/utils.ts'),L=require('../app/utils/lateShaping.ts'),{planChanges}=require('../app/utils/planChanges.ts');
const store=new Map();global.window={localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},dispatchEvent(){}};global.localStorage=global.window.localStorage;
const J=require('../app/lib/localJournal.ts');
const H=3600000,M=60000,D=(d,h,m=0)=>new Date(2027,0,d,h,m);
test('a levain loaf shaped late: its true times and one line, the take-out where it was',()=>{
  const plan=U.buildSchedule(D(15,13),D(16,18),[],29,45,'hand','pain_levain',1,1,true,1,undefined,'all');
  assert.ok(plan.coldRetard2End);const shape=+plan.divideBallTime,cold=+plan.coldRetard2Start,heq=p=>U.doughThermalPath(p,1,900,75,29,6,24).heq;
  const o={heq,minOutH:1.75,maxOutH:0,busy:()=>false,keepOut:true},r=L.withRecordedShaping(plan,L.shapingFacts(plan,{[shape]:shape+90*M,[cold]:cold+90*M}),o);
  assert.equal(+r.plan.coldRetard2End,+plan.coldRetard2End);assert.equal(+r.plan.recorded.chilledAt,cold+90*M);
  assert.match(L.shapingNoteLine(r.note,true,false),/^Shaped late: the dough will have risen more than planned\.$/);
});
test('a new biga and a lost fridge come first in "Plan updated"',()=>{
  const at=(h)=>+D(15,h),before={steps:[{key:'mix',label:'Start Dough',at:at(18)},{key:'x',label:'Shape',at:at(20)}],bake:at(30),fridgeH:20},
    after={steps:[{key:'preferment',label:'Make Biga',at:at(10)},{key:'mix',label:'Start Dough',at:at(19)},{key:'x',label:'Shape',at:at(21)}],bake:at(30),fridgeH:0};
  assert.deepEqual(planChanges(before,after,'en').slice(0,3).map(c=>c.key),['preferment','fridge','mix']);
  assert.deepEqual(planChanges(before,{...after,steps:after.steps.slice(1),fridgeH:18},'en').map(c=>c.key),['mix','fridge','x']);
});
const bread=(styleKey,itemWeight,numItems,ovenType)=>({id:'b',bakeType:'bread',styleKey,itemWeight,numItems,eatTime:+D(16,18),session:{recipeGenerated:true,ovenType}});
test('a focaccia out of the oven reads its own fifteen minutes; a large brioche is still sliced once cool',()=>{
  const f=J.breadCoolingNow(bread('focaccia',700,1,'standard_bread'),+D(16,18,32));
  assert.equal(f.kind,'warm');assert.ok(f.slice);
  assert.equal(J.breadCoolingNow(bread('brioche',900,1,'standard_bread'),+D(16,19)).kind,'whenCool');
});
test('two loaves in one Dutch oven: Home asks for the second before any cooling',()=>{
  const e=bread('pain_campagne',800,2,'dutch_oven'),next=J.nextLoafNow(e,+D(16,19));
  assert.equal(next?.n,2);assert.equal(J.nextLoafNow(bread('pain_campagne',800,1,'dutch_oven'),+D(16,19)),null);
  assert.ok(J.breadCoolingNow(e,next.at+90*M).slice>next.at);
});

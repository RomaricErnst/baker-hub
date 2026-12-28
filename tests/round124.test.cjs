// Round 124, 28 Dec 2026: the ninth run of the eight bakers, and the owner's thin-pizza restaurant. CLAUDE.md, "Round 124".
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
require('./load-production.cjs');
require.extensions['.ts']=require.extensions['.tsx']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,filename);
const {withLateFolds}=require('../app/utils/lateFolds.ts'),{clockMark}=require('../app/utils/guideProgress.ts'),{bakeEndAt,ovenBusyMinutes}=require('../app/utils/ovenWindow.ts');
const {pizzaAcross}=require('../app/components/PrototypeQuantityPicker.tsx'),Z=require('../app/utils/hydrationZones.ts');
const M=60000,at=(h,m=0)=>Date.UTC(2027,0,12,h,m);
const plan=(end=at(24))=>({availabilityActions:[...[0,1,2,3].map(i=>({id:`fold-${i+1}`,at:new Date(at(20,30)+i*30*M)})),{id:'cold-in',at:new Date(end)}]});
const times=s=>s.availabilityActions.filter(x=>x.id.startsWith('fold-')).map(x=>(+x.at-at(20))/M);

test('folds after a late one keep their spacing; none is asked for with no time left',()=>{
  const p=plan(),late={'fold:fold-1':at(20,56)};
  a.deepEqual(times(withLateFolds(p,new Set(['fold-1']),late,15*M)),[30,90,120,150]);
  a.equal(withLateFolds(p,new Set(['fold-1']),{'fold:fold-1':at(20,40)},15*M),p,'on time: the plan itself');
  a.equal(withLateFolds(p,new Set(),{},15*M),p);
  const odd={availabilityActions:p.availabilityActions.map(x=>({...x,at:new Date(+x.at+2*M)}))};
  a.equal(withLateFolds(odd,new Set(['fold-1']),{'fold:fold-1':at(20,33)},15*M),odd,'times off the quarter hour stand');
  a.deepEqual(times(withLateFolds(plan(at(22,30)),new Set(['fold-1']),late,15*M)),[30,90,120],'the fridge at 22:30 keeps its time');
  a.deepEqual(times(withLateFolds(p,new Set(['fold-3']),{'fold:fold-3':at(22)},15*M)),[30,60,90,150],'a skipped fold stays behind');
});
test('shape and into the fridge a quarter hour later are one job for a ticking baker, two hours at most',()=>{
  const s=(step,h,m,done=false,action=true)=>({step,at:at(h,m),phase:'preparation',action,done});
  const day=[s(1,1,0,true),s(2,7,0),s(3,7,15),s(4,15,45)];
  a.equal(clockMark(day,at(7,50)).step,2);
  a.equal(clockMark(day.map(x=>x.step===2?{...x,done:true}:x),at(7,50)).step,3);
  a.equal(clockMark(day,at(9,20)).step,4,'then the plan goes on');
});
test('the last pizza is timed for a stone, the slower of "stone or steel"',()=>{
  a.equal(ovenBusyMinutes('pizza','newyork',3,'home_oven_steel'),36);
  a.equal((bakeEndAt(at(18),36)-at(18))/M,35);
});
test('a pizza size in centimetres carries its inches; the thin Roman takes 40 % water and 10 % oil',()=>{
  a.equal(pizzaAcross(30,'metric'),'30\u00a0cm · 12″');a.equal(pizzaAcross(30,'imperial'),'12 in');
  a.equal(Z.STYLE_HYDRATION_ZONES.pizza_romana.min,40);
  a.ok(Z.dryRolledDough('pizza_romana',40)&&!Z.dryRolledDough('pizza_romana',57)&&!Z.dryRolledDough('neapolitan',40));
});

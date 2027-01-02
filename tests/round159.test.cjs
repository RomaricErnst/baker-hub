// Round 159, 3 Jan 2027 (the owner's "Do all" on four engine points of the outside audit). CLAUDE.md, "Round 159".
process.env.TZ='Asia/Singapore';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),Module=require('node:module');
const old=Module._resolveFilename;Module._resolveFilename=function(r,...x){return old.call(this,(n=>n.endsWith('/auditedPizzaRecipes')?n+'.ts':n)(r.startsWith('@/')?path.join(__dirname,'..',r.slice(2)):r),...x);};
const compile=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true},fileName:f}).outputText,f);
require.extensions['.ts']=compile;require.extensions['.tsx']=compile;
const D=require('../app/data.ts'),Y=require('../app/utils/prefermentYeast.ts'),P=require('../app/components/SchedulePicker.tsx'),U=require('../app/utils.ts');

test('a poolish or biga never takes the water the final mix needs',()=>{
  for(const type of ['poolish','biga'])for(let h=40;h<=90;h++)for(let q=10;q<=60;q+=5){
    const r=D.computePrefermentRecipe(type,1000,h*10,22,6,type==='biga',q,'instant',12);
    a.ok(r.finalWater>=75,`${type} ${h} ${q}: ${r.finalWater}`);a.equal(r.prefFlour+r.finalFlour,1000);a.equal(r.prefWater+r.finalWater,h*10);
    if(q<=D.maxPrefermentPct(type,h))a.equal(r.prefFlour,q*10,'a share that fits is never touched');
  }
  a.equal(D.maxPrefermentPct('poolish',62),54);a.ok(D.maxPrefermentPct('biga',62)>60);
});
test('an entered poolish yeast is accepted wherever the automatic plan goes, and nowhere less than before',()=>{
  for(const inFridge of [false,true])for(const T of [18,22,26,28,30,32]){
    const auto=P.commercialPrefermentWindow('poolish',inFridge,T,'neapolitan',6),ctx={kitchenTemp:T,fridgeTemp:6,massG:500,warmupH:inFridge?1:0,cooldownH:0};
    for(let p=.02;p<=2;p*=1.2)if(Y.prefermentYeastTiming('poolish',p,inFridge,ctx))a.ok(Y.prefermentYeastTiming('poolish',p,inFridge,{...ctx,planMinH:auto.min}),`${T} ${p}`);
    const b=Y.prefermentYeastBounds('poolish',inFridge,auto.min);a.ok(b.min<=auto.min);a.equal(b.max,inFridge?24:14);
  }
  a.deepEqual(Y.prefermentYeastBounds('biga',true,2),Y.prefermentYeastBounds('biga',true));
});
test('an evening-shaped brioche rises in the baker’s own fridge: a colder one gives it more time out of it',()=>{
  const at=(d,h)=>new Date(2027,0,d,Math.floor(h),(h%1)*60),nights=[4,5,6].map(d=>({from:at(d,23),to:at(d+1,7),label:'N night'})),et=at(6,9);
  const warm=f=>{const p=P.automaticCommercialPlan({now:+at(5,9),styleKey:'brioche',kitchenTemp:22,fridgeTemp:f,flourStrength:1,tang:'balanced',preheatMin:45,preheatExtraMin:0,planLadder:'all',mixerType:'hand',numItems:2,mixingBatches:1,prefermentType:'none',poolishStorage:'auto',bigaStorage:'auto',prefOffsetH:0,prefInFridge:false,targetDoughTemp:24},nights,et,{});
    const s=U.buildSchedule(p.times.start,et,nights,22,45,'hand','brioche',2,1,false,1,undefined,'all');a.ok(s.eveningShaped);a.equal(s.availabilityConflicts.length,0);return (et-s.coldRetard2End)/36e5;};
  const h=[3,6,8].map(warm);a.ok(h[0]>h[1]);a.equal(h[1],h[2],'a warmer fridge keeps its plan');U.setBriocheFridge(6);
});
test('a bake saved without a share keeps its style’s own (it read as 0 %: no poolish at all)',()=>{
  const p=require('node:fs').readFileSync(require('node:path').join(__dirname,'../app/[locale]/page.tsx'),'utf8');
  require('node:assert/strict').match(p,/prefermentFlourPct = chosenFlourPct == null \? undefined/);
});

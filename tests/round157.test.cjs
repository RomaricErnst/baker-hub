// Round 157, 2 Jan 2027 (three plan changes the owner approved that day). CLAUDE.md, "Round 157".
process.env.TZ='Asia/Singapore';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),Module=require('node:module');
const old=Module._resolveFilename;Module._resolveFilename=function(r,...x){return old.call(this,(n=>n.endsWith('/auditedPizzaRecipes')?n+'.ts':n)(r.startsWith('@/')?path.join(__dirname,'..',r.slice(2)):r),...x);};
const compile=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true},fileName:f}).outputText,f);
require.extensions['.ts']=compile;require.extensions['.tsx']=compile;
const U=require('../app/utils.ts'),P=require('../app/components/SchedulePicker.tsx'),F=require('../app/utils/starterBuild.ts');
const D=(d,h)=>new Date(2027,0,d,Math.floor(h),(h%1)*60);
const night=(f,t)=>[10,11,12,13,14,15].map(d=>({from:D(d,f),to:D(d+1,t),label:'X night'}));
const ctx=(styleKey,T,now,more={})=>({now:+now,styleKey,kitchenTemp:T,fridgeTemp:6,flourStrength:1,tang:'balanced',preheatMin:30,preheatExtraMin:0,planLadder:'all',mixerType:'hand',numItems:2,mixingBatches:1,prefermentType:'none',poolishStorage:'auto',bigaStorage:'auto',prefOffsetH:0,prefInFridge:false,targetDoughTemp:24,...more});
const built=(c,start,et,b)=>U.buildSchedule(start,et,b,c.kitchenTemp,30,'hand',c.styleKey,c.numItems,1,false,1,undefined,'all');

test('a first feed makes what the next one takes and about 20 g more; the last one builds the levain as before',()=>{
  const ev=(r1,r2)=>[{kind:'refresh',time:D(12,8),feedingRatio:r1},{kind:'pre_mix',time:D(13,8),feedingRatio:r2}];
  for(const [r1,r2] of [[1,1],[2,2],[4,4],[5,2],[10,4],[1,10]]){
    const e=ev(r1,r2),first=F.feedBuild(e,D(12,8),D(13,20),225,257,1),last=F.feedBuild(e,D(13,8),D(13,20),225,257,1);
    a.deepEqual(last,F.starterBuild(225,257,r2));a.ok(last.keep>=20,'some always stays in the jar');
    a.ok(.9*first.total>=last.seed+20,`${r1}/${r2}`);a.ok(first.total<last.total/2);a.equal(first.flour,first.seed*r1);a.ok(first.seed>=5);
  }
  // Three feeds: each one for the next. One feed: unchanged.
  const three=[{kind:'refresh',time:D(11,8),feedingRatio:2},...ev(2,2).map(e=>({...e,kind:e.kind==='refresh'?'intermediate_refresh':e.kind}))],g=three.map(e=>F.feedBuild(three,e.time,D(13,20),225,257,1).total);
  a.ok(g[0]<g[1]&&g[1]<g[2]);a.deepEqual(F.feedBuild([ev(1,4)[1]],D(13,8),D(13,20),225,257,1),F.starterBuild(225,257,4));
});
test('after a small feed: never more starter asked than the jar holds, nor a dough built straight from it',()=>{
  const e=[{kind:'pre_mix',time:D(13,8),feedingRatio:2}],whole=F.starterBuild(225,257,2),b=F.feedBuild(e,D(13,8),D(13,20),225,257,2,60);
  a.equal(b.seed,60);a.ok(Math.abs(b.total-whole.total)<=1);
  a.equal(F.jarHolds([],+D(12,8),D(13,20),225,257,1,89),false);a.equal(F.jarHolds([],+D(12,8),D(13,20),225,257,1,310),true);
  a.equal(F.jarHolds(e,+D(12,8),D(13,20),225,257,1,89),true);a.equal(F.jarHolds([{...e[0],feedingRatio:1}],+D(12,8),D(13,20),225,257,1,50),false);
});
test('baguettes: 30 minutes of shaping from a start a quarter of an hour earlier, the rest of the plan unchanged',()=>{
  const c=ctx('baguette',20,D(12,8),{numItems:4}),b=night(23,7);let moved=0;
  for(const T of [20,27])for(const et of [D(12,19.5),D(14,8)]){
    const cc={...c,kitchenTemp:T},p=P.automaticCommercialPlan(cc,b,et,{}),s=built(cc,p.times.start,et,b),later=built(cc,new Date(+p.times.start+900000),et,b);
    if(s.availabilityConflicts.length||s.divisionMinutes!==30||later.divisionMinutes!==15||later.availabilityConflicts.length)continue;
    moved++;a.ok(Math.abs(+(s.coldRetard2End??s.coldRetardEnd)-+(later.coldRetard2End??later.coldRetardEnd))<=900000);a.equal(U.fridgeSpellCount(s),U.fridgeSpellCount(later));
  }
  a.ok(moved>0);
});
test('a brioche her bedtime refuses: the nearest later bedtime, that night only, clear of every busy time',()=>{
  const c=ctx('brioche',18,D(12,16.5),{numItems:1}),b=night(23,7),o=P.laterBedtime(c,b,D(13,8.5));
  a.ok(o);a.equal(+o.bed,+D(12,23.5));a.equal(o.blocks.filter((x,i)=>+x.from!==+b[i].from).length,1);
  const s=built(c,o.start,D(13,8.5),o.blocks);a.deepEqual(s.availabilityConflicts,[]);a.ok(s.eveningShaped);a.ok(+s.coldRetard2Start<=+o.bed);a.ok(+s.coldRetard2End>=+D(13,7));
  a.equal(P.laterBedtime({...c,styleKey:'neapolitan'},b,D(13,8.5)),null);a.equal(P.laterBedtime(c,[],D(13,8.5)),null);
});

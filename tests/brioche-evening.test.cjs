// TRIAL, 30 Dec 2026 (owner): a brioche whose morning is too short for its rise is chilled and shaped before bed.
process.env.TZ='Asia/Bangkok';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),Module=require('node:module');
const old=Module._resolveFilename;Module._resolveFilename=function(r,...x){return old.call(this,r.startsWith('@/')?path.join(__dirname,'..',r.slice(2)):r,...x);};
const compile=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true},fileName:f}).outputText,f);
require.extensions['.ts']=compile;require.extensions['.tsx']=compile;
const U=require('../app/utils.ts'),P=require('../app/components/SchedulePicker.tsx');
const H=3600000,D=(d,h)=>new Date(2027,0,d,Math.floor(h),(h%1)*60),NIGHTS=[12,13,14,15,16,17].map(d=>({from:D(d,23),to:D(d+1,7),label:'Sleep night'}));
const {validateScheduleCandidate}=require('../app/utils/scheduleEdit.ts'),{planExitLead}=require('../app/utils/exitLead.ts');
const bed=(from,to)=>[15,16,17].map(d=>({from:D(d,from),to:D(d+1,to),label:'Sleep night'}));
const ctx=(T,now)=>({now:+now,styleKey:'brioche',kitchenTemp:T,fridgeTemp:6,flourStrength:1,tang:'balanced',preheatMin:30,preheatExtraMin:0,planLadder:'all',mixerType:'hand',numItems:2,mixingBatches:1,prefermentType:'none',poolishStorage:'auto',bigaStorage:'auto',prefOffsetH:0,prefInFridge:false,targetDoughTemp:24});
const plan=(T,eat,blocks,now=D(16,10))=>{const p=P.automaticCommercialPlan(ctx(T,now),blocks,D(17,eat),{});return {start:p.times.start,s:U.buildSchedule(p.times.start,D(17,eat),blocks,T,30,'hand','brioche',2,1,false,1,undefined,'all')};};

test('20 °C, asleep 11pm to 7am, baked at 9:00: shaped before bed, out in the morning',()=>{
  const {start,s}=plan(20,9,bed(23,7));
  a.equal(+start,+D(16,16.75));a.ok(s.eveningShaped);a.equal(+s.divideBallTime,+D(16,22.75));a.equal(+s.coldRetard2Start,+D(16,23));a.equal(+s.coldRetard2End,+D(17,7)); // round 139: as early as the morning allows
  a.deepEqual(s.availabilityConflicts,[]);
});
test('no busy time, or a morning long enough: nothing changes',()=>{
  a.ok(!plan(20,9,[]).s.eveningShaped);a.ok(!plan(20,12,bed(23,7)).s.eveningShaped);
});
test('a warm kitchen keeps its plan: a loaf shaped at night would rise too far',()=>{
  for(const T of [25,29])a.ok(!plan(T,9,bed(23,7)).s.eveningShaped,`${T} °C`);
});
test('its start, over 16 h before the bake, is accepted; another brioche start that early is not',()=>{
  const blocks=bed(23,7),{start,s}=plan(20,9,blocks),input=(b,at)=>({...P.commercialPlanInput(ctx(20,D(16,10)),b,false,at,D(17,9),'none')});
  a.ok(+D(17,9)-+start>16*H);a.ok(s.eveningShaped);
  a.equal(validateScheduleCandidate(input(blocks,start)).valid,true);a.equal(validateScheduleCandidate(input([],D(16,12))).valid,false);
});
test('Bake again does not carry the morning after an evening shaping as its warm-up',()=>{
  a.equal(planExitLead(plan(20,9,bed(23,7)).s,20,'brioche'),undefined);
});
test('baked at 8:00 with sleep to 7am: out of the fridge at 7:00, not at 5:45',()=>{
  const {s}=plan(20,8,bed(23,7));
  a.ok(s.eveningShaped);a.equal(+s.coldRetard2End,+D(17,7));a.deepEqual(s.availabilityConflicts,[]);
});

test('round 139: the morning is used first, never past 115 % of the full rise',()=>{
  // Owner's own case: 22 °C, baked at 9:00, out at 7:30 (it was 8:00).
  const {s}=plan(22,9,bed(23,7));a.ok(s.eveningShaped);a.equal(+s.coldRetard2End,+D(17,7.5));a.deepEqual(s.availabilityConflicts,[]);
  for(const T of [18,20,22,24])for(const eat of [8,8.5,9,9.5]){
    const r=plan(T,eat,bed(23,7));if(!r.s.eveningShaped)continue;
    const full=U.buildSchedule(r.start,D(17,eat),[],T,30,'hand','brioche',2,1,false,1,undefined,'all');
    const share=U.briocheRiseShare(r.s,full,T);a.ok(share>=.85&&share<=1.15,`${T} °C ${eat}: ${share}`);
    a.ok(+r.s.coldRetard2End>=+D(17,7));
  }
});

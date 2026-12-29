// Round 132 (29 Dec 2026, owner): classic and contemporary Neapolitan doughs are shaped by the busy times alone, in Simple and
// Custom, whatever the preferment. Order: clear of the busy times; the cold time the style asks for; the fewest fridge trips.
process.env.TZ='Asia/Bangkok';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),Module=require('node:module');
const old=Module._resolveFilename;Module._resolveFilename=function(r,...x){return old.call(this,r.startsWith('@/')?path.join(__dirname,'..',r.slice(2)):r,...x);};
const compile=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true},fileName:f}).outputText,f);
require.extensions['.ts']=compile;require.extensions['.tsx']=compile;
const U=require('../app/utils.ts'),P=require('../app/components/SchedulePicker.tsx');
const H=3600000,D=(d,h)=>new Date(2027,0,d,Math.floor(h),(h%1)*60),NIGHTS=[12,13,14,15,16,17].map(d=>({from:D(d,23),to:D(d+1,7),label:'Sleep night'}));
const build=(mix,bake,T,blocks=NIGHTS,style='neapolitan',ladder='all')=>U.buildSchedule(mix,bake,blocks,T,45,'hand',style,4,1,false,1,undefined,ladder);
const at=(s,id)=>{const x=s.availabilityActions.find(y=>y.id===id);return x&&`${x.at.getDate()} ${x.at.getHours()}:${String(x.at.getMinutes()).padStart(2,'0')}`;};
const auto=(now,bake,T,method='none',blocks=NIGHTS,style='neapolitan')=>{const bl=blocks.filter(b=>+b.to>+now&&+b.from<+bake);
  const p=P.automaticCommercialPlan({now:+now,styleKey:style,kitchenTemp:T,fridgeTemp:6,flourStrength:1,tang:'balanced',preheatMin:45,preheatExtraMin:0,planLadder:'all',mixerType:'hand',numItems:4,mixingBatches:1,prefermentType:method,poolishStorage:'auto',bigaStorage:'auto',prefOffsetH:method==='biga'?48:method==='none'?0:12,prefInFridge:method==='biga',targetDoughTemp:24},bl,bake,{});
  return {...p.times,s:build(p.times.start,bake,T,bl,style)};};

test('time to shape before the night: one trip; mixed later: the whole dough overnight, shaped at 7:00, the balls back in',()=>{
  for(const T of [18,22,26])for(const style of ['neapolitan','contemporary'])for(const ladder of ['all','hot']){
    const early=build(D(15,19),D(16,19),T,NIGHTS,style,ladder);a.equal(U.fridgeSpellCount(early),1);a.ok(+early.divideBallTime<+D(15,23));
    const late=build(D(15,21.5),D(16,19),T,NIGHTS,style,ladder);
    a.equal(at(late,'cold-in'),'15 23:00');a.equal(at(late,'divide'),'16 7:00');a.equal(at(late,'cold-in-2'),'16 7:15');
    a.deepEqual(late.availabilityConflicts,[]);a.ok(late.bulkFermHours>=.5&&late.bulkFermHours<1.5);
  }
});
test('no busy time, no fridge before the shaping; a second stay under 4 h is dropped for a lunch',()=>{
  for(const T of [16,22,27,30])a.equal(U.fridgeSpellCount(build(D(16,9),D(17,19),T,[])),1);
  a.equal(U.fridgeSpellCount(build(D(15,21.75),D(16,12),28)),1);
});
test('opened at 8:45pm for the next evening: mixed tonight with the longest first rise that fits; opened at 6pm, one trip',()=>{
  const p=auto(D(15,20.75),D(16,19),22);a.equal(+p.start,+D(15,21));a.ok(p.s.totalColdHours>=12);a.ok(p.s.bulkFermHours>1.2);
  const q=auto(D(15,18),D(16,19),22);a.equal(U.fridgeSpellCount(q.s),1);a.deepEqual(q.s.availabilityConflicts,[]);
});
test('a biga keeps the longest time that leaves its dough 12 h of cold, never under 24 h in the fridge, never started before now',()=>{
  const p=auto(D(13,20),D(16,12.5),22,'biga');a.ok(p.prefHours>=44&&p.prefHours<=48,`${p.prefHours}`);a.ok(p.s.totalColdHours>=12);
  const q=auto(D(15,10),D(17,19),22,'biga');a.ok(q.prefHours>=24);a.ok(q.s.totalColdHours>=12);a.ok(+q.start-q.prefHours*H>=+D(15,10));
});
test('short of time, the page offers what fits, best first: a poolish, direct dough, a later bake',()=>{
  const page=fs.readFileSync(path.join(__dirname,'../app/[locale]/page.tsx'),'utf8'),i=page.indexOf('const rows=[');
  const order=['prefShort.poolish&&','prefShort.direct&&','prefShort.later&&'].map(x=>page.indexOf(x,i));
  a.ok(order[0]>i&&order[0]<order[1]&&order[1]<order[2]);
});

// Round 131, 29 Dec 2026. CLAUDE.md, "Round 131".
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
require('./load-production.cjs');
const U=require('../app/utils.ts'),read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8'),D=(d,h,m=0)=>new Date(2027,0,d,h,m);
const Module=require('node:module'),ts=require('typescript');
const tsx=f=>{const old=Module._resolveFilename;Module._resolveFilename=function(r,...x){return old.call(this,r.startsWith('@/')?path.join(__dirname,'..',r.slice(2)):r,...x);};
  require.extensions['.tsx']=(m,p)=>m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,p);
  try{return require(f);}finally{Module._resolveFilename=old;}};
const steps=p=>p.availabilityActions.map(x=>[x.id,+x.at]);
test('a held plan keeps every step before the oven and moves only the oven’s',()=>{
  for(const style of ['bagel','focaccia','brioche','pan','pita','neapolitan']){
    const mix=D(16,7),bake=D(16,19),later=D(16,20),base=U.buildSchedule(mix,bake,[],22,45,'hand',style,4,1,false,1,undefined,'all');
    const held=U.buildSchedule(mix,later,[],22,45,'hand',style,4,1,false,1,{rtScale:1,held:{bake:+bake}},'all');
    const oven=new Set(['preheat','poach','roll','bake']);
    a.deepEqual(steps(held).filter(([id])=>!oven.has(id)),steps(base).filter(([id])=>!oven.has(id)),style);
    for(const [id,at] of steps(base).filter(([id])=>oven.has(id)))a.equal(steps(held).find(x=>x[0]===id)[1],at+3600000,`${style} ${id}`);
    a.equal(+held.bakeStart,+later);a.ok(Math.abs(held.finalProofHours-base.finalProofHours-1)<1e-9);
    a.ok(U.hasCoherentScheduleShape(held,mix),style);
    a.deepEqual(steps(U.buildSchedule(mix,bake,[],22,45,'hand',style,4,1,false,1,{rtScale:1,held:{bake:+bake}},'all')),steps(base));
  }
});
test('brioche: 3 to 4 hours out of the fridge at 20–22 °C when the baker is free, never a night take-out for it',()=>{
  const out=(T,mix,bake,blocks)=>{const p=U.buildSchedule(mix,bake,blocks,T,30,'hand','brioche',2,1,undefined,1,undefined,'all');return {h:(+p.bakeStart-+(p.coldRetard2End??p.coldRetardEnd))/3600000,at:p.coldRetardEnd};};
  const night=[{from:D(16,23),to:D(17,7),label:'Sat night'}];
  for(const T of [20,22]){const o=out(T,D(16,20,45),D(17,13),night);a.ok(o.h>=3&&o.h<=4,`${T}: ${o.h}`);}
  for(const T of [19,21,24])for(const m of [D(16,20,45),D(16,22)])a.equal(out(T,m,D(17,8,30),night).at.getHours(),7,`${T}`);
});
test('the bake that gives a brioche its full rise is one tap on the bake time, and the picker takes it',()=>{
  const page=read('app/[locale]/page.tsx'),picker=read('app/components/SchedulePicker.tsx');
  a.match(page,/data-short-rise-move/);a.equal((page.match(/askBake=\{askBake\}/g)||[]).length,2);a.match(picker,/if \(askBake === null\) return;/);
});
test('a rise is not a job: only one that starts at the fridge counts as a step to do',()=>{
  a.match(read('app/components/BakeGuide.tsx'),/passive action=\{hasCold && \(proofTakesOut \|\| isTwoPhase\)\}/);
});
test('at the bake, an oven never ticked is asked first',()=>{
  const {openHandStep}=require('../app/utils/guideProgress.ts'),s=(step,h,m,x)=>({step,at:+D(17,h,m),phase:'preparation',action:true,...x});
  const day=[s(1,7,0,{mix:true,done:true}),s(2,11,30,{}),s(3,11,30,{phase:'cooking'}),s(4,12,0,{phase:'cooking'})];
  a.equal(openHandStep(day,+D(17,11,50)).step,2);a.equal(openHandStep(day,+D(17,12,10)).step,3);
  a.equal(openHandStep(day.map(x=>x.step===3?{...x,done:true}:x),+D(17,12,10)).step,2);
});
test('a loaf shaped late keeps its two fridge spells on the bar',()=>{
  const {stripSegments}=tsx('../app/components/BakeLine.tsx'),h=3600000,t=+D(17,13,45),shape=+D(17,19),out=+D(18,7);
  const spell=(kind,from,to)=>({kind,from,to,label:'',words:''}),row=(keys,at,bake)=>({keys,at:new Date(at),bake:!!bake});
  const model=k=>({spells:[spell('room',t-3*h,t),spell('fridge',t,shape),spell('fridge',shape,out),spell('out',out,out+2*h)],rows:[row(['start'],t-3*h),row(k,shape),row(['bake'],out+2*h,true)]});
  const fridge=k=>stripSegments(model(k),'en').filter(s=>s.kind==='fridge').map(s=>s.label.replace(/\u00a0/g,' '));
  a.equal(fridge(['divide']).length,2);a.equal(fridge(['fold-1']).length,1);
  assertWords(fridge(['divide']));function assertWords(l){a.match(l[0],/^Fridge 5 h 15$/);a.match(l[1],/^Fridge 12 h$/);}
});
test('the week assumed since a fridge starter’s last feed is said; US and UK flours are named by protein; one oven bracket',()=>{
  a.match(read('app/[locale]/page.tsx'),/data-starter-assumed/);
  const G=read('app/lib/flourGuidance.ts');for(const k of ['usRecommendations','ukRecommendations']){const b=G.split(`const ${k}`)[1].split('};')[0];a.doesNotMatch(b.replace(/\/\/.*$/gm,''),/W ?\d/);for(const s of ['contemporary','pizza_romana','roman'])a.ok(b.includes(s+':'));}
  const {ukOvenText}=require('../app/utils/units.ts');a.equal(ukOvenText('Preheat to 190°C conventional / 170°C fan'),'Preheat to 190°C conventional / 170°C fan');a.match(ukOvenText('Bake at 230°C.'),/gas mark 8/);
});

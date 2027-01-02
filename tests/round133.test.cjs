// Round 133, 30 Dec 2026. CLAUDE.md, "Round 133".
process.env.TZ='Asia/Bangkok';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),Module=require('node:module');
const old=Module._resolveFilename;Module._resolveFilename=function(r,...x){return old.call(this,r.startsWith('@/')?path.join(__dirname,'..',r.slice(2)):r,...x);};
const compile=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true},fileName:f}).outputText,f);
require.extensions['.ts']=compile;require.extensions['.tsx']=compile;
const U=require('../app/utils.ts'),P=require('../app/components/SchedulePicker.tsx');
const H=3600000,D=(d,h)=>new Date(2027,0,d,Math.floor(h),(h%1)*60),NIGHTS=[12,13,14,15,16,17].map(d=>({from:D(d,23),to:D(d+1,7),label:'Sleep night'}));
const {openHandStep,isShapingTitle}=require('../app/utils/guideProgress.ts');
const WORK=[{from:D(13,9),to:D(13,18),label:'Work · Wed'}];

test('opened after 9pm with sleep and work: the dough is mixed tonight, whatever the opening minute',()=>{
  for(const T of [18,22,26,29])for(const h of [21,21.1,21.25]){
    const bake=D(13,19.5),blocks=[...NIGHTS.slice(0,2),...WORK];
    const p=P.automaticCommercialPlan({now:+D(12,h),styleKey:'neapolitan',kitchenTemp:T,fridgeTemp:6,flourStrength:1,tang:'balanced',preheatMin:45,preheatExtraMin:0,planLadder:'all',mixerType:'hand',numItems:2,mixingBatches:1,prefermentType:'none',poolishStorage:'auto',bigaStorage:'auto',prefOffsetH:0,prefInFridge:false,targetDoughTemp:24},blocks,bake,{});
    const s=U.buildSchedule(p.times.start,bake,blocks,T,45,'hand','neapolitan',2,1,false,1,undefined,'all');
    a.ok(+p.times.start<+D(12,23),`${T} °C, opened ${h}`);a.ok(s.totalColdHours>=12);a.deepEqual(s.availabilityConflicts,[]);a.ok(s.bulkFermHours>=.5);
  }
});
test('a shaping never ticked is asked about through the rise after it, ticks or not; a take-out is not',()=>{
  const at=(h,m=0)=>+new Date(2027,0,16,h,m),day=(x={},title='Divide and shape into balls')=>[{step:1,at:at(10,30),action:true,mix:true,done:false},{step:2,at:at(11,15),done:false},{step:3,at:at(14,45),action:true,done:false,title,...x},{step:4,at:at(15),done:false},{step:5,at:at(18,15),phase:'cooking',action:true,done:false},{step:6,at:at(19),phase:'cooking',action:true,done:false}];
  const ask=(steps,t)=>openHandStep(steps,t,undefined,s=>isShapingTitle(s.title))?.step??null;
  a.equal(ask(day(),at(14,55)),null);a.equal(ask(day(),at(15,20)),3);a.equal(ask(day(),at(17,45)),3);a.equal(ask(day({done:true}),at(15,45)),null);
  a.equal(ask(day({},'Take the shaped dough out of the fridge'),at(15,45)),null);
  for(const t of ['Diviser et façonner','Étaler la pâte dans la plaque','Shape the brioche'])a.ok(isShapingTitle(t));for(const t of ['Sortir les pâtons','Preheat the oven',undefined])a.ok(!isShapingTitle(t));
});
test('the instructions the first reviews found wrong',()=>{
  const r=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),G=r('app/components/BakeGuide.tsx'),en=r('messages/en.json'),fr=r('messages/fr.json');
  a.match(G,/const poolishFirst = isPoolish;/);a.match(G,/theBiga = .*in small pieces/);a.match(G,/laBiga = .*en petits morceaux/);a.match(G,/la levure émiettée/);
  a.match(en,/Pour it in at the start, with the flour and that water/);a.match(fr,/Versez-le dès le début, avec la farine et cette eau/);
  a.match(G,/with the Dutch oven and its lid inside/);a.doesNotMatch(fr,/gluten est encore chaud/);
  const {GUIDE_FAQ}=require('../app/lib/guideFaq.ts'),stone=GUIDE_FAQ.preheat.find(x=>/stone is truly hot/.test(x.q.en));a.ok(!stone.ovens.includes('electric_pizza'));
  a.equal(require('../app/utils/partyPacing.ts').finishMinutesPerPizza('pizza_oven'),4);
});

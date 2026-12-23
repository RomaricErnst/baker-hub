// Round 99 (owner, 23 Dec 2026: "Apply never does nothing"). Every Apply of the time editors is enabled exactly when its
// handler applies (one check, `app/utils/applyGate.ts`); a tap the re-check refuses (the clock passed the draft, a
// re-derived plan) keeps the editor open with the reason, and warns in development.
globalThis.__bhSearchSync=true;
require('node:test').mock.timers.enable({apis:['Date'],now:Date.parse('2026-10-25T08:00Z')});
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),ts=require('typescript'),Module=require('node:module'),path=require('node:path');
const resolve=Module._resolveFilename;
Module._resolveFilename=function(request,...args){return resolve.call(this,request.startsWith('@/')?path.join(__dirname,'..',request.slice(2)):request,...args)};
require.extensions['.tsx']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true},fileName:filename}).outputText,filename);
require('./load-production.cjs');
const gate=require('../app/utils/applyGate.ts');
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),{NextIntlClientProvider}=require('next-intl');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const H=3600000;

function capturingWarn(fn){const warns=[],old=console.warn;console.warn=(...a)=>warns.push(a.join(' '));try{return {result:fn(),warns};}finally{console.warn=old;}}

test('the gate: enabled ⇔ applies for every draft state; a check that moved since the render refuses with its reason',()=>{
 for(const dirty of [false,true])for(const valid of [false,true])for(const refused of [false,true]){
  const enabled=gate.applyEnabled(dirty,{valid},refused);
  let applied=false,refusal;
  // The tap asks the same check (unchanged state) unless this draft's tap was already refused (the button is grey).
  const {result,warns}=capturingWarn(()=>gate.runApply('test',dirty&&!refused,()=>({valid,reason:'why'}),()=>{applied=true;},r=>{refusal=r;}));
  assert.equal(enabled,result,`dirty ${dirty} valid ${valid} refused ${refused}`);
  assert.equal(applied,result);
  if(!result){assert.equal(warns.length,1,'a refusal warns in development');assert.notEqual(refusal,undefined,'a refusal is always reported');}
 }
 // Valid at the render, invalid at the tap: never a silent return.
 let state={valid:true,reason:null};
 assert.equal(gate.applyEnabled(true,state),true);
 state={valid:false,reason:'This change would put preparation in the past. Choose a later start.'};
 let said=null;const {result,warns}=capturingWarn(()=>gate.runApply('key-timings',true,()=>state,()=>assert.fail('must not apply'),r=>{said=r;}));
 assert.equal(result,false);assert.equal(said,state.reason);assert.match(warns[0],/\[apply\] key-timings: not applied/);
 // The one new sentence, EN and FR, under 12 words.
 for(const s of Object.values(gate.STALE_DRAFT_REASON))assert.ok(s.split(/\s+/).length<12,s);
});

test('Preparation after a recorded mix: the button and its handler share remainingBakeCheck, and the clock moving refuses with the reason',()=>{
 const now=Date.parse('2026-10-25T08:00Z'),mix=now-H;
 const local=ms=>{const d=new Date(ms);d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,16);};
 for(const fr of [false,true])for(const value of ['',local(mix-H),local(mix),local(now-15*60000),local(now+30*60000),local(now+5*H)]){
  const check=gate.remainingBakeCheck(value,mix,now,fr);
  const enabled=gate.applyEnabled(true,check);
  let applied=null,reason;
  const {result}=capturingWarn(()=>gate.runApply('remaining-timing',true,()=>gate.remainingBakeCheck(value,mix,now,fr),c=>{applied=c.value;},r=>{reason=r;}));
  assert.equal(enabled,result,`${fr} ${value}`);
  if(result)assert.equal(+applied,+new Date(value));else assert.ok(reason,'every refusal names its reason');
 }
 // Shown at 8:00 for 8:30, tapped at 8:40.
 const value=local(now+30*60000);
 assert.equal(gate.applyEnabled(true,gate.remainingBakeCheck(value,mix,now,false)),true);
 let said;const {result}=capturingWarn(()=>gate.runApply('remaining-timing',true,()=>gate.remainingBakeCheck(value,mix,now+40*60000,false),()=>assert.fail(),r=>{said=r;}));
 assert.equal(result,false);assert.equal(said,'That bake time has already passed');
 assert.equal(gate.remainingBakeCheck(value,mix,now+40*60000,true).reason,'Cet horaire est déjà passé');
 // The page's handler re-asks the same check and reports whether it applied; the editor closes only then.
 const page=read('app/[locale]/page.tsx');
 assert.match(page,/const check=remainingBakeCheck\(value,mixAt,shownAt,fr\);/);
 assert.match(page,/runApply\('remaining-timing',true,\(\)=>remainingBakeCheck\(value,mixAt,Date\.now\(\),fr\)/);
 assert.match(page,/function moveBakeAfterMix\(bake:Date\):boolean \{\n\s+if\(recordedMixAt===undefined\|\|!recipe\|\|!remainingBakeCheck\(bake,recordedMixAt,Date\.now\(\),locale==='fr'\)\.valid\)\{warnRefusedApply/);
 assert.match(page,/onApply=\{bake=>\{const applied=afterMix\.onApply\(bake\);if\(applied\)setEditing\(false\);return applied;\}\}/);
 assert.doesNotMatch(page,/if\(valid&&\+chosen>Date\.now\(\)\)onApply\(chosen\)/,'the old handler had a second, different check');
});

test('the time editor: Apply\'s enabled state and its handler read one check per kind of dough; no silent return is left',()=>{
 const src=read('app/components/SchedulePicker.tsx');
 assert.match(src,/\n\s+const preview=!isSourdough\?\(changed\?checkCommercialDraft\(\)/);
 assert.match(src,/const checkStarterDraft=\(\)=>evaluateStarter\(basePins\);\n\s+const starterPreview=isSourdough\?\(starterPins\?checkStarterDraft\(\)/);
 assert.match(src,/runApply\('key-timings',dirty,\(\)=>\{const checked=checkStarterDraft\(\)/);
 assert.match(src,/runApply\('key-timings',dirty,\(\)=>\{const checked=checkCommercialDraft\(Date\.now\(\)\)/,'the tap reads its own clock');
 assert.match(src,/const checkCommercialDraft=\(now\?:number\)=>proposeCommercialEdit\(now===undefined\?editInput:\{\.\.\.editInput,now\}\);/);
 assert.match(src,/onCover:\(\)=>\{runApply\('editor-cover',true,/);
 assert.match(src,/canApply=\{applyEnabled\(dirty,\{valid\},!!applyRefused\)\}/);
 assert.doesNotMatch(src,/if\(!checked\.valid\)return;/,'the silent returns of round 98\'s finding are gone');
 // A suggested bake that no longer fits at the tap is said, and the sheet's "moved" line follows only an applied one.
 assert.match(src,/if\(!stillFits\)\{warnRefusedApply\('suggested-bake','no longer fits'\);setStaleChoice\(\+pendingEatTime\);setRepairRevision\(value=>value\+1\);return false;\}/);
 assert.match(src,/if\(applySuggestedTarget\(simpleSuggestion\)\)setSimpleMoved/);
 const keys=read('app/components/ScheduleKeyTimings.tsx');
 assert.match(keys,/if\(onApply\(\)!==false\)select\(null\);/);
});

test('ScheduleKeyTimings closes the editor only when Apply applied',()=>{
 const jsx=require('react/jsx-runtime');let apply;
 for(const name of ['jsx','jsxs']){const original=jsx[name];jsx[name]=function(type,props,...args){if(props?.className==='bh-apply-plan'&&'disabled' in props)apply=props;return original(type,props,...args);};}
 const Keys=require('../app/components/ScheduleKeyTimings.tsx').default;
 const at=Date.parse('2026-10-26T10:00Z');
 for(const applied of [false,true]){
  let closed=0;apply=null;
  const props={anchors:[{id:'mix',name:'Start Dough',at,from:at-H,to:at+H,editable:true,valid:true}],blocks:[],isFr:false,onChange(){},check:()=>true,cacheKey:'k',hasDraft:true,onCancel(){},onApply:()=>applied,canApply:true,onOpenChange(){},ovenAt:at+20*H,personalized:false,onInteractionChange(){},inline:true,focusId:'mix',onClose:()=>{closed++;}};
  renderToStaticMarkup(React.createElement(Keys,props));
  assert.ok(apply,'Apply is drawn');assert.equal(apply.disabled,false);
  const old=console.error;console.error=()=>{};try{apply.onClick();}finally{console.error=old;}
  assert.equal(closed,applied?1:0,applied?'an applied draft closes the editor':'a refused draft keeps it open');
 }
});

test('the time editor with nothing to apply: Apply is grey and its handler applies nothing, said in development',()=>{
 let controls;
 require('../app/components/ScheduleKeyTimings.tsx').default=props=>{controls=props;return null;};
 const Picker=require('../app/components/SchedulePicker.tsx').default;
 const old=Date.now;Date.now=()=>Date.parse('2026-10-25T08:00Z');
 try{
  for(const locale of ['en','fr'])for(const isSourdough of [false,true]){
   const effects=[];
   const props={mode:'custom',startTime:new Date('2026-10-29T18:00Z'),eatTime:new Date('2026-10-30T19:00Z'),blocks:[],preheatMin:45,styleKey:'newyork',kitchenTemp:24,fridgeTemp:5,numItems:4,bakeType:'pizza',sessionRestored:true,onChange:(...a)=>effects.push(a),
    ...(isSourdough?{isSourdough:true,planningMode:'know_peak',knownPeakTime:new Date('2026-10-29T18:00Z'),lastFeedRatio:1,ratioMode:'keep',savedStarterEvents:[{kind:'known_peak',time:new Date('2026-10-29T18:00Z'),label:'Known peak',isDraggable:false}]}:{})};
   controls=null;
   renderToStaticMarkup(React.createElement(NextIntlClientProvider,{locale,messages:require(`../messages/${locale}.json`),timeZone:'UTC'},React.createElement(Picker,props)));
   assert.ok(controls,`${locale} ${isSourdough}`);
   assert.equal(controls.canApply,false);
   const before=effects.length;
   const err=console.error;console.error=()=>{};
   let out;try{out=capturingWarn(()=>controls.onApply());}finally{console.error=err;}
   assert.equal(out.result,false,'not enabled, so not applied');
   assert.equal(effects.length,before,'no plan change');
   assert.match(out.warns.join('\n'),/\[apply\] key-timings: not applied \(no change\)/);
  }
 }finally{Date.now=old;}
});

// Round 56: these checks read a replan's plan at once; the search runs in one slice here (in the app it runs in slices).
globalThis.__bhSearchSync=true;
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
const Module=require('node:module'),path=require('node:path');
const resolve=Module._resolveFilename;
Module._resolveFilename=function(request,...args){return resolve.call(this,request.startsWith('@/')?path.join(__dirname,'..',request.slice(2)):request,...args)};
require.extensions['.tsx']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true},fileName:filename}).outputText,filename);
const {utils}=require('./load-production.cjs');
const React=require('react');
const {renderToStaticMarkup}=require('react-dom/server');
const {NextIntlClientProvider}=require('next-intl');
const {default:Picker}=require('../app/components/SchedulePicker.tsx');
const messages=require('../messages/en.json');
let controls;
const timing=require('../app/components/ScheduleKeyTimings.tsx');
timing.default=props=>{controls=props;return null};
function setup(extra={}){
 const bake=new Date();bake.setDate(bake.getDate()+5);bake.setHours(18,0,0,0);const start=new Date(+bake-26*3600000);const effects=[];
 const props={mode:'custom',startTime:start,eatTime:bake,blocks:[],preheatMin:45,styleKey:'neapolitan',kitchenTemp:22,fridgeTemp:5,isSourdough:true,sessionRestored:true,recipeGenerated:true,planningMode:'know_peak',knownPeakTime:start,lastFeedRatio:1,ratioMode:'keep',onChange:(...a)=>effects.push(a),onStarterEventsChange:(...a)=>effects.push(a),onStarterPeakTimeChange:(...a)=>effects.push(a),onFeedTimeChange:(...a)=>effects.push(a),onFeed2TimeChange:(...a)=>effects.push(a),onFridgeOutTimeChange:(...a)=>effects.push(a),...extra};
 renderToStaticMarkup(React.createElement(NextIntlClientProvider,{locale:'en',messages,timeZone:'UTC'},React.createElement(Picker,props)));
 return {controls,start,bake,effects};
}
test('known-peak levain probe accepts a nearby mix, rejects a late mix and has no write effects',()=>{
 const {controls:c,start,bake,effects}=setup();assert.ok(c.check('mix',+start+900000));assert.equal(c.check('mix',+bake-3600000),false);assert.deepEqual(effects,[]);
});
test('room-temperature levain computes future feeds through the joint solver',()=>{
 const {controls:c,start,effects}=setup({planningMode:'last_fed',knownPeakTime:null,lastFedAge:'today',lastFedTime:new Date(Date.now()-3*3600000),starterLocation:'rt',nextFeedRatio:1});
 assert.ok(c.anchors.some(a=>a.id.startsWith('starter:')));assert.ok(c.check('mix',+start+900000));const feed=c.anchors.find(a=>a.id==='starter:pre_mix');assert.ok(feed);assert.ok(c.check(feed.id,feed.at+900000),'nearby feed retains mixing');assert.deepEqual(effects,[]);
});
test('feed windows may move automatic mixing but retain an explicit mixing pin',()=>{
 const params={planningMode:'last_fed',knownPeakTime:null,lastFedAge:'today',lastFedTime:new Date(Date.now()-3*3600000),starterLocation:'rt',nextFeedRatio:1};
 const automatic=setup(params),mix=automatic.controls.anchors.find(a=>a.id==='mix'),feed=automatic.controls.anchors.find(a=>a.id==='starter:pre_mix');
 assert.ok(feed&&mix);
 const pinned=setup({...params,startTime:automatic.start,eatTime:automatic.bake,timingOverrides:{mix:mix.at}});
 let expanded=false;
 for(let delta=900000;delta<=6*3600000&&!expanded;delta+=900000){
  for(const sign of [-1,1]){
   const at=feed.at+sign*delta;
   if(!pinned.controls.check(feed.id,at)&&automatic.controls.check(feed.id,at)){expanded=true;break;}
  }
 }
 assert.equal(expanded,true,'unpinning automatic mixing exposes at least one additional valid feed time');
 assert.deepEqual([...automatic.effects,...pinned.effects],[],'search remains read-only');
});
test('week-old refrigerated levain retains revival actions and validates the complete plan',()=>{
 const {controls:c,effects}=setup({planningMode:'last_fed',knownPeakTime:null,lastFedAge:'week',lastFedTime:new Date(Date.now()-8*86400000),starterLocation:'fridge',nextFeedRatio:1});
 assert.ok(c.anchors.some(a=>a.id.startsWith('starter:')));const mix=c.anchors.find(a=>a.id==='mix');assert.ok(c.check('mix',mix.at));assert.deepEqual(effects,[]);
});
test('optimized next-day levain slot probes complete without applying ratio changes',t=>{
 // Tuesday 19:30 bake, overnight 23:30–07:30 unavailability. Keep enough
 // daylight for the full starter-dough bulk and its fold interventions.
 t.mock.timers.enable({apis:['Date'],now:Date.parse('2030-04-01T11:30:00Z')});
 const bake=new Date(Date.now()+32*3600000),start=new Date(+bake-26*3600000);const {controls:c,effects}=setup({eatTime:bake,startTime:start,planningMode:'last_fed',knownPeakTime:null,lastFedAge:'today',lastFedTime:new Date(Date.now()-2*3600000),starterLocation:'rt',nextFeedRatio:1,ratioMode:'recommend',blocks:[{from:new Date(+bake-20*3600000),to:new Date(+bake-12*3600000),label:'night'}]});
 let valid=0;for(const a of c.anchors.filter(a=>a.editable))for(let t=Math.ceil(a.from/900000)*900000;t<=a.to;t+=900000)if(c.check(a.id,t))valid++;
 assert.ok(valid>0,'optimized fixture includes a valid candidate');assert.deepEqual(effects,[]);
});


test('starter slot validation checks complete mixing duration and half-open boundaries',()=>{
 const {start,bake}=setup();
 const params={startTime:start,eatTime:bake,knownPeakTime:start,mixerType:'stand'};
 const plan=utils.buildSchedule(start,bake,[],22,45,'stand','neapolitan',2);
 const active=plan.availabilityActions.find(a=>a.id==='mix'&&a.end);
 assert.ok(active,'fixture has a modeled active mixing span');
 const before=setup({...params,blocks:[{from:new Date(+start-60000),to:start,label:'Ends at mix'}]});
 assert.equal(before.controls.check('mix',+start),true,'block end is free');
 const exact=setup({...params,blocks:[{from:start,to:new Date(+start+60000),label:'Starts at mix'}]});
 assert.equal(exact.controls.check('mix',+start),false,'block start is busy');
 const crossing=setup({...params,blocks:[{from:new Date(+active.at+60000),to:new Date(+active.end),label:'Crosses active mixing'}]});
 assert.equal(crossing.controls.check('mix',+start),false,'a clear start does not excuse an active-duration conflict');
 assert.deepEqual([...before.effects,...exact.effects,...crossing.effects],[]);
});

test('an elapsed planned feed remains unresolved and does not freeze recovery',()=>{
 const past=new Date(Date.now()-3600000);
 const {controls:c,start,effects}=setup({savedStarterEvents:[{kind:'refresh',time:past,isPast:true,isActive:false,isDraggable:false,label:'Planned refresh',cardTimeFormat:'absolute',bellStyle:'none',bellSigmaScale:1}]});
 const historical=c.anchors.find(a=>a.id.startsWith('starter:refresh')&&a.at===+past);assert.ok(historical,'past work remains visible');assert.equal(historical.editable,false);
 assert.equal(c.check('mix',+start+900000),true,'a missed planned feed must not be treated as completed work');
 assert.deepEqual(effects,[]);
});

test('only explicitly kept final feeds constrain a subsequent mixing edit',()=>{
 const params={planningMode:'last_fed',knownPeakTime:null,lastFedAge:'today',lastFedTime:new Date(Date.now()-3*3600000),starterLocation:'rt',nextFeedRatio:1};
 const initial=setup(params),feed=initial.controls.anchors.find(a=>a.id==='starter:pre_mix');assert.ok(feed);
 const same={...params,startTime:initial.start,eatTime:initial.bake};
 const automatic=setup({...same,timingOverrides:{feed:feed.at}});
 const kept=setup({...same,timingOverrides:{feed:feed.at,feedLocked:true}});
 assert.equal(automatic.controls.anchors.find(a=>a.id==='starter:pre_mix').locked,false);
 assert.equal(kept.controls.anchors.find(a=>a.id==='starter:pre_mix').locked,true);
 assert.ok(kept.controls.anchors.find(a=>a.id==='mix').control,'keep control belongs to mixing');
 assert.equal(kept.controls.anchors.find(a=>a.id==='starter:pre_mix').control,undefined);
 let freed=false;
 for(let delta=900000;delta<=6*3600000&&!freed;delta+=900000){
  const at=+initial.start+delta;
  if(automatic.controls.check('mix',at)&&!kept.controls.check('mix',at))freed=true;
 }
 assert.equal(freed,true,'unkept feed recalculates to support a mixing time beyond the retained feed window');
 assert.deepEqual([...automatic.effects,...kept.effects],[],'checking remains read-only');
});


test('poolish keeping lives beside mixing and remains visible on the preparation row',()=>{
 const bake=new Date(Date.now()+3*86400000),start=new Date(+bake-12*3600000),pref=+start-14*3600000;
 const args={isSourdough:false,prefermentType:'poolish',savedPrefOffsetHours:14,startTime:start,eatTime:bake};
 const automatic=setup({...args,timingOverrides:{pref}}).controls;
 const kept=setup({...args,timingOverrides:{pref,prefLocked:true}}).controls;
 for(const c of [automatic,kept]){
  assert.equal(c.anchors.find(a=>a.id==='pref').control,undefined);
  const control=c.anchors.find(a=>a.id==='mix').control;assert.ok(control);
  assert.match(renderToStaticMarkup(control),/Keep the time of the poolish/);
 }
 assert.equal(automatic.anchors.find(a=>a.id==='pref').locked,false);
 assert.equal(kept.anchors.find(a=>a.id==='pref').locked,true);
 assert.match(renderToStaticMarkup(automatic.anchors.find(a=>a.id==='mix').control),/If you move mixing/);
 assert.match(renderToStaticMarkup(kept.anchors.find(a=>a.id==='mix').control),/Time kept/);
});

// Round 28 (B1): "Find compatible times" is gone (it re-ran the search that had found the plan shown). The reset is
// "Return to recommended times" once a time is pinned; this test pins the mix and resets from there.
test('blocked starter offers no Find compatible times; a pinned mix resets and publishes the winning feed peak',()=>{
 const peaks=[],eventPlans=[];
 const plain=setup({planningMode:'last_fed',knownPeakTime:null,lastFedAge:'today',lastFedTime:new Date(Date.now()-3*3600000),starterLocation:'rt',lastFeedRatio:2,nextFeedRatio:2});
 assert.equal(plain.controls.header,undefined,'no Find compatible times');
 const bake=new Date();bake.setDate(bake.getDate()+5);bake.setHours(18,0,0,0);
 const {controls:c}=setup({timingOverrides:{mix:+bake-26*3600000},planningMode:'last_fed',knownPeakTime:null,lastFedAge:'today',lastFedTime:new Date(Date.now()-3*3600000),starterLocation:'rt',lastFeedRatio:2,nextFeedRatio:2,onStarterPeakTimeChange:p=>peaks.push(p),onStarterEventsChange:e=>eventPlans.push(e),onChange:(s,b,blocks,options)=>{if(options?.starterPlan)eventPlans.push(options.starterPlan.events);}});
 assert.ok(c.header,'a pinned mix offers the way back to the recommendation');
 assert.equal(c.header.props.children,'Return to recommended times');
 c.header.props.onClick();
 const events=eventPlans.at(-1);assert.ok(events?.length,'Reset commits canonical events');
 const active=events.filter(e=>e.isActive&&e.bellPeakTime).sort((a,b)=>+b.time-+a.time)[0];
 assert.ok(active);assert.equal(+peaks.at(-1),+active.bellPeakTime,'published peak is final active feed, not historical starter peak');
});

test('yesterday ambient feed can reset its future plan without inventing completed refreshes',t=>{
 t.mock.timers.enable({apis:['Date'],now:new Date('2026-09-27T11:57:00Z')});
 const bake=new Date('2026-09-30T01:00:00Z'),start=new Date('2026-09-28T21:00:00Z');
 let committed;
 const args={styleKey:'sourdough',mode:'simple',recipeGenerated:false,sessionRestored:false,confirmedPlan:false,startTime:start,eatTime:bake,planningMode:'last_fed',knownPeakTime:null,lastFedAge:'yesterday',lastFedTime:new Date('2026-09-27T03:00:00Z'),starterLocation:'rt',lastFeedRatio:1,nextFeedRatio:1,ratioMode:'recommend',onChange:(s,b,blocks,o)=>{if(o?.starterPlan)committed={start:s,events:o.starterPlan.events};}};
 // Round 28: the reset is offered from a pinned time (no "Find compatible times").
 const first=setup({...args,timingOverrides:{mix:+start}});first.controls.header?.props.onClick();
 assert.ok(committed);
 const second=setup({...args,startTime:committed.start,savedStarterEvents:committed.events,sessionRestored:true,recipeGenerated:true});
 assert.equal(second.controls.notice,undefined,'the committed delayed single feed validates itself without adding a new refresh');
 assert.ok(second.controls.check('mix',+committed.start));
});

test('week-old fridge Reset plan validates its exact refresh and final feed after reload',t=>{
 t.mock.timers.enable({apis:['Date'],now:new Date('2026-09-25T00:49:00Z')});
 const bake=new Date('2026-09-30T10:00:00Z'),start=new Date(+bake-26*3600000);
 let committed;
 const blocks=Array.from({length:6},(_,i)=>({from:new Date(Date.parse('2026-09-25T15:00:00Z')+i*86400000),to:new Date(Date.parse('2026-09-25T23:00:00Z')+i*86400000),label:'Night '+i+' night'}));
 const args={styleKey:'neapolitan',mixerType:'spiral',numItems:4,kitchenTemp:22,fridgeTemp:5,recipeGenerated:false,sessionRestored:true,confirmedPlan:false,startTime:start,eatTime:bake,blocks,planningMode:'last_fed',knownPeakTime:null,lastFedAge:'week',lastFedTime:new Date(Date.now()-8*86400000),starterLocation:'fridge',lastFeedRatio:1,nextFeedRatio:1,ratioMode:'keep',timingOverrides:{mix:+start},onChange:(s,b,bs,o)=>{if(o?.starterPlan)committed={start:s,events:o.starterPlan.events};}};
 const first=setup(args);first.controls.header.props.onClick();assert.ok(committed);
 const second=setup({...args,startTime:committed.start,savedStarterEvents:committed.events,timingOverrides:{}});
 assert.equal(second.controls.notice,undefined,second.controls.notice&&renderToStaticMarkup(second.controls.notice));
});


test('confirmed sourdough mixing keeps its actual start and validates future actions',()=>{
 const start=new Date(Date.now()-60000),bake=new Date(+start+26*3600000);
 const base={startTime:start,eatTime:bake,knownPeakTime:start,completedMixAt:+start,startTimeInPast:true};
 const made=setup(base);
 assert.equal(made.controls.check('mix',+start),true);
 assert.equal(made.controls.check('mix',+start+900000),false,'actual mixing cannot move');
 const plan=utils.buildSchedule(start,bake,[],22,45,'hand','neapolitan',2);
 const future=plan.availabilityActions.find(action=>action.id==='bake');
 assert.ok(future);
 const blocked=setup({...base,blocks:[{from:future.at,to:new Date(+future.at+60000),label:'Busy'}]});
 assert.equal(blocked.controls.check('mix',+start),false,'completed mixing does not excuse a later conflict');
});

test('missed-feed recovery commits an actionable future feed rather than another feed at now',()=>{
 const bake=new Date(Math.ceil((Date.now()+36*3600000)/900000)*900000),start=new Date(+bake-26*3600000);
 const {controls:c,effects}=setup({eatTime:bake,startTime:start,replanRequested:true,planningMode:'last_fed',knownPeakTime:null,lastFedAge:'days23',lastFedTime:new Date(Date.now()-48*3600000),starterLocation:'rt',lastFeedRatio:2,nextFeedRatio:2,timingOverrides:{mix:+start}});
 assert.ok(c.header);
 c.header.props.onClick();
 const committed=effects.filter(args=>args[3]?.starterRecoveryResolved).at(-1);
 assert.ok(committed,'only a validated replacement clears recovery');
 const feeds=committed[3].starterPlan.events.filter(e=>['refresh','intermediate_refresh','pre_mix'].includes(e.kind));
 assert.ok(feeds.length);assert.ok(feeds.every(e=>+e.time>Date.now()));
 for(const feed of feeds.filter(e=>e.kind!=='intermediate_refresh'))assert.equal(committed[3].timingOverrides[feed.kind==='refresh'?'refresh':'feed'],+feed.time,'recovery anchor must persist with its plan');
 const restored=setup({eatTime:bake,startTime:committed[0],replanRequested:false,planningMode:'last_fed',knownPeakTime:null,lastFedAge:'days23',lastFedTime:new Date(Date.now()-48*3600000),starterLocation:'rt',lastFeedRatio:2,nextFeedRatio:2,timingOverrides:committed[3].timingOverrides,savedStarterEvents:committed[3].starterPlan.events});
 assert.ok(restored.controls.anchors.filter(a=>['starter:refresh','starter:pre_mix','starter:intermediate_refresh'].includes(a.id)).every(a=>a.at>Date.now()),'restored feed anchors stay in the future');
 assert.equal(+committed[1],+bake);
});

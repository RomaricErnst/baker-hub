const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
require('./load-production.cjs');
const {chronologicalBlocks}=require('../app/utils/scheduleAvailability.ts');
const {findFixedBakeSchedule,recommendPreferment}=require('../app/utils/scheduleEdit.ts');
const H=3600000,now=Date.parse('2026-10-03T15:25:00Z');
const original=new Date('2026-10-03T23:40:00Z'),bake=new Date('2026-10-04T20:31:00Z');
const night={from:new Date('2026-10-03T23:00:00Z'),to:new Date('2026-10-04T07:00:00Z'),label:'Saturday night'};
const source=fs.readFileSync('app/components/SchedulePicker.tsx','utf8');
const tree=ts.createSourceFile('SchedulePicker.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
// Round 8 (D1): the biga's storage order and the chosen-storage note live beside them.
// Round 15: the recommendation itself is the module's (commercialPlanRecommendation, read with the picker's planCtx).
// Round 56: the replan is a generator run to its end for a commercial dough (runSync).
const names=['runSync','applyAndUpdate','replanCurrentSchedule','replanCurrentScheduleNowG','commercialRecommendation','poolishLadder','noteChosenStorage','recommendBiga','bigaModes',
 'commercialPlanRecommendation','poolishLadderFor','bigaPlanModes'],declarations=[];
function visit(n){if(ts.isFunctionDeclaration(n)&&names.includes(n.name?.text))declarations.push(n.getText(tree).replace(/^export /,''));ts.forEachChild(n,visit);}visit(tree);
function harness(overrides={}){
 const writes=[];
 class Clock extends Date{static now(){return now;}}
 const c={chronologicalBlocks,Date:Clock,isSourdough:false,recipeGenerated:false,eatTimeSet:true,startTimeInPast:false,execution:undefined,mixExecution:undefined,completedMixAt:undefined,replanRequested:false,hasPrefActive:true,
  pendingStart:original,startTime:original,savedPrefOffsetHours:undefined,pendingEatTime:bake,prefOffsetH:8,_optimalMix:(+bake-original)/H,
  prefermentType:'poolish',poolishStorage:'auto',poolishPeakAtMix:undefined,kitchenTemp:22,prefGoesInFridge:false,styleKey:'neapolitan',fridgeTemp:5,
  manualTimesRef:{current:overrides},solverNotifyBudgetRef:{current:{}},ratioApplyHistoryRef:{current:[]},
  draftOverridesRef:{current:{}},solverBlocksRef:{current:[]},resumeFrozenRef:{current:false},acceptedBakeRef:{current:0},movedBakeRef:{current:null},
  findFixedBakeSchedule,recommendPreferment,getPrefOptH:()=>8,
  // Round 7: the preferment window seeds through prefTargetH (the planner's optimum without a baker yeast) and prefYeastModes (null without one).
  prefTargetH:()=>8,prefYeastModes:()=>null,prefYeastTimingFor:()=>null,prefYeastPctOverride:undefined,onChange:(start,bake,blocks,options)=>writes.push({start,bake,blocks,options})};
 // Round 9 (owner): no entered amount here, so the picker's entry night preference is off.
 // Round 55: one replan's searches share a wall-clock budget (searchDeadlineRef, REPLAN_SEARCH_BUDGET_MS).
 c.searchDeadlineRef={current:null};c.REPLAN_SEARCH_BUDGET_MS=4000;c.performance=performance;
 // Round 140: the automatic plan comes first; without one (here) the search below answers, as before.
 c.yeastPctOverride=undefined;c.fridgeTimeH=undefined;c.automaticCommercialPlan=()=>({kind:'none',times:null});
 c.entryNightRuleOn=()=>false;c.entryNightOnRef={current:false};
 c.setAlgoChoseFridge=()=>{};c.setBigaChoseCool=()=>{};c.bigaStorage='auto';c.bigaCoolAllowed=false;
 for(const name of ['MovedNote','BlockerNote','StarterPins','EditingRow','EditingEnabled','EditBaseTimes','LocalBlocks','SearchFailed','StartComputed','PrefAlgoRed','WindowTooShort'])c['set'+name]=()=>{};
 c.setPendingStart=v=>{c.pendingStart=v;};c.setPrefOffsetH=v=>{c.prefOffsetH=v;};
 c.commercialCandidateInput=(blocks,inFridge,start=c.pendingStart)=>({id:'mix',at:start,start,bake,now,prefHours:c.prefOffsetH,
  hasPreferment:true,prefWarmupHours:0,prefWindow:{min:7,max:10},supported:true,blocks,kitchenTemp:22,
  preheatMin:45,mixerType:'hand',styleKey:'neapolitan',numItems:4,
  window:()=>({from:original,to:new Date('2026-10-04T10:00:00Z')}),methodValid:()=>true});
 c.planCtx=()=>({prefermentType:c.prefermentType,poolishStorage:c.poolishStorage,bigaStorage:c.bigaStorage,kitchenTemp:c.kitchenTemp,execution:c.execution,
  completedMixAt:c.completedMixAt,poolishPeakAtMix:c.poolishPeakAtMix,prefInFridge:c.prefGoesInFridge,prefEnteredModes:c.prefYeastModes(true),prefYeastEntered:false});
 c.commercialPlanInput=(ctx,blocks,inFridge,start)=>c.commercialCandidateInput(blocks,inFridge,start);
 c.planPrefTargetH=()=>c.prefTargetH();c.bigaCoolOffered=()=>c.bigaCoolAllowed;
 vm.createContext(c);vm.runInContext(ts.transpileModule(declarations.join('\n'),{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText,c);
 return {c,writes};
}
test('actual availability handler returns automatic poolish/mixing to recommendation after Nights off',()=>{
 const {c,writes}=harness();c.applyAndUpdate([night]);
 assert.notEqual(+c.pendingStart,+original);assert.equal(+writes.at(-1).bake,+bake);
 c.applyAndUpdate([]);assert.equal(+c.pendingStart,+original);assert.equal(c.prefOffsetH,8);
 assert.equal(+c.pendingStart-c.prefOffsetH*H,Date.parse('2026-10-03T15:40:00Z'));
 assert.equal(Object.keys(writes.at(-1).options.timingOverrides).length,0);
 c.applyAndUpdate([night]);c.applyAndUpdate([]);assert.equal(+c.pendingStart,+original);
});
test('availability recalculation preserves explicit mixing and locked poolish choices',()=>{
 const mix=Date.parse('2026-10-04T07:00:00Z'),pref=mix-8*H-15*60000;
 const overrides={mix,pref,prefLocked:true},{c,writes}=harness(overrides);
 c.pendingStart=new Date(mix);c.prefOffsetH=8.25;
 c.applyAndUpdate([night]);c.applyAndUpdate([]);
 assert.equal(+c.pendingStart,mix);assert.equal(+c.pendingStart-c.prefOffsetH*H,pref);
 assert.deepEqual(writes.at(-1).options.timingOverrides,overrides);
});
test('availability edits preserve already-started preparation',()=>{
 const {c,writes}=harness();c.recipeGenerated=true;c.pendingStart=new Date(now+H);c.prefOffsetH=8;
 c.applyAndUpdate([]);assert.equal(+c.pendingStart,now+H);assert.equal(writes.at(-1).options.preservePlan,true);
});
test('a chosen poolish storage limits the planner to that storage',()=>{
 for(const [storage,expected] of [['auto',[true,false]],['fridge',[true]],['room',[false]]]){
  const {c}=harness();c.poolishStorage=storage;const seen=[];
  c.recommendPreferment=(choices,...rest)=>{seen.push(...choices.map(choice=>choice.inFridge));return recommendPreferment(choices,...rest);};
  c.commercialRecommendation([],{});
  assert.deepEqual(seen,expected,storage);
 }
});

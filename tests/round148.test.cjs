// Round 148 (1 Jan 2027): the fifth group's second visit. Words, grams and steps; the engine is untouched.
const {test}=require('node:test'),a=require('node:assert/strict');
require('./load-production.cjs');
const {starterBuild,REFEED_SHARE}=require('../app/utils/starterBuild.ts'),{recipeStages}=require('../app/utils/recipeStages.ts'),{shiftStarterPlanAfterSecondFeed}=require('../app/utils/bakeExecution.ts');
const {BREAD_PROTOCOLS}=require('../app/utils/breadProfiles.ts');
const H=3600000;
test('a feed given again keeps the grams its step asked for, on the recipe too',()=>{
  const b=starterBuild(230*REFEED_SHARE,230*REFEED_SHARE,1),made={seed:b.seed,flour:b.flour},at=Date.parse('2027-01-09T08:20:00Z');
  const fed={kind:'pre_mix',time:new Date(at-13*H),bellPeakTime:new Date(at-H)};
  const e=shiftStarterPlanAfterSecondFeed([{kind:'last_fed',time:new Date(at-200*H)},fed],fed,at,at,undefined,()=>'free',made).events[1];
  a.deepEqual(e.made,made);
  const levain=recipeStages({flour:900,water:600,salt:20,sourdough:{starterGramsMid:230,starterGramsMax:230}},1,made).find(s=>s.key==='levain');
  a.deepEqual(levain.rows.map(r=>r.grams),[b.seed,b.flour,b.flour]);
});
test('a focaccia rising in its tray is covered',()=>{a.match(BREAD_PROTOCOLS.focaccia.proof.en[0],/^Cover the tray/);a.match(BREAD_PROTOCOLS.focaccia.proof.fr[0],/^Couvrez la plaque/);});
test('balls shaped early: the fridge, moved up with them, is still the next thing to do',()=>{
  const {clockMark,rowStep}=require('../app/utils/guideProgress.ts'),M=60000,t0=Date.parse('2027-01-08T20:00:00Z');
  const s=(step,min,o={})=>({step,at:t0+min*M,phase:'preparation',action:true,done:false,...o});
  const steps=[s(1,0,{done:true,mix:true}),s(2,40,{action:false}),s(3,135,{done:true}),s(4,122),s(5,1380),s(6,1470,{phase:'cooking'}),s(7,1515,{phase:'cooking'})];
  for(const now of [115,123,140,200]){a.equal(clockMark(steps,t0+now*M).step,4,`${now} min`);a.equal(rowStep(steps,t0+now*M).step,4);}
  // The fridge ticked: the take-out.
  a.equal(clockMark(steps.map(x=>x.step===4?{...x,done:true}:x),t0+200*M).step,5);
});
test('a short mix is not left before it ends, and the oven late asks the baker who ticks nothing',()=>{
  const {clockMark,openHandStep}=require('../app/utils/guideProgress.ts'),M=60000,t0=Date.parse('2027-01-15T07:00:00Z');
  const s=(step,min,o={})=>({step,at:t0+min*M,phase:'preparation',action:true,done:false,...o});
  const steps=[s(1,0,{mix:true}),s(2,7,{action:false}),s(3,45),s(4,690),s(5,720,{phase:'cooking'}),s(6,780,{phase:'cooking'})];
  for(const min of [5,8,12,15])a.equal(clockMark(steps,t0+min*M).step,1,`${min} min`);
  a.equal(openHandStep(steps,t0+725*M),null);a.equal(openHandStep(steps,t0+750*M).step,4);a.equal(openHandStep(steps,t0+781*M),null);
});
test('a focaccia that has cooled is over, as every bread',()=>{
  const J=require('../app/lib/localJournal.ts'),eat=Date.parse('2027-01-15T20:00:00Z');
  const e={id:'f',bakeType:'bread',styleKey:'focaccia',numItems:1,itemWeight:700,eatTime:eat,session:{recipeGenerated:true,ovenType:'standard_bread'}};
  a.equal(J.journalBakeOver(e,eat+30*60000),false);a.equal(J.journalBakeOver(e,eat+55*60000),true);
});

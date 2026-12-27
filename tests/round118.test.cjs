// Round 118, 27 Dec 2026: what keeps the science under 8.5 (round 116). CLAUDE.md, "Round 118".
process.env.TZ='Europe/Paris';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
require('./load-production.cjs');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const G=require('../app/utils/guideProgress.ts'),{onTimeMs}=require('../app/utils/remainingPlan.ts');
const MIN=60000,H=60*MIN;

test('4: the mix is asked about after its own length and 15 minutes; until then it is held, never asked',()=>{
  // A 45-minute mix at 8:30pm, a fold at 9:45pm, the fridge at 10:15pm.
  const t=+new Date(2027,0,15,20,30),steps=(more={})=>[{step:1,at:t,phase:'preparation',action:true,done:false,mix:true,askAfterMs:onTimeMs(0.75),...more},{step:2,at:t+45*MIN,phase:'preparation',done:false},{step:3,at:t+105*MIN,phase:'preparation',action:true,done:false}];
  a.equal(G.openMixQuestion(steps(),t+14*MIN,{}),null);
  for(const m of [17,30,45,60])a.deepEqual((q=>[q.step.step,q.due])(G.openMixQuestion(steps(),t+m*MIN,{})),[1,false],String(m));
  for(const m of [61,200])a.deepEqual((q=>[q.ask,q.due])(G.openMixQuestion(steps(),t+m*MIN,{})),['mix',true],String(m));
  a.equal(G.openMixQuestion(steps({done:true}),t+61*MIN,{}),null);
  // A plan saved before the length was: 15 minutes, as before.
  a.equal(G.openMixQuestion(steps({askAfterMs:undefined}),t+17*MIN,{}).due,true);
  a.match(read('app/lib/localJournal.ts'),/\.\.\.\(open\.due \? \{ ask: open\.ask \} : \{\}\)/);
});

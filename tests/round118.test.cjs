// Round 118, 27 Dec 2026: what keeps the science under 8.5 (round 116). CLAUDE.md, "Round 118".
process.env.TZ='Europe/Paris';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {utils:U}=require('./load-production.cjs');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const G=require('../app/utils/guideProgress.ts'),{onTimeMs}=require('../app/utils/remainingPlan.ts');
const L=require('../app/utils/lateShaping.ts');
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

test('1: balls shaped late: the recorded times, the true fridge, a later take-out back towards the band',()=>{
  // Kenji (round 116, p3): 29 °C, shaped 1 h 45 late, about 25 % more fermentation than planned.
  const D=(d,h,m=0)=>new Date(2027,0,d,h,m),plan=U.buildSchedule(D(15,8,45),D(16,18),[],29,60,'hand','neapolitan',6,1,false,1,undefined,'all');
  const heq=p=>U.doughThermalPath(p,6,260,65,29,6,23).heq,out=U.ballTimeOut('neapolitan',29),shape=+plan.divideBallTime,cold=+plan.coldRetard2Start,exit=+plan.coldRetard2End;
  const run=(ticks,busy=()=>false)=>L.withRecordedShaping(plan,L.shapingFacts(plan,ticks),{heq,minOutH:out.minH,maxOutH:out.maxH,busy});
  // Nothing recorded, or within 15 minutes: the very same plan.
  for(const ticks of [null,{},{[shape]:shape+10*MIN,[cold]:cold+15*MIN}]){const r=run(ticks);a.equal(r.plan,plan);a.equal(r.note,null);}
  const late=run({[shape]:shape+105*MIN,[cold]:cold+105*MIN});
  a.ok(Math.abs(heq({...late.plan,coldRetard2End:plan.coldRetard2End})/heq(plan)-1.29)<0.05);
  a.equal(+late.plan.coldRetard2End,+plan.bakeStart-out.minH*H,'never under the shortest time out');
  a.equal(late.note.inBand,false);a.match(L.shapingNoteLine(late.note,false,false),/^Shaped late: take the balls out at 5:00pm instead of 4:15pm; they will have risen more than planned\.$/);
  // The actions every row, line and calendar read carry the recorded times; the planned fields (the ticks' keys) stay.
  const act=id=>+late.plan.availabilityActions.find(x=>x.id===id).at;
  a.deepEqual([act('divide'),act('cold-in-2'),act('cold-out-2')],[shape+105*MIN,cold+105*MIN,+late.plan.coldRetard2End]);
  a.deepEqual([+late.plan.divideBallTime,+late.plan.coldRetard2Start],[shape,cold]);
  a.ok(Math.abs(late.plan.totalColdHours+late.plan.totalRTHours-plan.totalColdHours-plan.totalRTHours)<1e-9);
  // Only the shaping ticked so far: the fridge follows it by the planned interval.
  a.equal(+run({[shape]:shape+105*MIN}).plan.recorded.chilledAt,shape+105*MIN); // round 125: tapped when done, so into the fridge then
  // Half an hour late: one quarter hour brings it back; not into a busy time.
  const half={[shape]:shape+45*MIN,[cold]:cold+45*MIN},r=run(half);
  a.ok(+r.plan.coldRetard2End>exit);
  a.notEqual(+run(half,t=>t===+r.plan.coldRetard2End).plan.coldRetard2End,+r.plan.coldRetard2End);
  // Early: more warm-up, never past the balls' own limit.
  const early=run({[cold]:cold-60*MIN});
  a.ok(+early.plan.coldRetard2End<exit&&+early.plan.coldRetard2End>=+plan.bakeStart-out.maxH*H);a.match(L.shapingNoteLine(early.note,false,true),/^Mise au frigo en avance\u00a0: sortez les pâtons à /);
  // Ticked after the planned take-out: it says nothing about when it was done.
  a.equal(L.shapingFacts(plan,{[shape]:exit+H}),null);
});

test('3: a first-time baker\'s suggested bakes are planned with Asleep, on by default',()=>{
  const picker=read('app/components/SchedulePicker.tsx');
  a.doesNotMatch(picker,/loadProfile\(\)\?\.blockers(?!\s*\?\?|\?\.\[key\] \?\?)/,'every read falls back to DEFAULT_BLOCKERS');
});

test('2: a dough never put in the fridge: the model says whether it still holds, the sources how to save it',()=>{
  const D=(d,h,m=0)=>new Date(2027,0,d,h,m),plan=U.buildSchedule(D(15,20,30),D(16,20),[],21,60,'hand','neapolitan',6,1,false,1,undefined,'off');
  const heq=p=>U.doughThermalPath(p,6,260,65,21,6,23).heq,inAt=+plan.coldRetard1Start,share=h=>L.leftOutShare(plan,1,inAt+h*H,heq);
  a.ok(share(2)<0.7&&share(4)<1.1&&share(9)>1.3,[2,4,9].map(share).join());
  a.ok([1,2,4,6,9].map(share).every((x,i,all)=>!i||x>all[i-1]));
  const clock=ms=>new Date(ms).getHours()+'h',hours=h=>h+' h',line=(o,fr=false)=>L.leftOutLine({share:1.4,spell:2,sourdough:false,bread:false,untilChill:null,restH:2.25,...o},clock,hours,fr);
  a.equal(line({share:1.05}),'Chill it now: the plan still holds.');
  a.equal(line({spell:1}),'It has risen too far: press all the air out before you shape, then follow the plan.');
  a.equal(line({untilChill:+D(16,17)}),'They have risen too far: press the air out and shape the balls again, then chill until 17h.');
  a.equal(line({}),'They have risen too far: press the air out and shape the balls again, then let rise 2.25 h before baking.');
  a.match(line({sourdough:true},true),/ne se rattrape qu’en quelques heures/);
});

// Round 152 (2 Jan 2027, second visits of the sixth group). Display only: no plan or amount changes.
process.env.TZ='Asia/Singapore';
const {test}=require('node:test'),a=require('node:assert/strict');
require('./load-production.cjs');
const {homeTarget}=require('../app/lib/localJournal.ts');
const D=(h,m=0,d=8)=>+new Date(2027,0,d,h,m);
test('a ticked fold says the dough was mixed: Home never goes back to Start Dough (Tomás)',()=>{
  const store={};globalThis.window=globalThis.window??globalThis;
  globalThis.localStorage={getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v);},removeItem:k=>{delete store[k];}};
  const entry={id:'b1',eatTime:D(20,0,9),session:{bakeType:'pizza',yeastType:'fresh'}};
  const plan={steps:[{step:1,at:D(12,0,7),phase:'dough',action:true,done:true,title:'Make Biga',asks:'biga'},{step:2,at:D(18,30),phase:'dough',action:true,mix:true,done:false,title:'Start Dough'},
    {step:3,at:D(19),phase:'dough',action:false,done:false,title:'Let the dough rise'},{step:4,at:D(21),phase:'dough',action:true,done:false,title:'Divide and shape'},{step:9,at:D(20,0,9),phase:'cooking',action:true,done:false,title:'Bake the pizzas'}],
    folds:[{id:'fold-1',at:D(19,30),title:'Fold 1'},{id:'fold-2',at:D(20),title:'Fold 2'}],mixClosesAt:D(16,30,9)};
  const at=(h,m)=>homeTarget(entry,plan,D(h,m),'en');
  a.equal(at(19,25).ask,'mix');
  store['bh_guide_done_v2:'+JSON.stringify({bake:'b1'})+':folds']=JSON.stringify(['fold-1']);
  const t=at(20,4);a.equal(t.label,'Fold 2');a.equal(t.current,true);a.equal(t.aside,undefined);
  a.notEqual(at(19,45).label,'Start Dough');
});

test('the strip reads the fridge as it was ticked, and only then (Oliver)',()=>{
  const {utils}=require('./load-production.cjs'),{ownFridgeTimes,actionsAsTicked,withRecordedShaping,shapingFacts}=require('../app/utils/lateShaping.ts'),{lineSpells}=require('../app/utils/bakeLine.ts');
  const plan=utils.buildSchedule(new Date(D(16)),new Date(D(9,0,9)),[],25,30,'hand','brioche',1,1,false,1,undefined,'all');
  const from=plan.coldRetard1Start??plan.coldRetard2Start,own=ownFridgeTimes(plan,{[String(+from)]:+from+150*60000});
  a.equal(own.chilled.get(+from),+from+150*60000);
  a.equal(actionsAsTicked(plan,ownFridgeTimes(plan,{[String(+from)]:+from+600000})),null,'on time: the plan itself');
  const cold=acts=>lineSpells({actions:acts,bakeAt:plan.bakeStart,start:new Date(D(16)),locale:'en'}).filter(s=>s.kind==='fridge').reduce((t,s)=>t+(+s.to-+s.from),0);
  a.ok(cold(plan.availabilityActions)-cold(actionsAsTicked(plan,own))>=140*60000);
});

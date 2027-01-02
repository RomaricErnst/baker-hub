// Round 155 (2 Jan 2027, first visits of the seventh group). Display and answers only: no plan made ahead changes.
process.env.TZ='Asia/Singapore';
const {test}=require('node:test'),a=require('node:assert/strict');
const {utils}=require('./load-production.cjs');
const {homeTarget,liveBakeRows}=require('../app/lib/localJournal.ts');
const {ownFridgeTimes,actionsAsTicked,withRecordedShaping,shapingFacts,riseWaitKey}=require('../app/utils/lateShaping.ts');
const D=(h,m=0,d=8)=>+new Date(2027,0,d,h,m),store={};
globalThis.window=globalThis.window??globalThis;
globalThis.localStorage={getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v);},removeItem:k=>{delete store[k];}};
const steps=[{step:1,at:D(10,30),phase:'preparation',action:true,mix:true,done:false,title:'Start Dough'},{step:2,at:D(11),phase:'preparation',action:false,done:false,title:'Let the dough rise'},
  {step:3,at:D(14,45),phase:'preparation',action:true,done:false,title:'Divide and shape into balls'},{step:4,at:D(15),phase:'preparation',action:false,done:false,title:'Let the balls rise'},
  {step:5,at:D(18,15),phase:'cooking',action:true,done:false,title:'Preheat the oven'},{step:6,at:D(19),phase:'cooking',action:true,done:false,title:'Bake the pizzas'}];
test('nothing ticked, 45 min late to shape: Home asks about the shaping, not the mix (Hannah)',()=>{
  const entry={id:'h',eatTime:D(19),session:{bakeType:'pizza',yeastType:'instant'}},t=homeTarget(entry,{steps,mixClosesAt:D(18,15)},D(15,46),'en');
  a.equal(homeTarget(entry,{steps,mixClosesAt:D(18,15)},D(15,31),'en').label,'Divide and shape into balls');
  a.equal(t.open,'Divide and shape into balls: done?');a.equal(t.aside,undefined);
  a.equal(homeTarget(entry,{steps,mixClosesAt:D(18,15)},D(12),'en').aside??homeTarget(entry,{steps,mixClosesAt:D(18,15)},D(12),'en').ask,'mix','before it, the mix is still the question');
});
test('a bake ticked before its time keeps its place on Home (Élodie)',()=>{
  store['bh_guide_done_v2:'+JSON.stringify({bake:'e'})+':plan']=JSON.stringify({locale:'en',steps:steps.map(s=>({...s,done:true}))});
  const entry={id:'e',bakeType:'bread',styleKey:'brioche',itemWeight:500,numItems:2,eatTime:D(19),session:{recipeGenerated:true}};
  const [row]=liveBakeRows([entry],D(18,35),'en');a.ok(row&&row.cooling);
  a.equal(liveBakeRows([{...entry,bakeType:'pizza',styleKey:'neapolitan'}],D(18,35),'en')[0].rate,true);
});
test('a dough left out to rise as told leaves the fridge at its time; shaped late without it, at its shaping (Jonas)',()=>{
  const base={coldRetard1Start:new Date(D(22,30,7)),coldRetard1End:new Date(D(6,30)),divideBallTime:new Date(D(6,30)),coldRetard2Start:new Date(D(6,45)),coldRetard2End:new Date(D(10,30)),coldRetardEnd:new Date(D(10,30)),
    bulkFermStart:new Date(D(17,15,7)),finalProofStart:new Date(D(10,30)),bakeStart:new Date(D(11,15)),totalColdHours:11.75,totalRTHours:6,
    availabilityActions:[['cold-in',D(22,30,7)],['cold-out',D(6,30)],['divide',D(6,30)],['cold-in-2',D(6,45)],['cold-out-2',D(10,30)],['bake',D(11,15)]].map(([id,at])=>({id,at:new Date(at)}))};
  const o={heq:()=>1,minOutH:.75,maxOutH:0,busy:()=>false,keepOut:true},out=t=>+withRecordedShaping(base,shapingFacts(base,t),o).plan.availabilityActions.find(x=>x.id==='cold-out').at;
  const shape=String(D(6,30));
  a.equal(out({[shape]:D(8,34)}),D(8,34));a.equal(out({[shape]:D(8,34),[riseWaitKey(D(6,30))]:D(6,33)}),D(6,30));
});
test('one fridge spell, shaped as it comes out, late: the strip reads the real time out (Élodie)',()=>{
  const plan={coldRetard1Start:new Date(D(19,0,7)),coldRetard1End:new Date(D(6,45)),divideBallTime:new Date(D(6,45)),coldRetard2Start:null,coldRetard2End:null,bulkFermStart:new Date(D(17,35,7)),bakeStart:new Date(D(9)),
    availabilityActions:[{id:'cold-out',at:new Date(D(6,45))},{id:'divide',at:new Date(D(6,45)),end:new Date(D(7))}]};
  const own=ownFridgeTimes(plan,{[String(D(6,45))]:D(7,38)}),acts=actionsAsTicked(plan,own);
  a.equal(own.out,D(7,38));a.ok(acts.every(x=>+x.at===D(7,38)));a.equal(+acts[1].end,D(7,53));
  a.equal(actionsAsTicked(plan,ownFridgeTimes(plan,{[String(D(6,45))]:D(6,50)})),null);
});

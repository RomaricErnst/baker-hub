// Round 112 (24 Dec 2026): what a bread's bake time means, shaped breads in a hot kitchen, the mix question's side effects.
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
require('./load-production.cjs');
const S=require('../app/utils/servingTime.ts'),D=require('../app/data.ts');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const guide=read('app/components/BakeGuide.tsx'),page=read('app/[locale]/page.tsx');
const at=(h,m=0)=>new Date(2026,11,24,h,m);
const hm=d=>d&&`${d.getHours()}:${String(d.getMinutes()).padStart(2,'0')}`;

test('A1: the chosen time is the oven; out and the slices follow from the plan\'s own numbers',()=>{
 const loaf=S.breadTimes('pain_levain',900,at(19));
 assert.deepEqual([loaf.kind,hm(loaf.out),hm(loaf.slice)],['warm','19:50','20:50']); // 50 min in the oven, 1 h of cooling, on the five minutes (round 121)
 const baguette=S.breadTimes('baguette',320,at(19));
 assert.deepEqual([baguette.kind,hm(baguette.out),hm(baguette.slice)],['warm','19:25','19:45']);
 const whole=S.breadTimes('pain_complet',900,at(19));
 assert.deepEqual([whole.kind,hm(whole.slice)],['slice','22:50']);
 assert.equal(S.breadTimes('pain_seigle',750,at(19)).kind,'nextDay');
 const brioche=S.breadTimes('brioche',400,at(19));
 assert.equal(brioche.kind,'slice');assert.equal(+brioche.slice-+brioche.out,2*3600000); // round 146: about 2 h (America's Test Kitchen)
 assert.equal(S.breadTimes('brioche',900,at(19)).kind,'whenCool'); // no sourced time: none given
 for(const none of ['pita','greek_pita','piadina','focaccia','fougasse'])assert.equal(S.breadTimes(none,300,at(19)),null,none);
 const line=(kind,t,fr)=>S.breadLine(fr?'19h00':'7:00pm',fr?'19h50':'7:50pm',kind,t,fr).map(p=>p.join(' · '));
 assert.deepEqual(line('warm','8:50pm',false),['In the oven 7:00pm · out 7:50pm · warm slices from 8:50pm','Oven 7:00pm · out 7:50pm · warm slices 8:50pm','Oven 7:00pm · out 7:50pm · slice 8:50pm']);
 assert.deepEqual(line('warm','20h50',true),['Au four à 19h00 · sortie à 19h50 · tranches tièdes dès 20h50','Four 19h00 · sortie 19h50 · tranches tièdes 20h50','Four 19h00 · sortie 19h50 · tranches 20h50']);
 assert.equal(line('nextDay',null,false)[0],'In the oven 7:00pm · out 7:50pm · slice the next day');
 assert.equal(line('whenCool',null,true)[0],'Au four à 19h00 · sortie à 19h50 · à trancher à froid');
});

test('A1: the shown times sit on the five minutes, never before the real ones, and agree with each other',()=>{
 const dana=S.breadTimes('pain_levain',900,at(18,45));assert.deepEqual([hm(dana.out),hm(dana.slice)],['19:35','20:35']);
 for(const style of Object.keys(D.BREAD_STYLES))for(const w of [90,250,320,400,700,900,1000,1300])for(const m of [0,15,30,45]){
  const bake=at(19,m),t=S.breadTimes(style,w,bake);if(!t)continue;
  const cook=S.breadCookMinutes(style,w),from=S.breadCooling(style,w).from;
  assert.equal(+t.out%300000,0);assert.ok(+t.out>=+bake+cook*60000&&+t.out<+bake+(cook+5)*60000,`${style} ${w}`);
  if(!t.slice)continue;
  const ready=+bake+(cook+from)*60000;
  assert.equal(+t.slice%300000,0);assert.ok(+t.slice>=ready&&+t.slice<ready+300000,`${style} ${w}`);
  assert.ok(+t.slice>=+t.out);if(from%5===0)assert.equal(+t.slice-+t.out,from*60000); // "out" and "slices" are the cooling apart
 }
 assert.match(page,/return next\?fiveUp\(/); // a Dutch oven's last loaf too
});

test('A2: cooling is a range from its low end, and every slice time comes from one function',()=>{
 const r=(s,w,fr)=>S.breadCoolingRange(s,w,fr);
 assert.equal(r('pain_campagne',400),'1–2 h');assert.equal(r('pain_levain',900),'1–3 h');assert.equal(r('pain_levain',900,true),'1–3\u00a0h');
 assert.equal(r('pain_levain',1001),'3–4 h');assert.equal(r('pain_complet',900),'3–4 h');assert.equal(r('pain_seigle',750),'24 h');
 assert.equal(r('pain_au_seigle',800),'2–3 h');assert.equal(r('brioche',400),'2 h');assert.equal(r('brioche',900),null); // round 146

 // The short breads keep their values.
 assert.equal(r('baguette',320),'20–30 min');assert.equal(r('fougasse',400),'10–15 min');assert.equal(r('focaccia',700),'15 min');
 assert.equal(r('ciabatta',250),'30 min');assert.equal(r('bagel',110),'20 min');assert.equal(r('pain_viennois',200),'30–60 min');
 assert.match(guide,/`Warm slices after 1 h, cleanest after \$\{clean \/ 60\} h\.`/);
 assert.equal((page.match(/breadTimes\(/g)??[]).length,3); // the bake-time question, the clash sheet's options, the Recipe
 assert.doesNotMatch(page,/breadSliceMinutes|breadCoolingUpperMinutes/);
});

// ── B: shaped breads in a hot kitchen ──
const U=require('../app/utils.ts'),OP=require('../app/utils/ovenPreheat.ts'),SD=require('../app/utils/scheduleDraft.ts'),LB=require('../app/utils/leanBreadBake.ts');
const night=[{from:new Date(2026,11,25,23),to:new Date(2026,11,26,7),label:'Fri night'}],noon=new Date(2026,11,26,12);
const build=(T,style='baguette',blocks=night,h=15)=>U.buildSchedule(new Date(+noon-h*3600000),noon,blocks,T,30,'hand',style,3,1,false,1,undefined,'all');

test('B2: at 28 °C and above the oven goes on one hour before the bake; every dough time stands',()=>{
 for(const T of [28,31,35]){
  const plan=build(T),hot=OP.withHotProofPreheat(plan,'baguette',T,night);
  assert.equal(+hot.bakeStart-+hot.preheatStart,3600000,String(T));assert.equal(hot.hotPreheatExtraMin,30);
  const dough=s=>JSON.stringify({...s,preheatStart:0,hotPreheatExtraMin:undefined,availabilityActions:s.availabilityActions.filter(a=>a.id!=='preheat')});
  assert.equal(dough(hot),dough(plan));
  assert.equal(+hot.availabilityActions.find(a=>a.id==='preheat').at,+hot.preheatStart);
 }
 // Below 28 °C, a pizza, a griddle bread or a bread already heating for an hour: the very same plan.
 assert.equal(OP.withHotProofPreheat(build(27),'baguette',27,night).hotPreheatExtraMin,undefined);
 const cool=build(27);assert.equal(OP.withHotProofPreheat(cool,'baguette',27,night),cool);
 const pizza=build(31,'neapolitan');assert.equal(OP.withHotProofPreheat(pizza,'neapolitan',31,night),pizza);
 const hour=U.withLongerPreheat(build(31),noon,30,night);assert.equal(OP.withHotProofPreheat(hour,'baguette',31,night),hour);
 // Never into a busy time, nor a plan judged otherwise: the oven's own start stands.
 const errand=[...night,{from:new Date(2026,11,26,10,45),to:new Date(2026,11,26,11,15),label:'Errand'}],kept=build(31,'baguette',errand);
 assert.equal(OP.withHotProofPreheat(kept,'baguette',31,errand),kept);
});
test('B2: over breads, kitchens, windows and busy times only the Preheat step moves, with no clash and no night step gained; the planner\'s verdicts are unchanged',()=>{
 const A=require('../app/utils/scheduleAvailability.ts');let moved=0;
 for(const style of Object.keys(D.BREAD_STYLES))for(const T of [24,28,31,34])for(const h of [8,15,26])for(const bakeH of [7,12,19])for(const blocks of [[],night]){
  const bake=new Date(2026,11,26,bakeH),start=new Date(+bake-h*3600000);
  const s=U.buildSchedule(start,bake,blocks,T,30,'hand',style,2),q=OP.withHotProofPreheat(s,style,T,blocks);
  if(q===s)continue;
  moved++;assert.ok(T>=28);
  assert.deepEqual(q.availabilityActions.filter(a=>a.id!=='preheat'),[...s.availabilityActions].sort((a,b)=>+a.at-+b.at).filter(a=>a.id!=='preheat'));
  assert.equal(q.availabilityConflicts.length,s.availabilityConflicts.length);
  assert.equal(A.newNightHandsOn(q.availabilityActions,blocks).length,A.newNightHandsOn(s.availabilityActions,blocks).length);
  assert.ok(+q.preheatStart>=+s.finalProofStart);
 }
 assert.ok(moved>50,String(moved));
 // A draft is judged on the plan before the oven moves, and shown with it.
 const src=read('app/utils/scheduleDraft.ts');
 assert.match(src,/const found=assessDraft\(input,cache\);\n  return found\.schedule\?\{\.\.\.found,schedule:withHotProofPreheat/);
 const draft=SD.assessScheduleDraft({start:new Date(+noon-15*3600000),bake:noon,blocks:night,kitchenTemp:31,preheatMin:30,mixerType:'hand',styleKey:'baguette',numItems:3,planLadder:'all',from:new Date(+noon-16*3600000),to:new Date(+noon-14*3600000),methodValid:true,now:0});
 assert.equal(+draft.schedule.bakeStart-+draft.schedule.preheatStart,3600000);
});
test('B1, B2: the test starts with the oven; one preheat value on its step',()=>{
 assert.match(guide,/const pokeAt = isBread && schedule\?\.preheatStart \? \+schedule\.preheatStart : /);
 assert.match(guide,/isBread && kitchenTemp >= HOT_PROOF_KITCHEN_C \? \[\{ bold: l === 'fr' \? 'Prête plus tôt\\u00a0\? Remettez-la au frigo jusqu’à ce que le four soit chaud\.' : 'Ready early\? Back in the fridge until the oven is hot\.'/);
 for(const style of LB.LEAN_BREAD_STYLES)for(const oven of ['standard_bread','home_oven_stone_bread','dutch_oven','steam_oven'])for(const l of ['en','fr']){
  const card=LB.leanBreadBake(style,350,oven,2);if(!card)continue;
  const text=card.preheat[l].map(LB.withoutPreheatMinutes).map(x=>x.bold+' '+x.note).join(' ');
  assert.doesNotMatch(text,/\b(?:20|30) min|(?:for|pendant) 45 min/,`${style} ${oven} ${l}: ${text}`);
 }
});

// ── C: the mix question's side effects ──
const G=require('../app/utils/guideProgress.ts'),J=require('../app/lib/localJournal.ts'),X=require('../app/utils/bakeExecution.ts');
const MIN=60000,H=3600000,NOW=new Date(2026,11,25,20,0).getTime();
// Start Dough 8pm, rise, shaped 9:15pm, into the fridge 9:30pm, out Sat 10am, preheat 11am, bake noon; a fold at 9pm.
const steps=[{step:1,at:NOW,mix:true,action:true,phase:'preparation'},{step:2,at:NOW+35*MIN,phase:'preparation'},{step:3,at:NOW+75*MIN,action:true,phase:'preparation'},
 {step:4,at:NOW+90*MIN,action:true,phase:'preparation'},{step:5,at:NOW+14*H,action:true,phase:'preparation'},{step:6,at:NOW+15*H,action:true,phase:'cooking'},{step:7,at:NOW+16*H,action:true,phase:'cooking'}].map(s=>({done:false,...s}));
const ACTIONS=[['mix',0],['mix-finish',35*MIN],['fold-1',H],['divide',75*MIN],['cold-in-2',90*MIN],['cold-out-2',14*H],['preheat',15*H],['bake',16*H]].map(([id,d])=>({id,at:NOW+d}));
const TITLES=['','Start Dough','Let the dough rise','Divide and shape','Shaped dough into the fridge','Take the shaped dough out of the fridge','Preheat the oven','Bake'];
const titled=list=>list.map(s=>({...s,title:TITLES[s.step]}));
const entry=session=>({v:1,id:'b1',eatTime:NOW+16*H,rating:null,session:{recipeGenerated:true,startTime:NOW,eatTime:NOW+16*H,computedRecipe:{handsOn:ACTIONS},...session}});

test('C1: the question closes at the take-out, the preheat or the bake; a fold, the shaping and the fridge-in never close it',()=>{
 assert.equal(G.mixClosesAt(ACTIONS),NOW+14*H);
 assert.equal(G.mixClosesAt(ACTIONS.filter(a=>!a.id.startsWith('cold'))),NOW+15*H); // no fridge: the preheat
 assert.equal(G.mixClosesAt(ACTIONS.filter(a=>a.id==='mix'||a.id==='bake')),NOW+16*H);assert.equal(G.mixClosesAt([]),null);
 const closesAt=G.mixClosesAt(ACTIONS);
 for(const t of [16*MIN,H,76*MIN,91*MIN,5*H,14*H-MIN])assert.equal(G.openMixQuestion(steps,NOW+t,{closesAt})?.ask,'mix',String(t/MIN));
 for(const t of [14*H,14*H+5*MIN,15*H,16*H])assert.equal(G.openMixQuestion(steps,NOW+t,{closesAt}),null,String(t/MIN));
 // Then the clock leads as for any baker; nothing is done.
 assert.deepEqual(G.clockMark(steps,NOW+14*H+5*MIN),{step:5,kind:'now',held:false});
 assert.deepEqual(G.clockMark(steps,NOW+15*H+MIN),{step:6,kind:'now',held:false});
 assert.ok(steps.every(s=>!s.done));
 // Home: the same, from the guide's saved plan or, without one, the recipe's own moments.
 for(const plan of [{steps:titled(steps),mixClosesAt:closesAt},{steps:titled(steps)}]){
  const late=J.homeTarget(entry({}),plan,NOW+14*H-5*MIN,'en');assert.equal(late.ask,undefined);assert.equal(late.aside,'mix'); // round 126 (owner): the due step leads, the question beside it
  const t=J.homeTarget(entry({}),plan,NOW+14*H+5*MIN,'en');assert.equal(t.ask,undefined);assert.equal(t.label,'Take the shaped dough out of the fridge');
 }
});
test('C3: a poolish or biga never recorded is asked about first, on its own page; then the mix',()=>{
 for(const kind of ['poolish','biga']){
  const pref={step:0,at:NOW-12*H,action:true,phase:'preparation',asks:kind,done:false,title:'Make it'};
  const plan={steps:[pref,...titled(steps)],mixClosesAt:NOW+14*H};
  const first=J.homeTarget(entry({}),plan,NOW+H,'en');
  assert.deepEqual([first.ask??first.aside],[kind]);
  // Recorded: the mix's question, though the saved plan has not caught up.
  const then=J.homeTarget(entry({execution:{method:kind}}),plan,NOW+H,'en');
  assert.deepEqual([then.ask??then.aside],['mix']);
  assert.equal(J.homeTarget(entry({}),plan,NOW+14*H+MIN,'en').ask,undefined); // both close together
 }
});
test('C4: an answer to the question is not a tick: no more "Done?" holds than for a baker who never answered',()=>{
 const answered=steps.map(s=>s.mix?{...s,done:true,answer:true}:s),ticked=steps.map(s=>s.mix?{...s,done:true}:s);
 // Through the whole bake the mark is the clock's own, never held.
 for(let t=95*MIN;t<=16*H;t+=5*MIN){const m=G.clockMark(answered,NOW+t);assert.equal(m.held,false,String(t/MIN));assert.deepEqual(m,G.clockMark(steps,NOW+t),String(t/MIN));}
 // A baker who ticks along keeps round 3's hold (the shaping, during the wait after it).
 const wait=[...ticked.slice(0,3),{step:4,at:NOW+85*MIN,phase:'preparation',done:false},...ticked.slice(4)];
 assert.equal(G.clockMark(wait,NOW+87*MIN).held,true);
 assert.equal(G.clockMark(wait.map(s=>s.mix?{...s,answer:true}:s),NOW+87*MIN).held,false);
 // What makes an answer: the first record, more than 15 minutes late; a changed time keeps it; a start is not one.
 assert.deepEqual(X.lateAnswer(null,NOW,NOW+16*MIN),{answer:true});assert.deepEqual(X.lateAnswer(null,NOW,NOW+15*MIN),{});
 assert.deepEqual(X.lateAnswer({},NOW,NOW+5*H),{});assert.deepEqual(X.lateAnswer({answer:true},NOW,NOW+MIN),{answer:true});
 assert.deepEqual(X.lateAnswer(null,NOW,NOW+H,true),{});
 const plan=J.sessionClockPlan(entry({execution:{method:'none',answer:true}}),'en',NOW+H);
 assert.equal(plan.steps.find(s=>s.mix).answer,true);
});
test('C2: the Recipe\'s status card reads Home\'s question',()=>{
 assert.match(page,/return entry\?homeQuestion\(\{\.\.\.entry,eatTime:\+eatTime,session:\{\.\.\.entry\.session,execution,mixExecution\}\},executionClock,locale\):undefined;/);
 // Round 114: the status card is gone; the bar and the forward buttons read the same question.
 assert.match(page,/if\(homeAsk==='mix'\)return dueLine\(fr\?'Pétrir la pâte':'Start Dough'\);/);
 // (as above)
});

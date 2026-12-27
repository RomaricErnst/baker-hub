// Round 94 (21 Dec 2026, owner design "A clear way back into the bake"): home's order (homeLayout), a late mix asked
// about (missedMixStep), a draft's recipe without a journal entry (sessionJournalEntry), the draft flag.
const {test,beforeEach}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs');
require('./load-production.cjs');
const J=require('../app/lib/localJournal.ts');
const G=require('../app/utils/guideProgress.ts');
function storage(){const values=new Map();return {getItem:k=>values.has(k)?values.get(k):null,setItem:(k,v)=>values.set(k,String(v)),removeItem:k=>values.delete(k),key:i=>[...values.keys()][i]??null,get length(){return values.size;},values};}
beforeEach(()=>{global.localStorage=storage();});
const H=3600000,NOW=Date.UTC(2026,11,16,12);
const session=(over={})=>({version:1,savedAt:NOW,tab:'simple',bakeType:'pizza',styleKey:'neapolitan',bakeName:'',numItems:4,itemWeight:260,kitchenTemp:24,prefermentType:'none',startTime:NOW+20*H,eatTime:NOW+30*H,recipeGenerated:true,...over});
const entry=(id,over={},eat=NOW+30*H)=>({v:1,id,createdAt:NOW,updatedAt:NOW,bakeType:'pizza',styleKey:'neapolitan',bakeName:'',numItems:4,itemWeight:260,kitchenTemp:24,eatTime:eat,session:session({eatTime:eat,...over}),rating:null,note:'',photoIds:[],accountEventId:null});
const row=(id,at,extra={})=>({entry:entry(id),at,label:'Start Dough',current:at<=NOW,...extra});

test('homeLayout: the most urgent bake is the card, late key steps first, then by the next step time',()=>{
 const rows=[row('later',NOW+30*H),row('soon',NOW+5*H),row('now',NOW-10*60000),row('late',NOW-H,{ask:'mix'})];
 const home=J.homeLayout({rows,over:[],draft:true,now:NOW});
 assert.equal(home.primary.entry.id,'late');
 // Round 114: rows go up to the end of tomorrow (`homeSoonUntil`), then "My bakes · N planned" (it was 12 h).
 assert.deepEqual(home.soon.map(r=>r.entry.id),['now','soon','later']);
 assert.equal(home.more,0);assert.equal(home.again,null);assert.equal(home.draft,true);
 const until=J.homeSoonUntil(NOW);
 const edge=J.homeLayout({rows:[row('a',NOW+H),row('b',until),row('c',until+60000)],over:[],draft:false,now:NOW});
 assert.deepEqual([edge.primary.entry.id,edge.soon.map(r=>r.entry.id),edge.more],['a',['b'],1]);
 // Rate rows never reach home (ratings live in My bakes).
 const rate=J.homeLayout({rows:[{...row('r',NOW-3*H),rate:true}],over:[],draft:false,now:NOW});
 assert.equal(rate.primary,null);
});
test('homeLayout: rule B, one bake is the card and nothing else',()=>{
 const home=J.homeLayout({rows:[row('one',NOW+40*H)],over:[entry('old',{},NOW-50*H)],draft:false,now:NOW});
 assert.equal(home.primary.entry.id,'one');assert.deepEqual(home.soon,[]);assert.equal(home.more,0);
 // Round 110 (3.1, spec: "a finished, unrated bake stays on Home for 72 h"): the earlier bake, unrated 50 h ago, keeps
 // its way to the rating beside the card (it had none while another bake was under way); rated or older, nothing.
 assert.equal(home.again,null);assert.equal(home.rateLast,true);assert.equal(home.rate.id,'old');assert.equal(home.myBakes,false);
 const quiet=J.homeLayout({rows:[row('one',NOW+40*H)],over:[{...entry('old',{},NOW-50*H),rating:4},entry('older',{},NOW-80*H)],draft:false,now:NOW});
 assert.equal(quiet.rateLast,false);assert.equal(quiet.rate,null);assert.deepEqual(quiet.soon,[]);
});
test('homeLayout: after the bake, Bake again the last bake; "Rate your last bake" only while it is unrated (72 h)',()=>{
 const last=entry('last',{},NOW-14*H),older=entry('older',{},NOW-40*H);
 let home=J.homeLayout({rows:[],over:[older,last],draft:false,journalSize:2,now:NOW});
 assert.equal(home.again.id,'last');assert.equal(home.rateLast,true);assert.equal(home.myBakes,false);
 home=J.homeLayout({rows:[],over:[older,{...last,rating:4}],draft:false,journalSize:2,now:NOW});
 assert.equal(home.rateLast,false);assert.equal(home.myBakes,true); // an older bake to find in My bakes
 home=J.homeLayout({rows:[],over:[{...last,rating:4}],draft:false,journalSize:1,now:NOW});
 assert.equal(home.rateLast,false);assert.equal(home.myBakes,false); // the row would add nothing
 home=J.homeLayout({rows:[],over:[{...last,eatTime:NOW-80*H}],draft:false,journalSize:1,now:NOW});
 assert.equal(home.rateLast,false);
 // With upcoming work there is no Bake again; round 110 (3.1): the rating prompt stays (the finished bake left Home).
 home=J.homeLayout({rows:[row('next',NOW+3*H)],over:[last],draft:true,now:NOW});
 assert.equal(home.again,null);assert.equal(home.rateLast,true);assert.equal(home.rate.id,'last');
 // Round 110 (3.1): a bake whose dough exists keeps its row beyond 12 h; a plan not started is "more scheduled".
 home=J.homeLayout({rows:[row('a',NOW+H),{...row('loaf',NOW+60*H),started:true},row('plan',NOW+60*H)],over:[],draft:false,now:NOW});
 assert.deepEqual([home.soon.map(r=>r.entry.id),home.more],[['loaf'],1]);
});
test('missedMixStep: a mix late by more than 15 min, unticked, while the clock is still on it',()=>{
 const steps=[{step:1,at:NOW,mix:true,action:true,done:false,phase:'preparation'},{step:2,at:NOW+40*60000,action:false,done:false,phase:'preparation'},{step:3,at:NOW+150*60000,action:true,done:false,phase:'preparation'}];
 assert.equal(G.missedMixStep(steps,NOW+15*60000),null);
 assert.equal(G.missedMixStep(steps,NOW+16*60000).step,1);
 assert.equal(G.missedMixStep(steps,NOW+39*60000).step,1);
 // Round 104 (owner decision): the rise's time (a wait) no longer ends the question; the next action, a fold included, does.
 assert.equal(G.missedMixStep(steps,NOW+40*60000).step,1);
 assert.equal(G.missedMixStep(steps,NOW+148*60000).step,1); // due from a minute before its time, as the guide reads it
 assert.equal(G.missedMixStep(steps,NOW+60*60000,undefined,[NOW+75*60000]).step,1);
 assert.equal(G.missedMixStep(steps,NOW+75*60000,undefined,[NOW+75*60000]).step,1); // round 110 (owner, 24 Dec 2026): until the baker answers; a later step's time no longer ends it
 assert.equal(G.missedMixStep(steps,NOW+150*60000).step,1);
 assert.equal(G.missedMixStep(steps.map(s=>s.step===1?{...s,done:true}:s),NOW+30*60000),null);
 assert.equal(G.missedMixStep(steps.map(s=>s.step===2?{...s,done:true}:s),NOW+30*60000),null);
 assert.equal(G.missedStepQuestion('mix',false),'Did you mix the dough?');
 assert.equal(G.missedStepQuestion('mix',true),'Avez-vous pétri la pâte\u00a0?');
});
test('liveJournalBakes asks about a late mix, unless the session recorded it',()=>{
 const plan=steps=>JSON.stringify({locale:'en',steps});
 const st=[{step:1,at:NOW-H,mix:true,action:true,done:false,phase:'preparation',title:'Start Dough'},{step:2,at:NOW+20*60000,action:false,done:false,phase:'preparation',title:'Let the dough rise'},{step:3,at:NOW+2*H,action:true,done:false,phase:'preparation',title:'Divide and shape into balls'}];
 localStorage.setItem(J.JOURNAL_KEY,JSON.stringify([entry('a',{startTime:NOW-H},NOW+20*H),entry('b',{startTime:NOW-H,mixExecution:{actualAt:NOW-H,plannedAt:NOW-H}},NOW+20*H)]));
 for(const id of ['a','b'])localStorage.setItem('bh_guide_done_v2:'+JSON.stringify({bake:id})+':plan',plan(st));
 const rows=J.liveJournalBakes(NOW,'en');
 const a=rows.find(r=>r.entry.id==='a'),b=rows.find(r=>r.entry.id==='b');
 assert.deepEqual([a.ask,a.at,a.label,a.current],['mix',NOW-H,'Start Dough',true]);
 assert.equal(b.ask,undefined);
});
test('a fold due now, or ahead of the next step, names the row (design: "Now · Fold dough")',()=>{
 const st=[{step:1,at:NOW-3*H,mix:true,action:true,done:true,phase:'preparation',title:'Start Dough'},{step:2,at:NOW-2*H,action:false,done:false,phase:'preparation',title:'Let the dough rise'},{step:3,at:NOW+2*H,action:true,done:false,phase:'preparation',title:'Divide and shape into balls'}];
 const handsOn=[{id:'mix',at:NOW-3*H},{id:'fold-1',at:NOW-H},{id:'fold-2',at:NOW-10*60000},{id:'fold-3',at:NOW+30*60000},{id:'divide',at:NOW+2*H}];
 localStorage.setItem(J.JOURNAL_KEY,JSON.stringify([entry('f',{startTime:NOW-3*H,computedRecipe:{handsOn}},NOW+20*H)]));
 localStorage.setItem('bh_guide_done_v2:'+JSON.stringify({bake:'f'})+':plan',JSON.stringify({locale:'en',steps:st}));
 let r=J.liveJournalBakes(NOW,'en')[0];
 assert.deepEqual([r.label,r.at,r.current],['Fold 2',NOW-10*60000,true]); // a plan saved before fold pages: the plan's folds
 assert.equal(J.liveJournalBakes(NOW,'fr')[0].label,'Rabat 2');
 // Fold 2 ticked: fold 3 is ahead of the shaping.
 localStorage.setItem('bh_guide_done_v2:'+JSON.stringify({bake:'f'})+':folds',JSON.stringify(['fold-1','fold-2']));
 r=J.liveJournalBakes(NOW,'en')[0];
 assert.deepEqual([r.label,r.at,r.current],['Fold 3',NOW+30*60000,false]);
});
test('sessionJournalEntry: a draft recipe with no journal entry reads as one',()=>{
 const e=J.sessionJournalEntry(session({bakeName:'Pizza night'}),'draft-session');
 assert.deepEqual([e.id,e.bakeName,e.eatTime,e.numItems,e.rating],['draft-session','Pizza night',NOW+30*H,4,null]);
 assert.ok(J.journalBakeOver({...e,eatTime:NOW-3*H},NOW));
 assert.ok(!J.journalBakeOver({...e,eatTime:NOW-H},NOW));
});
test('page: no mini timeline, no Rate rows, no "unfinished", no "more planned" on home; the draft flag',()=>{
 const page=fs.readFileSync('app/[locale]/page.tsx','utf8').replace(/\/\/.*$/gm,'').replace(/\/\*[\s\S]*?\*\//g,'');
 assert.doesNotMatch(page,/BakeLineMini/);assert.doesNotMatch(page,/data-live-line/);assert.doesNotMatch(page,/'unfinished'/);
 assert.doesNotMatch(page,/more planned/);assert.doesNotMatch(page,/data-live-rate/);
 assert.match(page,/Start a new bake/);assert.match(page,/Nouvelle fournée/);/* round 114: the draft waits in My bakes, as "Draft" */ assert.match(fs.readFileSync('app/components/MyBakes.tsx','utf8'),/'Brouillon' : 'Draft'/);
 const session=fs.readFileSync('app/lib/session.ts','utf8');assert.match(session,/hiddenFromHome\?: boolean/);
});

// Owner review of #234: the card's label and the page its tap opens are one answer (homeTarget): the time the guide is
// opened at, and the title of the page that shows the step at that time (the guide's own `page`, or its fold page).
test('homeTarget: during a rise the card names the next action\'s page, never the rise; label and target are one step (EN and FR)',()=>{
 const plan=(fr)=>({steps:[
  {step:1,at:NOW-3*H,mix:true,action:true,done:false,phase:'preparation',title:fr?'Pétrir la pâte':'Start Dough',page:fr?'Pétrir la pâte':'Start Dough'},
  {step:2,at:NOW-2*H,action:false,done:false,phase:'preparation',title:fr?'Laisser lever la pâte':'Let the dough rise',page:fr?'Façonner et mettre au frigo':'Shape the balls and refrigerate'},
  {step:3,at:NOW+2*H,action:true,done:false,phase:'preparation',title:fr?'Diviser et façonner':'Divide and shape into balls',page:fr?'Façonner et mettre au frigo':'Shape the balls and refrigerate'},
  {step:4,at:NOW+2.25*H,action:true,done:false,phase:'preparation',title:fr?'Pâtons au réfrigérateur':'Shaped dough into the fridge',page:fr?'Façonner et mettre au frigo':'Shape the balls and refrigerate'},
  {step:5,at:NOW+20*H,action:true,done:false,phase:'cooking',title:fr?'Préchauffer le four':'Preheat the oven',page:fr?'Préchauffer le four':'Preheat the oven'}],
  folds:[{id:'fold-1',at:NOW-H,title:fr?'Rabat 1':'Fold 1'},{id:'fold-2',at:NOW-10*60000,title:fr?'Rabat 2':'Fold 2'}]});
 const e=entry('t',{startTime:NOW-3*H,mixExecution:{actualAt:NOW-3*H,plannedAt:NOW-3*H}},NOW+21*H);
 for(const fr of [false,true]){
  const loc=fr?'fr':'en',p=plan(fr);
  // A fold due now (the guide's held Now inside the rise): "Now · Fold 2", opened at its page's time.
  let t=J.homeTarget(e,p,NOW,loc);
  assert.deepEqual(t,{at:NOW-10*60000,label:fr?'Rabat 2':'Fold 2',current:true});
  assert.equal(p.folds.find(f=>f.at===t.at).title,t.label);
  // Both folds ticked: the rise goes on; the card names the next action's page and opens it, never the rise.
  localStorage.setItem('bh_guide_done_v2:'+JSON.stringify({bake:'t'})+':folds',JSON.stringify(['fold-1','fold-2']));
  t=J.homeTarget(e,p,NOW,loc);
  const opened=p.steps.find(s=>s.at===t.at);
  assert.equal(opened.step,3);assert.equal(t.label,opened.page);assert.equal(t.current,false);
  assert.notEqual(t.label,p.steps[1].title);
  // The shaping's time has come, nothing ticked: the guide's Now is that action, the card names and opens it.
  t=J.homeTarget(e,p,NOW+2*H+5*60000,loc);
  assert.deepEqual([t.at,t.label,t.current],[NOW+2*H,opened.page,true]);
  localStorage.removeItem('bh_guide_done_v2:'+JSON.stringify({bake:'t'})+':folds');
 }
});
test('homeTarget: a bake saved without the guide\'s steps is named by the plan\'s hands-on moment it opens at',()=>{
 const handsOn=[{id:'mix',at:NOW-3*H},{id:'mix-finish',at:NOW-2.5*H},{id:'fold-1',at:NOW-0.5*H},{id:'divide',at:NOW+2*H},{id:'preheat',at:NOW+20*H},{id:'bake',at:NOW+21*H}];
 localStorage.setItem(J.JOURNAL_KEY,JSON.stringify([entry('h',{startTime:NOW-3*H,mixExecution:{actualAt:NOW-3*H,plannedAt:NOW-3*H},computedRecipe:{handsOn}},NOW+21*H)]));
 assert.deepEqual(J.liveJournalBakes(NOW,'en').map(r=>[r.label,r.at,r.current]),[['Fold 1',NOW-0.5*H,true]]);
 assert.deepEqual(J.liveJournalBakes(NOW+0.5*H,'fr').map(r=>[r.label,r.at,r.current]),[['Diviser et façonner',NOW+2*H,false]]);
});
test('sessionClockPlan: a bake without the guide\'s steps asks about its late poolish, as the guide would, and names it',()=>{
 const e=entry('p',{prefermentType:'poolish',prefOffsetH:10,startTime:NOW+3*H},NOW+12*H);
 const plan=J.sessionClockPlan(e,'en');
 assert.deepEqual(plan.steps.map(s=>[s.title,!!s.asks,!!s.mix]),[['Make Poolish',true,false],['Start Dough',false,true],['Bake',false,false]]);
 assert.deepEqual(J.homeTarget(e,plan,NOW,'en'),{at:NOW-7*H,label:'Make Poolish',current:true,ask:'poolish'});
 const made={...e,session:{...e.session,execution:{method:'poolish',actualAt:NOW-7*H,recordedAt:NOW-7*H}}};
 assert.deepEqual(J.homeTarget(made,J.sessionClockPlan(made,'fr'),NOW,'fr'),{at:NOW+3*H,label:'Pétrir la pâte',current:false});
});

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
 assert.deepEqual(home.soon.map(r=>r.entry.id),['now','soon']);
 assert.equal(home.more,1);assert.equal(home.again,null);assert.equal(home.draft,true);
 // Within 12 h earns a row; beyond, "N more scheduled".
 const edge=J.homeLayout({rows:[row('a',NOW+H),row('b',NOW+12*H),row('c',NOW+12*H+60000)],over:[],draft:false,now:NOW});
 assert.deepEqual([edge.primary.entry.id,edge.soon.map(r=>r.entry.id),edge.more],['a',['b'],1]);
 // Rate rows never reach home (ratings live in My bakes).
 const rate=J.homeLayout({rows:[{...row('r',NOW-3*H),rate:true}],over:[],draft:false,now:NOW});
 assert.equal(rate.primary,null);
});
test('homeLayout: rule B, one bake is the card and nothing else',()=>{
 const home=J.homeLayout({rows:[row('one',NOW+40*H)],over:[entry('old',{},NOW-50*H)],draft:false,now:NOW});
 assert.equal(home.primary.entry.id,'one');assert.deepEqual(home.soon,[]);assert.equal(home.more,0);
 assert.equal(home.again,null);assert.equal(home.rateLast,false);assert.equal(home.myBakes,false);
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
 // With upcoming work there is no Bake again and no rating prompt.
 home=J.homeLayout({rows:[row('next',NOW+3*H)],over:[last],draft:true,now:NOW});
 assert.equal(home.again,null);assert.equal(home.rateLast,false);
});
test('missedMixStep: a mix late by more than 15 min, unticked, while the clock is still on it',()=>{
 const steps=[{step:1,at:NOW,mix:true,action:true,done:false,phase:'preparation'},{step:2,at:NOW+40*60000,action:false,done:false,phase:'preparation'},{step:3,at:NOW+150*60000,action:true,done:false,phase:'preparation'}];
 assert.equal(G.missedMixStep(steps,NOW+15*60000),null);
 assert.equal(G.missedMixStep(steps,NOW+16*60000).step,1);
 assert.equal(G.missedMixStep(steps,NOW+39*60000).step,1);
 assert.equal(G.missedMixStep(steps,NOW+40*60000),null);   // the rise's time has come: the clock is on it (as Preparation)
 assert.equal(G.missedMixStep(steps,NOW+150*60000),null);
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
 assert.deepEqual([r.label,r.at,r.current,!!r.fromGuide],['Fold 2',NOW-10*60000,true,false]); // opened by the clock (the guide's own fold pages)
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
 assert.match(page,/Start a new bake/);assert.match(page,/Nouvelle fournée/);assert.match(page,/Reprendre mes choix/);
 const session=fs.readFileSync('app/lib/session.ts','utf8');assert.match(session,/hiddenFromHome\?: boolean/);
});

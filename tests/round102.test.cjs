// Round 102 (23 Dec 2026, owner: "always arrive at the right step"): the one arrival. `resolveArrival` is the whole
// decision, entry × state → step; the table below is every way in against every state that matters. The wiring is
// checked on the source: one arrival object from the page, one consumer in the guide, the old mechanisms gone.
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
require('./load-production.cjs');
const A=require('../app/utils/guideArrival.ts');

const MIN=60000;
// Preparation's pages 1 (Start Dough), 2 (Fold 1), 3 (Fold 2), 4 (Shape); the oven's 6 (Preheat), 7 (Bake).
const base={section:'preparation',open:0,openDone:false,openBehind:false,due:0,dueElsewhere:0,dueNow:false,named:0,namedElsewhere:0,remembered:0,first:1};
const st=over=>({...base,...over});
const arr=(way,over={})=>({n:1,way,section:'preparation',...over});
const open=(page,why)=>({kind:'open',page,why});
const keep=page=>({kind:'keep',page});

// Fold 2 (page 3) is due now; the baker last read Fold 1 (page 2), ticked: the card of the persona review.
const tickedBehind=st({open:2,openDone:true,openBehind:true,due:3,dueNow:true,remembered:2});
// Reading ahead: Shape (page 4) open, not ticked, Fold 2 due now.
const ahead=st({open:4,due:3,dueNow:true,remembered:4});
// Reading Start Dough (not ticked) during the rise: the next page (Fold 1) is still ahead, nothing is due now.
const duringWait=st({open:1,openBehind:true,due:2,dueNow:false,remembered:1});
// Reading Start Dough, not ticked, while Fold 2 is due now.
const behindDue=st({open:1,openBehind:true,due:3,dueNow:true,remembered:1});
// On the due page already.
const onDue=st({open:3,due:3,dueNow:true,remembered:3});
// A preview (nothing due yet): the step last read, else the first.
const preview=st({remembered:2}),fresh=st({});
// In Preparation while the oven's Preheat (step 6) is due now.
const ovenDue=st({open:4,openDone:true,dueElsewhere:6,dueNow:true,remembered:4});
const ovenDueReading=st({open:4,openBehind:true,dueElsewhere:6,dueNow:true,remembered:4});
// In Baking & serving, reading Preheat ahead while Fold 2 (step 3, Preparation) is due now.
const readingOven=st({section:'cooking',first:6,open:6,remembered:6,dueElsewhere:3,dueNow:true});

const TABLE=[
 // ── Home's card, a row, My bakes, after the logo: the named step, else the due step; the card last read never wins.
 ['home, the card names Fold 2 (due now), Fold 1 · Done was on screen',arr('home',{at:1}),st({...tickedBehind,named:3}),open(3,'named')],
 ['home, the card names a step ahead (Shape) while Fold 2 is due',arr('home',{at:1}),st({...tickedBehind,named:4}),open(4,'named')],
 ['home, the named step is the oven\'s: its section opens on it',arr('home',{at:1}),st({...tickedBehind,namedElsewhere:6}),{kind:'section',step:6}],
 ['home, a row without a step (an older bake): the due step',arr('home'),tickedBehind,open(3,'due')],
 // Round 104 (round46 D on WebKit): Home's card asks about a mix never recorded during the rise and names Start Dough
 // (page 1) while the next page (Fold 1) is the due one: the named step opens. Going on to Preparation through the bar's
 // sheet afterwards is a section arrival of its own and opens the due page; two entries, two decisions, each its own.
 ['home, the card asks about the mix during the rise: Start Dough, not the page to come',arr('home',{at:1,label:'Start Dough'}),st({...duringWait,open:0,named:1}),open(1,'named')],
 ['then Preparation opened from the bar\'s sheet: the due page',arr('section'),st({...duringWait}),open(2,'due')],
 // Round 104 (round52's levain on WebKit): once a fold is due (on the quarter grid) Home no longer asks about the mix: its
 // card names the fold (page 2) and that page opens; no route opens Start Dough then.
 ['home, a fold is due and the mix was never recorded: the card names the fold, its page opens',arr('home',{at:1,label:'Fold 1'}),st({due:2,dueNow:true,named:2}),open(2,'named')],
 ['a reload at the same moment: the due fold, not Start Dough',arr('reload',{awayMs:5*60*MIN}),st({open:1,openBehind:true,due:2,dueNow:true,remembered:1}),open(2,'due')],
 ['home, reading ahead before: the due step all the same',arr('home'),ahead,open(3,'due')],
 ['home, already on the due page: kept, nothing moves',arr('home'),onDue,keep(3)],
 // Round 112 (C1): the mix never recorded and the take-out due (Shape after the cold, page 4): the question has closed on its
 // own, so Home's card names the take-out and every way in opens it; at a fold (page 2) it still names Start Dough.
 ['home, the dough is due out of the fridge, the mix never recorded: the take-out opens, not Start Dough',arr('home',{at:1,label:'Take the dough out of the fridge'}),st({open:0,due:4,dueNow:true,named:4}),open(4,'named')],
 ['the same by a reload after the night',arr('reload',{awayMs:9*60*MIN}),st({open:1,openBehind:true,due:4,dueNow:true,remembered:1}),open(4,'due')],
 ['the same by the bar\'s sheet',arr('section'),st({open:1,openBehind:true,due:4,dueNow:true,remembered:1}),open(4,'due')],
 ['the mix never recorded and the preheat due: a return on Start Dough goes to Baking & serving',arr('return',{awayMs:60*MIN}),st({open:1,openBehind:true,dueElsewhere:6,dueNow:true,remembered:1}),{kind:'section',step:6}],
 ['home at a fold\'s time, the mix never recorded: still Start Dough (a fold does not close the question)',arr('home',{at:1,label:'Start Dough'}),st({due:1,dueNow:true,named:1}),open(1,'named')],
 // ── A tab reopened long after its last save ("resume"): the due step.
 ['resume, a ticked card behind',arr('resume'),tickedBehind,open(3,'due')],
 // Round 104: Home's card for a bake saved without its hands-on steps (it can only show the bake's time) resumes: the due
 // step (Shape, page 4, due now) opens, never the oven step the card could only guess; with the oven's step due, there.
 ['resume from a card that could not name the step: the due step (Shape), not Bake',arr('resume'),st({due:4,dueNow:true}),open(4,'due')],
 ['the same card met by Baking & serving (its arrival is for Preparation): ignored',arr('resume'),st({section:'cooking',first:6}),{kind:'ignore'}],
 ['resume during a wait: the next page to come',arr('resume'),duringWait,open(2,'due')],
 ['resume before the bake: the step last read',arr('resume'),preview,open(2,'fallback')],
 ['resume, nothing read yet: the first step',arr('resume'),fresh,open(1,'fallback')],
 // ── A section opened (the Recipe's button, the bar's sheet, Back to Preparation, Baking & serving →): the due step.
 ['section, a ticked card behind',arr('section'),tickedBehind,open(3,'due')],
 ['section, reading ahead before',arr('section'),ahead,open(3,'due')],
 ['section, nothing due here, a card open: it stays',arr('section'),st({open:4,remembered:4}),keep(4)],
 ['section, nothing due here, no card: the step last read',arr('section'),preview,open(2,'fallback')],
 ['Baking & serving from the bar before the bake: Preheat',arr('section',{section:'cooking'}),st({section:'cooking',first:6}),open(6,'fallback')],
 ['Baking & serving at the preheat\'s time',arr('section',{section:'cooking'}),st({section:'cooking',first:6,open:7,remembered:7,due:6,dueNow:true}),open(6,'due')],
 // ── A step picked ("Start now", a row of "All steps" in the other section): that step.
 ['step, Start now names the mix',arr('step',{mix:true}),st({...tickedBehind,named:1}),open(1,'named')],
 ['step, a row of the other section',arr('step',{step:7,section:'cooking'}),st({section:'cooking',first:6,named:7,due:6,dueNow:true}),open(7,'named')],
 // ── An arrival for another section is ignored where it would be consumed (the WebKit CI failure of round 81).
 ['home\'s arrival for Preparation, met by Baking & serving: ignored',arr('home',{at:1}),st({section:'cooking',first:6,namedElsewhere:1}),{kind:'ignore'}],
 ['a section arrival for Baking & serving, met by Preparation: ignored',arr('section',{section:'cooking'}),tickedBehind,{kind:'ignore'}],
 // ── A reload inside the bake: the card is kept only when not ticked and not behind a step due now, within 30 minutes.
 ['reload on a ticked card, a minute later',arr('reload',{awayMs:MIN}),tickedBehind,open(3,'due')],
 ['reload on a ticked card with nothing due after it (a wait)',arr('reload',{awayMs:MIN}),st({open:2,openDone:true,openBehind:true,due:3,dueNow:false}),open(3,'due')],
 ['reload, an unticked card behind a step due now',arr('reload',{awayMs:MIN}),behindDue,open(3,'due')],
 ['reload, an unticked card during the wait after it: kept',arr('reload',{awayMs:MIN}),duringWait,keep(1)],
 ['reload, reading ahead: kept',arr('reload',{awayMs:MIN}),ahead,keep(4)],
 ['reload on the due page: kept',arr('reload',{awayMs:MIN}),onDue,keep(3)],
 ['reload, reading ahead, 31 minutes after the last look: the due step',arr('reload',{awayMs:31*MIN}),ahead,open(3,'due')],
 ['reload with no stamp (a first visit): the due step',arr('reload',{awayMs:Infinity}),ahead,open(3,'due')],
 ['reload before the bake: the card stays',arr('reload',{awayMs:Infinity}),st({open:2,remembered:2}),keep(2)],
 ['reload before the bake, no card: the step last read',arr('reload',{awayMs:Infinity}),preview,open(2,'fallback')],
 ['a reload belongs to the section on screen, whatever it carries',arr('reload',{awayMs:MIN,section:'cooking'}),tickedBehind,open(3,'due')],
 // ── A return to the foreground: the same rule.
 ['return after 10 minutes on a ticked card',arr('return',{awayMs:10*MIN}),tickedBehind,open(3,'due')],
 ['return after 10 minutes, the card unticked and the step after it still ahead: kept (B1.1)',arr('return',{awayMs:10*MIN}),duringWait,keep(1)],
 ['return after 10 minutes, reading ahead: kept',arr('return',{awayMs:10*MIN}),ahead,keep(4)],
 ['return after 10 minutes, an unticked card behind a step due now',arr('return',{awayMs:10*MIN}),behindDue,open(3,'due')],
 ['return after 2 hours, reading ahead: the due step',arr('return',{awayMs:120*MIN}),ahead,open(3,'due')],
 ['return after 2 hours during a wait: the next page to come',arr('return',{awayMs:120*MIN}),duringWait,open(2,'due')],
 ['return, the oven\'s step due now and the card here ticked: Baking & serving opens on it',arr('return',{awayMs:10*MIN}),ovenDue,{kind:'section',step:6}],
 ['return, the oven\'s step due now, an unticked dough page behind it: Baking & serving opens on it',arr('return',{awayMs:10*MIN}),ovenDueReading,{kind:'section',step:6}],
 ['return after 2 hours, the same',arr('return',{awayMs:120*MIN}),ovenDueReading,{kind:'section',step:6}],
 ['return in Baking & serving, Preheat read ahead while a fold is due: kept',arr('return',{awayMs:10*MIN}),readingOven,keep(6)],
 ['return after 2 hours in Baking & serving, Preheat read ahead: kept (it is not behind)',arr('return',{awayMs:120*MIN}),readingOven,keep(6)],
 ['reload in Baking & serving with nothing read there, a dough step due: Preheat',arr('reload',{awayMs:Infinity}),st({section:'cooking',first:6,dueElsewhere:1,dueNow:true}),open(6,'fallback')],
 ['an explicit arrival never changes section for a due step (the page chose the section)',arr('section'),ovenDue,keep(4)],
];

test('resolveArrival: entry × state → step',()=>{
 for(const [name,arrival,state,want] of TABLE)assert.deepEqual(A.resolveArrival(arrival,state),want,name);
});
test('an explicit arrival never keeps a card that is ticked or behind the due step; a return never does either',()=>{
 for(const way of ['home','resume','section','step','reload','return'])for(const awayMs of [0,MIN,29*MIN,31*MIN,Infinity])
  for(const state of [tickedBehind,behindDue,st({open:2,openDone:true,due:3,dueNow:true})]){
   const out=A.resolveArrival({n:1,way,section:'preparation',awayMs},state);
   assert.deepEqual(out,open(3,'due'),`${way} ${awayMs}`);
  }
});
test('with nothing named and nothing due, an arrival moves nothing that is on screen',()=>{
 for(const way of ['home','resume','section','reload','return'])
  assert.deepEqual(A.resolveArrival({n:1,way,section:'preparation',awayMs:5*MIN},st({open:2,remembered:2})),keep(2),way);
});
test('nearestStep: the step the control named by its title; without one, the step planned nearest the time',()=>{
 const T=Date.UTC(2026,11,17,12);
 const steps=[{step:1,at:T,title:'Take starter out of the fridge',page:'Take starter out of the fridge'},{step:2,at:T+45*MIN,title:'Feed the starter',page:'Feed the starter'},
  {step:3,at:T+9*60*MIN,title:'Take the dough out of the fridge',page:'Take the dough out of the fridge'},{step:4,at:T+9*60*MIN,title:'Preheat the oven',page:'Preheat the oven'}];
 assert.equal(A.nearestStep(steps,T),1);
 assert.equal(A.nearestStep(steps,T+40*MIN),2);
 assert.equal(A.nearestStep(steps,T+9*60*MIN),3); // the first of two at the same minute
 assert.equal(A.nearestStep(steps,T+9*60*MIN,'Preheat the oven'),4); // the one the card named
 assert.equal(A.nearestStep(steps,T+9*60*MIN,'Something else'),3);
 assert.equal(A.nearestStep(steps,T+20*MIN,'Feed the starter'),2); // the step the card named, though another is nearer in time
 assert.equal(A.nearestStep([...steps,{step:5,at:T+20*60*MIN,title:'Feed the starter'}],T+19*60*MIN,'Feed the starter'),5); // of two with one title, the nearest
 assert.equal(A.nearestStep([],T),0);
});

// The code without its comment lines (the comments name what was replaced).
const src=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8').split('\n').filter(line=>!/^\s*(\/\/|\/?\*)/.test(line)).join('\n');
test('one path: the page issues one arrival, the guide consumes it once; the old mechanisms are gone',()=>{
 const guide=src('app/components/BakeGuide.tsx'),page=src('app/[locale]/page.tsx');
 // Removed (round 102): the row and mix requests, the entry counter, the landing kinds, the section flags.
 for(const gone of ['openAtRequest','openMixRequest','prepEntry','seenPrepEntry','explicitArrival','cookFromSection','openRowFor','seenAtRequest','seenMixRequest','landing.current','returning.current'])
  assert.equal(guide.includes(gone),false,`BakeGuide still has ${gone}`);
 for(const gone of ['guideOpenAt','setOpenMixRequest','setPrepEntry','prepEntry='])assert.equal(page.includes(gone),false,`page still has ${gone}`);
 // One resolver call, in the guide.
 assert.equal(guide.split('resolveArrival(').length-1,1);
 assert.match(guide,/if \(pageArrival && directOn && pageArrival\.section !== phase\) \{ seenArrival\.current = pageArrival\.n; onArrived\?\.\(pageArrival\.n\); return; \}/);
 // The page: every section entry and every home entry goes through `arrive`.
 assert.match(page,/if\(next==='protocol'\|\|next==='service'\)\{const \{way,\.\.\.named\}=target;arrive\(/);
 assert.match(page,/openDestination\(section,\{way:named\?'home':'resume'/);
 assert.match(page,/arrival=\{guideArrival\} onArrived=\{arrived\}/);
 // Home always opens the dough view and always issues the arrival (no early return when the section is already open).
 assert.equal(/if\(destination===\(oven\?'service':'protocol'\)\)return;/.test(page),false);
 assert.match(page,/if\(section==='service'\)setServiceView\(midService\?'fillings':'dough'\);else setProtocolView\('dough'\);\s*openDestination\(section/);
});

// The label and the landing are one step, a display-only step included: home reads the starter's take-out as the guide
// lists it, also for a bake saved without the guide's steps.
test('sessionClockPlan lists the take-out of a starter kept in the fridge; homeTarget names it when due',()=>{
 const J=require('../app/lib/localJournal.ts');
 const H=3600000,NOW=Date.UTC(2026,11,23,12);
 const feed=NOW+25*MIN,mix=NOW+16*H,eat=NOW+40*H;
 const session=over=>({version:1,savedAt:NOW,tab:'simple',bakeType:'bread',styleKey:'pain_levain',bakeName:'',numItems:1,itemWeight:900,kitchenTemp:22,prefermentType:'none',yeastType:'sourdough',
  starterLocation:'fridge',startTime:mix,eatTime:eat,recipeGenerated:true,starterEvents:[{kind:'refresh',time:feed},{kind:'pre_mix',time:mix-8*H}],...over});
 const entry=over=>({v:1,id:'loaf',createdAt:NOW,updatedAt:NOW,bakeType:'bread',styleKey:'pain_levain',bakeName:'',numItems:1,itemWeight:900,kitchenTemp:22,eatTime:eat,session:session(over),rating:null,note:'',photoIds:[],accountEventId:null});
 const plan=J.sessionClockPlan(entry(),'en',NOW);
 // 22 °C: out 1 h 30 before the feed, never before now (shown on the quarter hour).
 assert.deepEqual(plan.steps.slice(0,2).map(s=>[s.title,s.at]),[['Take starter out of the fridge',NOW],['Feed the starter',feed]]);
 const target=J.homeTarget(entry(),plan,NOW+5*MIN,'en');
 assert.deepEqual([target.label,target.current,target.at],['Take starter out of the fridge',true,NOW]);
 assert.equal(J.sessionClockPlan(entry(),'fr',NOW).steps[0].title,'Sortir le levain du réfrigérateur');
 // A counter starter, or once the feed's time has come: no take-out (as the guide).
 assert.equal(J.sessionClockPlan(entry({starterLocation:'rt'}),'en',NOW).steps[0].title,'Feed the starter');
 assert.equal(J.sessionClockPlan(entry(),'en',feed+MIN).steps[0].title,'Feed the starter');
});

test('round 104: a bake saved without its hands-on steps resumes from home; named steps stay named',()=>{
 const J=require('../app/lib/localJournal.ts');
 const H=3600000,NOW=Date.UTC(2026,10,20,11,20),start=NOW-80*MIN,eat=NOW+24*H+10*MIN;
 // Maya's bake (retention round 2): mixed and recorded, no hands-on moments saved; today's plan shapes at 7:15pm.
 const session={version:1,savedAt:start-24*H,tab:'simple',bakeType:'pizza',styleKey:'neapolitan',bakeName:'',numItems:6,itemWeight:250,kitchenTemp:30,prefermentType:'none',yeastType:'instant',
  startTime:start,eatTime:eat,recipeGenerated:true,execution:{method:'none',actualAt:start,recordedAt:start+MIN,prefHours:0,inFridge:false,recipe:{flour:893,water:580,salt:25,totalDough:1498}}};
 const entry=s=>({v:1,id:'maya',createdAt:s.savedAt,updatedAt:s.savedAt,bakeType:'pizza',styleKey:'neapolitan',bakeName:'',numItems:6,itemWeight:250,kitchenTemp:30,eatTime:eat,session:s,rating:null,note:'',photoIds:[],accountEventId:null});
 assert.equal(J.sessionClockPlan(entry(session),'en',NOW).coarse,true);
 const [row]=J.liveBakeRows([entry(session)],NOW,'en');
 assert.equal(row.resume,true);            // the tap opens the due step (the bar's), it does not name "Bake"
 // Not mixed yet: the mix is the session's own time and stays a named step (and its question names it).
 const ahead={...session,execution:undefined,startTime:NOW+2*H};
 assert.equal(J.liveBakeRows([entry(ahead)],NOW,'en')[0].resume,undefined);
 // Saved with its hands-on moments: named as before.
 const full={...session,computedRecipe:{handsOn:[{id:'mix',at:start},{id:'divide',at:NOW-5*MIN},{id:'cold-in-2',at:NOW+15*MIN},{id:'preheat',at:eat-45*MIN},{id:'bake',at:eat}]}};
 assert.equal(J.sessionClockPlan(entry(full),'en',NOW).coarse,undefined);
 assert.equal(J.liveBakeRows([entry(full)],NOW,'en')[0].resume,undefined);
 const page=fs.readFileSync(path.join(__dirname,'..','app/[locale]/page.tsx'),'utf8');
 assert.match(page,/rowOpensStep\.current = row\.resume \? false : row\.label/);
});

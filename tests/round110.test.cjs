// Round 110 (24 Dec 2026): what the second persona run found. Group 1: regressions of rounds 101-108.
const {test,beforeEach}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
require('./load-production.cjs');
const J=require('../app/lib/localJournal.ts');
const E=require('../app/utils/bakeExecution.ts');
const A=require('../app/utils/guideArrival.ts');
const U=require('../app/utils/units.ts');
const S=require('../app/utils/shopAmount.ts');
const W=require('../app/lib/ingredientWeights.ts');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const page=read('app/[locale]/page.tsx'),guide=read('app/components/BakeGuide.tsx'),pointers=read('app/components/OnboardingPointers.tsx');
function storage(){const values=new Map();return {getItem:k=>values.has(k)?values.get(k):null,setItem:(k,v)=>values.set(k,String(v)),removeItem:k=>values.delete(k),key:i=>[...values.keys()][i]??null,get length(){return values.size;},values};}
beforeEach(()=>{global.localStorage=storage();});
const MIN=60000,H=3600000,NOW=Date.UTC(2026,11,16,12);
const session=(over={})=>({version:1,savedAt:NOW,tab:'simple',bakeType:'pizza',styleKey:'sourdough',bakeName:'',numItems:4,itemWeight:265,kitchenTemp:22,prefermentType:'levain',startTime:NOW-3*H,eatTime:NOW+30*H,recipeGenerated:true,mixExecution:{actualAt:NOW-3*H,plannedAt:NOW-3*H},...over});
const entry=(id,over={},eat=NOW+30*H)=>({v:1,id,createdAt:NOW,updatedAt:NOW,bakeType:'pizza',styleKey:'sourdough',bakeName:'',numItems:4,itemWeight:265,kitchenTemp:22,eatTime:eat,session:session({eatTime:eat,...over}),rating:null,note:'',photoIds:[],accountEventId:null});
const foldsKey=id=>'bh_guide_done_v2:'+JSON.stringify({bake:id})+':folds';
// A sourdough pizza, mixed three hours ago and ticked; four folds, the last one 15 minutes ago; shaping in 3 h.
const plan=()=>({steps:[
 {step:1,at:NOW-3*H,mix:true,action:true,done:true,phase:'preparation',title:'Start Dough',page:'Start Dough'},
 {step:2,at:NOW-2.25*H,action:false,done:false,phase:'preparation',title:'Let the dough rise',page:'Shape the balls and refrigerate'},
 {step:3,at:NOW+3*H,action:true,done:false,phase:'preparation',title:'Divide and shape into balls',page:'Shape the balls and refrigerate'},
 {step:4,at:NOW+20*H,action:true,done:false,phase:'cooking',title:'Preheat the oven',page:'Preheat the oven'}],
 folds:[1,2,3,4].map(n=>({id:'fold-'+n,at:NOW-(2.25-n*0.5)*H,title:'Fold '+n}))});

test('1.1 a ticked fold is a tick: a fold planned before it is behind the baker, never Now (Home)',()=>{
 const e=entry('p'),p=plan();
 // Folds 1-3 skipped, Fold 4 (15 min ago) due: Home names it.
 assert.deepEqual(J.homeTarget(e,p,NOW,'en'),{at:NOW-0.25*H,label:'Fold 4',current:true});
 // Fold 4 ticked: Home goes on to the shaping (it said "Now · Fold 3").
 localStorage.setItem(foldsKey('p'),JSON.stringify(['fold-4']));
 const t=J.homeTarget(e,p,NOW,'en');
 assert.deepEqual([t.at,t.label,t.current],[NOW+3*H,'Shape the balls and refrigerate',false]);
 // Fold 3 ticked while Fold 4 is still ahead of it: Fold 4 stays; Fold 2 is never named.
 localStorage.setItem(foldsKey('p'),JSON.stringify(['fold-3']));
 assert.equal(J.homeTarget(e,p,NOW,'en').label,'Fold 4');
 assert.equal(J.homeTarget(e,p,NOW-20*MIN,'en').label,'Fold 4'); // not due yet: next, never "fold 2 now"
 // The guide: the same last tick for its fold actions, and the forgotten-fold line only for a fold still ahead of it.
 assert.match(guide,/const lastTick = Math\.max\(0, \.\.\.prep\.filter\(st => st\.done\)\.map\(st => st\.at\), \.\.\.\(schedule\.availabilityActions \?\? \[\]\)\.filter\(a => a\.id\.startsWith\('fold-'\) && doneFolds\.has\(a\.id\)\)\.map\(a => \+a\.at\)\);/);
 assert.match(guide,/clockNow\(\) - f\.at > RECORDED_ON_PLAN_MS && foldActions\.some\(x => x\.id === f\.id\) && <p data-fold-late/);
});

test('1.2 "Start now" on a late poolish opens the poolish step, started and not done',()=>{
 // Round 113: started until its tick; the clock never ends it (rule A).
 assert.equal(E.startedOnly({started:true}),true);assert.equal(E.startedOnly({}),false);assert.equal(E.startedOnly(undefined),false);
 assert.match(page,/recordStartNow\(at,new Date\(kind==='mix'\?at:plan\.mix\),new Date\(plan\.bake\),kind==='preferment',plan\.shape\);/);
 assert.match(page,/openDestination\('protocol',kind==='preferment'\?\{pref:true\}:\{mix:true\}\);/);
 assert.match(page,/const prefStarted=!mixExecution&&startedOnly\(execution&&execution\.method!=='none'\?execution:undefined\);/);
 assert.equal((page.match(/preparationMade=\{!!execution&&!prefStarted\} prefStarted=\{prefStarted\}/g)||[]).length,2);
 // The tick finishes it: the record keeps its time.
 assert.match(page,/if\(done&&execution\?\.started&&execution\.method!=='none'\)\{const next=\{\.\.\.execution,started:undefined,stated:false\};/);
 // The guide resolves the named step: the preferment's own.
 assert.match(guide,/if \(a\.pref\) return ofStep\(\[\.\.\.stepKinds\.current\.entries\(\)\]\.find\(\(\[n, kind\]\) => kind\.firstAction && !kind\.mixing/);
 // resolveArrival: a named page opens whatever is due (the mix, hours away, was the due page).
 const state={section:'preparation',open:0,openDone:false,openBehind:false,due:7,dueElsewhere:0,dueNow:false,named:3,namedElsewhere:0,remembered:0,first:1};
 assert.deepEqual(A.resolveArrival({n:1,way:'step',section:'preparation',pref:true},state),{kind:'open',page:3,why:'named'});
});

test('1.3 the clash line: never for a preferment already in the dough; else what happens and what to do',()=>{
 const picker=read('app/components/SchedulePicker.tsx');
 assert.match(picker,/prefWindow:prefUsed\?undefined:execution\.prefWindow,/);
 // Round 113: a recorded mix, and a bake moved after it, are judged by the yeast in the bowl alone (`doughVerdict`): no window at all.
 assert.match(page,/const doughVerdict=\(plan:ScheduleResult,mix:Date/);
 assert.doesNotMatch(page,/ne correspond plus à la levure/);
 assert.doesNotMatch(page,/no longer suits the yeast/);
 // Round 113 (R5): the sentences are the rule's; never "bake earlier" (tests/round113a.test.cjs).
 const rule=read('app/utils/remainingPlan.ts');
 assert.match(rule,/La pâte aura besoin de plus de temps\\u00a0: retardez la cuisson\./);
 assert.doesNotMatch(page+rule,/avancez la cuisson|move the bake earlier/);
 // The band is the recorded-mix check's own.
 assert.equal(E.recordedYeastFits(1.7,1.75,1.15),true);
 assert.equal(E.recordedYeastFits(1.7,1.2,1.15),false);
});

test('1.4 no coach mark while a card that asks or offers something is on screen',()=>{
 assert.match(pointers,/const ASKING_CARD = '\.bh-start-status, \[data-rescue\], \[data-late-done\]';/);
 assert.match(pointers,/return Array\.from\(document\.querySelectorAll\(ASKING_CARD\)\)\.some\(/);
});

test('1.5 one spatula; an imperial reader\'s topping amounts come from one number',()=>{
 assert.equal(U.usEnglish('Check base with a palette knife or spatula','en',true),'Check base with a spatula');
 assert.equal(U.usEnglish('Lift with a palette knife','en',true),'Lift with a spatula');
 // BBQ Chicken on a New York pie: 120 g × 1.35 = 162 g of chicken, 81 g of sauce, 68 g of onion.
 assert.equal(S.shopQty(162,'g','en','imperial'),'6 oz');   // was "7 oz" (175 g, then whole ounces)
 assert.equal(S.pizzaQty(162,'g','en','imperial'),'5.7 oz');
 assert.equal(S.shopQty(81,'g','en','imperial'),'3 oz');    // was "4 oz" beside the card's "2.9 oz"
 assert.equal(S.shopQty(300,'g','en','imperial'),'11 oz');
 assert.equal(S.shopQty(162,'g','en','metric'),'175 g');    // metric unchanged
 const note=W.pizzaShoppingWeightNote('grilled_chicken',162,'g','en',true);
 assert.match(note,/^Buy about 8 oz raw boneless skinless breast for 6 oz cooked .* Or 6 oz already cooked\.$/);
 assert.match(W.pizzaShoppingWeightNote('grilled_chicken',162,'g','en'),/for 175 g cooked/);
 assert.match(W.pizzaShoppingWeightNote('grilled_chicken',162,'g','fr',true),/pour 175 g cuits/);
});

test('1.6 a Home row names its bake on its own line',()=>{
 // Round 114: a Home row is a picture, the name on its own line, the facts, the next step.
 assert.match(page,/<span data-row-name className="bh-bake-row-name">/);
 // (as above)
});

test('1.7 a figure with no site still names its source; no "last pizza out" once the bake is ticked',()=>{
 const flour=read('app/components/FlourCatalogueBrowser.tsx');
 assert.match(flour,/const name=src\.site\?\?\(src\.url\?'Source':undefined\);/);
 assert.match(flour,/src\.label\|\|name\?\(fr\?`, vérifié \$\{src\.checked\}`:`, checked \$\{src\.checked\}`\):\(fr\?`Vérifié \$\{src\.checked\}`:`Checked \$\{src\.checked\}`\)/);
 assert.match(guide,/const last = bakeAt && !stepIsDone\(lastStep\) && Date\.now\(\) < \+bakeAt /); // 3.3: nor once the bake has begun (My pizzas gives the one end time)
});

test('1.8 the mix card ticked during its autolyse: the starter and salt stay named on Home until the mix ends',()=>{
 const e=entry('l',{startTime:NOW-30*MIN});
 const steps=[
  {step:1,at:NOW-30*MIN,mix:true,action:true,done:true,phase:'preparation',title:'Mix flour and water, rest 30 min',page:'Mix flour and water, rest 30 min'},
  {step:2,at:NOW+30*MIN,action:false,done:false,phase:'preparation',title:'Let the dough rise',page:'Shape the loaf and refrigerate'},
  {step:3,at:NOW+4*H,action:true,done:false,phase:'preparation',title:'Shape the loaf',page:'Shape the loaf and refrigerate'}];
 const folds=[{id:'fold-1',at:NOW+H,title:'Fold 1'},{id:J.MIX_ADD_ID,at:NOW,title:'Add starter and salt',until:NOW+30*MIN}];
 // Before its time it is what comes next; at its time it is Now; when the mix ends, the fold.
 assert.deepEqual(J.homeTarget(e,{steps,folds},NOW-10*MIN,'en'),{at:NOW,label:'Add starter and salt',current:false});
 assert.deepEqual(J.homeTarget(e,{steps,folds},NOW+5*MIN,'en'),{at:NOW,label:'Add starter and salt',current:true});
 assert.deepEqual(J.homeTarget(e,{steps,folds},NOW+31*MIN,'en'),{at:NOW+H,label:'Fold 1',current:false});
 // Without the early tick the guide saves no such moment: Home is as before.
 assert.deepEqual(J.homeTarget(e,{steps,folds:folds.slice(0,1)},NOW+5*MIN,'en'),{at:NOW+H,label:'Fold 1',current:false});
 // The guide: only for a tick before the starter's time, with nothing ticked after it.
 assert.match(guide,/const knead = ticked >= \+mixAct\.at - 60000;/);
 assert.match(guide,/\.\.\.\(mixAdd \? \[\{ id: MIX_ADD_ID, at: mixAdd\.at, title: mixAdd\.title, until: mixAdd\.end \}\] : \[\]\)/);
});

// ── Group 2: late and missed steps ──────────────────────────────────────────────────────────────────────────────────
const G=require('../app/utils/guideProgress.ts');
const L=require('../app/utils/bakeLine.ts');
const nav=read('app/components/BakeNavigator.tsx');

test('2.1 a mix the baker timed shows one time on its step: when it was finished',()=>{
 assert.match(guide,/done && doneAt && doneStated && finishLeadH \? <span data-done-one-time/);
 assert.match(guide,/`\$\{fr \? 'Terminé à' : 'Done at'\} \$\{formatClock\(new Date\(doneAt \+ Math\.round\(finishLeadH \* 3600000\)\), locale\)\}`/);
 // "Change time" speaks in the same time; the record keeps its start.
 assert.match(guide,/<DoneTimeEditor at=\{doneAt \+ lead\} fr=\{fr\} stated=\{doneStated\}.* onChange=\{t => onDoneTimeChange\(t - lead\)\}\/>/);
 // The editor's sentence states no time.
 assert.match(page,/'Dough mixed: only the steps still to come move\.'/);
 assert.doesNotMatch(page,/Dough started at \$\{/);
});

test('2.2 the clock stays on an unmixed dough while Home asks; the bar reads the fridge step\'s own spell and tick',()=>{
 const steps=[{step:1,at:NOW,mix:true,action:true,done:false,phase:'preparation'},{step:2,at:NOW+45*MIN,action:false,done:false,phase:'preparation'},{step:3,at:NOW+4*H,action:true,done:false,phase:'preparation'}];
 const folds=[NOW+75*MIN];
 // 60 minutes late, the rise "begun", fold not due: Home asks, and the guide's mark is held on the mix by the same test.
 assert.equal(G.missedMixStep(steps,NOW+60*MIN,undefined,folds).step,1);
 assert.equal(G.clockMark(steps,NOW+60*MIN).step,2); // the clock alone names the rise
 // Owner, 24 Dec 2026: until the baker answers. A fold or the shaping coming due does not end it; a later tick does.
 assert.equal(G.missedMixStep(steps,NOW+76*MIN,undefined,folds).step,1);
 assert.equal(G.missedMixStep(steps,NOW+5*H,undefined,folds).step,1);
 assert.equal(G.missedMixStep(steps.map(x=>x.step===3?{...x,done:true}:x),NOW+5*H,undefined,folds),null);
 assert.equal(G.missedMixStep(steps.map(x=>x.step===1?{...x,done:true}:x),NOW+5*H,undefined,folds),null);
 // The one arrival: a return finds the mix page due now and opens it, whatever later page was on screen.
 assert.deepEqual(A.resolveArrival({n:1,way:'return',section:'preparation',awayMs:3*H},{section:'preparation',open:4,openDone:false,openBehind:false,due:2,dueElsewhere:0,dueNow:true,named:0,namedElsewhere:0,remembered:4,first:1}),{kind:'open',page:2,why:'due'});
 assert.deepEqual(A.resolveArrival({n:2,way:'home',section:'preparation',at:NOW,mix:true},{section:'preparation',open:4,openDone:false,openBehind:false,due:2,dueElsewhere:0,dueNow:true,named:2,namedElsewhere:0,remembered:4,first:1}),{kind:'open',page:2,why:'named'});
 assert.match(guide,/if \(unmixed && !unmixed\.aside && mark\.step !== unmixed\.step\.step\) mark = \{ step: unmixed\.step\.step, kind: 'now', held: true \};/); // round 112: through `openMixQuestion`
 // A fridge step ticked: the spell that starts nearest it (the 15-minute shaping before it was taken for the balls' spell).
 const model={rows:[],gaps:[],tail:null,busy:[],starterBand:null,busySteps:0,from:NOW,to:NOW+12*H,summary:'',
  spells:[{from:NOW,to:NOW+15*MIN,kind:'room'},{from:NOW+15*MIN,to:NOW+10*H,kind:'fridge'},{from:NOW+10*H,to:NOW+12*H,kind:'out'}]};
 const state=L.nowState(model,NOW+70*MIN,{key:'cold-out-2',label:'Take the dough out of the fridge',at:NOW+10*H},'en',{early:{at:NOW+15*MIN,since:NOW+70*MIN}});
 assert.match(state.full,/^Now: in the fridge since /);
 assert.doesNotMatch(state.full,/room temperature/);
 assert.match(page,/const ticked=\(r:\{at:Date\}\)=>!!guideClock\?\.done\?\.some\(t=>Math\.abs\(t-\+r\.at\)<OWN\)\|\|own\(r\);/);
});

test('2.3 the mix of a poolish or biga dough asks once about a preferment never recorded',()=>{
 assert.match(guide,/prefAsk: mixing && onMixComplete && onPreparationComplete && onNotYet && \(prefermentType === 'poolish' \|\| prefermentType === 'biga'\) && !preparationMade && !prefStarted && !mixingMade/);
 assert.match(guide,/yes: \(\) => onPreparationComplete\(true\), notYet: \(\) => onNotYet\(\{ kind: 'preferment' \}\)/);
 assert.match(guide,/clockNow\(\) - at > askAfterMs && !prefAsk;/); // the mix's own question waits for the answer
 assert.equal(G.missedStepQuestion('poolish',true),'Avez-vous préparé le poolish\u00a0?');
});

test('2.4 the starter check answers in place; 2.6 a due step is said on every section; 2.8 a later fold has an instruction',()=>{
 assert.match(guide,/'Give it an hour, then check again\. Start the dough when it is ready: the times will follow\.'/);
 assert.match(guide,/data-starter-fed-again onClick=\{onFedAgain\}/);
 // Round 114: the bar's one button reads the section and one line: a due step on every section, else the next one (`barLine`).
 assert.match(page,/if\(\(guideClock\.kind==='now'\|\|guideClock\.at<=now\)&&!barWait\)return dueLine\(guideClock\.title\);/);
 // (as above)
 assert.match(guide,/readFold\.first \? foldCue\(f\.id\) : \[\(t\.raw\('bulk\.set1'\) as \{ note: string \}\)\.note, foldCue\(f\.id\)!\]/);
});

// ── Group 3: Home and after the bake ────────────────────────────────────────────────────────────────────────────────
const R=require('../app/utils/rebakeDate.ts');
test('3.1 Home: a dough that exists keeps its row; a finished unrated bake keeps its way to the rating',()=>{
 const row=(id,at,extra={})=>({entry:entry(id),at,label:'Start Dough',current:at<=NOW,...extra});
 let home=J.homeLayout({rows:[row('pizza',NOW+H),{...row('loaf',NOW+17*H),started:true}],over:[],draft:false,now:NOW});
 assert.deepEqual([home.primary.entry.id,home.soon.map(r=>r.entry.id),home.more],['pizza',['loaf'],0]);
 home=J.homeLayout({rows:[row('baguettes',NOW+H)],over:[entry('pizza',{},NOW-2*H)],draft:false,now:NOW});
 assert.equal(home.rateLast,true);assert.equal(home.rate.id,'pizza');assert.equal(home.again,null);
 assert.match(page,/let over = entries\.filter\(entry => journalBakeOver\(entry, now\) \|\| toRate\.has\(entry\.id\)\);/);
});

test('3.2 Bake again never proposes today with the plan\'s start behind, nor a past date; quiet while unrated',()=>{
 const sun=new Date(2027,0,10,11,0).getTime(),lead=20*H;
 // A week later at 9:00, two hours before the same hour: the plan (20 h) can no longer start, so the Sunday after.
 assert.equal(+R.nextRebakeAt(sun,new Date(2027,0,17,9,0).getTime(),lead),new Date(2027,0,24,11,0).getTime());
 // Three days after the bake: next Sunday.
 assert.equal(+R.nextRebakeAt(sun,new Date(2027,0,13,9,0).getTime(),lead),new Date(2027,0,17,11,0).getTime());
 // Eight days after: never the 17th (past).
 assert.equal(+R.nextRebakeAt(sun,new Date(2027,0,18,9,0).getTime(),lead),new Date(2027,0,24,11,0).getTime());
 assert.equal(R.rebakeLeadMs({startTime:sun-20*H,eatTime:sun,prefermentType:'poolish',prefOffsetH:11}),31*H);
 assert.equal(R.rebakeLeadMs({startTime:sun-20*H,eatTime:sun,prefermentType:'levain',prefOffsetH:0}),20*H);
 const journal=read('app/components/BakeJournal.tsx');
 assert.match(journal,/nextRebakeAt\(current\.eatTime, openedAt, rebakeLeadMs\(ses\)\)/);
 assert.match(page,/const next = nextRebakeAt\(\+oldEat, Date\.now\(\), rebakeLeadMs\(snap\)\);/);
 // Round 114: Bake again leads only on a bake rated before the page opened; while unrated "Done" does, in cream.
 assert.match(journal,/againLeads = !openBake && !future && ratedBefore/);
 assert.match(read('app/components/pizzaParty/BakeTab.tsx'),/const bakeOver = bakeTimePassed && \(selectedEntries\.length === 0 \|\| Date\.now\(\) >= \+bakeTime! \+ 2 \* 3600000\);/);
});

test('3.3 the card keeps the guide\'s rack; 3.4 the second half of the balls is named by its time, on Home too',()=>{
 const tab=read('app/components/pizzaParty/BakeTab.tsx');
 assert.doesNotMatch(tab,/One rack lower lets the top brown|on the stone, middle rack|un cran plus bas laisse dorer/);
 const RS=require('../app/utils/readinessSigns.ts');
 const e=entry('party',{startTime:NOW-30*H});
 const steps=[
  {step:1,at:NOW-30*H,mix:true,action:true,done:true,phase:'preparation',title:'Start Dough',page:'Start Dough'},
  {step:2,at:NOW,action:true,done:true,phase:'preparation',title:'Take the dough out of the fridge',page:'Take the dough out of the fridge'},
  {step:3,at:NOW+75*MIN,action:true,done:false,phase:'cooking',title:'Preheat the oven',page:'Preheat the oven'},
  {step:4,at:NOW+135*MIN,action:true,done:false,phase:'cooking',title:'Bake the pizzas',page:'Bake the pizzas'}];
 const folds=[{id:RS.BALLS_REST_ID,at:RS.ballsRestAt(NOW,60),title:RS.ballsRestTitle(false),until:NOW+135*MIN}];
 assert.deepEqual(J.homeTarget(e,{steps,folds},NOW+30*MIN,'en'),{at:NOW+60*MIN,label:'Take the rest of the balls out',current:false});
 assert.deepEqual(J.homeTarget(e,{steps,folds},NOW+62*MIN,'en'),{at:NOW+60*MIN,label:'Take the rest of the balls out',current:true});
 assert.equal(J.homeTarget(e,{steps,folds},NOW+76*MIN,'en').label,'Preheat the oven'); // the oven's time has come
 assert.equal(RS.ballsRestTitle(true),'Sortir le reste des pâtons');
});

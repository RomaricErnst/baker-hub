// Round 82 (20 Dec 2026, owner-approved 19 Dec: "Group instructions when convenient, but preserve every independently
// timed action and reminder"): one page per kitchen visit. Two consecutive actions share a page only when the second
// starts when the first ends (gap 0 on the plan's grid); never across a wait or a fold; a pure wait is no page (its
// content shows on the page of the action that ends it; a rise's folds are pages of their own and its readiness sign
// moves to the action that ends the rise); a page is a presentation of existing steps: step ids and ticks are unchanged.
const {test}=require('node:test'),a=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),Module=require('node:module');
const resolve=Module._resolveFilename;
Module._resolveFilename=function(r,...x){return resolve.call(this,r.startsWith('@/')?path.join(__dirname,'..',r.slice(2)):r,...x);};
const compile=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,resolveJsonModule:true},fileName:f}).outputText,f);
require.extensions['.ts']=compile;require.extensions['.tsx']=compile;
const D=require('../app/utils/directGuide.ts');
const {barStepTitle}=require('../app/utils/barStepTitle.ts');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const guide=read('app/components/BakeGuide.tsx');
const code=s=>s.split('\n').filter(l=>!/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');

// The classic Neapolitan (r73 fixture): Thu 20:00 mix (45 min), 20:45 rise with folds 21:15 and 21:45, 22:30 shape
// (15 min), 22:45 into the fridge, Fri 17:15 take-out, 18:45 preheat, 19:30 bake.
const H=3600000,thu=Date.parse('2026-12-17T00:00:00+08:00'),at=h=>thu+h*H;
const item=(step,h,{end,wait,phase='preparation',folds}={})=>({step,at:at(h),end:end===undefined?at(h):at(end),phase,wait:!!wait,folds});
const maya=(o={})=>[
  item(1,20,{end:20.75}),
  item(2,20.75,{wait:true,folds:[{id:'fold-1',at:at(21.25)},{id:'fold-2',at:at(21.75)}]}),
  item(3,22.5,{end:22.75+(o.shapeLate??0)}),
  item(4,22.75+(o.fridgeLate??0)),
  item(5,24+17.25),
  item(6,24+18.75,{phase:'cooking'}),
  item(7,24+19.5,{end:24+20.5,phase:'cooking'}),
];
const keys=pages=>pages.map(p=>p.fold?`fold:${p.fold.id}`:`${p.actions.join('+')}${p.waits.length?`(${p.waits.join(',')})`:''}`);

test('A zero gap merges: the shaping (22:30–22:45) and the fridge (22:45) are one page; the folds are two pages',()=>{
  const pages=D.buildPages(maya());
  a.deepEqual(keys(pages),['1','fold:fold-1','fold:fold-2','3+4','5','6','7']);
  const shape=pages.find(p=>p.actions.includes(3));
  a.deepEqual(shape.actions,[3,4]);
  a.equal(shape.key,3);
  // The preheat and the bake stay apart (the preheat is its own reminder; its hands-on part ends at its start).
  a.ok(pages.find(p=>p.actions.includes(6)).actions.length===1);
});

test('Any gap does not merge: 5 minutes, or a quarter on the plan grid, keeps two pages',()=>{
  // The fridge 15 min after the shaping ends: two kitchen visits.
  a.deepEqual(keys(D.buildPages(maya({fridgeLate:0.25}))),['1','fold:fold-1','fold:fold-2','3','4','5','6','7']);
  // Steps shown at the plan's own minutes (a mixer batch's mix): 22:45 and 22:50 are not one visit.
  const late=maya({fridgeLate:5/60});
  a.deepEqual(keys(D.buildPages(late.map(i=>i.step===3||i.step===4?{...i,exact:true}:i))).slice(3,5),['3','4']);
  a.deepEqual(keys(D.buildPages(late,true)).slice(3,5),['3','4']);
  // On the quarter grid the plan shows, 22:50 reads 22:45: the plan's own grid merges them.
  a.deepEqual(keys(D.buildPages(late)).slice(3,4),['3+4']);
});

test('Never across a wait or a fold: two actions with a rise between them stay apart even at the same minute',()=>{
  const items=[item(1,20,{end:20.75}),item(2,20.75,{wait:true}),item(3,20.75)];
  const pages=D.buildPages(items);
  a.deepEqual(keys(pages),['1','3(2)']);
  a.ok(!pages.some(p=>p.actions.includes(1)&&p.actions.includes(3)));
  // Folds are never merged with each other or with an action.
  const folded=D.buildPages(maya());
  a.ok(folded.filter(p=>p.fold).every(p=>p.actions.length===0));
});

test('Waits are removed as pages: a rise with no folds shows on the page of the action that ends it',()=>{
  // Focaccia: 7:00 mix (45 min), 7:45 rise (no folds), 9:15 into the fridge, 15:30 spread in the tray (15 min), 15:45
  // proof (a wait), then the oven.
  const items=[item(1,7,{end:7.75}),item(2,7.75,{wait:true}),item(3,9.25),item(4,15.5,{end:15.75}),item(5,15.75,{wait:true}),item(6,18.5,{phase:'cooking'}),item(7,19,{phase:'cooking'})];
  const pages=D.buildPages(items);
  a.deepEqual(keys(pages),['1','3(2)','4(5)','6','7']);
  // The proof has no action after it in Preparation: it shows on the page of the action that starts it (the tray).
  a.deepEqual(pages.find(p=>p.key===4).waits,[5]);
  // No page is a wait alone.
  a.ok(pages.every(p=>p.actions.length||p.fold));
});

test('Readiness moves: a rise with folds sends its readiness sign to the action that ends it',()=>{
  const pages=D.buildPages(maya());
  a.deepEqual(pages.find(p=>p.key===3).ready,[2]);
  a.ok(pages.find(p=>p.fold?.id==='fold-1').fold.first);
  a.ok(!pages.find(p=>p.fold?.id==='fold-2').fold.first);
  a.equal(D.readyBeforeLead('Diviser et façonner',true),'Avant de façonner\u00a0: ');
  a.equal(D.readyBeforeLead('Dough into the fridge',false),'Before the fridge: ');
  a.equal(D.readyBeforeLead('Shaped dough into the fridge',false),'Before the fridge: ');
  // In the guide: shown on the page of that action, hidden on the fold pages.
  a.match(code(guide),/readyBeforeLead\(titleOfStep\(s\), l === 'fr'\)/);
  a.match(code(guide),/\{!riseReadyMoved && <>/);
});

test('Ids are preserved: a page is a presentation of steps; its key is its first action; every step maps to one page',()=>{
  const pages=D.buildPages(maya());
  const index=D.pageIndex(pages);
  for(const n of [1,3,4,5,6,7])a.equal(pages.filter(p=>p.actions.includes(n)).length,1);
  a.equal(index.get(4),3);
  a.equal(index.get(3),3);
  // The rise (a wait) reads as its first fold page.
  a.equal(index.get(2),D.FOLD_PAGE_BASE);
  a.deepEqual(D.pageSteps(pages.find(p=>p.key===3)),[3,4]);
  a.deepEqual(D.pageSteps(pages.find(p=>p.fold?.id==='fold-2')),[2]);
  // Ticks stay per step: no new id is stored and remapCompletedSteps is unchanged.
  a.doesNotMatch(code(guide),/saveProgress\(\[?.*key/);
  a.match(read('app/utils/guideProgress.ts'),/export function remapCompletedSteps/);
});

test('A page of several actions is named by them; each action has its own named control',()=>{
  const short=barStepTitle;
  a.equal(D.pageTitle(['Diviser et façonner','Mettre les pâtons au réfrigérateur'],true,short),'Façonner et mettre au frigo');
  a.equal(D.pageTitle(['Divide and shape into balls','Shaped dough into the fridge'],false,short),'Shape the balls and refrigerate');
  a.equal(D.pageTitle(['Shape the loaf','Refrigerate the shaped dough'],false,short),'Shape the loaf and refrigerate');
  a.equal(D.pageTitle(['Start Dough'],false,short),'Start Dough');
  a.equal(D.pageTitle(['Poach the bagels','Bake the bagels'],false,short),'Poach, then bake the bagels');
  const fridge=D.actionDoneLabel('Mettre les pâtons au réfrigérateur',true,'22h45');
  a.deepEqual(fridge,{todo:'Pâtons au frigo',done:'Au frigo à 22h45 · Annuler'});
  a.deepEqual(D.actionDoneLabel('Shaped dough into the fridge',false,'10:45pm'),{todo:'Balls in the fridge',done:'In fridge at 10:45pm · Undo'});
  a.equal(D.actionDoneLabel('Diviser et façonner',true,'22h30').todo,'Façonnage fait');
  a.deepEqual(D.foldDoneLabel(true,'21h15'),{todo:'Rabat fait',done:'Rabat fait à 21h15 · Annuler'});
});

test('The green line points inside a page: from the shaping, the fridge; once done, the next page',()=>{
  const pages=D.buildPages(maya());
  const order=pages.map(p=>p.key);
  const title={1:'Pétrir la pâte',3:'Diviser et façonner',4:'Mettre les pâtons au réfrigérateur',5:'Sortir les pâtons',6:'Préchauffer le four',7:'Cuire les pizzas'};
  const run=(readKey,now,done={},preview=false)=>{
    const steps=new Map(pages.map(p=>{const f=p.fold;const first=p.actions[0];
      return [p.key,f?{step:p.key,at:f.id==='fold-1'?at(21.25):at(21.75),title:f.id==='fold-1'?'Rabat 1':'Rabat 2',action:true,done:!!done[f.id]}
        :{step:p.key,at:maya().find(i=>i.step===first).at,title:title[first],action:true,done:!!done[first]}];}));
    const lines=k=>{const p=pages.find(x=>x.key===k);return p&&!p.fold?p.actions.slice(1).map(n=>({at:maya().find(i=>i.step===n).at,title:title[n],done:!!done[n]})):[];};
    return D.nextOutstanding({read:readKey,order,steps,lines,after:preview?undefined:now,still:l=>now<l.at+15*60000});};
  // The owner's pass case: at 22:35 the 22:45 action is still the line.
  a.equal(run(3,at(22.58)).title,'Mettre les pâtons au réfrigérateur');
  // Preview: the same (the page's second action).
  a.equal(run(3,at(18.5),{},true).title,'Mettre les pâtons au réfrigérateur');
  // Refrigeration recorded: tomorrow.
  a.equal(run(3,at(22.8),{4:true}).title,'Sortir les pâtons');
  // From the mix, the first fold page; from fold 2, the shaping.
  a.equal(run(1,at(18.5),{},true).title,'Rabat 1');
  a.equal(run(D.FOLD_PAGE_BASE+1,at(21.75)).title,'Diviser et façonner');
  // Read from the previous page with the shaping done and the fridge not: the fridge (inside the page).
  a.equal(run(D.FOLD_PAGE_BASE+1,at(21.8),{3:true}).title,'Mettre les pâtons au réfrigérateur');
});

test('Guide wiring: one card per step, the page opens its cards together; the bar, home and calendar keep the steps',()=>{
  const c=code(guide);
  a.match(c,/open: directOn \? readSteps\.includes\(s\) && shownInList/);
  a.match(c,/data-direct-part=\{direct && part \? part : undefined\}/);
  a.match(c,/data-action-done=\{doneLabel \? title : undefined\}/);
  // The clock's marks still read the steps (clockSteps), never the pages.
  a.match(c,/const clock = clockMark\(clockSteps\(\), now\)/ /* round 110 (2.2): the mark may stay on an unmixed dough */);
  // The preheat's hands-on part ends at its start.
  a.match(c,/sc\(false, 'cooking'\)\} quick icon=\{<IconPreheat \/>\}/);
});

// Coordinator's review of 20 Dec 2026 (1–4).
const page=read('app/[locale]/page.tsx');
test('1: set-up to the action that starts the wait, readiness to the action that ends it',()=>{
  const c=code(guide);
  // The rise's set-up (container, level mark) is on the mix's page; the rise card drops it in the direct guide.
  a.match(c,/\{riseSetupBlock\}\n\n\s+<\/StepCard>\n\n\s+\{\/\* ── STEP: Bulk Fermentation/);
  a.equal((c.match(/\.\.\.\(riseSetupOnMix \? \[\] : riseSetupItems\)/g)||[]).length,2);
  a.match(c,/isRye \? \(riseSetupOnMix \? null : <Steps items=\{riseSetupItems\} \/>\)/);
  // A proof before the oven: its readiness sign (poke test, the protocol's sentence) is on the bake's page.
  a.match(c,/\.\.\.\(proofSplit \? \[\] : \[finalRisePoke, \.\.\.readyEarly\]\)/); // round 112 (B1): the hot kitchen's "Ready early?" line follows it
  a.match(c,/\.\.\.\(proofSplit \? \[\] : profileSteps\(breadProtocol\.proof\[l\]\)\)/);
  a.match(c,/const proofReady = proofReadyItems\.length > 0 \? <div data-ready-before data-proof-ready>/);
  a.match(c,/\{!hasPoachStep && proofReady\}/);
});
test('2: one sentence per fact on a merged page: the shaping drops its fridge (or proof) cover line',()=>{
  const c=code(guide);
  a.equal((c.match(/\.\.\.shapeCover\(isTwoPhase\),/g)||[]).length,4);
  a.doesNotMatch(c,/isTwoPhase \? \[t\.raw\('divide\.coverCold'\)/);
  a.match(c,/const fridgeOnShapePage = compoundPage && !!readPage && readPage\.actions\.slice\(1\)\.some\(n => isFridgeIn\(titleOfStep\(n\)\)\);/);
  a.ok(D.isFridgeIn('Shaped dough into the fridge')&&D.isFridgeIn('Mettre les pâtons au réfrigérateur')&&!D.isFridgeIn('Sortir les pâtons'));
});
test('3: one time for one fact: a tap within 15 minutes reads the plan time, in the bar and on the control',()=>{
  // (a) never "since" a time still ahead: the plain rest state until it has passed, then "since" the recorded time.
  a.match(code(page),/const row=ahead&&ticked\(ahead\)\?ahead:\[\.\.\.barLineModel\.rows\]\.reverse\(\)\.find\(r=>\+r\.at<=now&&cold\(r\)&&ticked\(r\)\);/);
  a.match(code(page),/if\(tapped!==undefined&&planned!==undefined&&Math\.abs\(tapped-planned\)<=RECORDED_ON_PLAN_MS\)\{const at=Math\.round\(planned\/900000\)\*900000;return \{at:\+row\.at,since:at<=now\?at:undefined\};\}/);
  a.match(code(guide),/return ticked !== undefined && Math\.abs\(ticked - planned\) > RECORDED_ON_PLAN_MS \? formatClock\(new Date\(ticked\), l\) : formatPlanClock\(new Date\(planned\), l\);/);
});
test('4 (b): "Back to" while a step is due, from any other page, before or after it; none during a wait',()=>{
  a.match(code(guide),/directDue > 0 && key !== directDue && dueAt > 0 && duePageNow && <button type="button" data-direct-back-to-due/);
  a.doesNotMatch(code(guide),/dayOrder\.indexOf\(directDue\) < dayOrder\.indexOf\(key\)/);
});

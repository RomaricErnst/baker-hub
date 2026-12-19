// Round 78 (19 Dec 2026, owner-approved): Preparation as a direct guide. One step fills the page; Previous and Next move
// one step in the displayed order and never record anything; the green line names the next OUTSTANDING timed action from
// the step being read; the status word says Preview / Now / Ahead / Done; "All steps" is a sheet (a dialog). Navigation
// only: no engine file changes.
const {test}=require('node:test'),a=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),Module=require('node:module');
const resolve=Module._resolveFilename;
Module._resolveFilename=function(r,...x){return resolve.call(this,r.startsWith('@/')?path.join(__dirname,'..',r.slice(2)):r,...x);};
const compile=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,resolveJsonModule:true},fileName:f}).outputText,f);
require.extensions['.ts']=compile;require.extensions['.tsx']=compile;
const D=require('../app/utils/directGuide.ts');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const guide=read('app/components/BakeGuide.tsx'),page=read('app/[locale]/page.tsx');
const code=s=>s.split('\n').filter(l=>!/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');

// The classic Neapolitan (r73 fixture): Thu 20:00 mix, 20:45 rise with folds 21:15 and 21:45, 22:30 shape, 22:45 into
// the fridge, Fri 17:15 take-out, 18:45 preheat, 19:30 bake.
const H=3600000,thu=Date.parse('2026-12-17T00:00:00+08:00'),at=h=>thu+h*H;
const plan=(done={})=>[
  {step:1,at:at(20),title:'Pétrir la pâte',action:true},
  {step:2,at:at(20.75),title:'Pointage',action:false},
  {step:3,at:at(22.5),title:'Diviser et façonner',action:true},
  {step:4,at:at(22.75),title:'Mettre les pâtons au réfrigérateur',action:true},
  {step:5,at:at(24+17.25),title:'Sortir les pâtons',action:true},
  {step:6,at:at(24+18.75),title:'Préchauffer le four',action:true},
  {step:7,at:at(24+19.5),title:'Cuire les pizzas',action:true},
].map(s=>({...s,done:!!done[s.step]}));
const order=[1,2,3,4,5,6,7];
const folds=(done={})=>[{at:at(21.25),title:'Rabat 1',done:!!done.f1,fold:true},{at:at(21.75),title:'Rabat 2',done:!!done.f2,fold:true}];
const next=(read,now,d={},preview=false)=>{const steps=new Map(plan(d).map(s=>[s.step,s]));const f=folds(d);
  return D.nextOutstanding({read,order,steps,lines:n=>n===2?f:[],after:preview?undefined:now,still:l=>D.foldStillDue(l.at,now,f.map(x=>x.at),plan(d).filter(s=>s.action).map(s=>s.at),3600000)});};

test('From step 5, Previous and Next go to steps 4 and 6; the first has none before, the last none after',()=>{
  a.deepEqual(D.directNeighbours(order,5),{prev:4,next:6});
  a.deepEqual(D.directNeighbours(order,1),{prev:0,next:2});
  a.deepEqual(D.directNeighbours(order,7),{prev:6,next:0});
  // Across days: 4 (Thu 22:45) → 5 (Fri 17:15), never skipping to the clock.
  a.deepEqual(D.directNeighbours(order,4),{prev:3,next:5});
});

test('At 22h35 reading the shaping, the 22h45 action is still the green line; read ahead, the next one after it',()=>{
  a.deepEqual(next(3,at(22.58)),{at:at(22.75),title:'Mettre les pâtons au réfrigérateur',exact:false});
  // Recorded refrigeration: tomorrow is next.
  a.equal(next(3,at(22.8),{4:true}).title,'Sortir les pâtons');
  // Preview from the mix: the first fold (waits are not actions; their folds are).
  a.equal(next(1,at(18.5),{},true).title,'Rabat 1');
  // During a rest, reading the preheat: the bake.
  a.equal(next(6,at(24+10)).title,'Cuire les pizzas');
  a.equal(next(7,at(24+10)),null);
});

test('Inside the rise, the green line names what follows the action at hand, on this step or the next',()=>{
  // Owner (review-2 p. 3): a fold whose time has come is the action at hand; the line names what follows it.
  a.equal(next(2,at(21.5)).title,'Rabat 2');                 // fold 1 (21:15) under way: the next fold, on this same step
  a.equal(next(2,at(21.5),{f1:true}).title,'Rabat 2');
  a.equal(next(2,at(21.75)).title,'Diviser et façonner');    // 21:45, fold 2 due: what follows it
  a.equal(next(2,at(21.8),{f2:true}).title,'Diviser et façonner'); // fold 2 ticked, likewise
  a.equal(next(2,at(20.9),{},true).title,'Rabat 1');         // a preview: the first fold not done
});

test('Status words: Preview, Now, Ahead, Done, else none',()=>{
  const st=o=>D.directStatus({order,done:false,preview:false,due:3,dueNow:true,...o});
  a.equal(st({step:1,preview:true,due:0}),'preview');
  a.equal(st({step:3}),'now');
  a.equal(st({step:5}),'ahead');
  a.equal(st({step:2}),null);
  a.equal(st({step:5,done:true}),'done');
  a.equal(st({step:5,due:5,dueNow:false}),null);              // the next step during a rest is not yet "Now"
  a.equal(st({step:6,due:5,dueNow:false}),'ahead');
});

test('A 21h45 reminder lands on the second fold: its host is the rise',()=>{
  a.equal(D.foldHost(plan(),at(21.75)),2);
  a.equal(D.foldHost(plan(),at(21.25)),2);
});

test('Arrows never record: the bar\'s Previous/Next only move the page (goDirect), never tick or record',()=>{
  const c=code(guide);
  const goDirect=c.match(/function goDirect\(n: number\) \{([^\n]*)\}/)[1];
  a.doesNotMatch(goDirect,/setDoneSteps|onMixComplete|onPreparationComplete|onStarterFed|saveProgress|record/);
  a.match(c,/data-step-next=\{String\(next\)\}[^\n]*onClick=\{\(\) => goDirect\(next\)\}/);
  a.match(c,/data-step-prev=\{String\(prev\)\}[^\n]*onClick=\{\(\) => goDirect\(prev\)\}/);
  // The last step: Baking & serving, which opens it and starts nothing.
  a.match(c,/data-direct-oven[^\n]*goToCookingStep\(guideMark\.step\); else onNavigateToCooking\?\.\(\)/);
});

test('The sheet is a dialog: Close, Escape, backdrop and Back close it; focus is trapped; Reading and Now are separate marks',()=>{
  const c=code(guide);
  a.match(c,/role="dialog" aria-modal="true" aria-labelledby="bh-all-steps-title"/);
  a.match(c,/event\.key === 'Escape'/);a.match(c,/event\.key !== 'Tab'/);
  a.match(c,/data-sheet-backdrop onClick=\{onClose\}/);
  a.match(c,/addEventListener\('popstate', onPop\)/);
  a.match(c,/data-sheet-mark="now"/);a.match(c,/data-sheet-mark="reading"/);
  a.match(c,/'Toutes les étapes' : 'All steps'/);a.match(c,/'Vous lisez' : 'Reading'/);
  // The page does not replay its route when the sheet's own history entry pops.
  a.match(code(page),/if\(JSON\.stringify\(saved\)===navigationHistory\.current\)return;/);
});

test('Labels: FR no-break space before colons in new accessible names; no step numbers in the direct guide',()=>{
  const c=code(guide);
  a.match(c,/const colon = fr \? '\\u00a0: ' : ': ';/);
  a.match(c,/aria-label=\{direct \? undefined : /);
  for(const w of ['‹ Précédente','‹ Previous step','Suivante ›','Next step ›','Revenir','Back to','Ensuite','En avance','Maintenant','Aperçu','Fait'])a.ok(guide.includes(`'${w}`),w);
});
